// Trick plays and screen passes. Loads after everything that touches the field.
// Screens are normal plays: the offense calls them like any other, and you can also pick one yourself as often as you want.
// Trick plays are only ever picked by hand before the snap, three a quarter. Nobody lines up differently for one, so the defense can't tell.
//
// F.trk is the trick play that is on: { k, t, s: the side it starts to, ph: how far it is, ready: you have the ball and may throw or cut,
// show: who holds it while the fake runs, toss: the ball in the air between two of them, done: thrown or being run }.
// On a halfback pass and the like the man who throws becomes F.qb, so aiming, pass rush and running with it all work for him too.
const TRICK_MAX = 3; // a quarter
// How a back or receiver throws on a trick play, on the 0.1 to 10 scale of the cards. College is a step lower. Anywhere else he keeps the lowest arm there is (NO_ARM in js/sim.js).
const TRICK_THROW = { arm: 5, acc: 5.5, poi: 5 };
const TRICKS = [
  { k: 'flea', t: 'Flea flicker', x: 'Hand off, get it back, throw deep', go: 'Wait for the pitch, then throw deep', main: 'F', b: 'out',
    r: { N: [[12, 0], [12, 9]], F: [[14, 0]], S: [[5, 0], [5, -5]], E: [[8, 0], [8, 9]] } },
  { k: 'reverse', t: 'Reverse', x: 'Fake one way, slot man goes the other', go: 'He takes it the other way. Swipe to cut', run: 1, b: 'arrow',
    r: { N: [[1, 0]], F: [[1, 0]], S: [[1, 0]], E: [[1, 0]] } },
  { k: 'hbpass', t: 'Halfback pass', x: 'Toss it to the back, he throws or runs', go: 'Once the back has it, aim and throw, or pull left to run', main: 'F', b: 'arrow',
    r: { N: [[11, 0], [11, 10]], F: [[14, 0]], S: [[5, 0], [5, -5]], E: [[8, 0], [8, 10]] }, late: 'F' },
  { k: 'double', t: 'Double pass', x: 'Throw back to the slot man, he throws', go: 'Once the slot man has it, aim and throw', main: 'N', b: 'weak',
    r: { N: [[13, 0]], F: [[13, 0]], S: [[1, 0]], E: [[7, 0], [7, 9]] }, late: 'out' },
  { k: 'statue', t: 'Statue of Liberty', x: 'Fake the throw, slip it to the back', go: 'Fake pass, then he runs. Swipe to cut', run: 1, b: 'arrow',
    r: { N: [[11, 0]], F: [[12, 0]], S: [[8, 0], [8, 6]], E: [[9, 0]] } },
  { k: 'qbcatch', t: 'Quarterback catch', x: 'The slot man throws it to your QB', go: 'Once the slot man has it, throw to your QB', main: 'QB', b: 'arrow',
    r: { N: [[13, 0]], F: [[9, 0], [9, 9]], S: [[1, 0]], E: [[9, 0], [9, 10]] } },
];
// main: who the ball should go to. stalk: who blocks for him ('out' is the outside man on the slot's side). rel: how many linemen let their man go and lead.
const SCREENS = [
  { n: 'backscreen', t: 'Back screen', x: 'Linemen lead the back outside', d: 0, main: 'R', scr: { wait: .5, rel: 3 }, r: { N: [[13, 0]], F: [[12, 0]], S: [[9, 0], [9, 7]], E: [[8, 0], [8, -5]] }, b: ['screen'] },
  { n: 'tunnel', t: 'Tunnel screen', x: 'Outside man comes back inside', d: 0, main: 'F', scr: { rel: 2, stalk: ['S'] }, r: { N: [[11, 0], [11, 8]], F: [[-1.5, 0], [-1.5, 5], [9, 5]], S: [[2, 0], [2, -3]], E: [[9, 0]] }, b: ['weak'] },
  { n: 'bubble', t: 'Bubble screen', x: 'Quick throw out to the slot man', d: 0, main: 'S', scr: { stalk: ['out'] }, r: { N: [[10, 0], [10, 8]], F: [[2, 0]], S: [[-2, 0], [-2, -3.6], [9, -3.6]], E: [[7, 0], [7, 5]] }, b: ['weak'] },
  { n: 'tripbubble', d: 0, f: 'trips', of: 'bubble', main: 'S', scr: { stalk: ['out', 'E'] }, r: { N: [[2, 0]], F: [[2, 0], [7, 6]], S: [[-2, 0], [-2, -3.6], [9, -3.6]], E: [[2, 0], [2, -4]] }, b: ['weak'] },
  { n: 'tescreen', t: 'Tight end screen', x: 'He blocks, then slips out late', d: 0, f: 'tight', main: 'E', scr: { wait: .55, rel: 2 }, r: { N: [[12, 0]], F: [[10, 0], [10, 9]], S: [[4, 0], [4, 6]], E: [[-1.5, 0], [-1.5, -3], [9, -3]] }, b: ['arrow'] },
];
BACKS.screen = [[0, 6.2], [12, 6.2]]; // waits as if to block, then flat behind his linemen and up
for (const p of SCREENS) { p.kind = 'screens'; p.label = p.t || 'Trips bubble screen'; } // free practice lists plays by these
PLAYS.push(...SCREENS);
for (const [s, p] of Object.entries({
  'Track Meet': { bubble: 1.1, tripbubble: 1, tunnel: .7, backscreen: .5 }, 'Vertical': { backscreen: .8, tunnel: .6 }, 'Power Run': { tescreen: .9, backscreen: .7 },
  'West Coast': { backscreen: 1, tunnel: .7, bubble: .6, tripbubble: .5, tescreen: .5 }, 'Pro Style': { backscreen: .8, tunnel: .6, bubble: .6, tripbubble: .5, tescreen: .5 },
})) Object.assign(PLAYBOOK[s].plays, p);
// Screens are called less often: every screen weight in the playbook is halved.
for (const s in PLAYBOOK) for (const q of SCREENS) if (PLAYBOOK[s].plays[q.n] != null) PLAYBOOK[s].plays[q.n] *= .5;
// How often one of these fools a man, before difficulty, down and distance, and how often they have seen it today.
const FOOL = { base: .88, iq: .2, seen: .06, same: .2, pos: { DL: .8, LB: 1, S: .75, CB: .5 } };
// How many trick plays the team with the ball has left this quarter.
// Free practice has no limit, and the defense remembers nothing there.
const trickPrac = () => typeof Prac !== 'undefined' && !!Prac.on;
const tricksLeft = G => { if (trickPrac()) return TRICK_MAX; const a = G.trq?.[G.poss]; return Math.max(0, TRICK_MAX - (a && a.q === G.q ? a.n : 0)); };

Object.assign(F, {
  // ---- before the snap ----
  strong() { return formationOf(this.play).trips ? -this.play.side : this.play.side; }, // the slot man's side
  man(k) { const n = this.play.side > 0; return { N: n ? this.wa : this.wb, F: n ? this.wb : this.wa, S: this.ws, E: this.te, R: this.rb, QB: this.qb, out: this.strong() > 0 ? this.wb : this.wa }[k]; },
  canPick() { return this.st === 'pre' && !this.ret && (!this.G.tut || trickPrac()) && !!this.play; },
  // Swaps in another play without moving anybody, and remembers the one the coach called.
  swapPlay(p) {
    this.clearTrick(); if (!this.plain) this.plain = { play: this.play, run: this.rb.run, r: this.elig.map(e => [e, e.route, e.au]) };
    this.play = { ...p, split: this.play.split, f: this.play.f, gun: this.play.gun, side: this.play.side }; for (const e of this.elig) { e.route = this.routePts(e); e.au = undefined; } this.rb.run = this.routePts(this.rb, RUNS[p.run]); this.screenOn();
    SND.play('newplay'); buzz(12);
  },
  backToPlain() { const a = this.plain; if (!this.canPick() || !a) return false; this.clearTrick(); this.play = a.play; for (const [e, r, au] of a.r) { e.route = r; e.au = au; } this.rb.run = a.run; this.plain = null; this.screenOn(); SND.play('newplay'); return true; },
  callScreen(n) {
    const p = SCREENS.find(q => q.n === n); if (!this.canPick() || !p) return false; const alt = this.play.f === 'trips' && SCREENS.find(q => q.of === n) || p;
    this.swapPlay({ ...alt, r: { ...alt.r, R: BACKS[alt.b[0]] }, back: alt.b[0], run: 'inside' }); return true;
  },
  callTrick(k) {
    const d = TRICKS.find(q => q.k === k); if (!this.canPick() || !d || !tricksLeft(this.G)) return false;
    this.swapPlay({ n: 'trick-' + k, d: 2, main: d.main, trick: k, r: { ...d.r, R: BACKS[d.b] }, back: d.b, run: 'inside' });
    const own = k === 'hbpass' || k === 'statue', s = own ? this.play.side : this.strong(), T = this.trk = { k, d, t: d.t, s, ph: 0, ready: false, show: null, toss: null, done: false }, x = this.los, y = v => clamp(MID + s * v, 1.6, W - 1.6), q = this.qb, b = this.rb, w = this.ws;
    // The lines on the grass: blue is where the ball travels by hand or toss, yellow the men who go out for it.
    const from = e => [e.hx, e.hy], cut = (e, ...p) => { T.path.push([from(e), ...p]); }; T.path = [];
    if (k === 'flea') cut(b, [x - 3, y(1.2)]);
    if (k === 'reverse') { b.run = [[b.hx, y(7)], [x + 9, y(7)]]; T.y = y(-8.4); cut(b, [b.hx, y(5.5)]); cut(w, [x - 4.9, y(5.2)], [x - 4.9, y(-3.2)], [x + 1.5, T.y], [x + 7, T.y]); }
    if (k === 'statue') { T.y = y(7.6); b.run = [[b.hx, T.y], [x + 11, T.y]]; cut(b, [b.hx, y(4.6)], [x + 1, T.y], [x + 7, T.y]); }
    if (k === 'hbpass') cut(b, [x - 5.6, y(10.5)]);
    if (k === 'double') cut(w, [x - 5.8, y(12.5)]);
    if (k === 'qbcatch') { cut(b, [b.hx, y(5.5)]); cut(w, [x - 6.2, y(5)], [x - 6.4, y(-5)]); q.route = [[q.hx, y(-7.6)], [Math.min(117, x + 14), y(-7.6)]]; }
    if (k === 'double') q.route = [[q.hx, y(-8.5)], [Math.min(117, x + 10), y(-8.5)]];
    if (d.late) this.man(d.late).wt = .75; // he acts like a blocker first
    this.say(q, d.t + '!'); return true;
  },
  clearTrick() {
    const T = this.trk; this.trk = null; if (T?.qb0) this.qb = T.qb0; if (T?.rb0) this.rb = T.rb0; if (this.qb) this.qb.route = undefined;
    for (const e of this.ents) { e.wt = 0; e.stalk = 0; e.rel = null; e.tg = null; }
  },
  // ---- screens ----
  screenOn() {
    const p = this.play, c = p?.scr; if (!c) return; const m = this.man(p.main), land = m.route[p.main === 'R' ? 0 : 1], s = Math.sign(land[1] - MID) || 1; if (c.wait) m.wt = c.wait;
    for (const k of c.stalk || []) { const e = this.man(k); if (e !== m) e.stalk = 1; }
    if (c.rel) { const near = [...this.ol].sort((a, b) => Math.abs(a.hy - land[1]) - Math.abs(b.hy - land[1])).slice(1, 1 + c.rel); near.forEach((e, i) => { e.rel = { t: (c.wait || .35) - .1 + i * .08, x: this.los + [2.2, 1.6, .4][i], y: clamp(land[1] + s * [1.2, -1.8, -3.6][i], 1.2, W - 1.2) }; }); }
    this.say(m, 'Screen');
    // Call them again and again and somebody sits on it.
    const h = trickPrac() ? 0 : this.G.scr?.[this.G.poss] || 0; if (!this.G.tut && !this.two && chance(clamp(.1 * this.iq() + Math.max(0, h - .2) * (.35 + .3 * dAt(ADAPT)), 0, .8))) { const d = this.def.filter(e => !e.rush && !e.fs).sort((a, b) => Math.hypot(a.x - land[0], a.y - land[1]) - Math.hypot(b.x - land[0], b.y - land[1]))[0]; if (d) d.jump = m; }
  },
  stalkMan(e, dt) { // gets between his defender and the man with the ball, and stays there
    let d = null, q = 9; for (const o of this.def) { if (o.eng || o.stun > 0 || o.rush) continue; const z = this.dist(o, e); if (z < q) { q = z; d = o; } } const m = this.man(this.play.main); if (!d || !m) return this.go(e, e.hx + 2, e.hy, dt, e.spd * .6);
    this.go(e, d.x + (m.x - d.x) * .16, d.y + (m.y - d.y) * .16, dt, e.spd, 22);
  },
  // ---- trick plays, from the snap ----
  trickGo() {
    const T = this.trk, G = this.G, i = G.poss, k = T.k, D = this.D, s = T.s, q = this.qb, b = this.rb, w = this.ws, x = this.los, y = v => clamp(MID + s * v, 1.6, W - 1.6);
    const Q = G.trq || (G.trq = [null, null]), H = G.trh || (G.trh = [null, null]), h = H[i] || (H[i] = { n: 0, k: {} }); if (Q[i]?.q !== G.q) Q[i] = { q: G.q, n: 0 };
    const far = G.dn >= 3 && this.togo > 7 && !this.two, runs = k !== 'statue', p = FOOL.base - FOOL.iq * (this.iq() || 0) - FOOL.seen * Math.min(6, h.n) - FOOL.same * (h.k[k] || 0) + (far ? runs ? -.2 : .1 : 0) + (T.d.run || k === 'qbcatch' ? .1 : 0);
    for (const e of this.def) { e.fool = chance(clamp(p, .08, .95) * FOOL.pos[e.r === 'DB' ? e.cb ? 'CB' : 'S' : e.r] * (k === 'double' && e.cb ? 1.4 : 1)); e.flt = 0; } if (!trickPrac()) { Q[i].n++; h.n++; h.k[k] = (h.k[k] || 0) + 1; }
    this.late += T.d.run ? 0 : .7; T.qb1 = q; T.rb1 = b;
    if (k === 'flea') { b.tg = [x - 4.3, y(1.1), b.spd]; q.tg = [x - 4.9, MID, 5]; }
    else if (k === 'reverse') { this.give(); w.tg = [x - 4.9, y(5.4), w.spd]; q.tg = [x - 1.6, y(-8.6), q.spd]; }
    else if (k === 'statue') { q.tg = [x - 5.6, MID, 6]; b.tg = [b.hx, b.hy, 3]; }
    else if (k === 'hbpass') { b.tg = [x - 5.6, y(10.5), b.spd]; q.tg = [q.hx, q.hy, 3]; this.bite(.55); }
    else if (k === 'double') { w.tg = [x - 5.8, y(12.5), w.spd]; q.tg = [Math.max(q.hx, x - 5), MID + s, 4]; this.bite(.95); }
    else if (k === 'qbcatch') { T.qb0 = q; this.qb = this.carrier = b; b.tg = [b.hx, y(5.4), b.spd]; w.tg = [x - 6.1, y(5), w.spd]; q.wt = .4; q.cut = .8; q.ri = 0; q.rs = 0; b.route = null; this.elig = this.elig.filter(e => e !== b); for (const d of this.def) if (d.man === b) { d.man = q; d.fool ? d.flt = rnd(1, 1.6) : 0; } this.bite(.8); }
    this.ui.tip(T.d.go);
  },
  // The men who are fooled play the run until about this long after the snap.
  bite(t) { for (const e of this.def) if (e.fool && !e.rush) e.flt = Math.max(e.flt || 0, t + rnd(.1, .6) * clamp(this.D.react, .75, 1.2)); },
  tossTo(a, b, T, then) { this.trk.toss = { a, b, t: 0, T, x: a.x, y: a.y, then }; a.thr = .3; SND.play('throw'); },
  // The ball is in the hands of a man who will throw it. Backs and receivers have no throwing ratings, so they throw with TRICK_THROW.
  passer(e) {
    const T = this.trk; T.qb0 = T.qb0 || this.qb; const q0 = T.qb0; this.qb = this.carrier = e; e.route = null; e.wt = 0; e.tg = null; e.stalk = 0; this.res.thr = e.p; this.scram = 0;
    this.elig = this.elig.filter(o => o !== e); if (q0.route && !this.elig.includes(q0)) { this.elig.push(q0); q0.wt = Math.max(q0.wt || 0, .01); q0.cut = .8; q0.ri = q0.ri || 0; q0.tg = null; }
    // Whoever covered him comes after him now, or the nearest man who is not deep.
    const d = this.def.filter(o => !o.rush && !(o.stun > 0) && !o.fs).sort((a, b) => (a.man === e ? -20 : 0) - (b.man === e ? -20 : 0) + this.dist(a, e) - this.dist(b, e))[0]; if (d) { d.rush = 1; d.man = d.zone = null; d.spy = 0; d.bracket = null; d.delay = d.fool ? rnd(.25, .5) : .08; }
    T.show = null; T.ready = true; T.at = this.t0; SND.play('handoff'); buzz(12);
  },
  trickStep(dt) {
    const T = this.trk, t = this.t0 || 0, x = this.los, s = T.s, y = v => clamp(MID + s * v, 1.6, W - 1.6), q = T.qb1, b = T.rb1, w = this.ws, meet = (a, c, r = 1.4) => this.dist(a, c) < r;
    if (T.toss) { const o = T.toss; o.t += dt; const k = Math.min(1, o.t / o.T); o.x = o.x0 = o.a.x + (o.b.x - o.a.x) * k; o.y = o.a.y + (o.b.y - o.a.y) * k; o.h = 1.2 + Math.sin(k * Math.PI) * (o.T > .4 ? 1.3 : .7); if (k >= 1) { T.toss = null; o.then(); } }
    if (T.k === 'flea') {
      if (T.ph === 0 && (meet(b, q) || t > .6)) { T.ph = 1; T.at = t; T.show = b; this.act(q, 'give', .26); SND.play('handoff'); b.tg = [x - 2.7, y(1.3), b.spd * .85]; q.tg = [x - 7.4, MID, 5.5]; this.bite(t + .55); }
      else if (T.ph === 1) {
        const d = this.def.find(e => !e.eng && !(e.stun > 0) && this.dist(e, b) < .95); if (d) { T.done = true; T.show = null; this.carrier = b; this.res.k = 'run'; this.passing = false; return this.dead('tackle', d); }
        if (t > T.at + .4) { T.ph = 2; T.show = null; b.tg = null; b.route = [[b.x, y(7)], [x + 11, y(7)]]; b.ri = 0; b.rs = 0; this.tossTo(b, q, .34, () => { T.ready = true; T.at = this.t0; SND.play('handoff'); buzz(12); }); }
      }
    } else if (T.k === 'reverse') {
      if (T.ph === 0 && this.handed && (meet(b, w, 1.6) || t > 1)) {
        T.ph = 1; T.at = t; T.rb0 = b; this.act(b, 'give', .26); SND.play('handoff'); buzz(12); this.rb = this.carrier = w; w.tg = null; w.from = [w.x, w.y]; w.route = [[w.x, y(-3.2)], [x + 1.5, T.y], [Math.min(117, x + 12), T.y]]; w.ri = 0; w.spd = Math.max(w.spd, fieldSpeed(this.O.e(w.p, 'spd'))); w.rs = w.spd * .9; w.cut = .92; this.path = 1; this.hole = T.y; this.gotAt = this.pt; T.ready = true;
        b.tg = [x - 4.6, y(12), b.spd]; this.turned(t, .75, 1.35); this.ui.carrying();
      }
      if (T.ph && t > T.at + .55) { b.tg = null; q.tg = null; T.done = true; }
    } else if (T.k === 'statue') {
      if (T.ph === 0 && t > .5) { T.ph = 1; q.thr = .35; }
      else if (T.ph === 1 && t > .85) { T.ph = 2; b.tg = null; q.tg = null; this.give(); b.route = [[b.x, y(4.6)], [x + 1, T.y], [x + 11, T.y]]; for (const e of this.def) e.delay = 0; this.turned(t, .55, 1.05); }
      else if (T.ph === 2 && this.handed) { T.ready = true; T.done = true; }
    } else if (T.k === 'hbpass') { if (T.ph === 0 && t > .14) { T.ph = 1; this.tossTo(q, b, .42, () => { this.passer(b); b.tg = [x - 5.4, y(12), b.spd * .8]; }); } }
    else if (T.k === 'double') { if (T.ph === 0 && t > .42) { T.ph = 1; q.tg = null; this.tossTo(q, w, .5, () => this.passer(w)); } }
    else if (T.k === 'qbcatch') {
      if (T.ph === 0 && t > .2 && (meet(b, w) || t > 1.05)) { T.ph = 1; this.act(b, 'give', .26); this.passer(w); w.tg = [x - 6.4, y(-5), w.spd * .8]; b.tg = [x - 4.6, y(12), b.spd]; this.bite(t + .3); }
    }
    if (T.ready && !T.d.run && this.t0 > T.at + 1) this.qb.tg = null;
    for (const e of this.ents) if (e.tg && !e.eng && !(e.stun > 0)) this.go(e, e.tg[0], e.tg[1], dt, e.tg[2], 26);
    if (this.passing && !this.qb.tg) { this.qb.vx *= .85; this.qb.vy *= .85; }
  },
  // Somebody else has the ball now. Fooled men go on with what they were doing for a moment: after the first runner, or on a fake pass after the
  // quarterback and back into coverage. The others see it almost at once.
  turned(t, a, b) { for (const e of this.def) { e.flt = t + (e.fool ? rnd(a, b) : rnd(.25, .5)) * clamp(this.D.react, .75, 1.2); e.delay = 0; } },
  fooled(e, dt) {
    const T = this.trk; if (T.k === 'reverse') { const b = T.rb1; return this.go(e, Math.max(b.x + .6, this.los - 5), b.y, dt, e.spd * .92, 20); }
    return e.rush ? this.go(e, T.qb1.x, T.qb1.y, dt, e.spd * .9, 16) : this.go(e, Math.min(e.x + 2, this.los + (e.r === 'LB' ? 7 : 15)), e.y, dt, e.spd * .5, 14);
  },
  drawTrick() {
    const T = this.trk, tip = (P, c, w) => { const [a, b] = P.slice(-2), t = Math.atan2(b[1] - a[1], b[0] - a[0]), z = w > 3 ? 12 : 8; for (const s of [2.4, -2.4]) this.line(b[0], b[1], b[0] + Math.cos(t + s) * z, b[1] + Math.sin(t + s) * z, c, w); }, way = (pts, c, w = 3) => { const P = pts.map(q => [this.sx(Math.min(q[0], 118)), this.sy(q[1])]); for (const [k, o] of [['rgba(6,20,10,.5)', 2], [c, 0]]) for (let i = 1; i < P.length; i++) this.line(P[i - 1][0], P[i - 1][1] + o, P[i][0], P[i][1] + o, k, w); tip(P, c, w); };
    if (!T.d.run) { const skip = T.k === 'double' ? [this.ws, this.rb] : T.k === 'qbcatch' ? [this.ws, this.rb] : [this.rb], main = this.target(); for (const e of [...this.elig, this.qb]) if (e.route && !skip.includes(e)) if (e !== main) way([[e.hx, e.hy], ...e.route], '#cfd3a6'); if (main?.route) way([[main.hx, main.hy], ...main.route], '#ffe14d', 5); }
    for (const p of T.path) way(p, '#7fb2ff');
  },
});

// ---- hooks into the field ----
{ const old = F.thr; F.thr = function (p, a) { return this.trk?.qb0 && p.att[a] === undefined ? TRICK_THROW[a] - (L.college ? 1 : 0) : old.call(this, p, a); }; }
{ const old = F.target; F.target = function () { const T = this.trk; return !T ? old.call(this) : T.d.main ? this.man(T.d.main) : T.k === 'reverse' ? this.ws : null; }; } // whose name is gold
{ const old = F.setup; F.setup = function (...a) { this.clearTrick(); this.plain = null; const r = old.apply(this, a); this.screenOn(); return r; }; }
{ const old = F.reset; F.reset = function (...a) { this.clearTrick(); return old.apply(this, a); }; }
{ const old = F.changePlay; F.changePlay = function () { const T = this.trk || this.play?.scr || this.plain; if (this.st !== 'pre' || !this.calls(this.qb.p)) return old.call(this); if (T) { this.clearTrick(); this.plain = null; } const r = old.call(this); this.screenOn(); return r; }; }
{ const old = F.audible; F.audible = function (e) { if (this.st === 'pre' && e && (this.trk || this.play?.scr && (e.stalk || e === this.man(this.play.main)))) { this.say(e, this.trk ? 'Set for the trick' : 'Set for the screen', '#ff9a8a'); SND.play('no'); return false; } return old.call(this, e); }; }
{ const old = F.canGive; F.canGive = function () { return !this.trk && old.call(this); }; }
{ const old = F.canMove; F.canMove = function () { return !(this.trk && !this.trk.ready) && old.call(this); }; }
{ const old = F.snap; F.snap = function (give) {
  if (!this.ready()) return false; const T = this.trk; if (Game.shown && this.ui === Game) Game.panel(''); const ok = old.call(this, T ? false : give); if (!ok) return ok;
  if (T) this.trickGo(); if (this.play?.scr) { const G = this.G, a = G.scr || (G.scr = [0, 0]); a[G.poss] = Math.min(1.2, a[G.poss] * .8 + .35); } else if (this.G.scr) this.G.scr[this.G.poss] *= .85; return ok;
}; }
{ const old = F.step; F.step = function (dt) { const T = this.trk; if (T && this.st === 'live' && !T.done && !this.scram && !this.ir) { this.trickStep(dt); if (this.st !== 'live') return; } return old.call(this, dt); }; }
{ const old = F.support; F.support = function (e, dt, running) {
  const T = this.trk; if (e.tg && T && !T.done) return; if (T && this.passing && !e.route && e !== this.qb && e.r !== 'OL') { e.vx *= .85; e.vy *= .85; return; }
  if (this.passing && !(this.st === 'live' && running)) {
    if (e.rel && this.t0 > e.rel.t) { if (e.eng) { const d = e.eng; d.eng = e.eng = null; d.imm = .15; d.blk = null; } if (Math.hypot(e.x - e.rel.x, e.y - e.rel.y) > .5) this.go(e, e.rel.x, e.rel.y, dt, e.spd + 1.4, 26); else { e.vx *= .8; e.vy *= .8; } return; }
    if (e.stalk && !(this.st === 'air' && this.ball.tgt === e)) return this.stalkMan(e, dt);
  } return old.call(this, e, dt, running);
}; }
{ const old = F.defend; F.defend = function (e, dt, running) { const T = this.trk; if (T?.d.run && T.ph && running && !this.passing && !e.eng && e.flt > (this.t0 || 0) && this.st === 'live' && !this.ir) return this.fooled(e, dt); return old.call(this, e, dt, running); }; }
// A man who is fooled comes up to stop the run instead of covering.
{ const old = F.cover; F.cover = function (e, dt) {
  const T = this.trk, m = this.play?.scr && this.st === 'live' && e.man; if (m && m === this.man(this.play.main) && m.x < this.los + .3 && !e.jump) return this.go(e, this.los + (e.r === 'LB' ? 2.8 : 4), m.y, dt, e.spd * .9, 16); // nobody follows a screen man behind the line
  if (T && e.flt > (this.t0 || 0) && this.passing) { const h = T.show || (T.toss ? T.toss.b : this.qb), up = this.los + (e.r === 'LB' ? 1.4 : 4.5); return this.go(e, Math.min(e.x, up), e.y + clamp(h.y - e.y, -6, 6) * .8, dt, e.spd * .85, 18); } return old.call(this, e, dt);
}; }
{ const old = F.throwIt; F.throwIt = function (...a) { const T = this.trk; if (T && !T.done) { if (!T.ready || T.d.run) { this.aim = null; return; } T.done = true; for (const e of this.ents) e.tg = null; } return old.apply(this, a); }; }
{ const old = F.scramble; F.scramble = function () { const T = this.trk; if (T && !T.done) { if (!T.ready || T.d.run) return; if (this.passing && this.carrier === this.qb) { T.done = true; for (const e of this.ents) e.tg = null; if (T.qb0) this.qb.spd *= .92; } } return old.call(this); }; }
// A back or receiver caught before he throws was running with it: that is a tackle, not a sack.
{ const old = F.dead; F.dead = function (how, ...a) { const T = this.trk; if (how === 'sack' && T?.qb0 && this.qb !== T.qb0 && this.st !== 'dead') { how = 'tackle'; this.res.k = 'run'; this.passing = false; } return old.call(this, how, ...a); }; }
{ const old = F.drawRoutes; F.drawRoutes = function (who) { return this.trk && !who && this.st === 'pre' ? this.drawTrick() : old.call(this, who); }; }
{ const old = F.drawMan; F.drawMan = function (e, pre) {
  const T = this.trk, c = this.carrier, on = T && !T.done && !this.rp && this.st === 'live' && (T.show || T.toss); if (!on) return old.call(this, e, pre); this.carrier = T.toss ? null : T.show; try { old.call(this, e, pre); } finally { this.carrier = c; }
  const o = T.toss; if (o && o.b === e && o.h) this.drawBall(this.sx(o.x), this.sy(o.y) - Math.round(o.h * PXY));
}; }
// Replays and people watching online see the ball where it is.
const trickHeld = (T, c) => T && !T.done ? T.show || (T.toss ? T.toss.t < T.toss.T * .5 ? T.toss.a : T.toss.b : c) : c;
{ const old = F.film; F.film = function (dt) { const c = this.carrier; this.carrier = trickHeld(this.trk, c); try { return old.call(this, dt); } finally { this.carrier = c; } }; }
{ const old = LV.frame; LV.frame = function (...a) { const c = F.carrier; F.carrier = trickHeld(F.trk, c); try { return old.apply(this, a); } finally { F.carrier = c; } }; }

// ---- the buttons ----
const trickMenu = () => {
  const n = tricksLeft(Game.G), now = F.trk?.k || F.play?.of || F.play?.n, b = (a, d, off) => `<button class="call ${now === (d.k || d.n) ? 'on' : ''}" data-a="${a}|${d.k || d.n}" ${off ? 'disabled' : ''}><h3>${d.t}</h3><small>${d.x}</small></button>`;
  return `<div class="trkp"><div class="trkh"><h3>Trick plays</h3><span>${n ? `${n} left this quarter` : 'None left this quarter'}</span>${F.plain ? btn('trkplain', 'Regular play', 'sm') : ''}${btn('tricks', 'Close', 'sm')}</div><div class="trkg">${TRICKS.map(d => b('trick', d, !n)).join('')}</div><div class="trkh"><h3>Screens</h3><span>As many as you want</span></div><div class="trkg trk4">${SCREENS.filter(d => d.t).map(d => b('screenplay', d)).join('')}</div></div>`;
};
const trickOpen = () => /trkp/.test(Game.shown || ''), trickOk = () => F.on && F.st === 'pre' && !F.ret && !Tut.on && !LV.watching && Game.G && Game.G.poss === Game.mine && !Game.G.over;
{ const old = Game.pre; Game.pre = function () { old.call(this); if (!trickOk()) return; const n = tricksLeft(this.G), a = $('#pre')?.querySelector?.('[data-a=newplay]'); a?.insertAdjacentHTML?.('afterend', `<button data-a="tricks" class="${F.trk ? 'trkon' : ''}" aria-label="Pick a trick play or a screen, ${n} trick plays left this quarter">Tricks <b>${n}</b></button>`); }; }
const trickDone = t => { Game.panel(''); Game.hud(); Game.tip(t || ''); };
Object.assign(Game.act, {
  tricks() { if (trickOpen()) return Game.panel(''); if (trickOk()) Game.panel(trickMenu()); },
  trick(k) { if (trickOk() && F.callTrick(k)) trickDone(F.trk.d.go); }, screenplay(n) { if (trickOk() && F.callScreen(n)) trickDone('Throw it short, right away'); }, trkplain() { if (trickOk() && F.backToPlain()) trickDone(); },
});
{ const old = Game.act.newplay; Game.act.newplay = function () { if (trickOpen()) Game.panel(''); old.call(this); if (trickOk()) Game.tip(''); }; }
addEventListener('keydown', e => { if (e.ctrlKey || e.metaKey || e.altKey || e.repeat || $('#game').hidden || !$('#modal').hidden || !trickOk()) return; const k = e.key.toLowerCase(); if (k === 'k') Game.act.tricks(); else if (trickOpen() && /^[0-9]$/.test(k)) document.querySelectorAll('#panel .trkp .call')[(+k || 10) - 1]?.click(); });
