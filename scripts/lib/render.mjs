// HTML for the static parts of the site. Everything user-visible is escaped here.
import { marked } from 'marked';
import { SITE_URL, STAGES, DEMOS } from './content.mjs';

export const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
export const icon = (n) => `<svg class="ic" aria-hidden="true"><use href="#i-${n}"/></svg>`;
export const md = (s) => marked.parse(s, { gfm: true });
/** JSON that is safe inside a <script> tag. */
export const safeJson = (o) => JSON.stringify(o).replace(/</g, '\\u003c').replace(/\u2028|\u2029/g, '');

export const statusClass = (s) =>
  /^(Live|Running|Released|Completed|Trained|Live demo|Presented|Demo ready|Shipped)$/.test(s) ? 'ok'
  : /progress|development|prototype|building|preparation/i.test(s) ? 'wip' : 'mut';
const dot = (s) => `<span class="${statusClass(s)}">&#9679; ${esc(s)}</span>`;

export function contactLinks(site) {
  const strip = (u) => u.replace(/^https?:\/\/(www\.)?/, '').replace(/\/$/, '');
  return [
    { id: 'github', label: 'GitHub', text: strip(site.github), href: site.github },
    { id: 'linkedin', label: 'LinkedIn', text: strip(site.linkedin), href: site.linkedin },
    { id: 'mail', label: 'Email', text: site.email, href: 'mailto:' + site.email },
    { id: 'file', label: 'CV', text: site.cv.split('/').pop(), href: SITE_URL + site.cv },
  ];
}

export const BOOT = [
  "# Hi, I'm Cole. This site is a terminal: type  help  (or press ?) to see what you can do.",
  '# Prefer a normal website?  run  ./gui',
];
const bootLine = (t) => `<div class="ln mut">${esc(t).replace(/(help|\.\/gui)/g, '<span class="co">$1</span>')}</div>`;

export function introCard(c, demo) {
  const [gh, , mail, cv] = contactLinks(c.site);
  return `<div class="intro a" style="--i:0" role="group" aria-label="About Cole"><b>${esc(c.site.name)}</b><span>${esc(c.profile.headline)}</span>`
    + `<span><i class="ok">&#9679;</i> ${esc(c.profile.openTo)}</span><span class="mut">${esc(c.profile.location)}</span>`
    + `<div class="irw"><a class="b" href="${esc(cv.href)}" target="_blank" rel="noopener">${icon('file')}CV</a><a class="b" href="${esc(mail.href)}">${icon('mail')}Email</a><a class="b" href="${esc(gh.href)}" target="_blank" rel="noopener">${icon('github')}GitHub</a></div>`
    + `<div class="irw"><button class="b" type="button" data-run="ls projects">ls projects</button>`
    + (demo ? `<button class="b" type="button" data-run="try-out ${demo}">try-out ${demo} <span class="mut">[demo]</span></button>` : '')
    + `<button class="b" type="button" data-run="contact">contact</button></div></div>`;
}

export function bootHtml(c, demo) {
  return BOOT.map(bootLine).join('') + introCard(c, demo);
}

export function helpHtml(demos) {
  const run = (c, d) => `<button class="lk co" type="button" data-run="${c}">${c}</button><span>${d}</span>`;
  const row = (c, d) => `<span class="co">${c}</span><span>${d}</span>`;
  return '<div class="hl">' + run('help', 'show this list') + row('ls [dir]', 'list files (status beside each project)')
    + row('cd &lt;dir&gt;', 'change folder; cd .. goes up, cd alone goes home') + run('pwd', 'print where you are')
    + row('cat &lt;file&gt;', 'about.md, experience.md, education.md, skills, README.md')
    + row('peek &lt;name&gt;', 'project details, fetch style (a bare name works too)')
    + row('try-out &lt;name&gt;', 'floating demo: ' + demos.join(', ')) + run('contact', 'how to reach me (hire works too)')
    + run('cv', 'open my CV (resume works too)') + run('whoami', 'who I am, in a card') + run('history', 'commands you ran')
    + run('clear', 'clear the screen (Ctrl+L)') + run('./gui', 'switch to the normal website')
    + '</div><div class="mut">Tab completes. Up and Down recall history. Esc closes a window.</div>';
}

/** Demo templates: the markup each demo window fills in. */
export function demoTemplates(pyMB, repo, slugs) {
  const T = {};
  T.umeme = `<template id="t-umeme"><div class="demo"><p class="mut sm">Simulates what the battery guard would do.</p><div class="rw"><label>Battery</label><output>50%</output></div><input type="range" min="0" max="100" value="50" aria-label="Battery percentage"><div class="tog" role="group" aria-label="Power source"><button type="button" aria-pressed="true">On battery</button><button type="button" aria-pressed="false">Charging</button></div><div class="ruler" aria-hidden="true"><span class="z1" style="width:5%"></span><span class="z2" style="width:5%"></span><span class="z3" style="width:10%"></span><span class="z4" style="width:80%"></span><i class="mk"></i><b style="left:5%">5</b><b style="left:10%">10</b><b style="left:20%">20</b></div><div class="dec" aria-live="polite"></div><div class="qk"><button type="button" data-v="100">100</button><button type="button" data-v="20">20</button><button type="button" data-v="10">10</button><button type="button" data-v="5">5</button></div><ul class="leg"><li>0 to 5%: Suspend</li><li>6 to 10%: Save: snapshot of git repositories</li><li>11 to 20%: Warn: notification</li><li>above 20%, or charging: No action</li></ul></div></template>`;
  T.univenv = `<template id="t-univenv"><div class="demo"><p class="mut sm">A storage saver estimate: shared packages are stored once.</p><div class="fld"><div><label>Projects</label><input type="number" min="1" max="999" value="24" aria-label="Number of projects"></div><div><label>Libraries per project</label><input type="number" min="1" max="999" value="22" aria-label="Average libraries per project"></div></div><div class="rw"><label>Duplicate share</label><output>30%</output></div><input type="range" min="0" max="90" value="30" aria-label="Duplicate share percent"><div class="bl"><span>Without a shared store</span><span class="a1"></span></div><div class="bar big"><i style="width:100%"></i></div><div class="bl"><span>With a shared store</span><span class="a2"></span></div><div class="bar big sh"><i class="bw"></i></div><p class="dec" aria-live="polite" style="margin-top:12px"></p><p class="cap">Cole's laptop: 24 projects, 7.8 GB -> 5.4 GB, saves 2.3 GB. Estimate assumes about 14.7 MB per library.</p></div></template>`;
  T.maktaba = `<template id="t-maktaba"><div class="demo"><p class="mut sm"><span class="sample">sample library</span>Made-up books and pages, ranked with a tiny BM25.</p><input type="search" placeholder="search, e.g. ownership" aria-label="Search the library"><div class="qk" style="margin-top:8px"><button type="button">ownership</button><button type="button">index</button><button type="button">gradient</button></div><ol class="res" aria-live="polite"></ol></div></template>`;
  T['semi-colon'] = `<template id="t-semi-colon"><div class="sc demo"><p class="mut sm">Interactive mock of the editor UI, scripts really run in your browser. Real editor: <a href="${esc(repo)}" target="_blank" rel="noopener">github.com/coleRodneyMigisha/semi-colon</a></p>`
    + `<div class="scw"><div class="tree"><div class="seg" role="group" aria-label="Language"><button type="button" data-l="python" aria-pressed="true">Python</button><button type="button" data-l="javascript" aria-pressed="false">JavaScript</button></div><div class="files" role="group" aria-label="Scripts"></div></div>`
    + `<div class="scm"><div class="tabs"><span class="fn"></span><button type="button" class="runb">Run <span class="sm">Ctrl+Enter</span></button><button type="button" class="stopb" disabled>Stop</button></div>`
    + `<div class="pyload"><button type="button" class="pyb">Load Python</button><button type="button" class="pyc" hidden>Cancel</button><span class="pym" aria-live="polite">Python runs from files on this site, loaded only when you ask (about ${pyMB} MB).</span></div>`
    + `<div class="ed"><pre class="gut" aria-hidden="true"></pre><textarea spellcheck="false" autocapitalize="off" autocomplete="off" autocorrect="off" wrap="off" aria-label="Code editor"></textarea></div>`
    + `<pre class="oup" role="log" aria-live="polite" aria-label="Output"></pre></div></div></div></template>`;
  return slugs.map((n) => T[n]).join('');
}

// ---- GUI pages (also what crawlers and JS-off visitors see) ----
const titleBar = (path) => `<div class="ct"><i></i><i></i><i></i><span>${esc(path)}</span></div>`;
const workHref = (it) => `/${it.kind === 'research' ? 'research' : 'work'}/${it.slug}/`;

function stageList(it) {
  return `<ol class="stg" aria-label="Stage ${it.stage} of 4: ${STAGES[it.stage - 1]}">${STAGES.map((s, i) => `<li class="${i < it.stage ? 'on' : ''}${i === it.stage - 1 ? ' cu' : ''}">${s}</li>`).join('')}</ol>`;
}
function picture(it) {
  if (!it.image) return '';
  const s = Math.min(1, 160 / Math.max(it.imgW, it.imgH));
  return `<img class="pic" src="${esc(it.image)}" alt="${esc(it.title)} screenshot" width="${Math.round(it.imgW * s)}" height="${Math.round(it.imgH * s)}" loading="lazy" decoding="async">`;
}

export function guiHome(c) {
  const { site, profile, projects } = c;
  const [gh, li, mail, cv] = contactLinks(site);
  const tagline = esc(site.tagline).replace(esc(site.taglineLinkText), `<a href="${esc(site.taglineLinkUrl)}" target="_blank" rel="noopener">${esc(site.taglineLinkText)}</a>`);
  const demoItem = projects.find((p) => p.demo);
  const proofs = [...projects, ...c.research].filter((p) => p.outcome).slice(0, 3);
  return `<section class="page" id="g-home"><div class="card">${titleBar('~')}<div class="cb"><h1>${esc(site.name)}<span class="blk" aria-hidden="true"></span></h1>`
    + `<p class="mono" style="color:var(--pale)">${tagline}</p><p>${esc(profile.intro)}</p><p><b>${esc(profile.openTo)}</b> in ML, data and automation.</p></div></div>`
    + (demoItem ? `<div class="card">${titleBar('~/lab/' + demoItem.slug)}<div class="cb"><h2>Try a demo</h2><h3>${esc(demoItem.slug)}</h3><p>${esc(demoItem.summary)}</p><div class="row"><button class="btn js-only" type="button" data-try="${demoItem.slug}">Try the ${esc(demoItem.slug)} demo</button><a class="btn o" href="#/gui/lab">See the whole lab</a></div></div></div>` : '')
    + (proofs.length ? `<div class="card">${titleBar('~/proof')}<div class="cb"><h2>Proof</h2><ul class="proof">${proofs.map((p) => `<li><b>${esc(p.title)}</b>: ${esc(p.outcome)}. <a href="${workHref(p)}" data-g="work/${p.slug}">Read the case study</a></li>`).join('')}</ul></div></div>` : '')
    + `<nav class="irow" aria-label="my links">${[gh, li, mail, cv].map((l) => `<a class="ico" href="${esc(l.href)}"${l.id === 'mail' ? '' : ' target="_blank" rel="noopener"'} aria-label="${l.label}">${icon(l.id)}</a>`).join('')}</nav></section>`;
}

export function guiWork(c) {
  const all = [...c.projects, ...c.research];
  const groups = [...new Set(all.map((i) => i.group))];
  const cards = all.map((it) => `<article class="card" data-slug="${it.slug}" data-group="${esc(it.group)}">${titleBar(`~/${it.kind === 'research' ? 'research' : 'projects'}/${it.slug}`)}<div class="cb"><h3><a href="${workHref(it)}" data-g="work/${it.slug}">${esc(it.title)}</a></h3>`
    + `<p class="meta">${dot(it.status)} &middot; ${esc(it.dateLabel)} &middot; ${esc(it.group)}${it.kind === 'research' ? ' &middot; research' : ''}</p><p class="sum">${esc(it.summary)}</p>${picture(it)}</div></article>`).join('');
  return `<section class="page" id="g-work"><h2>Work</h2><div class="chips js-only" id="gchips" role="group" aria-label="Filter by group"><button type="button" aria-pressed="true" data-g="">All</button>`
    + groups.map((g) => `<button type="button" aria-pressed="false" data-g="${esc(g)}">${esc(g)}</button>`).join('') + `</div><div class="wl" id="wl">${cards}</div></section>`;
}

export function guiLab(c) {
  const lab = c.projects.filter((p) => p.lab);
  const cards = lab.map((it) => `<article class="card" data-slug="${it.slug}">${titleBar('~/lab/' + it.slug)}<div class="cb"><h3><a href="${workHref(it)}" data-g="lab/${it.slug}">${esc(it.title)}</a></h3>${stageList(it)}<p class="meta">Stage ${it.stage} of 4: ${STAGES[it.stage - 1]}</p><p class="sum">${esc(it.summary)}</p>`
    + `<div class="row">${it.demo ? `<button class="btn js-only" type="button" data-try="${it.slug}">Try it</button>` : '<span class="meta">No demo yet</span>'}<a class="btn o" href="${workHref(it)}" data-g="lab/${it.slug}">Details</a></div></div></article>`).join('');
  return `<section class="page" id="g-lab"><h2>Lab</h2><p>What I am building now. Each card shows how far along it is. When a first build is done it can get a demo you can try.</p><div class="wl" id="ll">${cards}</div></section>`;
}

export function guiAbout(c) {
  const { profile } = c, edu = profile.education[0];
  const list = (arr) => `<ul class="proof">${arr.join('')}</ul>`;
  return `<section class="page" id="g-about"><div class="card">${titleBar('~/about.md')}<div class="cb"><h2>About</h2>${md(c.about).replace(/<h2>/g, '<h3>').replace(/<\/h2>/g, '</h3>')}<p><b>${esc(profile.openTo)}.</b></p></div></div>`
    + `<div class="card">${titleBar('~/experience')}<div class="cb"><h2>Experience</h2>${list(profile.experience.map((e) => `<li><b>${esc(e.role)}</b>, ${esc(e.org)}${e.dates ? ` <span class="meta">${esc(e.dates)}</span>` : ''}</li>`))}</div></div>`
    + `<div class="card">${titleBar('~/achievements')}<div class="cb"><h2>Achievements</h2>${list(profile.achievements.map((a) => `<li>${esc(a)}</li>`))}</div></div>`
    + `<div class="card">${titleBar('~/skills')}<div class="cb"><h2>Skills</h2>${list(profile.skills.map((s) => `<li><b>${esc(s.group)}</b> ${esc(s.items.join(', '))}</li>`))}</div></div>`
    + `<div class="card">${titleBar('~/education')}<div class="cb"><h2>Education</h2><p>${esc(edu.degree)}, ${esc(edu.track)}, ${esc(edu.school)}. Current CGPA ${esc(edu.cgpa)}/5 (as of ${esc(edu.cgpaAsOf)}).</p></div></div></section>`;
}

export function guiContact(c) {
  return `<section class="page" id="g-contact"><h2>Contact</h2><p>Email is quickest. I read everything.</p>`
    + contactLinks(c.site).map((l) => `<a class="lnk" href="${esc(l.href)}"${l.id === 'mail' ? '' : ' target="_blank" rel="noopener"'}>${icon(l.id)}<div><b>${l.label}</b><span>${esc(l.text)}</span></div></a>`).join('')
    + `<button class="btn o js-only" type="button" id="gcopy">${icon('copy')}<span>Copy email</span></button></section>`;
}

// ---- plain-text files for `cat` ----
const dots = (a, b, w = 54) => a + ' ' + '.'.repeat(Math.max(2, w - a.length)) + ' ' + b;
export function terminalFiles(c) {
  const { profile } = c, edu = profile.education[0];
  const plain = c.about.replace(/^#+\s*/gm, '').replace(/\*\*/g, '');
  return {
    'about.md': `${plain}\n\n${profile.openTo}. Try: cd projects`,
    'README.md': 'This site is a small terminal.\nls, cd, cat, peek <name> and try-out <name> work as you would expect.\nType help for the list. Run ./gui for a normal website.',
    'experience.md': 'Experience\n' + profile.experience.map((e) => '  ' + (e.dates ? dots(`${e.role}, ${e.org}`, e.dates) : `${e.role}, ${e.org}`)).join('\n')
      + '\n\nAchievements\n' + profile.achievements.map((a) => '  ' + a).join('\n'),
    'education.md': `Education\n  ${edu.degree}, ${edu.school}\n  ${edu.track}\n  Current CGPA ${edu.cgpa}/5 (as of ${edu.cgpaAsOf})`,
    skills: profile.skills.map((s) => s.group.padEnd(13) + s.items.join(', ')).join('\n'),
  };
}

// ---- one project or research page ----
export function workBody(it, c, built) {
  const kind = it.kind === 'research' ? 'research' : 'projects';
  const actions = [
    ...it.links.map((l, i) => `<a class="btn${i ? ' o' : ''}" href="${esc(l.url)}" target="_blank" rel="noopener">${icon(/github\.com/.test(l.url) ? 'github' : 'ext')}${esc(l.label)}</a>`),
    it.demo ? `<a class="btn o" href="/#try-out/${it.slug}">${icon('flask')}Try it</a>` : '',
    `<a class="btn o" href="/#peek/${it.slug}">${icon('term')}Open in the terminal</a>`,
  ].join('');
  return `<main class="sp"><div class="top"><a href="/">${esc(c.site.name)}</a><span>~/${kind}/${esc(it.slug)}</span></div>`
    + `<h1>${esc(it.title)}</h1><p class="meta">${dot(it.status)} &middot; ${esc(it.dateLabel)} &middot; ${esc(it.group)}${it.team ? ' &middot; team project' : ''}</p>`
    + `<p>${esc(it.summary)}</p>${picture(it)}${it.tags.length ? `<p>${it.tags.map((t) => `<span class="tag">${esc(t)}</span>`).join('')}</p>` : ''}`
    + (it.outcome ? `<p><b>Outcome:</b> ${esc(it.outcome)}</p>` : '')
    + `<div class="row" style="margin:16px 0">${actions}</div>${md(it.body)}<p class="meta" style="margin-top:32px">Page built ${esc(built)}. <a href="/">Back to the home page</a>.</p></main>`;
}

export { DEMOS };
