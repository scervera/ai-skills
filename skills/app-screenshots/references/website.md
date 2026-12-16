# Putting the pictures on a site

## Copy them in
Keep the original PNGs outside the repo; the site gets WebP copies. From a project that has `sharp`:

```bash
node <this skill>/scripts/import-shots.mjs <screenshots folder>/mac src/assets/mac --crops crops.json library insights
```

It converts to sRGB, drops all metadata and keeps the full size, so the site's image tools can make smaller ones. If the project will need it again, copy the script and the crops into the repo.

**Crop for reading.** A full window is unreadable in a narrow card. Crop to the dialog, the tags or the chart, and use the full window where there's room. Crop out the menu bar too. Cropping is the only edit.

## Show them
```html
<picture>
  <source media="(prefers-color-scheme: light)" srcset="library-light-800.webp 800w, library-light-1600.webp 1600w" sizes="(min-width: 64rem) 60rem, 100vw">
  <img src="library-dark-1600.webp" srcset="library-dark-800.webp 800w, library-dark-1600.webp 1600w" sizes="(min-width: 64rem) 60rem, 100vw"
       width="2560" height="1600" alt="The library window, with 40 photos in a grid and the details of one." loading="lazy" decoding="async">
</picture>
```

- If the site has its own dark switch, choose the version from that switch instead of the media query.
- Use the framework's image component for the sizes. Offer up to 2400 pixels for large pictures.
- Always set `width` and `height`, so the page doesn't jump. Only the first picture on the page gets `loading="eager"` and `fetchpriority="high"`.
- `alt` says what the picture shows, not "screenshot".
- Mac windows have transparent rounded corners: use `filter: drop-shadow(...)`, which follows them, and no border. Web pictures are rectangles: give them a border and rounded corners.

## Video
```bash
ffmpeg -v error -y -ss 1.5 -i drag-clip.mov -an -map_metadata -1 \
  -vf "crop=iw:ih-56:0:56,scale=1920:-2:flags=lanczos,fps=30,format=yuv420p" \
  -c:v libx264 -preset veryslow -crf 23 -movflags +faststart drag-clip.mp4
```

`-ss` cuts the wait at the start, and `crop` the menu bar (56 pixels here; measure it in your recording). An 8-second recording can shrink from over 10 MB to a few hundred KB. Show it with `controls`, `muted`, `playsinline`, `preload="none"` and a `poster`, and don't start it by itself. Safari plays video only from a server that answers byte-range requests: check for `206` with `curl -sI -H "Range: bytes=0-1" <url>`.

## Before it goes live
- Look at every page that has new pictures: dark and light, desktop and phone.
- Read the copy next to each picture. It mustn't promise what failed in the report.
- Pictures may be public even on a password-protected site, if its assets folder is. Tell the user if so.
- Have the user look before anything deploys.
