---
name: backup-solution
description: Design and implement backups for a project: databases, object storage, repos, config, and secrets, with retention, monitoring, and a tested restore. Use when a project needs a backup and restore plan.
---

Use when a project needs a backup and restore plan designed and put in place: databases, file or object storage, configuration, and secrets. Not for disaster recovery of a whole company or for one-off file copies.

## Inputs to confirm first
- **What exists:** databases (for example Postgres), object storage (for example Cloudflare R2 or Stream), uploaded files, git repos, config, and secrets. Find them by reading the repo, config, and deploy setup rather than guessing.
- **Where it runs:** hosting provider, and whether managed backups already exist (check before adding more).
- **Targets:** how much data loss is acceptable (RPO) and how long recovery may take (RTO). If the user does not know, propose defaults and ask them to confirm: daily database backups kept 30 days, plus point-in-time recovery if the provider offers it.
- **Budget and constraints:** storage cost limits, compliance or customer data rules, and who should be able to restore.
- **Access:** whether this session can reach the servers and storage. If it cannot, produce the scripts and runbook for the user to run and say so.

## Design steps
1. **Inventory and classify.** List each data asset, its size, how fast it changes, and how painful losing it would be. Separate irreplaceable data (customer content, databases, uploaded video) from rebuildable data (build output, caches).
2. **Apply the 3-2-1 rule.** Keep three copies, on two kinds of storage, with one copy outside the provider and account that hold the original. State where each copy lives.
3. **Choose the method per asset:**
   - **Postgres:** use the provider's managed backups and point-in-time recovery where available. Add a scheduled logical dump (`pg_dump` in custom format, or `pg_dumpall` for roles) to a separate account or provider as the independent copy.
   - **Object storage (R2):** enable versioning or object lock if available, and replicate or sync to a second bucket in a separate account or provider. Plan for deletion protection, not only copies.
   - **Git repos:** mirror to a second remote.
   - **Config and infrastructure:** keep in git. Export dashboard-only settings (DNS records, Worker config, CI secrets list) to a file.
   - **Secrets:** store in a secret manager or password manager, with a documented recovery path. Back up secret names and where each is used, never plaintext values in the repo.
4. **Protect the backups.** Encrypt at rest and in transit. Keep backup credentials separate from production credentials and give them the minimum access. The production credentials must not be able to delete backups.
5. **Retention.** Define it per asset, for example daily for 30 days, weekly for 12 weeks, monthly for 12 months. Add lifecycle rules to enforce it and to cap cost.
6. **Schedule and monitor.** Run on a scheduler (GitHub Actions cron, provider scheduler, or a cron job). Every run must report success or failure to a place someone watches, and alert on a missed run or on a backup that is unusually small.

## Implementation steps
1. Write the design as a short document first and get the user's confirmation before creating anything that costs money, touches production, or holds credentials.
2. Implement as code in the repo: backup scripts, scheduler workflow, and lifecycle rules. Use environment variables or the CI secret store for credentials, and tell the user which secrets to add.
3. Run a first backup in a safe way, preferring a staging or read-only operation. Confirm the file exists, its size is plausible, and it can be read.
4. **Test a restore.** Restore the latest backup into a scratch database or bucket (never over production) and verify with real checks: row counts, a sample query, and a file opening correctly. A backup that has not been restored is unverified.
5. Write the restore runbook: exact commands, where backups are, who has access, expected time, and how to verify.
6. Schedule a recurring restore test, for example quarterly.

## Output
- The design document (inventory, method per asset, RPO and RTO, retention, cost estimate).
- The scripts and workflow files.
- The restore runbook.
- A checklist of what the user must do themselves (create accounts, add secrets, approve costs).
- A plain statement of what was tested and what was not.

## Do not
- Delete, overwrite, or restore over production data. Restores go to a scratch target unless the user explicitly confirms otherwise.
- Put credentials, database dumps, or customer data in the repo or in chat.
- Report the backup as working until a restore test has passed.
