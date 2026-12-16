// Copies finished screenshots into a website as WebP: full size or cropped, sRGB, no metadata.
//   node import-shots.mjs <folder with PNGs> <folder in the site> [--crops crops.json] <name>...
// Run it from a project that has sharp installed (Astro and Next.js usually do). The originals
// stay where they are, outside the repo. Crops are in the original's pixels, for example:
//   { "insights": { "left": 0, "top": 0, "width": 1640, "height": 1264 },
//     "tags-close": { "from": "ai-tags", "left": 284, "top": 660, "width": 960, "height": 740 } }
import { access, mkdir, readFile } from "node:fs/promises";
import { createRequire } from "node:module";
import { join } from "node:path";
import { parseArgs } from "node:util";

const { values: opt, positionals } = parseArgs({ allowPositionals: true, options: { crops: { type: "string" } } });
const [from, to, ...names] = positionals;
if (!names.length) {
  console.error("Usage: node import-shots.mjs <folder with PNGs> <folder in the site> [--crops crops.json] <name>...");
  process.exit(2);
}
const sharp = createRequire(join(process.cwd(), "package.json"))("sharp");
const crops = opt.crops ? JSON.parse(await readFile(opt.crops, "utf8")) : {};
const exists = (file) => access(file).then(() => true, () => false);

await mkdir(to, { recursive: true });
for (const name of names) {
  const { from: source = name, ...crop } = crops[name] ?? {};
  let copied = 0;
  for (const scheme of ["dark", "light"]) {
    const file = join(from, `${source}-${scheme}.png`);
    if (!(await exists(file))) continue;
    const image = sharp(file); // converts to sRGB and drops metadata unless told otherwise
    if (crop.width) image.extract(crop);
    const out = join(to, `${name}-${scheme}.webp`);
    const { width, height, size } = await image.webp({ quality: 92 }).toFile(out);
    console.log(`${out}  ${width} x ${height}  ${Math.round(size / 1024)} KB`);
    copied++;
  }
  if (!copied) throw new Error(`No ${source}-dark.png or ${source}-light.png in ${from}`);
}
