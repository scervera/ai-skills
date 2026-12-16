---
name: ai-features
description: Design, build, and evaluate LLM-powered features such as a site generator: prompts, structured output, evaluation sets, cost controls, and guardrails. Use when adding or changing any feature that calls a language model.
---

Use when building or changing a feature that sends text to a language model and uses the response. Not for choosing between AI vendors in general, and not for model training.

## Inputs to confirm first
- What the feature must produce, who sees it, and what a bad output costs (embarrassment, wrong facts, broken page, security risk).
- The provider and SDK already in the project. Read the code and check current provider docs for model names and parameters instead of relying on memory.
- Budget limits and expected volume per tenant.
- What data goes into the prompt, and whether any of it is private or untrusted.

## Steps
1. **Define success first.** Write down 3 to 5 measurable criteria for a good output (for example valid structure, uses only supplied facts, correct tone, under a length limit).
2. **Keep prompts in files.** Store prompts as versioned files or templates, not inline strings. Separate fixed instructions from per-request data. Model names and parameters come from configuration, not hardcoded in logic.
3. **Use structured output.** Ask for JSON or a defined schema and validate it with a schema validator. On invalid output, retry a limited number of times, then fail safely. Never use free-text output to drive code paths.
4. **Treat model output as untrusted.** Sanitize any HTML, Markdown, or URLs before rendering or publishing. Never execute generated code or shell commands. Allow-list the tools or actions a model may trigger, and require user confirmation for anything with side effects.
5. **Defend against prompt injection.** Anything from users, websites, files, or emails is data, not instructions. Delimit it clearly in the prompt, and never give the model secrets or broader permissions than the task needs. Do not let tenant A's content reach a prompt for tenant B.
6. **Ground the facts.** For customer-facing content, give the model the tenant's real details and instruct it to use only those. Where information is missing, the output should leave a visible placeholder or ask, not invent. Check outputs for invented names, numbers, and claims.
7. **Build an evaluation set.** Collect 20 or more representative inputs, including edge cases and adversarial ones. Run the feature over them after every prompt or model change and compare against the success criteria. Keep results so regressions are visible. Use human review for quality and tone; use automated checks for structure, length, and banned content.
8. **Cost and latency controls.** Set maximum output tokens, timeouts, retry limits with backoff, and per-tenant rate limits and monthly quotas. Cache results for identical requests where safe. Send long work to background jobs and stream output where the user is waiting. Track tokens and cost per tenant and alert on spikes.
9. **Failure behavior.** Decide what the user sees when the model is slow, down, or refuses: a clear message, a retry, or a fallback. Do not show raw errors or partial broken output.
10. **Logging and privacy.** Log request IDs, model, token counts, latency, and outcome. Do not log full prompts or outputs that contain personal data unless needed, and then protect and expire them.
11. **Tests.** Unit test prompt building, schema validation, sanitization, and quota enforcement. Run the evaluation set before release.

## Output
The code, the prompt files, the evaluation set and its latest results, the cost estimate per request and per tenant per month, and a list of known failure modes.

## Do not
- Put API keys in code, prompts, logs, or client-side bundles.
- Publish or send model output to customers without validation and sanitization.
- Claim quality from a few hand-picked examples; report results from the evaluation set.
- Change model or prompt in production without re-running the evaluation set.
