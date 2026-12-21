// Static site generator. Reads content/, src/ and public/, writes out/. No framework.
import fs from 'node:fs';
import path from 'node:path';
import { ROOT, SITE_URL, loadContent } from './lib/content.mjs';
import { minifyJs } from './lib/minify.mjs';
import { copyPyodide } from './lib/pyodide.mjs';
import { loadStars } from './lib/stars.mjs';
import * as R from './lib/render.mjs';

const OUT = path.join(ROOT, 'out');
const src = (...p) => fs.readFileSync(path.join(ROOT, 'src', ...p), 'utf8');
const fill = (tpl, vars) => tpl.replace(/\{\{(\w+)\}\}/g, (_, k) => {
  if (!(k in vars)) throw new Error(`template placeholder {{${k}}} has no value`);
  return vars[k];
});
function write(rel, text) {
  const file = path.join(OUT, rel);
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, text);
}

const t0 = Date.now();
fs.rmSync(OUT, { recursive: true, force: true });
fs.mkdirSync(OUT, { recursive: true });
fs.cpSync(path.join(ROOT, 'public'), OUT, { recursive: true });

const c = loadContent();
const built = new Date().toISOString().slice(0, 10);
const py = copyPyodide(path.join(OUT, 'py'));
const css = src('styles.css');
const sprite = src('sprite.svg');
const demoItems = c.projects.filter((p) => p.demo);
const demoSlugs = demoItems.map((p) => p.slug);
const links = R.contactLinks(c.site);
const repo = 'https://github.com/coleRodneyMigisha/semi-colon';

// ---- client script ----
const starter = (lang, ext, files) => files.map(([name, file]) => ({ name, code: src('starters', file).trimEnd() + '\n' }));
const starters = {
  python: starter('python', 'py', [['hello.py', 'python-hello.py'], ['primes.py', 'python-primes.py']]),
  javascript: starter('javascript', 'js', [['hello.js', 'javascript-hello.js'], ['fizzbuzz.js', 'javascript-fizzbuzz.js']]),
};
const allItems = [...c.projects, ...c.research];
const stars = await loadStars(allItems);
const clientItems = allItems.map((it) => ({
  slug: it.slug, title: it.title, kind: it.kind, status: it.status, dateLabel: it.dateLabel, group: it.group, tags: it.tags,
  summary: it.summary, outcome: it.outcome, team: it.team, stars: stars[it.slug], links: it.links, image: it.image, imgW: it.imgW, imgH: it.imgH,
  demo: it.demo, lab: it.lab, stage: it.stage,
}));
const data = {
  site: { email: c.site.email }, items: clientItems, files: R.terminalFiles(c), links, built,
  starters, pyBytes: py.total, pySizes: py.sizes,
  workers: { js: minifyJs(src('workers', 'js.worker.js')), py: minifyJs(src('workers', 'py.worker.js')) },
};
const clientCode = ['app.js', 'demos.js', 'editor.js'].map((f) => src(f)).join('\n') + '\ninit();\n';
const js = minifyJs(`(()=>{const DATA=${R.safeJson(data)};\n${clientCode}})();`);
const codeOnly = minifyJs(`(()=>{${clientCode}})();`);

// ---- pages ----
const person = {
  '@context': 'https://schema.org', '@type': 'Person', name: c.site.name, description: c.profile.description, url: SITE_URL,
  jobTitle: 'Computer Science student', alumniOf: 'Uganda Christian University', email: c.site.email,
  address: { '@type': 'PostalAddress', addressLocality: 'Mukono', addressCountry: 'UG' },
  sameAs: [c.site.linkedin, c.site.github, c.site.leetcode, c.site.zindi].filter(Boolean),
};
const head = (v) => fill(src('templates', 'head.html'), { siteName: R.esc(c.site.name), ogType: 'website', image: SITE_URL + '/og-image.png', ...v });
const sitemap = [];

const homeTitle = `${c.site.name} | ${c.profile.headline} (open to internships)`;
const pages = [R.guiHome(c), R.guiWork(c), R.guiLab(c), R.guiAbout(c), R.guiContact(c)].join('\n');
const footerLinks = links.map((l) => `<a class="ico${l.id === 'file' ? ' cv' : ''}" href="${R.esc(l.href)}"${l.id === 'mail' ? '' : ' target="_blank" rel="noopener"'} aria-label="${l.label}">${R.icon(l.id)}<span class="lb">${l.label}</span></a>`).join('');
write('index.html', fill(src('templates', 'index.html'), {
  head: head({ title: R.esc(homeTitle), description: R.esc(c.profile.description), url: SITE_URL + '/', jsonld: R.safeJson(person) }),
  css, sprite, built,
  boot: R.bootHtml(c, demoSlugs[0]), footerLinks, pages,
  templates: `<template id="t-help">${R.helpHtml(demoSlugs)}</template><template id="t-intro">${R.introCard(c, demoSlugs[0])}</template>` + R.demoTemplates(repo, demoSlugs),
  js,
}));
sitemap.push({ url: '/', date: built });

write('assets/site.css', css);

for (const it of [...c.projects, ...c.research]) {
  const dir = it.kind === 'research' ? 'research' : 'work';
  const url = `${SITE_URL}/${dir}/${it.slug}/`;
  const image = it.image ? SITE_URL + it.image : SITE_URL + '/og-image.png';
  const ld = {
    '@context': 'https://schema.org', '@type': it.kind === 'research' ? 'ScholarlyArticle' : 'CreativeWork',
    name: it.title, headline: it.title, description: it.summary, url, dateCreated: it.date, keywords: it.tags.join(', '),
    image, author: { '@type': 'Person', name: c.site.name, url: SITE_URL },
  };
  write(`${dir}/${it.slug}/index.html`, fill(src('templates', 'page.html'), {
    head: head({ title: R.esc(`${it.title} | ${c.site.name}`), description: R.esc(it.summary), url, ogType: 'article', image, jsonld: R.safeJson(ld) }),
    sprite, body: R.workBody(it, c, built),
  }));
  sitemap.push({ url: `/${dir}/${it.slug}/`, date: /^\d{4}-\d{2}$/.test(it.date) ? it.date + '-01' : built });
}

write('404.html', src('templates', '404.html'));
write('robots.txt', `User-agent: *\nAllow: /\n\nSitemap: ${SITE_URL}/sitemap.xml\n`);
write('sitemap.xml', '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'
  + sitemap.map((s) => `  <url><loc>${SITE_URL}${s.url}</loc><lastmod>${s.date}</lastmod></url>`).join('\n') + '\n</urlset>\n');

const kb = (n) => (n / 1024).toFixed(1) + ' KB';
console.log(`built ${sitemap.length} pages in ${Date.now() - t0} ms`);
console.log(`index.html ${kb(fs.statSync(path.join(OUT, 'index.html')).size)}, client code ${kb(codeOnly.length)} minified, css ${kb(css.length)}`);
console.log(`pyodide ${kb(py.all)} in out/py/ (${kb(py.total)} fetched at load)`);
