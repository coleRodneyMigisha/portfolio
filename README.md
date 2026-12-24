# Cole Rodney Migisha's Portfolio

Hi! This is the code behind my personal site, live at [migisha.pages.dev](https://migisha.pages.dev).

I'm a computer science student at Uganda Christian University, and this site is where my projects and research live. It's also a small project in its own right, because I wanted a portfolio that shows how I build, not just a list of what I've built.

## What it does

- **Opens as a terminal.** Type `ls`, `cd projects`, `peek umeme` or `try-out semi-colon`, with Tab completion, history and a floating command window. It follows my own zsh and Ghostty setup.
- **Has a normal website too.** Run `./gui` (phones open it automatically) for cards, a bottom tab bar and demo sheets. With JavaScript off you get the same content stacked on one page.
- **Runs code in the browser.** The semi-colon demo is a small editor that runs JavaScript in a sandboxed Web Worker and Python through Pyodide, hosted on this site and loaded only when you ask for it. Both stop after five seconds.
- **Has a real pulse.** The heartbeat line in the footer comes from an automated pipeline, not a hard-coded value. More on that below.
- **Works for everyone.** Pure black with system fonts, keyboard friendly, 44 px touch targets, and everything stops moving for anyone who prefers reduced motion.

The design came out of a study of about 10,000 other portfolio sites and hiring research (see the git history before the commit that removed `redesign/`).

## How the heartbeat works

1. A GitHub Actions workflow (`.github/workflows/heartbeat.yml`) runs every six hours.
2. It reads my latest public activity from the GitHub API and checks the result.
3. It saves `heartbeat.json` to a separate `data` branch, so a run never rebuilds the site.
4. Your browser fetches that file and shows when the pipeline last ran.

If the data is missing or more than 24 hours old, the line hides itself. No secrets are involved in the browser.

## How it's built

| Part | What I used |
|---|---|
| Generator | `scripts/build.mjs`, plain Node with no framework; writes everything to `out/` |
| Pages | `index.html` (terminal and GUI together), one page per project at `/work/<slug>/`, one per paper at `/research/<slug>/`, `404.html`, `sitemap.xml`, `robots.txt` |
| Client | `src/app.js` (terminal, windows, GUI), `src/demos.js`, `src/editor.js`, `src/workers/`; about 35 KB minified |
| Styling | `src/styles.css`, plain CSS with variables, system fonts only |
| Content | Markdown and JSON in `content/` (fields explained in `content/README.md`) |
| Python | Pyodide, copied from the npm package into `out/py/` at build time (about 12 MB, fetched only on request) |
| Dev dependencies | `gray-matter`, `marked`, `pyodide` |
| Safety | A Content-Security-Policy in `public/_headers`; visitor code runs in workers with no DOM or network, and its output is limited; no other site can frame the page |
| Automation | GitHub Actions |
| Hosting | Cloudflare Pages, which serves `out/` and rebuilds on every push to `main` |

There's no server, database or API key anywhere in this project.

I design the system and make the calls. AI tools wrote first drafts of much of the code, then I reviewed it, changed it and tested it.

## Where things live

```text
content/        Everything you read on the site, and its README
src/            The page shell, client scripts, styles, workers and starter scripts
scripts/        build.mjs (the generator) and check.mjs (validation)
public/         Images, CV, icons and _headers
.github/        The heartbeat workflow
```

## Running it yourself

You'll need Node.js 20 or newer and pnpm.

```sh
pnpm install
pnpm run build     # writes the site to out/
pnpm run check     # content, links, sizes, hidden entries, hostile input (no browser needed)
```

To look at it locally, serve `out/` with any static server, for example `python3 -m http.server 8000` inside `out/`, then open <http://localhost:8000>. Note that Cloudflare's `_headers` file only applies on Cloudflare.

## Adding new work

No code needed:

1. Copy `content/projects/_template.md` or `content/research/_template.md` to a new file. Files starting with `_` are ignored.
2. Fill in the details at the top and write the story below them.
3. Run `pnpm run build && pnpm run check`, then push to `main`.

The terminal folder, the GUI card and the page at `/work/your-slug/` build themselves. `lab: true` with a `stage` puts it in the lab, and `outcome` adds a line of proof. The build checks every field and tells you which file to fix if something is missing. To update the CGPA or experience, edit `content/profile.json`. The last-updated date is the date of the build.

## License and reuse

There's no open source license yet, so the code, writing and designs here are all rights reserved. You're welcome to read it and learn from it, and please ask before reusing anything.
