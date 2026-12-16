---
name: billing-stripe
description: Design and implement subscription billing in a Rails and Next.js multi-tenant app using Stripe: plans, checkout, webhooks, entitlements, failed payments, and per-tenant limits. Use when adding or changing paid plans or payment handling.
---

Use when adding or changing subscriptions, plans, usage limits, invoices, or payment webhooks. Assume Stripe unless the project already uses another processor; if it does, ask before switching. Not legal, tax, or accounting advice.

## Inputs to confirm first
- Plans and prices, billing interval, trial rules, and what each plan allows (features and usage limits).
- Whether billing belongs to a tenant (account) rather than a user, and who can manage it.
- Currencies, tax handling (for example Stripe Tax), and whether invoices need custom details.
- Existing payment code and Stripe account mode. Work in Stripe test mode only unless the user explicitly says otherwise.

## Design rules
- **Stripe is the source of truth for money; your database is the source of truth for access.** Keep a local `subscriptions` record per tenant (stripe customer ID, subscription ID, plan, status, current period end, cancel-at-period-end) updated from webhooks.
- **Never trust the client.** Entitlements come from the local subscription record, not from a redirect URL or a client-sent plan.
- **Hosted pages first.** Use Stripe Checkout for signup and the Customer Portal for card updates, plan changes, and cancellation. Do not build a custom card form unless required, and never handle raw card numbers.

## Steps
1. **Models and migrations.** Add customer and subscription fields to the tenant, a table of processed webhook event IDs, and a plan catalog (in code or the database) that maps Stripe price IDs to internal plans and limits.
2. **Checkout.** A server endpoint creates a Checkout Session for the tenant with the price, trial settings, and `client_reference_id` or metadata containing the tenant ID. Success and cancel URLs return to the app.
3. **Webhooks.** Verify the Stripe signature on every request using the raw body. Handle at least: `checkout.session.completed`, `customer.subscription.created`, `customer.subscription.updated`, `customer.subscription.deleted`, `invoice.paid`, `invoice.payment_failed`. Record each event ID and skip repeats. Make handlers idempotent and process heavy work in a background job. Return 2xx quickly.
4. **Entitlements.** One class decides what a tenant may do (plan, status, limits). Controllers and the UI call it. Status `active` and `trialing` allow access; define what `past_due`, `unpaid`, and `canceled` allow.
5. **Failed payments.** Use Stripe's retry settings, email the tenant billing contact, show an in-app banner, and apply a grace period before restricting features. Never delete tenant data on non-payment without a documented retention process.
6. **Plan changes and cancellation.** Send users to the Customer Portal, handle proration as configured in Stripe, and apply changes only when the webhook confirms them.
7. **Usage limits.** Count usage per tenant per period, enforce limits server-side, and show remaining usage. Decide whether to block, warn, or bill overage.
8. **Mobile apps.** If the mobile apps sell digital subscriptions, flag that Apple and Google require their in-app purchase systems for many digital goods, and ask the user how to handle it before building. Otherwise, send mobile users to the web to manage billing.
9. **Tests.** Use Stripe test mode and the Stripe CLI to replay webhooks. Cover: signature failure, duplicate events, out-of-order events, payment failure then recovery, cancellation, plan upgrade and downgrade, and tenant isolation.

## Output
Code and migrations, the list of environment variables to set (names only), the Stripe dashboard setup steps the user must do (products, prices, webhook endpoint, portal settings), and a table of webhook event to resulting local state.

## Do not
- Put Stripe secret keys or webhook secrets in the repo, logs, or client code.
- Switch to live mode, create real charges, issue refunds, or change prices in the dashboard. The user does that.
- Grant access based on the success redirect alone.
- Claim billing works until test-mode webhook tests pass.
