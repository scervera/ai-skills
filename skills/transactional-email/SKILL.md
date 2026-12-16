---
name: transactional-email
description: Set up and debug transactional email in Rails: provider setup, SPF, DKIM, DMARC, templates, async delivery, bounces, and deliverability for signup confirmations, password resets, and magic links. Use when emails are missing, landing in spam, or being added.
---

Use when adding or fixing system emails sent on behalf of the app or its tenants. Not for marketing campaigns or newsletters, which need unsubscribe handling and a separate sending setup.

## Inputs to confirm first
- The provider already in use (for example Postmark, Amazon SES, Resend, SendGrid). Read the mailer config. Ask before adding a new paid service.
- The sending domain and who controls its DNS.
- Whether emails go out under one brand or under each tenant's brand or domain.
- Which emails exist or are planned: signup confirmation, password reset, magic link, 2FA codes, invoices, notifications.

## Steps
1. **Use a dedicated sending domain.** Prefer a subdomain such as `mail.example.com` for transactional mail, separate from marketing and from the main corporate mailbox domain, so reputation problems do not spread.
2. **Authenticate the domain.** Set up SPF, DKIM, and DMARC through the provider's instructions. Start DMARC at `p=none` with a reporting address, then move to `quarantine` or `reject` once reports are clean. Give the user the exact DNS records to add; do not change DNS yourself.
3. **Rails delivery.** Configure Action Mailer for the provider through its SMTP or API gem, with credentials from environment or encrypted credentials. Send with `deliver_later` through a background job (see the background-jobs skill). Set a sensible `from`, `reply_to`, and `default_url_options` per environment.
4. **Templates.** Provide HTML and plain-text parts. Use simple, table-based, inline-styled HTML that renders in major clients and dark mode. One clear action button plus a plain link fallback. Keep a clear subject and preheader. Add Action Mailer previews so every email can be viewed in development.
5. **Link and token safety.** Reset, confirmation, and magic links must use single-use tokens that expire (for example 10 to 60 minutes), be sent over HTTPS, and never be logged. Do not include secrets or full account details in the body. Use the same response whether or not the email is registered.
6. **Multi-tenant branding.** If tenants have their own branding or sender names, resolve them on the server, escape every tenant-supplied value, and verify any tenant-owned sending domain before use. Never let a tenant send from an unverified address.
7. **Bounces and complaints.** Receive provider webhooks (verify signatures), record hard bounces and spam complaints, and add those addresses to a suppression list. Stop sending to them, and show the user a clear way to fix their address.
8. **Rate limits and abuse.** Throttle sends per recipient and per IP for resets and magic links to prevent email bombing and cost spikes.
9. **Monitoring.** Track delivered, bounced, and complained rates per email type. Alert on a rise in bounces or a drop in delivery. Keep bounce rates low and complaint rates well under the provider's limits.
10. **Test.** Send to the provider's test or sandbox mode and to a seed inbox you control. Check headers for SPF, DKIM, and DMARC pass. Run the mailer tests for each email. Do not email real customers while testing.

## Troubleshooting order
Emails not arriving: check the job ran, the provider's activity log, suppression list, then DNS authentication results, then spam placement. Emails in spam: check authentication alignment, sending domain reputation, content, and links.

## Output
Mailer code and templates, the list of DNS records and environment variables to set (names only), the webhook setup, and a checklist of what was tested and what still needs a real inbox check.

## Do not
- Put API keys or SMTP passwords in the repo.
- Send test emails to real customers or purchased lists.
- Edit DNS records or provider account settings without the user's confirmation.
- Claim deliverability is fixed until authentication and a real inbox test pass.
