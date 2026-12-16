---
name: tech-docs
description: Write technical documentation: READMEs, how-to guides, runbooks, and blameless postmortems. Use when turning code, config, or an incident into a document someone else can follow.
---

Use when turning a system, process, or incident into written documentation: a README, how-to guide, runbook, or postmortem. Not for marketing copy or for changing the code being documented.

## Inputs to confirm first
- The document type and its reader (new developer, on-call engineer, customer-facing support, or the future you).
- The source material: code, config, notes, logs, timeline, chat history. Read it directly rather than relying on memory.
- For a postmortem: the incident start and end times, impact, and who or what was involved.

If facts are missing, mark them `TODO: confirm` in the draft. Never invent commands, timestamps, versions, or causes.

## Choose the structure
- **README:** what it is, quick start (copy-pasteable commands), configuration and environment variables, project layout, how to test, how to deploy, where to get help.
- **How-to guide:** goal, prerequisites, numbered steps with the expected result of each, troubleshooting.
- **Runbook:** when to use it (the alert or symptom), impact, numbered diagnosis and fix steps with exact commands, how to verify recovery, rollback, and who to escalate to.
- **Postmortem:** summary, impact, timeline (with times), root cause, what went well, what went badly, and action items each with an owner and a due date. Keep it blameless: describe what the system and process allowed, not who erred.

## Steps
1. Read the source material and list what the reader needs to do or understand.
2. Draft using the structure above. Lead with the most important information.
3. Use exact commands in code blocks, and exact names of services, files, and environment variables as they appear in the repo.
4. Run through the document as the reader: could they complete the task using only this page? Add missing prerequisites and expected outputs.
5. Remove anything stale, duplicated, or obvious.

## Output
The finished document in Markdown, plus a short list of `TODO: confirm` items and any assumptions made. Say where it should be saved if the user has not said.

## Do not
- Include secrets, tokens, or customer data. Use placeholders such as `<API_TOKEN>`.
- State a root cause as fact when the evidence only suggests it; label it as likely.
