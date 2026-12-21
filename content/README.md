# content/

Everything the site shows lives here. Edit a file, run `pnpm run build`, then `pnpm run check`.

| File | What it feeds |
|---|---|
| `projects/*.md`, `research/*.md` | The `projects/`, `lab/` and `research/` folders in the terminal, the GUI cards, and one page each at `/work/<slug>/` or `/research/<slug>/` |
| `about.md` | `cat about.md` and the GUI About page. `{age}` becomes the current age (changes each 27 May, at the next build) |
| `profile.json` | Experience, achievements, skills, education and the CGPA |
| `site.json` | Name, tagline, email and the profile links |

Files starting with `_` are ignored. The build stops with the file and field name if something is wrong.

## Project and research fields

Required: `title`, `slug` (same as the file name), `kind` (`project` or `research`), `summary`, `status`, `tags` (list), `group`, `date` (`2026-12`), `level`, `team` (true marks a project done with other people: it gets a `#` in `ls`; a repo with a GitHub star gets a `*`, counted at build time from the first GitHub link and cached in `content/stars.json`), `image` (`""` or a path under `public/`), `links` (list of `label` and `url`), `order` (lower comes first), `visible`.

Optional:

- `outcome`: one true sentence of proof, shown in `peek` and on the home page. Empty shows "(to be added)".
- `lab: true` and `stage: 1-4`: puts the project in `lab/` (1 Idea, 2 Building, 3 Demo ready, 4 Shipped).
- `demo`: `umeme`, `univenv`, `maktaba` or `semi-colon`, equal to the slug. These four have a built-in demo window.

`visible: false` hides an entry everywhere: folder, cards, page, sitemap.

## Add a project

1. Copy `projects/_template.md` to `projects/<slug>.md` and fill the top.
2. Write the story below it in Markdown (Why, What I did, Evidence, Where it stands works well).
3. Put a screenshot in `public/images/` and set `image`, or leave it `""`.
4. `pnpm run build && pnpm run check`.

## Add a lab entry or a demo

Add `lab: true` and `stage:` to any project and it appears in `lab/` and the Lab tab. A new interactive demo also needs code: a function in `src/demos.js` named after the slug, a `<template>` in `scripts/lib/render.mjs`, and the slug in `DEMOS` in `scripts/lib/content.mjs`.

## Update the CGPA (each semester)

Edit `profile.json`: set `education[0].cgpa` (for example `"4.80"`) and `cgpaAsOf` (for example `"June 2027"`). The site prints "Current CGPA 4.80/5 (as of June 2027)" in `cat education.md`, `whoami` and the About page. Rebuild and push.
