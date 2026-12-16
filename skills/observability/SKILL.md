---
name: observability
description: Add and improve logging, error tracking, metrics, uptime checks, and alerting across Rails, Next.js, and Cloudflare Workers. Use when setting up monitoring, debugging production issues blind, or reducing noisy alerts.
---

Use when a project needs to see what it is doing in production, or when alerts are missing, noisy, or unhelpful. Not for load testing or security audits.

## Inputs to confirm first
- What runs where: Rails app, Next.js app, Cloudflare Workers or Pages, background workers, mobile apps.
- Existing tools (error tracker, log service, uptime monitor) and who gets notified. Extend what exists before adding a new vendor, and ask before adding a paid service.
- What matters most to the business: login, checkout, site publishing, video playback.

## Steps
1. **List the critical user journeys** (for example sign in, publish a site, play a video, pay). Everything below is aimed at them.
2. **Error tracking.** Add one error tracker across Rails, Next.js (server and client), and Workers. Tag events with environment, release version, and tenant ID. Scrub passwords, tokens, auth headers, and personal data before sending.
3. **Structured logs.** Log as JSON with a request ID, tenant ID, user ID (not email), route, status, and duration. In Rails use a structured logger such as Lograge. Pass the request ID from Next.js to Rails and from Rails into background jobs so one request can be traced end to end. Never log tokens, passwords, full request bodies, or card data.
4. **Cloudflare.** Use `wrangler tail` for live debugging, and enable Workers logs or Logpush where the plan allows. Log cache status and origin errors for R2 and Stream playback paths.
5. **Health checks.** Add a cheap `/up` liveness endpoint and a deeper readiness check (database, queue, storage) that is not public or is rate limited. Do not let the health check do expensive work.
6. **Uptime and synthetic checks.** Monitor the public URLs and one scripted journey, such as sign in or loading a sample video, from outside your own infrastructure.
7. **Metrics.** Track request rate, error rate, and latency (p50 and p95) per service. For jobs, track queue depth, oldest job age, and failures. For video, track playback start failures and segment error rates.
8. **Alerts.** Alert on symptoms users feel (error rate, failed journeys, site down, queue backlog growing), not on every cause. Each alert needs an owner, a severity, a link to a runbook, and a threshold that has been checked against real traffic. Remove or tune any alert that fires without needing action.
9. **Releases.** Record the release version and deploy time so errors can be matched to a deploy.
10. **Verify.** Trigger a test error in each service in a non-production environment and confirm it arrives with the right tags and no sensitive data. Confirm an alert reaches a human.

## Output
The code and config changes, an inventory table (signal, tool, where to view it, alert threshold, owner), the environment variables to set (names only), and what is still not monitored.

## Do not
- Send personal or sensitive data to third-party tools.
- Create alert rules that page people at night for low-severity issues.
- Add a vendor or paid plan without the user's approval.
- Say monitoring works until a test event has been seen end to end.
