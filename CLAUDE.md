# Working in this repo

## Updating a skill

This applies to every skill in `skills/`, and to adding a new one.

1. Edit it here, in `skills/<skill-name>/`. This repo is the master copy.
2. Start from an up-to-date `main` and commit on a branch.
3. If the skill has a `scripts/test.sh`, run it. (`astro-web-site-builder` has one: it needs Node 22 or later and network access, and deploys nothing.)
4. Tell the user what changed and how any tests went, then ask whether to push and merge. Do neither until they say yes.

The installed skills in `~/.claude/skills/` are symlinks to this clone, so Claude Code uses whatever is checked out here, even before a merge. Don't leave the clone on an unfinished branch without telling the user.
