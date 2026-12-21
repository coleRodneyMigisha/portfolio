---
title: "Portfolio research: what 10,536 portfolios tell us"
short: "Portfolio redesign · research findings"
kicker: "Research · 21 December 2026"
subtitle: "What developers' portfolio sites actually do, what hiring research says, and what we change in the terminal-first design because of it."
modules: "<b>Sites found:</b> 12,839<br><b>Fetched:</b> 10,536<br><b>Readable:</b> 7,635<br><b>Peer group:</b> 1,515 (ML, data, Rust, Linux, C, robotics)"
meta: "Data and scripts: ~/Code/portfolio/redesign/research"
---

# How the research was done

I could not open ten thousand portfolios by hand, so I wrote two scripts and let them do it. `harvest.py` collected every site that a public GitHub repository names as its homepage, searching repositories tagged `portfolio`, `portfolio-website`, `developer-portfolio`, `personal-website` and similar, split by creation date to get past GitHub's 1,000-result cap. `crawl.py` then fetched each home page once, politely, and kept only measurements, never the page content.

| Step | Count |
|---|---|
| Unique portfolio sites found | 12,839 |
| Fetched (the rest were still queued when I stopped) | 10,536 |
| Readable pages (HTTP 200 with HTML) | 7,635 |
| Dead links, DNS failures, timeouts | 2,901 |
| **Peer group**: portfolios also tagged machine-learning, data-science, computer-vision, deep-learning, robotics, rust, linux, c or cpp | 1,515 |

[What this sample is, and is not]{.lbl} It is a very large sample of **GitHub-hosted, mostly student and early-career portfolios**, which is the same pool Cole competes in. It is not a sample of what senior engineers or design agencies build. The crawler reads the HTML a server sends and does not run JavaScript, so a site that builds itself in the browser looks nearly empty to it (that is itself a finding, below). Fetch times were measured over a slow connection and are not used. Framework and effect detection is by signature, so shares are good for comparing, not exact.

# What portfolios actually look like

| Measure | All 7,635 | Peer group 1,515 |
|---|---|---|
| Median HTML size | 19.7 KB | 25.8 KB |
| Pages with a mobile viewport tag | 95.8% | 97.0% |
| **Show almost nothing without JavaScript** (under 200 characters of text) | **29.1%** | 18.4% |
| Support dark mode in any way | 33.2% | 36.6% |
| Offer a theme toggle | 10.5% | 14.3% |
| Of sites that set a theme colour, share that are dark | 61.5% | 64.6% |
| Use heavy effects (canvas, 3D, GSAP, particles, video background) | 16.5% | 22.6% |
| Use three.js, WebGL or Spline specifically | 4.5% | 6.9% |
| Load a web font | 53.6% | 58.9% |

**Frameworks.** Tailwind CSS is on 52% of sites (61% in the peer group), Next.js 21%, plain React single-page apps 18%, Bootstrap 15%, Vite 14%, Vue 9%, Astro 6%. Inter is the most used web font by a wide margin (425 sites); JetBrains Mono is second among the peer group.

**Sections.** What visitors find, by share of sites: projects 42% (peer group 51%), contact 40% (47%), about 40% (40%), skills 22% (26%), experience 20% (27%), education 14% (22%), blog 18% (11%), publications 7% (19%).

**Navigation.** The median site has 5 menu items (6 in the peer group). The labels are very consistent: *about, contact, projects, home, skills, blog, experience, work, resume*. Nobody invents menu names, and visitors expect these words.

**Calls to action and links.**

| Signal | All | Peer group |
|---|---|---|
| Email link | 38.3% | 52.1% |
| Resume or CV mentioned | 37.0% | 47.1% |
| A downloadable PDF linked | 17.4% | 29.5% |
| "Open to work", "available for", "hire me" wording | 9.5% | 11.7% |
| GitHub link | 66.6% | 77.4% |
| LinkedIn link | 53.0% | 62.5% |
| **A live demo link** ("live demo", "try it", "view live") | **15.4%** | **27.6%** |

**The first heading.** 66% of sites have an `h1`. Only 16% of those speak in the first person ("Hi, I'm…") and under 10% name a role (developer, engineer, scientist). Most first headings are a name or a slogan, so the visitor still has to work out what the person does and whether they are available.

# What the hiring research says

The evidence is thinner than the blog posts suggest, and I have kept only what has a traceable source.

- **Recruiters decide fast.** TheLadders' eye-tracking study (2018, small sample, vendor-run) put the first screen of a CV at about **7.4 seconds**, with attention on name, current and previous titles and education, and clutter pulling attention away. This is about CVs, not portfolio sites, but it is the best public timing we have. Source: [TheLadders eye-tracking study](https://www.bu.edu/com/files/2018/10/TheLadders-EyeTracking-StudyC2.pdf).
- **A portfolio is a bonus, and a bad one hurts.** Profy.dev surveyed developers who hire (an online form to 300+ recruiters and team leads, about 60 responses, percentages only in chart images). The author's reading: most would look at a personal website, but a missing one does not clearly lower a candidate's chances, and a badly designed one "can make you look incompetent". Maintenance matters: broken links and stale content count against you. Source: [Profy.dev survey](https://dev.to/profydev/this-survey-among-60-hiring-managers-reveals-don-t-waste-your-time-on-a-react-portfolio-website-17ge).
- **Process and scannability win.** Nielsen Norman Group (UX hiring, over 200 hiring managers) reports that reviewers rarely read a whole portfolio closely, want to see process and decisions, and read for whether the candidate's value outweighs the cost of hiring. Sources: [NN/g on UX portfolios](https://nngroup.com/articles/ux-design-portfolios/), [NN/g video summary](https://www.nngroup.com/videos/ux-portfolios-hiring/).
- **Non-coders do not read code.** For technical roles, recruiters and many managers rely on diagrams, metrics, write-ups and live demos. (Secondary guides; no single survey.)
- **Phones matter.** In UXfolio's interviews, five of eight hiring contacts said they review portfolios on their phones (vendor study, small).
- **Weight matters.** The 2025 HTTP Archive Web Almanac puts the median mobile home page at roughly 2.2 to 2.4 MB with about 630 to 700 KB of JavaScript. Our whole terminal-first page is about 90 KB. Source: [Web Almanac 2025, page weight](https://almanac.httparchive.org/en/2025/page-weight).
- **Dark mode.** Pure white text on pure black can halate (blur) for people with astigmatism; design guidance recommends off-white text and, for most sites, dark grey rather than black. This is convention, not a measured threshold. Source: [Smashing Magazine, inclusive dark mode](https://smashingmagazine.com/2025/04/inclusive-dark-mode-designing-accessible-dark-themes/). Cole chose a true black page; we keep the text off-white (#E8DFD2, 15.9:1) to limit the effect.

# What this means for the terminal-first design

| Finding | Change to the design |
|---|---|
| 29% of sites are blank without JavaScript; link previews and crawlers see only HTML | Ship the real content as static HTML (the GUI content) and let the terminal enhance it; add a title, description and Open Graph tags so a pasted link shows name, role and availability |
| Only 7% of first headings name a role; only 10 to 12% say "open to work" | The page shows an **intro card before anyone types**: name, role target, "Open to internships and entry-level roles", Mukono, CV and email buttons |
| Recruiters give a first screen seconds; most will not type | A visible row of tappable commands, a command window that always lists what to do next, and click-to-run on every name in the output |
| Only 15% (28% of peers) offer a live demo | Keep `try-out`; mark demo-ready projects with a visible `[demo]` tag in `ls`, in the command window and in the intro card |
| A PDF CV is linked on only 17% (30% of peers) | The footer carries a labelled **CV** link and `cv` is a command |
| Menus use the same words everywhere | Directories and tabs are named *projects, experience, skills, education, research, contact, about* (not clever names) |
| Phones are common for reviewers | Automatic GUI on phones (done); the GUI is the best-tested route |
| A typed interface can lose people who dislike terminals | A small `GUI` link in the footer on every screen, plus `./gui`; unknown input never dead-ends (suggestions, aliases such as `resume`, `projects`, `hire`) |
| Reviewers want outcomes, not code | Every project in `peek` has a one-line **outcome** (a number or a fact) and links to the evidence |
| Stale content counts against you | Content comes from one data file; a `Last updated` date is printed by `whoami` and in the footer |
| Dark-only is the minority choice (33% support dark at all) | Keep dark; decision for Cole: a single `theme light` option for bright rooms and projectors (not built unless you ask) |
