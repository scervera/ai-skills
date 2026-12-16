---
name: astro-web-site-builder
description: Creates a complete website on a fixed, tested stack (Astro, Tailwind CSS v4, a Cloudflare Worker with a password-protected preview, GitHub Actions) and guides the user from first questions to launch. Use it whenever someone wants to make, start, build, redesign or rebuild a website, landing page, portfolio, blog, docs site, event or organization site, or to move, copy or migrate an existing site (WordPress, Squarespace, Wix or another) to a static or Astro site, or to make a site that looks like another one. Use it even if they don't mention Astro or Cloudflare. Also use it to continue the setup of a site this skill created (secrets, deploys, the domain, launch). Not for web apps with user accounts, online shops, or small edits to sites built another way.
---

# Astro web site builder

The stack, the password gate, the checks and the deploy setup are copied from a tested template, so they are the same every time. Your judgment goes into what differs: the purpose, the content and the design. Don't rewrite the template's infrastructure or swap parts of the stack.

`SKILL_DIR` below is the folder this file is in. Scripts need Node 22 or later.

**Continuing an existing site?** If the folder has `site.config.json` and `PLAN.md`, read `PLAN.md` and go on from its setup checklist.

## 1. Interview

Find out what the site is for before choosing anything. Use the question tool if you have one for choices, and plain questions for open answers. Ask in small rounds, leave out whatever the user already told you, and recommend an option where there is a sensible default. If the user wants to move fast, take the defaults and say which you took. If they can't answer at all, do the same, record the choices in `PLAN.md`, and still stop before anything that needs approval under step 5.

**Round 1: purpose.** In the user's own words:
- What is the site for, and who visits it?
- What should a visitor be able to do or find?
- What is it called, and how would they describe it in one sentence?

**Round 2: a starting point.** Ask whether there is another site to work from:
- **Duplicate:** "I have a site now and want it on the new setup." Keep its content and look. Confirm that it's theirs or that they have permission to copy it.
- **Inspiration:** "I like how this one looks." Take its mood and principles, never its text, images, logo or exact layout. Ask what they like about it.
- **Neither:** start from the purpose.

Then get the address. For either kind, read [references/existing-site.md](references/existing-site.md).

**Round 3: decisions.** Only those that apply:

| Decision | Default |
|---|---|
| Which pages | Propose a short list from the purpose. Fewer, fuller pages beat many thin ones. |
| A blog or news section | No, unless they will write posts or the old site has them |
| Domain, and whether a site is live on it now | Can wait: the site works on a `workers.dev` address first |
| Before launch | Password preview. The alternative is open from the first deploy. |
| Contact | An email address. A form needs a hosted form service to link to or embed. |
| Logo, photos, brand colours | Use what they have. Otherwise, the name set in type. |
| Deploys | From GitHub on every push to `main`. The alternative is by hand from this computer. |
| Folder | A new folder beside their other projects |

**Check the fit.** This is a static site: accounts, carts, member areas, comments and databases aren't in the template. Say so as soon as one comes up, and suggest a hosted service to link to, or another tool. Don't improvise a backend.

Never ask for a password, token or key in the conversation. See step 5.

## 2. Create the project

Write the answers to a temporary JSON file, then:

```bash
node SKILL_DIR/scripts/create.mjs --dir <new folder> --answers <answers.json> [--blog]
cd <new folder> && npm ci && npm run verify
```

```json
{
  "name": "Riverside Choir",
  "description": "A community choir in Leeds. Everyone can sing.",
  "contactEmail": "hello@example.org",
  "host": "www.example.org",
  "redirectHosts": ["example.org"],
  "workerName": "riverside-choir-site"
}
```

Only `name` and `description` are required. Leave out `host` until the domain is decided. The script refuses a folder that isn't empty. If `verify` fails here, before any change, the cause is the computer or the template: report it rather than working around it.

If the folder isn't already in a git repository, run `git init -b main` (local only; a GitHub repository comes in step 5). Commit when the user agrees.

Two kinds of output to ignore: npm's warnings about install scripts, and Wrangler's notices recommending other Cloudflare tools. Don't install those or migrate: the template is tested with Wrangler.

## 3. Plan and design

Fill in the generated `PLAN.md`: purpose, decisions, site map, design direction, content still needed. Read [references/design.md](references/design.md) first. The template looks plain on purpose, and a site that keeps that look isn't finished.

Show the user a short version (pages, the look in a sentence or two, the palette, what you still need from them) and **get their approval before building pages**. Changing a plan is cheap, and changing eight pages isn't.

## 4. Build

1. Set the palette and typefaces in `src/styles/global.css`, then the logo, favicon and menus (`src/config.ts`).
2. Build the home page and the under-construction page, and look at them in a browser at phone and desktop width, in each theme the site has. Let the user see them before you build the rest. `npm run dev` shows the home page at `/` and the other one at `/coming-soon`. Stop the server when you're done.
3. Build the other pages.
4. Run `npm run verify`.

Rules for content, because visitors will believe what the site says:
- Write from what the user gave you. Don't invent testimonials, customers, numbers, prices, addresses, dates or people.
- Where a fact is missing, write neutral text and mark the spot with `TODO(site): what is needed` in a comment. `verify` lists each one, and refuses them once the site is live.
- The privacy page has to stay true. Anything that contacts another service (a form, analytics, a video, a map, web fonts) goes in it. Legal text stays marked `draft` until the user approves it.

Offer `npm run dev` for looking around, and `npm run preview` for trying the password gate. The local password is in `.dev.vars`: tell the user where it is rather than printing it.

## 5. Set up and deploy, step by step

The generated `README.md` has the exact commands and tables ("Setting up Cloudflare"). Take the user through it **one step at a time**: say what the step does, who does it, and wait for the result before the next one. Tick the checklist in `PLAN.md` as you go, so that another session can continue.

**Secrets.** The user types secrets into their own terminal, never into the conversation, where they would be stored. Say what each one is for, give the command, and wait for them to say it's done.

| Secret | When | How |
|---|---|---|
| `PREVIEW_PASSWORD` | After the first deploy, if using the password preview | The user runs `npx wrangler secret put PREVIEW_PASSWORD` and types the password they will share |
| `PREVIEW_COOKIE_SECRET` | Same | Random and nobody needs to see it: `openssl rand -hex 32 \| npx wrangler secret put PREVIEW_COOKIE_SECRET`. You may run this one. |
| `CLOUDFLARE_API_TOKEN`, `CLOUDFLARE_ACCOUNT_ID` | Only for deploys from GitHub | The user creates the token as the README describes, then runs `gh secret set NAME` or uses the repository's settings page |

To check, `npx wrangler secret list` and `gh secret list` show names only. If a secret does get pasted into the conversation, tell the user to replace it.

**Order.**
1. `npx wrangler login` opens a browser, so the user runs it. Then `npx wrangler whoami`: with several accounts, ask which one, and set `account_id` in `wrangler.jsonc`.
2. Check that the Worker's name is free: `npx wrangler deployments list --name <worker name>` should say that it doesn't exist. Deploying under a name that is in use **replaces that Worker**. If it's taken, change the name in `wrangler.jsonc`.
3. First deploy, to `workers.dev` only. Then the secrets, then `npm run check:live -- <workers.dev address>`, and have the user sign in at `/preview`.
4. The GitHub repository and its secrets. Private, unless the user says otherwise.
5. The domain. Read the warning in the README first: adding the route replaces the site that answers there now. With an old site running, do this only when the new one is ready.
6. Launch: `SITE_MODE` to `"live"`, `npm run verify`, deploy, `npm run check:live`.

Ask before each action that others can see or that is hard to undo: deploying, creating a repository, pushing, attaching the domain, changing DNS, launching. Approval for one isn't approval for the next.

If the user chose an open site from the start, set `SITE_MODE` to `"live"` before the first deploy and skip the preview secrets. The placeholder checks then apply at once.

## 6. Finish

Report what is done and checked, what is live and at which address, what is left in the checklist, and every open `TODO(site)`. If the template or these instructions got in the way, tell the user what to fix in the skill, so that the next site doesn't hit it.
