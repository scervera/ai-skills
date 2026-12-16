# Planning the shots

## Contents
- The shot list
- Demo content
- The test copy
- Features that cost money
- A brief for another agent

## The shot list
Start from the pages that need pictures, not from the app's menu. For each page: what should a visitor understand after two seconds? Pick the screen that shows it.

| # | Name | Shows | Priority |
| --- | --- | --- | --- |
| 1 | `library` | Main window, a varied grid, one item selected, details open | Must |
| 2 | `search` | A natural search with a handful of good results | Must |
| 3 | `works-with-x` | The app beside another app people know | Should |
| 4 | `library-phone` | The main screen at phone size | Should |

- Put the few that carry the home page first, so a short session still gives something useful.
- Names are lowercase with hyphens. They become file names, with `-dark` and `-light` added. Put Mac and web shots in folders called `mac` and `web`.
- One size for all main windows: 1280 x 800 points (2560 x 1600 pixels at 2x). Let small windows and dialogs keep their own size.
- Take dark and light of everything, even if the site uses only one today.
- Use video only where movement is the point, such as a drag from one app to another: under 10 seconds, silent.

## Demo content
- **Ask for it.** For a media app, at least 30 photos and 2 or 3 short videos, varied in colour and shape. For other apps, enough records to fill the screen without scrolling to emptiness.
- **Look at every item before loading it.** Leave out identifiable strangers, documents, number plates and anything taken at home. Location data in photos shows up on maps and in detail panels.
- **Keep the originals untouched.** Work on copies.
- **Use natural names**: "Spring campaign", "Harbor shoot", not "Test 1" or "asdf".
- **Invent the people and the company**, with addresses at `.example` domains, such as `olive@harborarts.example`. Never use a real company or a domain that someone could own.
- **Don't fake facts in the content**, such as a camera model or a place. Pick items that really have them.
- **Make it look used**: some items tagged and some not, a few collections, one edited version, two or three roles. If dates matter, charts look better when items weren't all added on the same day; if they can't be spread honestly, crop or choose another view.

## The test copy
- A separate clone or install, with its own port, database and storage folder. Check that it can't pick up the settings, database or keys of the user's own development server.
- Put it all in one temporary folder, so that cleaning up is one known place.
- Any script that deletes or resets data must check the database's name first, and stop if it isn't the test one.
- Passwords are random, saved in files in the temporary folder, and never printed.
- Find out early whether the server needs a licence or key. If it does, stop and give the user the exact command that writes it to a file you'll use. Don't go looking for one.
- Start it and load the content **before** touching the user's own copy of the app, so theirs is out of use for as short a time as possible.

## Features that cost money
For AI or other paid services: load all the content with the feature off, choose two or three striking items, turn it on, run only those, take the shot, then turn it off and delete the key. Check that the key isn't in the database, logs or pictures, without printing it. Remind the user to revoke it.

## A brief for another agent
When someone else will take the shots, hand over a complete brief, since they know nothing of this conversation. Include:

1. The task in two sentences, what the pictures are for, and "real screenshots only: no mockups, no retouching, no code changes".
2. **Ask me first**: the changes from "Inputs to confirm first" in `SKILL.md` that apply.
3. Where the demo content is, and what not to use.
4. The app version and any fix that must be in it, with how to check it.
5. The shot table, with the size, the dark and light rule, the file names and the folder.
6. The "Every picture must pass" list from `SKILL.md`.
7. Which features to try while there.
8. What to restore, and what the report must contain.

When the report comes back, look at every picture yourself before using it, and compare the list of failed features with the site's copy.
