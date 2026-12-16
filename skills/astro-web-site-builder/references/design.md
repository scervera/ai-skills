# Design direction

The template gives you working parts with no personality. Give each site its own, from its purpose and its content.

## Decide

Write these in `PLAN.md` and be specific: "warm and handmade, like a printed concert programme" leads somewhere, and "clean and modern" doesn't.

- **Mood**, in one sentence tied to what the site is for.
- **Typefaces.** One or two. `npm install -D @fontsource-variable/<name>`, import it in `global.css`, and set `--font-sans` and `--font-display`. To drop one you don't use, remove its `@import` and its `--font-…` line in `global.css`, and run `npm uninstall` (Geist Mono is only needed for code). Geist is only the starting point. Check that the font has the characters of the site's language.
- **Colour.** One accent with a reason behind it (the brand, the place, the material), and neutrals that lean towards it. Replace every token in `:root`. Use hex for solid colours so that the contrast check can read them.
- **Themes.** Light and dark if both suit the site. One theme is fine: delete the whole `@media (prefers-color-scheme: dark)` block below `:root`, and set `color-scheme` to `light` or `dark`.
- **The first screen.** What a visitor sees and can do before scrolling. Use the strongest real thing there is: a photograph, the product, the next date, a plain sentence.
- **Images.** Real ones from the user. Without them, let type, colour and space carry the page rather than adding decorative filler.

## What the site is for shapes the pages

| Purpose | What visitors look for first |
|---|---|
| Local business or organization | What it is, where, opening times, how to get in touch |
| Product or service | What it does, for whom, proof that is real, price or next step |
| Portfolio | The work, large. Then who made it and how to reach them |
| Event | Date, place, programme, how to attend |
| Blog or publication | The latest writing, comfortable to read |
| Documentation | How to start, and finding a topic. The template has no search: say so for larger docs |
| Charity or community | What it does, how to join or help |

## Build

- This is Tailwind 4: a CSS variable in a class goes in round brackets, `rounded-(--radius)`. The older `rounded-[--radius]` fails without an error.
- Start with the parts in `src/components/` and `src/layouts/`, and change how they look to fit. Add a component when something repeats.
- Not every section needs to be a row of three cards with a heading above it. Let the content choose the form: a list, a table, a timetable, one large image, a paragraph.
- Write plainly, in the visitor's words. Say what something is before why it's good. Skip slogans that would fit any site.
- One `h1` per page and headings in order. Every image has alt text, or `alt=""` if it is decoration. Controls are at least 44 px tall.
- Keep JavaScript out unless something needs it.
- Set `lang` in `src/layouts/Base.astro`, and the date format in `src/posts.ts`, to the site's language, and translate the fixed wording: skip link, menu, under-construction page, password form, 404.
- Check at 375 px wide for sideways scrolling, at desktop width, and in each theme. Headless Chrome can't make a window narrower than about 500 px: it crops instead, which looks like a broken page. Put the page in an `<iframe width="375">` in a temporary HTML file outside the project, and take a screenshot of that.
- Change `public/favicon.svg` to the site's colour or mark.
