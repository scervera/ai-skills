# AI Skills

My personal library of Claude Code skills. This repo is the master copy; the old "AI Skills" Notion page is no longer the source of truth.

Each skill is one folder under `skills/` holding a `SKILL.md`. The folder name must match the `name:` line in the file's frontmatter, and that name is also the slash command.

## Skills

| Folder | Command | Use for |
| --- | --- | --- |
| `rails-nextjs-dev` | `/rails-nextjs-dev` | Features, fixes, refactors, and review in Rails API + Next.js |
| `cloudflare-deploy` | `/cloudflare-deploy` | Workers, Pages, R2, Stream, DNS, caching |
| `github-ci` | `/github-ci` | GitHub Actions workflows |
| `pull-requests` | `/pull-requests` | Writing and reviewing pull requests |
| `security-review` | `/security-review` | Web app security review |
| `tech-docs` | `/tech-docs` | READMEs, how-tos, runbooks, postmortems |
| `backup-solution` | `/backup-solution` | Backup and restore design |
| `rails-auth` | `/rails-auth` | Devise auth for Rails, Next.js, and mobile |
| `site-gen-qa` | `/site-gen-qa` | QA of generated multi-tenant sites |
| `billing-stripe` | `/billing-stripe` | Stripe subscription billing |
| `background-jobs` | `/background-jobs` | Rails background jobs |
| `observability` | `/observability` | Logs, errors, uptime, alerts |
| `ai-features` | `/ai-features` | Building and evaluating LLM features |
| `transactional-email` | `/transactional-email` | Confirmations, resets, magic links |
| `astro-web-site-builder` | `/astro-web-site-builder` | New websites, or moving an existing one, on Astro + Cloudflare. [Beginner's guide](skills/astro-web-site-builder/GETTING-STARTED.md) |
| `app-screenshots` | `/app-screenshots` | Marketing screenshots and clips of Mac and web apps, dark and light |
| `app-ui-redesign` | `/app-ui-redesign` | Refine or redesign a working app's interface: audit, HTML mockups, then tested slices |

## Install

All your projects (symlink so edits in this repo apply immediately):

```bash
mkdir -p ~/.claude/skills
for d in skills/*/; do ln -sfn "$PWD/$d" ~/.claude/skills/$(basename "$d"); done
```

One project only: copy a folder into `<project>/.claude/skills/` and commit it.

Claude Code watches the skills folder, so a new skill should appear without a restart. Type `/` and look for the skill name. If it isn't there, run `/reload-skills`.

## Updating

Edit the `SKILL.md` here, commit, and push. If you installed by copying instead of symlinking, copy the file over again and run `/reload-skills`.

## If a skill does not show up

- The path must be exactly `skills/<skill-name>/SKILL.md` (capitals).
- The file must start with `---` and have both `name:` and `description:` lines.
- The folder name must match `name:`.
- Run `/reload-skills`, or restart Claude Code.
