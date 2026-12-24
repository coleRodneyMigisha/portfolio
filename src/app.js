// Client: terminal, floating windows, GUI router. DATA is injected by scripts/build.mjs.
'use strict';
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const REDUCED = matchMedia('(prefers-reduced-motion: reduce)').matches;
const COARSE = matchMedia('(pointer: coarse)').matches;
const root = document.documentElement;
const ico = (n) => `<svg class="ic" aria-hidden="true"><use href="#i-${n}"/></svg>`;
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const { site, items, files, links, built } = DATA;
const STAGES = ['Idea', 'Building', 'Demo ready', 'Shipped'];

// ---- content model ----
const norm = (s) => String(s).toLowerCase().replace(/_/g, '-').replace(/\/+$/, '');
// Looked up with names from the visitor or the link, so no inherited keys such as "constructor".
const table = (o) => Object.assign(Object.create(null), o);
const bySlug = table(Object.fromEntries(items.map((i) => [i.slug, i])));
const find = (name) => bySlug[norm(String(name).split('/').filter(Boolean).pop() || '')];
const demoSlugs = items.filter((i) => i.demo).map((i) => i.slug);
const team = (i) => !!i.team, starred = (i) => i.stars > 0;
const rank = (i) => 2 * team(i) + starred(i);
const sorted = (list) => [...list].sort((a, b) => rank(b) - rank(a) || a.slug.localeCompare(b.slug));
const dirs = table({
  projects: sorted(items.filter((i) => i.kind === 'project')),
  lab: sorted(items.filter((i) => i.lab)),
  research: sorted(items.filter((i) => i.kind === 'research')),
});
const decode = (s) => { try { return decodeURIComponent(s); } catch (e) { return s; } };
const statusClass = (s) =>
  /^(Live|Running|Released|Completed|Trained|Live demo|Presented|Demo ready|Shipped)$/.test(s) ? 'ok'
  : /progress|development|prototype|building|preparation/i.test(s) ? 'wip' : 'mut';
const dot = (status) =>
  `<span class="st ${statusClass(status)}"><i class="${status === 'Demo ready' ? 'pd' : ''}">&#9679;</i> ${esc(status)}</span>`;
const shownStatus = (it, inLab) => (inLab && it.lab ? STAGES[it.stage - 1] : it.status);

// ---- virtual filesystem ----
let cwd = [];
const HOME_FILES = ['about.md', 'README.md', 'experience.md', 'education.md', 'skills'];
function stat(p) {
  if (!p.length) return { t: 'dir', p };
  const [a, b, c] = p;
  if (p.length === 1) {
    if (dirs[a]) return { t: 'dir', p };
    if (HOME_FILES.includes(a)) return { t: 'file', p, id: a };
    return a === 'contact' ? { t: 'prog', p } : null;
  }
  const it = dirs[a] && dirs[a].find((x) => x.slug === norm(b));
  if (!it) return null;
  if (p.length === 2) return { t: 'dir', p: [a, it.slug], it };
  return p.length === 3 && c === 'README.md' ? { t: 'file', p, it } : null;
}
function resolve(arg) {
  const p = /^[~/]/.test(arg) ? [] : cwd.slice();
  for (const n of arg.replace(/^~\/?|^\//, '').split('/')) {
    if (!n || n === '.') continue;
    if (n === '..') p.pop();
    else p.push(n);
  }
  return stat(p);
}

// ---- elements and state ----
const out = $('#out'), inp = $('#inp'), disp = $('#disp'), pp = $('#pp'), cur = $('#cur'), trail = $('#trail');
const scroller = $('#scroll'), boot = $('#boot'), col = $('#col'), cw = $('#cw'), cwl = $('#cwl');
let ghost = '', ghostFor = null, snapCursor = true, lineNo = 0, ghostTimer, ghostOn = false;
const hist = [];
let hi = 0, draft = '';
const wins = [];
let zTop = 40;
const isGui = () => root.classList.contains('gui');

const prompt = () =>
  `<b class="co">&gt;</b> ${cwd.length === 2 ? '<span class="pc">(main)</span>' : ''}<b class="co">${cwd.length ? esc(cwd[cwd.length - 1]) : '~'}</b> `;

// The cursor is a block that glides to where an invisible anchor sits in the typed text.
function draw() {
  pp.innerHTML = prompt();
  const v = inp.value, at = inp.selectionStart == null ? v.length : inp.selectionStart;
  const showGhost = ghostFor !== null && v === ghostFor;
  disp.innerHTML = esc(v.slice(0, at)) + '<i id="anc"></i>' + esc(v.slice(at)) + (showGhost ? `<span class="gh">${esc(ghost)}</span>` : '');
  const a = $('#anc'), t = `translate(${a.offsetLeft}px,${a.offsetTop}px)`;
  if (snapCursor) cur.style.transition = trail.style.transition = 'none';
  cur.style.transform = trail.style.transform = t;
  cur.textContent = v[at] || (showGhost ? ghost[0] : '');
  if (snapCursor && a.offsetParent) {
    void cur.offsetWidth;
    cur.style.transition = trail.style.transition = '';
    snapCursor = false;
  }
}

function line(html, cls = '') {
  const d = document.createElement('div');
  d.className = 'ln ' + cls + (lineNo < 12 ? ' a' : '');
  d.style.setProperty('--i', lineNo++);
  d.innerHTML = html;
  out.appendChild(d);
  return d;
}
const cmdBtn = (c) => `<button type="button" class="b" data-run="${esc(c)}">${esc(c)}</button>`;
const co = (t) => `<span class="co">${t}</span>`;

function echo(text) {
  const d = document.createElement('div');
  d.className = 'ln';
  d.innerHTML = prompt() + esc(text);
  out.appendChild(d);
}

function run(text) {
  finishBoot();
  lineNo = 0;
  const t = text.trim();
  if (t === 'clear' || t === 'cls') {
    hist.push(t); hi = hist.length;
    out.innerHTML = ''; boot.innerHTML = ''; inp.value = '';
    return after();
  }
  while (boot.firstChild && !typing) out.appendChild(boot.firstChild);
  echo(text);
  inp.value = ''; ghostFor = null;
  if (t) {
    hist.push(t); hi = hist.length;
    try { exec(t); } catch (e) { line('error: ' + esc(e.message)); }
  }
  after();
}
function after() {
  armGhost();
  if (!COARSE && !isGui()) inp.focus({ preventScroll: true });
  draw(); renderCW();
  requestAnimationFrame(() => { scroller.scrollTop = scroller.scrollHeight; });
}

// ---- commands ----
const ALIASES = {
  projects: 'cd ~/projects', work: 'cd ~/projects', lab: 'cd ~/lab', research: 'cd ~/research',
  about: 'cat ~/about.md', experience: 'cat ~/experience.md', education: 'cat ~/education.md', skills: 'cat ~/skills',
  resume: 'cv', hire: 'contact', 'hire-me': 'contact', man: 'help', '?': 'help',
};
const COMMANDS = ['cv', 'help', 'ls', 'cd', 'pwd', 'cat', 'peek', 'try-out', 'contact', 'whoami', 'history', 'clear', 'sudo', 'gui', './gui'];

function lev(a, b) {
  const row = [...Array(b.length + 1).keys()];
  for (let i = 1; i <= a.length; i++) {
    let prev = row[0];
    row[0] = i;
    for (let j = 1; j <= b.length; j++) {
      const tmp = row[j];
      row[j] = Math.min(row[j] + 1, row[j - 1] + 1, prev + (a[i - 1] === b[j - 1] ? 0 : 1));
      prev = tmp;
    }
  }
  return row[b.length];
}
function unknown(name, args) {
  let best = 'help', score = 99;
  const rest = args.length ? ' ' + args.join(' ') : '';
  for (const c of COMMANDS.concat(Object.keys(ALIASES))) {
    if (c.length < 2 || c === './gui') continue;
    const d = lev(name.toLowerCase(), c);
    if (d < score) { score = d; best = c + rest; }
  }
  for (const s of Object.keys(bySlug)) {
    const d = lev(norm(name), s);
    if (d < score) { score = d; best = 'peek ' + s; }
  }
  if (score > Math.max(2, name.length / 3)) best = 'help';
  line('zsh: command not found: ' + esc(name));
  line('did you mean: ' + cmdBtn(best) + ' ?');
}

function exec(text) {
  const parts = text.split(/\s+/), name = parts[0], args = parts.slice(1);
  if (name === 'sudo' && parts[1] === 'hire-me') {
    line('<span class="ok">Permission granted.</span> I am open to internships and entry-level roles.');
    return cmds.contact();
  }
  if (Object.hasOwn(ALIASES, name) && !args.length) return exec(ALIASES[name]);
  if (HOME_FILES.includes(name) && !args.length) return exec('cat ~/' + name);
  const bare = name.replace(/^\.\//, '');
  const fn = Object.hasOwn(cmds, name) ? cmds[name] : Object.hasOwn(cmds, bare) ? cmds[bare] : null;
  if (!fn || (name.startsWith('./') && name !== './gui' && name !== './contact')) {
    const it = !args.length && find(name);
    return it ? cmds.peek([it.slug]) : unknown(name, args);
  }
  fn(args);
}

function listing(node) {
  const { p } = node;
  if (!p.length) {
    return ['projects', 'lab', 'research'].map((d) => `<button type="button" class="lk" data-run="cd ${d}"><span class="wip">${d}/</span></button>`)
      .concat(HOME_FILES.map((f) => `<button type="button" class="lk" data-run="cat ${f}">${f}</button>`))
      .concat(['<button type="button" class="lk" data-run="contact"><span class="ok">contact*</span></button>']).join('  ');
  }
  if (p.length === 2) return `README.md  ${co('peek')}  ${co('try-out')}\n<span class="mut"># peek shows the details, try-out opens a demo if there is one</span>`;
  const inLab = p[0] === 'lab', list = dirs[p[0]];
  const rows = list.map((it) =>
    `<button type="button" class="e" data-run="peek ${it.slug}"><span class="n">${p[0] === 'projects' ? (team(it) ? co('#') : '') + (starred(it) ? co('*') : '') : ''}${esc(it.slug)}/${it.demo ? ' <span class="mut">[demo]</span>' : ''}</span>${dot(shownStatus(it, inLab))}</button>`).join('');
  return `<div class="lsg">${rows}</div>` + (p[0] === 'projects' ? `<div class="mut">${co('#')} team project &nbsp; ${list.some(starred) ? co('*') + ' GitHub star &nbsp; ' : ''}[demo] try-out works</div>` : '');
}

function peekPanel(it) {
  const ini = ((it.title.match(/[A-Za-z0-9]/g) || ['?']).slice(0, 2).join('')).toUpperCase();
  const mid = (s) => { const n = Math.floor((10 - s.length) / 2); return ' '.repeat(n) + s + ' '.repeat(10 - s.length - n); };
  const kind = it.kind === 'research' ? 'research' : 'project';
  const mark = ['┌──────────┐', '│          │', '│' + mid(ini) + '│', '│' + mid('····') + '│', '│' + mid(kind) + '│', '└──────────┘'].join('\n');
  const s = Math.min(1, 160 / Math.max(it.imgW || 1, it.imgH || 1));
  const pic = it.image
    ? `<img class="pic" src="${esc(it.image)}" alt="${esc(it.title)} screenshot" width="${Math.round(it.imgW * s)}" height="${Math.round(it.imgH * s)}" loading="lazy" decoding="async">`
    : `<pre class="mark" aria-hidden="true">${mark}</pre>`;
  const row = (k, v) => `<dt>${k}</dt><dd>${v}</dd>`;
  const tags = it.tags.map((t) => `<span class="tag">${esc(t)}</span>`).join('') || '<span class="mut">-</span>';
  const ls = it.links.map((l) => `<a href="${esc(l.url)}" target="_blank" rel="noopener">${ico(/github\.com/.test(l.url) ? 'github' : 'ext')} ${esc(l.label)}</a>`).join('  ') || '<span class="mut">none yet</span>';
  return `<div class="peek">${pic}<dl class="kv">`
    + row('name', `<b>${esc(it.title)}</b> <span class="mut">(${esc(it.slug)})</span>`)
    + row('status', dot(it.status) + (it.lab ? ` <span class="mut">lab: stage ${it.stage} of 4, ${STAGES[it.stage - 1]}</span>` : ''))
    + row('date', esc(it.dateLabel)) + row('group', esc(it.group)) + row('stack', tags) + row('summary', esc(it.summary))
    + (it.stars > 0 ? row('stars', co('*') + ' ' + it.stars + ' on GitHub') : '')
    + row('outcome', it.outcome ? esc(it.outcome) : '<span class="mut">(to be added)</span>')
    + row('links', ls)
    + row('demo', it.demo ? `<span class="ok"><i class="pd">&#9679;</i> yes:</span> <button type="button" class="lk co" data-run="try-out ${it.slug}">try-out ${it.slug}</button>` : '<span class="mut">not yet</span>')
    + '</dl></div>';
}

const target = (args) => (args[0] ? find(args[0]) : cwd.length === 2 ? find(cwd[1]) : null);
const tmpl = (id) => $('#t-' + id).content.cloneNode(true);

const cmds = {
  help() { line('').append(tmpl('help')); },
  ls(args) {
    const n = args[0] ? resolve(args[0]) : stat(cwd);
    if (!n) return line('ls: no such file or directory: ' + esc(args[0]));
    if (n.t !== 'dir') return line(esc(args[0]));
    line(listing(n));
  },
  cd(args) {
    const n = args[0] && args[0] !== '~' ? resolve(args[0]) : { t: 'dir', p: [] };
    if (!n) return line('cd: no such file or directory: ' + esc(args[0]));
    if (n.t !== 'dir') return line('cd: not a directory: ' + esc(args[0]));
    cwd = n.p;
  },
  pwd() { line('/home/cole' + (cwd.length ? '/' + cwd.join('/') : '')); },
  cat(args) {
    if (!args[0]) return line('usage: cat &lt;file&gt;');
    const n = resolve(args[0]);
    if (!n) return line('cat: ' + esc(args[0]) + ': No such file or directory');
    if (n.t === 'dir') return line('cat: ' + esc(args[0]) + ': Is a directory');
    if (n.t === 'prog') return cmds.contact();
    if (n.it) return line(esc(n.it.title + '\n' + n.it.summary + (n.it.outcome ? '\n' + n.it.outcome : '') + '\n\nTry: peek ' + n.it.slug));
    line(esc(files[n.id]));
  },
  history() { hist.forEach((c, i) => line(`<span class="mut">${String(i + 1).padStart(3)}</span>  ${esc(c)}`)); },
  whoami() { line('').append(tmpl('intro')); line(`<span class="mut">updated ${built}</span>`); },
  cv() { line(`CV: <a href="${esc(links[3].href)}" target="_blank" rel="noopener">${esc(links[3].text)}</a>`); open(links[3].href, '_blank', 'noopener'); },
  peek(args) {
    const it = target(args);
    if (!it) return line(args[0] ? `peek: no such project: ${esc(args[0])}\n<span class="mut">try: </span>${co('ls projects')}` : 'usage: peek &lt;name&gt;\n  (or run it inside a project folder)');
    line(peekPanel(it));
  },
  'try-out'(args) {
    const it = target(args);
    if (!args[0] && !it) return line('usage: try-out &lt;name&gt;\n\ndemos: ' + demoSlugs.join(', '));
    if (!it || !it.demo) return line(`no demo for ${esc(args[0] || '')} yet. try: ${co('peek ' + esc(args[0] || ''))}\n<span class="mut">demos: ${demoSlugs.join(', ')}</span>`);
    line(`opening ${esc(it.slug)} demo... <span class="mut">(Esc closes it)</span>`);
    openWindow(it.slug);
  },
  contact() {
    line('<div class="cbk">' + links.map((l) => `<a href="${esc(l.href)}"${l.id === 'mail' ? '' : ' target="_blank" rel="noopener"'}>${ico(l.id)}<b>${l.label}</b><span>${esc(l.text)}</span></a>`).join('')
      + `<button type="button" class="cp lk co" data-copy>${ico('copy')} <span>copy email</span></button></div>`);
  },
  gui() {
    const d = line('loading interface... <span class="co"></span>');
    let n = 0;
    const tick = () => {
      n++;
      $('span', d).textContent = '[' + '#'.repeat(n * 2) + '.'.repeat(10 - n * 2) + '] ' + n * 20 + '%';
      if (n < 5) setTimeout(tick, REDUCED ? 0 : 80); else location.hash = '#/gui';
    };
    tick();
  },
  './gui'() { cmds.gui(); },
};
cmds.tryout = cmds['try-out'];

// ---- tab completion ----
function complete() {
  if (!inp.value && wins.length) { const w = wins[wins.length - 1]; w.style.zIndex = ++zTop; $('.tb', w).focus(); return; }
  const v = inp.value, at = inp.selectionStart, head = v.slice(0, at), words = head.split(/\s+/), last = words[words.length - 1];
  let cands;
  if (words.length === 1) cands = COMMANDS.filter((c) => c.startsWith(last));
  else {
    const c0 = words[0], slash = last.lastIndexOf('/'), pre = slash >= 0 ? last.slice(0, slash + 1) : '', part = last.slice(pre.length);
    let names = [];
    if (['peek', 'try-out', 'tryout'].includes(c0)) names = items.map((i) => i.slug);
    else if (c0 === 'sudo') names = ['hire-me'];
    else {
      const n = resolve(pre || '.');
      if (n && n.t === 'dir') {
        const p = n.p;
        names = !p.length ? ['projects/', 'lab/', 'research/'].concat(c0 === 'cat' ? HOME_FILES : [])
          : p.length === 1 ? dirs[p[0]].map((i) => i.slug + '/') : (c0 === 'cat' ? ['README.md'] : []);
        if (!p.length && c0 !== 'cat') names = names.filter((x) => x.endsWith('/'));
        if (c0 === 'ls' || c0 === 'cd') names = names.filter((x) => x.endsWith('/'));
      }
    }
    cands = names.filter((x) => norm(x).startsWith(norm(part))).map((x) => pre + x);
  }
  if (!cands.length) return;
  let pre = cands[0];
  for (const c of cands) while (!c.startsWith(pre)) pre = pre.slice(0, -1);
  if (cands.length === 1 && !pre.endsWith('/')) pre += ' ';
  const nv = head.slice(0, head.length - last.length) + pre + v.slice(at);
  if (nv !== v) {
    inp.value = nv;
    const pos = nv.length - (v.length - at);
    inp.setSelectionRange(pos, pos); ghostFor = null; draw();
  } else if (cands.length > 1) { lineNo = 0; line(cands.map(esc).join('  ')); }
}

// ---- ghost text: after a pause, suggest "ls projects" ----
function armGhost() {
  clearTimeout(ghostTimer); ghostOn = false;
  if (inp.value || ghostFor !== null) return;
  ghostTimer = setTimeout(() => {
    if (inp.value || isGui()) return;
    ghostOn = true; ghost = 'ls projects'; ghostFor = ''; draw();
  }, 6000);
}
function fill(text, ghostText) {
  inp.value = text; ghost = ghostText || ''; ghostFor = ghostText ? text : null;
  inp.focus({ preventScroll: true }); inp.setSelectionRange(text.length, text.length); draw();
}

inp.addEventListener('keydown', (e) => {
  const k = e.key;
  if (ghostOn && (k === 'Tab' || k === 'ArrowRight')) { e.preventDefault(); fill(ghost); ghostOn = false; return; }
  if (ghostOn) { ghostOn = false; ghostFor = null; ghost = ''; draw(); }
  if (k === 'Enter') { e.preventDefault(); run(inp.value); }
  else if (k === 'ArrowUp') {
    e.preventDefault();
    if (hi > 0) { if (hi === hist.length) draft = inp.value; inp.value = hist[--hi]; inp.setSelectionRange(9999, 9999); ghostFor = null; draw(); }
  } else if (k === 'ArrowDown') {
    e.preventDefault();
    if (hi < hist.length) { hi++; inp.value = hi === hist.length ? draft : hist[hi]; inp.setSelectionRange(9999, 9999); ghostFor = null; draw(); }
  } else if (k === 'Tab') { e.preventDefault(); complete(); }
  else if (e.ctrlKey && k === 'l') { e.preventDefault(); run('clear'); }
  else if (e.ctrlKey && k === 'c' && inp.selectionStart === inp.selectionEnd) { e.preventDefault(); echo(inp.value + '^C'); inp.value = ''; ghostFor = null; after(); }
  else if (e.ctrlKey && k === 'u') { e.preventDefault(); inp.value = ''; ghostFor = null; draw(); }
  else if (k === '?' && !inp.value) { e.preventDefault(); run('help'); }
});
inp.addEventListener('input', () => { ghostFor = null; draw(); armGhost(); });
document.addEventListener('selectionchange', () => { if (document.activeElement === inp) draw(); });
inp.addEventListener('focus', () => setTimeout(draw));
addEventListener('resize', draw);

function copyEmail(label) {
  try { navigator.clipboard.writeText(site.email); } catch (e) { /* clipboard blocked: the address is visible anyway */ }
  const t = label.textContent;
  label.textContent = 'copied';
  setTimeout(() => (label.textContent = t), 1500);
}
$('#term').addEventListener('click', (e) => {
  const r = e.target.closest('[data-run]');
  if (r) return run(r.dataset.run);
  const c = e.target.closest('[data-copy]');
  if (c) copyEmail($('span', c));
});
scroller.addEventListener('pointerup', (e) => { if (!e.target.closest('a,button') && getSelection().isCollapsed) inp.focus({ preventScroll: true }); });
$('#chips').addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) run(b.dataset.c); });

// ---- command window ----
function renderCW() {
  const n = cwd.length;
  $('#fpath').textContent = n ? '~/' + cwd.join('/') : '~';
  $('#fmode').textContent = wins.length ? 'demo' : 'shell';
  const d = demoSlugs.map((s) => `${s} <span class="tg">[demo]</span>`).join(', ');
  const list = !n ? [['ls', 'list what is here'], ['cd projects', 'everything I have built'], ['cd lab', 'what I am building now'], ['cd research', 'papers'], ['cat about.md', 'who I am'], ['contact', 'how to reach me'], ['help', 'all commands'], ['./gui', 'the normal website']]
    : n === 1 ? [['ls', 'list this folder'], ['peek <name>', 'details of one'], ['try-out <name>', 'open a demo: ' + d], ['cd ..', 'back home'], ['contact', 'how to reach me']]
    : [['peek', 'details of ' + cwd[1]], ['try-out', 'open its demo, if any'], ['cat README.md', 'short summary'], ['cd ..', 'back up']];
  cwl.innerHTML = (wins.length ? '<p class="note">Esc closes the window; drag the title bar to move it. Tab on an empty prompt focuses it.</p>' : '')
    + '<ul>' + list.map(([c, d2]) => {
      const m = c.match(/^(\S+)( <name>)?(.*)$/);
      return `<li><button type="button" class="cmd" data-c="${esc(c)}">${esc(m[1] + (m[3] || ''))}${m[2] ? '<span class="ph">&nbsp;&lt;name&gt;</span>' : ''}</button><span class="d">${d2}</span></li>`;
    }).join('') + '</ul>';
}
cwl.addEventListener('click', (e) => {
  const b = e.target.closest('.cmd');
  if (!b) return;
  const c = b.dataset.c, i = c.indexOf('<');
  if (i >= 0) fill(c.slice(0, i), c.slice(i)); else run(c);
});
function collapseCW(on) {
  cw.classList.toggle('col', on);
  col.classList.toggle('cwc', on);
  col.classList.toggle('cwo', !on && innerWidth >= 900);
  $('#cwt').textContent = on ? '? commands' : 'commands';
  const b = $('#cwb');
  b.setAttribute('aria-expanded', !on);
  b.setAttribute('aria-label', on ? 'Expand commands' : 'Collapse commands');
  b.innerHTML = ico(on ? 'plus' : 'min');
}
$('#cwb').addEventListener('click', () => collapseCW(!cw.classList.contains('col')));

// ---- draggable windows ----
function place(el, x, y) {
  el.style.left = clamp(x, 0, innerWidth - el.offsetWidth) + 'px';
  el.style.top = clamp(y, 0, innerHeight - 60) + 'px';
}
function draggable(el, handle) {
  handle.addEventListener('pointerdown', (e) => {
    if (e.target.closest('button')) return;
    const r = el.getBoundingClientRect(), dx = e.clientX - r.left, dy = e.clientY - r.top;
    handle.setPointerCapture(e.pointerId);
    const mv = (m) => place(el, m.clientX - dx, m.clientY - dy);
    const up = () => { handle.removeEventListener('pointermove', mv); handle.removeEventListener('pointerup', up); handle.removeEventListener('pointercancel', up); };
    handle.addEventListener('pointermove', mv); handle.addEventListener('pointerup', up); handle.addEventListener('pointercancel', up);
  });
  handle.addEventListener('keydown', (e) => {
    const d = { ArrowLeft: [-16, 0], ArrowRight: [16, 0], ArrowUp: [0, -16], ArrowDown: [0, 16] }[e.key];
    if (!d) return;
    e.preventDefault();
    const r = el.getBoundingClientRect();
    place(el, r.left + d[0], r.top + d[1]);
  });
}
draggable(cw, $('#cwh'));

const WIN_TITLES = { umeme: 'umeme: battery guard simulator', univenv: 'univenv: storage saver', maktaba: 'maktaba: search my library', 'semi-colon': 'semi-colon: run Python and JavaScript' };
function openWindow(slug) {
  if (wins.length >= 3) closeWindow(wins[0]);
  const w = document.createElement('div'), n = wins.length;
  w.className = 'win'; w.setAttribute('role', 'dialog'); w.setAttribute('aria-label', WIN_TITLES[slug]); w.tabIndex = -1;
  w.style.setProperty('--w', (slug === 'semi-colon' ? 680 : 480) + 'px');
  w.style.zIndex = ++zTop;
  w.innerHTML = `<div class="tb" tabindex="0" aria-label="Move window: drag the title bar, or use the arrow keys"><i></i><i></i><i></i><span class="tt">${esc(WIN_TITLES[slug])}</span><button class="x" type="button" aria-label="Close window">${ico('x')}</button></div><div class="wb"></div>`;
  $('#wins').appendChild(w);
  const ww = w.offsetWidth;
  place(w, innerWidth < 760 ? (innerWidth - ww) / 2 : innerWidth - ww - 40 - n * 30, (innerWidth < 760 ? 70 : 90) + n * 36);
  w.style.maxHeight = innerHeight - w.offsetTop - 70 + 'px';
  DEMOS[slug]($('.wb', w));
  draggable(w, $('.tb', w));
  w.addEventListener('pointerdown', () => { w.style.zIndex = ++zTop; });
  $('.x', w).addEventListener('click', () => closeWindow(w));
  wins.push(w); renderCW();
}
function closeWindow(w) {
  const i = wins.indexOf(w);
  if (i < 0) return;
  wins.splice(i, 1);
  const wb = $('.wb', w);
  if (wb.stop) wb.stop();
  w.remove(); renderCW();
  if (!isGui()) inp.focus({ preventScroll: true });
}
document.addEventListener('keydown', (e) => {
  if (e.key.length === 1 && !e.ctrlKey && !e.metaKey && !e.altKey && !isGui() && !/^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName) && !e.target.closest('.win')) inp.focus({ preventScroll: true });
  if (e.key !== 'Escape') return;
  if ($('#sheet').classList.contains('open')) return closeSheet();
  if (wins.length) closeWindow(wins.reduce((a, b) => (+b.style.zIndex > +a.style.zIndex ? b : a)));
});

// ---- boot text (static in the HTML; typed out as decoration) ----
let typing = false, bootTimer, booted = false;
function finishBoot() {
  if (!typing) return;
  clearTimeout(bootTimer); typing = false;
  $$('.ln[data-html]', boot).forEach((l) => { l.innerHTML = l.dataset.html; });
  const card = $('.intro', boot);
  if (card) card.style.visibility = '';
}
function bootType() {
  if (booted) return;
  booted = true;
  const lns = $$('.ln', boot);
  if (REDUCED || !lns.length) return;
  typing = true;
  const full = lns.map((l) => l.textContent);
  lns.forEach((l, i) => { l.dataset.html = l.innerHTML; l.innerHTML = '<span></span><span style="visibility:hidden"></span>'; l.lastChild.textContent = full[i]; });
  $('.intro', boot).style.visibility = 'hidden';
  let li = 0, ch = 0;
  const step = () => {
    const l = lns[li];
    if (ch < full[li].length) {
      ch++;
      l.firstChild.textContent = full[li].slice(0, ch); l.lastChild.textContent = full[li].slice(ch);
      bootTimer = setTimeout(step, 22);
    } else {
      l.innerHTML = l.dataset.html; li++; ch = 0;
      if (li < lns.length) bootTimer = setTimeout(step, 160); else finishBoot();
    }
  };
  bootTimer = setTimeout(step, 500);
}
['keydown', 'pointerdown'].forEach((t) => document.addEventListener(t, finishBoot, true));

// ---- GUI ----
const sheet = $('#sheet'), scrim = $('#sb');
let sheetFrom = null;
function openSheet(slug) {
  sheetFrom = document.activeElement;
  $('#sheett').textContent = '~/lab/' + slug + '/demo';
  const b = $('#sheetb');
  b.innerHTML = '';
  DEMOS[slug](b);
  sheet.classList.add('open'); scrim.classList.add('open'); sheet.removeAttribute('aria-hidden');
  $('#sheetx').focus();
}
function closeSheet() {
  sheet.classList.remove('open'); scrim.classList.remove('open'); sheet.setAttribute('aria-hidden', 'true');
  const b = $('#sheetb');
  if (b.stop) { b.stop(); b.stop = null; }
  b.innerHTML = '';
  if (sheetFrom && sheetFrom.focus) sheetFrom.focus();
  sheetFrom = null;
}
sheet.setAttribute('aria-hidden', 'true');
$('#sheetx').addEventListener('click', closeSheet);
scrim.addEventListener('click', closeSheet);
$('#gui').addEventListener('click', (e) => {
  const t = e.target.closest('[data-try]');
  if (t) return openSheet(t.dataset.try);
  if (e.target.closest('#gcopy')) return copyEmail($('span', $('#gcopy')));
  const g = e.target.closest('a[data-g]');
  if (g && !e.ctrlKey && !e.metaKey && !e.shiftKey && e.button === 0) { e.preventDefault(); location.hash = '#/gui/' + g.dataset.g; }
});
$('#gchips').addEventListener('click', (e) => {
  const b = e.target.closest('button');
  if (!b) return;
  $$('#gchips button').forEach((x) => x.setAttribute('aria-pressed', x === b));
  $$('#wl .card').forEach((c) => { c.hidden = !!b.dataset.g && c.dataset.group !== b.dataset.g; });
});

function projectView(it, inLab) {
  const dir = inLab ? 'lab' : it.kind === 'research' ? 'research' : 'projects';
  const pic = it.image ? `<img class="pic" src="${esc(it.image)}" alt="${esc(it.title)} screenshot" width="${Math.round(it.imgW * Math.min(1, 160 / Math.max(it.imgW, it.imgH)))}" height="${Math.round(it.imgH * Math.min(1, 160 / Math.max(it.imgW, it.imgH)))}" loading="lazy" decoding="async">` : '';
  const stage = it.lab ? `<ol class="stg" aria-label="Stage ${it.stage} of 4: ${STAGES[it.stage - 1]}">${STAGES.map((s, i) => `<li class="${i < it.stage ? 'on' : ''}${i === it.stage - 1 ? ' cu' : ''}">${s}</li>`).join('')}</ol>` : '';
  $('#g-proj').innerHTML = `<div class="card"><div class="ct"><i></i><i></i><i></i><span>~/${dir}/${esc(it.slug)}</span></div><div class="cb"><h2>${esc(it.title)}</h2>`
    + `<p class="meta">${dot(it.status)} &middot; ${esc(it.dateLabel)} &middot; ${esc(it.group)}</p>${stage}${pic}<p>${esc(it.summary)}</p>`
    + (it.tags.length ? `<p>${it.tags.map((t) => `<span class="tag">${esc(t)}</span>`).join('')}</p>` : '')
    + (it.outcome ? `<p><b>Outcome:</b> ${esc(it.outcome)}</p>` : '')
    + `<div class="row">${it.links.map((l, i) => `<a class="btn${i ? ' o' : ''}" href="${esc(l.url)}" target="_blank" rel="noopener">${ico(/github\.com/.test(l.url) ? 'github' : 'ext')}${esc(l.label)}</a>`).join('')}`
    + (it.demo ? `<button class="btn o js-only" type="button" data-try="${it.slug}">Try it</button>` : '')
    + `<a class="btn o" href="/${it.kind === 'research' ? 'research' : 'work'}/${it.slug}/">Full case study</a><a class="btn o" href="#peek/${it.slug}">${ico('term')}Open in the terminal</a><a class="btn o" href="#/gui/${inLab ? 'lab' : 'work'}">${inLab ? 'All lab' : 'All work'}</a></div></div></div>`;
}
function showPage([tab, name]) {
  let page = 'g-home', cur2 = 'home';
  if (tab === 'work' || tab === 'lab') {
    cur2 = tab; page = 'g-' + tab;
    const it = name && find(name);
    if (it && (tab === 'work' || it.lab)) { projectView(it, tab === 'lab'); page = 'g-proj'; }
  } else if (tab === 'about' || tab === 'contact') { cur2 = tab; page = 'g-' + tab; }
  $$('.page').forEach((p) => { p.hidden = p.id !== page; });
  $$('#tabbar a').forEach((a) => (a.dataset.t === cur2 ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current')));
  scrollTo(0, 0);
}

// ---- routing ----
let pending = null;
function route() {
  const h = location.hash, gui = h.indexOf('#/gui') === 0;
  root.classList.toggle('gui', gui);
  if (gui) {
    wins.slice().forEach(closeWindow);
    return showPage(h.slice(6).split('/').filter(Boolean));
  }
  closeSheet();
  snapCursor = true; draw(); bootType(); armGhost();
  if (!COARSE) inp.focus({ preventScroll: true });
  const m = /^#(peek|try-out|try|cd)\/(.+)$/.exec(h);
  if (m) {
    history.replaceState(null, '', location.pathname + location.search + '#/');
    pending = (m[1] === 'try' ? 'try-out' : m[1]) + ' ' + decode(m[2]);
    setTimeout(() => { run(pending); pending = null; }, 0);
  }
  renderCW();
}
addEventListener('hashchange', route);

// ---- footer heartbeat: shows the last automated run if the data branch has a fresh file ----
function heartbeat() {
  fetch('https://raw.githubusercontent.com/coleRodneyMigisha/portfolio/data/heartbeat.json', { cache: 'no-store' })
    .then((r) => (r.ok ? r.json() : null))
    .then((d) => {
      if (!d || typeof d !== 'object') return;
      const ok = ['updated_at', 'latest_repo', 'latest_event'].every((k) => typeof d[k] === 'string' && d[k].trim()) && String(d.run_status).toLowerCase() === 'ok';
      const age = Date.now() - Date.parse(d.updated_at);
      if (!ok || Number.isNaN(age) || age < -600000 || age > 86400000) return;
      const el = $('#hb');
      el.textContent = 'last activity ' + new Date(d.updated_at).toISOString().slice(0, 10);
      el.hidden = false;
    })
    .catch(() => { /* offline or blocked: the line stays hidden */ });
}

function init() {
  collapseCW(innerWidth < 1100);
  route();
  if (!isGui()) draw();
  heartbeat();
}
