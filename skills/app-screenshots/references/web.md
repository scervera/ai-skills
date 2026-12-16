# Capturing a web app

`scripts/web-shots.mjs` opens each screen in Chromium at 2x, waits until it has finished loading, and saves dark and light versions. Desktop pictures are 2560 x 1600 pixels, phone pictures 1170 x 2532.

## Steps
1. **Run the test server**, built for production if possible. Development builds show overlays and badges.
2. **Copy `assets/screens.example.mjs`** to your temporary folder and edit it:
   - `setup` signs in and sets the theme. Look in the app's code for where it keeps both: local storage, a cookie, or only the system's colour scheme, which the script always sets.
   - `forbid` is a list of words that must not be on any page: the user's name, company, email and server address. A match fails the shot.
   - `busy` adds the app's own loading placeholders to the usual spinners.
3. **Take a trial**, from a project that has Playwright:
   ```bash
   TOKEN_FILE="$WORK/token" node <this skill>/scripts/web-shots.mjs "$WORK/screens.mjs" --out "$WORK/trial" --scheme dark --controls
   ```
   `--controls` lists each page's buttons, links and fields, to help you write the `prepare` steps. If the project has no Playwright, install it in the temporary folder and run from there, not in the app's repo.
4. **Look at all of them together**: `magick montage "$WORK"/trial/*.png -resize 900 -geometry +8+8 "$WORK/view.png"`.
5. **Improve `prepare`** until each screen shows its subject, then take the finals with `--out <screenshots folder>/web`. Use `--only a,b` to retake some.

## Writing `prepare`
- Find things the way a person does: `getByRole`, `getByLabel`, `getByPlaceholder`. Use CSS classes only as a last resort.
- After an action, wait for its result, such as `getByRole("dialog").waitFor()`. The script waits again for pictures and spinners when `prepare` ends.
- Scroll inside a dialog or panel so that the details and the picture are both visible: `locator.evaluate((e) => { e.scrollTop = 300 })`.
- For an editor, do something real with it. A crop box that's been moved shows more than an untouched one.
- Leave no field focused unless the shot is about typing: `page.locator(":focus").blur()`.

## Pitfalls
- A search for a word in the organization's name matches everything. Try the words first.
- Chromium can't show some formats, such as HEIC. Use an item it can show and report the gap.
- "Still loading" on a page that never stops, such as one with a live progress bar, means it needs another moment or another screen, not a longer wait.
- The server's address can appear in share links, settings and QR codes. `forbid` finds it in text but not in pictures or QR codes, so look.
- These pictures are plain rectangles with no browser around them. The site gives them a frame.
