---
name: security-review
description: Review code, config, or a design for web application security problems: auth, tenant isolation, secrets, dependencies, input handling, and signed URLs. Use when asked for a security review or audit of a repo, diff, or feature.
---

Use when reviewing code, configuration, or a design for security problems in a web application (for example a Rails API with a Next.js frontend on Cloudflare). Covers auth, tenant isolation, secrets, dependencies, and signed URLs. Not a substitute for a professional penetration test.

## Inputs to confirm first
- The scope: a diff, a feature, or the whole repo.
- Whether the app is multi-tenant and how tenants are identified.
- How authentication and authorization are implemented.

## Steps
1. **Map the attack surface.** List public endpoints, file uploads, webhooks, background jobs, and admin routes in scope.
2. **Authentication and sessions.** Check password and token handling, session expiry, cookie flags (`Secure`, `HttpOnly`, `SameSite`), and rate limiting on login and reset flows.
3. **Authorization and tenant isolation.** For each endpoint, confirm the user is allowed to act on the specific record. Look for queries that skip tenant scoping, and for IDs taken from the client without an ownership check (IDOR).
4. **Input handling.** Look for SQL built from strings, unsafe `html_safe` or `dangerouslySetInnerHTML`, unvalidated redirects, SSRF in server-side fetches, and unrestricted file types or sizes.
5. **Secrets.** Search the repo and history for keys, tokens, and `.env` files. Confirm secrets come from the environment or a secret manager, and are not logged or sent to the browser (watch `NEXT_PUBLIC_` variables).
6. **Dependencies.** Run available audits (`bundle audit`, `npm audit` or the package manager's equivalent) and report real findings with severity.
7. **Signed URLs and storage.** Check that private objects and video are served through short-lived signed URLs, buckets are not public by accident, and CORS and allowed origins are as narrow as needed.
8. **Headers and transport.** Check HTTPS enforcement, CSP, and CORS configuration.
9. **Logging.** Confirm sensitive data is not logged and that auth events are.

## Output
A findings list ordered by severity (critical, high, medium, low). For each: location, what the problem is, how it could be exploited in one or two sentences, and a specific fix. Then a short list of what was checked and found fine, and what was not checked.

## Rules
- Report only what you can point to in the code or config. Mark anything uncertain as "needs verification".
- Test only systems the user owns and has asked you to review. Do not probe third-party or production systems.
- Never print actual secret values in the report; give the location and a redacted fragment.
