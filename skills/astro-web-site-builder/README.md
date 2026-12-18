# astro-web-site-builder

A Claude skill that creates a website on a fixed stack (Astro, Tailwind CSS v4, a Cloudflare Worker with a password preview, GitHub Actions), and guides the user from the first questions to launch.

**New to this?** Start with [GETTING-STARTED.md](GETTING-STARTED.md), a step-by-step guide for people who don't code.

| Path | What it is |
|---|---|
| `GETTING-STARTED.md` | A beginner's guide to using the skill with Claude Code |
| `SKILL.md` | The workflow Claude follows |
| `references/` | Details it reads when needed: existing sites, design |
| `assets/template/` | The project every site starts from |
| `assets/blog/` | Added to it with `--blog` |
| `scripts/create.mjs` | Makes a project from the template |
| `scripts/fetch-site.mjs` | Reads an existing site, to duplicate it or for inspiration |
| `scripts/test.sh` | Generates sites in a temporary folder and runs all their checks |
| `evals/` | Example requests for testing the whole skill |

## Maintaining it

Run `scripts/test.sh` after every change. It needs Node 22 or later and network access, and deploys nothing.

**Updating dependencies.** Generated sites use the exact versions in the template's `package-lock.json`. To update: run `create.mjs`, update and fix things in the generated project, then copy `package.json` and `package-lock.json` back, setting `name` to `__WORKER_NAME__` again (once in `package.json`, twice in the lockfile). Run the tests.

A change here doesn't reach sites that already exist.
