// @ts-check
import { readFileSync } from "node:fs";
import { defineConfig } from "astro/config";
import tailwindcss from "@tailwindcss/vite";

const { host } = JSON.parse(readFileSync(new URL("./site.config.json", import.meta.url), "utf8"));

// A fully static build. The Cloudflare Worker in src/worker/ serves it, and runs first on
// every request (the pre-launch password gate, redirects). See README.md.
export default defineConfig({
  site: host ? `https://${host}` : undefined,
  output: "static",
  trailingSlash: "ignore",
  // /about is about.html, so links don't go through a redirect to /about/.
  build: { format: "file" },
  // Compressing drops the space between a line of text and a link on the next line.
  compressHTML: false,
  vite: { plugins: [tailwindcss()] },
});
