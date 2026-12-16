// Takes dark and light screenshots of a web app from a list of screens.
//   node web-shots.mjs screens.mjs --out <folder> [--only a,b] [--scheme dark,light] [--controls]
// Run it from a project that has Playwright installed. assets/screens.example.mjs shows the list's
// format. --controls also prints the controls on each page, to help write `prepare` steps.
// Exits with 1 if any shot had a problem; those are saved as <name>-<scheme>.PROBLEM.png.
import { mkdir, rm } from "node:fs/promises";
import { createRequire } from "node:module";
import { join, resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { parseArgs } from "node:util";

const { values: opt, positionals } = parseArgs({
  allowPositionals: true,
  options: {
    out: { type: "string" },
    only: { type: "string" },
    scheme: { type: "string", default: "dark,light" },
    controls: { type: "boolean", default: false },
  },
});
if (positionals.length !== 1 || !opt.out) {
  console.error("Usage: node web-shots.mjs <screens.mjs> --out <folder> [--only a,b] [--scheme dark,light] [--controls]");
  process.exit(2);
}
const schemes = opt.scheme.split(",");
if (schemes.some((s) => s !== "dark" && s !== "light")) throw new Error("--scheme takes dark, light or dark,light");

const { default: config } = await import(pathToFileURL(resolve(positionals[0])));
const { baseURL, screens, setup, busy = [], forbid = [], allowRemote = false, context = {} } = config;
const host = new URL(baseURL).hostname;
if (!allowRemote && !["localhost", "127.0.0.1", "[::1]"].includes(host) && !host.endsWith(".localhost")) {
  throw new Error(`${host} isn't this computer. Use a test server with demo data, or set allowRemote: true if it is one.`);
}
const only = opt.only?.split(",");
const unknown = (only ?? []).filter((n) => !screens.some((s) => s.name === n));
if (unknown.length) throw new Error(`No screen called ${unknown.join(", ")}`);

/** Playwright comes from the project, not from this skill's folder. */
function playwright() {
  const require = createRequire(join(process.cwd(), "package.json"));
  for (const name of ["playwright", "@playwright/test", "playwright-core"]) {
    try {
      return require(name);
    } catch (e) {
      if (e.code !== "MODULE_NOT_FOUND") throw e;
    }
  }
  throw new Error("Playwright isn't installed here. Run this from a project that has it.");
}

const DEVICES = {
  desktop: { viewport: { width: 1280, height: 800 }, deviceScaleFactor: 2 },
  phone: { viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true },
};

/** Waits until nothing is loading: requests, spinners, pictures in view and fonts. */
async function settle(page) {
  await page.waitForLoadState("networkidle", { timeout: 10_000 }).catch(() => {}); // never idle with polling
  await page
    .waitForFunction(
      (selectors) => {
        const inView = (e) => {
          const r = e.getBoundingClientRect();
          return r.width > 0 && r.height > 0 && r.bottom > 0 && r.top < innerHeight && r.right > 0 && r.left < innerWidth;
        };
        return (
          !selectors.some((s) => [...document.querySelectorAll(s)].some(inView)) &&
          [...document.images].filter(inView).every((i) => i.complete && i.naturalWidth > 0)
        );
      },
      ['[aria-busy="true"]', '[role="progressbar"]', ".animate-spin", ...busy],
      { timeout: 15_000 },
    )
    .catch(() => {
      throw new Error("still loading after 15 seconds, or a picture is broken");
    });
  await page.evaluate(() => document.fonts.ready.then(() => {}));
  await page.waitForTimeout(600);
}

/** How many of the `forbid` entries are in the page's text or fields. */
async function forbidden(page) {
  const text = await page.evaluate(() =>
    [
      document.body.innerText,
      ...[...document.querySelectorAll("input:not([type=password]), textarea")].map((e) => e.value),
    ].join("\n"),
  );
  const has = (f) => (f instanceof RegExp ? text.search(f) >= 0 : text.toLowerCase().includes(f.toLowerCase()));
  return forbid.filter(has).length;
}

const listControls = () =>
  [...document.querySelectorAll("button, a, input, select, textarea, [role=button], [role=tab]")]
    .filter((e) => e.getClientRects().length)
    .map((e) => {
      const label = e.getAttribute("aria-label") || e.innerText || e.placeholder || e.type || "";
      return `${e.getAttribute("role") ?? e.localName}: ${label.trim().slice(0, 50)}`;
    })
    .join(" | ");

async function capture(browser, screen, scheme) {
  const problems = [];
  const device = DEVICES[screen.device ?? "desktop"];
  const ctx = await browser.newContext({
    baseURL,
    locale: "en-US",
    reducedMotion: "reduce",
    ...device,
    ...context,
    ...screen.context,
    colorScheme: scheme,
  });
  try {
    await setup?.(ctx, { scheme });
    const page = await ctx.newPage();
    try {
      const response = await page.goto(screen.path);
      if (response && !response.ok()) throw new Error(`the page answered ${response.status()}`);
      await settle(page);
      if (screen.prepare) {
        await screen.prepare(page, { scheme });
        await settle(page);
      }
    } catch (e) {
      problems.push(e.message.split("\n")[0]);
    }
    // The entries themselves are private, so the output only counts them.
    const count = await forbidden(page);
    if (count) problems.push(`text that must not be public (${count} of the forbid entries)`);

    // A failed retake mustn't leave an older picture that passes for the new one.
    const base = join(opt.out, `${screen.name}-${scheme}`);
    await rm(`${base}.png`, { force: true });
    await rm(`${base}.PROBLEM.png`, { force: true });
    await page.screenshot({ path: problems.length ? `${base}.PROBLEM.png` : `${base}.png` });
    console.log(problems.length ? "PROBLEM" : "ok     ", `${screen.name}-${scheme}`, problems.join("; "));
    if (opt.controls) console.log(`        ${await page.evaluate(listControls)}`);
  } finally {
    await ctx.close();
  }
  return problems.length === 0;
}

const wanted = screens.filter((s) => !only || only.includes(s.name));
for (const s of wanted) {
  if (s.device && !DEVICES[s.device]) throw new Error(`${s.name}: device must be ${Object.keys(DEVICES).join(" or ")}`);
}
await mkdir(opt.out, { recursive: true });
const browser = await playwright().chromium.launch();
let failed = 0;
try {
  for (const screen of wanted) {
    for (const scheme of schemes) if (!(await capture(browser, screen, scheme))) failed++;
  }
} finally {
  await browser.close();
}
if (failed) {
  console.error(`${failed} shot(s) had a problem`);
  process.exit(1);
}
