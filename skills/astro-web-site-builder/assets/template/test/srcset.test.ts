import { describe, expect, it } from "vitest";
import { srcsetUrls } from "../scripts/lib.mjs";

// scripts/check-links.mjs checks every address in an img srcset. A srcset holds a whole
// list, and once it was checked as a single address, so every page with responsive images
// failed even though all the files existed.
describe("srcsetUrls", () => {
  it("splits a normal two-image list", () => {
    expect(srcsetUrls("/img/a-400.webp 400w, /img/a-800.webp 800w")).toEqual(["/img/a-400.webp", "/img/a-800.webp"]);
  });

  it("keeps a comma inside an address", () => {
    expect(srcsetUrls("/cdn-cgi/image/width=400,format=auto/a.jpg 400w, /img/b.webp 2x")).toEqual([
      "/cdn-cgi/image/width=400,format=auto/a.jpg",
      "/img/b.webp",
    ]);
  });

  it("reads a single address, with or without a size", () => {
    expect(srcsetUrls("/img/a.webp")).toEqual(["/img/a.webp"]);
    expect(srcsetUrls("/img/a.webp 1x")).toEqual(["/img/a.webp"]);
  });

  it("ignores extra spaces, a missing space after the comma and a trailing comma", () => {
    expect(srcsetUrls("  /img/a.webp   400w ,   /img/b.webp\t800w  ")).toEqual(["/img/a.webp", "/img/b.webp"]);
    expect(srcsetUrls("/img/a.webp 400w,/img/b.webp 800w")).toEqual(["/img/a.webp", "/img/b.webp"]);
    expect(srcsetUrls("/img/a.webp 400w, /img/b.webp 800w,")).toEqual(["/img/a.webp", "/img/b.webp"]);
  });

  it("returns nothing for an empty value", () => {
    expect(srcsetUrls("")).toEqual([]);
    expect(srcsetUrls("   ")).toEqual([]);
  });
});
