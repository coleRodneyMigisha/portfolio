// semi-colon demo: a small real editor. JavaScript runs in a Blob worker, Python in Pyodide
// (self-hosted in /py/, loaded only after the visitor asks). Both stop after 5 seconds.
const RUN_LIMIT_MS = 5000;
const MAX_LINES = 400; // the workers stop sending after this many too

function makeWorker(source) {
  const url = URL.createObjectURL(new Blob([source], { type: 'text/javascript' }));
  const w = new Worker(url);
  URL.revokeObjectURL(url);
  return w;
}

DEMOS['semi-colon'] = (el) => {
  el.append(tmpl('semi-colon'));
  const starters = DATA.starters, mb = Math.round(DATA.pyBytes / 1048576);
  const files = { python: starters.python.map((s) => s.code), javascript: starters.javascript.map((s) => s.code) };
  const ui = {
    seg: $$('.seg button', el), list: $('.files', el), fn: $('.fn', el), run: $('.runb', el), stop: $('.stopb', el),
    load: $('.pyload', el), loadBtn: $('.pyb', el), cancel: $('.pyc', el), msg: $('.pym', el),
    ta: $('textarea', el), gut: $('.gut', el), out: $('.oup', el),
  };
  let lang = 'python', idx = 0, runWorker = null, runTimer = 0, finished = true, lines = 0, scrolling = 0;
  let py = null, pyState = 'idle'; // idle | loading | ready
  ui.loadBtn.textContent = `Load Python (about ${mb} MB)`;

  const put = (kind, text = '') => {
    if (lines >= MAX_LINES) return;
    const s = document.createElement('span');
    s.className = kind === 'err' ? 'e' : kind === 'note' ? 'n' : '';
    lines++;
    s.textContent = lines === MAX_LINES ? 'Output limit reached, the rest is hidden.\n' : String(text).slice(0, 4000).replace(/\n+$/, '') + '\n';
    ui.out.appendChild(s);
    // once per frame: measuring after every line froze the page on a script that prints a lot
    if (!scrolling) scrolling = requestAnimationFrame(() => { scrolling = 0; ui.out.scrollTop = ui.out.scrollHeight; });
  };
  const clearOut = () => { ui.out.textContent = ''; lines = 0; };
  const refreshGutter = () => {
    const n = ui.ta.value.split('\n').length;
    ui.gut.textContent = Array.from({ length: n }, (_, i) => i + 1).join('\n');
    ui.gut.scrollTop = ui.ta.scrollTop;
  };
  const show = () => {
    ui.seg.forEach((b) => b.setAttribute('aria-pressed', b.dataset.l === lang));
    ui.list.innerHTML = starters[lang].map((s, i) => `<button type="button" data-i="${i}"${i === idx ? ' aria-current="true"' : ''}>${esc(s.name)}</button>`).join('');
    ui.fn.textContent = starters[lang][idx].name;
    ui.ta.value = files[lang][idx];
    ui.load.hidden = lang !== 'python' || pyState === 'ready';
    refreshGutter();
    syncButtons();
  };
  const syncButtons = () => {
    const busy = !finished;
    ui.run.disabled = busy || (lang === 'python' && pyState !== 'ready');
    ui.stop.disabled = !busy;
    ui.loadBtn.hidden = pyState === 'loading';
    ui.cancel.hidden = pyState !== 'loading';
  };

  function endRun(note) {
    clearTimeout(runTimer);
    if (runWorker && runWorker !== py) runWorker.terminate();
    if (note) put('note', note);
    runWorker = null; finished = true; syncButtons();
  }

  function startPython() {
    pyState = 'loading';
    ui.msg.textContent = 'Starting Python...';
    syncButtons();
    py = makeWorker(DATA.workers.py);
    const mine = py;
    py.onmessage = (e) => {
      if (mine !== py) return;
      const m = e.data;
      if (m.t === 'prog') ui.msg.textContent = `Loading Python: ${(m.got / 1048576).toFixed(1)} of ${(m.total / 1048576).toFixed(1)} MB`;
      else if (m.t === 'ready') { pyState = 'ready'; ui.load.hidden = true; ui.msg.textContent = ''; syncButtons(); put('note', 'Python is ready. Press Run.'); }
      else if (m.t === 'fail') { pyState = 'idle'; ui.msg.textContent = 'Could not load Python: ' + m.s; py = null; syncButtons(); }
      else if (m.t === 'out' || m.t === 'err') put(m.t, m.s);
      else if (m.t === 'done') endRun();
    };
    py.onerror = (e) => { if (mine === py) { pyState = 'idle'; ui.msg.textContent = 'Could not load Python: ' + (e.message || 'worker error'); py = null; syncButtons(); } };
    py.postMessage({ t: 'init', base: location.origin + '/py/', sizes: DATA.pySizes });
  }
  function killPython() { if (py) py.terminate(); py = null; pyState = 'idle'; }

  function run() {
    if (!finished || ui.run.disabled) return;
    clearTimeout(runTimer);
    if (runWorker && runWorker !== py) runWorker.terminate(); // a finished run may still hold timers
    clearOut(); finished = false;
    const src = ui.ta.value;
    if (lang === 'python') {
      runWorker = py;
      py.postMessage({ t: 'run', code: src });
    } else {
      runWorker = makeWorker(DATA.workers.js);
      runWorker.onmessage = (e) => {
        const m = e.data || {}; // the script can post anything
        if (m.t === 'done') { finished = true; syncButtons(); } // late timers may still print until the limit
        else put(m.t, m.s);
      };
      runWorker.postMessage(src);
    }
    syncButtons();
    runTimer = setTimeout(() => {
      if (lang === 'python') {
        if (finished) return;
        killPython();
        endRun('Stopped: the script ran for more than 5 seconds. Python is reloading, then you can run again.');
        startPython();
      } else {
        const wasDone = finished;
        runWorker.terminate(); runWorker = null; finished = true; syncButtons();
        if (!wasDone) put('note', 'Stopped: the script ran for more than 5 seconds.');
      }
    }, RUN_LIMIT_MS);
  }
  function stop() {
    if (finished) return;
    if (lang === 'python') { killPython(); endRun('Stopped. Python is reloading, then you can run again.'); startPython(); } else endRun('Stopped.');
  }

  ui.run.addEventListener('click', run);
  ui.stop.addEventListener('click', stop);
  ui.loadBtn.addEventListener('click', startPython);
  ui.cancel.addEventListener('click', () => { killPython(); ui.msg.textContent = ''; syncButtons(); });
  ui.ta.addEventListener('input', () => { files[lang][idx] = ui.ta.value; refreshGutter(); });
  ui.ta.addEventListener('scroll', () => { ui.gut.scrollTop = ui.ta.scrollTop; });
  ui.ta.addEventListener('keydown', (e) => { if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) { e.preventDefault(); run(); } });
  el.addEventListener('keydown', (e) => { if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) { e.preventDefault(); run(); } });
  ui.seg.forEach((b) => b.addEventListener('click', () => { if (finished) { lang = b.dataset.l; idx = 0; clearOut(); show(); } }));
  ui.list.addEventListener('click', (e) => { const b = e.target.closest('button'); if (b && finished) { idx = +b.dataset.i; clearOut(); show(); } });
  el.stop = () => { clearTimeout(runTimer); if (runWorker) runWorker.terminate(); killPython(); };
  show();
};
