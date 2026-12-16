---
name: app-screenshots
description: Plan, take and publish real marketing screenshots and short screen recordings of a Mac app or web app - a shot list, safe demo data on a test server, matching dark and light versions at 2x, a privacy check of every picture, and WebP copies for a website. Use when someone wants screenshots, screen captures, product shots or a demo clip of their app for a website, README, App Store page, docs or press kit, or wants existing ones retaken. Not for a quick look at a page while coding, visual regression tests, mockups or drawn illustrations.
---

Use when an app needs screenshots that strangers will see. They show the app as it really is, with nothing private in them, and leave the user's computer and data as they were. Not for a quick capture while debugging, visual regression tests, or mockups.

Files here, with paths from this skill's folder:
- `references/planning.md`: the shot list, demo data, and a brief to hand to another agent.
- `references/mac.md`: capturing a Mac app, other Mac apps beside it, and video.
- `references/web.md`: capturing a web app with Playwright.
- `references/website.md`: putting the pictures on a site.
- `scripts/`: `mac-shots.sh` (with `shotkit.swift`), `web-shots.mjs`, `check-shots.mjs`, `import-shots.mjs`.

## Inputs to confirm first
Find out what you can from the repo and the computer, then ask for the rest in one message:
- **Where the pictures go** and what each page needs to show. That decides the shot list.
- **Which app and version.** Check that the features to be shown are in the code or build you'll run.
- **What's running now**: is the user's own copy open, and signed in to real data? Say what you found.
- **Demo content**: a folder of photos, files or records that the user is happy to publish. Never take it from their real data.
- **A folder for the finished pictures**, outside any repo unless they say otherwise.
- **Permission for each change that affects the user**: quitting, signing out of or replacing a running app; changing the display's resolution; switching the Mac between dark and light; using a paid API. Say what each one does, such as files that go away until they sign in again, and wait for the answer.
- **Keys or licences** that the test server needs. Have the user put them in a file you name, not in the chat. Find this out *before* signing anything out.

## Steps
1. **Agree on the shot list.** One row per shot: name, what it shows, priority. Ten good shots beat thirty. See `references/planning.md`.
2. **Set up a separate test copy**: its own server, database, storage and account, from a clean clone, with made-up people and an `example` domain. Load it with the demo content and check that it looks right before touching the user's own app.
3. **Save the current state**: app preferences, display mode, dark or light, and anything else you'll change. Write the list down; you need it in step 8.
4. **Set the app to its defaults.** Personal colours, sidebars, sizes and recent searches don't belong in public pictures.
5. **Take a trial of each shot and look at it.** Small copies are fine for this. Fix the content, size and scroll position, then take the final dark and light versions in one go, so that nothing but the colours differs. Follow `references/mac.md` or `references/web.md`.
6. **Try every feature that you show.** Click it, don't only photograph it. Write down what failed or only partly worked.
7. **Check everything.** Run `node scripts/check-shots.mjs <folder>`, then open every picture at a size where you can read the small text and go through the list below. Retake what fails.
8. **Put everything back.** Sign out of the test copy, stop only what you started, delete the test database, files and keys (never the user's originals), and restore what you saved in step 3. Compare with the saved state to be sure.
9. **Report**, then, if the user wants it, add the pictures to the site with `references/website.md`.

## Every picture must pass
- No real names, emails, server addresses, keys, private folder or file names, notifications, or menu bar items.
- No maps or photo details that give away a home, and no strangers whose faces are the subject.
- No spinners, progress bars, empty thumbnails, error messages, tooltips, hover states or pointer.
- The window is active (coloured buttons), the same size as the others, and captured at 2x.
- Dark and light show the same content, selection and scroll position.
- It reads clearly at the size the site will show it, or has a crop that does.
- It shows nothing that's broken or wrong, such as a chart with the wrong month.

## Rules that keep it honest
- Don't retouch, composite or mock up a picture, and don't change the app's code to get one. Cropping is fine.
- If a shot exposes a bug, report it and leave the shot out or choose other content. Fix it only if the user asks, then retake the shot.
- Tell whoever writes the site's copy which features failed, so the words don't promise them.

## Troubleshooting
- **The picture is blank, or has no window title:** Screen Recording isn't allowed for the app running the commands. Run `shotkit check`.
- **Clicks do nothing or land elsewhere:** wrong app in front, a moved window, or another display. Get fresh coordinates with `shotkit ax`, right before clicking.
- **The app closes or does something unexpected:** stop. Find out what happened before the next click.
- **A web shot is marked PROBLEM:** the message says what was missing. Run it again with `--only <name> --controls`.

## Output
- `<name>-dark.png` and `<name>-light.png` for every shot, at original size.
- A report: each shot with its pixel size and anything the user should look at before publishing; what worked, partly worked or failed; other problems you noticed; everything you changed on the computer, and whether it's back; and what the user still has to do, such as signing in again or revoking a key.

## Do not
- Capture the user's real library, inbox, customers or account.
- Look for passwords, signing keys or licences, or work around a licence check.
- Print a key or token, or put one in a script, a screens list or a commit.
- Invent content details such as a photo's place or date.
- Publish anything, or push to a site that deploys, before the user has seen the pictures.
