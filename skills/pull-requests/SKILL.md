---
name: pull-requests
description: Write a pull request title and description from a diff, or review a diff and give a verdict. Use when preparing a branch for review or reviewing someone's changes. Not for security audits.
---

Use when writing a pull request description, preparing a branch for review, or reviewing someone else's diff. Not for writing the code itself or for security-focused audits (use the security review skill for those).

## Inputs to confirm first
- The branch or diff, and the base branch.
- The linked issue, ticket, or goal, if any.
- Whether the task is writing a PR, reviewing one, or both.

If there is no diff available, ask for it before doing anything.

## Writing a PR
1. Read the full diff and commit messages. Do not describe changes you have not seen.
2. If the diff mixes unrelated concerns, say so and suggest how to split it, for example a refactor PR separate from a feature PR.
3. Write the description with these parts:
   - **Title:** imperative, under about 70 characters, says what changes.
   - **Why:** the problem or goal in one to three sentences.
   - **What changed:** short bullets grouped by area (backend, frontend, config), not file by file.
   - **How to test:** exact commands or steps, and the expected result.
   - **Risks and rollout:** migrations, feature flags, config or env changes, and how to roll back.
   - **Screenshots** for UI changes, if the user supplies them. Do not invent them.
4. Mention only tests that exist and results the user or CI actually reported.

## Reviewing a PR
1. Read the description first, then the diff, then the tests.
2. Check, in this order: correctness, data safety (migrations, deletes, tenant scoping), error handling, tests, readability, style.
3. For each finding give: file and line, what is wrong, why it matters, and a concrete suggested fix.
4. Label each finding: **blocking**, **should fix**, or **nit**. Keep nits few.
5. Say what is good when something is genuinely well done. Do not pad.
6. End with a clear verdict: approve, approve with minor changes, or request changes.

## Output
For a PR: the title and description ready to paste. For a review: the findings list and verdict. If there are no problems, say so plainly instead of inventing some.

## Do not
- Approve, merge, push, or post comments to GitHub unless explicitly asked.
- Claim you ran tests or the code unless you did.
