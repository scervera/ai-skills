# __SITE_NAME__ website

Plan, decisions and design direction: [PLAN.md](PLAN.md).

- **Astro** builds a static site into `dist/`, styled with Tailwind CSS v4 and the tokens in `src/styles/global.css`.
- **A Cloudflare Worker** (`src/worker/`) serves it and runs first on every request. It handles redirects and, before launch, the preview password.

## Working on the site

```bash
npm install
npm run dev        # http://localhost:4321, without the password gate
npm run preview    # the built site in the local Workers runtime, gate included: http://localhost:8787
npm run verify     # everything CI checks: types, tests, build, links, settings, dry-run deploy
```

`npm run preview` reads the local password from `.dev.vars` (never committed). On a new computer, copy `.dev.vars.example`.

| Path | What it is |
|---|---|
| `site.config.json` | Name, description, domain, contact address, redirects. |
| `src/config.ts` | The menus. |
| `src/pages/` | The pages. `coming-soon` and `preview` are only used before launch. |
| `src/styles/global.css` | Colours, type and shared styles. |
| `wrangler.jsonc` | Cloudflare settings: `SITE_MODE` and the domain's route. |

**Redirects** for old addresses go in `site.config.json`:

```json
"redirects": { "/2021/04/old-post/": "/blog/old-post", "/shop": "https://shop.example.com/" }
```

## The preview password

While `SITE_MODE` in `wrangler.jsonc` is `"preview"`:

| Visitor | Sees |
|---|---|
| Not signed in | `/` shows the under-construction page. Other pages redirect there. |
| At `/preview` | The password form. Nothing links to it: share the address. |
| With the password | The whole site, for 30 days. `/preview/logout` signs out. |

Search engines are told not to index anything, sign-in is limited to 5 attempts a minute per IP address, and if a secret is missing nobody can sign in. Images that Astro builds (`/_astro/`) and files in `public/brand/` can be opened by anyone who knows their address, so don't put confidential images there.

## Setting up Cloudflare

### 1. First deploy

```bash
npx wrangler login
npm run deploy
```

Wrangler prints the site's `workers.dev` address. The real domain isn't touched. Everyone sees the under-construction page until the secrets are set.

### 2. Secrets

Run these yourself, in a terminal in this folder:

```bash
npx wrangler secret put PREVIEW_PASSWORD          # type the password to share
openssl rand -hex 32 | npx wrangler secret put PREVIEW_COOKIE_SECRET
```

Then open `/preview` at the `workers.dev` address and sign in. `npm run check:live -- https://….workers.dev` checks the rest.

To change the password, set it again: people who are signed in stay signed in. A new `PREVIEW_COOKIE_SECRET` signs everyone out.

### 3. Deploys from GitHub (optional)

`.github/workflows/site.yml` runs `npm run verify` on pull requests and on `main`. It also deploys `main` once these secrets exist (repository Settings → Secrets and variables → Actions, or `gh secret set NAME`):

| Secret | Value |
|---|---|
| `CLOUDFLARE_ACCOUNT_ID` | On the Workers & Pages overview in Cloudflare. |
| `CLOUDFLARE_API_TOKEN` | A custom token, below. |

Create the token in Cloudflare under My Profile → API Tokens → Create Token → **Create Custom Token**. The "Edit Cloudflare Workers" template grants more than this site needs.

| Type | Permission | Access |
|---|---|---|
| Account | Workers Scripts | Edit |
| Zone | Workers Routes | Edit |
| Zone | Zone | Read |

Limit it to your account and to this site's domain, leave client IP filtering off, and set an end date. The zone rows can wait until the domain is attached.

### 4. The domain

**This replaces whatever answers at the domain now.** If a site is live there, finish the new one on `workers.dev` first. In preview mode, visitors would see the under-construction page instead of the old site.

1. The domain must be a zone in your Cloudflare account (Cloudflare manages its DNS). When you move DNS, check that every existing record came along, especially the email ones (`MX`, SPF, DKIM, DMARC).
2. Under DNS → Records, each hostname of the site needs a **proxied** record. If it has none, add `AAAA`, name `www` (or `@` for the bare domain), address `100::`. Visitors never reach that address: Cloudflare answers them. If a record points at the old site, write its value down so you can go back, and make sure it is proxied.
3. For each hostname that should redirect, add a rule under Rules → Redirect Rules: expression `(http.host eq "example.com")`, type Dynamic, `concat("https://www.example.com", http.request.uri.path)`, status 301, preserve query string on.
4. Under SSL/TLS → Edge Certificates, turn on **Always Use HTTPS**. Without it the preview password could be sent unencrypted.
5. Set `host` and `redirectHosts` in `site.config.json`, add the route in `wrangler.jsonc`, and deploy:
   ```jsonc
   "routes": [{ "pattern": "www.example.com/*", "zone_name": "example.com" }],
   ```
6. Run `npm run check:live`.

To go back, delete the route in Cloudflare (the Worker's Settings → Domains & Routes), restore the old DNS record, and remove `routes` here.

## Launching

Set `"SITE_MODE": "live"` in `wrangler.jsonc`, run `npm run verify`, and deploy. `verify` then refuses leftover `TODO(site)` placeholders and draft pages. After launch, `/preview` and `/coming-soon` return 404, search engines may index the site, and the two secrets can be deleted.
