// ---- sound: every effect is made here in code, so there are no audio files and nothing to license ----
// A small synthesizer of its own: every sound goes left or right and into the stadium's echo, and the crowd is built from
// hundreds of little voices instead of plain static. A sound may never stop the game: everything is wrapped, the number of
// voices is capped, and one sound can't stack on itself.
const SND = {
  ctx: null, out: null, verb: null, hiss: null, babble: null, live: 0, n: 0, last: {}, MAX: 96, pan: 0, wet: .12,
  on() { return L && L.set.sound; },
  // the graph for a context: voices -> out -> limiter, with a send into a generated stadium echo
  build(c) {
    this.ctx = c; const lim = c.createDynamicsCompressor(); lim.threshold.value = -14; lim.ratio.value = 8; lim.attack.value = .003; lim.release.value = .2; lim.connect(c.destination);
    this.out = c.createGain(); this.out.gain.value = .85; this.out.connect(lim);
    this.hiss = c.createBuffer(1, c.sampleRate * 2, c.sampleRate); const a = this.hiss.getChannelData(0); for (let i = 0; i < a.length; i++) a[i] = Math.random() * 2 - 1; // one noise buffer, shared by all
    this.verb = null; if (c.createConvolver) { const n = Math.round(c.sampleRate * 1.5), ir = c.createBuffer(2, n, c.sampleRate); for (let k = 0; k < 2; k++) { const d = ir.getChannelData(k); let low = 0; for (let i = 0; i < n; i++) { low += (Math.random() * 2 - 1 - low) * .45; d[i] = low * Math.pow(1 - i / n, 2.6) * (i < c.sampleRate * .02 ? 0 : 1); } }
      this.verb = c.createConvolver(); this.verb.buffer = ir; const g = c.createGain(); g.gain.value = .5; this.verb.connect(g).connect(lim); }
    this.babble = this.voices(c); this.washes = [this.wash(c), this.wash(c)]; this.beds = null;
  },
  // Four seconds of a crowd talking, made once: hundreds of short vowel-like blips that wrap round, so it loops without a seam.
  voices(c) {
    const rate = 22050, n = rate * 4, b = c.createBuffer(1, n, rate), d = b.getChannelData(0);
    for (let k = 0; k < 700; k++) { const len = Math.round(rate * (.06 + Math.random() * .22)), at = Math.floor(Math.random() * n), f = 140 + Math.random() * Math.random() * 620, v = .25 + Math.random() * .75, glide = (Math.random() - .5) * .35, h = 2 + Math.floor(Math.random() * 3); let ph = 0;
      for (let i = 0; i < len; i++) { const q = i / len; ph += 6.2832 * f * (1 + glide * q) / rate; d[(at + i) % n] += (Math.sin(ph) + .55 * Math.sin(ph * h) + .25 * Math.sin(ph * (h + 2))) * v * Math.sin(3.1416 * q) ** 2; } }
    let top = 0; for (let i = 0; i < n; i++) top = Math.max(top, Math.abs(d[i])); for (let i = 0; i < n; i++) d[i] *= .9 / (top || 1); return b;
  },
  // The sound of a big crowd heard from far off, for under the game: soft noise with no voices in it, slowly rising and
  // falling. Eight seconds that wrap round without a seam; one for each side so the two never move together.
  wash(c) {
    const rate = c.sampleRate, n = rate * 8, b = c.createBuffer(1, n, rate), d = b.getChannelData(0), swell = [1, 3, 5].map(k => [6.2832 * k / n, Math.random() * 6.2832, .3 / Math.sqrt(k)]);
    let p = 0, q = 0, r = 0; for (let i = 0; i < n; i++) { const w = Math.random() * 2 - 1; p = .997 * p + w * .03; q = .96 * q + w * .11; r = .6 * r + w * .2; let a = 1; for (const [f, o, v] of swell) a += v * Math.sin(i * f + o); d[i] = (p + q + r) * a * .31; } // three colors of noise, mixed toward the low end
    return b;
  },
  init() {
    try {
      if (!this.ctx) this.build(new (window.AudioContext || window.webkitAudioContext)());
      if (this.ctx.state !== 'running') this.ctx.resume()?.catch?.(() => { });
    } catch (e) { }
  },
  // While the browser holds sound back its clock stands still, and sounds made then would all go off at once later. Skip them.
  ready() { return this.ctx && this.ctx.state === 'running' && !document.hidden && this.on(); },
  // src into an envelope: up in `up` seconds, down by the end
  voice(src, d, v, at, up, mid) {
    const c = this.ctx, t = c.currentTime + at, g = c.createGain(), pan = this.pan && c.createStereoPanner ? c.createStereoPanner() : null, send = this.verb && this.wet ? c.createGain() : null, all = [src, mid, g, pan, send].filter(Boolean);
    g.gain.setValueAtTime(.0005, t); g.gain.linearRampToValueAtTime(v, t + Math.min(up, d * .6)); g.gain.exponentialRampToValueAtTime(.0005, t + d);
    if (mid) src.connect(mid).connect(g); else src.connect(g); let end = g; if (pan) { pan.pan.value = Math.max(-1, Math.min(1, this.pan)); end = g.connect(pan); } end.connect(this.out); if (send) { send.gain.value = this.wet; end.connect(send).connect(this.verb); }
    this.live++; src.onended = () => { this.live--; for (const x of all) x.disconnect(); }; return t;
  },
  tone(f, d, type = 'square', v = .05, to, at = 0, up = .004) {
    if (!this.ready() || this.live >= this.MAX) return; const o = this.ctx.createOscillator(); o.type = type; const t = this.voice(o, d, v, at, up); o.frequency.setValueAtTime(f, t); if (to) o.frequency.exponentialRampToValueAtTime(to, t + d); o.start(t); o.stop(t + d);
  },
  // a looped buffer through a filter. `to` slides the filter.
  grain(buf, rate, d, v, f, at, up, to, kind, q) {
    if (!this.ready() || this.live >= this.MAX) return; const s = this.ctx.createBufferSource(), m = this.ctx.createBiquadFilter(); s.buffer = buf; s.loop = true; s.playbackRate.value = rate; m.type = kind; m.Q.value = q; const t = this.voice(s, d, v, at, up, m); m.frequency.setValueAtTime(f, t); if (to) m.frequency.exponentialRampToValueAtTime(to, t + d); s.start(t, Math.random() * 1.5); s.stop(t + d);
  },
  // kind: bandpass, lowpass or highpass
  noise(d, v = .08, f = 900, at = 0, up = .004, to, kind = 'bandpass', q = 1) { if (this.ready()) this.grain(this.hiss, 1, d, v, f, at, up, to, kind, q); },
  talk(d, v, rate, at = 0, up = .2, f = 1400, to) { if (this.ready()) this.grain(this.babble, rate, d, v, f, at, up, to, 'lowpass', .4); },
  // ---- instruments ----
  thud(v, f = 70, at = 0) { this.tone(f * 2.6, .16, 'sine', v, f * .6, at, .002); this.noise(.07, v * .9, f * 4, at, .002, f * 1.5, 'lowpass'); },
  clack(v, f = 1800, at = 0) { this.noise(.035, v, f, at, .001, f * .7, 'bandpass', 3); this.noise(.012, v * .6, 5200, at, .001, null, 'highpass'); this.tone(f * .21, .05, 'triangle', v * .35, f * .12, at); },
  clap(v, at = 0) { for (const t of [0, .011, .023]) this.noise(.03, v, 1300, at + t, .001, 900, 'bandpass', 1.4); this.noise(.13, v * .35, 1500, at + .03, .002, 800, 'bandpass', 1); },
  snare(v, at = 0) { this.noise(.13, v, 2400, at, .001, 1500, 'bandpass', .7); this.tone(190, .08, 'triangle', v * .6, 130, at); },
  cymbal(v, d = 1.2, at = 0) { this.noise(d, v, 7000, at, .004, 5000, 'highpass', .7); this.noise(d * .6, v * .5, 3400, at, .004, null, 'bandpass', 2); },
  organ(f, d, v, at = 0) { [[1, 1], [2, .55], [3, .35], [4, .18], [6, .08]].forEach(([k, a]) => this.tone(f * k, d, 'sine', v * a, f * k * .998, at, .012)); },
  brass(f, d, v, at = 0) {
    for (const k of [.996, 1.004]) { if (!this.ready() || this.live >= this.MAX) return; const o = this.ctx.createOscillator(), m = this.ctx.createBiquadFilter(); o.type = 'sawtooth'; m.type = 'lowpass'; m.Q.value = 1.1; const t = this.voice(o, d, v, at, .03, m); o.frequency.setValueAtTime(f * k * .97, t); o.frequency.exponentialRampToValueAtTime(f * k, t + .05); m.frequency.setValueAtTime(f * 2, t); m.frequency.linearRampToValueAtTime(f * 7, t + Math.min(.09, d)); m.frequency.linearRampToValueAtTime(f * 3, t + d); o.start(t); o.stop(t + d); }
  },
  horn(d, v, at = 0) { for (const f of [110, 138.6, 164.8, 220]) this.brass(f, d, v, at); },
  // a pea whistle: two close notes with a fast flutter
  pea(d, v, at = 0) { for (let i = 0; i < d / .035; i++) { const t = at + i * .035; this.tone(2350 + (i % 2) * 110, .045, 'sine', v, null, t, .006); this.tone(2790 + (i % 2) * 130, .045, 'sine', v * .4, null, t, .006); } this.noise(d, v * .5, 2600, at, .01, null, 'bandpass', 8); },
  // one fan: "woo"
  woo(v, at = 0) { const f = 420 + Math.random() * 380, p = this.pan; this.pan = Math.random() * 1.6 - .8; this.tone(f, .45, 'triangle', v, f * 1.7, at, .12); this.tone(f * 1.7, .3, 'triangle', v * .7, f * 1.1, at + .4, .02); this.pan = p; },
  // The stadium under everything: a low rumble, a wide wash of distant crowd that opens up into a roar, and rain or wind on top.
  // Every call also books its own fade-out, so if the game stops for any reason the stands go quiet by themselves.
  bed(level, wx) {
    try {
      if (!this.ready() || L.set.crowd === 0) return; const c = this.ctx, t = c.currentTime; if (t - (this.bedAt ?? -9) < .2) return; this.bedAt = t;
      if (!this.beds || this.beds.ctx !== c) { const mk = (buf, rate, kind, f, q, pan, wet) => { const s = c.createBufferSource(), m = c.createBiquadFilter(), g = c.createGain(); s.buffer = buf; s.loop = true; s.playbackRate.value = rate; m.type = kind; m.frequency.value = f; m.Q.value = q; g.gain.value = 0; s.connect(m).connect(g); let end = g; if (pan && c.createStereoPanner) { const p = c.createStereoPanner(); p.pan.value = pan; end = g.connect(p); } end.connect(this.out); if (wet && this.verb) { const w = c.createGain(); w.gain.value = wet; end.connect(w).connect(this.verb); } s.start(0, Math.random()); return g.gain; };
        this.beds = { ctx: c, rumble: mk(this.hiss, .5, 'lowpass', 240, .5), left: mk(this.washes[0], .94, 'lowpass', 1100, .5, -.6, .35), right: mk(this.washes[1], 1.06, 'lowpass', 1300, .5, .6, .35), roar: mk(this.hiss, .83, 'bandpass', 900, .8, 0, .2), rain: mk(this.hiss, 1, 'highpass', 3800, .5), wind: mk(this.hiss, .3, 'bandpass', 520, 2.2, -.2) }; }
      const to = (p, v) => { p.cancelScheduledValues(t); p.setTargetAtTime(v, t, .3); p.setTargetAtTime(0, t + .9, .35); }, B = this.beds, w = 1 + .16 * Math.sin(t * 1.7) + .1 * Math.sin(t * .63);
      to(B.rumble, .018 + level * .04); to(B.left, (.05 + level * .13 + level * level * .1) * w); to(B.right, (.05 + level * .13 + level * level * .1) * (2 - w)); to(B.roar, level * level * .045 * w); to(B.rain, wx === 'rain' ? .014 : 0); to(B.wind, wx === 'snow' ? .02 * w * w : 0);
    } catch (e) { }
  },
  notes(a, step, d, type, v, at = 0) { a.forEach((f, i) => f && this.tone(f, d, type, v, null, at + i * step)); },
  crowd(d, v, at = 0) {
    const w = this.wet; this.wet = .35; this.talk(d, v * 2.2, 1.5, at, d * .22, 2600); this.talk(d * .9, v * 1.4, 1.95, at + .04, d * .3, 3200); this.noise(d, v * .9, 640, at, d * .25, 980, 'bandpass', 1.2); this.noise(d * .8, v * .45, 1500, at + .05, d * .3, 1100, 'bandpass', 1.4);
    if (v > .1) for (let i = 0; i < 3; i++) this.woo(v * .12, at + Math.random() * d * .5); this.wet = w;
  },
  groan(d, v, at = 0) { const w = this.wet; this.wet = .35; this.talk(d, v * 1.8, .8, at, d * .18, 1300, 420); this.noise(d, v * .8, 600, at, d * .2, 240, 'bandpass', 1.5); this.tone(175, d * .8, 'sawtooth', v * .1, 105, at, d * .25); this.wet = w; },
  play(k, x) {
    try { this.n++; if (!this.ready() || !SFX[k]) return; const t = this.ctx.currentTime; if (t - (this.last[k] ?? -9) < .05) return; this.last[k] = t; this.wet = UIQ.has(k) ? 0 : .14; this.pan = 0; SFX[k](this, x, 1 + (Math.random() - .5) * .14); } catch (e) { } finally { this.pan = 0; this.wet = .12; }
  },
  // Buttons: run what the button does, and click only if that made no sound of its own.
  press(a, f) { const n = this.n; f(); if (this.n === n) this.play(UISND[a] || 'tap'); },
  // One line of their drive
  drive(l, mine) { const sk = /\bsack(s|ed)\b/.test(l.x); if (!l.big && !sk) return; if (sk) { this.play('hit', 1); this.play('cheer'); } else if (/picked|fumbles|strips/.test(l.x)) { this.play('steal'); this.play('cheer'); } else if (l.s === mine) this.play('cheer'); else this.play(/touchdown/i.test(l.x) ? 'theirtd' : 'boo'); },
};
// menu sounds stay dry and in the middle
const UIQ = new Set('tap back tab page open pick no sign send cut trade hire scout week power audible newplay'.split(' '));
// s is SND, x an amount, r a small random pitch change so repeats don't sound the same
const SFX = {
  // the play
  snap(s, x, r) { for (const [t, f] of [[0, 190], [.085, 235]]) { s.tone(f * r, .075, 'sawtooth', .045, f * r * .8, t, .008); s.noise(.07, .07, 800 * r, t, .008, null, 'bandpass', 5); } s.clack(.22, 900 * r, .17); s.thud(.1, 80, .18); },
  handoff(s, x, r) { s.clack(.14, 650 * r); s.thud(.12, 85, .015); },
  throw(s, x, r) { s.noise(.06, .1, 1100 * r, 0, .002, 700, 'bandpass', 2); s.noise(.34, .11, 600 * r, .02, .09, 2500, 'bandpass', 2.2); },
  bullet(s, x, r) { s.clack(.16, 1300 * r); s.noise(.2, .18, 3600 * r, .01, .02, 900, 'bandpass', 2.6); },
  catch(s, x, r) { s.noise(.028, .42, 1900 * r, 0, .001, 900, 'bandpass', .9); s.thud(.1, 130 * r); s.clack(.12, 850 * r, .03); if (x > 18) s.crowd(1.1, .1, .08); },
  juke(s, x, r) { s.noise(.09, .14, 3100 * r, 0, .012, 1300, 'bandpass', 2.5); s.tone(950 * r, .07, 'sine', .045, 1700, .01); s.noise(.12, .1, 500, .05, .01, 200, 'lowpass'); },
  dive(s, x, r) { s.noise(.34, .16, 1300 * r, 0, .08, 360, 'bandpass', 1.2); s.tone(240 * r, .2, 'sawtooth', .025, 140, .02, .05); },
  land(s, x, r) { s.thud(.34, 55 * r); s.noise(.2, .14, 700 * r, .02, .004, 180, 'lowpass'); s.clack(.09, 1500 * r, .06); },
  leap(s, x, r) { s.noise(.028, .4, 2000 * r, 0, .001, 900); s.clack(.2, 1100 * r, .04); s.thud(.16, 75, .06); s.brass(392 * r, .11, .025, .08); s.brass(587 * r, .3, .03, .18); s.crowd(1.2, .13, .06); },
  shed(s, x, r) { s.clack(.26, 750 * r); s.noise(.11, .16, 420 * r, .02, .004, 180, 'lowpass'); s.tone(150 * r, .14, 'sawtooth', .035, 300, .04); },
  // x: 0 grass, 1 wet, 2 snow
  step(s, x, r) { if (x === 2) s.noise(.08, .065, 2200 * r, 0, .016, 1300, 'bandpass', 3); else { s.noise(.05, .26, 330 * r, 0, .003, 130, 'lowpass'); s.noise(.025, .03, 4200 * r, .004, .002, null, 'highpass'); if (x) s.noise(.08, .05, 2600 * r, .008, .012, 1400); } },
  pads(s, x, r) { s.pan = Math.random() - .5; s.clack(.17, 1500 * r); s.thud(.09, 90 * r, .006); s.clack(.08, 2300 * r, .03); },
  stomp(s) { for (const b of [0, .84]) { for (const t of [0, .21]) { s.thud(.2, 48, b + t); s.noise(.1, .09, 900, b + t, .004, 300, 'lowpass'); } s.clap(.11, b + .42); } s.talk(1.9, .09, .75, 0, .5, 900); },
  hesi(s, x, r) { s.noise(.07, .12, 2000 * r, 0, .006, 900, 'bandpass', 2); s.tone(620 * r, .09, 'sine', .06, 300); s.tone(330 * r, .12, 'sine', .07, 980, .12); },
  // x: 0 a tackle, 1 a big hit
  hit(s, x, r) { s.pan = (Math.random() - .5) * .6; s.clack(x ? .42 : .24, 1400 * r); s.thud(x ? .42 : .22, (x ? 48 : 70) * r); s.noise(x ? .22 : .12, x ? .24 : .13, 600 * r, .012, .004, 150, 'lowpass'); if (x) { s.clack(.22, 2500 * r, .028); s.clack(.14, 800 * r, .065); s.thud(.16, 90, .09); s.talk(.8, .1, 1.3, .1, .18, 2000, 700); } },
  bounce(s, x, r) { [0, .17, .29, .37].forEach((t, i) => { s.thud(.14 - i * .025, (110 + i * 22) * r, t); s.tone((320 + i * 40) * r, .06, 'triangle', .07 - i * .012, 190, t); }); },
  bat(s, x, r) { s.noise(.025, .4, 2600 * r, 0, .001, 1200); s.clack(.16, 1200 * r, .02); },
  drop(s, x, r) { s.noise(.04, .18, 1200 * r, 0, .002); s.thud(.07, 120, .16); s.groan(.8, .1, .08); },
  // the officials
  whistle(s) { s.pea(.28, .036); },
  timeout(s) { s.pea(.16, .036); s.pea(.16, .036, .24); s.pea(.34, .036, .48); },
  quarter(s) { for (const t of [0, .42]) s.horn(.36, .022, t); },
  // how it went
  first(s) { s.organ(523, .14, .07); s.organ(659, .14, .07, .11); s.organ(784, .34, .08, .22); s.crowd(1.1, .11); },
  cheer(s) { s.crowd(2, .16); },
  boo(s) { s.groan(1.5, .14); s.tone(146, 1.1, 'sawtooth', .012, 130, .1, .3); },
  td(s) { s.horn(.28, .03); s.horn(1.5, .034, .36); [523, 659, 784, 1046].forEach((f, i) => s.brass(f, i === 3 ? .9 : .16, .026, .4 + i * .14)); s.thud(.3, 50); s.cymbal(.07, 1.6, .38); s.crowd(3.4, .22); for (const t of [1.5, 2.1]) s.woo(.03, t); },
  two(s) { [659, 784, 1046].forEach((f, i) => s.brass(f, i === 2 ? .6 : .13, .03, i * .11)); s.cymbal(.05, 1, .22); s.crowd(1.8, .17); },
  theirtd(s) { [330, 277, 220].forEach((f, i) => s.brass(f, i === 2 ? .8 : .2, .022, i * .2)); s.groan(1.9, .15); },
  sack(s) { s.tone(120, .5, 'sawtooth', .03, 55, .08); s.groan(1.1, .11, .1); },
  int(s) { s.clack(.2, 1200); [740, 554, 415].forEach((f, i) => s.brass(f, i === 2 ? .55 : .12, .022, i * .12)); s.groan(1.5, .13, .15); },
  fumble(s) { SFX.bounce(s, 0, 1); s.tone(380, .4, 'sawtooth', .025, 110, .2); s.groan(1.3, .13, .2); },
  recover(s) { SFX.bounce(s, 0, 1); s.organ(392, .12, .06, .42); s.organ(587, .3, .07, .52); s.crowd(1, .1, .4); },
  safety(s) { s.pea(.3, .03); [220, 208, 185].forEach((f, i) => s.brass(f, .3, .025, .3 + i * .18)); s.groan(1.4, .13, .3); },
  steal(s) { [440, 554, 659, 880].forEach((f, i) => s.brass(f, i === 3 ? .45 : .09, .024, i * .075)); s.cymbal(.04, .8, .22); },
  // kicking
  power(s) { s.tone(330, .07, 'sine', .07, 520); s.tone(520, .08, 'sine', .06, 780, .06); },
  kick(s, x, r) { s.thud(.46, 62 * r); s.noise(.05, .42, 950 * r, 0, .001, 300, 'lowpass'); s.clack(.1, 1700 * r, .008); s.noise(.5, .05, 700, .08, .14, 2400, 'bandpass', 2); },
  good(s) { s.organ(784, .14, .08); s.organ(988, .14, .08, .1); s.organ(1175, .5, .09, .2); s.crowd(1.8, .17, .1); },
  miss(s) { s.brass(294, .22, .022); s.brass(233, .6, .022, .22); s.groan(1.3, .12); },
  doink(s) { for (const [f, d, v] of [[523, .9, .11], [821, .7, .06], [1418, .45, .06], [2290, .25, .05]]) s.tone(f, d, 'sine', v, f * .995); s.clack(.16, 2600); s.groan(1.3, .13, .2); },
  // before the snap
  audible(s) { s.tone(520, .05, 'triangle', .07); s.tone(780, .08, 'triangle', .07, null, .065); },
  newplay(s) { [392, 494, 587, 784].forEach((f, i) => s.tone(f, .06, 'triangle', .055, null, i * .045)); },
  // the final whistle
  win(s) { SFX.timeout(s); [[392, 0], [523, .18], [659, .36], [784, .54], [659, .84], [1046, 1.02]].forEach(([f, t], i) => s.brass(f, i === 5 ? 1.5 : .2, .03, .85 + t)); for (let i = 0; i < 8; i++) s.snare(.04 + i * .008, .4 + i * .055); s.cymbal(.08, 2, 1.87); s.horn(1.4, .02, 1.87); s.crowd(3.6, .2, .6); },
  lose(s) { SFX.timeout(s); [392, 370, 349, 262].forEach((f, i) => s.brass(f, i === 3 ? 1.2 : .28, .022, .85 + i * .3)); s.groan(2, .1, .6); },
  // menus
  tap(s) { s.tone(1250, .03, 'sine', .04, 900); s.noise(.012, .03, 4000, 0, .001, null, 'highpass'); },
  back(s) { s.tone(760, .05, 'sine', .045, 430); },
  tab(s) { s.tone(1500, .028, 'sine', .035, 1200); },
  page(s) { s.noise(.09, .06, 1500, 0, .035, 4200, 'bandpass', 1.4); },
  open(s) { s.tone(520, .05, 'sine', .05); s.tone(780, .08, 'sine', .045, null, .04); s.noise(.09, .025, 2000, 0, .04, 5000); },
  pick(s) { s.tone(660, .06, 'triangle', .05, 880); s.tone(1760, .04, 'sine', .015, null, .03); },
  no(s) { for (const t of [0, .11]) s.tone(155, .09, 'sawtooth', .035, 135, t); },
  sign(s) { for (const t of [0, .085, .15]) s.noise(.07, .07, 3800, t, .02, 2400, 'bandpass', 4); s.thud(.16, 85, .27); s.organ(659, .12, .05, .3); s.organ(988, .34, .06, .39); },
  send(s) { s.noise(.26, .08, 800, 0, .08, 4200, 'bandpass', 2.4); s.tone(1180, .12, 'sine', .05, null, .19); },
  cut(s) { for (const t of [0, .12]) s.clack(.13, 3200, t); s.tone(260, .26, 'triangle', .08, 130, .22); },
  trade(s) { s.tone(440, .1, 'triangle', .07, 660); s.tone(660, .1, 'triangle', .07, 440, .11); s.thud(.18, 75, .24); s.brass(440, .1, .02, .3); s.brass(659, .35, .025, .39); },
  draft(s) { s.cymbal(.04, 1.2, .3); [[392, 0], [392, .14], [523, .28], [784, .44]].forEach(([f, t], i) => s.brass(f, i === 3 ? .8 : .12, .032, t)); s.thud(.24, 55, .44); s.crowd(1.6, .11, .4); },
  hire(s) { s.thud(.18, 100); [523, 659, 784].forEach((f, i) => s.organ(f, i === 2 ? .36 : .12, .055, .07 + i * .09)); },
  scout(s) { s.tone(1250, .06, 'sine', .07); s.tone(1660, .22, 'sine', .07, null, .09); s.tone(1660, .18, 'sine', .02, null, .26); },
  week(s) { for (const [f, t] of [[330, 0], [392, .07], [523, .14]]) s.tone(f, .16, 'triangle', .06, null, t); s.noise(.2, .045, 1200, 0, .07, 3800); },
  season(s) { for (let i = 0; i < 6; i++) s.snare(.03 + i * .01, i * .06); [[392, .4], [392, .54], [523, .68], [659, .86]].forEach(([f, t], i) => s.brass(f, i === 3 ? 1 : .12, .032, t)); s.cymbal(.06, 1.4, .86); s.crowd(2.2, .12, .5); },
  prize(s) { [784, 988, 1175, 1568, 2093].forEach((f, i) => s.tone(f, .45, 'sine', .055, null, i * .07)); s.cymbal(.025, .9, .1); },
  // you win it all
  champ(s) { SFX.td(s); for (const [i, f] of [523, 659, 784, 1046, 784, 1046, 1318].entries()) { s.brass(f, i === 6 ? 1.8 : .2, .03, 2 + i * .18); s.brass(f / 2, i === 6 ? 1.8 : .2, .02, 2 + i * .18); } s.cymbal(.09, 2.4, 3.08); s.horn(2, .024, 3.08); s.crowd(5, .22, .8); },
  // awards night
  drum(s) { for (let i = 0; i < 26; i++) s.snare(.025 + i * .005, i * .07); s.thud(.3, 55, 1.84); s.cymbal(.05, 1, 1.84); },
  award(s) { s.cymbal(.07, 1.4); [523, 659, 784].forEach((f, i) => s.brass(f, i === 2 ? .9 : .13, .028, i * .1)); s.crowd(1.9, .14, .1); },
  mine(s) { s.cymbal(.08, 1.8); SFX.td(s); },
};
// What a button sounds like when nothing louder happens
const UISND = {};
for (const [k, a] of Object.entries({
  back: 'close leave quitgame realback nightskip tutskip trclear pulloffer nofinal', tab: 'view sub pt staff race cp step', page: 'pg flip nightnext', open: 'p team news mail mailbox prev year jobx parade box bxt offer neg edteam howto real reals wave drlog menu talk foc cut promo todo fopen room starcard coaches schemes backs mentors ment rehab host tutorial namec namecs',
  pick: 'setfoc tr set diff gd dyrs dsal term spot blk nw nt res doswap swap callup bestup fav blkt splt rbfresh prac rest autolv autolim setsch msize setment want', cut: 'docut dodel delsave', sign: 'tag udfa', hire: 'dopromo hiresc hire hireco extcoach extco job', scout: 'scout', draft: 'pick', send: 'sendoffer', week: 'bye stage simGame simrest skipahead starsim', season: 'startSeason play begin starplay load',
})) for (const x of a.split(' ')) UISND[x] = k;
