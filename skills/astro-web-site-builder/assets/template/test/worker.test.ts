import { describe, expect, it } from "vitest";
import { handle as handleWith, type Env, type SiteConfig } from "../src/worker/handler";
import { COOKIE_NAME, safeNext, signCookie, verifyCookie } from "../src/worker/gate";

const SECRET = "test-cookie-secret";
const PASSWORD = "correct horse battery staple";
const NOW = 1_800_000_000_000; // ms
const NOW_S = NOW / 1000;
const ORIGIN = "https://www.example.com";

// The tests use their own settings, so they are the same for every site and don't change
// when site.config.json does.
const CONFIG: SiteConfig = {
  host: "www.example.com",
  redirectHosts: ["example.com", "example.net"],
  redirects: { "/docs": "https://docs.example.org/", "/2019/05/old-post/": "/blog/old-post", "/caf\u00e9": "/features" },
};
const handle = (request: Request, e: Env, now: number, config = CONFIG) => handleWith(request, e, now, config);

// A stand-in for the ASSETS binding: each page's body names the file it came from.
const FILES: Record<string, string> = {
  "/": "home",
  "/index.html": "home",
  "/coming-soon/": "coming-soon",
  "/preview/": "preview-form",
  "/features/": "features",
  "/404.html": "not-found",
};
const assets: Env["ASSETS"] = {
  async fetch(request) {
    const { pathname } = new URL(request.url);
    if (pathname.startsWith("/_astro/") || pathname.startsWith("/brand/") || pathname === "/favicon.ico") {
      return new Response("file", { headers: { "content-type": "application/octet-stream" } });
    }
    const key = pathname.endsWith("/") || pathname.includes(".") ? pathname : pathname + "/";
    const body = FILES[key] ?? FILES[pathname];
    return body
      ? new Response(body, { headers: { "content-type": "text/html; charset=utf-8" } })
      : new Response("not-found", { status: 404, headers: { "content-type": "text/html" } });
  },
};

function env(over: Partial<Env> = {}): Env {
  return { ASSETS: assets, SITE_MODE: "preview", PREVIEW_PASSWORD: PASSWORD, PREVIEW_COOKIE_SECRET: SECRET, ...over };
}

function get(path: string, headers: HeadersInit = {}, host = ORIGIN) {
  return new Request(host + path, { headers });
}

function login(password: string, next?: string, headers: HeadersInit = { origin: ORIGIN }) {
  const body = new URLSearchParams({ password });
  if (next !== undefined) body.set("next", next);
  return new Request(ORIGIN + "/preview", {
    method: "POST",
    body,
    headers: { "content-type": "application/x-www-form-urlencoded", ...headers },
  });
}

async function validCookie(expires = NOW_S + 3600) {
  return `${COOKIE_NAME}=${await signCookie(SECRET, expires)}`;
}

describe("hostnames", () => {
  it.each(["https://example.com", "https://example.net"])("%s redirects to the main host", async (host) => {
    const r = await handle(get("/features?x=1", {}, host), env(), NOW);
    expect(r.status).toBe(301);
    expect(r.headers.get("location")).toBe("https://www.example.com/features?x=1");
  });

  it("doesn't redirect while the site has no domain", async () => {
    const r = await handle(get("/", {}, "https://example.com"), env(), NOW, { ...CONFIG, host: "" });
    expect(r.status).toBe(200);
  });
});

describe("preview mode, signed out", () => {
  it("shows the under-construction page at /", async () => {
    const r = await handle(get("/"), env(), NOW);
    expect(r.status).toBe(200);
    expect(await r.text()).toBe("coming-soon");
    expect(r.headers.get("x-robots-tag")).toBe("noindex, nofollow");
    expect(r.headers.get("cache-control")).toBe("private, no-store");
    expect(r.headers.get("vary")).toContain("Cookie");
  });

  it("redirects every other page to /", async () => {
    for (const path of ["/features", "/coming-soon/", "/index.html/x", "/buy"]) {
      const r = await handle(get(path), env(), NOW);
      expect(r.status, path).toBe(302);
      expect(r.headers.get("location"), path).toBe("/");
    }
  });

  it("serves the files the under-construction page needs", async () => {
    for (const path of ["/_astro/site.css", "/brand/icon.webp", "/favicon.ico"]) {
      const r = await handle(get(path), env(), NOW);
      expect(r.status, path).toBe(200);
    }
  });

  it("disallows all crawling", async () => {
    const r = await handle(get("/robots.txt"), env(), NOW);
    expect(await r.text()).toBe("User-agent: *\nDisallow: /\n");
  });

  it("shows the password form", async () => {
    const r = await handle(get("/preview"), env(), NOW);
    expect(await r.text()).toBe("preview-form");
  });

  it("refuses other methods", async () => {
    const r = await handle(new Request(ORIGIN + "/features", { method: "POST" }), env(), NOW);
    expect(r.status).toBe(405);
  });
});

describe("signing in", () => {
  it("sets a cookie that opens the site", async () => {
    const r = await handle(login(PASSWORD), env(), NOW);
    expect(r.status).toBe(303);
    expect(r.headers.get("location")).toBe("/");
    const setCookie = r.headers.get("set-cookie")!;
    expect(setCookie).toMatch(/HttpOnly; Secure; SameSite=Lax/);
    expect(setCookie).toContain("Max-Age=2592000");

    const cookie = setCookie.split(";")[0];
    const home = await handle(get("/", { cookie }), env(), NOW);
    expect(await home.text()).toBe("home");
    expect(home.headers.get("cache-control")).toBe("private, no-store");
    const features = await handle(get("/features", { cookie }), env(), NOW);
    expect(await features.text()).toBe("features");
  });

  it("goes to the page in next", async () => {
    const r = await handle(login(PASSWORD, "/features?a=1#b"), env(), NOW);
    expect(r.headers.get("location")).toBe("/features?a=1#b");
  });

  it("sends a wrong password back to the form, keeping next", async () => {
    const r = await handle(login("nope", "/features"), env(), NOW);
    expect(r.status).toBe(303);
    expect(r.headers.get("location")).toBe("/preview?error=1&next=%2Ffeatures");
    expect(r.headers.get("set-cookie")).toBeNull();
  });

  it("refuses a form from another site", async () => {
    const r = await handle(login(PASSWORD, "/", { origin: "https://evil.example" }), env(), NOW);
    expect(r.status).toBe(403);
  });

  it("is refused when the rate limit is reached", async () => {
    const limiter = { limit: async () => ({ success: false }) };
    const r = await handle(login(PASSWORD), env({ LOGIN_LIMITER: limiter }), NOW);
    expect(r.status).toBe(429);
  });

  it("fails closed when the secrets aren't set", async () => {
    const e = env({ PREVIEW_PASSWORD: undefined, PREVIEW_COOKIE_SECRET: undefined });
    expect((await handle(login(PASSWORD), e, NOW)).status).toBe(503);
    expect(await (await handle(get("/", { cookie: await validCookie() }), e, NOW)).text()).toBe("coming-soon");
  });

  it("signs out", async () => {
    const r = await handle(get("/preview/logout", { cookie: await validCookie() }), env(), NOW);
    expect(r.status).toBe(303);
    expect(r.headers.get("set-cookie")).toContain("Max-Age=0");
  });
});

describe("the cookie", () => {
  it("is refused when expired, tampered with, or signed with another secret", async () => {
    const expired = `${COOKIE_NAME}=${await signCookie(SECRET, NOW_S - 1)}`;
    const other = `${COOKIE_NAME}=${await signCookie("another-secret", NOW_S + 3600)}`;
    const good = await signCookie(SECRET, NOW_S + 3600);
    const [, sig] = good.split(".");
    const tampered = `${COOKIE_NAME}=${NOW_S + 999999}.${sig}`;
    for (const cookie of [expired, other, tampered, `${COOKIE_NAME}=garbage`, `${COOKIE_NAME}=1.2.3`]) {
      const r = await handle(get("/", { cookie }), env(), NOW);
      expect(await r.text(), cookie).toBe("coming-soon");
    }
  });

  it("is found among other cookies", async () => {
    const cookie = `a=b; ${await validCookie()}; c=d`;
    expect(await (await handle(get("/", { cookie }), env(), NOW)).text()).toBe("home");
  });

  it("verifies its own signature", async () => {
    const v = await signCookie(SECRET, NOW_S + 10);
    expect(await verifyCookie(SECRET, v, NOW_S)).toBe(true);
    expect(await verifyCookie(SECRET, v, NOW_S + 10)).toBe(false);
  });
});

describe("safeNext", () => {
  it.each([
    ["/features", "/features"],
    ["/a/b?c=d", "/a/b?c=d"],
    ["//evil.example", "/"],
    ["/\\evil.example", "/"],
    ["https://evil.example/", "/"],
    ["javascript:alert(1)", "/"],
    ["/preview", "/"],
    ["/preview/logout", "/"],
    ["", "/"],
    [null, "/"],
  ])("%s → %s", (input, expected) => {
    expect(safeNext(input)).toBe(expected);
  });
});

describe("redirected paths", () => {
  it.each([
    ["/docs", "https://docs.example.org/"],
    ["/docs/", "https://docs.example.org/"],
    ["/2019/05/old-post", "/blog/old-post"],
    ["/caf%C3%A9/", "/features"],
  ])("%s goes to %s in live mode", async (from, to) => {
    const r = await handle(get(from), env({ SITE_MODE: "live" }), NOW);
    expect(r.status).toBe(301);
    expect(r.headers.get("location")).toBe(to);
  });

  it("work in preview mode only when signed in", async () => {
    const r = await handle(get("/docs", { cookie: await validCookie() }), env(), NOW);
    expect(r.status).toBe(302);
    expect(r.headers.get("location")).toBe("https://docs.example.org/");
    expect((await handle(get("/docs"), env(), NOW)).headers.get("location")).toBe("/");
  });

  it("survive a path that isn't valid percent-encoding", async () => {
    const r = await handle(get("/%E0%A4%A"), env({ SITE_MODE: "live" }), NOW);
    expect(r.status).toBe(404);
  });
});

describe("live mode", () => {
  it("serves the site to everyone, without noindex", async () => {
    const r = await handle(get("/"), env({ SITE_MODE: "live" }), NOW);
    expect(await r.text()).toBe("home");
    expect(r.headers.get("x-robots-tag")).toBeNull();
  });

  it("hides the preview-only pages", async () => {
    for (const path of ["/preview", "/coming-soon/"]) {
      const r = await handle(get(path), env({ SITE_MODE: "live" }), NOW);
      expect(r.status, path).toBe(404);
    }
  });

  it("allows crawling", async () => {
    const r = await handle(get("/robots.txt"), env({ SITE_MODE: "live" }), NOW);
    expect(r.status).toBe(200);
    expect(await r.text()).toBe("User-agent: *\nDisallow:\n");
  });

  it("keeps the workers.dev address out of search results", async () => {
    const r = await handle(get("/", {}, "https://site.account.workers.dev"), env({ SITE_MODE: "live" }), NOW);
    expect(await r.text()).toBe("home");
    expect(r.headers.get("x-robots-tag")).toBe("noindex, nofollow");
  });
});
