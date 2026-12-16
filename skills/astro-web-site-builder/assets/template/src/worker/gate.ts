// The pre-launch preview gate: the signed cookie, the password check and safe redirects.
// Plain Web Crypto, so it runs the same in the Worker and in the tests (Node).

export const COOKIE_NAME = "site_preview";
export const COOKIE_MAX_AGE = 30 * 24 * 60 * 60; // 30 days, in seconds

const encoder = new TextEncoder();

function base64url(bytes: ArrayBuffer): string {
  let s = "";
  for (const b of new Uint8Array(bytes)) s += String.fromCharCode(b);
  return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function fromBase64url(s: string): Uint8Array<ArrayBuffer> | null {
  if (!/^[A-Za-z0-9_-]+$/.test(s)) return null;
  const b = atob(s.replace(/-/g, "+").replace(/_/g, "/") + "=".repeat((4 - (s.length % 4)) % 4));
  return Uint8Array.from(b, (c) => c.charCodeAt(0));
}

function hmacKey(secret: string): Promise<CryptoKey> {
  return crypto.subtle.importKey("raw", encoder.encode(secret), { name: "HMAC", hash: "SHA-256" }, false, [
    "sign",
    "verify",
  ]);
}

/** The cookie's value: "<expiry in unix seconds>.<HMAC-SHA256 of it>". */
export async function signCookie(secret: string, expires: number): Promise<string> {
  const sig = await crypto.subtle.sign("HMAC", await hmacKey(secret), encoder.encode(`v1:${expires}`));
  return `${expires}.${base64url(sig)}`;
}

/** True if the value was signed with this secret and hasn't expired. */
export async function verifyCookie(secret: string, value: string | null, now: number): Promise<boolean> {
  if (!value) return false;
  const [exp, sig, extra] = value.split(".");
  if (extra !== undefined || !exp || !sig || !/^\d{1,12}$/.test(exp)) return false;
  if (Number(exp) <= now) return false;
  const bytes = fromBase64url(sig);
  if (!bytes) return false;
  // HMAC verify compares in constant time.
  return crypto.subtle.verify("HMAC", await hmacKey(secret), bytes, encoder.encode(`v1:${exp}`));
}

/** Compares a typed password with the real one without leaking timing or length. */
export async function passwordMatches(given: string, expected: string): Promise<boolean> {
  const [a, b] = await Promise.all([
    crypto.subtle.digest("SHA-256", encoder.encode(given)),
    crypto.subtle.digest("SHA-256", encoder.encode(expected)),
  ]);
  const x = new Uint8Array(a);
  const y = new Uint8Array(b);
  let diff = 0;
  for (let i = 0; i < x.length; i++) diff |= x[i] ^ y[i];
  return diff === 0;
}

/** Reads one cookie from a Cookie header. */
export function readCookie(header: string | null, name: string): string | null {
  if (!header) return null;
  for (const part of header.split(";")) {
    const i = part.indexOf("=");
    if (i > 0 && part.slice(0, i).trim() === name) return part.slice(i + 1).trim();
  }
  return null;
}

/**
 * Where to go after signing in: only a path on this site. Anything else (another site,
 * "//host", "/\host", the preview pages themselves) gives "/".
 */
export function safeNext(next: unknown): string {
  if (typeof next !== "string" || !next.startsWith("/") || next.length > 2000) return "/";
  if (/[\\\u0000-\u001f]/.test(next) || next.startsWith("//")) return "/";
  const base = "https://gate.invalid";
  let url: URL;
  try {
    url = new URL(next, base);
  } catch {
    return "/";
  }
  if (url.origin !== base || url.pathname.startsWith("/preview")) return "/";
  return url.pathname + url.search + url.hash;
}
