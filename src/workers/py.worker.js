// Runs visitor Python with Pyodide, served from /py/. Created from a Blob by src/editor.js.
'use strict';
const post = self.postMessage.bind(self);
const realFetch = self.fetch.bind(self);
let sizes = {}, total = 1, got = 0, py;
// The page shows 400 lines: sending more, or very long ones, only freezes or crashes the tab.
let sent = 0;
const send = (t, s) => { if (sent++ < 400) post({ t, s: s.slice(0, 4000) }); };
// Wrap fetch so the big files report progress while Pyodide loads them.
self.fetch = async (u, o) => {
  const r = await realFetch(u, o);
  const name = String(u).split('?')[0].split('/').pop();
  if (!r.body || !(name in sizes)) return r;
  const reader = r.body.getReader();
  const body = new ReadableStream({
    async pull(c) {
      const x = await reader.read();
      if (x.done) return c.close();
      got += x.value.length;
      post({ t: 'prog', got, total });
      c.enqueue(x.value);
    },
  });
  return new Response(body, { status: r.status, headers: r.headers });
};
const SETUP = [
  'import builtins',
  'def _input(prompt=""):',
  '    raise RuntimeError("input() is not supported here: put your values in the script instead.")',
  'builtins.input = _input',
].join('\n');
const tidy = (m) => {
  const lines = String(m).split('\n'), i = lines.findIndex((l) => l.includes('File "<exec>"'));
  return i > 0 ? 'Traceback (most recent call last):\n' + lines.slice(i).join('\n') : String(m);
};
self.onmessage = async (e) => {
  const m = e.data;
  if (m.t === 'init') {
    try {
      sizes = m.sizes;
      total = Object.values(sizes).reduce((a, b) => a + b, 0);
      importScripts(m.base + 'pyodide.js');
      py = await loadPyodide({ indexURL: m.base });
      py.setStdout({ batched: (s) => send('out', s) });
      py.setStderr({ batched: (s) => send('err', s) });
      py.runPython(SETUP);
      ['fetch', 'XMLHttpRequest', 'WebSocket', 'importScripts'].forEach((n) => {
        try { self[n] = () => { throw new Error(n + ' is blocked in this sandbox'); }; } catch (err) { /* read-only */ }
      });
      post({ t: 'ready' });
    } catch (err) {
      post({ t: 'fail', s: String(err && err.message ? err.message : err) });
    }
  } else if (m.t === 'run') {
    sent = 0;
    try {
      py.runPython(m.code, { globals: py.toPy({ __name__: '__main__' }) });
    } catch (err) {
      send('err', tidy(err.message));
    }
    post({ t: 'done' });
  }
};
