// Runs visitor JavaScript. Created from a Blob by src/editor.js; has no DOM.
'use strict';
const post = self.postMessage.bind(self);
const load = self.importScripts;
const toUrl = URL.createObjectURL.bind(URL);
const Bl = Blob;
const show = (x) => {
  if (typeof x === 'string') return x;
  try { return typeof x === 'object' && x !== null ? JSON.stringify(x) : String(x); } catch (e) { return String(x); }
};
const say = (t) => (...a) => post({ t, s: a.map(show).join(' ') });
self.console = { log: say('out'), info: say('out'), debug: say('out'), warn: say('err'), error: say('err') };
const blocked = (n) => () => { throw new Error(n + ' is blocked in this sandbox'); };
['fetch', 'XMLHttpRequest', 'WebSocket', 'EventSource', 'importScripts', 'Worker', 'SharedWorker'].forEach((n) => {
  try { self[n] = blocked(n); } catch (e) { /* read-only in this browser */ }
});
self.onerror = (m) => { post({ t: 'err', s: String(m) }); return true; };
self.onunhandledrejection = (e) => post({ t: 'err', s: 'Unhandled rejection: ' + show(e.reason && e.reason.message || e.reason) });
// importScripts of a blob: URL runs the code without eval, so it works under a strict CSP.
self.onmessage = (e) => {
  self.onmessage = null;
  try { load(toUrl(new Bl([e.data], { type: 'text/javascript' }))); } catch (err) {
    post({ t: 'err', s: (err && err.name ? err.name + ': ' : '') + (err && err.message ? err.message : err) });
  }
  post({ t: 'done' });
};
