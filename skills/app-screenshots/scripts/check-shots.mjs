// Checks finished PNG screenshots before they're reviewed by eye, and before they're published.
//   node check-shots.mjs <folder> [--single name,name] [--min-width 1170]
// Fails on: a missing dark or light version, versions of different sizes, narrow pictures,
// unexpected metadata, and leftover *.PROBLEM.png files. It can't see what is *in* a picture:
// open every one. Uses only Node.
import { readdir, readFile } from "node:fs/promises";
import { join } from "node:path";
import { parseArgs } from "node:util";

const { values: opt, positionals } = parseArgs({
  allowPositionals: true,
  options: { single: { type: "string", default: "" }, "min-width": { type: "string", default: "1170" } },
});
if (positionals.length !== 1) {
  console.error("Usage: node check-shots.mjs <folder> [--single name,name] [--min-width 1170]");
  process.exit(2);
}
const folder = positionals[0];
const single = opt.single.split(",").filter(Boolean); // shots that exist in one version only
const minWidth = Number(opt["min-width"]);

/** Size, transparency and the kinds of metadata in a PNG. */
function readPng(data) {
  if (data.length < 33 || data.readUInt32BE(0) !== 0x89504e47) throw new Error("not a PNG");
  const png = { width: data.readUInt32BE(16), height: data.readUInt32BE(20), alpha: data[25] === 4 || data[25] === 6, notes: [] };
  for (let at = 8; at + 8 <= data.length; ) {
    const length = data.readUInt32BE(at);
    const type = data.toString("latin1", at + 4, at + 8);
    if (["tEXt", "zTXt", "iTXt"].includes(type)) {
      const body = data.subarray(at + 8, at + 8 + length);
      png.notes.push(body.toString("latin1", 0, Math.max(0, body.indexOf(0))));
    }
    if (type === "eXIf") png.notes.push("EXIF");
    at += length + 12;
  }
  return png;
}

const shots = new Map();
const errors = [];
for (const file of (await readdir(folder)).filter((f) => f.toLowerCase().endsWith(".png")).sort()) {
  if (file.endsWith(".PROBLEM.png")) {
    errors.push(`${file}: a failed shot`);
    continue;
  }
  const match = file.match(/^(.+)-(dark|light)\.png$/);
  if (!match) {
    errors.push(`${file}: should be called <name>-dark.png or <name>-light.png`);
    continue;
  }
  let png;
  try {
    png = readPng(await readFile(join(folder, file)));
  } catch (e) {
    errors.push(`${file}: ${e.message}`);
    continue;
  }
  const extra = `${png.alpha ? "  transparency" : ""}${png.notes.length ? `  metadata: ${png.notes.join(", ")}` : ""}`;
  console.log(`${file}  ${png.width} x ${png.height}${extra}`);
  if (png.width < minWidth) errors.push(`${file}: only ${png.width} pixels wide; was it taken at 2x?`);
  // screencapture writes EXIF and XMP with the size and colour space. Anything else is unexpected.
  const odd = png.notes.filter((n) => n !== "EXIF" && n !== "XML:com.adobe.xmp");
  if (odd.length) errors.push(`${file}: has metadata to look at (${odd.join(", ")})`);
  shots.set(match[1], { ...shots.get(match[1]), [match[2]]: png });
}
if (!shots.size) errors.push(`no screenshots in ${folder}`);
for (const [name, { dark, light }] of shots) {
  if (dark && light) {
    if (dark.width !== light.width || dark.height !== light.height) errors.push(`${name}: the dark and light versions differ in size`);
  } else if (!single.includes(name)) errors.push(`${name}: has no ${dark ? "light" : "dark"} version`);
}
for (const e of errors) console.error(`PROBLEM  ${e}`);
console.log(errors.length ? `${errors.length} problem(s)` : `All ${shots.size} shots pass. Now look at each one.`);
process.exit(errors.length ? 1 : 0);
