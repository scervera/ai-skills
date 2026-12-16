---
name: github-ci
description: Create, change, or debug GitHub Actions workflows for tests, linting, builds, and deploys. Use when setting up CI for a project or fixing a failing workflow run.
---

Use when creating, changing, or debugging GitHub Actions workflows (`.github/workflows/*.yml`) for a project: tests, linting, builds, and deploys. Not for application code changes beyond what CI needs.

## Inputs to confirm first
- The stack in the repo (for example Rails with Postgres, Next.js, Astro) and its package manager and versions. Read `.ruby-version`, `.nvmrc`, `package.json`, `Gemfile`, and lockfiles instead of assuming.
- The commands that run tests, lint, and build locally.
- What CI should do: checks on pull requests only, or also deploy on merge to the main branch.
- Existing workflows, so you extend them rather than duplicate them.

## Steps
1. **Read existing workflows** and the repo's scripts. Reuse the commands the project already uses.
2. **Write one workflow per concern** (for example `ci.yml` for tests and lint, `deploy.yml` for deployment) with clear job names.
3. **Triggers:** `pull_request` and `push` to the main branch for CI. Add `concurrency` with `cancel-in-progress: true` for PR runs.
4. **Permissions:** set top-level `permissions: contents: read` and grant more only to the job that needs it.
5. **Setup and caching:**
   - Rails: `ruby/setup-ruby` with `bundler-cache: true`, and a `postgres` service container with a health check.
   - Node: `actions/setup-node` with the package manager's cache; install with the lockfile (`npm ci`, `pnpm install --frozen-lockfile`).
6. **Jobs:** run lint, tests, and build as separate jobs or steps so a failure points to its cause. Fail on any non-zero exit.
7. **Pin actions** to a major version tag at minimum (full commit SHA for third-party actions where practical).
8. **Secrets:** reference only through `${{ secrets.NAME }}`. Never write a secret value into a workflow. List the secret names the user must add in the repo settings.
9. **Deploy jobs** (if requested): run only on the main branch, depend on the test job passing, and use a protected `environment` so production deploys can require approval.
10. **Validate:** check YAML syntax and, if available, run `actionlint`. Tell the user the workflow has not run until it has run on GitHub. Do not claim it passes.

## Output
The workflow file(s), a list of required repository secrets and settings, and the exact local commands each job runs, so the user can reproduce a failure.

## Debugging a failing run
Read the failing step's log first. Reproduce locally with the same command and versions. Common causes: version mismatch, missing service or environment variable, stale cache, and a lockfile out of sync.

## Do not
- Commit or push without being asked.
- Use `pull_request_target` with checkout of untrusted code.
- Echo secrets or use broad `permissions: write-all`.
