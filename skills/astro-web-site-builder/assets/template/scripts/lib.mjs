import { readFileSync } from "node:fs";

/** Reads wrangler.jsonc: JSON with comments and trailing commas. Strings are left alone. */
export function readJsonc(file) {
  const noComments = readFileSync(file, "utf8").replace(
    /"(?:\\.|[^"\\])*"|\/\/[^\n]*|\/\*[\s\S]*?\*\//g,
    (m) => (m[0] === '"' ? m : ""),
  );
  return JSON.parse(noComments.replace(/"(?:\\.|[^"\\])*"|,(?=\s*[}\]])/g, (m) => (m[0] === '"' ? m : "")));
}

export const readSite = () => JSON.parse(readFileSync("site.config.json", "utf8"));

/** The route patterns in wrangler.jsonc, whichever way they are written. */
export const routePatterns = (wrangler) =>
  [...(wrangler.routes ?? []), ...(wrangler.route ? [wrangler.route] : [])].map((r) => (typeof r === "string" ? r : r.pattern));

/** The addresses in a srcset value. Each is a run without spaces, optionally followed by a size
 *  descriptor (400w, 2x); commas inside an address are kept, as the HTML spec says. */
export function srcsetUrls(value) {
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
