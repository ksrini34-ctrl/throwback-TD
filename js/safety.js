// Keeps you playing when something goes wrong. Three jobs: put you back where you were after the page reloads by itself (a new
// version of the page does that to everyone who has it open), restart the play after an error instead of freezing, and note errors down.
const Safe = {
  HERE: 'rb2-here', BACK: 'rb2-back', LEFT: 'rb2-left', ERR: 'rb2-err', times: [], quiet: 0,
  // Where you are: which franchise and which screen. The first copy lasts as long as this window. The second is for when the app closes the page and
  // opens it again: half a day, or a week in the middle of a game. Only leaving the franchise yourself clears it.
  mark(gone) {
    try {
      if (!L || (typeof Web !== 'undefined' && Web.off)) return; const s = JSON.stringify({ k: slot, v: UI.view, g: !$('#game').hidden, at: Date.now() });
      sessionStorage.setItem(this.HERE, s); if (gone) localStorage.setItem(this.BACK, s);
    } catch (e) { }
  },
  left() { try { sessionStorage.removeItem(this.HERE); localStorage.removeItem(this.BACK); localStorage.setItem(this.LEFT, Date.now()); } catch (e) { } },
  // Where to go when the page opens. With no note at all, a game that was going on in the last week and was not left on purpose still counts.
  find() {
    const read = (s, k) => { try { return JSON.parse(s.getItem(k)); } catch (e) { return null; } }; let h = null, b = null, left = 0; try { h = read(sessionStorage, this.HERE); } catch (e) { } try { b = read(localStorage, this.BACK); left = +localStorage.getItem(this.LEFT) || 0; } catch (e) { }
    const age = x => Date.now() - x.at, ok = x => x && SLOTS.includes(x.k) && x.at > left; if (ok(h)) return h; if (ok(b) && age(b) < (b.g ? 6048e5 : 432e5)) return b; const s = saves().find(x => x.gm && x.at > left && age(x) < 6048e5); return s && { k: s.k, v: 'home', g: true };
  },
  back() {
    if (L) return; const m = this.find(); if (!m) return; slot = m.k;
    try { if (!localStorage.getItem(slot)) return; loadSave(); } catch (e) { this.note(e); L = null; return render(); }
    UI.view = VIEWS.some(v => v[0] === m.v) ? m.v : 'home'; UI.sub = {}; UI.pg = {}; try { render(); } catch (e) { this.note(e); UI.view = 'home'; try { render(); } catch (z) { L = null; return render(); } }
    if (L.live && m.g) try { Game.resume('back'); } catch (e) { this.note(e); F.stop(); $('#game').hidden = true; document.body.style.overflow = ''; UI.onClose = null; closeModal(); } this.mark(1);
  },
  note(e) {
    const at = String(e?.stack || '').match(/([\w-]+\.js):(\d+)/), t = `${e?.message || e}${at ? ` (${at[1]} ${at[2]})` : ''}`.slice(0, 200);
    try { const a = JSON.parse(localStorage.getItem(this.ERR)) || []; a.push({ at: new Date().toISOString(), t, st: F.st, v: UI.view, wk: L?.week, stack: String(e?.stack || '').slice(0, 600) }); localStorage.setItem(this.ERR, JSON.stringify(a.slice(-5))); } catch (z) { } return t;
  },
  // During a game: read the last save, which is from just before this play, and start the play again. In the menus: draw the screen again.
  fail(e) {
    const t = this.note(e), now = Date.now(); console.warn('Recovered from', e); this.times = this.times.filter(x => now - x < 20000); this.times.push(now); const stuck = this.times.length > 3;
    if ($('#game').hidden) { if (stuck) return; if ($('#modal').hidden) try { render(); } catch (z) { UI.view = 'home'; UI.sub = {}; render(); } return toast('Something went wrong there. Your save is fine.'); }
    clearTimeout(Game.tm); UI.onClose = null; closeModal(); if (Tut.on) return ACT.tutskip ? ACT.tutskip() : Game.act.tutskip?.();
    F.st = 'idle'; F.rp = null; F.ret = 0; F.ents = []; F.carrier = F.ball = F.aim = F.msg = null;
    try { if ($('#warn').hidden) loadSave(); if (stuck || !L.live) throw 0; Game.resume(t); } // with storage full the saved copy is older, so what is in memory is kept
    catch (z) { F.stop(); $('#game').hidden = true; document.body.style.overflow = ''; UI.view = 'home'; render(); modal(`<h2>This game hit a problem</h2><p>Your franchise is safe. You can pick the game up again, or sim the rest of it.</p><p><small>What broke: ${esc(t)}</small></p><div class="row end">${btn('close', 'OK', 'go')}</div>`); }
  },
  repaint() { clearTimeout(Game.tm); UI.onClose = null; closeModal(); F.st = 'idle'; F.rp = null; F.ret = 0; if ($('#warn').hidden) loadSave(); if (L.live) Game.resume('back'); },
  // Nothing on the field, nothing to choose and nothing coming: the game has stalled.
  watch() {
    const idle = !document.hidden && !$('#game').hidden && $('#modal').hidden && F.on && !Tut.on && F.st === 'idle' && !F.rp && Game.G.poss === Game.mine && !Game.paused && !$('#panel .call'); this.quiet = idle ? this.quiet + 1 : 0; if (this.quiet > 5) { this.quiet = 0; this.fail(new Error('The game stalled')); }
  },
};
// The game loop. An error used to end it for good, which left a frozen field.
F.loop = ts => {
  if (!F.on) { F.raf = 0; return; }
  try { const dt = Math.min(.05, (ts - (F.last || ts)) / 1000); F.last = ts; if (F.always || $('#modal').hidden && !PH.up) F.update(dt); F.draw(); } catch (e) { F.raf = 0; Safe.fail(e); if (F.on && !F.raf) F.raf = requestAnimationFrame(F.loop); return; }
  F.raf = requestAnimationFrame(F.loop);
};
addEventListener('error', e => { if (e.error) Safe.fail(e.error); });
addEventListener('unhandledrejection', e => Safe.note(e.reason));
addEventListener('pagehide', () => Safe.mark(1));
document.addEventListener('click', () => setTimeout(() => Safe.mark(), 0));
// The graphics driver can drop the picture (sleep, a driver restart). Paint everything again from the start of the play.
$('#cv').addEventListener('contextrestored', () => { if (F.on && L.live && !Tut.on) Safe.repaint(); });
setInterval(() => Safe.watch(), 1000); setInterval(() => { if (L && !document.hidden) Safe.mark(1); }, 5000); // the page can be closed without warning, so the note is kept fresh
{ const go = ACT.newgame; ACT.newgame = () => { go(); Safe.left(); }; }
// Version 2 starts at mode selection. Explicit Continue restores any saved live game.
