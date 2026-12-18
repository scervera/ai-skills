// Checks every internal link, image and #anchor in the built site (dist/). External links
// aren't fetched. Run after `npm run build`; exits 1 if anything is broken.
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";

const DIST = "dist";
/** Paths the Worker answers itself (src/worker/handler.ts). */
const { redirects } = JSON.parse(readFileSync("site.config.json", "utf8"));
const WORKER_PATHS = new Set(["/preview/logout", ...Object.keys(redirects).map((p) => p.replace(/\/$/, ""))]);

const pages = readdirSync(DIST, { recursive: true }).map(String).filter((f) => f.endsWith(".html"));
const read = (file) => readFileSync(join(DIST, file), "utf8");

function fileFor(path) {
  for (const f of [path.slice(1), join(path.slice(1), "index.html"), `${path.slice(1)}.html`]) {
    const full = join(DIST, f);
    if (existsSync(full) && statSync(full).isFile()) return f;
  }
  return null;
}

/** The addresses in a srcset value. Each is a run without spaces, optionally followed by a size
 *  descriptor (400w, 2x); commas inside an address are kept, as the HTML spec says. */
function srcsetUrls(value) {
  const urls = [];
  let rest = value;
  for (;;) {
    const m = rest.match(/^[\s,]*(\S+)/);
    if (!m) break;
    rest = rest.slice(m[0].length);
    let url = m[1];
    if (url.endsWith(",")) url = url.replace(/,+$/, "");
    else rest = rest.slice(rest.match(/^[^,]*,?/)[0].length);
    if (url) urls.push(url);
  }
  return urls;
}

const problems = [];
let checked = 0;
for (const page of pages) {
  const here = "/" + page.replaceAll("\\", "/").replace(/index\.html$/, "");
  for (const [, attr, raw] of read(page).matchAll(/\s(href|src|srcset)="([^"]*)"/g)) {
    if (raw === "") problems.push(`${here}: empty link`);
    // A srcset holds several addresses ("a.webp 400w, b.webp 800w"), so check each one.
    for (const value of attr === "srcset" ? srcsetUrls(raw) : [raw]) {
      const url = new URL(value.replaceAll("&amp;", "&"), `https://site.invalid${here}`);
      if (url.origin !== "https://site.invalid") continue;
      checked++;
      const path = decodeURIComponent(url.pathname);
      if (WORKER_PATHS.has(path.replace(/\/$/, ""))) continue;
      const file = fileFor(path);
      if (!file) problems.push(`${here}: ${value} doesn't exist`);
      else if (url.hash && !read(file).includes(`id="${url.hash.slice(1)}"`)) problems.push(`${here}: ${value} has no such anchor`);
    }
  }
}

for (const p of problems) console.error(`FAIL  ${p}`);
console.log(`${checked} internal links checked on ${pages.length} pages, ${problems.length} broken`);
process.exit(problems.length ? 1 : 0);
