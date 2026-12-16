// After a deploy: checks that the live site behaves as its settings say. Exits 1 on a failure.
// Usage: node scripts/check-deploy.mjs [https://name.account.workers.dev]
// Without an address it checks the real domain, once wrangler.jsonc has a route for it.
import { readJsonc, readSite, routePatterns } from "./lib.mjs";

const site = readSite();
const wrangler = readJsonc("wrangler.jsonc");
const attached = site.host && routePatterns(wrangler).some((p) => p.split("/")[0] === site.host);
const given = process.argv[2];
const origin = given ? new URL(given).origin : attached ? `https://${site.host}` : null;
if (!origin) {
  console.log("The domain isn't attached yet, so there is nothing to check. Pass the workers.dev address to check that.");
  process.exit(0);
}

let failed = false;
async function check(what, url, expected) {
  let got;
  // A new deployment, DNS record or certificate can take a little while to answer.
  for (let attempt = 0; attempt < 4; attempt++) {
    if (attempt) await new Promise((r) => setTimeout(r, 5000));
    try {
      const r = await fetch(url, { redirect: "manual", signal: AbortSignal.timeout(20_000) });
      const to = r.headers.get("location");
      got = to ? `${r.status} ${new URL(to, url).href}` : String(r.status);
    } catch (e) {
      got = `no answer (${e.cause?.code ?? e.message})`;
    }
    if (expected.test(got)) return console.log(`ok    ${what}`);
  }
  failed = true;
  console.log(`FAIL  ${what}: got ${got}`);
}
const literal = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const goesTo = (url, status = "30[1278]") => new RegExp(`^${status} ${literal(url)}$`);

await check("home page", `${origin}/`, /^200$/);
await check("robots.txt", `${origin}/robots.txt`, /^200$/);
if (wrangler.vars.SITE_MODE === "live") {
  await check("the preview form is gone", `${origin}/preview`, /^404$/);
  await check("a page that doesn't exist", `${origin}/no-such-page-check`, /^404$/);
} else {
  await check("the password form", `${origin}/preview`, /^200$/);
  await check("other pages are closed to the public", `${origin}/no-such-page-check`, goesTo(`${origin}/`));
}
if (!given || new URL(given).hostname === site.host) {
  await check("http redirects to https", `http://${site.host}/`, goesTo(`https://${site.host}/`));
  for (const host of site.redirectHosts) await check(`${host} redirects`, `https://${host}/x?y=1`, goesTo(`https://${site.host}/x?y=1`, "301"));
}
process.exit(failed ? 1 : 0);
