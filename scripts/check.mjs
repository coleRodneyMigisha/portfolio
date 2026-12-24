// Validates content and the built site without a browser. Run after `pnpm run build`.
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import matter from 'gray-matter';
import { ROOT, SITE_URL, loadContent } from './lib/content.mjs';
import { minifyJs } from './lib/minify.mjs';

const OUT = path.join(ROOT, 'out');
const BUDGET = { indexHtml: 160 * 1024, js: 40 * 1024 };
const EXTERNAL_FETCH_HOSTS = ['raw.githubusercontent.com'];
let failures = 0;
const fail = (m) => { failures++; console.error('FAIL ' + m); };
const ok = (m) => console.log('ok   ' + m);

const walk = (d) => fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(path.join(d, e.name)) : [path.join(d, e.name)]));
if (!fs.existsSync(OUT)) { console.error('out/ is missing: run pnpm run build first'); process.exit(1); }

// 1. content validates (throws with the file and field)
const c = loadContent();
ok(`content: ${c.projects.length} projects, ${c.research.length} research items`);

// 2. required files
for (const f of ['index.html', '404.html', 'sitemap.xml', 'robots.txt', '_headers', 'og-image.png', 'favicon.svg', 'assets/site.css', 'py/pyodide.js', 'py/pyodide.asm.js', 'py/pyodide.asm.wasm', 'py/python_stdlib.zip', 'py/pyodide-lock.json']) {
  if (!fs.existsSync(path.join(OUT, f)) || fs.statSync(path.join(OUT, f)).size === 0) fail(`missing or empty out/${f}`);
}
const headers = fs.existsSync(path.join(OUT, '_headers')) ? fs.readFileSync(path.join(OUT, '_headers'), 'utf8') : '';
if (!/Content-Security-Policy:.*default-src 'self'/.test(headers) || !/X-Content-Type-Options: nosniff/.test(headers)) fail('_headers lacks the CSP or nosniff');
if (!/frame-ancestors 'none'/.test(headers)) fail('_headers lets other sites frame the page');

// 3. pages: head tags, links, colours
const htmlFiles = walk(OUT).filter((f) => f.endsWith('.html'));
const exists = (p) => {
  const clean = decodeURIComponent(p.split('#')[0].split('?')[0]);
  const f = path.join(OUT, clean);
  return fs.existsSync(f) && (fs.statSync(f).isFile() || fs.existsSync(path.join(f, 'index.html')));
};
for (const f of htmlFiles) {
  const rel = path.relative(OUT, f), raw = fs.readFileSync(f, 'utf8');
  const html = raw.replace(/<script\b[^>]*>[\s\S]*?<\/script>/g, '<script></script>'); // markup only, not JS strings
  const isWork = /^(work|research)\//.test(rel);
  if (isWork) {
    for (const re of [/<title>[^<]+<\/title>/, /<meta name="description" content="[^"]+"/, /<link rel="canonical" href="https:\/\/[^"]+"/, /<meta property="og:title"/, /<meta name="twitter:card"/, /application\/ld\+json/]) {
      if (!re.test(raw)) fail(`${rel}: missing ${re}`);
    }
  }
  for (const m of html.matchAll(/(?:href|src)="([^"]+)"/g)) {
    const u = m[1];
    if (u.startsWith('#') || u.startsWith('mailto:') || u.startsWith('data:')) continue;
    if (/^https?:\/\//.test(u)) {
      if (u.startsWith(SITE_URL + '/') && !exists(u.slice(SITE_URL.length))) fail(`${rel}: link to missing page ${u}`);
      continue;
    }
    if (u.startsWith('//')) { fail(`${rel}: protocol-relative URL ${u}`); continue; }
    const target = u.startsWith('/') ? u : '/' + path.posix.join(path.posix.dirname('/' + rel), u);
    if (!exists(target)) fail(`${rel}: broken link ${u}`);
  }
  // external resources: only same-origin scripts, styles and images
  for (const m of html.matchAll(/<(script|img|iframe|link)\b[^>]*?(?:src|href)="(https?:\/\/[^"]+)"/g)) {
    if (m[1] === 'link' && /rel="canonical"/.test(m[0])) continue;
    fail(`${rel}: external ${m[1]} resource ${m[2]}`);
  }
}
ok(`${htmlFiles.length} html files: links resolve, head tags present`);

for (const f of [...htmlFiles, path.join(OUT, 'assets/site.css')]) {
  const t = fs.readFileSync(f, 'utf8');
  if (/#fff(?:fff)?(?![0-9a-f])/i.test(t.replace(/&#\d+;/g, ''))) fail(`${path.relative(OUT, f)}: contains #fff`);
}
ok('no #fff');

// 4. sizes
const indexSize = fs.statSync(path.join(OUT, 'index.html')).size;
if (indexSize > BUDGET.indexHtml) fail(`index.html is ${(indexSize / 1024).toFixed(1)} KB (budget 160 KB)`); else ok(`index.html ${(indexSize / 1024).toFixed(1)} KB`);
const clientSrc = ['app.js', 'demos.js', 'editor.js'].map((n) => fs.readFileSync(path.join(ROOT, 'src', n), 'utf8')).join('\n');
const jsSize = minifyJs(`(()=>{${clientSrc}\ninit();})();`).length;
if (jsSize > BUDGET.js) fail(`client JS is ${(jsSize / 1024).toFixed(1)} KB minified (budget 40 KB)`); else ok(`client JS ${(jsSize / 1024).toFixed(1)} KB minified`);

// 5. external URLs in the client code: only the heartbeat fetch is allowed
const jsFiles = ['app.js', 'demos.js', 'editor.js', 'workers/js.worker.js', 'workers/py.worker.js'];
for (const n of jsFiles) {
  const s = fs.readFileSync(path.join(ROOT, 'src', n), 'utf8');
  for (const m of s.matchAll(/https?:\/\/([a-z0-9.-]+)/gi)) if (!EXTERNAL_FETCH_HOSTS.includes(m[1])) fail(`src/${n}: unexpected URL ${m[0]}`);
}
ok('client code only talks to ' + EXTERNAL_FETCH_HOSTS.join(', '));

// 6. hidden entries are absent everywhere
const sitemap = fs.readFileSync(path.join(OUT, 'sitemap.xml'), 'utf8');
const index = fs.readFileSync(path.join(OUT, 'index.html'), 'utf8');
for (const dir of ['projects', 'research']) {
  for (const name of fs.readdirSync(path.join(ROOT, 'content', dir))) {
    if (!name.endsWith('.md') || name.startsWith('_')) continue;
    const d = matter(fs.readFileSync(path.join(ROOT, 'content', dir, name), 'utf8')).data;
    if (d.visible) continue;
    const out = dir === 'research' ? 'research' : 'work';
    const bad = [fs.existsSync(path.join(OUT, out, d.slug)) && `out/${out}/${d.slug} exists`, sitemap.includes(`/${d.slug}/`) && 'listed in sitemap',
      new RegExp(`data-slug="${d.slug}"|"slug":"${d.slug}"|~/(lab|projects|research)/${d.slug}\\b|id="t-${d.slug}"`).test(index) && 'present in index.html'].filter(Boolean);
    if (bad.length) fail(`hidden entry ${d.slug}: ${bad.join(', ')}`); else ok(`hidden entry ${d.slug} is absent`);
  }
}

// 7. sitemap entries exist, every visible entry is listed
for (const m of sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)) if (!exists(m[1].slice(SITE_URL.length) || '/')) fail(`sitemap lists missing page ${m[1]}`);
for (const it of [...c.projects, ...c.research]) if (!sitemap.includes(`/${it.kind === 'research' ? 'research' : 'work'}/${it.slug}/`)) fail(`sitemap lacks ${it.slug}`);
ok('sitemap matches the pages');

// 8. images in public/images are used by some content file (hidden entries count)
const allContent = ['projects', 'research'].flatMap((d) => fs.readdirSync(path.join(ROOT, 'content', d)).map((n) => fs.readFileSync(path.join(ROOT, 'content', d, n), 'utf8'))).join('\n');
for (const img of fs.readdirSync(path.join(ROOT, 'public', 'images'))) if (!allContent.includes('/images/' + img)) fail(`public/images/${img} is not used by any content file`);

// 9. hostile input: names every object inherits, a broken link, and a script that prints without end
const appSrc = fs.readFileSync(path.join(ROOT, 'src/app.js'), 'utf8');
const model = appSrc.slice(appSrc.indexOf('// ---- content model'), appSrc.indexOf('// ---- elements and state'));
const odd = vm.runInNewContext(`const items = DATA; ${model}
  ['constructor', '__proto__', 'toString'].filter((n) => find(n) || stat([n]) || stat([n, 'x']))
    .concat(find(DATA[0].slug) ? [] : ['a real project is not found'], decode('%') === '%' ? [] : ['decode'])`, { DATA: [...c.projects, ...c.research] });
if (odd.length) fail(`names that should not resolve: ${odd.join(', ')}`); else ok('inherited names and broken links are refused');
const posted = [];
const fake = { postMessage: (m) => posted.push(m), importScripts() { for (let i = 0; i < 5000; i++) fake.console.log('x'.repeat(100000)); } };
vm.runInNewContext(fs.readFileSync(path.join(ROOT, 'src/workers/js.worker.js'), 'utf8'), { self: fake, URL: { createObjectURL: () => '' }, Blob: class {} });
fake.onmessage({ data: '' });
if (posted.length > 401 || posted.some((m) => (m.s || '').length > 4000) || posted.at(-1).t !== 'done') fail(`the demo worker sent ${posted.length} messages`); else ok('the demo worker limits what it sends');

console.log(failures ? `\n${failures} check(s) failed` : '\nall checks passed');
process.exit(failures ? 1 : 0);
