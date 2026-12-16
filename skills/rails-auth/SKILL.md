---
name: rails-auth
description: Design and implement authentication for a Rails API (Devise) used by a Next.js web app and native mobile apps. Covers email/password, OAuth social login, magic links, 2FA, passkeys, token handling, sessions, multi-tenant roles, invites, and tenant switching. Use when adding or reworking login, signup, sessions, invites, or authorization.
---

Use when adding or changing authentication or authorization in a Rails API with a Next.js web frontend and mobile clients. Not for unrelated security audits (use the security-review skill) or email delivery setup (use the transactional-email skill).

## Decisions already made
- **Rails auth library:** Devise.
- **Clients:** Next.js web app and native mobile apps, both talking to the same Rails API.
- **Token model:** short-lived access JWT plus rotating opaque refresh token, for both web and mobile.
  - Web: Next.js holds the tokens in HttpOnly cookies. The browser's JavaScript never sees them.
  - Mobile: tokens live in the platform secure store (iOS Keychain, Android Keystore).
- **Tenant and role are resolved on the server per request**, never read from the token as truth. The JWT carries the user identity only.
- **Features:** email + password, OAuth social login, magic links, 2FA, multi-tenant roles with invites. Passkeys are optional and added when asked for.

If the existing app already uses something different (another auth gem, sessions only), say so and ask before replacing it.

## Inputs to confirm first
- Rails and Devise versions, and what auth code already exists (read the User model, routes, and `config/initializers/devise.rb`). Note whether Rails runs in API-only mode.
- Next.js version, and whether it uses `middleware.ts` or the newer `proxy.ts`.
- Tenancy: how a request identifies its tenant (subdomain, header, path) and how users relate to tenants.
- OAuth providers wanted, and the mobile app's bundle ID or package name and redirect scheme.
- Email delivery setup for confirmations, resets, invites, and magic links.
- Roles needed per tenant (for example owner, admin, member), and which roles may invite.

## Steps
1. **Devise setup.** Modules: `database_authenticatable`, `registerable`, `recoverable`, `confirmable`, `lockable`, `trackable`, `omniauthable`. Enable `paranoid` mode so responses do not reveal whether an email exists. Require a minimum password length (at least 12) and normalize emails to lowercase.
2. **Access tokens.** Add `devise-jwt`. Keep access tokens short (about 15 minutes). Use a per-user `jti` column (JTIMatcher) or a denylist so tokens can be revoked. Rotate the `jti` on password change and on "sign out everywhere". Put no tenant or role claims in the token.
3. **Refresh tokens.** Create a `refresh_tokens` table: user, device or client label, hashed token digest, expires_at, revoked_at, replaced_by, created IP and user agent, last_used_at. Issue a random opaque token and store only its digest. Rotate on every use. If a revoked token is presented, treat it as theft and revoke that token's whole chain.
4. **API endpoints.** Sign up, sign in, refresh, sign out (revoke the refresh token), sign out everywhere, password reset, email confirmation, email change, current user, list sessions, revoke one session. Return JSON with consistent error shapes.
5. **Next.js (web).**
   - Put auth calls in route handlers or server actions that call Rails server to server. Set the access and refresh tokens as `HttpOnly; Secure; SameSite=Lax` cookies from Next.js. Check the `Origin` header on state-changing route handlers.
   - Server components read the access token from `cookies()` and forward it to Rails as an `Authorization` header. They cannot set cookies, so refreshing happens only in middleware (or `proxy.ts`), route handlers, or server actions.
   - Refresh in middleware once per request when the access token is expired or about to expire. Write the new cookies on the response **and** on the forwarded request (`request.cookies.set(...)`, then `NextResponse.next({ request })`), or server components in that same request will still read the old token and fail.
   - Two requests refreshing at once will both present the same refresh token, and the second looks like reuse. Allow a short grace window (a few seconds) in which the just-replaced token returns the same new pair, or serialize refreshes per session.
   - Never put tokens in `localStorage`, in client components, or in `NEXT_PUBLIC_` variables.
6. **Mobile.** Store tokens only in Keychain or Keystore. Refresh on a 401 with a single in-flight refresh at a time. Send a device label so users can see and revoke their sessions. Do not log tokens.
7. **OAuth social login.**
   - Web: Authorization Code flow through OmniAuth, with `omniauth-rails_csrf_protection`. In an API-only Rails app, OmniAuth needs a session to hold its `state`, so add `ActionDispatch::Cookies` and `ActionDispatch::Session::CookieStore` middleware (with `Secure`, `HttpOnly`, `SameSite=Lax`) for the OAuth routes. After the callback, do not put app tokens in the redirect URL. Redirect to a Next.js callback route with a single-use exchange code (hashed, expires in about 60 seconds), and have that route handler swap the code for tokens server to server and set the cookies.
   - Mobile: use the system browser or the provider's native SDK with PKCE. The app sends the provider's ID token or authorization code to Rails, which verifies it with the provider and issues app tokens. Do not use an embedded web view.
   - Link provider accounts to existing users only after the provider reports a verified email.
8. **Magic links.** Create single-use tokens (Rails `generates_token_for` or a hashed token table) that expire in about 10 minutes and are invalidated on use. Web uses a link to a Next.js route. Mobile uses universal links or app links, or an emailed one-time code if deep links are not set up. Rate limit requests per email and per IP.
9. **2FA.** Use TOTP (for example `devise-two-factor`) with a one-time set of hashed recovery codes. When a user has 2FA, the sign-in step returns a short-lived `mfa_required` challenge instead of tokens, and tokens are issued only after the code is verified. Require a fresh code to turn 2FA off.
10. **Passkeys (optional, when asked for).** Use the `webauthn` gem. Store credentials in a `webauthn_credentials` table (user, external ID, public key, sign count, nickname, last_used_at). Set the relying party ID to the web domain and keep server-issued challenges single use and short lived. Mobile needs associated domains (iOS) or Digital Asset Links (Android) for the same domain. With user verification required, a passkey sign-in counts as two factors, so it skips the TOTP step. Keep at least one other way in (password or magic link) until the user has two passkeys or recovery codes.
11. **Email change.** Keep Devise `reconfirmable` on, so the new address sits in `unconfirmed_email` until confirmed. Require the current password (or a fresh 2FA code) to request the change, notify the old address, and rotate the `jti` once the change is confirmed.
12. **Multi-tenant roles.** Model `Membership` (user, tenant, role). Resolve the tenant on the server from the request and verify the user has a membership in it on every request. Never trust a tenant or role sent by the client. Authorize with Pundit or CanCanCan, scoped by tenant, and cover every controller action. Default-deny when no policy exists. The last owner of a tenant cannot leave or be demoted.
13. **Invites.** Use `devise_invitable` or an `invitations` table (tenant, email, role, hashed token, invited_by, expires_at, accepted_at, revoked_at). Only roles allowed to invite can create one, and nobody can invite at a role above their own. Tokens are single use and expire (about 7 days). On accept: if the signed-in user's verified email matches the invite, add the membership; if no account exists, sign up with the email locked to the invite; if the emails differ, refuse and explain. Admins can list, resend, and revoke pending invites. Rate limit invite creation per tenant and per user.
14. **Tenant switching.** A user in several tenants picks the active one in the web app (subdomain or a path segment, not a client-chosen ID alone). Rails checks the membership for that tenant on every request, so switching needs no new tokens. Removing a membership takes effect on the next request. Return the user's tenants and roles from the current-user endpoint for the switcher UI.
15. **Abuse protection.** Add `rack-attack` throttles for sign in, password reset, magic link, refresh, 2FA verification, passkey challenges, and invites. Use `lockable` for repeated failures. Keep CORS limited to known web origins. Add audit logging for sign in, sign out, password and email change, 2FA and passkey changes, invites sent and accepted, membership and role changes, and token reuse, without logging secrets.
16. **Tests.** Write request specs for every flow: success, wrong password, locked account, expired and reused refresh token, concurrent refresh inside the grace window, revoked token, OAuth exchange code single use and expiry, tenant isolation (a user in tenant A cannot reach tenant B), role checks, invite accept, expiry, wrong email, and role ceiling, email change reconfirmation, magic link expiry and single use, 2FA required, and passkey sign-in if built. Run them and report real results.

## Output
The code and migrations, the list of environment variables and secrets to set (names only), the OAuth provider, passkey domain, and mobile redirect setup steps the user must do themselves, a short flow description per client, and a note of anything untested.

## Do not
- Store tokens or secrets in the repo, logs, redirect URLs, `localStorage`, or `NEXT_PUBLIC_` variables.
- Trust any tenant ID, role, or user ID from the client, or from claims inside a token.
- Reveal whether an email is registered, including on invite and email-change flows.
- Run destructive migrations on existing user data without confirmation and a backup.
- Claim the flow works until the tests have run.
