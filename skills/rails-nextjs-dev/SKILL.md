---
name: rails-nextjs-dev
description: Build, change, debug, or review code in a Rails API plus Next.js project (Astro sites optional). Use for features, bug fixes, refactors, migrations, and code review in these apps. Not for CI or Cloudflare deploy work.
---

Use when building, changing, debugging, or reviewing code in a project with a Rails API/backend and a Next.js frontend (Astro sites may sit alongside). Not for infrastructure or CI changes; use the Cloudflare deploy and GitHub CI skills for those.

## Inputs to confirm first
- The task: feature, bug, refactor, or review.
- Repo paths for the Rails app and the Next.js app, plus any Astro app.
- How tests run (for example `bin/rails test` or `bundle exec rspec`, and `npm test` or `pnpm test`). Read the repo's README, `package.json`, and CI config rather than guessing.

If any of these cannot be found, ask once before changing code.

## Steps
1. **Read before writing.** Find the existing pattern for the same kind of thing (a similar controller, service, serializer, page, or component) and follow it. Do not introduce a new library or pattern when one already exists in the repo.
2. **Plan the change across the boundary.** If the change touches the API contract, list the endpoint, params, and response shape first. Change the Rails side, then the Next.js side that consumes it, so the two never disagree.
3. **Rails.**
   - Keep controllers thin; put logic in models or service objects, matching what the repo already does.
   - Every schema change is a migration. Make it reversible and safe on a live table (no long locks; add indexes concurrently where Postgres allows).
   - If the app is multi-tenant, scope every query and every new record to the tenant. Treat an unscoped query as a bug.
   - Validate and permit params explicitly. Never trust client-supplied tenant or user IDs.
4. **Next.js.**
   - Default to server components; add `"use client"` only where state or browser APIs require it.
   - Type API responses; do not use `any` to silence errors.
   - Handle loading, empty, and error states for every new data fetch.
5. **Tests.** Add or update tests for new behavior and for the bug being fixed (write the failing test first for bugs). Run the relevant test suites and report the actual results.
6. **Self-review the diff** against the checklist below before reporting done.

## Review checklist
- Tenant or ownership scoping on every query
- N+1 queries (use `includes` or `preload`)
- Missing authorization checks
- Reversible migration, with indexes for new foreign keys and lookup columns
- Secrets or keys in code or logs
- Unhandled error and empty states in the UI
- Tests cover the change

## Output
A short summary: what changed, files touched, tests run with results, and anything left undone or needing a decision. For reviews, list findings ordered by severity with file and line, and say plainly if there are none.

## Do not
- Commit, push, or run destructive database commands (`db:drop`, `db:reset`, data deletes) unless asked.
- Claim tests pass without running them. If they cannot be run, say so.
