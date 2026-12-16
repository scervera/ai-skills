# Working in this repo

## Updating `astro-web-site-builder`

1. Edit it here, in `skills/astro-web-site-builder/`. This repo is the master copy.
2. Start from an up-to-date `main` and commit on a branch.
3. Run `skills/astro-web-site-builder/scripts/test.sh`. It needs Node 22 or later and network access, and deploys nothing.
4. Tell the user what changed and how the tests went, then ask whether to push and merge. Do neither until they say yes.

The installed skill in `~/.claude/skills/` is a symlink to this clone, so Claude Code uses whatever is checked out here, even before a merge. Don't leave the clone on an unfinished branch without telling the user.
