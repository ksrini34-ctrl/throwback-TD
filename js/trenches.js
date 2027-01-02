// On-field play and the trenches (4.4.0): tight flats, a coordinator who goes back to what works, punishing one-sided play, weak spots, pressure
// and more happening up front. Loads after everything that touches the field and the sim.

// ==== one-sided play ====
// The other half of noRun: hardly ever throwing. 0 at 40% passes or better, up to 1 at 20% or less. A lead late in the game may be run out.
{ const old = defNote; defNote = function (G, k, ...a) { old(G, k, ...a); const h = G.tut ? null : G.defHab?.[G.poss]; if (!h) return; if (h.passes === undefined) h.passes = Math.max(0, h.n - (h.runs || 0) - (k === 'r' ? 0 : 1)); if (k !== 'r') h.passes++; }; }
function noPass(G) {
  const h = G.tut ? null : G.defHab?.[G.poss]; if (!h || h.n < 7 || h.passes === undefined) return 0; if (G.q >= 4 && G.sc[G.poss] > G.sc[1 - G.poss]) return 0;
  return clamp((.4 - h.passes / h.n) / .2, 0, 1) * Math.min(1, (h.n - 6) / 5);
}
// One man getting the ball over and over, by throws and carries together: 0 up to 38% of them, 1 from 60%.
function spamOf(G, p) {
  const s = G.tut || p.pos === 'QB' ? null : G.box?.[p.id]; if (!s) return 0; const u = G.tm[G.poss].lu, mine = (s.tg || 0) + (s.ra || 0);
  const all = sum(u.QB, q => (G.box[q.id]?.pa || 0) + (G.box[q.id]?.ra || 0)) + sum([...u.RB, ...u.WR], q => G.box[q.id]?.ra || 0);
  return mine < 6 || all < 12 ? 0 : clamp((mine / all - .38) / .22, 0, 1) * Math.max(.7, dAt(HEAT));
}
{ const old = heatOf; heatOf = function (G, p) { return Math.min(1, Math.max(old(G, p), spamOf(G, p))); }; }
{ const old = runnerHeat; runnerHeat = function (G, p) { return Math.min(1, Math.max(old(G, p), spamOf(G, p))); }; }
{ const old = F.sitOn; F.sitOn = function () {
  old.call(this); const G = this.G, u = this.noPass || 0;
  if (u) for (const e of this.def) { e.spd *= 1 + .035 * u; e.tk += u; if (e.r !== 'OL') e.rn = (e.rn || 5) + 1.2 * u; }
  if (u > .5 && !G.saidPass) { G.saidPass = 1; say(G, 'No passing game: the defense is crowding the line'); }
  if (this.hot && spamOf(G, this.hot.p) > .4) for (const e of this.def) { if (e.man === this.hot || e.dbl === this.hot) { e.ck = (e.ck || 0) + .6; e.tk += 1.5; } }
}; }

// ==== the flats ====
// A back out wide, or anybody hanging short near the sideline, gets a man on top of him on every difficulty.
const inFlat = (f, o) => !!o && o !== f.qb && o.x < f.los + 6 && f.t0 > (o === f.rb ? .15 : .8) && Math.abs(o.y - MID) > (o === f.rb ? 4 : 8);
// Who has each man out there: his own man in man coverage, otherwise the nearest linebacker or back playing zone underneath.
function flatMen(f) {
  if (f.flAt === f.pt && f.fl) return f.fl; const m = f.fl = new Map(); f.flAt = f.pt;
  for (const o of f.elig) {
    if (!inFlat(f, o)) continue; let d = f.def.find(e => e.man === o && !e.rush);
    if (!d) d = f.def.filter(e => e.zone && !e.rush && !e.spy && !e.dbl && !m.has(e) && e.zone.x <= f.los + 13).sort((a, b) => f.dist(a, o) - f.dist(b, o))[0];
    if (d) m.set(d, o);
  }
  return m;
}
{ const old = F.cover; F.cover = function (e, dt) {
  const m = this.passing && !this.G.tut && !e.rush && !e.spy ? flatMen(this).get(e) : null; if (!m) return old.call(this, e, dt);
  e.last = m; const [x, y] = m.route && !(m === this.rb && m.x < this.los - 3) ? this.where(m, .5) : [m.x + m.vx * .4, m.y + m.vy * .4];
  return this.match(e, Math.max(x + .4, this.los - .5), clamp(y, 1, W - 1), m.vx, m.vy, dt, Math.max(e.spd * 1.17, m.spd * .98), 30); // and he can run with him out there
}; }
{ const old = F.defend; F.defend = function (e, dt, running) { // and they break on the throw at once
  const t = this.st === 'air' && this.ball?.tgt; if (t && e.br === undefined && (e.man === t || e.last === t) && t.x < this.los + 6 && !this.G.tut) e.br = .06; return old.call(this, e, dt, running);
}; }

// A short ball out wide is fought for: the closer his man, the likelier it is knocked away or jarred loose.
{ const old = F.caught; F.caught = function (t) {
  if (!this.G.tut && !this.ret && this.ball && this.ball.tx < this.los + 6 && Math.abs(t.y - MID) > (t === this.rb ? 4 : 8)) {
    const free = this.def.filter(e => !e.eng && !(e.stun > 0)), d = free.sort((a, b) => this.dist(a, t) - this.dist(b, t))[0];
    if (d && chance(clamp(.52 - this.dist(d, t) * .09, 0, .42))) { this.res.pbu = d.p; this.nearD = d; this.res.tgt = t.p; SND.play('hit'); this.dust(t, 6); return this.incomplete('Covered in the flat, knocked away'); }
  }
  return old.call(this, t);
}; }

// ==== the coordinator goes back to what works ====
// G.work: for each team, how runs (r), quick (q), medium (m) and deep (d) throws and each run call have done lately, newest counting most.
// A better offensive coordinator believes it sooner and leans on it harder. No halftime needed.
const WORK_MID = { r: [4.2, 1.8], q: [5, 2.5], m: [7, 3.5], d: [8.5, 6] };
const ocSkill = G => clamp(((T(G.tm[G.poss].tid)?.oc?.sk ?? 4.5) - 2) / 8, 0, 1);
function workAdd(G, k, y) { const a = (G.work ||= [{}, {}])[G.poss], w = a[k] ||= { n: 0, y: 0 }; w.n = w.n * .88 + 1; w.y = w.y * .88 + y; }
{ const old = statPlay; statPlay = function (G, d) {
  if (!G.tut && d) {
    const y = d.k === 'int' ? -15 : d.k === 'fum' ? -8 : d.k === 'inc' ? 0 : d.y || 0, pass = ['pass', 'inc', 'int', 'sack'].includes(d.k);
    if (pass) { const air = d.air ?? (d.y || 0) - (d.yac || 0); workAdd(G, d.k === 'sack' ? 'm' : air >= 15 ? 'd' : air >= 7 ? 'm' : 'q', y); }
    else if ((d.k === 'run' || d.k === 'fum') && d.car?.pos !== 'QB') { workAdd(G, 'r', y); if (G.runCall) workAdd(G, 'run:' + G.runCall, y); }
    G.runCall = '';
  }
  return old(G, d);
}; }
// -1.5 (going badly) to 1.5 (working), shrunk while there are only a few plays.
function workEdge(G, k) {
  const w = G.work?.[G.poss]?.[k]; if (!w || w.n < 1.5) return 0; const [mid, by] = WORK_MID[k] || WORK_MID.r;
  return clamp((w.y / w.n - mid) / by, -1.5, 1.5) * w.n / (w.n + 6 - 4 * ocSkill(G));
}
const workPull = G => .35 + .65 * ocSkill(G);
// For simulated snaps: pass: added to the chance of a pass. deep: how much more or less often he goes deep.
function callLean(G) {
  const s = workPull(G), best = Math.max(workEdge(G, 'q'), workEdge(G, 'm'), workEdge(G, 'd') * .8);
  return { pass: clamp((best - workEdge(G, 'r')) * .09 * s, -.12, .12), deep: clamp(1 + .5 * workEdge(G, 'd') * s, .6, 1.6) };
}
{ const old = sitWeight; sitWeight = function (f, p, two) { const G = f.G, w = old(f, p, two); return G.tut ? w : w * clamp(1 + .5 * workEdge(G, ['q', 'm', 'd'][p.d]) * workPull(G), .45, 1.8); }; }
{ const old = F.autoPlay; F.autoPlay = function (two, ok) { // and the run that has been working comes up with it
  const p = old.call(this, two, ok), G = this.G; if (G.tut || two || !chance(ocSkill(G) * .7)) return p;
  const runs = Object.keys(bookOf(G.tm[G.poss].c.os).runs).filter(r => workEdge(G, 'run:' + r) > .15).sort((a, b) => workEdge(G, 'run:' + b) - workEdge(G, 'run:' + a));
  if (runs.length && !sitOf(G).ahead) p.run = runs[0]; return p;
}; }
{ const old = F.take; F.take = function (b) { this.G.runCall = this.play?.run || 'inside'; return old.call(this, b); }; }

// ==== up front ====
// Their best rusher lines up on the weaker of your tackles.
{ const old = F.setup; F.setup = function (...a) {
  const r = old.apply(this, a), G = this.G; this.fl = null; if (G.tut) return r;
  const b = this.rb, side = Math.sign(b.y - MID) || 1, lbs = this.def.filter(e => e.r === 'LB' && !e.rush && !e.spy), man = this.def.find(e => e.man === b && !e.rush) || lbs.sort((p, q) => (q.y - p.y) * side)[0];
  if (man && this.gl < .3) { man.x = man.hx = Math.min(man.x, this.los + 3); man.y = man.hy = clamp(b.y + side * 2.5, 3, W - 3); if (man.zone) man.zone = { ...man.zone, y: man.y, x: Math.min(man.zone.x, this.los + 4) }; }
  if (this.stunt) return r;
  const dl = this.def.filter(e => e.r === 'DL' && e.rush).sort((p, q) => p.y - q.y), lo = dl[0], hi = dl.at(-1), [lt, rt] = [this.ol[0], this.ol[4]];
  if (!lo || lo === hi || lo.y > MID - 3 || hi.y < MID + 3) return r;
  const weakLo = lt.pb <= rt.pb, want = weakLo ? lo : hi, other = weakLo ? hi : lo;
  if (other.pr > want.pr + .2) for (const k of ['x', 'y', 'hx', 'hy']) [lo[k], hi[k]] = [hi[k], lo[k]];
  return r;
}; }
// A rusher in his face spoils the throw, and a lineman in the lane can knock it down.
{ const old = F.throwIt; F.throwIt = function (tx, ty, ...a) {
  const q = this.qb, live = !this.G.tut && !this.hail, hit = live && this.def.find(e => !e.eng && !(e.stun > 0) && this.dist(e, q) < 1.8);
  if (hit) { tx += gauss(0, 1.6); ty += gauss(0, 1.4); }
  const dx = tx - q.x, dy = ty - q.y, len = Math.hypot(dx, dy) || 1;
  old.call(this, tx, ty, ...a);
  if (hit) this.res.press = true;
  if (!live || this.st !== 'air') return;
  const bat = this.def.find(e => { if (e.r !== 'DL' || e.stun > 0) return false; const ax = e.x - q.x, ay = e.y - q.y, along = (ax * dx + ay * dy) / len; return along > .5 && along < 3.8 && Math.abs(ax * dy - ay * dx) / len < .8; });
  if (bat && chance(clamp(.07 + ((bat.p.ht || 75) - 75) * .012 + (bat.pr - 6) * .01, .02, .15))) { this.res.pbu = bat.p; this.nearD = bat; this.say(bat, 'Batted!', '#ff7669'); SND.play('shed'); this.dust(bat, 6); this.incomplete('Batted down at the line'); }
}; }
{ const old = F.runBlock; F.runBlock = function (o, d, t) {
  const was = d.stun > 0, r = old.call(this, o, d, t); if (!was && d.stun >= 1.5 && o.r === 'OL') { this.say(o, 'Pancake!', '#7af09a'); this.shake = 1; }
  else if (d.drv < 0) this.say(d, 'Blew it up!', '#ff9a8a'); return r;
}; }

// ==== pressure ====
// No rings, arrows or words: the edges of the screen dim as a rusher closes on the quarterback, more the closer he is.
{ const old = F.draw; F.draw = function () {
  old.call(this); const G = this.G; if (!G || G.tut || !this.def || !this.qb || typeof LV !== 'undefined' && LV.on && LV.watching) return; // only for the person playing
  let want = 0;
  if (this.st === 'live' && this.passing && this.carrier === this.qb && !this.scram) for (const e of this.def) {
    const d = this.dist(e, this.qb), free = !e.eng && !(e.stun > 0);
    if (free && d < 2.6) { want = .45; break; } if (free ? d < 5 : e.eng && e.et < .45 && d < 4.5) want = .25;
  }
  this.pw = this.st === 'live' ? (this.pw || 0) + (want - (this.pw || 0)) * .18 : 0;
  if (this.pw > .01) { // only the edges: the middle of the field stays clear
    const g = this.g, edge = Math.min(.85, this.pw * 1.8); g.save(); g.translate(this.VW / 2, VH / 2); g.scale(this.VW / 2, VH / 2);
    const fade = g.createRadialGradient(0, 0, .65, 0, 0, 1.3); fade.addColorStop(0, 'rgba(0,0,0,0)'); fade.addColorStop(1, `rgba(0,0,0,${edge.toFixed(2)})`); g.fillStyle = fade; g.fillRect(-1, -1, 2, 2); g.restore();
  }
}; }

// ==== faster passes ====
// The ball gets there in PASS_TIME of the old time. Arm strength counts as it did. Defenders break on it sooner too, so catches are not much easier.
const PASS_TIME = .76;
{ const old = F.airTime; F.airTime = function (d, bullet) { return old.call(this, d, bullet) * PASS_TIME; }; }
{ const old = F.defend; F.defend = function (e, dt, running) { // they break on it sooner and close faster while it is in the air
  const fresh = e.br === undefined, spd = e.spd; if (this.st === 'air' && !this.hail) e.spd = spd * 1.18; old.call(this, e, dt, running); e.spd = spd; if (fresh && e.br > 0) e.br *= PASS_TIME * .6;
}; }
