---
name: background-jobs
description: Design, implement, or debug background jobs in Rails (Active Job with Solid Queue or Sidekiq): queues, retries, idempotency, scheduling, and monitoring. Use for video processing, emails, webhooks, imports, and any slow or retryable work.
---

Use when moving work out of the request cycle, adding scheduled tasks, or fixing jobs that fail, duplicate, or pile up. Not for real-time features that need websockets.

## Inputs to confirm first
- The queue backend already in use (Solid Queue, Sidekiq, or other). Read the Gemfile and `config/`. Do not switch backends without asking.
- What the job does, how long it takes, how often it runs, and what happens if it runs twice or never.
- Whether the app is multi-tenant, and whether work must be fair across tenants.

## Steps
1. **Write the job through Active Job** so the backend stays swappable. Pass IDs, not objects, and load fresh records inside `perform`. Keep arguments small and serializable.
2. **Make it idempotent.** Assume the job may run more than once. Use a unique key, a state column (for example `processing`, `done`), or a database constraint so a repeat does nothing harmful. For money, emails, and webhooks, record that the side effect happened before or atomically with doing it.
3. **Retries.** Use `retry_on` for transient errors (network, timeouts, rate limits) with exponential backoff and a maximum attempts count. Use `discard_on` for errors that will never succeed (record deleted, invalid input). Do not retry forever.
4. **Failure handling.** Send exhausted jobs to a visible failed state and an alert. Provide a safe way to inspect and retry them (Mission Control for Solid Queue, the Sidekiq web UI, or a documented command). Never silently drop work.
5. **Queues and priorities.** Separate queues by urgency and cost (for example `critical`, `default`, `low`, `video`), and set worker counts per queue. Keep long jobs, such as video processing, off the queues that handle emails and webhooks.
6. **Long jobs.** Break large work into steps or batches. Record progress so a restart resumes instead of starting over. Make jobs interruptible so a deploy can stop them cleanly.
7. **Tenant context.** Pass the tenant ID explicitly and set the tenant inside the job. Never rely on request-level globals. Prevent one tenant from filling a queue by limiting concurrency per tenant where needed.
8. **Scheduling.** Use the backend's recurring job support (`config/recurring.yml` for Solid Queue, or a scheduler for Sidekiq). Make scheduled jobs safe to overlap or skip. Run them in one place only.
9. **Transactions.** Enqueue after commit (`after_commit` or `enqueue_after_transaction_commit`) so the job never runs before the data exists.
10. **Monitoring.** Track queue depth, oldest job age, failure rate, and runtime per job class. Alert on a growing backlog and on any job exhausting its retries.
11. **Tests.** Test the job's logic directly, test enqueueing, test that running twice is safe, and test the retry and discard paths.

## Output
The job code, queue and worker configuration, the schedule if any, the monitoring and alert suggestions, and a short note of how to retry or inspect failures.

## Do not
- Put secrets or full records in job arguments.
- Use `perform_now` in a request to hide slowness.
- Delete or retry production jobs in bulk without confirmation.
- Claim the retry behavior is correct without a test that exercises it.
