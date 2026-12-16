---
name: cloudflare-deploy
description: Deploy, configure, or debug anything on Cloudflare (Workers, Pages, R2, Stream, DNS, caching). Use when shipping to staging or production, rolling back, or troubleshooting a Cloudflare problem.
---

Use when deploying, configuring, or debugging anything on Cloudflare: Workers, Pages, R2 storage, Stream video, DNS, or caching. Not for application code changes unrelated to Cloudflare.

## Inputs to confirm first
- Which product and which environment (production, staging, preview).
- The project's Cloudflare config (`wrangler.toml` or `wrangler.jsonc`, Pages settings, or dashboard) and how it deploys today (manual `wrangler`, or CI).
- Whether the Cloudflare CLI or API access is available in this session. If it is not, give the exact commands or dashboard steps for the user to run instead.

## Steps
1. **Identify the target.** State the account, project name, and environment you are about to change. Production changes require explicit user confirmation.
2. **Read the current config** and compare it with what is deployed (`wrangler deployments list`, dashboard, or API). Note any drift.
3. **Make the change in config files first**, not by hand in the dashboard, so it is reviewable in git.
4. **Deploy to staging or preview first** when one exists. Verify with a real request (`curl -I` on the URL, check status, headers, and cache status).
5. **Promote to production** only after confirmation. Record the deployment ID or version so it can be rolled back (`wrangler rollback` or redeploy the prior version).
6. **Verify after deploy:** hit the production URL, check logs (`wrangler tail`), and confirm the specific behavior that changed.

## Product notes
- **R2:** Buckets are private by default. Do not make a bucket public, add public access, or change CORS without confirmation. For video segments or large assets, set sensible `Cache-Control` and confirm range requests work.
- **Stream:** Check signed-URL requirements and allowed origins before debugging playback. Confirm the video has finished processing.
- **Workers:** Keep secrets in `wrangler secret`, never in `vars` or code. Check bindings (R2, KV, D1) match between config and code.
- **Pages:** Confirm the build command, output directory, and environment variables per environment.

## Troubleshooting order
1. Reproduce with `curl -v` and note status and `cf-ray`.
2. Check recent deployments and config changes.
3. Check logs and analytics for errors.
4. Check DNS, SSL mode, and cache rules.
5. Narrow to one cause before changing anything.

## Output
What was changed or found, the environment affected, the verification result, and the rollback step. Never print API tokens or secret values.

## Do not
- Delete buckets, objects, DNS records, or Workers without explicit confirmation naming the resource.
- Paste credentials into files or chat. Use environment variables or `wrangler secret`.
