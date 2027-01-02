// Situations: plays made for a moment (Hail Mary, past the marker, sideline...), a coach who calls for the down and the clock,
// backups in a blowout, and the last minutes of exhibition moments. Loads after everything that touches the field.

// ==== what the moment asks for ====
// Times are seconds on the game clock. k turns a full game's seconds into this game's.
function sitOf(G, two) {
  const s = G.poss, lead = G.sc[s] - G.sc[1 - s], to = two ? 2 : 100 - G.yl, half = G.q === 2 || G.q > 3, end = G.q > 3, k = G.spp / 28, tg = two ? 2 : Math.min(G.tg, to), dn = two ? 1 : G.dn;
  const kick = !two && fgDist(G) <= 62 && fgProb(G.tm[s], fgDist(G), G) >= .2, needTd = end && (lead < -3 || lead < 0 && !kick);
  return { s, lead, to, tg, dn, half, end, kick, two: !!two, t: G.t, tos: G.to[s], needTd, last: half && G.t <= 6, hurry: !two && half && G.t < 180 * k && (G.q === 2 ? lead < 15 : lead <= 0), ahead: !two && end && lead > 0 && G.t < 420 * k, goal: two || to <= 10 };
}

// ==== the plays ====
// Same shape as PLAYS (field.js), but only ever called for the moment they fit. when: is it offered. pick: the coach would call it. r may depend on the moment.
const SIT = [
  { k: 'hail', t: 'Hail Mary', x: 'Everybody deep, throw it up for grabs', go: 'Give them time, then heave it', d: 2, main: 'S', b: 'block',
    when: c => !c.two && c.half && c.to <= 75 && c.to > 18 && c.t <= 25 && (c.end ? c.lead < 0 : !c.kick), pick: c => c.t <= 8 && (c.end ? c.needTd : !c.kick),
    r: () => ({ N: [[14, 0]], F: [[14, 0]], S: [[14, 0]], E: [[14, 0]] }) },
  { k: 'goal', t: 'Goal line pass', x: 'Quick slants, with a man free in the flat', go: 'Look for the flat first, then the slants', d: 0, main: 'S', b: 'arrow',
    when: c => c.goal, pick: c => c.tg > 2,
    r: c => ({ N: [[1, 0], [5, 5]], F: [[1, 0], [5, 5]], S: [[Math.min(2, c.to), 0], [Math.min(2, c.to), -6]], E: [[Math.min(6, c.to + 2), 0], [Math.min(6, c.to + 2), -5]] }) },
  { k: 'dive', t: 'Power run', x: 'Straight ahead for the yard you need', go: 'Tap the blue circle to hand off', d: 0, main: 'E', b: 'arrow', run: 'dive',
    when: c => c.tg <= 3 && !(c.last && c.needTd && c.to > 5), pick: c => c.tg <= 2,
    r: () => ({ N: [[2, 0], [7, 6]], F: [[2, 0], [7, 6]], S: [[4, 0], [4, -4]], E: [[3, 0], [3, 5]] }) },
  { k: 'sticks', t: 'Past the marker', x: 'Four routes that break beyond the line to gain', go: 'All routes pass the marker', d: 1, main: 'E', b: 'arrow',
    when: c => !c.goal && (c.dn >= 3 && c.tg > 2 || c.dn === 2 && c.tg >= 12) && c.tg <= 25, pick: c => c.dn >= 3,
    r: c => { const n = Math.round(c.tg + 1.5); return { N: [[n, 0], [n, 7]], F: [[n + 2, 0], [n + 2, 8]], S: [[n, 0], [n, -5]], E: [[n, 0], [n, 5]] }; } },
  { k: 'side', t: 'Sideline', x: 'Routes that end out of bounds and stop the clock', go: 'Throw outside. Out of bounds stops the clock', d: 1, main: 'S', b: 'arrow',
    when: c => c.hurry && !c.goal, pick: c => c.tos < 2,
    r: () => ({ N: [[13, 0]], F: [[13, 0]], S: [[8, 0], [8, -8]], E: [[6, 0], [6, -11]] }) },
  { k: 'chunk', t: 'Big gain', x: '15 yards at once over the middle', go: 'Wait for the cuts behind the linebackers', d: 2, main: 'F', b: 'out',
    when: c => c.hurry && c.to > 25 && c.t > 6, pick: c => c.tos > 1,
    r: () => ({ N: [[13, 0]], F: [[14, 0], [14, 9]], S: [[4, 0], [4, -5]], E: [[16, 0], [16, 5]] }) },
  { k: 'milk', t: 'Run out the clock', x: 'Let the play clock wind down, then run inside', go: 'Hand off and stay in bounds', d: 0, main: 'E', b: 'arrow', run: 'inside',
    when: c => c.ahead && c.t > 20, pick: () => true,
    r: () => ({ N: [[2, 0], [7, 6]], F: [[2, 0], [7, 6]], S: [[4, 0], [4, -4]], E: [[5, 0], [5, 5]] }) },
];
BACKS.block = [[0, .6], [.8, .6]]; // stays home and helps the line
const SIT_OFTEN = .55; // how often the coach calls the play made for the moment instead of one from the playbook
const SIT_MILK = 6; // seconds more that run off when you let the clock wind down
// Which ones fit now, the coach's choice first.
const sitList = (G, two) => { const c = sitOf(G, two); return SIT.filter(p => p.when(c)).sort((a, b) => b.pick(c) - a.pick(c)); };
const sitBest = (G, two) => { const c = sitOf(G, two); return SIT.find(p => p.when(c) && p.pick(c)); };
// A spike costs a down and gives back most of the time that ran off.
const canSpike = G => F.st === 'pre' && !F.two && G.dn < 4 && G.ro > 2 && sitOf(G).hurry && G.t > 1;

const HAIL = { range: 72, out: 3.6, odds: [.33, .24, .19, .15, .12] }; // the longest heave, how far from the ball a man still counts, and the chance to win the jump ball by difficulty
Object.assign(F, {
  callSit(k, free) {
    const d = SIT.find(q => q.k === k), G = this.G; if (!this.canPick() || !d) return false; const c = sitOf(G, this.two); if (!free && !d.when(c)) return false;
    this.swapPlay({ n: 'sit-' + k, sit: k, label: d.t, d: d.d, main: d.main, r: { ...d.r(c), R: BACKS[d.b] }, back: d.b, run: d.run || 'inside' });
    if (k === 'hail') this.hailOn(); if (k === 'milk' && G.ro > 0 && !G.milk) { const n = Math.min(SIT_MILK, Math.max(0, G.t - 1)); tick(G, n); G.ro += n; G.milk = 1; Game.hud(); }
    this.say(this.qb, d.t); return true;
  },
  // Everybody knows what is coming: three men rush, the rest drop toward the end zone.
  hailOn() {
    const L0 = this.los, deep = Math.min(113, L0 + 52); this.hail = { was: this.def.map(e => [e, { ...e }]) }; for (const e of this.def) { e.jump = null; e.spy = 0; e.bracket = null; }
    const db = this.def.filter(e => e.r === 'DB'), lb = this.def.filter(e => e.r === 'LB'), dl = this.def.filter(e => e.r === 'DL'); this.box = 0; this.stack = 0;
    db.sort((a, b) => a.hy - b.hy).forEach((e, i) => { e.rush = 0; e.man = null; e.zone = { x: deep, y: W * (i + .5) / db.length, r: 9 }; e.x = e.hx = Math.min(114, Math.max(e.hx, L0 + 17)); });
    lb.forEach((e, i) => { e.rush = 0; e.man = null; e.zone = { x: Math.min(108, L0 + (i === 1 ? 30 : 15)), y: W * (i + .5) / lb.length, r: 9 }; }); if (dl[0]) { dl[0].rush = 0; dl[0].man = null; dl[0].zone = { x: L0 + 9, y: MID, r: 8 }; }
  },
  hailOff() { const h = this.hail; this.hail = null; if (h && this.st === 'pre') for (const [e, o] of h.was) Object.assign(e, { x: o.x, hx: o.hx, rush: o.rush, man: o.man, zone: o.zone, jump: o.jump, spy: o.spy, bracket: o.bracket }); },
  // It comes down in a crowd. More of yours there, taller men and better hands help; every defender who got there hurts.
  hailDown() {
    const b = this.ball, near = e => Math.hypot(e.x - b.tx, e.y - b.ty), up = (a, r = HAIL.out) => a.filter(e => !(e.stun > 0) && !e.eng && near(e) < r).sort((p, q) => near(p) - near(q)), us = up(this.elig), them = up(this.def); this.res.air = b.tx - this.los; this.nearD = them[0] || null;
    if (b.tx >= 120 || b.ty <= 0 || b.ty >= W) return this.incomplete('Out of bounds'); if (!us.length) return them[0] && chance(.3) ? this.pick(them[0]) : this.incomplete('Nobody there');
    const tall = e => grab(this.O, e.p) + ((e.p.ht || 73) - 73) * .12, best = [...us].sort((p, q) => tall(q) - near(q) * .5 - tall(p) + near(p) * .5)[0], hawk = them.length ? avg(them, e => this.hawk(e)) : 0;
    const p = them.length ? clamp(HAIL.odds[clamp(Math.round(dLv()), 0, 4)] + .05 * (us.length - 1) - .05 * (them.length - 2) + (tall(best) - 6) * .03 - (hawk - 5.5) * .015, .05, .5) : .85;
    if (chance(p)) { const tip = them.length > 1 && chance(.35); best.x = clamp(b.tx, 11, 119); best.y = clamp(b.ty, .8, W - .8); b.tgt = best; b.up = 1; this.res.catchStyle = tip ? 'tipped' : 'high point'; this.wonAt = this.pt; this.caught(best); if (this.st === 'dead' && this.how === 'td') this.msg = { t: tip ? 'Tipped and caught! Touchdown!' : 'Hail Mary! Touchdown!', big: 1 }; return; }
    if (them.length && chance(.25)) return this.pick(them[0]); this.res.pbu = them[0]?.p; this.incomplete(them.length ? 'Knocked down' : 'Dropped');
  },
});
{ const old = F.setup; F.setup = function (...a) { this.hail = null; return old.apply(this, a); }; }
{ const old = F.reset; F.reset = function (...a) { this.hail = null; return old.apply(this, a); }; }
{ const old = F.swapPlay; F.swapPlay = function (p) { this.hailOff(); return old.call(this, p); }; }
{ const old = F.backToPlain; F.backToPlain = function () { if (this.canPick() && this.plain) this.hailOff(); return old.call(this); }; }
{ const old = F.changePlay; F.changePlay = function () { const r = old.call(this); if (r) { this.plain = null; this.hailOff(); } return r; }; }
{ const old = F.maxArm; F.maxArm = function () { const m = old.call(this); return this.hail ? Math.max(m, Math.min(HAIL.range, m * .6 + 36)) : m; }; } // he steps into it with everything he has
{ const old = F.throwIt; F.throwIt = function (tx, ty, ...a) {
  const q = this.qb, m = this.maxArm(); old.call(this, tx, ty, ...a); const b = this.ball; if (!this.hail || this.st !== 'air' || !b || b.d < 30) return; const d = Math.hypot(tx - q.x, ty - q.y), k = Math.min(1, m / d), sd = 1.5 * aimMiss(this.thr(q.p, 'acc')) * (this.res.press ? 1.5 : 1);
  b.tx = clamp(q.x + (tx - q.x) * k + gauss(0, sd), 11, 121); b.ty = clamp(q.y + (ty - q.y) * k + gauss(0, sd * .8), 0, W); b.slide = null; const due = this.elig.filter(e => e.route && e !== this.rb && !(e.stun > 0)).map(e => Math.hypot(e.x - b.tx, e.y - b.ty) / (e.spd * 1.08)).sort((p, n) => p - n)[1] || 0; b.T = clamp(due, b.T * 1.1, 4.8); b.peak *= 1.15; // high enough for two of them to get under it
  b.read = .2; b.gx = b.tx; b.gy = b.ty; b.hail = 1;
}; }
{ const old = F.flight; F.flight = function (dt) {
  const b = this.ball; if (!b?.hail) return old.call(this, dt); b.t += dt; const k = Math.min(1, b.t / b.T); b.x = b.sx + (b.tx - b.sx) * k; b.y = b.sy + (b.ty - b.sy) * k; b.h = this.lift(k); if (k >= 1) this.hailDown();
}; }
{ const old = F.support; F.support = function (e, dt, running) { // every receiver goes where it comes down
  const b = this.ball; if (this.st === 'air' && b?.hail && e.route && e !== this.rb && !(e.stun > 0)) { const i = this.elig.indexOf(e); return this.go(e, clamp(b.tx + [-.4, 1, -1.2, 0, .6][i], 1, 119), clamp(b.ty + [-.9, .7, .9, 0, -.3][i], .5, W - .5), dt, e.spd * 1.08, 24); } return old.call(this, e, dt, running);
}; }
{ const old = F.defend; F.defend = function (e, dt, running) { // so do the three nearest defensive backs
  const b = this.ball; if (this.st !== 'air' || !b?.hail || e.r !== 'DB' || e.stun > 0 || e.eng) return old.call(this, e, dt, running); b.dbs ||= this.def.filter(q => q.r === 'DB').sort((p, q) => Math.hypot(p.x - b.tx, p.y - b.ty) - Math.hypot(q.x - b.tx, q.y - b.ty)).slice(0, 3);
  const i = b.dbs.indexOf(e); return i < 0 ? old.call(this, e, dt, running) : this.go(e, clamp(b.tx + [.5, -.9, .9][i], 1, 119), clamp(b.ty + [.3, 1, -1.1][i], .5, W - .5), dt, e.spd, 24);
}; }
{ const old = F.engage; F.engage = function (dt, running) { // seven men block three
  if (!this.hail || !this.passing) return old.call(this, dt, running); const D = this.D; this.D = { ...D, hold: D.hold * 3.2 }; try { return old.call(this, dt, running); } finally { this.D = D; }
}; }

// ==== the coach's own calls ====
// How deep a route is when it settles, and whether it ends toward the sideline.
const sitDeep = r => Math.max(...r.map(q => q[0])), sitOut = r => r.at(-1)[1] < -2, sitMen = p => ['N', 'F', 'S', 'E'].map(k => p.r[k]).filter(Boolean);
// How much more often a play is called for this down, this clock, what worked today and what the defense keeps showing.
function sitWeight(f, p, two) {
  const G = f.G; if (G.tut) return 1; const c = f.sitC && f.sitC.key === [G.plays, G.t, !!two].join() ? f.sitC : f.sitC = Object.assign(sitOf(G, two), { key: [G.plays, G.t, !!two].join(), h: defTendencies(G) }), men = sitMen(p); let w = 1;
  if (!c.goal && c.dn >= 3 && c.tg > 2) { const n = men.filter(r => sitDeep(r) >= c.tg).length; w *= [.04, .3, 1, 2, 2.6][n]; if (p.scr && c.tg > 6) w *= .4; }
  if (!c.goal && c.dn === 2 && c.tg <= 3 && p.d === 2) w *= 1.6; // a free shot downfield
  if (c.goal) w *= 1 + .25 * men.filter(r => r.length > 1 && sitDeep(r) <= c.to + 7).length;
  if (c.hurry && c.tos < 2) { const n = men.filter(sitOut).length; w *= .45 + .6 * n; if (p.scr) w *= .5; }
  if (c.hurry && c.t < 25 && c.to > 30 && p.d === 0) w *= .4;
  if (c.ahead) w *= [2, 1, .2][p.d];
  const day = G.sitDay?.[G.poss]?.[p.n]; if (day) w *= clamp(1 + (day.y / day.n - 5) * .06 * Math.min(1, day.n / 2), .5, 1.6);
  if (c.h.strength) w *= 1 + Math.min(.5, c.h.strength * .5) * (c.h.run > .55 && p.d ? 1 : c.h.deep > .4 && p.d === 0 ? 1 : c.h.short > .6 && p.d === 2 ? .8 : 0);
  // "New play" is called at the line, so it can go at what the defense shows: two deep men, a loaded box or a man creeping up.
  if (f.look) { const k = f.look; w *= k === 'deep' ? [1.5, 1.3, .5][p.d] : k === 'box' ? [.9, 1.3, 1.7][p.d] : k === 'blitz' ? [1.8, .8, .5][p.d] : 1; }
  return w;
}
{ const old = F.changePlay; F.changePlay = function () {
  if (this.st === 'pre' && this.def?.length && !this.G.tut) { const back = this.def.filter(e => e.r === 'DB' && e.x > this.los + 11.5).length; this.look = this.def.some(e => e.r === 'LB' && e.x < this.los + 3.1) && this.gl < .3 ? 'blitz' : back > 1 ? 'deep' : this.box ? 'box' : ''; }
  try { return old.call(this); } finally { this.look = ''; }
}; }
// On third and fourth down the man in gold is one who gets past the marker. Late in a game the run goes where the clock wants it.
{ const old = F.autoPlay; F.autoPlay = function (two, ok) {
  const p = old.call(this, two, ok), G = this.G; if (G.tut || typeof Prac !== 'undefined' && Prac.on) return p; const c = sitOf(G, two);
  if (!c.goal && c.dn >= 3 && c.tg > 2 && !p.scr) { const k = p.main || TARGET[p.n], far = q => p.r[q] && q !== 'R' ? sitDeep(p.r[q]) : 0; if (far(k) < c.tg) { const m = ['N', 'F', 'S', 'E'].filter(q => far(q) >= c.tg).sort((a, b) => far(a) - far(b))[0]; if (m) p.main = m; } }
  if (c.ahead) p.run = pick(['inside', 'inside', 'tackle', 'dive']); else if (c.hurry && !c.goal && c.tos < 2) p.run = pick(['sweep', 'stretch']); return p;
}; }
{ const old = F.finish; F.finish = function () { // what each play has done today
  const G = this.G, n = this.play?.n, r = this.res; if (n && !this.ret && !G.tut && !this.two && r?.k && !this.gave) { const a = (G.sitDay ||= [{}, {}])[G.poss], d = a[n] ||= { n: 0, y: 0 }; d.n++; d.y += r.k === 'int' ? -15 : r.y || 0; } G.milk = 0; return old.call(this);
}; }
// With time for one play and only a touchdown to win, he calls the Hail Mary himself. "Regular play" in the list takes it back.
{ const old = Game.line; Game.line = function (two) {
  const r = old.call(this, two), G = this.G; G.milk = 0; if (!sitOk()) return r; const ch = BS.cx?.ch, first = R23.ex && ch?.at && !BS.cx.called ? SIT_FIRST[ch.id] : ''; if (BS.cx) BS.cx.called = 1; const d = first ? SIT.find(q => q.k === first) : sitBest(G, two);
  if (d && (first || d.k === 'hail' || !G.tut && F.play?.sit !== d.k && chance(SIT_OFTEN)) && F.callSit(d.k, 1)) { this.pre(); this.tip(d.t + '. ' + d.go); } return r;
}; }

// ---- the button and the list ----
const sitOk = () => F.on && F.st === 'pre' && !F.ret && !Tut.on && !LV.watching && !(typeof Prac !== 'undefined' && Prac.on) && !!Game.G && Game.G.poss === Game.mine && !Game.G.over;
const sitOpen = () => /sitp/.test(Game.shown || '');
function sitMenu() {
  const G = Game.G, c = sitOf(G, F.two), best = sitBest(G, F.two)?.k, on = F.play?.sit, a = sitList(G, F.two), b = (act, t, x, cls, tag) => `<button class="call ${cls}" data-a="${act}"><h3>${t}</h3><small>${x}</small>${tag ? '<em>Coach\'s pick</em>' : ''}</button>`;
  return `<div class="trkp sitp"><div class="trkh"><h3>Situation plays</h3><span>${esc(sitWords(c, G))}</span>${F.plain ? btn('sitplain', 'Regular play', 'sm') : ''}${btn('sits', 'Close', 'sm')}</div><div class="trkg trk4">${a.map(d => b('sit|' + d.k, d.t, d.x, on === d.k ? 'on' : '', d.k === best)).join('')}${canSpike(G) ? b('spike', 'Spike it', 'Stops the clock, costs a down', '') : ''}</div></div>`;
}
function sitWords(c, G) { return c.two ? 'Two-point try' : `${['', '1st', '2nd', '3rd', '4th'][c.dn]} and ${c.to <= G.tg + .05 ? 'goal' : Math.max(1, Math.round(c.tg))}${c.half && c.t < 130 * G.spp / 28 ? `, ${clockStr(G)} left` : ''}`; }
{ const old = Game.pre; Game.pre = function () {
  old.call(this); if (!sitOk()) return; const n = sitList(this.G, F.two).length + canSpike(this.G); if (!n) return; const at = $('#pre')?.querySelector?.('[data-a=tricks]') || $('#pre')?.querySelector?.('[data-a=newplay]');
  at?.insertAdjacentHTML?.('afterend', `<button data-a="sits" class="sitb ${F.play?.sit ? 'trkon' : ''}" aria-label="Plays for this situation, ${n} to choose from">Situation <b>${n}</b></button>`);
}; }
// ---- changing your mind on 4th down: after "Go for it" you can still punt or kick, until the snap ----
// Only when you made the call yourself. The play you were shown is kept, so going back for it is not a free "New play".
const fourthKey = () => [Game.G.h, Game.G.a, Game.G.q, Game.G.plays].join();
const fourthMine = () => !!Game.G && Game.G.dn === 4 && Game.G.poss === Game.mine && !Game.G.over && !Tut.on && !LV.watching && Game.went4 === fourthKey();
{ const old = Game.pre; Game.pre = function () {
  old.call(this); if (!fourthMine() || F.st !== 'pre' || F.ret || F.two) return;
  $('#pre')?.insertAdjacentHTML?.('afterbegin', `<button data-a="back4" aria-label="Change your mind and kick instead">${this.G.yl >= 75 ? 'Kick instead' : 'Punt / kick'}</button>`);
}; }
{ const old = Game.act.go4; Game.act.go4 = function () {
  const G = Game.G, again = Game.held4 === fourthKey(); Game.went4 = fourthKey(); Game.held4 = '';
  if (!again || F.st !== 'idle') return old.apply(this, arguments);
  Game.paid = 0; F.st = 'pre'; Game.panel(''); Game.tip(''); Game.hud();
}; }
Game.act.back4 = () => {
  if (!fourthMine() || F.st !== 'pre') return; Game.held4 = fourthKey(); F.st = 'idle'; Game.paid = 1; Game.tip(''); Game.panel(''); Game.hud(); Game.fourthCalls();
};

const sitDone = t => { Game.panel(''); Game.hud(); Game.tip(t || ''); };
Object.assign(Game.act, {
  sits() { if (sitOpen()) return Game.panel(''); if (sitOk()) Game.panel(sitMenu()); },
  sit(k) { if (sitOk() && F.callSit(k)) sitDone(SIT.find(q => q.k === k).go); }, sitplain() { if (sitOk() && F.backToPlain()) sitDone(); },
  spike() {
    const G = Game.G; if (!sitOk() || !canSpike(G)) return; const back = Math.max(0, G.ro - 2); tick(G, -back); G.ro = 0; tick(G, Math.min(1, Math.max(0, G.t - .5))); G.dn++; G.drive.n++; G.plays++; rec(G, F.qb.p, 'pa'); G.tot[G.poss].n++; say(G, `${nm(F.qb.p)} spikes it to stop the clock`); SND.play('throw'); toast('Spiked. The clock stops.'); G.running = false; G.runoff = 0; Game.rollEnd(); Game.panel(''); F.st = 'idle'; F.reset();
  },
});
{ const old = Game.act.tricks; Game.act.tricks = function () { if (sitOpen()) Game.panel(''); return old.call(this); }; const np = Game.act.newplay; Game.act.newplay = function () { if (sitOpen()) Game.panel(''); return np.call(this); }; }
addEventListener('keydown', e => { if (e.ctrlKey || e.metaKey || e.altKey || e.repeat || $('#game').hidden || !$('#modal').hidden || !sitOk()) return; const k = e.key.toLowerCase(); if (k === 'c') Game.act.sits(); else if (sitOpen() && /^[1-9]$/.test(k)) document.querySelectorAll('#panel .sitp .call')[+k - 1]?.click(); });

// ---- the computer heaves it too ----
// In a game you play, their last snap of a half goes to the end zone when a kick does not help.
{ const old = simStep; simStep = function (G) {
  if (!(G.played && G.my >= 0 && G.poss !== G.my && G.phase === 'play' && !G.drive?.kr && !G.pend && !G.over && G.t <= 6 && G.dn < 5)) return old(G);
  const c = sitOf(G); if (!c.half || c.to > 68 || c.to < 20 || (c.end ? !c.needTd : c.kick || G.yl < 35)) return old(G);
  const o = G.tm[G.poss], D = G.tm[1 - G.poss], q = o.lu.QB[0], tgt = pick([...o.lu.WR, o.lu.TE[0]]), cov = pick(D.lu.DB), x = Math.random(), p = clamp(.055 + (o.e(q, 'arm') - 6.5) * .01 + (grab(o, tgt) - D.e(cov, 'cov')) * .01, .03, .15), d = { k: x < p ? 'pass' : x < p + .2 ? 'int' : 'inc', tgt, cov, y: 0, air: c.to, secs: Math.max(1, Math.ceil(G.t)) };
  if (d.k === 'pass') { d.y = c.to; d.td = true; d.yac = 0; } if (d.k === 'int') { d.by = cov; d.y = c.to; d.ret = 0; } if (d.k === 'inc') d.pbu = cov;
  const a = G.yl; statPlay(G, d); G.lp = { k: d.k, a, b: a + c.to }; const s = say(G, `${nm(q)} heaves a Hail Mary, ${d.td ? `and ${nm(tgt)} comes down with it, touchdown!` : d.k === 'int' ? `picked off by ${nm(cov)}` : `knocked down by ${nm(cov)}`}`, 1); applyPlay(G, d); G.log.at(-1).sc = [...G.sc]; return s;
}; }

// ==== backups in a blowout ====
// G.bench[i]: the men who are done for the day on side i, or 0. Every time a side is built again (an injury, a reload, a new scheme) they stay out:
// while side() runs they count as resting and the whole bench counts as active. Nothing on the players changes.
const BENCH_AT = 21; let BENCH = null;
const benchGap = G => Math.abs(G.sc[0] - G.sc[1]), benchRole = () => !!R23.ex || v2Franchise() && !L.collegeCareer || v2HeadOnField();
const benchCan = (G, i) => !!G && !G.over && !G.tut && !allStarTeam(G.h) && benchRole() && !LV.watching && (!!G.bench?.[i] || G.q >= 3 && benchGap(G) >= BENCH_AT);
const benchWith = (G, f) => { const was = BENCH; BENCH = G?.bench ? { [G.h]: G.bench[0], [G.a]: G.bench[1] } : null; try { return f(); } finally { BENCH = was; } };
{ const old = side; side = function (tid, ...a) {
  const out = BENCH?.[tid]; if (!out) return old(tid, ...a); const keep = [], set = (p, k, v) => { keep.push([p, k, k in p, p[k]]); p[k] = v; };
  for (const p of roster(tid)) if (p.res && !p.nflPractice && !onIR(p)) set(p, 'res', false); for (const id of out) { const p = P(id); if (p) set(p, 'rest', 1); }
  try { return old(tid, ...a); } finally { for (const [p, k, had, v] of keep.reverse()) if (had) p[k] = v; else delete p[k]; }
}; }
{ const old = subOut; subOut = function (G, i) { return benchWith(G, () => old(G, i)); }; }
{ const old = Game.resume; Game.resume = function (why) { return benchWith(L.live, () => old.call(this, why)); }; }
{ const old = lvLoad; lvLoad = function (raw) { return benchWith(JSON.parse(raw), () => old(raw)); }; }
{ const old = ACT.v2def; ACT.v2def = function (n) { return benchWith(Game.G, () => old(n)); }; }
function benchSet(G, i, on) {
  const s = G.tm[i], b = G.bench ||= [0, 0]; if (on) { b[i] = POS.filter(k => k !== 'K').flatMap(k => s.lu[k]).filter(p => !p.rand).map(p => p.id); for (const id of b[i]) G.box[id] ||= {}; } else b[i] = 0; // the empty line keeps the starters' game played
  subOut(G, i); say(G, `${tname(s.tid)} ${does(s.tid, on ? 'send' : 'put')} ${on ? 'in the backups' : 'the starters back in'}`);
}
// Somebody who sat the rest of the game out is half as tired as after a full one.
{ const old = wear; wear = function (G) { old(G); for (const i of [0, 1]) for (const id of G.bench?.[i] || []) { const p = P(id); if (p && !POS.some(k => G.tm[i].lu[k].includes(p))) p.cond = clamp(p.cond - rnd(3, 6) * (1.4 - (p.att.sta ?? 5) * .07), 30, 100); } }; }
Game.act.bench = function () {
  const G = Game.G, i = Game.mine; if (!benchCan(G, i)) return; if (['live', 'air', 'kick', 'dead'].includes(F.st) || F.rp || F.ret) return nope('Wait for the play to end.'); const on = !G.bench?.[i]; benchSet(G, i, on);
  const line = F.st === 'pre' && G.poss === i, two = F.two; closeModal(); if (line) { const ro = G.ro; F.setup(F.autoPlay(two), two); G.ro = ro; } else if (G.poss !== i && F.st === 'idle') Game.oppDraw(); Game.hud(); Game.keep(); toast(on ? 'The backups are in' : 'The starters are back in');
};
{ const old = Game.act.menu; Game.act.menu = function (...a) {
  old.apply(this, a); const G = Game.G; if (Tut.on || typeof Prac !== 'undefined' && Prac.on || !benchCan(G, Game.mine)) return; const on = G.bench?.[Game.mine];
  ($('#sheet .gmn [data-a=close]') || $('#sheet .gmn')?.firstElementChild)?.insertAdjacentHTML?.('afterend', btn('bench', on ? 'Put the starters back in' : 'Put in all the backups'));
}; }

// ==== exhibition moments ====
// The first call of a famous finish, when the moment is known for it.
const SIT_FIRST = { nhail: 'hail', nmotown: 'hail', cmiracle: 'hail', cflutie: 'hail', chail: 'hail', c431: 'hail', nbutler: 'goal', nphilly: 'goal', ngoal: 'goal', cgoal: 'goal', ctwo: 'goal', nimmac: 'sticks', cboise: 'sticks', cprayer: 'sticks', nminn: 'side', ccrab: 'side', n0to: 'side', c0to: 'side', n13: 'chunk', nfgr: 'chunk', cwalk: 'chunk' };
// What you need right now, in a few words. Empty when there is nothing pressing.
function bsNeed(G, m) {
  if (G.over || G.phase !== 'play' || R23.ex?.local) return ''; const d = G.sc[m] - G.sc[1 - m], end = G.q > 3, k = G.spp / 28; if (!end || G.t > 300 * k && !BS.cx?.ch?.at) return '';
  if (G.poss !== m) return d > 0 ? d > 8 ? '' : 'One stop wins it' : 'Get the ball back'; if (G.q > 4 && G.otp < 1 && !d) return 'Score first'; if (d > 0) return 'Run out the clock'; const c = sitOf(G), last = G.t <= 6 ? 'Last play. ' : '';
  return last + (d <= -17 ? 'Three scores needed' : d < -8 ? 'Two scores needed' : d === -8 ? 'Touchdown and two to tie' : d === -7 ? 'Touchdown and the kick to tie' : d < -3 || last && !c.kick && d < 0 ? 'Only a touchdown will do' : d === -3 ? c.kick ? `A ${fgDist(G)} yard kick ties it` : 'A field goal ties it' : c.kick ? `A ${fgDist(G)} yard kick wins it` : 'A field goal wins it');
}
const bsTight = G => !!R23.ex && !LV.on && !!G?.bs && G.q > 3 && G.sc[F.mine] - G.sc[1 - F.mine] <= 0 && G.sc[F.mine] - G.sc[1 - F.mine] >= -8;
{ const old = Game.hud; Game.hud = function () { old.call(this); const G = this.G, b = $('#sb .bs-badge'); if (!b || !R23.ex || Tut.on || LV.on) return; const t = bsNeed(G, this.mine); if (t) b.insertAdjacentHTML?.('beforeend', `<em>${esc(t)}</em>`); }; }
// The moment is set up over the field: what it is, and what the board says.
function bsOpen(ch) {
  const box = $('#fieldbox'); if (!box?.insertAdjacentHTML) return; $('#fieldbox .bs-open')?.remove?.(); const S = BS.cx.S; box.insertAdjacentHTML('beforeend', `<div class="bs-open" style="--a:${S.c[0]};--b:${S.c[1]}"><small>${esc(S.big)}</small><b>${esc(ch.n)}</b><span>${esc(bsSituation(ch))}</span></div>`); SND.play('bsdrums');
  setTimeout(() => $('#fieldbox .bs-open')?.remove?.(), 3200);
}
{ const old = Game.start; Game.start = function (g, restore) { $('#fieldbox .bs-open')?.remove?.(); const r = old.call(this, g, restore), c = BS.cx; if (R23.ex && c?.ch?.at && !restore) { $('#toast').classList?.remove?.('show'); bsOpen(c.ch); } return r; }; }
SFX.bsheart = s => { for (const t of [0, .24, 1, 1.24]) s.noise(.12, .26, 90, t, .004, 45, 'lowpass'); };
// The last snaps: the crowd is up, a heartbeat before the snap, and a deciding throw hangs in the air.
{ const old = F.setup; F.setup = function (...a) { const r = old.apply(this, a); if (bsTight(this.G) && this.G.poss === this.mine && (this.G.t <= 15 || this.two)) { this.hype = 1; SND.play('bsheart'); } return r; }; }
{ const old = F.update; F.update = function (dt) { const b = this.ball, G = this.G; if (this.st === 'air' && b && !LV.on && !this.rp && POL.prefs.motion && (b.hail || bsTight(G) && (G.t <= 8 || this.two) && b.d > 12) && b.t / b.T > .55) dt *= .45; return old.call(this, dt); }; }
// Trying again is one press, straight back to the snap.
ACT.bsagain = () => { const b = BS.last; if (!b?.ch || !R23.ex) return; ACT.bsretry(); if (BS.cx && !BS.cx.on) ACT.bskick(); };
{ const old = Game.act.menu; Game.act.menu = function (...a) { old.apply(this, a); if (R23.ex && BS.cx?.ch?.at && !LV.on) ($('#sheet .gmn [data-a=close]') || $('#sheet .gmn')?.firstElementChild)?.insertAdjacentHTML?.('afterend', polBtn('bsagain', 'Start this moment over')); }; }
{ const old = bsFinale; bsFinale = function () { const h = old(); return BS.res?.ch?.at ? h.replace('data-a="bsretry"', 'data-a="bsagain"') : h; }; }
