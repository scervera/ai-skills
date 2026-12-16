# __SITE_NAME__ website

Read PLAN.md first: what the site is for, the decisions, the design direction and the setup checklist. Keep it current. README.md covers commands, the preview password, deploys and launching.

- Run `npm run verify` before calling a change done.
- Site-specific values (name, domain, contact address, redirects) live in `site.config.json`. Menus are in `src/config.ts`.
- Use the colour utilities from `src/styles/global.css`, never raw colours in pages.
- Mark anything invented or unconfirmed with `TODO(site)`. The checks refuse those in live mode.
- `src/worker/` is shared infrastructure with tests. Change it only for new behaviour, with a test, and keep `run_worker_first` true: without it pages skip the password gate.
- Secrets are never written in the repo or pasted into a chat. The user sets them with `npx wrangler secret put NAME` in their own terminal.
- Deploying, adding a route and setting `SITE_MODE` to `live` change what the public sees. Ask first.
