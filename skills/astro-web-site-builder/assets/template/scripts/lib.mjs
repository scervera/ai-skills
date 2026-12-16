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
