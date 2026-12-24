// The small hand-written demos opened by try-out and the GUI "Try it" sheet.
// Each takes a container element and fills it. Templates come from <template id="t-NAME">.
const DEMOS = {};

DEMOS.umeme = (el) => {
  el.append(tmpl('umeme'));
  const range = $('input', el), out2 = $('output', el), btns = $$('.tog button', el), mk = $('.mk', el), dec = $('.dec', el);
  let charging = false;
  const update = () => {
    const v = +range.value;
    out2.textContent = v + '%';
    mk.style.left = v + '%';
    let word, cls, why;
    if (charging) [word, cls, why] = ['No action', 'ok', 'charging, nothing to guard'];
    else if (v > 20) [word, cls, why] = ['No action', 'ok', 'plenty left'];
    else if (v > 10) [word, cls, why] = ['Warn: notification', 'wip', 'getting low'];
    else if (v > 5) [word, cls, why] = ['Save: snapshot of git repositories', 'wip', 'low, protect the work'];
    else [word, cls, why] = ['Suspend', 'co', 'almost empty'];
    dec.innerHTML = `<b class="${cls}">&#9679; ${word}</b><br><span class="mut sm">${v}% ${charging ? 'and charging' : 'on battery'}: ${why}</span>`;
  };
  range.addEventListener('input', update);
  btns.forEach((b, i) => b.addEventListener('click', () => {
    charging = !!i;
    btns.forEach((x, j) => x.setAttribute('aria-pressed', j === i));
    update();
  }));
  $$('.qk button', el).forEach((b) => b.addEventListener('click', () => { range.value = b.dataset.v; update(); }));
  update();
};

DEMOS.univenv = (el) => {
  el.append(tmpl('univenv'));
  const [projects, libs] = $$('input[type=number]', el), share = $('input[type=range]', el);
  const gb = (n) => (n < 10 ? n.toFixed(1) : n.toFixed(0)) + ' GB';
  const update = () => {
    const total = clamp(+projects.value || 1, 1, 999) * clamp(+libs.value || 1, 1, 999) * 14.7 / 1000;
    const pct = +share.value, shared = total * (1 - pct / 100);
    $('output', el).textContent = pct + '%';
    $('.a1', el).textContent = gb(total);
    $('.a2', el).textContent = gb(shared);
    $('.bw', el).style.width = (shared / total) * 100 + '%';
    $('.dec', el).innerHTML = `<b class="ok">Saves ${gb(total - shared)}</b> <span class="mut sm">(${pct}% of the space)</span>`;
  };
  [projects, libs, share].forEach((x) => x.addEventListener('input', update));
  update();
};

// Made-up library, ranked with a tiny BM25 (term frequency x inverse document frequency).
const PAGES = [
  ['Operating Systems Notes', 84, 'A scheduler decides which process runs next. Round robin gives each process a fixed time slice and preempts it when the slice ends.'],
  ['Operating Systems Notes', 131, 'Virtual memory maps pages to frames. A page fault happens when the page is not in memory and the kernel must load it from disk.'],
  ['Linear Algebra Workbook', 47, 'An eigenvector keeps its direction when a matrix is applied to it; the eigenvalue says how much it is stretched.'],
  ['Machine Learning Slides', 23, 'Gradient descent updates the weights by stepping against the gradient of the loss. A small learning rate is slow, a large one can diverge.'],
  ['Machine Learning Slides', 58, 'Overfitting means the model memorises the training data. Regularisation and more data reduce the gap between training and test loss.'],
  ['Databases Course', 19, 'An index is a sorted structure, usually a B-tree, that lets the database find rows without scanning the whole table.'],
  ['Databases Course', 66, 'A transaction groups several writes so they either all happen or none do. Isolation levels decide what concurrent readers can see.'],
  ['Networks Handbook', 102, 'TCP numbers its bytes and retransmits what is lost, so the application sees a reliable stream. UDP just sends and leaves loss to the application.'],
  ['Rust Notes', 12, 'Ownership means every value has one owner. When the owner goes out of scope the value is dropped, so there is no garbage collector.'],
  ['Rust Notes', 37, 'A borrow lends a reference without moving ownership. The borrow checker allows many readers or one writer at a time.'],
  ['Robotics Handbook', 201, 'A Kalman filter fuses noisy sensor readings with a motion model to estimate the true position of the robot.'],
  ['Computer Vision Notes', 77, 'A convolution slides a small filter over the image. Early layers learn edges; stacking layers learns bigger shapes such as faces.'],
];
const stem = (w) => (w.length > 4 ? w.replace(/(ing|ed|es|s)$/, '') : w);
const words = (s) => (s.toLowerCase().match(/[a-z0-9]+/g) || []).map(stem);
let index;
function search(q) {
  if (!index) {
    const df = Object.create(null);
    const docs = PAGES.map((d) => {
      const ws = words(d[0] + ' ' + d[2]), tf = Object.create(null);
      ws.forEach((w) => { tf[w] = (tf[w] || 0) + 1; });
      Object.keys(tf).forEach((w) => { df[w] = (df[w] || 0) + 1; });
      return { d, tf, n: ws.length };
    });
    index = { docs, df, avg: docs.reduce((a, x) => a + x.n, 0) / docs.length };
  }
  const terms = [...new Set(words(q))], N = index.docs.length;
  return index.docs.map((x) => ({
    d: x.d, terms,
    s: terms.reduce((sum, t) => {
      const f = x.tf[t] || 0, n = index.df[t] || 0;
      return sum + (f ? Math.log(1 + (N - n + 0.5) / (n + 0.5)) * f * 2.5 / (f + 1.5 * (0.25 + 0.75 * x.n / index.avg)) : 0);
    }, 0),
  })).filter((x) => x.s > 0).sort((a, b) => b.s - a.s).slice(0, 5);
}
DEMOS.maktaba = (el) => {
  el.append(tmpl('maktaba'));
  const box = $('input', el), res = $('.res', el);
  const update = () => {
    const q = box.value.trim();
    if (!q) { res.innerHTML = '<li class="mut">Type a word to search 12 sample pages.</li>'; return; }
    const hits = search(q);
    res.innerHTML = hits.length ? hits.map((h, i) => `<li><b>${i + 1}. ${esc(h.d[0])}</b> <small>page ${h.d[1]} &middot; score ${h.s.toFixed(2)}</small><br>${esc(h.d[2]).replace(/[A-Za-z0-9]+/g, (w) => (h.terms.includes(stem(w.toLowerCase())) ? `<mark>${w}</mark>` : w))}</li>`).join('') : '<li class="mut">No page matches.</li>';
  };
  box.addEventListener('input', update);
  $$('.qk button', el).forEach((b) => b.addEventListener('click', () => { box.value = b.textContent; update(); }));
  update();
};
