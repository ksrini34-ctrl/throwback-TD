// Words stay whole. A short label never wraps: it gets a little smaller until it fits on one line, together with its neighbours,
// so a row of buttons keeps one size. Hyphenated words are held together too.
const Fit = {
  SETS: '.pg>footer,.tiles,.xl,.v2foot,.v2row,.v2statgrid,.v2info,.cxsws,.cxpick,.v2rolegrid,.v2tiergrid,.v2teamgrid,.minis,.tabs',
  ONES: 'button:not(:has(b,small,span,img,em)),.tiles b,.xl b,h1,.v2match h2,.v2panel h2,.v2heroname h2,.v2role h2,.v2tier h2,.v2stat strong,.cxsw b,.cxpick b,.v2setting b,.v2teamgrid small,.v2offer b,.how b,.lead-title,.pc .nm',
  LOW: .62, MAX: 26,
  width(e) { const r = document.createRange(); r.selectNodeContents(e); return r.getBoundingClientRect().width; },
  room(e) { const s = getComputedStyle(e); return e.clientWidth - parseFloat(s.paddingLeft) - parseFloat(s.paddingRight); },
  labels(root) {
    const all = [...root.querySelectorAll(this.ONES)].filter(e => e.offsetParent && e.textContent.trim().length <= this.MAX && !e.closest('#game')); for (const e of all) { e.style.fontSize = ''; e.style.whiteSpace = 'nowrap'; }
    const m = all.map(e => { const s = getComputedStyle(e); return { e, z: parseFloat(s.fontSize), k: Math.min(1, (this.room(e) || 1e4) / Math.max(1, this.width(e))), g: e.closest(this.SETS), t: e.tagName + e.className.replace(/\b(on|selected)\b/g, '').trim() }; }), low = new Map();
    for (const x of m) { if (x.k < this.LOW) { x.e.style.whiteSpace = ''; x.k = 1; } if (x.g) { const key = x.g; let o = low.get(key); if (!o) low.set(key, o = {}); o[x.t] = Math.min(o[x.t] ?? 1, x.k); } }
    for (const x of m) { const k = x.g ? low.get(x.g)[x.t] : x.k; if (k < .995) x.e.style.fontSize = Math.floor(x.z * k * 98) / 100 + 'px'; }
  },
  words(root) { const w = document.createTreeWalker(root, 4), re = /([A-Za-z0-9])-(?=[A-Za-z0-9])/g; let n; while (n = w.nextNode()) if (n.data.includes('-') && re.test(n.data) && !/SCRIPT|STYLE|TEXTAREA|OPTION/.test(n.parentElement?.tagName)) { re.lastIndex = 0; n.data = n.data.replace(re, '$1-\u2060'); } },
  run() { for (const s of ['#app', '#sheet']) { const e = document.querySelector(s); if (e) { Fit.words(e); Fit.labels(e); } } },
};
if (typeof MutationObserver === 'function') {
  let due = 0; const go = () => { due = 0; Fit.run(); }, soon = () => { if (!due) due = 1, queueMicrotask(go); }, mo = new MutationObserver(soon); for (const s of ['#app', '#sheet']) { const e = document.querySelector(s); if (e) mo.observe(e, { childList: true, subtree: true }); }
  addEventListener('resize', soon); document.fonts?.ready.then(soon); soon();
}
