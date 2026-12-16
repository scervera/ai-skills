#!/usr/bin/env node
// Creates a site project from assets/template.
// Usage: node create.mjs --dir <new folder> --answers <answers.json> [--blog]
//
// answers.json: { "name", "description", "contactEmail"?, "host"?, "redirectHosts"?, "workerName"? }
// The folder must be new or empty (a .git folder is fine). Nothing existing is overwritten.
import { randomBytes, createHash } from "node:crypto";
import { cpSync, existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";

const fail = (message) => {
  console.error(`create: ${message}`);
  process.exit(1);
};

const { values } = parseArgs({ options: { dir: { type: "string" }, answers: { type: "string" }, blog: { type: "boolean", default: false } } });
if (!values.dir || !values.answers) fail("use --dir <new folder> --answers <answers.json> [--blog]");

const a = JSON.parse(readFileSync(values.answers, "utf8"));
const KEYS = ["name", "description", "contactEmail", "host", "redirectHosts", "workerName"];
const unknown = Object.keys(a).filter((k) => !KEYS.includes(k));
if (unknown.length) fail(`unknown keys in the answers: ${unknown.join(", ")} (known: ${KEYS.join(", ")})`);
for (const k of ["name", "description"]) if (typeof a[k] !== "string" || !a[k].trim()) fail(`"${k}" is required`);
if (/[\r\n]/.test(a.name + a.description)) fail("name and description must each be one line");

const HOST = /^(?=.{1,253}$)([a-z0-9]([a-z0-9-]*[a-z0-9])?\.)+[a-z][a-z0-9-]*[a-z0-9]$/;
const host = a.host ?? "";
const redirectHosts = a.redirectHosts ?? [];
if (!Array.isArray(redirectHosts)) fail("redirectHosts must be a list");
for (const h of [host, ...redirectHosts].filter(Boolean)) if (!HOST.test(h)) fail(`"${h}" must be a plain lowercase hostname such as www.example.com`);
if (redirectHosts.length && !host) fail("redirectHosts needs a host");
const contactEmail = a.contactEmail ?? "";
if (contactEmail && !/^[^\s@"<>]+@[^\s@"<>]+\.[^\s@"<>]+$/.test(contactEmail)) fail(`"${contactEmail}" isn't an email address`);

const slug = (s) => s.normalize("NFKD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
const workerName = a.workerName ?? (slug(a.name).slice(0, 49).replace(/-+$/, "") || "web") + "-site";
if (!/^[a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?$/.test(workerName)) fail(`"${workerName}" isn't a valid Worker name: lowercase letters, digits and hyphens, at most 63`);

const dir = resolve(values.dir);
if (existsSync(dir) && readdirSync(dir).some((f) => f !== ".git" && f !== ".DS_Store")) fail(`${dir} isn't empty`);

const assets = join(dirname(fileURLToPath(import.meta.url)), "..", "assets");
mkdirSync(dir, { recursive: true });
// Anything a test run left in the template stays behind.
const LEFTOVERS = new Set(["node_modules", "dist", ".astro", ".wrangler", ".dev.vars", ".DS_Store"]);
const filter = (src) => !LEFTOVERS.has(src.split(/[\\/]/).pop());
cpSync(join(assets, "template"), dir, { recursive: true, filter });
if (values.blog) cpSync(join(assets, "blog"), dir, { recursive: true, filter });

// Each Worker in an account needs its own rate limit namespace: derive one from the name.
const rateLimitId = String(10_000 + (createHash("sha256").update(workerName).digest().readUInt32BE(0) % 2_000_000_000));
const xml = (s) => s.replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`);
const replacements = { SITE_NAME: a.name.trim(), WORKER_NAME: workerName, RATE_LIMIT_ID: rateLimitId, INITIAL: xml([...a.name.trim()][0].toUpperCase()) };
for (const file of ["package.json", "package-lock.json", "wrangler.jsonc", "README.md", "PLAN.md", "CLAUDE.md", "public/favicon.svg"]) {
  const path = join(dir, file);
  writeFileSync(path, readFileSync(path, "utf8").replace(/__([A-Z]+(?:_[A-Z]+)*)__/g, (m, k) => replacements[k] ?? m));
}

const config = { name: a.name.trim(), description: a.description.trim(), host, redirectHosts, contactEmail, redirects: {} };
writeFileSync(join(dir, "site.config.json"), JSON.stringify(config, null, 2) + "\n");

if (values.blog) {
  const path = join(dir, "src/config.ts");
  writeFileSync(path, readFileSync(path, "utf8").replace("NAV: NavLink[] = []", 'NAV: NavLink[] = [{ href: "/blog", label: "Blog" }]'));
}

// Secrets for this computer only. The deployed site gets its own, set with wrangler.
writeFileSync(
  join(dir, ".dev.vars"),
  `# For \`npm run preview\` on this computer only. Never commit.\nPREVIEW_PASSWORD=${randomBytes(6).toString("hex")}\nPREVIEW_COOKIE_SECRET=${randomBytes(32).toString("hex")}\n`,
  { mode: 0o600 },
);

const left = readdirSync(dir, { recursive: true, withFileTypes: true })
  .filter((f) => f.isFile())
  .map((f) => join(f.parentPath, f.name))
  .filter((f) => /__(SITE_NAME|DESCRIPTION|HOST|EMAIL|WORKER_NAME|RATE_LIMIT_ID|INITIAL)__/.test(readFileSync(f, "utf8")));
if (left.length) fail(`placeholders left in: ${left.join(", ")}`);

console.log(`Created ${dir}
Worker name: ${workerName}
Next, in that folder: npm ci && npm run verify`);
