# Make a website with Claude Code: a guide for beginners

This guide takes you from nothing to a finished website, using Claude Code and the `astro-web-site-builder` skill. You don't need to know how to code. You do need to be comfortable following steps, copying a few lines into a window, and answering Claude's questions.

**What you get:** a fast, simple website with a password-protected preview, kept in your own accounts (Cloudflare to host it, GitHub to store it). Claude does the building. You decide what the site says and looks like, and you approve each step that others could see.

**How long:** about an hour for a small site, plus whatever time you spend on your own content. You can stop and continue another day.

**Good to know:** this makes a *static* site: pages, text, images, a blog if you want one. It isn't for online shops, member logins or anything that stores user data. If you ask for those, Claude will say so and suggest an outside service.

---

## Words you'll see

| Word | Plain meaning |
|---|---|
| **Terminal** | A window where you type commands instead of clicking. Every computer has one. |
| **Folder** | Where the site's files live on your computer. |
| **Claude Code** | Claude, working inside a folder on your computer, able to create and change files and run commands (it asks first). |
| **Skill** | A set of instructions Claude follows for one kind of job. This one is for building websites. |
| **Deploy** | Putting the site on the internet. |
| **Cloudflare** | The company that hosts the site. The free plan is usually enough. |
| **GitHub** | A website that stores your site's files and can redeploy it for you whenever you make a change. |
| **Domain** | The address, like `www.yourname.org`. You can buy one later. |
| **Secret** | A password or key. You type these yourself, and never into the chat. |

---

## Part 1: One-time setup

### 1. What you need

- A computer (Mac, Windows or Linux). The site is built on your computer, so a phone or tablet won't do.
- A paid Claude plan, or an Anthropic Console account. Claude Code's desktop app needs a paid plan when you sign in with a Claude account.
- A free [Cloudflare](https://dash.cloudflare.com/sign-up) account.
- A free [GitHub](https://github.com/signup) account (you can set this up later, when Claude gets to it).
- **Node 22 or later**, and **git**. Check in the terminal (see the next step if you don't know how to open one):

  ```
  node --version
  git --version
  ```

  If `node` says "not found" or shows a number below 22, download the LTS version from [nodejs.org](https://nodejs.org). If `git` is missing, get it from [git-scm.com](https://git-scm.com/downloads).

### 2. Open a terminal

- **Mac:** press Cmd + Space, type `Terminal`, press Enter.
- **Windows:** press the Windows key, type `PowerShell`, press Enter.
- **Linux:** press Ctrl + Alt + T.

Claude's own [terminal guide](https://code.claude.com/docs/en/terminal-guide) shows this with pictures.

### 3. Install Claude Code

Pick one.

**The app (no commands to run):** download the Claude desktop app by following Claude's [desktop quickstart](https://code.claude.com/docs/en/desktop-quickstart), sign in, and open the **Code** tab. It includes Claude Code.

**The terminal:** paste the line for your computer and press Enter.

- Mac, Linux: `curl -fsSL https://claude.ai/install.sh | bash`
- Windows (PowerShell): `irm https://claude.ai/install.ps1 | iex`

Nothing seems to happen while it downloads. When it finishes, close the terminal, open a new one, and type `claude --version`. If a version number appears, it worked. If you see "command not found", see Claude's [install troubleshooting](https://code.claude.com/docs/en/troubleshoot-install).

### 4. Install the website skill

Paste these lines into the terminal, one block for your computer.

**Mac or Linux:**

```
git clone https://github.com/scervera/ai-skills.git ~/ai-skills
mkdir -p ~/.claude/skills
ln -s ~/ai-skills/skills/astro-web-site-builder ~/.claude/skills/astro-web-site-builder
```

**Windows (PowerShell):**

```
git clone https://github.com/scervera/ai-skills.git $HOME\ai-skills
New-Item -ItemType Directory -Force $HOME\.claude\skills | Out-Null
Copy-Item -Recurse $HOME\ai-skills\skills\astro-web-site-builder $HOME\.claude\skills\astro-web-site-builder
```

To get the newest version later, run `git -C ~/ai-skills pull`. On Windows, run `git -C $HOME\ai-skills pull`, then copy the files over again:

```
Copy-Item -Recurse -Force $HOME\ai-skills\skills\astro-web-site-builder\* $HOME\.claude\skills\astro-web-site-builder\
```

---

## Part 2: Build your site

### 5. Make a folder and start Claude

Make a new, **empty** folder for the site, for example `riverside-choir-site` in your Documents. Then:

- **In the app:** in the Code tab, choose that folder.
- **In the terminal:** go into the folder, then start Claude. For example:

  ```
  cd ~/Documents/riverside-choir-site
  claude
  ```

  The first time, Claude Code asks you to sign in. Follow the prompts in your browser.

Type `/` and look for `astro-web-site-builder` in the list. If it isn't there, type `/reload-skills`, or close and restart Claude Code.

### 6. Tell Claude what you want

Just describe it in your own words. For example:

> I want a website for my community choir. Use the astro-web-site-builder skill.

You can also type `/astro-web-site-builder` to start it directly. Claude may use the skill on its own when you ask for a website.

### 7. Answer the questions

Claude asks in short rounds:

1. **What is the site for?** Who visits it, what should they be able to do, what is it called?
2. **Do you have a site already, or one you like?** It can copy your own site's content and look (only if it's yours or you have permission), or take the *mood* of a site you admire, but never its text, images or logo.
3. **The details:** which pages, whether you want a blog, whether you have a domain yet, whether to start with a password-protected preview, and how to contact you.

If you don't know an answer, say so. Claude suggests a sensible default and tells you which one it took. It also tells you early if something you want, like a shop or member logins, doesn't fit this kind of site.

### 8. Approve the plan

Before building pages, Claude writes a short plan: the pages, the look in a sentence or two, the colours, and what it still needs from you. **Read this carefully and ask for changes.** Changing a plan is quick. Changing eight finished pages isn't.

### 9. Look at the pages

Claude builds the home page first and starts a local preview. Open the address it gives you (usually `http://localhost:4321`) in your browser. This copy is only on your computer; nobody else can see it.

Tell Claude what to change, in plain words: "make the heading bigger", "warmer colours", "move the contact details to the top". When you're happy, Claude builds the rest.

**About the text:** Claude writes only from what you gave it. Where a fact is missing, like an address or opening hours, it leaves a clearly marked note instead of inventing one. Claude lists these before launch. Fill them in with your real details. The site won't go live while any are left.

**About the privacy page:** it describes what the site does with visitors' data. Claude marks it as a draft until you approve it. Read it, and if you need it to be legally correct for your situation, have someone qualified check it.

---

## Part 3: Put it on the internet

Claude takes you through this **one step at a time**: what the step does, who does it, then it waits for you. You tick items off a checklist in a file called `PLAN.md`, so you can stop and carry on another day.

### What you do yourself

- **Sign in to Cloudflare.** Claude will ask you to run `npx wrangler login`. A browser window opens and you click to allow it.
- **Type your passwords and keys yourself.** When Claude needs a secret, such as the preview password, it gives you a command to run in your own terminal. You type the secret there. **Never type a password, token or key into the chat.** Chats are stored. If you do, tell Claude and replace that secret.
- **Say yes or no** each time Claude asks before something others can see or that's hard to undo: deploying, creating the GitHub repository, attaching the domain, going live. A yes to one step isn't a yes to the next.

### The order

1. **First deploy** to a temporary Cloudflare address ending in `workers.dev`. Claude first checks the site name isn't already used by one of your other Cloudflare projects, because deploying over it would replace that project.
2. **The preview password.** You choose it and type it in your terminal. Share it only with people you want to see the draft.
3. **A GitHub repository** (private unless you say otherwise), so the site is stored safely and can redeploy on its own when you make changes.
4. **The domain.** Read Claude's warning first: pointing a domain at the new site *replaces whatever answers at that address now*. If you have a live site there already, do this only when the new one is completely ready.
5. **Launch.** Claude switches the site from preview to live, runs its final checks, and deploys. It then confirms the live address.

---

## Part 4: Afterwards

- **Come back later:** open the same folder in Claude Code and say "continue my website". Claude reads `PLAN.md` and picks up where you stopped.
- **Make changes:** tell Claude what to change, then ask it to deploy. If you set up GitHub deploys, changes go live when they're saved to the main branch.
- **Where things live:** your site's files are in your folder and on GitHub, and the live site is on Cloudflare. All three are yours.

---

## If something goes wrong

| What you see | What to try |
|---|---|
| `astro-web-site-builder` isn't in the `/` list | Type `/reload-skills`. Check the folder is `~/.claude/skills/astro-web-site-builder` and contains `SKILL.md`. Restart Claude Code. |
| `claude: command not found` | Close the terminal, open a new one and try again. If it still fails, see Claude's [install troubleshooting](https://code.claude.com/docs/en/troubleshoot-install). |
| `node` is missing, or older than 22 | Install the LTS version from [nodejs.org](https://nodejs.org), then open a new terminal. |
| The setup says the folder isn't empty | Use a new, empty folder. The skill refuses to overwrite an existing project. |
| A check fails before you've changed anything | Tell Claude exactly what it says. This points to your computer or the template, and Claude shouldn't work around it. |
| You pasted a password or key into the chat | Tell Claude. Replace that password or key (make a new Cloudflare token, set a new preview password). |
| Claude says the site name is taken | Let it pick another. Don't deploy over a name you already use. |
| You're not sure about a step | Ask Claude to explain it in simpler words, or to say what would happen if you chose each option. |

---

## For the person who maintains the skill

This file is for people who use the skill. How it's built and tested is in [README.md](README.md). Run `scripts/test.sh` after any change.
