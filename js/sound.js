// ---- sound: every effect is made here in code, so there are no audio files and nothing to license ----
// A sound may never stop the game: everything is wrapped, the number of voices is capped, and one sound can't stack on itself.
const SND = {
  ctx: null, out: null, hiss: null, live: 0, n: 0, last: {}, MAX: 36,
  on() { return L && L.set.sound; },
  init() {
    try {
      if (!this.ctx) {
        const c = this.ctx = new (window.AudioContext || window.webkitAudioContext)(), lim = c.createDynamicsCompressor(); this.out = c.createGain(); this.out.gain.value = .9; this.out.connect(lim).connect(c.destination);
        this.hiss = c.createBuffer(1, c.sampleRate * 2, c.sampleRate); const a = this.hiss.getChannelData(0); for (let i = 0; i < a.length; i++) a[i] = Math.random() * 2 - 1; // one noise buffer, shared by all
      }
      if (this.ctx.state !== 'running') this.ctx.resume()?.catch?.(() => { });
    } catch (e) { }
  },
  // While the browser holds sound back its clock stands still, and sounds made then would all go off at once later. Skip them.
  ready() { return this.ctx && this.ctx.state === 'running' && !document.hidden && this.on(); },
  // src into an envelope: up in `up` seconds, down by the end
  voice(src, d, v, at, up, mid) {
    const c = this.ctx, t = c.currentTime + at, g = c.createGain(), all = [src, mid, g].filter(Boolean); g.gain.setValueAtTime(.0005, t); g.gain.linearRampToValueAtTime(v, t + Math.min(up, d * .6)); g.gain.exponentialRampToValueAtTime(.0005, t + d);
    if (mid) src.connect(mid).connect(g); else src.connect(g); g.connect(this.out); this.live++; src.onended = () => { this.live--; for (const x of all) x.disconnect(); }; return t;
  },
  tone(f, d, type = 'square', v = .05, to, at = 0, up = .004) {
    if (!this.ready() || this.live >= this.MAX) return; const o = this.ctx.createOscillator(); o.type = type; const t = this.voice(o, d, v, at, up); o.frequency.setValueAtTime(f, t); if (to) o.frequency.exponentialRampToValueAtTime(to, t + d); o.start(t); o.stop(t + d);
  },
  // kind: bandpass, lowpass or highpass. `to` slides the filter.
  noise(d, v = .08, f = 900, at = 0, up = .004, to, kind = 'bandpass', q = 1) {
    if (!this.ready() || this.live >= this.MAX) return; const s = this.ctx.createBufferSource(), m = this.ctx.createBiquadFilter(); s.buffer = this.hiss; s.loop = true; m.type = kind; m.Q.value = q; const t = this.voice(s, d, v, at, up, m); m.frequency.setValueAtTime(f, t); if (to) m.frequency.exponentialRampToValueAtTime(to, t + d); s.start(t, Math.random() * 1.5); s.stop(t + d);
  },
  // The stadium under everything: two layers of the same noise that swell with the crowd, and rain on top when it rains.
  // Every call also books its own fade-out, so if the game stops for any reason the stands go quiet by themselves.
  bed(level, wx) {
    try {
      if (!this.ready() || L.set.crowd === 0) return; const c = this.ctx, t = c.currentTime; if (t - (this.bedAt ?? -9) < .2) return; this.bedAt = t;
      if (!this.beds || this.beds.ctx !== c) { const mk = (rate, kind, f, q) => { const s = c.createBufferSource(), m = c.createBiquadFilter(), g = c.createGain(); s.buffer = this.hiss; s.loop = true; s.playbackRate.value = rate; m.type = kind; m.frequency.value = f; m.Q.value = q; g.gain.value = 0; s.connect(m).connect(g).connect(this.out); s.start(); return g.gain; }; this.beds = { ctx: c, low: mk(.61, 'bandpass', 430, .9), high: mk(.83, 'bandpass', 1050, 1.1), rain: mk(1, 'highpass', 3800, .5) }; }
      const to = (p, v) => { p.cancelScheduledValues(t); p.setTargetAtTime(v, t, .3); p.setTargetAtTime(0, t + .9, .35); }, B = this.beds; to(B.low, .012 + level * .05); to(B.high, level * level * .055); to(B.rain, wx === 'rain' ? .012 : 0);
    } catch (e) { }
  },
  notes(a, step, d, type, v, at = 0) { a.forEach((f, i) => f && this.tone(f, d, type, v, null, at + i * step)); },
  crowd(d, v, at = 0) { this.noise(d, v * 1.5, 620, at, d * .25, 950, 'bandpass', 1.4); this.noise(d * .8, v * .7, 1300, at + .05, d * .3, 1000, 'bandpass', 1.6); },
  groan(d, v, at = 0) { this.noise(d, v, 620, at, d * .2, 260, 'bandpass', 1.6); this.tone(190, d * .8, 'triangle', v * .35, 120, at, d * .2); },
  play(k, x) {
    try { this.n++; if (!this.ready() || !SFX[k]) return; const t = this.ctx.currentTime; if (t - (this.last[k] ?? -9) < .05) return; this.last[k] = t; SFX[k](this, x, 1 + (Math.random() - .5) * .12); } catch (e) { }
  },
  // Buttons: run what the button does, and click only if that made no sound of its own.
  press(a, f) { const n = this.n; f(); if (this.n === n) this.play(UISND[a] || 'tap'); },
  // One line of their drive
  drive(l, mine) { const sk = /\bsack(s|ed)\b/.test(l.x); if (!l.big && !sk) return; if (sk) { this.play('hit', 1); this.play('cheer'); } else if (/picked|fumbles|strips/.test(l.x)) { this.play('steal'); this.play('cheer'); } else if (l.s === mine) this.play('cheer'); else this.play(/touchdown/i.test(l.x) ? 'theirtd' : 'boo'); },
};
// s is SND, x an amount, r a small random pitch change so repeats don't sound the same
const SFX = {
  // the play
  snap(s, x, r) { s.tone(205 * r, .1, 'sawtooth', .07, 130); s.noise(.09, .12, 750, 0, .01, 500, 'bandpass', 3); s.noise(.12, .14, 420, .09, .004, 200, 'lowpass'); },
  handoff(s, x, r) { s.noise(.07, .2, 500, 0, .004, 250, 'lowpass'); s.tone(150 * r, .08, 'triangle', .1, 95, .02); },
  throw(s, x, r) { s.noise(.28, .13, 700 * r, 0, .07, 2300, 'bandpass', 1.5); },
  bullet(s, x, r) { s.noise(.15, .2, 3400 * r, 0, .01, 1100, 'bandpass', 2); s.tone(900 * r, .1, 'triangle', .04, 300); },
  catch(s, x, r) { s.noise(.05, .3, 1500 * r, 0, .002, 600, 'lowpass'); s.tone(540 * r, .06, 'square', .035, null, .02); s.tone(810 * r, .1, 'square', .035, null, .07); if (x > 18) s.crowd(.9, .09, .05); },
  juke(s, x, r) { s.noise(.1, .12, 2600 * r, 0, .01, 1200); s.tone(320 * r, .09, 'triangle', .08, 680); },
  dive(s, x, r) { s.noise(.3, .16, 1100 * r, 0, .06, 420, 'bandpass', 1.3); s.tone(430 * r, .24, 'triangle', .07, 170); },
  land(s, x, r) { s.noise(.13, .34, 360 * r, 0, .003, 120, 'lowpass'); s.tone(92 * r, .14, 'sine', .2, 45); s.noise(.12, .07, 1900 * r, .03, .02, 900); },
  // going up for it between defenders
  leap(s, x, r) { s.noise(.05, .32, 1700 * r, 0, .002, 600, 'lowpass'); s.notes([540 * r, 720 * r, 1080 * r], .055, .11, 'square', .035, .02); s.crowd(1, .11, .06); },
  // he shakes off a tackler
  shed(s, x, r) { s.noise(.08, .3, 650 * r, 0, .002, 260, 'lowpass'); s.tone(170 * r, .13, 'sawtooth', .05, 330, .03); },
  // x: 0 grass, 1 wet, 2 snow
  step(s, x, r) { if (x === 2) s.noise(.07, .06, 2400 * r, 0, .012, 1500, 'bandpass', 2); else { s.noise(.06, .3, 380 * r, 0, .004, 160, 'lowpass'); s.tone(95 * r, .06, 'sine', .05, 55); if (x) s.noise(.07, .035, 3000 * r, .01, .01, 1600); } },
  pads(s, x, r) { s.noise(.05, .2, 900 * r, 0, .002, 350, 'lowpass'); s.tone(190 * r, .05, 'triangle', .07, 110); s.noise(.03, .05, 3000 * r, .015, .002); },
  stomp(s) { for (const b of [0, .8]) { for (const t of [0, .2]) { s.tone(82, .16, 'sine', .16, 46, b + t); s.noise(.09, .1, 180, b + t, .004, 90, 'lowpass'); } s.noise(.07, .12, 1700, b + .4, .002, 1100, 'bandpass', 1.2); } },
  hesi(s, x, r) { s.noise(.08, .12, 1500 * r); s.tone(520 * r, .09, 'triangle', .08, 260); s.tone(300 * r, .1, 'triangle', .08, 700, .13); },
  // x: 0 a tackle, 1 a big hit
  hit(s, x, r) { s.noise(x ? .2 : .11, x ? .45 : .28, 420 * r, 0, .003, 130, 'lowpass'); s.tone((x ? 105 : 140) * r, x ? .22 : .12, 'sine', x ? .3 : .16, 42); s.noise(.04, x ? .16 : .08, 2700 * r, 0, .002); if (x) s.noise(.09, .12, 1500 * r, .06, .003, 700); },
  bounce(s, x, r) { [0, .16, .27, .34].forEach((t, i) => s.tone((210 + i * 18) * r, .07, 'triangle', .13 - i * .03, 120, t)); },
  bat(s, x, r) { s.noise(.04, .3, 2300 * r, 0, .002, 900); s.tone(260 * r, .07, 'triangle', .1, 130, .02); },
  drop(s, x, r) { s.noise(.04, .16, 1100 * r, 0, .002); s.groan(.6, .1, .08); },
  // the officials
  whistle(s) { for (const f of [2300, 2380]) s.tone(f, .22, 'triangle', .035, null, .1); s.noise(.2, .02, 2400, .1, .01, null, 'bandpass', 6); },
  timeout(s) { for (const t of [0, .24]) for (const f of [2300, 2380]) s.tone(f, .16, 'triangle', .035, null, t); },
  quarter(s) { for (const f of [233, 294, 349]) s.tone(f, .75, 'sawtooth', .035, null, 0, .02); },
  // how it went
  first(s) { s.notes([523, 784], .08, .12, 'square', .04); s.crowd(.9, .11); },
  cheer(s) { s.crowd(1.6, .15); },
  boo(s) { s.groan(1.2, .13); },
  td(s) { s.notes([392, 523, 659, 784, 0, 659, 784, 1046], .1, .17, 'square', .05); s.notes([196, 262, 330, 392, 0, 330, 392, 523], .1, .17, 'triangle', .06); s.crowd(2.6, .2); },
  two(s) { s.notes([659, 784, 1046], .09, .15, 'square', .05); s.crowd(1.4, .15); },
  theirtd(s) { s.notes([330, 294, 247], .15, .2, 'triangle', .08); s.groan(1.5, .14); },
  sack(s) { s.tone(196, .3, 'sawtooth', .035, 98, .12); s.groan(.9, .1, .1); },
  int(s) { s.tone(622, .12, 'square', .05); s.tone(440, .12, 'square', .05, null, .12); s.tone(311, .4, 'square', .05, 155, .24); s.groan(1.2, .13, .1); },
  fumble(s) { SFX.bounce(s, 0, 1); s.tone(330, .35, 'sawtooth', .035, 110, .2); s.groan(1.1, .12, .2); },
  recover(s) { SFX.bounce(s, 0, 1); s.notes([392, 523], .08, .12, 'square', .04, .42); s.crowd(.8, .09, .4); },
  safety(s) { s.notes([220, 208, 196], .16, .2, 'sawtooth', .04); s.groan(1.2, .12, .2); },
  steal(s) { s.notes([440, 554, 659, 880], .06, .1, 'square', .04); },
  // kicking
  power(s) { s.tone(330, .06, 'square', .04); s.tone(495, .06, 'square', .04, null, .05); },
  kick(s, x, r) { s.noise(.06, .4, 700 * r, 0, .002, 200, 'lowpass'); s.tone(170 * r, .16, 'sine', .28, 55); },
  good(s) { s.notes([784, 988, 1175], .09, .16, 'triangle', .1); s.crowd(1.4, .15); },
  miss(s) { s.tone(294, .18, 'triangle', .09, 247); s.tone(233, .35, 'triangle', .09, 165, .18); s.groan(1, .11); },
  doink(s) { for (const [f, d] of [[523, .5], [1307, .35], [2090, .2]]) s.tone(f, d, 'sine', .1); s.groan(1.1, .12, .15); },
  // before the snap
  audible(s) { s.notes([440, 587], .06, .07, 'square', .035); },
  newplay(s) { s.notes([392, 494, 392, 587], .05, .06, 'square', .035); },
  // the final whistle
  win(s) { SFX.whistle(s); s.notes([523, 523, 523, 698, 880, 784, 880, 1046], .12, .2, 'square', .045, .35); s.notes([262, 262, 262, 349, 440, 392, 440, 523], .12, .2, 'triangle', .06, .35); s.crowd(2.8, .18, .3); },
  lose(s) { SFX.whistle(s); s.notes([392, 370, 349, 262], .22, .32, 'triangle', .09, .35); s.groan(1.4, .09, .35); },
  // menus
  tap(s) { s.tone(660, .035, 'square', .022); },
  back(s) { s.tone(440, .045, 'square', .022, 330); },
  tab(s) { s.tone(880, .03, 'triangle', .05); },
  page(s) { s.noise(.07, .06, 1800, 0, .02, 3200); },
  open(s) { s.tone(494, .04, 'triangle', .05); s.tone(740, .05, 'triangle', .05, null, .035); },
  pick(s) { s.tone(587, .04, 'square', .025, 698); },
  no(s) { s.tone(196, .09, 'square', .04); s.tone(165, .14, 'square', .04, null, .1); },
  sign(s) { for (const t of [0, .09, .16]) s.noise(.08, .08, 3600, t, .02, 2600, 'bandpass', 3); s.notes([659, 880], .09, .18, 'triangle', .1, .26); },
  send(s) { s.noise(.22, .08, 900, 0, .05, 3400, 'bandpass', 2); s.tone(988, .1, 'triangle', .06, null, .16); },
  cut(s) { for (const t of [0, .11]) { s.noise(.05, .14, 4200, t, .003, 2600); } s.tone(247, .22, 'triangle', .09, 147, .2); },
  trade(s) { s.notes([440, 659], .07, .1, 'square', .035); s.notes([659, 440], .07, .1, 'triangle', .07); s.noise(.06, .3, 420, .24, .003, 180, 'lowpass'); s.notes([880, 1109], .08, .2, 'triangle', .08, .3); },
  draft(s) { s.notes([392, 523, 659], .1, .14, 'square', .04); s.notes([784, 1046], 0, .5, 'triangle', .06, .32); s.crowd(1.2, .1, .3); },
  hire(s) { s.noise(.05, .2, 700, 0, .003, 300, 'lowpass'); s.notes([523, 659, 784], .08, .16, 'triangle', .08, .06); },
  scout(s) { s.tone(1200, .05, 'sine', .08); s.tone(1600, .12, 'sine', .08, null, .08); },
  week(s) { s.notes([330, 392, 494], .06, .09, 'triangle', .08); s.noise(.14, .05, 1400, 0, .04, 3000); },
  season(s) { s.notes([392, 392, 523, 659], .11, .16, 'square', .04); s.notes([196, 196, 262, 330], .11, .16, 'triangle', .07); s.crowd(1.8, .12, .2); },
  prize(s) { s.notes([784, 988, 1175, 1568], .07, .22, 'triangle', .08); },
  // you win it all
  champ(s) { SFX.td(s); s.notes([523, 659, 784, 1046, 784, 1046, 1318], .16, .3, 'square', .045, 1.2); s.notes([262, 330, 392, 523, 392, 523, 659], .16, .3, 'triangle', .07, 1.2); s.crowd(4, .2, .6); },
  // awards night
  drum(s) { for (let i = 0; i < 15; i++) s.noise(.09, .14 + i * .022, 260, i * .12, .004, 170); },
  award(s) { s.noise(.5, .06, 5200, 0, .004, null, 'highpass'); s.notes([523, 659, 784], .09, .25, 'triangle', .08); s.crowd(1.5, .13); },
  mine(s) { s.noise(.7, .08, 5200, 0, .004, null, 'highpass'); SFX.td(s); },
};
// What a button sounds like when nothing louder happens
const UISND = {};
for (const [k, a] of Object.entries({
  back: 'close leave quitgame realback nightskip tutskip trclear pulloffer nofinal', tab: 'view sub pt staff race cp step', page: 'pg flip nightnext', open: 'p team news mail mailbox prev year jobx parade box bxt offer neg edteam howto real reals wave drlog menu talk foc cut promo todo fopen room starcard coaches schemes backs mentors ment rehab host tutorial namec namecs',
  pick: 'setfoc tr set diff gd dyrs dsal term spot blk nw nt res doswap swap callup bestup fav blkt splt rbfresh prac rest autolv autolim setsch msize setment want', cut: 'docut dodel delsave', sign: 'tag udfa', hire: 'dopromo hiresc hire hireco extcoach extco job', scout: 'scout', draft: 'pick', send: 'sendoffer', week: 'bye stage simGame simrest skipahead starsim', season: 'startSeason play begin starplay load',
})) for (const x of a.split(' ')) UISND[x] = k;
