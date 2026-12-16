// Checks the site's settings after a build: site.config.json against wrangler.jsonc, the
// redirects, the contrast of the colours, and placeholders that are still there. Placeholders
// and drafts are warnings while SITE_MODE is "preview" and errors once it is "live", or with
// --strict. Exits 1 on an error.
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { readJsonc, readSite, routePatterns } from "./lib.mjs";

const site = readSite();
const wrangler = readJsonc("wrangler.jsonc");
const errors = [];
const warnings = [];
const mode = wrangler.vars?.SITE_MODE;
const strict = mode === "live" || process.argv.includes("--strict");
const unfinished = strict ? errors : warnings;

// --- Settings
const HOST = /^(?=.{1,253}$)([a-z0-9]([a-z0-9-]*[a-z0-9])?\.)+[a-z][a-z0-9-]*[a-z0-9]$/;
if (!["preview", "live"].includes(mode)) errors.push(`SITE_MODE in wrangler.jsonc is ${JSON.stringify(mode)}: use "preview" or "live"`);
if (wrangler.assets?.run_worker_first !== true) errors.push("assets.run_worker_first in wrangler.jsonc must be true, or pages skip the password gate");
for (const key of ["name", "description"]) if (!site[key]) errors.push(`"${key}" in site.config.json is empty`);
for (const h of [site.host, ...site.redirectHosts].filter(Boolean)) if (!HOST.test(h)) errors.push(`"${h}" in site.config.json isn't a plain lowercase hostname`);
if (site.host && site.redirectHosts.includes(site.host)) errors.push(`redirectHosts includes the main host, ${site.host}`);
if (!site.host && site.redirectHosts.length) errors.push("redirectHosts needs a main host");
for (const p of routePatterns(wrangler)) {
  const h = p.split("/")[0];
  if (![site.host, ...site.redirectHosts].includes(h)) errors.push(`the route ${p} in wrangler.jsonc doesn't match a host in site.config.json`);
}

// --- Redirects
const built = (path) => {
  const p = decodeURIComponent(path).replace(/[?#].*$/, "").replace(/\/+$/, "");
  return ["", ".html", "/index.html"].some((end) => {
    const f = p + end;
    return f !== "" && existsSync(join("dist", f)) && /\.[a-z0-9]+$/i.test(f);
  });
};
const plain = (path) => decodeURIComponent(path).replace(/[?#].*$/, "").replace(/(.)\/+$/, "$1");
const sources = new Map(Object.keys(site.redirects).map((p) => [plain(p), p]));
if (!existsSync("dist")) errors.push("dist/ doesn't exist: run npm run build first");
else
  for (const [from, to] of Object.entries(site.redirects)) {
    if (!from.startsWith("/") || /[?#]/.test(from)) errors.push(`redirect "${from}": use a path such as /old-page, without ? or #`);
    else if (from === "/" || built(from)) errors.push(`redirect "${from}" hides a page that exists`);
    if (/^https?:\/\//.test(to)) continue;
    if (!to.startsWith("/") || to.startsWith("//")) errors.push(`redirect "${from}": "${to}" must be a path or a full URL`);
    else if (sources.has(plain(to))) errors.push(`redirect "${from}" leads to another redirect, "${to}"`);
    else if (!built(to)) errors.push(`redirect "${from}" leads to "${to}", which doesn't exist`);
  }

// --- Colours: WCAG AA, 4.5:1 for text
const css = readFileSync("src/styles/global.css", "utf8").replace(/\/\*[\s\S]*?\*\//g, "");
const blocks = [...css.matchAll(/:root\s*\{([^}]*)\}/g)].map((m) =>
  Object.fromEntries([...m[1].matchAll(/--([\w-]+):\s*([^;]+);/g)].map((x) => [x[1], x[2].trim()])),
);
const luminance = (hex) => {
  const full = hex.length === 4 ? hex.replace(/[0-9a-f]/gi, "$&$&") : hex;
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(full.slice(i, i + 2), 16) / 255).map((c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const PAIRS = [
  ...["fg", "muted", "subtle", "accent-text", "accent-display", "danger-text"].flatMap((t) => [[t, "bg"], [t, "surface"]]),
  ["on-accent", "accent"],
  ["notice-fg", "notice-bg"],
  ["fg", "field"],
];
blocks.forEach((block, i) => {
  const tokens = { ...blocks[0], ...block };
  for (const [text, back] of PAIRS) {
    const [a, b] = [tokens[text], tokens[back]];
    if (!a || !b) continue;
    if (![a, b].every((c) => /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.test(c))) {
      warnings.push(`contrast of --${text} on --${back} wasn't checked: use hex colours for both`);
      continue;
    }
    const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
    const ratio = (hi + 0.05) / (lo + 0.05);
    if (ratio < 4.5) errors.push(`--${text} (${a}) on --${back} (${b}) has contrast ${ratio.toFixed(2)}:1${i ? " in the second theme" : ""}; text needs 4.5:1`);
  }
});

// --- Placeholders and drafts
for (const root of ["src", "public"])
  for (const f of readdirSync(root, { recursive: true, withFileTypes: true })) {
    const file = join(f.parentPath, f.name);
    if (!f.isFile() || !/\.(astro|ts|css|md|mdx|json|html|svg)$/.test(f.name)) continue;
    const body = readFileSync(file, "utf8");
    body.split("\n").forEach((line, i) => {
      const todo = line.match(/TODO\(site\):?\s*(.*)/);
      if (todo) unfinished.push(`${file}:${i + 1} TODO(site): ${todo[1].replace(/\s*(\*\/\}?|-->)\s*$/, "")}`);
    });
    if (/<Text\b[^>]*\sdraft(\s|>|=\{true\})/.test(body)) unfinished.push(`${file} is still marked as a draft`);
  }

for (const w of warnings) console.warn(`warn  ${w}`);
for (const e of errors) console.error(`FAIL  ${e}`);
console.log(`Site settings checked (${mode} mode): ${errors.length} errors, ${warnings.length} warnings`);
process.exit(errors.length ? 1 : 0);
