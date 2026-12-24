// Runs visitor JavaScript. Created from a Blob by src/editor.js; has no DOM.
'use strict';
const post = self.postMessage.bind(self);
const load = self.importScripts;
const toUrl = URL.createObjectURL.bind(URL);
const Bl = Blob;
const show = (x) => {
  if (typeof x === 'string') return x;
  try { return String(typeof x === 'object' && x !== null ? JSON.stringify(x) : x); } catch (e) { return Object.prototype.toString.call(x); }
};
// The page shows 400 lines: sending more, or very long ones, only freezes or crashes the tab.
let sent = 0;
const send = (t, s) => { if (sent++ < 400) post({ t, s: s.slice(0, 4000) }); };
const say = (t) => (...a) => { if (sent < 400) send(t, a.slice(0, 100).map((x) => show(x).slice(0, 4000)).join(' ')); };
self.console = { log: say('out'), info: say('out'), debug: say('out'), warn: say('err'), error: say('err') };
const blocked = (n) => () => { throw new Error(n + ' is blocked in this sandbox'); };
['fetch', 'XMLHttpRequest', 'WebSocket', 'EventSource', 'importScripts', 'Worker', 'SharedWorker'].forEach((n) => {
  try { self[n] = blocked(n); } catch (e) { /* read-only in this browser */ }
});
self.onerror = (m) => { send('err', String(m)); return true; };
self.onunhandledrejection = (e) => send('err', 'Unhandled rejection: ' + show(e.reason && e.reason.message || e.reason));
// importScripts of a blob: URL runs the code without eval, so it works under a strict CSP.
self.onmessage = (e) => {
  self.onmessage = null;
  try { load(toUrl(new Bl([e.data], { type: 'text/javascript' }))); } catch (err) {
    send('err', (err && err.name ? err.name + ': ' : '') + (err && err.message ? err.message : err));
  }
  post({ t: 'done' });
};
