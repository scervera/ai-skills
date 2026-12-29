---
name: app-ui-redesign
description: Refine or redesign the look and layout of an existing, working app interface (Next.js and Tailwind): capture and audit the current UI, ask whether to Refine or Redesign, make static HTML mockups in the project folder, then apply the approved design in small, tested slices with before and after screenshots. Use when an app works but its interface needs polish, consistency, or a new direction. Not for marketing sites (use astro-web-site-builder), new features (use rails-nextjs-dev), or backend work.
---

Use when the app already works and the job is how it looks and feels. The functionality is frozen: same routes, data, behavior, and wording unless the user says otherwise.

## Start
1. **Ask: Refine or Redesign?** Refine keeps the structure and layout and cleans up the look. Redesign rethinks layout and visual direction. Use the question tool if there is one.
2. Confirm the area (whole app or named screens), how to run the app locally, how to run its tests, the devices that matter (phone, tablet, desktop), and anything off limits.
3. Work on a branch. If the project has a `design/DESIGN.md`, read it and continue from its checklist.

## Steps, in order
1. **Capture the current state.** Screenshots of the key pages and states (empty, loading, error, long text) at phone and desktop width, in light and dark if the app has both. Use only demo or test data, never real customer data. List the routes and shared components, and note the colors, fonts, and spacing already in use (Tailwind config, CSS variables).
2. **Audit.** Findings ranked by impact: hierarchy, spacing and alignment, type, color and contrast, inconsistent components, missing states, small screens, density. For each, say what to change and whether it is safe or needs care.
3. **Brief.** One short page: what feels wrong, who uses the app and their main tasks, the mode (Refine or Redesign), constraints, and what is frozen. Get the user's OK before making mockups.
4. **Mockups first.** Static HTML and CSS in `design/mockups/<name>/`, no framework, opened by double-click, with an `index.html` that links them.
   - Refine: one improved version of each key screen, shown beside the current screenshot.
   - Redesign: two or three distinct directions for the same screens.
   - Use the app's real wording and fake data, not lorem ipsum. Show the empty, loading, error, and long-text states, at phone and desktop width.
   - Do not touch the app's code. Stop and let the user choose or mix directions.
5. **Write down the decision.** After approval, create or update `design/DESIGN.md`: the chosen direction in a few lines, tokens (color, type scale, spacing, radius, shadow, light and dark), the core components and their rules, and a checklist of slices. Put the tokens into the Tailwind config or CSS variables.
6. **Apply in small slices.** Order: tokens and global styles, shared components, then one page at a time. For each slice:
   - Reuse existing components. Do not add a dependency, font, or icon set without asking.
   - Change presentation only. No change to routes, data, API calls, or wording.
   - Run the tests, take after screenshots, compare them with the mockup and the before screenshots, and commit.
   - Pause for the user's review between slices unless told to keep going.
7. **Quality gates.** Before calling a slice done, check:
   - Contrast of at least 4.5 to 1 for body text, and visible focus on every control.
   - Everything works by keyboard; forms have labels; touch targets are about 44 px.
   - No horizontal scroll at 320 px; long names and numbers do not break layouts.
   - Empty, loading, and error states look intentional; motion respects reduced-motion.
   - Dark mode, if present, was not left behind. No heavy new fonts or images.

## Avoid the generic look
Pick one clear direction and keep to it. Avoid default purple gradients, every element in a rounded shadowed card, emoji as icons, one spacing size everywhere, and decoration that carries no information.

## Output
A short summary: what changed and why, before and after screenshots, the checks that passed and any that could not be run, the next slice on the checklist, and anything the user should decide. Keep `design/DESIGN.md` current so a later session can continue.

## Do not
- Change behavior, routes, data, or copy, or touch production.
- Put real customer data in screenshots or mockups.
- Apply the design to the app before the mockups are approved.
- Mark a quality check as passed if it was not run.
