---
name: site-gen-qa
description: Quality-check an AI-generated customer website in a multi-tenant site builder before it goes live. Covers tenant isolation, content, links, accessibility, performance, SEO, security, and domain setup. Use before publishing or re-publishing a generated site.
---

Use when a generated site (for example from an Astro or Next.js template) is about to be published, or after a change to the generator or templates. Not for general code review (use rails-nextjs-dev or pull-requests).

## Inputs to confirm first
- The tenant and the staging or preview URL of the site. Do not test a live production site you were not asked to test.
- The template or generator version that produced it.
- The tenant's expected content: name, logo, pages, contact details, and domain.
- What tools are available to run: a browser or Playwright, Lighthouse, an accessibility checker such as axe, and a link checker. If one is missing, say what was not checked.

## Checks, in order
1. **Tenant isolation (blocking).** Search the built output for any other tenant's name, domain, email, phone number, logo, or asset URLs. Confirm assets, API calls, cache keys, and analytics IDs all belong to this tenant. Any cross-tenant leak is critical.
2. **Content.** Look for leftover placeholder text (lorem ipsum, "Your Business Here"), template defaults, missing or wrong contact details, wrong dates, and AI-generated claims that are not supported by the tenant's supplied information. Flag invented facts such as addresses, hours, awards, or staff names.
3. **Links and media.** Crawl every page. Report broken internal and external links, missing images, oversized images, and missing alt text.
4. **Accessibility.** Run an automated checker on each page type. Also check one heading per page with a logical order, color contrast, keyboard focus and tab order, form labels, and a visible skip link or landmarks.
5. **Performance.** Run Lighthouse on mobile for the home page and one inner page. Report LCP, CLS, and total page weight. Flag images that are not resized or lazy loaded.
6. **SEO.** Check title and meta description per page, one canonical URL, sitemap and robots files, and Open Graph tags. Staging and preview sites must be `noindex`; the live site must not be.
7. **Security.** Confirm generated HTML is sanitized, with no inline script from generated content, no untrusted embeds, and external scripts limited to known ones. Check security headers (CSP, HSTS, no mixed content) and that forms post to the right tenant endpoint with spam protection.
8. **Responsive and forms.** View at phone, tablet, and desktop widths. Submit each form with test data and confirm delivery to the tenant, not to a default address.
9. **Domain and SSL.** Confirm the custom domain resolves, certificate is valid, www and apex redirect consistently, and HTTP redirects to HTTPS.

## Output
A report with a pass or fail for each check, findings grouped as critical, high, medium, and low (each with page, evidence, and a suggested fix), the list of checks that could not be run, and a clear verdict: ready to publish, ready after fixes, or blocked. Any critical finding means blocked.

## Do not
- Publish, change DNS, or edit the tenant's site unless asked.
- Submit forms on a live site or send real emails to customers during testing.
- Mark a check as passed if it was not actually run.
