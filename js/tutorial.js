// The practice field: nine short plays that teach the controls. Offered when a franchise starts, and always there in Settings.
// Nothing here counts: no stats, no injuries, no clock.
const Tut = {
  steps: [
    { n: 'Throw', x: 'Press anywhere, pull back and let go. Aim where the ring turns yellow.', k: 'Keys: space, arrows to aim, space.', ok: r => r.k === 'pass', no: 'Try to complete one.' },
    { n: 'Hand off', x: 'Tap the blue circle. The runner follows his line and keeps going by himself.', k: 'Key: H.', ok: r => r.k === 'run' || F.gave, no: 'Tap the runner in the blue circle.' },
    { n: 'Juke', x: 'Hand off again. When a defender gets close, swipe up or down.', k: 'Keys: up/down arrows.', run: 1, ok: (r, d) => d.j, no: 'Swipe up or down while he runs.' },
    { n: 'Hesi', x: 'Hand off, then swipe right. He stops short and goes again.', k: 'Key: right arrow.', run: 1, ok: (r, d) => d.h, no: 'Swipe right while he runs.' },
    { n: 'Dive', x: 'Hand off, then swipe left just before he is hit. He dives forward for the last yards.', k: 'Key: left arrow.', run: 1, ok: (r, d) => d.f, no: 'Swipe left while he runs.' },
    { n: 'Scramble', x: 'Snap the ball, pull to the left and let go. The quarterback runs with it.', k: 'Keys: space, then R.', ok: () => F.ran, no: 'Press, drag left and let go.' },
    { n: 'Audible', x: 'Tap a receiver to change his route, then run any play.', k: 'Click him with the mouse.', ok: () => F.changed, no: 'Tap a receiver before the play starts.' },
    { n: 'Field goal', x: 'Tap once the bar is past the red line, then tap when the arrow is between the posts. The green mark allows for the wind.', k: 'Key: space, twice.', kick: 1, ok: () => F.K.good, no: 'Not this time.' },
    { n: 'Punt', x: 'Tap in the green, then aim near a sideline. Too far and they get it at the 20.', k: 'Key: space, twice.', punt: 1, ok: () => F.K.pin, no: 'Try to leave them inside their 20.' },
  ],
  offer() { modal(`<h2>Want a quick tutorial?</h2><p>Nine practice plays, under two minutes. You can skip it at any time, and it stays in Settings.</p><div class="row end">${btn('close', 'Skip')}${btn('tutorial', 'Play the tutorial', 'go')}</div>`); },
  start() {
    UI.onClose = null; closeModal(); const a = L.teams.find(t => t.id !== me()).id, G = newGame(me(), a, { Q: 900, play: true }); G.tut = 1; this.i = 0; this.miss = 0; this.on = 1; Game.g = { h: me(), a }; Game.G = G; Game.mine = 0; Game.paused = false; clearTimeout(Game.tm);
    $('#game').hidden = false; $('#game').classList.add('tut'); document.body.style.overflow = 'hidden'; if (!Game.bound) { bindField($('#cv')); Game.bound = true; } F.ents = []; F.cam = 35; Game.panel(''); F.start(G, $('#cv'), Game); F.D = DIFF[0]; this.go();
  },
  go() { // set the ball up fresh for the step
    const G = Game.G, s = this.steps[this.i]; Object.assign(G, { poss: 0, phase: 'play', over: false, q: 1, t: 900, yl: s.kick ? 76 : s.punt ? 48 : 35, dn: 1, tg: 10, running: false, newQ: false, pend: 0, sc: [0, 0], drive: { n: 0, y: 35 } }); for (const t of G.tm) for (const k in t.tr) delete t.tr[k];
    this.did = {}; F.gave = 0; F.ran = 0; F.two = false; if (s.kick) { this.kicked = 1; F.kick('fg'); Game.hud(); } else if (s.punt) { F.punt(); Game.hud(); } else Game.line(); this.say();
  },
  say() { const s = this.steps[this.i], mouse = matchMedia('(hover: hover) and (pointer: fine)').matches; $('#tip').innerHTML = `${this.miss && s.no ? `<b>${s.no}</b> ` : ''}${s.x}${mouse ? ` <i>${s.k}</i>` : ''}`; },
  next() { // a play is over: move on when he has done it, or after three tries
    const s = this.steps[this.i], ok = s.ok(F.res || {}, this.did); if (ok || ++this.miss > 2) { this.miss = 0; if (++this.i >= this.steps.length) return this.end(1); toast(ok ? pick(['Nice.', 'Got it.', 'Well done.']) : 'You will get it. Next one.'); } this.go();
  },
  end(done) { this.on = 0; F.stop(); $('#game').hidden = true; $('#game').classList.remove('tut'); $('#tip').textContent = ''; document.body.style.overflow = ''; Game.G = null; L.seen = Math.max(L.seen || 0, 20); L.set.thrown = 1; save(); render(); if (done) modal(`<h2>You are ready</h2><p>Running is automatic. Swipe up or down to juke, and swipe again to change direction again. Use Slide while scrambling to protect your quarterback.</p><div class="row end">${btn('close', 'Done', 'go')}</div>`); },
};
Object.assign(ACT, { tutnext() { if (!Tut.on) return; F.stopReplay(); F.st = 'idle'; F.ir = 0; F.reset0(); Tut.miss = 0; if (++Tut.i >= Tut.steps.length) return Tut.end(1); Tut.go(); }, tutorial() { Tut.start(); }, tutskip() { Tut.end(); } });
