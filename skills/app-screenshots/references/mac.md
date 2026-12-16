# Capturing a Mac app

## Contents
- Set up
- One shot
- The app's windows and controls
- Other apps in the picture
- Two apps side by side
- Video
- Pitfalls
- Put it back

## Set up
The scripts need macOS with the Xcode command line tools. Use one bash script per step; each new shell sources the helpers again.

```bash
export WORK=<temporary folder> OUT=<screenshots folder>/mac
source <this skill>/scripts/mac-shots.sh
"$shotkit" check     # both permissions must be allowed
save_state           # display mode and dark/light; once, before changing either
```

If a permission is missing, ask the user to turn it on in System Settings > Privacy & Security for the app that runs your commands (Terminal, VS Code or another), then restart that app.

Also save what `save_state` doesn't:
- The app's preferences: `defaults export <bundle id> "$WORK/prefs.plist"`. Do the same for any other app you'll change.
- Finder sidebar, wallpaper or other settings you'll touch: write down the current values.

**Display.** Pictures must be 2x. If the first line of `shotkit modes` doesn't have twice as many pixels as points (`1920 1080 3840`), ask, then pick a 2x mode from the list: `"$shotkit" display 1920 1080 3840`. Windows may move, and the mode lasts until it's restored or the user logs out.

**Build.** Prefer the released app to a development build: names, icons and permissions are right. Only one copy of some apps can run or be registered at a time, so ask before you quit or replace the user's.

## One shot
```bash
front "My App"
place "My App" "Library" 300 120 1280 800    # app, window title, x y, width height in points
"$shotkit" click 1015 780                    # select something, so the details aren't empty
pair "My App" "Library" library              # library-dark.png and library-light.png
```

Then open `$WORK/view.png`, a small copy of the last picture. To see both versions at once, use ImageMagick: `magick montage "$OUT"/library-*.png -resize 1200 -geometry +8+8 "$WORK/view.png"`.

`shot` captures only the window, even if something covers it, without the shadow; the site adds its own. The corners are transparent. It moves the pointer away first and warns if the app isn't in front.

`pair` switches the whole Mac between dark and light. If the app has its own switch, define `look` first, so the rest of the Mac stays as it is:

```bash
look() { menu "My App" View "$([ "$1" = dark ] && echo Dark || echo Light)"; }
```

Set `WAIT=6` before `pair` for maps and other content that loads slowly. Wait for real content, then look: thumbnails may still be arriving.

## The app's windows and controls
- `"$shotkit" windows` lists windows with their sizes; `--all` adds menus, panels and popovers.
- `"$shotkit" ax "My App" "export"` finds controls by role or label, with their position. Use it for coordinates instead of reading them off a picture: pictures are scaled and have twice as many pixels as points.
- `"$shotkit" press "My App" "Continue"` presses a button by its exact label without the pointer. It refuses if there's no match or more than one.
- `menu "My App" File "Export…"` chooses a menu item. Many end in a real ellipsis (…), not three dots.
- `key 'keystroke "f" using command down'`, `key 'key code 53'` (Esc), `key 'key code 36'` (Return).
- `scroll` and `drag` work at coordinates. Move maps a little so that no pin is cut off or under a toolbar.

Before a click that signs out, deletes, sends or buys, find the button with `ax`, check which window is in front, and look at the dialog that opens before you confirm it.

## Other apps in the picture
- **Finder:** its sidebar shows private folder names. Write down which items are ticked in Finder > Settings > Sidebar, untick the private ones, take both versions, and tick them again straight away. Hide the preview pane and path bar if they show the user's name.
- **Preview:** hide the markup toolbar (View menu), and show it again afterwards.
- **Spotlight:** results include the user's own files. Type the app's name, press Tab to limit the search to it, then search. If the app can't be used as a filter, skip the shot. Its window belongs to "Spotlight" or, on newer systems, "Siri": look in `shotkit windows --all` and capture with `screencapture -o -x -l <id>`. Its glass background can look wrong on its own in light mode; instead run `"$shotkit" backdrop 45 white &` and use `shot_area` over the window.
- **Any other app** opens with the user's recent files. Start it with a new, empty document in the temporary folder, and check where a save panel points before you save.

Delete any trial picture that shows private items as soon as you notice.

## Two apps side by side
Both may have minimum widths that don't fit at 1920 points. Look for a larger 2x mode, such as 2304 x 1296. Place the windows so that they fill the area with no desktop between them, then capture the area:

```bash
place "My App" "Library" 0 30 1000 1266
place "Other App" "Untitled" 1000 30 1304 1266
front "My App"
shot_area 0 0 2304 1296 works-with-other-dark
```

The menu bar is in that picture, with the clock and the user's icons. Start the area below it (about 30 points down), or crop it later. An app without a light mode stays dark in both versions; say so in the report.

## Video
```bash
front "My App"
record 8 drag-clip
sleep 1.8
"$shotkit" drag 290 470 1700 1087 2.2    # 2.2 seconds, along a smooth curve
wait $recording
ffmpeg -v error -y -i "$OUT/drag-clip.mov" -vf "fps=1,scale=900:-1,tile=3x3" -frames:v 1 "$WORK/view.png"
```

It records the whole main display with the pointer and no sound, so clear the screen first. The last line makes a sheet with one frame a second: check that the action happened and nothing private appeared. Practise the drag before recording it. One version is enough.

## Pitfalls
- `tell application "X" to activate` can hang for two minutes. `front` doesn't.
- `log show` often returns nothing from a terminal app's shell. Look at the app's own files instead.
- zsh splits words and reads `=` and globs differently. Run the helpers in bash, from a script or a quoted heredoc.
- Windows on a second display have coordinates beyond the main one. Bring them to the main display with `place`.
- An inactive window has grey buttons. Bring it forward and retake both versions.
- A simulated drag can fail where a real one works, and the other way round. Before you report a bug, try the same drag on another target.
- Don't blame the app for a key press that did nothing until you've checked that its window had the focus.
- Typing goes to whatever is in front. If a window didn't open, find out where the text went.

## Put it back
```bash
restore_state
defaults export <bundle id> - | diff - "$WORK/prefs.plist"   # what changed?
```

Put back the changed preferences with the app closed. Import the whole saved file (`defaults import`) only if nothing in it is out of date, such as the account that was signed in. Then check the Finder sidebar and other apps against your notes.
