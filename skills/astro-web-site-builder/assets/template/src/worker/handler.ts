// The Worker's request handling (the entry point is index.ts). It runs before the static files
// (assets.run_worker_first in wrangler.jsonc) so that it can:
//   - send the site's other hostnames to the main one,
//   - redirect old paths (site.config.json, "redirects"), and
//   - while SITE_MODE is "preview", show the public the under-construction page and keep the
//     rest of the site behind a shared password.
// Everything else is the static Astro build in dist/, served by the ASSETS binding.
// Site-specific values belong in site.config.json, not here.

import siteConfig from "../../site.config.json";
import { COOKIE_MAX_AGE, COOKIE_NAME, passwordMatches, readCookie, safeNext, signCookie, verifyCookie } from "./gate";

export interface Env {
  ASSETS: { fetch(request: Request): Promise<Response> };
  /** "preview" (default) or "live". */
  SITE_MODE?: string;
  /** Secrets, set with `wrangler secret put`. */
  PREVIEW_PASSWORD?: string;
  PREVIEW_COOKIE_SECRET?: string;
  /** Optional Workers rate limiting binding for POST /preview. */
  LOGIN_LIMITER?: { limit(options: { key: string }): Promise<{ success: boolean }> };
}

/** The parts of site.config.json the Worker uses. */
export interface SiteConfig {
  /** The main hostname, or "" until the site has a domain. */
  host: string;
  /** Hostnames that redirect to `host` if they reach this Worker. */
  redirectHosts: string[];
  /** Old or short paths, and where each goes: a path on this site or a full URL. */
  redirects: Record<string, string>;
}

/** Files the under-construction page needs, open to everyone. */
const PUBLIC_PREFIXES = ["/_astro/", "/brand/"];
const PUBLIC_FILES = new Set(["/favicon.ico", "/favicon.svg", "/favicon-32.png", "/apple-touch-icon.png"]);
/** Pages that only exist for the preview. */
const PREVIEW_ONLY = ["/coming-soon", "/preview"];

const text = (body: string, status: number, headers: HeadersInit = {}) =>
  new Response(body, { status, headers: { "content-type": "text/plain; charset=utf-8", ...headers } });

const redirect = (location: string, status = 302, headers: HeadersInit = {}) =>
  new Response(null, { status, headers: { location, ...headers } });

const isUnder = (path: string, prefix: string) => path === prefix || path.startsWith(prefix + "/");

/** Fetches a static file by path, with the method (GET or HEAD) of the original request. */
function asset(env: Env, request: Request, path: string): Promise<Response> {
  return env.ASSETS.fetch(new Request(new URL(path, request.url), { method: request.method, headers: request.headers }));
}

/** Copies a response so its headers can change. */
function editable(response: Response, status = response.status): Response {
  return new Response(response.body, { status, statusText: response.statusText, headers: response.headers });
}

/** HTML whose content depends on the cookie must never be cached. */
function privateHtml(response: Response, status?: number): Response {
  const r = editable(response, status);
  if ((r.headers.get("content-type") ?? "").includes("text/html")) {
    r.headers.set("cache-control", "private, no-store");
    r.headers.append("vary", "Cookie");
  }
  return r;
}

async function notFound(env: Env, request: Request): Promise<Response> {
  return editable(await asset(env, request, "/404.html"), 404);
}

/** A path as it is compared: decoded, without a trailing slash. */
function normal(path: string): string {
  let p = path;
  try {
    p = decodeURIComponent(path);
  } catch {
    // Not valid percent-encoding: compare it as it is.
  }
  return p.length > 1 ? p.replace(/\/+$/, "") : p;
}

function redirectFor(config: SiteConfig, path: string): string | undefined {
  const wanted = normal(path);
  return Object.entries(config.redirects).find(([from]) => normal(from) === wanted)?.[1];
}

export async function handle(
  request: Request,
  env: Env,
  now = Date.now(),
  config: SiteConfig = siteConfig,
): Promise<Response> {
  const url = new URL(request.url);

  if (config.host && config.redirectHosts.includes(url.hostname)) {
    return redirect(`https://${config.host}${url.pathname}${url.search}`, 301);
  }

  if (env.SITE_MODE === "live") {
    const response = await live(request, env, url, config);
    // The workers.dev address shows the same pages: keep it out of search results.
    if (!config.host || url.hostname === config.host) return response;
    const r = editable(response);
    r.headers.set("x-robots-tag", "noindex, nofollow");
    return r;
  }

  const response = await preview(request, env, url, Math.floor(now / 1000), config);
  const r = editable(response);
  r.headers.set("x-robots-tag", "noindex, nofollow");
  return r;
}

async function live(request: Request, env: Env, url: URL, config: SiteConfig): Promise<Response> {
  if (PREVIEW_ONLY.some((p) => isUnder(url.pathname, p))) return notFound(env, request);
  if (url.pathname === "/robots.txt") return text("User-agent: *\nDisallow:\n", 200);
  const to = redirectFor(config, url.pathname);
  if (to) return redirect(to, 301);
  return env.ASSETS.fetch(request);
}

async function preview(request: Request, env: Env, url: URL, nowSeconds: number, config: SiteConfig): Promise<Response> {
  const path = url.pathname;
  const method = request.method;
  const readOnly = method === "GET" || method === "HEAD";

  if (path === "/robots.txt") return text("User-agent: *\nDisallow: /\n", 200);

  if (path === "/preview" || path === "/preview/") {
    if (method === "POST") return signIn(request, env, url, nowSeconds);
    if (!readOnly) return text("Method not allowed\n", 405, { allow: "GET, HEAD, POST" });
    return privateHtml(await asset(env, request, "/preview"));
  }

  if (path === "/preview/logout") {
    return redirect("/", 303, {
      "set-cookie": `${COOKIE_NAME}=; Path=/; Max-Age=0; HttpOnly; Secure; SameSite=Lax`,
      "cache-control": "no-store",
    });
  }

  if (!readOnly) return text("Method not allowed\n", 405, { allow: "GET, HEAD" });

  const secret = env.PREVIEW_COOKIE_SECRET;
  const signedIn =
    !!secret && (await verifyCookie(secret, readCookie(request.headers.get("cookie"), COOKIE_NAME), nowSeconds));

  if (signedIn) {
    const to = redirectFor(config, path);
    if (to) return redirect(to, 302, { "cache-control": "no-store" });
    return privateHtml(await env.ASSETS.fetch(request));
  }

  if (path === "/" || path === "/index.html") {
    return privateHtml(await asset(env, request, "/coming-soon"), 200);
  }
  if (PUBLIC_FILES.has(path) || PUBLIC_PREFIXES.some((p) => path.startsWith(p))) {
    return env.ASSETS.fetch(request);
  }
  return redirect("/", 302, { "cache-control": "no-store" });
}

async function signIn(request: Request, env: Env, url: URL, nowSeconds: number): Promise<Response> {
  const password = env.PREVIEW_PASSWORD;
  const secret = env.PREVIEW_COOKIE_SECRET;
  if (!password || !secret) {
    return text("The preview isn't set up: PREVIEW_PASSWORD and PREVIEW_COOKIE_SECRET must both be set.\n", 503);
  }

  // A browser always sends Origin on a form POST; refuse other sites' forms.
  const origin = request.headers.get("origin");
  if (origin && origin !== url.origin) return text("Forbidden\n", 403);

  if (env.LOGIN_LIMITER) {
    const key = request.headers.get("cf-connecting-ip") ?? "unknown";
    const { success } = await env.LOGIN_LIMITER.limit({ key });
    if (!success) return text("Too many attempts. Wait a minute and try again.\n", 429, { "retry-after": "60" });
  }

  let form: FormData;
  try {
    form = await request.formData();
  } catch {
    return text("Bad request\n", 400);
  }
  const given = form.get("password");
  const next = safeNext(form.get("next"));

  if (typeof given !== "string" || !(await passwordMatches(given, password))) {
    const query = new URLSearchParams({ error: "1" });
    if (next !== "/") query.set("next", next);
    return redirect(`/preview?${query}`, 303, { "cache-control": "no-store" });
  }

  const value = await signCookie(secret, nowSeconds + COOKIE_MAX_AGE);
  return redirect(next, 303, {
    "set-cookie": `${COOKIE_NAME}=${value}; Path=/; Max-Age=${COOKIE_MAX_AGE}; HttpOnly; Secure; SameSite=Lax`,
    "cache-control": "no-store",
  });
}
