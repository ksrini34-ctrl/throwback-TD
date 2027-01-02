// ---- keeping the field smooth, on phones above all ----
// Loads last. Nothing here changes how a play turns out.

// Saving between plays. Packing a career takes a phone long enough to see, so during a game a helper thread does it while you play on.
// Every other save is still written on the spot. So is this one when the page is hidden or closed, or when anything reads the save first.
var Soon = { // var: js/ui.js asks whether it is there yet
  job: null, n: 0, w: undefined,
  worker() {
    if (this.w !== undefined) return this.w; this.w = null;
    try { const u = URL.createObjectURL(new Blob([`${ttSaveEncode};onmessage=e=>{let p='';try{p=ttSaveEncode(e.data[1])}catch(x){}postMessage([e.data[0],p])}`], { type: 'text/javascript' })), w = new Worker(u); w.onmessage = e => { const j = Soon.job; if (!j || j.n !== e.data[0]) return; if (!e.data[1]) return Soon.flush(); Soon.job = null; Soon.write(j, e.data[1]); }; w.onerror = () => { Soon.w = null; Soon.flush(); }; this.w = w; } catch (e) { }
    return this.w;
  },
  save() {
    if (!PH.on || R23.ex || !L || L.online || Web.off || !Soon.worker()) return save(); if (Soon.job && Soon.job.k !== slot) Soon.flush();
    try { const j = { n: ++Soon.n, k: slot, raw: saveText(), info: describe({ L }), had: !!localStorage.getItem(slot) }; Soon.job = j; Soon.w.postMessage([j.n, j.raw]); return true; } catch (e) { Soon.job = null; return save(); }
  },
  write(j, packed) {
    if (Web.off || j.had && !localStorage.getItem(j.k)) return; // another tab has the career now, or it was deleted
    try { const old = ttSavePrior(j.k); ttStore(j.k, packed); ttSaveCache ||= new Map(); ttSaveCache.set(j.k, { packed, raw: j.raw }); if (L && slot === j.k) r23AfterSave(j.k, old); setInfo(j.k, j.info); warn(0); } catch (e) { r23Checkpoint(j.k, packed); warn(1); }
  },
  flush() { const j = this.job; if (!j) return; this.job = null; this.write(j, ttSaveEncode(j.raw)); },
  drop(k) { if (!this.job) return; if (this.job.k === k) this.job = null; else this.flush(); }, // a newer save of the same career takes its place
};
addEventListener('pagehide', () => Soon.flush()); document.addEventListener('visibilitychange', () => { if (document.hidden) Soon.flush(); });

// The men are painted when they are first drawn. Before the snap nothing moves fast, so the running steps are painted then, a few at a time.
F.warm = function () {
  if (this.st !== 'pre' && this.st !== 'idle' || !this.ents.length || this.warmed === this.ents) return; const end = performance.now() + 3;
  for (const e of this.ents) { const S = e.face > 0 ? e.spr?.l : e.spr?.r; if (!S) continue; for (const n of ['run', e.r === 'OL' || e.r === 'DL' ? 'block' : e.sd ? '' : 'ball']) if (n) for (let i = 0; i < S[n].length; i++) { S[n][i]; if (performance.now() > end) return; } }
  this.warmed = this.ents;
};
// A phone that cannot keep up gets the field in one size less, from the next play on. A steady 30 pictures a second is a phone saving its battery, not a slow one.
F.pace = { a: [], at: 0 };
F.paced = function (ts) {
  const P = this.pace, d = ts - P.at; P.at = ts; if (!PH.on || this.lite || this.z < 3 || this.st !== 'live' && this.st !== 'air' || d > 250 || d <= 0) return; P.a.push(d); if (P.a.length < 120) return;
  const a = P.a.sort((x, y) => x - y), mid = a[60], late = a[108]; P.a = []; if (mid > 22 && !(mid > 32 && mid < 35 && late < 37)) P.slow = 1;
};
{ const old = F.loop; F.loop = function (ts) { old(ts); if (F.on) { F.paced(ts); F.warm(); } }; }
{ const old = F.setup; F.setup = function (...a) { if (this.pace.slow && !this.lite) { this.lite = 1; this.size(); } return old.apply(this, a); }; }
