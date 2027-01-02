// On-field play. World units are yards: x runs 0 to 120 (end zones 0-10 and 110-120), y runs 0 to W.
// The rules always count upfield as +x. The picture is mirrored when it is drawn, so your team always drives to the left.
// There is no play menu: autoPlay() picks a formation and routes for the situation (FORMATIONS has the formations). Every play can be thrown or handed off.
const JAM = { read: .1, push: .12, fall: .35 }; // inside the five, on handoffs: how much sooner they read it, how much less the line moves them, how much less he falls forward
const GOAL = { react: .48, hold: .3, soft: 1, spd: .03, run: .05 }; // how much tougher the defense gets at the goal line; run gives handoffs part of the blocking back
const W = 40, PXX = 14, MID = W / 2, SPEED = 1.06, // everything on the field runs this much faster than the clock on the wall
  WHISTLE = .8, // seconds from the whistle to the next lineup after an ordinary play
  POST = 3.1, JUKE_T = .13, CUT_T = .3, SLIP_T = .5, SHORT = 7, TOSS = .24;
let VH = 340, TOP = 54, PXY = 6.65, FIELD_H = 266; // set in size() so the whole width always fits the screen
// Routes are [forward, toward the middle] spots measured from where the player lines up. Every leg is straight and every
// turn is 90 degrees; only slants run on a diagonal. After the last spot he keeps going the same way.
// N is the receiver on the tight end's side, F the one on the far side, S the slot receiver inside him, E the tight end, and b lists
// the back's routes that fit the play (see BACKS). split moves F in from the sideline so he has room to break outside.
// Those five are the only players who can catch a pass, and every play has at least one short, safe throw. The other back takes his turn on other downs.
const PLAYS = [
  { n: 'slants', d: 0, r: { N: [[2, 0], [7, 6]], F: [[2, 0], [7, 6]], S: [[4, 0], [4, -4]], E: [[5, 0], [5, -5]] }, b: ['angle', 'out', 'wheel'] },
  { n: 'digs', d: 1, r: { N: [[8, 0], [8, 9]], F: [[5, 0], [5, 8]], S: [[10, 0]], E: [[11, 0]] }, b: ['arrow', 'wheel', 'weak'] },
  { n: 'verticals', d: 2, r: { N: [[13, 0]], F: [[13, 0]], S: [[4, 0], [4, 5]], E: [[8, 0], [8, 6]] }, b: ['wheel', 'over', 'angle'] },
  { n: 'mesh', d: 0, r: { N: [[2, 0], [2, 12]], F: [[4, 0], [4, 12]], S: [[7, 0], [7, -4]], E: [[8, 0], [8, -5]] }, b: ['over', 'wheel', 'weak'] },
  { n: 'steps', d: 2, r: { N: [[6, 0], [6, 4], [12, 4]], F: [[6, 0], [6, 3], [12, 3]], S: [[3, 0], [3, -4]], E: [[4, 0], [4, 8]] }, b: ['weak', 'outup', 'angle'] },
  { n: 'highlow', d: 1, r: { N: [[4, 0], [4, 5]], F: [[10, 0], [10, 7]], S: [[5, 0], [5, -4]], E: [[9, 0], [9, -5]] }, b: ['angle', 'arrow', 'weak'] },
  { n: 'flood', d: 1, r: { N: [[12, 0]], F: [[7, 0], [7, 9]], S: [[3, 0], [3, 6]], E: [[7, 0], [7, -5]] }, b: ['wheel', 'arrow', 'outup'] },
  { n: 'outs', d: 1, split: 7.5, r: { N: [[10, 0]], F: [[6, 0], [6, -4]], S: [[3, 0], [3, 5]], E: [[8, 0], [8, 5]] }, b: ['arrow', 'over', 'weak'] },
  { n: 'crosses', d: 1, r: { N: [[9, 0], [9, 10]], F: [[6, 0], [6, 12]], S: [[11, 0]], E: [[3, 0], [3, 9]] }, b: ['outup', 'out', 'wheel'] },
  { n: 'smash', d: 1, r: { N: [[3, 0], [3, 4]], F: [[3, 0], [3, 4]], S: [[9, 0], [9, -5]], E: [[10, 0], [10, -6]] }, b: ['over', 'weak', 'angle'] },
  { n: 'drive', d: 0, r: { N: [[2, 0], [2, 14]], F: [[12, 0]], S: [[6, 0], [6, 9]], E: [[9, 0]] }, b: ['arrow', 'out', 'weak'] },
  { n: 'dagger', d: 2, r: { N: [[3, 0], [3, 5]], F: [[10, 0], [10, 11]], S: [[14, 0]], E: [[5, 0], [5, 6]] }, b: ['out', 'weak', 'arrow'] },
  // The plays below belong to one scheme or two (PLAYBOOK in schemes.js says who runs what).
  { n: 'jets', d: 0, r: { N: [[1.5, 0], [1.5, 16]], F: [[13, 0]], S: [[11, 0]], E: [[8, 0], [8, -6]] }, b: ['arrow', 'weak', 'out'] },
  { n: 'shallows', d: 0, r: { N: [[8, 0], [8, 10]], F: [[2.5, 0], [2.5, 16]], S: [[2, 0], [2, -5]], E: [[10, 0]] }, b: ['weak', 'over', 'wheel'] },
  { n: 'speedouts', d: 1, split: 7.5, r: { N: [[4, 0], [4, 6]], F: [[5, 0], [5, -5]], S: [[13, 0]], E: [[3, 0], [3, 10]] }, b: ['arrow', 'angle', 'outup'] },
  { n: 'fourgo', d: 2, r: { N: [[14, 0]], F: [[14, 0]], S: [[13, 0]], E: [[6, 0], [6, 7]] }, b: ['over', 'angle', 'arrow'] },
  { n: 'postwheel', d: 2, r: { N: [[9, 0], [9, 5], [15, 5]], F: [[11, 0], [11, 9]], S: [[6, 0], [6, -5]], E: [[5, 0], [5, 8]] }, b: ['wheel', 'weak', 'arrow'] },
  { n: 'shot', d: 2, r: { N: [[12, 0], [12, 9]], F: [[14, 0]], S: [[4, 0], [4, 6]], E: [[7, 0], [7, -5]] }, b: ['arrow', 'out', 'angle'] },
  { n: 'boot', d: 1, r: { N: [[10, 0], [10, 8]], F: [[13, 0]], S: [[7, 0], [7, -6]], E: [[4, 0], [4, -7]] }, b: ['arrow', 'out', 'weak'] },
  { n: 'popseam', d: 0, r: { N: [[3, 0], [3, 5]], F: [[3, 0], [3, 5]], S: [[8, 0]], E: [[9, 0]] }, b: ['weak', 'angle', 'wheel'] },
  { n: 'stick', d: 0, r: { N: [[4, 0], [4, 5]], F: [[2, 0], [7, 6]], S: [[6, 0], [6, -5]], E: [[7, 0], [7, 5]] }, b: ['weak', 'arrow', 'over'] },
  { n: 'spacing', d: 0, r: { N: [[2, 0], [2, 8]], F: [[3, 0], [3, 7]], S: [[7, 0], [7, -4]], E: [[6, 0], [6, -5]] }, b: ['over', 'angle', 'weak'] },
  { n: 'ladder', d: 0, r: { N: [[2, 0], [7, 6]], F: [[6, 0], [6, 8]], S: [[3, 0], [3, 6]], E: [[6, 0], [6, -5]] }, b: ['arrow', 'out', 'over'] },
  // More from the usual formation.
  { n: 'slantflat', d: 0, r: { N: [[3, 0], [8, 6]], F: [[3, 0], [8, 6]], S: [[1.5, 0], [1.5, -6]], E: [[2, 0], [2, -7]] }, b: ['over', 'angle', 'weak'] },
  { n: 'levels', d: 0, r: { N: [[3, 0], [3, 13]], F: [[12, 0]], S: [[5, 0], [5, -5]], E: [[8, 0], [8, 9]] }, b: ['arrow', 'out', 'weak'] },
  { n: 'texas', d: 0, r: { N: [[12, 0]], F: [[5, 0], [5, 6]], S: [[9, 0], [9, -5]], E: [[7, 0], [7, -5]] }, b: ['angle'] },
  { n: 'ycross', d: 1, r: { N: [[13, 0]], F: [[10, 0], [10, 7]], S: [[4, 0], [4, -5]], E: [[8, 0], [8, 14]] }, b: ['arrow', 'weak', 'out'] },
  { n: 'stairs', d: 1, r: { N: [[11, 0], [11, 8]], F: [[7, 0], [7, 9]], S: [[13, 0]], E: [[4, 0], [4, 8]] }, b: ['wheel', 'arrow', 'out'] },
  { n: 'pinch', d: 2, r: { N: [[13, 0], [13, 8]], F: [[13, 0]], S: [[8, 0], [8, 8]], E: [[4, 0], [4, -6]] }, b: ['arrow', 'weak', 'out'] },
  { n: 'divide', d: 2, r: { N: [[13, 0]], F: [[9, 0], [9, 6], [15, 6]], S: [[4, 0], [4, -5]], E: [[12, 0]] }, b: ['weak', 'over', 'angle'] },
  { n: 'leak', d: 2, r: { N: [[10, 0], [10, 9]], F: [[13, 0]], S: [[4, 0], [4, -5]], E: [[3, 0], [3, 9], [13, 9]] }, b: ['arrow', 'out'] },
  // Trips: three on the tight end's side, F alone on the other.
  { n: 'snag', d: 0, f: 'trips', r: { N: [[2, 0], [6, 5]], F: [[9, 0], [9, 8]], S: [[8, 0], [8, -5]], E: [[2, 0], [2, -7]] }, b: ['weak', 'over', 'arrow'] },
  { n: 'tristick', d: 0, f: 'trips', r: { N: [[12, 0]], F: [[2, 0], [7, 6]], S: [[2, 0], [2, -5]], E: [[6, 0], [6, -4]] }, b: ['arrow', 'over', 'out'] },
  { n: 'fly', d: 0, f: 'trips', r: { N: [[1.5, 0], [1.5, 16]], F: [[12, 0]], S: [[7, 0], [7, -5]], E: [[10, 0]] }, b: ['arrow', 'out', 'over'] },
  { n: 'sail', d: 1, f: 'trips', r: { N: [[13, 0]], F: [[7, 0], [7, 10]], S: [[9, 0], [9, -6]], E: [[3, 0], [3, -7]] }, b: ['arrow', 'weak', 'over'] },
  { n: 'spotdig', d: 1, f: 'trips', r: { N: [[10, 0], [10, 9]], F: [[13, 0]], S: [[3, 0], [3, -5]], E: [[5, 0], [5, 8]] }, b: ['out', 'arrow', 'wheel'] },
  { n: 'backside', d: 1, f: 'trips', r: { N: [[5, 0], [5, 4]], F: [[8, 0], [8, 7]], S: [[11, 0]], E: [[3, 0], [3, 10]] }, b: ['wheel', 'arrow', 'out'] },
  { n: 'tripverts', d: 2, f: 'trips', r: { N: [[13, 0]], F: [[10, 0], [10, 8]], S: [[13, 0]], E: [[5, 0], [5, 7]] }, b: ['arrow', 'out', 'weak'] },
  { n: 'scissors', d: 2, f: 'trips', r: { N: [[11, 0], [11, 8]], F: [[3, 0], [8, 6]], S: [[12, 0], [12, -6]], E: [[4, 0], [4, -6]] }, b: ['over', 'arrow', 'wheel'] },
  // Tight: both outside men line up closer in, with room to break toward the sideline.
  { n: 'rub', d: 0, f: 'tight', r: { N: [[2, 0], [2, 12]], F: [[5, 0], [5, 11]], S: [[2, 0], [2, -6]], E: [[9, 0]] }, b: ['weak', 'out', 'over'] },
  { n: 'quickouts', d: 0, f: 'tight', r: { N: [[4, 0], [4, -4]], F: [[4, 0], [4, -4]], S: [[8, 0], [8, 5]], E: [[6, 0], [6, 5]] }, b: ['weak', 'arrow', 'out'] },
  { n: 'curtain', d: 1, f: 'tight', r: { N: [[9, 0], [9, -4]], F: [[9, 0], [9, -4]], S: [[3, 0], [3, 6]], E: [[11, 0]] }, b: ['arrow', 'over', 'weak'] },
  { n: 'waggle', d: 1, f: 'tight', r: { N: [[11, 0], [11, -4]], F: [[7, 0], [7, 13]], S: [[13, 0]], E: [[3, 0], [3, -7]] }, b: ['arrow', 'out'] },
  { n: 'yankee', d: 2, f: 'tight', r: { N: [[12, 0], [12, 12]], F: [[7, 0], [7, 13]], S: [[3, 0], [3, -5]], E: [[4, 0], [4, -6]] }, b: ['arrow', 'over', 'out'] },
  { n: 'outgo', d: 2, f: 'tight', r: { N: [[5, 0], [5, -3], [15, -3]], F: [[5, 0], [5, -3], [15, -3]], S: [[9, 0], [9, 6]], E: [[4, 0], [4, 6]] }, b: ['weak', 'over', 'arrow'] },
];
// Formations. in: how far from the sideline the outside men stand (a play's own split still moves F). trips: the slot man joins the tight end's side.
const FORMATIONS = { base: { in: 3.8 }, trips: { in: 3.8, trips: 1 }, tight: { in: 6.4 } }, formationOf = p => FORMATIONS[p?.f] || FORMATIONS.base;
// The back's pass routes. The second number is toward the sideline on his side, so a minus crosses the formation. He starts
// about six yards behind the line. He turns 90 degrees like everyone else, and only the angle route breaks on a diagonal.
const BACKS = {
  arrow: [[0, 5], [7.4, 5], [7.4, 12]], // around the end, then flat to the sideline
  out: [[0, 2.6], [10.5, 2.6], [10.5, 9]], // up past the tackle, then a hard out
  angle: [[0, 4.5], [4.5, 4.5], [11.5, -3]], // fakes the flat, then slants back over the middle
  over: [[9.8, 0], [9.8, -9]], // through the line, then across behind the linebackers
  weak: [[0, -10], [8, -10]], // behind the quarterback to the far side, then up
  outup: [[0, 2.6], [8.3, 2.6], [8.3, 10], [18, 10]], // sells the out, then turns it up
  wheel: [[0, 9.5], [20, 9.5]], // wide, then up the sideline
};
// The back's blue line is his handoff path. Each one is aimed at a gap: between guard and tackle, off the tackle, around the end, or wide of everybody.
// dive goes straight up the middle, cutback and counter cross behind the quarterback to the same gaps on the tight end's side.
const RUNS = { dive: [[0, -1.8], [11, -1.8]], cutback: [[0, -5.4], [11, -5.4]], counter: [[0, -7.3], [11, -7.3]], inside: [[11, 0]], tackle: [[0, 3.7], [11, 3.7]], sweep: [[0, 5.1], [11, 5.1]], stretch: [[0, 6.6], [11, 6.6]] };
// Route audibles. Tapping a receiver before the snap moves him to the next route on his list, so each tap is a clear change.
const AUDIBLES = {
  wide: [['Slant', [[2, 0], [7, 6]]], ['In', [[5, 0], [5, 8]]], ['Post step', [[6, 0], [6, 4], [12, 4]]], ['Deep in', [[10, 0], [10, 8]]], ['Go', [[13, 0]]]],
  inside: [['Quick out', [[3, 0], [3, -4]]], ['Slant', [[2, 0], [6, 5]]], ['Out', [[7, 0], [7, -5]]], ['In', [[5, 0], [5, 6]]], ['Go', [[12, 0]]]],
};
// How the defense studies you, by difficulty. ADAPT: how strongly it lines up against what you keep doing. SHOW: how often a
// blitzing linebacker gives it away by creeping up before the snap.
const HOLD = 1.7; // seconds a pass block lasts before luck and ratings, about a second longer on average
const TOUGH = [.5, .7, .8, .8, .8]; // by difficulty: how much better every defensive back covers than his rating alone says, in covEdge steps. It buys them breakups, not extra picks.
const RB_LEAK = 9; // extra zone reach for a running back leaking into a zone
const BACK_GATHER = 0; // a back who catches a checkdown gets none of the free time before the defence reacts that a receiver gets
// A narrower roll for catches and reaches: a sure hand (or a sure reach) almost always works, a poor one almost never, and the middle is less of a coin flip.
const narrow = () => .5 + (Math.random() - .5) * .6;
const LAY = { t: .26, v: 1.4, hands: .6 }; // the diving catch: how early he jumps, how much faster than running, and how sure his hands are in the air
const BACKWARD = 2; // yards behind the passer from which a pass you aim turns into a scramble
// Scrambles. go and lat: how fast he gets moving and slides along the line, from agility 1 to 10. look: seconds between looks for a better way out.
// slip: the chance to spin off the first man who reaches him behind the line. late: how much longer cover men take to see it. edge: a step more speed until he is across the line, past: what is left of it down the field.
const qbSpd = s => 1 + 9 * Math.pow(clamp((s - 1) / 9, 0, 1), .7); // QBs run on a curve: a slow one stays near 1, a fast one reaches 10
const SCR = { go: [44, 60], lat: [6.8, 9.4], look: .1, slip: [.64, .8], late: 1.4, edge: [1.3, 1.22], past: 1.05, reach: 13 };
const FAN = 1.8; // how far outside the runner the third man and beyond aim, in yards
const ADAPT = [.3, .6, .9, 1.35, 1.6], SHOW = [.95, .75, .45, .12, .05];
const kickLv = () => Math.min(dLv(), 3.4); // kicks get only a little harder past Legend, so wind and meters stay playable
// What smarter defenses do, scaled by iq in DIFF (none on Rookie and Pro). They get better by reading the play, not by running faster.
const IQ = {
  see: .3, // seconds ahead a cover man sees a route's next step, for a perfect cover man
  lead: .16, // the same for everyone, scaled by lead in DIFF: a defender runs to where the route is going
  match: .2, // how much closer a zone defender plays to the man in his zone
  fake: .35, // chance the middle linebacker walks up as if to blitz, then drops back
  juke: .22, // how much less a juke fools them once you always go the same way
  fit: .12, // how much less often they step into the wrong gap on a run
  jump: .5, // extra chance that a back jumps your favorite receiver's route
};
// How a runner moves sideways, from agility 1 to agility 10. He plants, pushes off, and carries that speed on a slant until he has squared up again.
const CUT = {
  open: [.95, 2.8], crowd: [.7, 2.1], // yards one cut covers, with room and with two or more men close
  plant: [.12, .015], // seconds with the foot in the ground before he goes anywhere
  brake: [34, 130], push: [42, 120], square: [15, 24], // yards a second, each second: killing speed the other way, pushing off, straightening up
  cost: [.88, .38], sink: [.3, .07], // forward speed a slant eats, and the part of his speed lost in the plant
  gas: [13, 36], // getting back up to speed
  again: [.1, .04], turn: [.06, .02], // seconds after a cut before the next one, and the extra when it goes back the other way
  fake: [.78, .42], hesi: [1.1, .6], // seconds before a cut can fool a defender again, and before a stop and go
  early: .28, // a swipe made this many seconds too soon still counts, as soon as he can
}, byAgi = (r, ag) => r[0] + (r[1] - r[0]) * agi01(ag);
const F = {
  G: null, keys: {}, on: false, st: 'idle', cam: 0, ents: [], ball: null, parts: [], shake: 0, msg: null, t: 0,
  start(G, cv, ui) { this.G = G; this.cv = cv; this.g = cv.getContext('2d'); this.ui = ui; this.mine = ui.mine; this.kit = kits(G.h, G.a); this.on = true; this.last = 0; this.D = dRow(); if (G.tut) { G.wx = 'clear'; G.wind = 0; } else if (!G.wx || G.wind === undefined) { const f = wxOf(G.h, G.a); G.wx ||= f.k; G.wind ??= f.w; } this.wx = G.wx; this.field = null; this.size(); if (!this.loop) this.loop = ts => { if (!this.on) { this.raf = 0; return; } let dt = Math.min(.05, (ts - (this.last || ts)) / 1000); this.last = ts; if ($('#modal').hidden) this.update(dt); this.draw(); this.raf = requestAnimationFrame(this.loop); }; if (!this.raf) this.raf = requestAnimationFrame(this.loop); },
  stop() { this.on = false; this.st = 'idle'; },
  // Use a whole number of screen pixels for each game pixel when that leaves a sensible view, so the art stays crisp.
  size() {
    const b = this.cv.getBoundingClientRect(); if (!b.width) return; const d = devicePixelRatio || 1, ph = b.height * d, z0 = Math.max(1, Math.round(ph / 340)), v = Math.round(ph / z0), ok = v >= 305 && v <= 405, old = VH; VH = ok ? v : 340; TOP = clamp(54 + Math.round((VH - 340) * .3), 52, 72); const py = clamp((VH - TOP - 20) / W, 5.5, 7.6); if (py !== PXY) this.field = null; PXY = py; FIELD_H = Math.round(W * PXY);
    this.VW = Math.round(clamp(VH * b.width / b.height, 280, 1400)); const z = this.z = ok ? z0 : clamp(Math.ceil(ph / VH), 2, 3); this.cv.width = this.VW * z; this.cv.height = VH * z; this.g.setTransform(z, 0, 0, z, 0, 0); this.g.imageSmoothingEnabled = false; this.sc = b.width / this.VW; if (old !== VH) this.field = null;
    if (this.st === 'pre') { this.cam = this.camTo = this.camGoal(this.los - 1); this.camV = 0; }
  },
  // Screen position, mirrored left to right. cx is the camera in whole pixels, so the field and players never drift apart.
  sx(x) { return this.VW - Math.round(x * PXX) + this.cx; }, sy(y) { return Math.round(TOP + y * PXY); },
  wide() { return this.VW / PXX; },
  camGoal(x) { const v = this.wide(), ran = this.st === 'live' && !this.passing || this.gotAt > 0; return clamp(x - v * (v < 32 ? ran ? .42 : .34 : .41), -5, 125 - v); }, // an upright phone shows a little more behind a runner
  // ---- choosing a play ----
  autoPlay(two, ok) { // ok: only plays that pass this test
    const G = this.G, o = G.tm[G.poss], s = o.c.os, tg = two ? 2 : G.tg, short = /goal|power/.test(backJob(two ? 1 : G.dn, tg, two ? 2 : 100 - G.yl)?.[0]), long = G.dn >= 3 && tg > 7, near = two || G.yl > 88, late = (G.q % 2 === 0 || G.q > 4) && G.t < 60;
    const B = bookOf(s), w = PLAYS.map(p => (ok && !ok(p) ? 0 : B.plays[p.n] || 0) * (p === this.lastPlay ? .15 : this.recent?.includes(p.n) ? .5 : 1) * (near && p.d === 2 ? .15 : near && p.d === 0 ? 1.6 : short ? [1.6, .8, .5][p.d] : long || late ? [.5, 1.4, 1.3][p.d] : 1) * (p.d === 2 ? o.deep || 1 : p.d === 0 ? 1 / (o.deep || 1) : 1)* (typeof sitWeight === 'function' ? sitWeight(this, p, two) : 1)); let k = Math.random() * sum(w, x => x), i = 0; if (!k) i = PLAYS.indexOf(pick(PLAYS.filter(ok || (() => 1)))); else while ((k -= w[i]) > 0 && i < w.length - 1) i++;
    this.lastPlay = PLAYS[i]; this.recent = [PLAYS[i].n, ...(this.recent || [])].slice(0, 4); const rs = Object.keys(B.runs), run = wpick(rs, r => B.runs[r] * (short ? r === 'inside' || r === 'dive' ? 2 : r === 'tackle' ? 1 : .3 : 1)); const bs = PLAYS[i].b.filter(b => !near || (b !== 'wheel' && b !== 'outup')), back = pick(bs.length ? bs : ['arrow']); return { ...PLAYS[i], r: { ...PLAYS[i].r, R: BACKS[back] }, back, run, gun: chance(short && !long ? B.gun * .45 : B.gun), side: chance(.5) ? 1 : -1 };
  },
  // ---- set up a snap ----
  // Close to the end zone the defense has less room to cover, so it plays faster and sheds blocks sooner. Full effect inside the 5, none outside the 15.
  goalLine(x) { const k = clamp((x - 95) / 10, 0, 1), d = dRow(); this.gl = k; this.jam = clamp((x - 104) / 4, 0, 1); this.stack = this.jam > .2 && chance(.45) ? 1 : 0; this.ease = this.stack * Math.min(1, d.iq); /* on the hard levels a packed line still leaves a run a chance */ this.surge = gauss(0, .5); this.D = { ...d, react: d.react * (1 - GOAL.react * k), hold: d.hold * (1 - GOAL.hold * k), soft: d.soft * (1 - GOAL.soft * k), spd: d.spd * (1 + GOAL.spd * k) }; },
  setup(play, two) {
    const G = this.G, Z = W / 28; this.goalLine(10 + (two ? 98 : G.yl)); this.changed = 0; this.gave = 0; this.two = two; this.play = play; const L0 = 10 + (two ? 98 : G.yl); this.los = L0; this.togo = two ? 2 : G.tg; const O = G.tm[G.poss], D = G.tm[1 - G.poss]; this.O = O; this.Dn = D; this.ents = []; this.ball = null; this.res = {}; this.ttTimeout=false; this.t = 0; this.msg = null; this.ret = 0; this.rp = null; this.reel = null; this.presser = null; this.carrier = null; this.giveAt = 0;
    const ks = this.kit[G.poss], kd = this.kit[1 - G.poss], big = p => ['OT', 'IOL', 'DL'].includes(p.pos);
    const E = (p, sd, x, y, o) => { const e = { p, sd, x, y, vx: 0, vy: 0, fx: rnd(0, 8), spr: manSprites(sd ? kd : ks, p.sk || 0, big(p), p.v3Look), face: sd ? -1 : 1, hx: x, hy: y, stun: 0, spd: fieldSpeed(sd ? D.e(p,'spd') : p.pos === 'QB' && p.career ? qbSpd(O.e(p,'spd')) : O.e(p,'spd')), ag: (sd ? D : O).e(p, 'agi'), sta: (sd ? D : O).e(p, 'sta'), ...o }; this.ents.push(e); return e; };
    const [LT, LG, C, RG, RT] = O.ol, gun = play.gun, sd = play.side, form = formationOf(play), str = form.trips ? -sd : sd; // str: the side with the slot man
    this.ol = [LT, LG, C, RG, RT].map((p, i) => E(p, 0, L0 - [1.5, 1.2, 1, 1.2, 1.5][i], MID + (i - 2) * 1.8, { r: 'OL', te: trenchEdge(O, p, 'pbk'), pb: O.e(p, 'pbk') + trenchEdge(O, p, 'pbk') * TRENCH.p + TRENCH.up * Math.sqrt(D.star || 0), rb: O.e(p, 'rbk') * .75 + O.e(p, 'str') * .25 + trenchEdge(O, p, 'rbk') * TRENCH.r + TRENCH.lift + TRENCH.up * Math.sqrt(D.star || 0) }));
    this.qb = E(O.lu.QB[0], 0, L0 - (gun ? 5 : 2.3), MID, { r: 'QB' });
    const back = pickBack(O, two ? 1 : G.dn, this.togo, two ? 98 : G.yl);
    this.rb = E(back, 0, L0 - (gun ? 5.8 : 6.4), MID + sd * 2.7, { r: 'R', pb: 2 + O.e(back, 'pow') * .35, rb: 2 + O.e(back, 'pow') * .35 });
    this.te = E(O.lu.TE[0], 0, L0 - 1.2, MID - sd * 5.5, { r: 'E', pb: O.e(O.lu.TE[0], 'blk'), rb: O.e(O.lu.TE[0], 'blk') });
    this.wa = E(O.lu.WR[0], 0, L0 - 1, sd < 0 && play.split || form.in, { r: 'A', pb: 4, rb: 4 }); this.wb = E(O.lu.WR[1], 0, L0 - 1, W - (sd > 0 && play.split || form.in), { r: 'B', pb: 4, rb: 4 });
    this.ws = E(O.lu.WR[2], 0, L0 - 1.9, MID + str * 9.4, { r: 'S', pb: 4, rb: 4 }); this.late = late(G);
    for (const e of [this.wa, this.wb, this.ws, this.te]) e.spd = routeSpeed(O.e(e.p, 'spd'), O.e(e.p, 'rte') || 5);
    this.elig = [this.wa, this.te, this.wb, this.rb, this.ws];
    // defense: pick a call from the situation
    // Won't run it? This snap is played more than a level harder.
    this.noRun = two || G.poss !== this.mine ? 0 : noRun(G); this.noPass = two || G.poss !== this.mine ? 0 : noPass(G); LVUP = NORUN.levels * Math.max(this.noRun, this.noPass); this.D = dRow();
    const ds=D.c.ds,call=this.defCall=defensiveCall(G,O,D,{two,live:true}),long=call.long,hab={tight:call.tight},box=this.box=call.box;this.light=0;
    const cov=this.covn=call.type,deep2=cov==='c2'||cov==='2man',press=cov==='man'||cov==='blitz'||cov==='2man',nick=cov==='blitz'&&chance(.23);
    if(call.shell){this.stack=0;this.ease=0;}
    const dl = [...D.lu.DL].sort((a, b) => (a.spot === 'EDGE') - (b.spot === 'EDGE')), mk = (p, x, y, o) => E(p, 1, Math.min(x, 118), y, { spd: fieldSpeed(D.e(p,'spd')) * this.D.spd, tk: D.e(p, 'tkl') + (o.r === 'DB' ? DB_WRAP.tk : 0), cv: D.e(p, 'cov'), rn: p.pos==='DL'?D.e(p,'run')*.85+D.e(p,'str')*.15+trenchEdge(D,p,'run')*TRENCH.r:D.e(p,'run'), te: trenchEdge(D,p,'prs'), pr: D.e(p, 'prs')+trenchEdge(D,p,'prs')*TRENCH.p, ...o });
    [-.85, .95, -4.5, 4.6].forEach((y, i) => { const p = dl[i], ed = i > 1 ? p.spot === 'EDGE' : p.spot === 'IDL'; const e = mk(p, L0 + 1, MID + y, { r: 'DL', rush: 1 }); if (!ed) { e.pr -= .6; e.rn -= .6; } if (p.spot === 'EDGE') e.pr += .5; else e.rn += .5; });
    const gl = L0 > 101, lbx = L0 + (gl ? 2.6 - .5 * this.stack + .9 * this.ease : box ? 3.7 : 5), lb = D.lu.LB.map((p, i) => mk(p, lbx, MID + [-5.6, 0, 5.8][i] * (1 - .3 * this.stack), { r: 'LB' })), db = [...D.lu.DB].sort((a,b)=>Number(a.spot==='S')-Number(b.spot==='S')); const [c1, c2] = [db[0], db[1]], deep = v => Math.min(L0 + v, 114.5);
    const cb1 = mk(c1, deep((press ? 3.1 : call.prevent?10.5:call.shell?7.8:6.8) - hab.tight), this.wa.y + .2, { r: 'DB', cb:1 }), cb2 = mk(c2, deep((press ? 3.1 : call.prevent?10.5:call.shell?7.8:6.8) - hab.tight), this.wb.y - .2, { r: 'DB', cb:1 });
    const ss = mk(db[2], deep(deep2 ? (call.prevent?18:13) : cov === 'c4' ? (call.prevent?17:12) : box ? 4.4 : nick ? 5 : 7), deep2 ? MID - 9 : cov === 'c4' ? MID - 5 : MID + str * (box ? 8.2 : 9.2), { r: 'DB' }), fs = mk(db[3], deep(deep2 ? (call.prevent?18:13) : cov === 'c4' ? (call.prevent?18:13) : 15), deep2 ? MID + 9 : cov === 'c4' ? MID + 5 : MID, { r: 'DB', fs: 1 });
    if (this.stack) { fs.x = fs.hx = L0 + 3.2 + 2.3 * this.ease; fs.y = fs.hy = MID + sd * 1.8; ss.x = ss.hx = L0 + 3 + 2.5 * this.ease; } // both safeties are down on the line: throw over them. When they stay back, run
    const man = (e, t) => e.man = t, zone = (e, x, y, r) => e.zone = { x: Math.min(L0 + x+(call.prevent&&x>=14?3:0), 117), y: MID + y * Z, r: r * Z };
    this.stunt = 0; if (cov === '2man') { this.light = 1; man(cb1, this.wa); man(cb2, this.wb); man(sd < 0 ? lb[2] : lb[0], this.te); man(sd < 0 ? lb[0] : lb[2], this.rb); man(lb[1], this.ws); zone(ss, 18, -7, 9); zone(fs, 18, 7, 9); }
    else if (press) { man(cb1, this.wa); man(cb2, this.wb); man(sd < 0 ? lb[2] : lb[0], this.te); if (nick) { ss.rush = 1; man(lb[1], this.ws); } else man(ss, this.ws); const free = sd < 0 ? lb[0] : lb[2]; if (cov === 'blitz') { if (!nick) lb[1].rush = 1; if (chance(nick ? .2 : .35)) free.rush = 1; else man(free, this.rb); if (chance(dAt(SHOW))) for (const e of lb) if (e.rush) e.x = e.hx = L0 + 2.7; } else { man(free, this.rb); zone(lb[1], 6, 0, 7); } if (this.stack) zone(fs, 4, sd * 1.5, 8); else zone(fs, 18, 0, 13); }
    else if (cov === 'c4') { this.light = 1; zone(cb1, 16, -10.5, 6); zone(ss, 15.5, -3.6, 6); zone(fs, 15.5, 3.6, 6); zone(cb2, 16, 10.5, 6); zone(lb[0], 6, -7.5, 6); zone(lb[1], 7.5, 0, 6); zone(lb[2], 6, 7.5, 6); }
    else if (cov === 'zblitz') { // one end drops into the flat while two linebackers come, so the hot throw is not where it looks
      const [far, near] = str > 0 ? [lb[0], lb[2]] : [lb[2], lb[0]], ends = this.ents.filter(e => e.r === 'DL').sort((a, b) => a.y - b.y), drop = str > 0 ? ends[0] : ends[3];
      zone(cb1, 17, -10, 8); zone(cb2, 17, 10, 8); zone(fs, 19, 0, 9); zone(ss, 6, str * 8, 6); drop.rush = 0; zone(drop, 5, str * -7, 6); zone(near, 7.5, 0, 7); far.rush = lb[1].rush = 1; if (chance(dAt(SHOW))) for (const e of lb) if (e.rush) e.x = e.hx = L0 + 2.7;
    }
    else if (cov === 'c2') { this.light = 1; zone(cb1, 5, -10.5, 6); zone(cb2, 5, 10.5, 6); zone(ss, 18, -7, 9); zone(fs, 18, 7, 9); zone(lb[0], 7, -6, 6); zone(lb[1], 9, 0, 6); zone(lb[2], 7, 6, 6); }
    else { zone(cb1, 17, -10, 8); zone(cb2, 17, 10, 8); zone(fs, 19, 0, 9); const [l0, l2] = str > 0 ? [lb[2], lb[0]] : [lb[0], lb[2]]; zone(ss, 6, str * 8, 6); zone(l0, 7, str * 2, 6); zone(lb[1], 8, str * -3, 6); zone(l2, 6, str * -9, 6); }
    if (lb[1].zone && !lb[1].rush && !gl && !box && chance(IQ.fake * this.iq())) lb[1].x = lb[1].hx = L0 + 2.7; // a fake: he looks like a blitzer and drops at the snap
    if(call.book)tt304DefAlign(this,call,lb,cb1,cb2,ss,fs,sd,str);
    this.def = this.ents.filter(e => e.sd); for (const e of this.def) e.ck = e.r === 'DB' && !G.tut ? Math.min(1.9, covEdge(D, e.p) + dAt(TOUGH)) : 0, e.pk = Math.min(1.2, e.ck - dAt(TOUGH) * .85); this.jumper();
    this.doubleUp(cov); this.sitOn();
    // Keep going deep and the backs line up off you and stay over the top. That gives you the short throws.
    const dh = this.off = this.gl > .3 || two ? 0 : this.deepHab(); if (dh) for (const e of this.def) if (e.r === 'DB' && !e.rush && (e.man || e.zone?.x > L0 + 13)) e.x = e.hx = Math.min(114.5, e.x + (e.cb ? 5 : 4) * dh);
    // The deep men lean toward the receiver who worries them most: the best one, or whoever is hurting them today. That leaves more room on the other side.
    const G1 = G.box || {}, worry = e => raw(e.p) + (G1[e.p.id]?.rcy || 0) / 45, W1 = [this.wa, this.wb, this.ws, this.te].sort((a, b) => worry(b) - worry(a)), lean = clamp((worry(W1[0]) - worry(W1[1])) * .45, 0, .6) * dAt(ADAPT); this.fear = lean > .2 && !gl ? W1[0] : null;
    if (lean && !gl) for (const e of this.def) if (e.zone && e.zone.x > L0 + 13 && Math.abs(W1[0].y - e.zone.y) < e.zone.r + 7) e.zone.y += (W1[0].y - e.zone.y) * lean * .6;
    // A quarterback who can run gets a linebacker who watches only him. On passing downs two linemen may swap lanes.
    if (!gl && lb[1].zone && !lb[1].rush && call.spy) { lb[1].spy = 1; lb[1].zone = { x: L0 + 4, y: MID, r: 4.5 }; }
    if (long && !gl && chance(ds === 'Pressure Front' ? .4 : .22)) { const s = chance(.5) ? -1 : 1, q = this.def.filter(e => e.r === 'DL' && e.rush && (e.y - MID) * s > 0).sort((a, b) => (a.y - b.y) * s); if (q.length === 2) { this.stunt = 1; q[0].lane = MID + s * 4.8; q[1].lane = MID + s * .8; q[1].wait = .28; } }
    for (const e of this.def) if (e.rush) { const quick = e.ag * .5 + e.spd * .5, pow = e.pr * .6 + ((e.p.wt || 270) - 255) * .05; e.mv = chance(clamp(.5 + (quick - pow) * .12 + (Math.abs(e.y - MID) > 3 ? .18 : -.18), .12, .88)) ? 'speed' : 'power'; } for (const e of this.def) if (e.r === 'DB') e.spd += .3; this.st = 'pre'; this.lineT = 0; const c = this.camGoal(L0 - 1); if (Math.abs(c - this.cam) > 45) { this.cam = c; this.camV = 0; } this.camTo = c; this.aim = null; this.carrier = this.qb; this.moves = 0; this.passing = true;
    this.rb.run = this.routePts(this.rb, RUNS[play.run || 'inside']); for (const e of this.elig) { e.route = this.routePts(e); e.cut = e.r === 'R' ? Math.min(.98, .48 + e.ag * .06) : Math.min(.97, .39 + this.O.e(e.p, e.p.att.rte ? 'rte' : 'hnd') * .02 + e.ag * .035); }
  },
  // Lean on the pass, the run, one back or your legs and they sit on it: tighter cover and a faster rush, or blocks shed and linebackers a step quicker.
  sitOn() {
    const G = this.G, l = this.two || this.ret || G.tut ? { pass: 0, run: 0, qb: 0 } : leanOn(G); if (this.rb && !this.ret) l.run = Math.max(l.run, runnerHeat(G, this.rb.p)); this.lean = l;
    for (const e of this.def) { if (e.r !== 'DL') e.ck = (e.ck || 0) + .6 * l.pass; if (e.r === 'LB') e.spd *= 1 + .06 * l.run; }
    const u = this.noRun || 0; if (u) for (const e of this.def) { e.spd *= 1 + .035 * u; e.tk += u; if (e.r !== 'DL') e.ck = (e.ck || 0) + .45 * u; }
    if (u > .5 && !G.saidRun) { G.saidRun = 1; say(G, 'No running game: the defense is teeing off'); }
    const k = l.pass > .4 ? 'pass' : l.run > .4 ? 'run' : null, j = G.sat || (G.sat = [{}, {}]); if (k && !j[G.poss][k]) { j[G.poss][k] = 1; say(G, 'The defense is sitting on the ' + k); }
    const np = this.noPass || 0; if (np) for (const e of this.def) { e.spd *= 1 + .035 * np; e.tk += np; if (e.r !== 'OL') e.rn = (e.rn || 5) + 1.2 * np; } // one-sided play: js/trenches.js
    if (np > .5 && !G.saidPass) { G.saidPass = 1; say(G, 'No passing game: the defense is crowding the line'); }
    if (this.hot && spamOf(G, this.hot.p) > .4) for (const e of this.def) { if (e.man === this.hot || e.dbl === this.hot) { e.ck = (e.ck || 0) + .6; e.tk += 1.5; } }
  },
  // Feed one man and they send a second defender to shadow him, and fight him harder for the ball. That leaves someone else freer.
  doubleUp() {
    const G = this.G; this.hot = null; this.hotK = 0; for (const e of this.def) e.dbl = null; if (this.two || this.ret || G.tut) return;
    for (const m of this.elig) { const k = heatOf(G, m.p); if (k > this.hotK) { this.hot = m; this.hotK = k; } }
    if (this.hotK < .2 || this.gl > .3) return;
    const m = this.hot, free = this.def.filter(e => e.r !== 'DL' && !e.rush && !e.spy && e.man !== m && !e.fs).sort((a, b) => !!a.man - !!b.man || this.dist(a, m) - this.dist(b, m))[0] || this.def.find(e => e.fs && !e.rush);
    if (!free) return; free.dbl = m; const j = G.doubled || (G.doubled = {}); if (!j[m.p.id]) { j[m.p.id] = 1; say(G, 'The defense is doubling ' + nm(m.p)); }
  },
  // 0 to 1: how much of your running game has gone wide lately, once they have seen a few.
  wideHab() { const h = this.G.tut ? null : this.G.defHab?.[this.G.poss]; return h && h.n > 3 ? clamp(((h.o || 0) / Math.max(.12, h.r || 0) - .3) * 1.8, 0, 1) : 0; },
  // 0 to 1: how much you have been going deep. They stop getting surprised by it.
  deepHab() { const h = this.G.tut ? null : this.G.defHab?.[this.G.poss]; return h && h.n > 3 ? clamp(((h.d || 0) / Math.max(.12, (h.r || 0) + (h.s || 0) + (h.d || 0)) - .3) * 2, 0, 1) : 0; },
  // What you have called lately, newest plays counting most: runs, short throws and deep throws. After a few plays the defense leans on it.
  // Keep running and a safety comes down into the box; keep throwing deep and two safeties stay back; keep it short and the corners creep up.
  note(k,qb=false) { defNote(this.G,k,qb,k==='r'&&!!this.carrier&&Math.abs(this.carrier.y-MID)>9); },
  // Audibles and play changes are counted per half: each receiver gets his stars rounded down, the quarterback his for new plays.
  calls(p) { const G = this.G, h = G.q > 4 ? 3 : G.q > 2 ? 2 : 1; if (G.callH !== h) { G.callH = h; G.used = {}; } return Math.max(0, Math.floor(stars(p)) - (G.used[p.id] || 0)); },
  spend(p) { this.calls(p); this.G.used[p.id] = (this.G.used[p.id] || 0) + 1; },
  audible(e) {
    if (this.st !== 'pre' || !e || e.r === 'R') return false; const free = !!this.play?.scr; if (!free && !this.calls(e.p)) { this.say(e, 'None left', '#ff9a8a'); SND.play('no'); return false; }
    const list = AUDIBLES[e.r === 'A' || e.r === 'B' ? 'wide' : 'inside'], now = JSON.stringify(e.route); let i = e.au ?? ri(0, list.length - 1), r;
    for (let n = 0; n < list.length; n++) { i = (i + 1) % list.length; r = this.routePts(e, list[i][1]); if (JSON.stringify(r) !== now) break; }
    this.changed = 1; e.au = i; e.route = r; if (!free) this.spend(e.p); this.say(e, free ? `${list[i][0]}, free` : `${list[i][0]}, ${this.calls(e.p)} left`); SND.play('audible'); buzz(12); return true;
  },
  changePlay() { // a new play from the same formation, so nobody has to move
    if (this.st !== 'pre') return false; const q = this.qb.p; if (!this.calls(q)) return false; const now = this.play, n = this.autoPlay(this.two, p => p.n !== now.n && formationOf(p) === formationOf(now) && (!p.split || now.split));
    this.changed = 1; this.play = { ...n, split: this.play.split, gun: this.play.gun, side: this.play.side }; for (const e of this.elig) { e.route = this.routePts(e); e.au = undefined; } this.rb.run = this.routePts(this.rb, RUNS[n.run]); this.spend(q); this.say(this.qb, 'New play!'); SND.play('newplay'); buzz(12); return true;
  },
  say(e, t, c = '#ffd23f') { e.say = { t, c, at: this.t }; },
  routePts(e, own) { const Z = W / 28, back = e.r === 'R', k = back || e.r === 'E' || e.r === 'S' ? e.r : (e.r === 'A') === (this.play.side > 0) ? 'N' : 'F', s = back ? (e.hy < MID ? -1 : 1) : e.hy < MID ? 1 : -1; const path=own||this.play.r[k],go=!back&&path.length===1&&path[0][0]>=10&&path[0][1]===0;return path.map(w => [Math.min(117,e.hx + (go?Math.max(30,w[0]):w[0])), clamp(e.hy + w[1] * s * (back ? 1 : Z), 2.6, W - 2.6)]); },
  // Moves a receiver along his route like a train on rails: dead straight legs, then a hard cut at the corner.
  rail(e, dt, set) {
    const r = e.route; e.rs = Math.min(e.spd, (e.rs || 0) + (7.5 + (e.ag || 5)) * dt); let left = e.rs * dt; const x0 = e.x, y0 = e.y;
    for (let n = 0; n < 4 && left > 1e-6; n++) {
      if ((e.ri || 0) < r.length) { const [x, y] = r[e.ri || 0], dx = x - e.x, dy = y - e.y, d = Math.hypot(dx, dy); if (d > left) { e.x += dx / d * left; e.y += dy / d * left; e.dir = [dx / d, dy / d]; left = 0; } else { if (d > 0) e.dir = [dx / d, dy / d]; e.x = x; e.y = y; left -= d; e.ri = (e.ri || 0) + 1; if (e.ri < r.length) {const [nx,ny]=r[e.ri],nd=Math.hypot(nx-x,ny-y)||1,dot=(e.dir[0]*(nx-x)+e.dir[1]*(ny-y))/nd;e.rs*=dot>.78?Math.min(.99,e.cut+.15):e.cut;} } continue; }
      const [a, b] = e.dir || [1, 0], top = 117; // a vertical stem stays vertical all the way to the back line
      if (a > 0 && e.x >= top) { e.dir = [0, e.y < MID ? 1 : -1]; e.rs *= e.cut; } else if ((b < 0 && e.y <= 2.6) || (b > 0 && e.y >= W - 2.6)) { e.dir = e.x < top - 2 ? [1, 0] : [0, -Math.sign(b)]; e.rs *= e.cut; }
      e.x = Math.min(117.5,e.x + e.dir[0] * left); e.y = clamp(e.y + e.dir[1] * left,.7,W-.7); left = 0;
    }
    if (set) { e.vx = (e.x - x0) / dt; e.vy = (e.y - y0) / dt; e.x = x0; e.y = y0; }
  },
  // Where a receiver will be in T seconds if he stays on his route. The ring, the target and throw help all use this.
  where(e, T) { if (!e.route) return [e.x + e.vx * T, e.y + e.vy * T]; const c = { x: e.x, y: e.y, ri: e.ri, rs: e.rs, dir: e.dir, spd: e.spd, ag: e.ag, cut: e.cut, route: e.route }; const wait = e.wt || e.r === 'R' ? Math.max(0, (e.wt || .12) - (this.t0 || 0)) : 0; for (let s = wait; s < T; s += .05) this.rail(c, Math.min(.05, T - s)); return [c.x, c.y]; },
  ready() { return !this.ret && this.st === 'pre' && this.lineT > .3; },
  snap(give) { if (!this.ready()) return false; const G = this.G; for (const e of this.ents) { e.vx = e.vy = 0; } SND.play('snap'); this.st = 'live'; this.t = 0; this.t0 = 0; G.ro = 0; for (const e of this.def) e.delay = (e.rush ? .05 : this.box && e.r === 'LB' ? .4 : .22) * this.D.react; if (give) this.give(); this.ui.snapped(); return true; },
  // The blue circle: the back can take a handoff until he leaves on his route. Then he runs the blue line; if he had already started his route he gets
  // back to the same gap from where he is.
  canGive() { return !this.trk && (this.ready() || (this.st === 'live' && this.passing && this.carrier === this.qb && !this.scram && this.t0 < .9 && this.rb.x < this.los - 1 && Math.abs(this.rb.y - this.rb.hy) < 3.5)); },
  give() { this.passing = false; this.handed = 0; this.gave = 1; this.aim = null; this.giveAt = this.t0 || 0; this.path = 1; const b = this.rb, end = b.run.at(-1); this.hole = end[1]; b.from = [b.x, b.y]; b.route = Math.abs(b.y - end[1]) > .05 ? [[b.x, end[1]], end] : [end]; b.ri = 0; if (b.rs) b.rs *= b.cut; this.qb.thr = .2; for (const e of this.def) if (!e.rush) { e.man = e.zone = null; e.delay = (e.r === 'LB' ? rnd(.48 - .18 * (1 - this.jam), .70 + .18 * (1 - this.jam)) : rnd(.85 - .25 * (1 - this.jam), 1.2 + .4 * (1 - this.jam))) * (1 - .3 * this.wideHab() * (e.r === 'DB' ? 1 : .4)) * this.D.react * this.D.run * (RUN.read + (1 - RUN.read) * this.jam) * (this.box ? .8 : this.light ? 1.02 : .96) * (1 + GOAL.run * this.gl) * (1 - .85 * this.giveAt) * (1 - JAM.read * this.jam) + (e.fs ? .4 * (1 - this.stack) : 0); } this.scheme(); },
  take(b) { this.G.runCall = this.play?.run || 'inside'; this.handed = 1; this.carrier = b; this.res.k = 'run'; this.gotAt = this.pt; SND.play('handoff'); this.ui.carrying(); this.playEarly(); },
  // ---- movement helpers ----
  go(e, tx, ty, dt, sp = e.spd, acc = 17) { const dx = tx - e.x, dy = ty - e.y, d = Math.hypot(dx, dy) || 1, s = Math.min(sp, d * 5), ax = dx / d * s - e.vx, ay = dy / d * s - e.vy, a = Math.hypot(ax, ay) || 1, k = Math.min(1, acc * dt / a); e.vx += ax * k; e.vy += ay * k; },
  // Runs with a moving target instead of at the spot it just left: he matches its speed and closes the gap on top of that. How well is lead in DIFF.
  match(e, tx, ty, vx, vy, dt, sp = e.spd, acc = 17) { const k = this.D.lead ?? .7; let ax = vx * k + (tx - e.x) * 5, ay = vy * k + (ty - e.y) * 5; const s = Math.hypot(ax, ay) || 1; if (s > sp) { ax *= sp / s; ay *= sp / s; } ax -= e.vx; ay -= e.vy; const a = Math.hypot(ax, ay) || 1, q = Math.min(1, acc * dt / a); e.vx += ax * q; e.vy += ay * q; },
  // Seconds until this man can meet someone who keeps running the way he is going, or top if he can't catch him by then.
  meet(e, c, sp, top) { const dx = c.x - e.x, dy = c.y - e.y, A = c.vx * c.vx + c.vy * c.vy - sp * sp, B = dx * c.vx + dy * c.vy, C = dx * dx + dy * dy, R = B * B - A * C; if (R < 0) return top; const r = Math.sqrt(R), t = Math.abs(A) < 1e-6 ? (B < 0 ? -C / (2 * B) : top) : Math.min(...[(-B - r) / A, (-B + r) / A].filter(x => x > 0), top); return clamp(t, 0, top); },
  dist: (a, b) => Math.hypot(a.x - b.x, a.y - b.y),
  update(dt) {
    if (!(dt > 0)) return; // some browsers give two frames the same time. Speeds are worked out by dividing by it, and 0 / 0 put everybody nowhere: a sack at the snap, then an error
    if (this.rp) return this.replayTick(dt); if (this.st === 'live' || this.st === 'air' || this.st === 'dead') this.film(dt);
    this.t += dt; this.shake = this.shake > .3 ? this.shake * Math.pow(.002, dt) : 0; this.parts = this.parts.filter(p => (p.l -= dt) > 0); for (const p of this.parts) { p.x += p.vx * dt; p.y += p.vy * dt; p.vy += (p.g || 0) * dt; }
    if (this.st === 'kick') { this.kickUpdate(dt); this.pan(dt); return; }
    if (this.st === 'pre') { this.lineT += dt; if (this.ret && this.lineT > 1) this.startReturn(); }
    if (this.st === 'dead') { this.deadT -= dt; const f = Math.pow(.05, dt), w = this.carrier; if (w && w.fall) w.x += (w.fall - w.x) * Math.min(1, dt * 9); if (w && this.res.oob) w.y += ((w.y < MID ? -1.1 : W + 1.1) - w.y) * Math.min(1, dt * 6); for (const e of this.ents) { e.vx *= f; e.vy *= f; e.eng = null; if (e.stun < 5) { e.x += e.vx * dt; e.y += e.vy * dt; } } this.spread(dt); this.pan(dt); if (this.deadT <= 0) { const cut = this.replayCut(); if (cut) return this.startReplay(cut); this.st = 'idle'; this.finish(); } return; }
    if (this.st === 'live') this.aimKeys(dt); if (this.st === 'live' || this.st === 'air') { const d = dt * SPEED * (gameArcade()?1.16:1), n = Math.max(1, Math.ceil(d / .011)); for (let i = 0; i < n && (this.st === 'live' || this.st === 'air'); i++) this.step(d / n); }
    this.pan(dt);
  },
  pan(dt) { // Track the intended landing spot, even when a deep pass takes the QB off screen.
    const v=this.wide(), bound=x=>clamp(x,-5,Math.max(-5,125-v)), aiming=this.st==='live'&&this.carrier===this.qb&&this.passing&&!this.scram&&this.aim?.on&&!this.aim.run&&Number.isFinite(this.aim.x);
    let to=this.camTo??this.cam;
    if(this.st==='air'){
      const b=this.ball, target=bound(b.tx-v*.83);
      to=Math.max(this.camGoal(b.x*.35+b.tx*.65),target);
    }else if(this.st==='live'&&this.carrier){
      to=this.camGoal(this.carrier.x+(this.carrier===this.qb&&!this.scram?4:1));
      if(this.passing&&this.carrier===this.qb&&!this.scram){
        to=clamp(Math.max(...this.elig.map(e=>e.x))+2-v,to,Math.max(to,this.qb.x-3.4));
        if(aiming)to=Math.max(to,bound(this.aim.x-v*.78));
      }
    }else if(this.st==='kick')to=this.K.cam;else if(this.st==='dead')to=this.cam;
    to=bound(to);this.camTo=to;
    const w=aiming?12:this.st==='pre'?11:this.st==='air'?9:6.5,n=Math.max(1,Math.ceil(dt/.009));
    for(let i=0;i<n;i++){this.camV=(this.camV||0)+((to-this.cam)*w*w-2*w*(this.camV||0))*dt/n;this.camV=clamp(this.camV,aiming?-100:-55,aiming?100:55);this.cam=bound(this.cam+this.camV*dt/n);}
  },
  step(dt) {
    const T = this.trk; if (T && this.st === 'live' && !T.done && !this.scram && !this.ir) { this.trickStep(dt); if (this.st !== 'live') return; } // a trick play in the making: js/tricks.js
    if (this.ir) return this.pickRun(dt); const G = this.G, sec = Math.ceil(G.t); if (!this.two) tick(G, G.t > 0 ? Math.min(dt * 1.15, G.t) : 0); if (Math.ceil(G.t) !== sec) this.ui.hud(); this.pt = (this.pt || 0) + dt; const live = this.st === 'live', q = this.qb, c = this.carrier, running = live && (c !== q || this.scram);
    const T0 = this.t0 = (this.t0 && this.pt > dt * 1.5 ? this.t0 : 0) + dt; // time since snap
    // --- offense ---
    if (this.passing && c === q && live && !this.scram && !this.trk) { const drop = 6.5; if (T0 < 1.15 && q.x > this.los - drop + .3) this.go(q, this.los - drop, MID, dt, 6.6); else { q.vx *= .85; q.vy *= .85; } }
    if (!this.passing && !this.handed) { // handoff: the back starts down his blue line at once and the ball is flipped to him
      q.vx *= .8; q.vy *= .8; if (T0 - this.giveAt > TOSS) this.take(this.rb);
    }
    for (const e of this.ents) {
      if (e.stun > 0) { e.stun -= dt; e.vx *= .86; e.vy *= .86; } else if (e.sd) this.defend(e, dt, running); else if (e === this.rb && !this.passing && !this.handed) this.rail(e, dt, 1); else if (e === this.carrier && running) this.runWithBall(e, dt); else if (e !== q || running) this.support(e, dt, running);
      if (e.eng) continue; e.x += e.vx * dt; e.y += e.vy * dt;
    }
    this.engage(dt, running);
    this.spread(dt);
    for (const e of this.ents) if (e !== this.carrier) e.y = clamp(e.y, .2, W - .2);
    if (this.st === 'air') return this.flight(dt); if (live) this.contact(dt, running);
  },
  spread(dt) {
    // Nobody stands on top of anybody: players need about a yard front to back and more side to side, because the field is drawn flatter that way.
    for (let i = 0; i < this.ents.length; i++) for (let j = i + 1; j < this.ents.length; j++) {
      const a = this.ents[i], b = this.ents[j]; if (a.eng === b || a === this.carrier || b === this.carrier || (this.passing && !a.sd && !b.sd && (a.route || b.route)) || (this.path && (a === this.rb || b === this.rb))) continue;
      const dx = a.x - b.x, dy = (a.y - b.y) / 1.7, d = Math.hypot(dx, dy) || .01; if (d >= .95) continue; const run = e => this.passing && e.route; const m = Math.min((.95 - d) * .16, dt * 5), ka = a.stun > 0 || run(a) ? 0 : a.eng && !b.eng ? .3 : 1, kb = b.stun > 0 || run(b) ? 0 : b.eng && !a.eng ? .3 : 1, ux = dx / d || .5, uy = dy / d || (i % 2 ? 1 : -1);
      a.x += ux * m * ka; a.y += uy * m * 1.4 * ka; b.x -= ux * m * kb; b.y -= uy * m * 1.4 * kb;
    }
  },
  support(e, dt, running) {
    const b = this.ball, T = this.trk; // on a Hail Mary every receiver goes where it comes down
    if (this.st === 'air' && b?.hail && e.route && e !== this.rb && !(e.stun > 0)) { const i = this.elig.indexOf(e); return this.go(e, clamp(b.tx + [-.4, 1, -1.2, 0, .6][i], 1, 119), clamp(b.ty + [-.9, .7, .9, 0, -.3][i], .5, W - .5), dt, e.spd * 1.08, 24); }
    if (e.tg && T && !T.done) return; if (T && this.passing && !e.route && e !== this.qb && e.r !== 'OL') { e.vx *= .85; e.vy *= .85; return; }
    if (this.passing && !(this.st === 'live' && running)) { // screens: js/tricks.js
      if (e.rel && this.t0 > e.rel.t) { if (e.eng) { const d = e.eng; d.eng = e.eng = null; d.imm = .15; d.blk = null; } if (Math.hypot(e.x - e.rel.x, e.y - e.rel.y) > .5) this.go(e, e.rel.x, e.rel.y, dt, e.spd + 1.4, 26); else { e.vx *= .8; e.vy *= .8; } return; }
      if (e.stalk && !(this.st === 'air' && this.ball.tgt === e)) return this.stalkMan(e, dt);
    }
    if (e.r === 'OL') return this.block(e, dt, running);
    if (this.passing && !(this.st === 'live' && running)) {
      const r = e.route; if (!r) return;
      if (this.st === 'air' && this.ball.tgt === e) return this.track(e, dt);
      if ((e.wt || e.r === 'R') && this.t0 < (e.wt || .12)) { e.vx = e.vy = 0; return; } return this.rail(e, dt, 1);
    }
    this.block(e, dt, running);
  },
  block(e, dt, running) { // find the most dangerous nearby defender and get in the way
    if (e.eng) return; if ((e.job || e.hit) && !this.passing && this.pulling(e, dt)) return; const c = this.carrier || this.qb; let best = null, bs = 1e9; for (const d of this.def) { if (d.stun > 0 || (d.eng && d.eng !== e)) continue; const near = this.dist(d, e); if (!running && !d.rush && d.x > this.los + 2) continue; let s = near + this.dist(d, c) * (running ? .45 : .5); if (d.blk && d.blk !== e) s += running?6.5:8; if(!running&&e.r==='OL')s+=Math.abs(d.y-e.hy)*.32; if (running && d.x < c.x - 1.5) s += 14; if (this.hole != null && !this.passing) s += Math.abs(d.y - this.hole) * .8; if(e.r==='OL'&&running)s+=Math.abs(d.y-e.hy)*.24; if (s < bs) { bs = s; best = d; } }
    if (best && bs < (running ? 26 : 22)) { best.blk = e; const k = running ? .28 : .38, tx = best.x + (c.x - best.x) * k + (running ? .6 : 0), ty = this.hole != null && !this.passing ? best.y + clamp(this.hole - best.y, -.95, .95) : best.y + (c.y - best.y) * k; this.go(e, running ? tx : Math.max(tx, this.los - 5.5), ty, dt, e.spd, 14 + e.ag); } else if (running) this.go(e, e.x + 4, e.y, dt, e.spd * .8); else if (e.r === 'OL') this.go(e, this.los - (2.6+Math.abs(e.hy-MID)*.22), e.hy, dt, 3); else this.go(e, c.x + 5, c.y + (e.y > c.y ? 3 : -3), dt);
  },
  engage(dt, running) {
    // A lineman with nobody to block helps the man next to him, so four rushers get doubled and a blitz does not.
    if (this.passing && !running && this.st !== 'dead') { for (const o of this.ol) o.dbl = 0; for (const h of this.ol) { if (h.eng || h.stun > 0) continue; if (this.def.some(e => e.rush && !e.eng && !(e.stun > 0) && this.dist(e, h) < 4)) continue; let b = null, q = 3.2; for (const o of this.ol) if (o.eng && !o.dbl) { const z = this.dist(o, h) - (o.eng.pr - o.pb) * .15; if (z < q) { q = z; b = o; } } if (b) b.dbl = 1; } }
    for (const d of this.def) {
      if (d.eng) { const o = d.eng; d.et -= dt * (o.dbl ? .7 : 1); const push = running && !this.passing ? clamp((o.rb - d.rn) * (.22 + .1 * this.jam) + 1.05 - (JAM.push - .72 * this.ease + this.surge) * this.jam, -1, 2.6) + (d.drv || 0) : clamp((o.pb - d.pr) * .16 - (d.mv === 'power' ? 1.15 : .5) + (o.dbl ? .45 : 0), -2.2, .1); d.x += push * dt; o.x += push * dt; const h = this.hole, dir = (h != null && !this.passing && Math.abs(d.y - h) < 4 ? (d.y < h ? -1 : 1) * clamp(1.5 + (o.rb - d.rn) * .15, .6, 2.4) : this.passing && d.mv === 'speed' && Math.abs(d.y - MID) > 2.4 && d.x > this.los - 3 ? Math.sign(d.y - MID) * .45 : Math.sign((this.carrier || this.qb).y - d.y) * .35) * dt; // on a handoff blockers turn their man away from the hole
        d.y += dir; o.y += dir; d.ttFight=(d.ttFight||0)+dt; o.ttFight=d.ttFight; o.x += ((d.x - .85) - o.x) * .07; o.y += (d.y - o.y) * .07; d.vx = d.vy = o.vx = o.vy = 0;
        const passed = running && this.carrier.x > d.x + 1.2; if (d.et <= 0 || d.stun > 0 || passed || this.dist(d, o) > 2.2) { d.eng = null; o.eng = null; d.free = this.pt; o.stun = passed ? 0 : .75; d.imm = running || !this.passing ? .7 : clamp(.7 + (d.won = (d.te || 0) - (o.te || 0) - TRENCH.mid) * TRENCH.free, .35, 1.3); if (!running && this.passing && !this.presser) { this.presser = d; this.beat = o; } d.blk = null; } continue; }
      if (d.imm > 0) { d.imm -= dt; continue; } if (d.stun > 0) continue;
      for (const o of this.ents) { if (o.sd || o === this.carrier || o.eng || o.stun > 0 || (this.passing && !running && o.r !== 'OL') || o === this.qb || (o.job && this.t0 < .4)) continue; if (this.dist(o, d) < 1.05) { d.eng = o; o.eng = d; const run = running || !this.passing, big = o.r === 'OL' || o.r === 'E'; d.et = (run ? clamp(2.6 + (o.rb - d.rn) * .22 + this.late + expo(.65), .6, 4.5) : clamp(HOLD + (o.pb - d.pr) * .22 + this.late + (d.mv === 'power' ? .15 + expo(.7) : expo(1.05)), .65, 6)) * this.D.hold * (run ? 1 : this.D.heat ?? 1) * (this.passing ? 1 : 1 + GOAL.run * this.gl) * (big ? 1 : .6) * (1 - (run ? .3 * (this.lean?.run || 0) : .25 * (this.lean?.pass || 0))) * (1 - .18 * Math.max(this.noRun || 0, this.noPass || 0)); if (run) d.et = this.runBlock(o, d, d.et); break; } }
    }
  },
  // The widest free defender on the side the runner is heading for. He keeps his outside shoulder free and turns the run back in to the others.
  // How early he sees it is lead in DIFF, plus what your habit of going wide has taught them (outside in sim.js).
  force() {
    if (this.edgeAt === this.pt) return this.edge; this.edgeAt = this.pt; this.edge = null; const c = this.carrier; if (this.ret || this.two === undefined || !c || c.x > this.los + 12) return null;
    const s = c.y > MID ? 1 : -1; if ((c.y - MID) * s < 3.2 && c.vy * s < 2.5) return null; let best = null, w = -9; for (const e of this.def) { if (e.eng || e.stun > 0 || e.bite > 0 || e.x < c.x - .5 || e.x > c.x + 14) continue; const v = (e.y - c.y) * s - Math.max(0, e.x - c.x - 7) * .4; if (v > w) { w = v; best = e; } } this.edge = best; return best;
  },
  // True when two others are already closer to the runner, so this man should close off a side.
  near2(e) { const c = this.carrier, q = this.dist(e, c); let n = 0; for (const o of this.def) if (o !== e && !o.eng && !(o.stun > 0) && !(o.bite > 0) && o.x > c.x - 1 && this.dist(o, c) < q && ++n > 1) return true; return false; },
  // e.hz: he hasn't seen the runner stop yet, so he keeps going.
  defend(e, dt, running) {
    if (e.eng) return; if (running && this.pt < this.gather) return; if (e.hz > 0) { e.hz -= dt; if (running) return; } if (e.delay > 0) { e.delay -= dt; if (!e.rush && this.passing) { } else return; }
    const c = this.carrier;
    if (this.st === 'air') { const b = this.ball; if (e.br === undefined) e.br = ((.02 + (10 - (e.cv || 4)) * .014) * this.D.react + (b.short ? .08 * this.D.soft : 0)) * (e.cb?.43:e.r==='LB'?.67:.88) * Math.exp(-.5 * this.ckAt(e)) + Math.max(0, -this.ckAt(e)) * .12; e.br -= dt; const d = Math.hypot(b.tx - e.x, b.ty - e.y); if (e.br <= 0 && d < Math.max(e.cb?15:e.r==='LB'?12:13, e.spd * (b.T - b.t) * this.D.lead + 1.5) && (b.near || (b.near = this.def.filter(z => !z.rush).sort((p, q) => Math.hypot(b.tx - p.x, b.ty - p.y) - Math.hypot(b.tx - q.x, b.ty - q.y)).slice(0, b.d>25||this.D.shut>.7?3:2))).includes(e)) { const s = b.short ? 0 : .035 * this.D.lead; return this.go(e, b.tx + .1 - (b.tx - b.sx) * s, b.ty - (b.ty - b.sy) * s, dt, e.spd * (1.07 + .05 * (e.ck || 0)), e.cb?35:e.r==='LB'?31:30); } if (e.br > 0 && !e.rush) return this.cover(e, dt); if (!e.rush) return this.go(e, b.tx + 5, b.ty + (e.y > b.ty ? 3 : -3), dt, e.spd * .85); return; }
    if (e.bite > 0 && running) { e.bite -= dt; return this.go(e, e.x - 3, e.by, dt, e.bite > .3 ? 6 : 1.5, 40); } // he fell for the juke
    if (running) { // pursue with an angle on where the runner will be
      if(e.spy&&this.scram){const q=this.dist(e,c),t=Math.min(.85,q/(e.spd+2));return this.go(e,Math.min(119,c.x+Math.max(c.vx,2)*t),clamp(c.y+c.vy*t*.55,.6,W-.6),dt,e.spd,29)}
      const d = this.dist(e, c), shut = this.D.shut || 0, t0 = Math.min(1.05, d / (e.spd + Math.max(2,c.vx*.32))), t = t0 + (this.meet(e, c, e.spd, 2.4) - t0) * shut, firm = k => k + (1 - k) * .75 * shut; let tx = c.x + Math.max(c.vx, 2) * t, ty = c.y + clamp(c.vy,-c.spd,c.spd) * t * (e.r==='LB'?.52:.75); if (e.x < c.x - 1) { tx = c.x + Math.max(0,c.vx) * t; } else if(d>4&&c.y<3.2)ty=Math.max(c.y,ty);else if(d>4&&c.y>W-3.2)ty=Math.min(c.y,ty); if (e.fs && d > 9) { tx = Math.max(tx, c.x + 6); } if (!this.ret && e.x > c.x && d > 4.5 && this.near2(e)) ty += Math.sign(e.y - c.y || 1) * Math.min(FAN, (d - 4.5) * .6); if (this.force() === e && d > 1.3) { const s = c.y > MID ? 1 : -1, k = clamp(.45 + .35 * this.D.lead + .4 * this.wideHab(), 0, 1); ty = clamp(ty + (c.y + s * clamp((d - 2) * .4, 0, 2.2) + Math.max(0, c.vy * s) * s * t * .5 - ty) * k, .8, W - .8); } return this.go(e, Math.min(tx, 119), clamp(ty, .5, W - .5), dt, e.spd * (e.x > c.x && d < 5.5 ? firm(e.r === 'LB' ? .91 : e.cb ? .80 : .68) : this.ret && e.x < c.x ? RET.past : 1) * (this.space ? RUN.chase : 1) * (1 + clamp((this.pt - (this.gotAt || 0) - 1.1) * .07, 0, .07 + (e.sta || 5) * .013)), 16 + (e.rn || 4) * .4 + ((e.ag || 5) - 6) * 1.2 + (e.r === 'LB' ? 6 : e.cb ? 3 : 0)); // in front of him they break down and square up, which gives you time to juke
    }
    if (e.rush) {
      if (e.wait > 0) { e.wait -= dt; e.vx *= .8; e.vy *= .8; return; }
      if (e.lane !== undefined) { if (e.x > this.los + .1 && Math.abs(e.y - e.lane) > .7) return this.go(e, this.los + .5, e.lane, dt, e.spd * .85, 16); e.lane = undefined; }
      const nearOL = this.ol.some(o => !o.eng && !o.stun && this.dist(o, e) < 2.2); return this.go(e, this.qb.x, this.qb.y, dt, e.spd * (nearOL ? .7 + clamp((e.won || 0) * TRENCH.go, -.15, .22) : e.r === 'DL' ? .95 : 1.02), 14); }
    if (!this.passing) {if(e.r==='LB'&&this.rb){const y=clamp(this.rb.y+(this.hole-this.rb.y)*.45,e.hy-5,e.hy+5);return this.go(e,this.los+.8,y,dt,e.spd*.76,22);}return this.go(e,e.hx-.8,e.y,dt,2);} this.cover(e, dt);
  },
  iq() { return this.G.tut || this.two ? 0 : this.D.iq || 0; },
  // Where a defender expects a receiver to be: a beat ahead on his route, more for good cover men on the harder levels.
  read(e, m) { const T = (IQ.lead * (this.D.lead ?? .7) + IQ.see * this.iq()) * clamp((e.cv || 4) / 9, .3, 1) * (1 + .5 * (e.ck || 0)); if (!(T > .02 && this.passing && m.route && !(m === this.rb && m.x < this.los))) return [m.x, m.y, m.vx, m.vy]; const a = this.where(m, T), b = this.where(m, T + .05); return [a[0], a[1], (b[0] - a[0]) / .05, (b[1] - a[1]) / .05]; },
  // Who takes whom in the short zones. The closest pairs go first and nobody is covered twice while another man in reach is open.
  claims() {
    if (this.clAt === this.pt && this.cl) return this.cl; const m = new Map(), a = []; this.clAt = this.pt; this.cl = m;
    for (const e of this.def) if (e.zone && !e.rush && e.zone.x <= this.los + 13) for (const o of this.elig) { const q = Math.hypot(o.x + o.vx * .25 - e.zone.x, o.y - e.zone.y); if (q < e.zone.r + (o === this.rb ? RB_LEAK : 0)) a.push([q + Math.hypot(o.x - e.x, o.y - e.y) * .3 - (e.last === o ? 1.2 : 0), e, o]); }
    a.sort((x, y) => x[0] - y[0]); const took = new Set(); for (const [, e, o] of a) if (!m.has(e) && !took.has(o)) { m.set(e, o); took.add(o); e.last = o; } return m;
  },
  // On a long ball there is time to recover, so a poor cover man costs less there and throwing deep every play stays a bad idea.
  ckAt(e) { return this.ball?.d > 22 ? Math.max(-.5, e.ck || 0) : e.ck || 0; },
  // e.ck is his coverage against an average defensive back (covEdge in sim.js). A great one mirrors the route, breaks on the ball first and plays
  // through the catch. A poor one is late out of every cut, trails by a step or two and lets the receiver have it.
  cover(e, dt) {
    const fl = this.passing && !this.G.tut && !e.rush && !e.spy ? flatMen(this).get(e) : null; // a man out in the flat: js/trenches.js
    if (fl) { e.last = fl; const [x, y] = fl.route && !(fl === this.rb && fl.x < this.los - 3) ? this.where(fl, .5) : [fl.x + fl.vx * .4, fl.y + fl.vy * .4]; return this.match(e, Math.max(x + .4, this.los - .5), clamp(y, 1, W - 1), fl.vx, fl.vy, dt, Math.max(e.spd * 1.17, fl.spd * .98), 30); } // and he can run with him out there
    const T = this.trk, sm = this.play?.scr && this.st === 'live' && e.man; if (sm && sm === this.man(this.play.main) && sm.x < this.los + .3 && !e.jump) return this.go(e, this.los + (e.r === 'LB' ? 2.8 : 4), sm.y, dt, e.spd * .9, 16); // nobody follows a screen man behind the line
    if (T && e.flt > (this.t0 || 0) && this.passing) { const h = T.show || (T.toss ? T.toss.b : this.qb), up = this.los + (e.r === 'LB' ? 1.4 : 4.5); return this.go(e, Math.min(e.x, up), e.y + clamp(h.y - e.y, -6, 6) * .8, dt, e.spd * .85, 18); } // fooled by a trick play, he comes up to stop the run
    if (e.bracket && this.passing) { const [rx, ry] = this.read(e, e.bracket); return this.go(e, Math.min(117.5, Math.max(this.los + 6, rx + 3.1)), clamp(ry + Math.sign(MID - ry) * 1.2, 1, W - 1), dt, e.spd, 16 + (e.cv || 5) * .6); }
    const ck = e.ck || 0, spd = e.spd * (1 + .045 * ck), trail = Math.max(0, -ck) * 1.4 * clamp((this.t0 - .3) / 1, 0, 1) * (1 - .75 * clamp(((e.man || e).x - this.los - 9) / 6, 0, 1)); // down the field he plays it safer
    if (e.jump && this.t0 > .45 && e.jump.x < this.los + 11) { const m = e.jump; return this.go(e, m.x + m.vx * .3 - 1.1, m.y + m.vy * .3 + Math.sign(MID - m.y) * .5, dt, e.spd * 1.03, 20); }
    const acc = 10.5 + (e.cv || 4) * .5 + 1.5 + ((e.ag || 5) - 6) * .5 + (e.r === 'LB' ? 5 : e.cb ? 4 : 0) + 4 * ck;
    if(e.spy&&this.st==='live'&&!this.scram){const q=this.qb;return this.go(e,Math.min(this.los+4.7,Math.max(this.los+1.3,q.x+5.4)),clamp(q.y+q.vy*.25,3,W-3),dt,e.spd*.91,acc+4);}
    if (e.dbl && this.t0 > .2) { const m = e.dbl; return this.match(e, Math.min(117.5, m.x + 1.2 + 2.2 * (1 - this.hotK)), m.y + Math.sign(MID - m.y) * 1.3, m.vx, m.vy, dt, spd, acc); }
    if (e.man) { const m = e.man, lag = (.1 + (10 - e.cv) * .022) * this.D.react * (e.r === 'LB' ? .52 : e.cb ? .35 : .88), cush = (e.r === 'DB' ? 3.2 * (this.off || 0) : 0) + (m.x < this.los + 9 ? Math.max(e.cb?.55:.75, (e.cb?1.65:2.1) - this.t0 * .8) : e.cb?.42:.65); const [rx, ry, rvx, rvy] = this.read(e, m); let tx = rx - m.vx * lag * (1 - this.D.lead * .7) + cush + (e.cb&&m.x>this.los+13?.65:0) - trail, ty = ry - m.vy * lag * (1 - this.D.lead * .7) + (e.cb?Math.sign(MID-m.y)*.32:0); if (m === this.rb && m.x < this.los) { tx = this.los + (e.r==='LB'?1.9:3.5) + 2 * this.D.soft; ty = m.y; return this.go(e, tx, ty, dt, e.spd, acc); } return this.match(e, tx, ty, rvx, rvy, dt, spd, acc); }
    const z = e.zone; if (!z) return; let best = null, bd = z.r; for (const o of this.elig) { const d = Math.hypot(o.x + o.vx * .25 - z.x, o.y - z.y); if (d < bd) { bd = d; best = o; } } if (z.x > this.los + 13) { const deepest = this.elig.filter(o => Math.abs(o.y - z.y) < z.r + 1).sort((a, b) => b.x - a.x)[0]; if (deepest && (deepest.x > this.los + 7 || deepest.x > this.los + 3 && deepest.vx > 5.5)) return this.match(e, Math.min(117.5,Math.max(z.x - 3, deepest.x + (this.defCall?.prevent?4.5:3.4) + 2 * (this.off || 0) + 1.2 * ck - trail)), z.y + (deepest.y - z.y) * .82, deepest.vx, deepest.vy * .82, dt, spd, acc); }
    const own = this.claims(); if (own.has(e)) best = own.get(e); else if(e.r==='LB'&&best&&[...own.values()].includes(best))best=null; if (best) { const k = Math.min(.9,(best.x < this.los + SHORT ? .6 - .3 * this.D.soft : .6) + IQ.match * this.iq() + (e.r === 'LB' ? .23 : e.cb ? .12 : 0) + .14 * ck), [rx, ry, rvx, rvy] = this.read(e, best); return this.match(e, Math.max(z.x * (1 - k) + (rx + .9 - trail) * k, z.x > this.los + 13 ? Math.min(e.hx, z.x - 3) : 0), z.y * (.98 - k) + ry * (k + .02), rvx * k, rvy * k, dt, spd, acc); } this.go(e, z.x, z.y, dt, e.spd * .85, acc);
  },
  // ---- you have the ball: he runs straight at the end zone, and the only move is a juke to either side ----
  runWithBall(e, dt) {
    if (this.soon && !this.hes && !this.dv && this.jukeT <= 0 && this.jukeWait(this.soon) <= 1e-9) { const d = this.soon; this.soon = 0; this.juke(d); if (this.st !== 'live') return; }
    if (this.cutT > 0) this.cutT -= dt; if (this.slipT > 0) this.slipT -= dt; if (this.burst > 0) this.burst -= dt;
    const tired = clamp((this.pt - (this.gotAt || 0) - 2 - e.sta * .5) * .03, 0, .18), sp = e.spd * (e === this.qb && this.scram && e.x > this.los + .5 ? SCR.past : 1) * (1 - tired) * (this.burst > 0 ? 1.08 : 1) * ((this.space = this.inSpace(e)) ? RUN.gas : 1) * (this.slipT > 0 ? .5 : 1);
    if (this.dv) this.diving(e, dt); else
    if (this.hes) this.hesiRun(e, dt, sp);
    else if (this.jukeT > 0) { // the foot is in the ground, then he pushes off
      const d = this.jukeDir, v = e.vy * d; this.jukeT = Math.max(0, this.jukeT - dt); this.plantT -= dt;
      if (this.plantT > 0) { e.vy += d * (v < 0 ? Math.min(-v, byAgi(CUT.brake, e.ag) * dt) : -Math.min(v, byAgi(CUT.square, e.ag) * dt)); e.vx += clamp(sp * (1 - this.sink) - e.vx, -45 * dt, 0); }
      else { if (v < this.cutV) e.vy += d * Math.min(this.cutV - v, byAgi(CUT.push, e.ag) * dt); this.slant(e, dt, sp); }
      this.nearLine(e); if (this.jukeT <= 1e-6) { this.jukeT = 0; this.hv = null; this.nextJ = 0; }
    } else {
      if (this.path && e === this.rb && (e.ri || 0) < e.route.length) { this.rail(e, dt, 1); if (e.x > this.los + 3) this.hole = null; } // a handoff follows the blue line exactly
      else if (this.turnA) { // after a catch he carries his speed around the corner and turns it upfield, quicker feet turning tighter
        const A = this.turnA, room = A > 0 ? W - e.y : e.y, w = (4.4 + e.ag * .95) * (Math.sin(A) * A > 0 && room < 1.3 ? 2.5 : 1) * dt, v = Math.hypot(e.vx, e.vy), s = v + clamp(sp * (1 - .4 * Math.abs(Math.sin(A / 2))) - v, -26 * dt, 26 * dt), n = Math.abs(A) <= w ? 0 : A - Math.sign(A) * w; this.turnA = n; e.vx = Math.cos(n) * s; e.vy = Math.sin(n) * s;
      } else { this.path = 0; this.hole = null; if (this.carry) { this.square(e, dt, sp); } else if (e === this.qb && this.scram && this.slot != null && e.x < this.los + .5) this.breakOut(e, dt, sp); else { e.vx += clamp(sp - e.vx, -30 * dt, 30 * dt); const vy = 0; e.vy += clamp(vy - e.vy, -60 * dt, 60 * dt); } } // then he runs straight at the end zone
    }
    if (e.x >= 110) return this.dead('td'); if (e.y < .1 || e.y > W - .1) return this.dead('oob');
  },
  // Behind the line he runs to the opening instead of straight ahead, at one speed, and looks again all the way there.
  breakOut(e, dt, sp) {
    if ((this.lookT -= dt) <= 0) { this.lookT = SCR.look; this.slot = this.escape(); } sp *= byAgi(SCR.edge, e.ag);
    const lat = byAgi(SCR.lat, e.ag), vy = clamp((this.slot - e.y) * 4, -Math.min(lat, sp * .92), Math.min(lat, sp * .92)), vx = Math.sqrt(Math.max(1, sp * sp - vy * vy)), a = byAgi(SCR.go, e.ag) * dt;
    e.vx += clamp(vx - e.vx, -a, a); e.vy += clamp(vy - e.vy, -a, a);
  },
  hurry() { const G = this.G; return !this.ret && !this.two && !G.tut && (G.q === 2 || G.q > 3) && G.t < 60 && (G.q === 2 || G.sc[G.poss] <= G.sc[1 - G.poss]); },
  // One body has one speed: what goes sideways comes off what goes forward. Quick feet hardly notice, slow feet nearly stop, and cutting the same way again and again costs more each time.
  slant(e, dt, sp) { const to = sp * Math.sqrt(Math.max(.12, 1 - byAgi(CUT.cost, e.ag) * (1 + .35 * Math.min(3, this.sideways || 0)) * Math.min(1, (e.vy / sp) ** 2))); e.vx += clamp(to - e.vx, -45 * dt, byAgi(CUT.gas, e.ag) * dt); },
  // After the push he keeps drifting that way while he turns his shoulders back upfield.
  square(e, dt, sp) { if (!this.stepOut) e.vy -= clamp(e.vy, -byAgi(CUT.square, e.ag) * dt, byAgi(CUT.square, e.ag) * dt); this.slant(e, dt, sp); this.nearLine(e); if (e.vx > sp) e.vx = sp; if (Math.abs(e.vy) < .05 && e.vx > sp * .97) { e.vy = 0; this.carry = 0; } },
  // He eases off in time to stay in bounds, unless he is stepping out on purpose.
  nearLine(e) { if (this.stepOut || !e.vy) return; const v = Math.sqrt(2 * byAgi(CUT.square, e.ag) * Math.max(0, (e.vy < 0 ? e.y : W - e.y) - .6)); e.vy = clamp(e.vy, -v, v); },
  // How far a cut goes sideways, set by agility, less when two or more defenders are close.
  jukeSize(c) {
    const crowd = this.def.filter(e => !e.eng && e.stun <= 0 && !(e.bite > 0) && e.x > c.x - 1.5 && this.dist(e, c) < 4.5).length > 1; this.crowded = crowd;
    return byAgi(crowd ? CUT.crowd : CUT.open, c.ag);
  },
  // Movement timing is independent of the defender-fake timer. A fresh swipe may
  // move the runner again as soon as he has planted his foot, in either direction.
  jukeRecovery(d,c=this.carrier) {
    return (byAgi(CUT.again,c.ag)+(this.lastJDir&&this.lastJDir!==d?byAgi(CUT.turn,c.ag):0))*(gameArcade()?.7:1);
  },
  // Seconds until he can cut that way.
  jukeWait(d) { return this.lastMove === 'j' ? Math.max(0, this.lastJ + (this.jukeDur || JUKE_T) + this.jukeRecovery(d) - this.pt) : 0; },
  // d: -1 up the screen, 1 down the screen. One swipe is one cut. Only the last swipe made just before he is ready is kept (soon), so mashing does not pile up.
  juke(d) {
    if ((d!==1&&d!==-1) || !this.canMove() || this.jukeT > 0 || this.hes) return;
    if(this.jukeWait(d)>1e-9) return;
    if ((d < 0 ? this.carrier.y : W - this.carrier.y) < 1.1 && this.hurry()) return this.dead('oob'); // late in a half a juke into the sideline steps out and stops the clock
    const c=this.carrier, ag=agi01(c.ag), arc=gameArcade(), again=this.pt-(this.lastJ??-9)<.85 ? (this.chain=(this.chain||0)+1) : (this.chain=0);
    this.sideways=again&&this.lastJDir===d?(this.sideways||0)+1:0;this.lastJ=this.pt;this.lastMove='j';this.lastJDir=d;this.nextJ=0;this.path=0;this.slot=null;this.turnA=0;this.hole=null;
    this.jukeDir=d;this.moves++;this.ghosts=[];
    const slip=this.slips(ag,again);const canFake=!slip&&!this.sideways&&this.pt-(this.lastFake??-9)>=byAgi(CUT.fake,c.ag)*(arc?.77:1);this.cutSlip=canFake;
    if(canFake)this.lastFake=this.pt;
    let near = null, nd = 3.6; for (const e of this.def) { const q = this.dist(e, c); if (!e.eng && e.stun <= 0 && !(e.bite > 0) && e.x > c.x - .6 && q < nd) { nd = q; near = e; } } // only the closest man in front can bite
    if (canFake && near && chance(clamp(.48 - (near.tk - 6) * .055 - (near.r === 'LB' ? .07 : 0) + (c.ag - 6.2) * .095 - ((near.ag || 5) - 6) * .045 + clamp(near.vy * -d * .025, -.1, .1) - Math.min(3,again) * (.045 - .02 * this.D.soft) - (1.03 - this.D.react) * .8 - this.wise(d) + wxRule(this.G).bite, .06, .85))) { near.bite = .30; this.cutSlip=false; near.by = c.y - d * .6; this.res.brk = (this.res.brk || 0) + 1; (this.res.miss || (this.res.miss = [])).push(near.p); }
    // The push it takes to cover that ground, counting the drift while he squares up. Speed the other way has to be stopped first.
    this.jukeYds = this.jukeSize(c)*(arc?1.14:1)*[1,.72,.5,.38][Math.min(3,this.sideways)]*(slip?.45:1); const push = byAgi(CUT.push, c.ag), v = (c.vy || 0) * d;
    this.cutV = Math.min(Math.sqrt(2 * this.jukeYds / (1 / push + 1 / byAgi(CUT.square, c.ag))), c.spd * 1.25); this.sink = byAgi(CUT.sink, c.ag) * (v < -1 ? 1.4 : v > 1 ? .4 : 1);
    this.plantT = byAgi(CUT.plant, c.ag) * (arc ? .75 : 1) * (v > 1 ? .5 : 1) + Math.max(0, -v) / byAgi(CUT.brake, c.ag); this.jukeT = this.jukeDur = this.plantT + Math.max(.03, (this.cutV - Math.max(0, v)) / push); this.carry = 1;
    this.stepOut = !this.G.tut && !slip && (d < 0 ? c.y : W - c.y) < this.jukeYds - .3; this.cutT = CUT_T; this.cutDir = d; SND.play('juke'); this.dust(c, 12); buzz(12);
  },
  // On wet grass or snow a sharp cut can cost him his footing: half the cut, and he needs a moment to get going again. Quick feet slip less, cut after cut slips more.
  slips(ag, again) { if (this.G.tut || !chance(wxRule(this.G).slip * (1.45 - .9 * ag) * (1 + .4 * Math.min(3, again)))) return false; this.slipT = SLIP_T; this.slipAt = this.pt; return true; },
  // They remember which way you juke. Mixing left and right keeps them guessing; going the same way every time stops working.
  wise(d) { const G = this.G, J = G.jks || (G.jks = [0, 0]), i = d < 0 ? 0 : 1, all = J[0] + J[1], w = all < 3 ? 0 : clamp((J[i] / all - .5) * 2, 0, 1) * IQ.juke * this.iq(); J[0] *= .9; J[1] *= .9; J[i]++; return w; },
  // ---- the hesi: he slams on the brakes, waits a beat and goes again by himself ----
  // His agility sets how fast he stops and restarts. Each defender's own agility sets how long that defender keeps going before he reacts.
  hesiTimes(ag) { const k = agi01(ag); return { stop: .23 - .14 * k, hold: .07, go: .34 - .18 * k }; },
  reactTime(e) { return (.52 - .36 * agi01(e.ag || 5)) * clamp(.4 + this.D.react * .6, .6, 1.3) * wxRule(this.G).late; },
  hesi() {
    if (!this.canMove() || this.hes || this.jukeT > 0 || this.pt - (this.lastJ ?? -9) < byAgi(CUT.hesi, this.carrier.ag) * (gameArcade() ? .7 : 1)) return;
    const c = this.carrier, again = this.pt - (this.lastJ ?? -9) < 1.5 ? (this.chain = (this.chain || 0) + 1) : (this.chain = 0), H = this.hes = { t: 0, v: Math.hypot(c.vx, c.vy), ...this.hesiTimes(c.ag) }; if (this.slips(agi01(c.ag), 0)) { H.hold += .12; H.go *= 1.5; } this.lastJ = this.pt; this.lastMove = 'h'; this.nextJ = 0; this.moves++;
    const free = this.def.filter(e => !e.eng && e.stun <= 0 && !(e.bite > 0) && e.x > c.x - 6 && this.dist(e, c) < 7), crowd = free.filter(e => this.dist(e, c) < 4).length > 2; let near = null, nd = 5.2;
    for (const e of free) { e.hz = this.reactTime(e) * (again ? .4 : 1); const q = this.dist(e, c); if (e.x > c.x - .6 && q > 1.1 && q < nd) { nd = q; near = e; } }
    // The man in front lunges at the spot where the runner would have been, unless he reacts before the runner has stopped.
    if (near && chance(clamp(.34 + (this.reactTime(near) - H.stop) * 1.7 - again * .3 - (crowd ? .25 : 0), .04, .88))) { near.bite = .75; near.hz = 0; near.by = near.y + (Math.sign(near.y - c.y) || (chance(.5) ? 1 : -1)) * .9; this.res.brk = (this.res.brk || 0) + 1; (this.res.miss || (this.res.miss = [])).push(near.p); }
    SND.play('hesi'); this.dust(c, 14); buzz(18);
  },
  hesiRun(e, dt, sp) {
    const H = this.hes, a = H.t - H.stop - H.hold; H.t += dt; const v = H.t < H.stop ? H.v * (1 - H.t / H.stop) : a < 0 ? 0 : sp * clamp(a / H.go, 0, 1);
    if (this.path && e === this.rb && (e.ri || 0) < e.route.length) { e.rs = Math.max(0, v - (7.5 + (e.ag || 5)) * dt); this.rail(e, dt, 1); } else { e.vx = v; const b = byAgi(CUT.brake, e.ag) * dt; e.vy -= clamp(e.vy, -b, b); }
    if (a >= H.go) { this.hes = null; this.burst = .25 + .4 * agi01(e.ag); this.cutT = 0; }
  },
  // Every swipe lands here. One made while the ball is in the air or being handed over is played as soon as he has it.
  swipe(d) { if (this.canMove() && this.G.tut) Tut.did[d === 'h' || d === 'f' ? d : 'j'] = 1; if (this.canMove()) { const w = typeof d === 'number' && !this.hes ? this.jukeWait(d) : 0; this.soon = w > 1e-9 && w <= CUT.early ? d : 0; d === 'h' ? this.hesi() : d === 'f' ? this.dive() : this.juke(d); } else if (d === 'f') return; else if (this.st === 'air' || (this.st === 'live' && !this.passing && !this.handed)) { this.early = d; this.earlyAt = this.pt; } },
  playEarly() { const d = this.early; this.early = 0; if (d && this.pt - this.earlyAt < .8) d === 'h' ? this.hesi() : this.juke(d); },
  canMove() { return !(this.trk && !this.trk.ready) && !this.dv && this.st === 'live' && this.carrier && !this.carrier.sd && (this.carrier !== this.qb || this.scram); },
  // The widest opening near the quarterback when he takes off. He drifts to it until he crosses the line or you juke.
  // He looks at every lane he can still get to before a free man closes it, keeps looking while he is behind the line, and changes his mind only for a clearly better one.
  escape() {
    const q = this.qb, sp = Math.max(4, q.spd), aim = this.los + 2.5; let best = q.y, top = -1e9;
    for (let y = Math.max(2, q.y - SCR.reach); y <= Math.min(W - 2, q.y + SCR.reach); y += .75) {
      const T = Math.hypot(aim - q.x, y - q.y) / sp; let room = 4;
      for (const d of this.def) {
        if (d.stun > 0 || d.x > this.los + 9) continue; const free = !d.eng && !(d.bite > 0);
        // how close he can be to three points on the way: a blocked man only holds the ground he stands on
        for (const k of [.35, .7, 1]) { const x = q.x + (aim - q.x) * k, Y = q.y + (y - q.y) * k, far = Math.hypot(d.x - x, d.y - Y); room = Math.min(room, free ? far - Math.max(0, T * k - (d.delay > 0 ? d.delay : 0)) * d.spd * .62 : far * 1.15); }
      }
      const v = room - T * 1.1 + (this.slot != null && Math.abs(y - this.slot) < 1 ? .5 : 0); if (v > top) { top = v; best = y; }
    }
    return best;
  },
  // A man in man coverage has his back to the quarterback, so he sees a scramble late.
  scramble() { const T = this.trk; if (T && !T.done) { if (!T.ready || T.d.run) return; if (this.passing && this.carrier === this.qb) { T.done = true; for (const e of this.ents) e.tg = null; if (T.qb0) this.qb.spd *= .92; } }
    if (this.st === 'live' && this.passing && this.carrier === this.qb && !this.scram) { this.scram = 1; this.ran = 1; this.slot = this.escape(); this.lookT = SCR.look; this.spun = 0; this.qb.vx=Math.max(0,this.qb.vx);this.qb.vy*=.65; this.aim = null; this.res.k = 'run'; this.gotAt = this.pt; for (const e of this.def) if (!e.rush) e.delay = e.spy ? .04 : (rnd(.1, e.r==='LB'?.23:e.cb?.28:.35) + (e.man ? .4 : .12)) * SCR.late * this.D.react * (1 - .6 * (this.lean?.qb || 0)); this.ui.carrying(); } },
  contact(dt, running) {
    const c = this.carrier; for (const d of this.def) {
      if (d.eng || d.stun > 0) continue; const r = this.dist(d, c); if (r > (d.r === 'DB' ? DB_WRAP.reach : 1.02)) continue;
      if (c === this.qb && !this.scram) { if (!this.passing) { if (r > .6) continue; } if (chance(.1 + this.O.e(c.p, 'poi') * .009 + c.ag * .009)) { d.stun = 1.2; continue; } this.res.k = 'sack'; return this.dead('sack', d); }
      if (d.bite > 0 || d.tried > this.pt - .4) continue; if (this.dv) return this.diveHit(d); d.tried = this.pt; if (c === this.qb && this.scram && !this.spun && c.x < this.los + .5) { this.spun = 1; if (chance(clamp(byAgi(SCR.slip, c.ag) - (d.tk - 6) * .03, .05, .88) * (1 - .4 * (this.lean?.qb || 0)) * (.55 + .45 * this.D.react))) { d.stun = .7; this.res.brk = (this.res.brk || 0) + 1; (this.res.miss || (this.res.miss = [])).push(d.p); SND.play('shed'); this.dust(c, 8); buzz(20); continue; } } if (this.cutSlip && this.cutT > 0 && chance(.04 + c.ag * .03)) { this.cutSlip=false; continue; } if ((this.hes || this.burst > 0) && chance(this.hes && !(d.hz > 0) ? .1 : .16 + .19 * agi01(c.ag))) continue; // lateral repositioning is not a free broken tackle
      const pw = (c.p.att.pow ? this.O.e(c.p, 'pow') : 4) + clamp(((c.p.wt || 205) - (d.p.wt || 225)) * .018, -1.2, 1.2); if (!this.hitAt) this.hitAt = c.x;
      // A strong runner can shake off the first arm tackle, but only when one man is trying. Power against tackling decides it.
      if ((!this.broke || (this.gave && this.broke < 2 && c.x > this.los + 8)) && c !== this.qb && !this.def.some(e => e !== d && !e.eng && !(e.stun > 0) && this.dist(e, c) < (this.gave && c.x > this.los + RUN.past ? 1.4 : 1.9)) && chance(clamp(.03 + (pw - d.tk) * .016, .005, .1) + (this.gave && c.x > this.los + RUN.past ? clamp(RUN.arm + (pw - d.tk) * .02, .06, .45) : 0) * (1 - .6 * this.gl)) && (d.r !== 'DB' || chance(DB_WRAP.arm))) { this.broke = (this.broke || 0) + 1; this.brokeAt = this.pt; d.stun = .8; c.vx *= this.gave && c.x > this.los + RUN.past ? .7 : .4; if (c.rs) c.rs *= .4; this.res.brk = (this.res.brk || 0) + 1; (this.res.miss || (this.res.miss = [])).push(d.p); SND.play('shed'); this.dust(c, 8); buzz(20); continue; }
      const x0 = c.x; c.x += clamp((pw - 4) * .18 + rnd(0, .65) - Math.max(0, d.tk - 6) * .1, 0, 1.5) * (this.scram ? 1 : 1 - JAM.fall * this.jam); // strong runners fall forward
      this.dead(c.x >= 110 ? 'td' : 'tackle', d); c.fall = c.x; c.x = x0; return; // the spot is set, and he slides there while going down
    }
  },
  // ---- passing: pull back like a slingshot, the ball goes the other way ----
  aimAt(dx, dy) { // dx, dy: how far the finger moved, in screen pixels
const l = Math.hypot(dx, dy) || 1, gain = (l <= 110 ? l * 1.9 : 209 + (l - 110) * 4.15) / l / this.sc * clamp(this.sc / 1.15, 1, 1.5), m = this.maxArm(); let x = dx * gain / PXX, y = -dy * gain / PXY; const d = Math.hypot(x, y); if (d > m) { x *= m / d; y *= m / d; }
    const A = this.aim; A.dx = x; A.dy = y; A.on = l > 14; A.pullRun = dx < -14 && Math.abs(dx) > Math.abs(dy); this.aimMove();
  },
  // Aiming with the arrow keys: the target starts 9 yards out and moves while a key is held.
  aimKeys(dt) {
    const K = this.keys, x = (K.l || 0) - (K.r || 0), y = (K.d || 0) - (K.u || 0); if (!x && !y) return; if (!this.passing || this.carrier !== this.qb || this.scram) return; let A = this.aim; if (!A?.kb) A = this.aim = { on: true, kb: 1, bullet: false, dx: 9, dy: 0, hold: 0 };
    A.hold = Math.min(1, A.hold + dt * 2); const v = (12 + 14 * A.hold) * dt, l = Math.hypot(x, y), m = this.maxArm(); A.dx = Math.max(-4, A.dx + x / l * v); A.dy += y / l * v; const d = Math.hypot(A.dx, A.dy); if (d > m) { A.dx *= m / d; A.dy *= m / d; } this.aimMove();
  },
  aimMove() { const A = this.aim; if (A && A.dx !== undefined) { A.x = clamp(this.qb.x + A.dx,0,120); A.y = clamp(this.qb.y + A.dy,0,W); A.d = Math.hypot(A.x-this.qb.x, A.y-this.qb.y); A.run = !!A.pullRun || this.behind(A); } },
  // A pass aimed BACKWARD yards or more behind the passer is a scramble instead. Only a screen or trick play whose own man is back there may still be thrown.
  behind(A) {
    if (this.qb.x - A.x < BACKWARD) return false; const m = (this.play?.scr || this.trk) && this.man(this.play.main); if (!m || m === this.qb) return true;
    const [x, y] = this.where(m, this.airTime(A.d)); return Math.hypot(x - A.x, y - A.y) > 5;
  },
  thr(p, a) { return this.trk?.qb0 && p.att[a] === undefined ? TRICK_THROW[a] - (L.college ? 1 : 0) : this.O.e(p, a); }, // arm, acc or poi of whoever throws. Trick plays give a back or receiver a bit more: see js/tricks.js
  maxArm() { const m = armDistance(this.thr(this.qb.p, 'arm')); return this.hail ? Math.max(m, Math.min(HAIL.range, m * .6 + 36)) : m; }, // physical air yards from release, not distance from LOS. On a Hail Mary he steps into it with everything he has
  airTime(d, bullet) { const a = this.thr(this.qb.p, 'arm'); return (.13 + d / (26.7 + armEdge(a) * 4.8) + Math.max(0,d-25)*.008*(1 - .5 * armEdge(a))) * PASS_TIME; },
  arc(d, bullet) { return 1.05 + d * .085 + Math.max(0,d-20)*.075; }, // how high the ball climbs above the throw, in yards
  hintFor(tx, ty, T1) { if (ty < 0 || ty > W || tx > 120) return null; let b = null, bd = this.aid().ring + (tx < this.los + SHORT ? 1 : 0); for (const e of this.elig) { const [wx, wy] = this.where(e, T1), d = Math.hypot(wx - tx, wy - ty); if (d < bd) { bd = d; b = e; } } return b; },
  aid() { return this.G.tut ? DIFF[0] : this.D; }, // how forgiving throws are: ring = yards from his path that still count, pull = share of the miss fixed, adj = yards a second he can leave his path for the ball, tight = how much a defender on him hurts a longer throw
  throwIt(tx, ty, bullet) {
    bullet=false; tx=clamp(tx,0,120);ty=clamp(ty,0,W); const q=this.qb,reach=this.maxArm(),dist=Math.hypot(tx-q.x,ty-q.y);if(dist>reach){tx=q.x+(tx-q.x)*reach/dist;ty=q.y+(ty-q.y)*reach/dist}const d=Math.hypot(tx-q.x,ty-q.y);const blow=wxDrift(this.G,d,this.thr(q.p, 'arm'));ty=clamp(ty+blow,0,W);const acc = this.G.tut ? 9 : this.thr(q.p, 'acc'), poi = this.thr(q.p, 'poi'), near = Math.min(...this.def.filter(e => !e.eng && !e.stun).map(e => this.dist(e, q)), 9), press = near < 3.2; const sd = throwSpread(d,acc,poi,press,wxRule(this.G).throw*wxGust(this.G,d))*(gameArcade()?.82:1)*(1+clamp((d-23)/29,0,1)*(.55-.026*poi)); const arm = this.thr(q.p, 'arm'), zip = this.G.tut ? 0 : armDeep(arm, d), strain = clamp((d / reach - .62) / .38, 0, 1); const T1 = this.airTime(d, bullet); const short = tx < this.los + SHORT, A = this.aid(), pull = Math.min(.9, (A.pull + (short ? .25 : 0))*(1-clamp((d-20)/55,0,.68))), h = L.set.assist && this.hintFor(tx, ty, T1); if (h) { const [wx, wy] = this.where(h, T1); tx += (wx - tx) * pull; ty += (clamp(wy, 1, W - 1) - ty) * pull; } // with throw help on, a yellow ring pulls the ball toward him
    const wob = (short ? sd * (1 - .25 * this.D.soft) : sd) * Math.exp(-.4 * zip) * (1 + (this.G.tut ? 0 : 1.8) * strain * strain), // a throw near the end of his range gets away from him
       wx0 = gauss(0, wob), wy0 = gauss(0, wob * .8); tx += wx0; ty += wy0; let tgt = null, bs = 1e9; for (const e of this.elig) { const need = Math.max(0, Math.hypot(tx - e.x, ty - e.y) - e.spd * T1), [wx, wy] = this.where(e, T1), pr = Math.hypot(wx - tx, wy - ty), s = need * 3 + pr; if (s < bs) { bs = s; tgt = e; } }
    // A receiver with good hands and routes turns a throw that is close into one he catches at full speed.
    if (tgt) { const [wx, wy] = this.where(tgt, T1), k = this.touch(tgt), off = Math.hypot(wx - tx, wy - ty); if (off < 1.4 + 1.8 * k) { const f = (.35 + .5 * k) * A.pull * (1-clamp((d-20)/45,0,.78)) * clamp(1.35 - .5 * aimMiss(acc), .15, 1); tx += (wx - tx) * f; ty += (clamp(wy, 1, W - 1) - ty) * f; } }
    // A throw near his path: he bends his route onto it at full speed. A throw past that: he breaks the route off and goes and gets it (see track).
    tx=clamp(tx,0,120);ty=clamp(ty,0,W);let gx = tx, gy = ty, off = null; if (tgt) { const [wx, wy] = this.where(tgt, T1), miss = Math.hypot(tx - wx, ty - wy), far = A.adj * T1 * (.75 + .5 * this.touch(tgt)) * (short ? 1.6 : 1) + (tx > wx - .5 && this.free(tx, ty, .35 * T1) > this.room(tgt) - 1.2 ? this.glide(tgt, d) : 0); off = [tx - wx, ty - wy, miss > far]; }
    if (tgt) this.seen(tgt.p); this.ball = { x: q.x, y: q.y - .4, sx: q.x, sy: q.y, tx, ty, gx, gy, t: 0, T: T1, h: 1, d, bullet, tgt, short, peak: this.arc(d, bullet), wild: Math.hypot(wx0, wy0, off ? Math.min(Math.abs(blow), Math.abs(off[1])) : 0), /* a ball the wind took off his path is harder to hold; one aimed into the wind is not */ touch: aimMiss(acc), zip, ...this.plan(tgt, tx, ty, gx, gy, T1, off) }; this.res.press = press; q.thr = .35; q.face = 1; this.ui.thrown(); this.st = 'air'; this.aim = null; this.carrier = null; SND.play(bullet ? 'bullet' : 'throw');
  },
  // Nearest defender to a spot, less the ground he covers in t seconds.
  free(x, y, t = 0) { let q = 99; for (const d of this.def) if (!d.eng && !(d.stun > 0)) q = Math.min(q, Math.hypot(d.x - x, d.y - y) - d.spd * t); return q; },
  // With nobody on him he runs through a ball thrown a bit ahead instead of leaving his feet. Extra yards he can do that for, 0.6 to 3.1 by his hands.
  // How much space he needs for that: 2.4 yards with poor hands, 1.4 with the best.
  room(e) { return 2.4 - clamp((this.O.e(e.p, 'hnd') - 4) / 5, 0, 1); },
  // It fades out on long throws, which stay hard to run under.
  glide(e, d) { return (.6 + 2.5 * clamp((this.O.e(e.p, 'hnd') - 4) / 5, 0, 1)) * clamp((30 - d) / 8, 0, 1); },
  // How the target gets to the ball. slide: a copy of him keeps running the clean route and he drifts from it onto the landing spot, so the
  // route keeps its shape and he arrives with the ball at full speed. Otherwise he needs a moment to read it, then turns and runs to the ball.
  plan(e, tx, ty, gx, gy, T, off) {
    if (!e) return {}; const p = { x: e.x, y: e.y, ri: e.ri, rs: e.rs, dir: e.dir, spd: e.spd, ag: e.ag, cut: e.cut, route: e.route };
    return { slide: off[2] ? null : p, ox: off[0], oy: off[1], read: (this.aid().read + .1 * (1 - this.touch(e))) * (tx < this.los + SHORT ? .35 : .65) };
  },
  track(e, dt) {
    const b = this.ball, t = b.t + dt, k = Math.min(1, t / b.T);
    if (b.slide) { const p = b.slide, r = .22, s = k < r ? k * k / (2 * r * (1 - r)) : k > 1 - r ? 1 - (1 - k) ** 2 / (2 * r * (1 - r)) : (k - r / 2) / (1 - r); this.rail(p, dt); const vx = (p.x + b.ox * s - e.x) / dt, vy = (p.y + b.oy * s - e.y) / dt, v = Math.hypot(vx, vy), q = Math.min(1, e.spd * (1.3 + (this.free(b.tx, b.ty) > this.room(e) ? .09 * this.glide(e, b.d) : 0)) / (v || 1)); e.vx = vx * q; e.vy = vy * q; e.ri = p.ri; e.rs = p.rs; e.dir = p.dir; return; }
    if (t < b.read) return this.rail(e, dt, 1);
    // Beaten to the spot by a step or two, he leaves his feet for it. A diving catch ends the play where he lands.
    const left = b.T - t, gap = Math.hypot(b.tx - e.x, b.ty - e.y), easy = this.free(b.tx, b.ty) > this.room(e) ? this.glide(e, b.d) * .32 : 0; if (!b.lay && left < LAY.t && gap > e.spd * (easy ? 1.1 : 1) * left + .95 + easy && gap < e.spd * LAY.v * left + 1.3) { b.lay = 1; e.dive = left + .12; }
    if (b.lay) { e.vx = (b.tx - e.x) / gap * Math.min(e.spd * LAY.v, gap / Math.max(left, dt)); e.vy = (b.ty - e.y) / gap * Math.min(e.spd * LAY.v, gap / Math.max(left, dt)); return; }
    let x = b.tx, y = b.ty; for (let j = Math.max(k, .6); j < 1; j += .04) { const bx = b.sx + (b.tx - b.sx) * j, by = b.sy + (b.ty - b.sy) * j; if (this.lift(j) < 2.3 && Math.hypot(bx - e.x, by - e.y) <= e.spd * Math.max(0, j * b.T - b.t) + .3) { x = bx; y = by; break; } } // the first spot on the ball's way down that he can reach
    this.go(e, x, clamp(y, .4, W - .4), dt, e.spd * 1.05, (b.short ? 28 : 23) + e.ag * 1.5); // on a short throw he plants and comes back at once
  },
  lift(k) { return 1.7 * (1 - k) + 1.2 * k + Math.sin(k * Math.PI) * this.ball.peak; }, // height of the ball at k, from 0 at the throw to 1 at the landing
  // Keep throwing to the same man and a defensive back may gamble on it: he cuts under the route for the pick. If the ball goes somewhere else,
  // or the route goes deep, he is out of the play and that receiver is open behind him.
  seen(p) { const G = this.G, j=G.jmpSides||(G.jmpSides=[null,null]), J = j[G.poss]||(j[G.poss]={n:0,w:{}}); J.n++; for (const k in J.w) J.w[k] *= .86; J.w[p.id] = (J.w[p.id] || 0) + .14; },
  jumper() {
    const J = this.G.jmpSides?.[this.G.poss]||(!this.G.jmpSides&&this.G.poss===this.G.my?this.G.jmp:null); if (!J || J.n < 6 || this.G.tut || this.ret || this.two || this.gl > .3) return; const all = sum(Object.values(J.w), x => x) || 1;
    for (const m of this.elig) { const s = (J.w[m.p.id] || 0) / all; if (s < .34 || !chance(clamp((s - .28) * 1.3, 0, .45) * (1 - this.deepHab()) * (.5 + .5 * dAt(ADAPT) + IQ.jump * this.iq()))) continue; const d = this.def.filter(e => e.r === 'DB' && !e.fs && !e.rush && (e.man === m || e.zone && Math.abs(e.y - m.y) < 7)).sort((a, b) => (a.man === m ? -9 : 0) - (b.man === m ? -9 : 0) + this.dist(a, m) - this.dist(b, m))[0]; if (d) d.jump = m; return; }
  },
  // How well a defender catches: his Hands rating for defensive backs, part of his coverage for linebackers.
  hawk(d) { return d.hn ?? (d.hn = this.Dn && !d.p.rand && d.p.att.hnd !== undefined ? this.Dn.e(d.p, 'hnd') : (d.cv || 3.5) * .7); },
  // Hands and route running together, 0 to 1: how well a man catches without breaking stride.
  touch(e) { const h = this.O.e(e.p, 'hnd'); return clamp(((e.p.att.rte ? h * .5 + this.O.e(e.p, 'rte') * .5 : h - .8) - 3) / 6, 0, 1); },
  flight(dt) {
    const b = this.ball; b.t += dt; const k = Math.min(1, b.t / b.T); b.x = b.sx + (b.tx - b.sx) * k; b.y = b.sy + (b.ty - b.sy) * k; b.h = this.lift(k);
    if (k > .12 && k < .93) for (const d of this.def) if (!d.eng && d.stun <= 0 && !d.bat && b.h < 2.5 && Math.hypot(d.x - b.x, d.y - b.y) < .85) { d.bat = 1; if (chance((.2 + (d.cv || 3) * .025) * Math.exp(.4 * (d.ck || 0)))) { if (chance((.015 + this.hawk(d) * .009) * clamp(.5 + .5 * (b.touch ?? 1), .7, 1.6) * Math.exp(.4 * (d.pk || 0)) * (d.jump === b.tgt && b.tgt ? 5 : 1))) { b.tx = b.x; b.ty = b.y; return this.pick(d); } this.res.pbu = d.p; return this.incomplete('Batted down'); } }
    const met = b.tgt && !b.slide && k > .6 && k < 1 && b.h < 2.3 && !(b.tgt.stun > 0) && Math.hypot(b.tgt.x - b.x, b.tgt.y - b.y) < .6; if (met) { b.tx = b.x; b.ty = b.y; } // he came back and met the ball early
    // With a defender on him he does not wait for it to come down: he goes up and takes it at its highest point he can reach.
    const high = !met && b.tgt && !b.lay && k > .82 && k < 1 && b.h < 2.7 && !(b.tgt.stun > 0) && Math.hypot(b.tgt.x - b.x, b.tgt.y - b.y) < 1.15 && this.def.some(d => !(d.stun > 0) && Math.hypot(d.x - b.tx, d.y - b.ty) < 2); if (high) { b.tx = b.x; b.ty = b.y; b.up = 1; } // the defender goes up with him
    if (k < 1 && !met && !high) return; const t = b.tgt, ds = this.def.filter(d => d.stun <= 0).map(d => [d, Math.hypot(d.x - b.tx, d.y - b.ty)]).sort((a, c) => a[1] - c[1]), [nd, dd] = ds[0] || [this.def[0], 99], inb = b.ty > 0 && b.ty < W && b.tx < 120; this.nearD = dd < 7 ? nd : null; this.res.air = b.tx - this.los;
    if (!inb) return this.incomplete('Out of bounds');
    const hnd=t?this.O.e(t.p,'hnd'):5,ct=t?grab(this.O,t.p)+clamp(((t.p.ht||73)-(nd.p.ht||72))*.1,-.5,.6):5,cv=nd.cv||3.5,hn=this.hawk(nd)-wxRule(this.G).hawk;
    const height=t?.p.ht||73,ag=t?.ag||5,valid=!!t&&!(t.stun>0)&&t.x<120&&t.y>=0&&t.y<=W;
    // Catch radius reflects reach, body control, and catch style. A ball beyond it
    // cannot be recorded as a drop merely because a target was identified.
    const physical=t?Math.hypot(t.x-b.tx,t.y-b.ty):99,reach=clamp(1.32+(height-73)*.039+(ag-5)*.032+(b.up?.28:0)+(b.lay?.42:0)+(t&&!b.lay&&dd>this.room(t)?.32*this.glide(t,b.d):0),1.03,2.35);
    const contested=dd<(b.up?2.55:2.12),ballReach=valid&&physical<=reach;
    const miss=()=>!t?'No receiver in range':t.stun>0?'Receiver was down':b.tx-t.x>reach*.65?'Overthrown':t.x-b.tx>reach*.65?'Behind receiver':Math.abs(b.ty-t.y)>reach*.65?'Thrown wide':'Just out of reach';
    if(!ballReach){
      if(dd<1.4&&narrow()<clamp(.12+(hn-5)*.025+(dd<.5?.06:0)+.08*clamp((b.touch??1)-1,0,1.5),.025,.4))return this.pick(nd);
      return this.incomplete(miss());
    }
    const stretch=clamp((physical-.42)/Math.max(.5,reach-.42),0,1),hard=b.lay||b.up||stretch>.52+(dd>this.room(t)?.12*this.glide(t,b.d):0);
    // Separate getting hands to the ball from actually securing it. Reaching on
    // the run or going up in traffic is a harder catch, not necessarily a drop.
    const stride=clamp(Math.hypot(t.vx,t.vy)/Math.max(1,t.spd),0,1),deep=clamp((b.d-18)/25,0,1),rte=this.O.e(t.p,"rte")||5;
    const reachProb=clamp(1-stretch*stretch*(b.lay?.32:.48)-stretch*stride*deep*.12+(ag-5)*.012+(rte-5)*.008+(gameArcade()?.05:0),.44,.998);
    if(!(narrow() < reachProb)){
      if(contested&&dd<physical&&chance(.09+hn*.009))return this.pick(nd);
      return this.incomplete(miss());
    }
    const contest=contested?(b.up?2.55:2.12)-dd:0,deny=contest*1.10*(.041+cv*.007+hn*.022)*(2-this.D.react*.75)*(b.short?1-.35*this.D.soft:this.aid().tight)*(this.aid().fight??1.2)*clamp(1.18-ct*.105,.15,.9)*clamp(.25+.75*(b.touch??1),.5,1.9)*Math.exp(.5*this.ckAt(nd)-.7*(b.zip||0))*(b.tgt&&b.tgt===this.hot?1+.6*this.hotK:1); // an accurate man puts it where only his receiver can get it
    // Down the field a defender who got to the spot is playing the ball too, and a second man makes it a jump ball in a crowd.
    const jump=contested?clamp((b.d-19)/9,0,1)*(.24*clamp(contest/1.2,0,1)+(ds[1]&&ds[1][1]<2.2?.12:0)+.24*this.deepHab())*Math.exp(.4*Math.max(-.4,this.ckAt(nd))-.7*(b.zip||0)):0;
    // A ball that missed its spot is behind him, low or high: harder to hold, and he loses his stride for it.
    const errant=clamp(((b.wild||0)-.9)*(.27-.016*hnd),0,.5);
    const hands=clamp(.959+(hnd-6)*.014-(hard?.07:0)-errant-stretch*.04-deep*stretch*.035-deny-jump-(contested&&t===this.hot?.07*this.hotK:0)-wxRule(this.G).hands*(1.5-.08*hnd)+(gameArcade()?.02:0),.18,.995);
    b.off=Math.max(stretch,clamp(((b.wild||0)-.5)/2,0,.8));
    if(narrow() < hands){
      if(contested)this.wonAt=this.pt;
      const toe=!b.lay&&Math.min(t.y,W-t.y)<(L.college?1.4:1.2)&&(t.y<MID?-t.vy:t.vy)>.3; // he gets his feet down and his momentum takes him out
      if(toe){this.res.catchStyle='toe-tap';this.caught(t);if(this.st==='live')this.dead('oob');return}
      if(!b.lay){this.res.catchStyle=b.up&&b.d>14&&contested?'high point':contested?'contested':b.d>24&&t.vx>3?'over the shoulder':hard?'extended':'clean';return this.caught(t)}
      this.res.catchStyle='diving';this.early=0;this.layAt=this.pt;this.wonAt=null;this.caught(t);if(this.st==='live'){this.dead('tackle',dd<1.6?nd:undefined);t.stun=9;}return;
    }
    if(contested){if(dd<1.6&&narrow()<clamp(.10+(hn-5)*.023+(dd<physical?.05:0),.02,.30)*clamp(.5+.5*(b.touch??1),.7,1.6)*Math.exp(.4*(nd.pk||0)-.35*(b.zip||0)))return this.pick(nd);this.res.pbu=nd.p;return this.incomplete('Contested - broken up');}
    if(hard)return this.incomplete('Could not secure catch');
    this.res.drop=1;return this.incomplete('Dropped');
  },
  caught(t) { this.st = 'live'; this.carrier = t; this.res.k = 'pass'; this.res.tgt = t.p; this.catchX = t.x; this.gotAt = this.pt; this.path = 0; this.hole = null; this.rac = this.O.c.os === 'Track Meet' && t !== this.te ? clamp(this.O.need + .35, 0, 1) : 0; if (this.rac) this.burst = .8 * this.rac; { const v = Math.hypot(t.vx, t.vy), a = v > .5 ? Math.atan2(t.vy, t.vx) : 0, s = clamp(v, t.spd * (.6 + .35 * this.touch(t)), t.spd); // Reaching for one costs a man with poor hands his stride. Good hands put it away without looking, and he is upfield before they react (this.sure).
    const hit = !this.ball?.short && this.res.air >= 15 && this.def.some(d => !d.eng && !(d.stun > 0) && this.dist(d, t) < 1.7) ? .55 : 1 - .4 * (this.ball?.off || 0) * (1 - clamp((this.O.e(t.p, 'hnd') - 3) / 6, 0, 1)); t.vx = Math.cos(a) * s * hit; t.vy = Math.sin(a) * s * hit; this.traffic = hit === .55; this.sure = this.res.air >= 15 || this.free(t.x, t.y) < 1.7 ? 0 : clamp((this.O.e(t.p, 'hnd') - 6.5) / 2.5, -1, 1); this.gather = this.pt + .22 * Math.max(0, this.sure) * (t === this.rb ? BACK_GATHER : 1); let n = null, q = 6; for (const d of this.def) if (!d.eng && !(d.stun > 0) && this.dist(d, t) < q) { q = this.dist(d, t); n = d; } const side = t.y < 3 ? 1 : t.y > W - 3 ? -1 : n ? n.y > t.y ? -1 : 1 : Math.sign(a) || 1; this.turnA = Math.abs(a) < 2.2 ? a : side > 0 ? a > 0 ? a : a + Math.PI * 2 : a < 0 ? a : a - Math.PI * 2; } t.lane = 0; t.eng = null; SND.play(this.ball?.up ? 'leap' : 'catch', t.x - this.los); buzz(12); for (const d of this.def) { d.delay = Math.max(0, (.15 + (this.ball?.short ? .12 * this.D.soft : 0) + rnd(0, .14)) * this.D.react * (this.D.close ?? .6) - (this.dist(d, t) < 2.5 ? .1 : 0)) * clamp(1 - (d.cv - 7) * .07, .82, 1.08); d.tried = this.pt - (this.dist(d, t) < 1.8 ? .34 * (this.D.shut || 0) : 0); if (this.traffic && this.dist(d, t) < 2.2) { d.delay = 0; d.tried = this.pt - .3; } } // a deep ball caught in traffic: he has to go up for it, and the men there are on him at once
    this.ui.carrying(); if (t.x >= 110) return this.dead('td'); this.playEarly(); },
  incomplete(m) { this.res.k = 'inc'; this.res.air??=this.ball.tx-this.los; this.res.miss=m;this.res.tgt = this.ball.tgt?.p; this.dead('inc', null, m); },
  // Picked off. Unless he is in the end zone he runs it back, and your offense has to bring him down.
  pick(d) {
    this.res.k = 'int'; this.res.air??=this.ball.tx-this.los; this.res.by = d.p; this.res.tgt = this.ball.tgt?.p; this.carrier = d; if (this.two || this.G.tut || this.ball.tx >= 109) return this.dead('int', d);
    this.ir = 1; this.irT = 0; this.st = 'live'; this.passing = false; this.handed = 1; this.aim = null; this.path = 0; this.hole = null; this.irX = this.ball.tx = d.x; this.ball.ty = d.y = clamp(d.y, .6, W - .6); d.vx *= .3; this.msg = { t: d.jump && d.jump === this.ball.tgt ? 'He jumped the route!' : 'Intercepted!', big: -1 }; SND.play('int'); buzz(30);
    for (const e of this.ents) { e.eng = null; e.bite = 0; if (e.stun < 5) e.stun = Math.min(e.stun, .4); if (!e.sd) e.delay = rnd(.2, .55); }
  },
  pickRun(dt) {
    const G = this.G, c = this.carrier, sec = Math.ceil(G.t); tick(G, G.t > 0 ? Math.min(dt * 1.15, G.t) : 0); if (Math.ceil(G.t) !== sec) this.ui.hud(); this.pt += dt; this.irT += dt; if (this.irT > .8) this.msg = null;
    let near = null, nd = 5; for (const e of this.ents) if (!e.sd && !(e.stun > 0)) { const q = this.dist(e, c); if (e.x < c.x + .5 && q < nd) { nd = q; near = e; } }
    for (const e of this.ents) {
      if (e.stun > 0) { e.stun -= dt; e.vx *= .86; e.vy *= .86; }
      else if (e === c) this.go(c, c.x - 6, clamp(c.y + (near ? (Math.sign(c.y - near.y) || 1) * 3.2 : 0), 1.2, W - 1.2), dt, c.spd * .92, 13); // away from the closest man
      else if (e.sd) { let t = null, b = 7; for (const o of this.ents) if (!o.sd && o.x < c.x + 1 && this.dist(o, e) < b) { b = this.dist(o, e); t = o; } t ? this.go(e, t.x, t.y, dt, e.spd * .75) : this.go(e, c.x - 5, e.y, dt, e.spd * .6); }
      else if (e.delay > 0) { e.delay -= dt; e.vx *= .94; e.vy *= .94; }
      else { const t = Math.min(1.2, this.dist(e, c) / (e.spd + 3)); this.go(e, c.x + c.vx * t, c.y + c.vy * t, dt, e.spd * (e.r === 'OL' ? .95 : 1), 15); }
      e.x += e.vx * dt; e.y = clamp(e.y + e.vy * dt, .2, W - .2);
    }
    this.spread(dt); const done = (e, td) => { this.res.ret = Math.round(clamp(this.irX - c.x, -9, 99)); this.res.dtd = td; if (e) { c.stun = e.stun = 9; this.dust(c, 10); SND.play('hit'); } this.dead('int', c); };
    if (c.x <= 10) return done(null, true); if (this.irT > 7) return done();
    for (const e of this.ents) if (!e.sd && !(e.stun > 0) && this.dist(e, c) < 1.02) { if (chance(e.r === 'QB' ? .6 : .82)) return done(e); e.stun = 1; }
  },
  // ---- the whistle ----
  // The play is over: what it was, then everything that waits for it (the pace setting, clips, the timeout button).
  dead(how, d, m) {
    const was = this.st === 'dead', T = this.trk; if (how === 'sack' && T?.qb0 && this.qb !== T.qb0 && !was) { how = 'tackle'; this.res.k = 'run'; this.passing = false; } // the man with the ball on a trick play is a runner
    this.whistle(how, d, m); this.deadT /= R23.opts.speed || 1; if (!POL.prefs.motion) { this.shake = 0; this.parts = []; } if (!was) v3RememberClip(this);
    if (this.st === 'dead' && !Tut.on && !this.two && !this.ret && !this.res.oob && ['run', 'pass', 'sack'].includes(this.res.k) && !this.res.td && this.G.to[this.ui.mine] > 0) $('#pre').innerHTML = this.ui.toBtn(true);
    if (!was && this.st === 'dead' && !Tut.on && v3ValidClip(V3.lastClip)) $('#pre')?.insertAdjacentHTML?.('beforeend', '<button class="tt304-highlight" data-a="v3saveClip|last">Save highlight</button>');
  },
  whistle(how, d, m) {
    if (this.st === 'dead') return; const r = this.res, c = this.carrier; this.st = 'dead'; LVUP = 0; this.deadAt = this.t; this.deadT = how === 'inc' ? .7 : WHISTLE; this.how = how; r.oob = how === 'oob' || (how === 'tackle' && !!c && !!d && Math.min(c.y, W - c.y) < 1.3 && (c.y < MID ? d.y > c.y - .2 : d.y < c.y + .2)); // hit on the sideline by a man inside him: he is knocked out of bounds
     let x = how === 'int' ? this.ball.tx : c ? c.x : this.los; if (how === 'td') x = 110; r.y = how === 'inc' ? 0 : Math.round(clamp(x, 0, 110) - this.los); if (how !== 'td' && how !== 'int' && this.los + r.y >= 110) r.y = Math.round(110 - this.los) - 1; if (how === 'td') r.y = 110 - this.los;
    if (how === 'sack' && r.y >= 0) r.y = -1; r.td = how === 'td'; r.tack = d && d.p; r.car = r.k === 'run' ? c.p : undefined; r.yac = this.catchX ? Math.max(0, x - this.catchX) : 0; r.yco = this.hitAt && r.k === 'run' ? Math.max(0, x - this.hitAt) : 0;
    if (how === 'tackle' && d) { const a=this.def.filter(e=>e!==d&&!e.eng&&!(e.stun>0)&&this.dist(c,e)<1.55).sort((a,b)=>this.dist(a,c)-this.dist(b,c))[0];if(a&&!r.oob)r.assist=a.p; const pw = c.p.att.pow ? this.O.e(c.p, 'pow') : 4.5; if (chance(clamp(.013 - pw * .00065 + (this.jukeT > 0 ? .003 : 0)+(100-(c.p.cond||100))*.00006+(d.tk-6)*.0004, .003, .025) * wxRule(this.G).fum) && r.k === 'run' && !this.two && this.los + r.y > 11) { if (chance(.42)) r.loose = 1; else { r.k = 'fum'; r.y = Math.min(r.y, 109 - this.los); } } c.stun = 9; d.stun = 9; this.shake = 2; SND.play('hit'); this.dust(c, 10); buzz(25); }
    if (how === 'sack') { if (this.los + r.y > 11 && !this.two && !this.G.tut && chance(clamp(.115 - this.O.e(c.p, 'poi') * .007, .03, .1))) { if (chance(.5)) r.loose = 1; else { r.k = 'fum'; r.strip = 1; } } c.stun = 9; this.shake = 3; SND.play('hit', 1); SND.play('sack'); this.dust(c, 12); buzz(40); } const gain = r.y; const first = gain >= this.togo && !this.two;
    let t, big = 0; if (how === 'td') { t = this.two ? 'Two points!' : 'Touchdown!'; big = 1; SND.play(this.two ? 'two' : 'td'); buzz([40, 60, 40]); this.confetti(); this.deadT = 2; } else if (r.k === 'fum') { t = r.strip ? 'Strip sack! Defense ball' : 'Fumble! Defense ball'; big = -1; SND.play('fumble'); this.deadT = 1.35; } else if (r.loose) { t = 'Fumble! You got it back'; big = .5; SND.play('recover'); this.deadT = 1.35; } else if (how === 'int') { t = r.dtd ? 'Pick six!' : this.ir && r.ret > 0 ? `Intercepted, back ${r.ret}` : 'Intercepted!'; big = -1; if (!this.ir) SND.play('int'); this.deadT = this.ir && !r.dtd ? 1 : 1.4; } else if (how === 'sack') { t = `Sacked, ${gain} yards`; big = -1; } else if (how === 'inc') { t = m || 'Incomplete'; SND.play(t === 'Dropped' ? 'drop' : /^B/.test(t) ? 'bat' : 'bounce'); } else { t = gain === 0 ? 'No gain' : `${gain > 0 ? '+' : ''}${gain} yard${Math.abs(gain) === 1 ? '' : 's'}`; if (r.oob) t += ', out of bounds'; if (first) { t = r.oob ? 'First down, out of bounds' : 'First down!'; SND.play('first'); big = .5; } }
    if (!this.two && r.k !== 'int' && r.k !== 'inc' && this.los + r.y <= 10) { t = 'Safety!'; big = -1; r.saf = 1; this.deadT = 1.6; SND.play('safety'); }
    if(r.catchStyle&&r.catchStyle!=='clean'&&r.k==='pass'&&how!=='td'&&how!=='int')t+=' · '+r.catchStyle;this.msg = { t, big }; if (how !== 'td') SND.play('whistle');
  },
  finish() {
    try { hlFinish(this); } catch (e) { console.warn('Highlight', e); }
    { const G = this.G, n = this.play?.n, r = this.res; if (n && !this.ret && !G.tut && !this.two && r?.k && !this.gave) { const a = (G.sitDay ||= [{}, {}])[G.poss], d = a[n] ||= { n: 0, y: 0 }; d.n++; d.y += r.k === 'int' ? -15 : r.y || 0; } G.milk = 0; } // what each play has done today: js/situations.js
    if (this.ret) return this.endReturn(); const G = this.G, r = this.res; if (r.td && this.changed) G.audTd = 1; if (this.two) { say(G, r.td ? 'Two-point try is good' : 'Two-point try fails', 1); doPat(G, !!r.td, true); return this.reset(); }
    if (this.presser && this.passing && r.k !== 'run') { r.presBy = this.presser.p; r.beat = this.beat?.p; } if (r.k !== 'run') r.cov = this.nearD?.p||r.pbu; if (r.k === 'fum' && !r.car) r.car = this.carrier.p; if (this.nearD == null && r.k === 'pass') r.cov = null; this.ui.lastP = (r.car || r.tgt || this.qb.p).id; const o = { ...r, secs: 0, ret: r.k === 'int' ? r.ret ?? Math.round(expo(6)) : 0 }; this.note(this.gave || r.k === 'run' || r.k === 'fum' && !r.strip ? 'r' : (r.air ?? 0) >= 15 ? 'd' : 's',r.car===this.qb.p&&!r.strip); statPlay(G, o);
    const q = nm(this.qb.p), w = r.tgt && nm(r.tgt); say(G, r.k === 'sack' ? `${nm(r.tack)} sacks ${q} for ${-r.y}` : r.k === 'inc' ? `${q} incomplete${w ? ' to ' + w : ''}${r.miss?' · '+r.miss:''}` : r.k === 'int' ? `${nm(r.by)} intercepts ${q}${r.dtd ? ' and takes it all the way back' : r.ret > 0 ? ` and returns it ${r.ret}` : ''}` : r.k === 'pass' ? `${q} to ${w} for ${r.y}${r.td ? ', touchdown!' : ''}` : r.k === 'fum' ? r.strip ? `${nm(r.tack)} strips ${q}` : `${nm(r.car)} fumbles` : `${nm(r.car)} runs for ${r.y}${r.td ? ', touchdown!' : ''}`, r.td || r.k === 'int' || r.k === 'fum');
    G.running = !(r.k === 'inc' || r.oob || r.td || r.k === 'int' || r.k === 'fum'); const out = applyPlay(G, o); if (out === 'downs') { say(G, 'Turnover on downs'); G.running = false; } if (out === 'safety') { say(G, 'Safety. Two points for the defense', 1); G.running = false; } if (G.newQ) { G.running = false; } G.log.at(-1).sc = [...G.sc]; if(this.ttTimeout&&G.running&&!G.over&&G.to[this.ui.mine]>0){G.to[this.ui.mine]--;G.running=false;SND.play('timeout');toast('Timeout. The clock stops.')} this.ttTimeout=false;this.reset();
  },
  reset0() { this.reset(1); }, // clears a play without moving the game on
  reset(quiet) { this.hail = null; this.clearTrick(); LVUP = 0; this.noRun = 0; if (this.D) this.D = dRow(); this.dv = null; this.sideways = 0; this.edge = null; this.slot = null; this.space = 0; this.sch = ''; this.ir = 0; this.broke = 0; this.brokeAt = null; this.box = 0; this.light = 0; this.keys = {}; this.handed = 0; this.early = 0; this.scram = 0; this.spun = 0; this.nextJ = 0; this.chain = 0; this.lastJ = -9; this.edgeAt = null; this.gather = 0; this.sure = 0; this.lastMove = null; this.lastJDir = 0; this.lastFake = -9; this.cutSlip = false; this.jukeDur=0; this.carry = 0; this.soon = 0; this.stepOut = false; this.ghosts = []; this.hitAt = null; this.turnA = 0; this.layAt = null; this.catchX = null; this.wonAt = null; this.presser = this.beat = null; this.t0 = 0; this.pt = 0; this.jukeT = 0; this.cutT = 0; this.slipT = 0; this.slipAt = null; this.hes = null; this.hv = null; this.burst = 0; this.nearD = null; this.gotAt = 0; this.path = 0; this.hole = null; this.rac = 0; if (!quiet) this.ui.next(); },
  // ---- kicking: the first tap stops the power bar, the second stops the swinging arrow ----
  kick(kind) {
    const G = this.G, xp = kind === 'xp', d = xp ? (L.college?20:33) : fgDist(G), o = G.tm[G.poss], D = G.tm[1 - G.poss], k = o.lu.K[0], x = 120 - d, ks = this.kit[G.poss], kd = this.kit[1 - G.poss], v = this.wide();
    this.K = { kind, d, k, x, acc: o.e(k, 'kac'), rng: 44 + o.e(k, 'leg') * 2.1 - (this.wx === 'snow' ? 2 : 0), wind: wxKick(this.G, kickLv()), ph: 0, a: 0, p: 0, t: 0, pt: 0, cam: clamp(x - v * .2, -5, 125 - v) }; if (d > v * .78) this.K.cam = clamp(x - v * .3, -5, 125 - v);
    const M = (p, sd, x, y, r) => ({ p, sd, x, y, hx: x, hy: y, vx: 0, vy: 0, fx: 0, stun: 0, r, face: sd ? -1 : 1, spr: manSprites(sd ? kd : ks, p.sk || 0, r === 'OL' || r === 'DL') });
    this.ents = [...[...o.ol, o.lu.TE[0], ...o.lu.RB].map((p, i) => M(p, 0, x + 6.6, MID + (i - 3.5) * 1.7, 'OL')), ...[...D.lu.DL, ...D.lu.LB].map((p, i) => M(p, 1, x + 8.4, MID + (i - 3) * 2, 'DL')), M(o.lu.WR[0], 0, x + .3, MID - .8, 'H'), M(k, 0, x - 2.6, MID + 1.4, 'K')]; this.kicker = this.ents.at(-1);
    this.carrier = null; this.play = null; this.ball = null; this.st = 'kick'; this.msg = null; if (Math.abs(this.cam - this.K.cam) > 45) this.cam = this.K.cam; this.ui.hud();
    if (kind !== 'punt' && handsOff()) this.K.auto = { good: chance(xp ? clamp((L.college ? .93 : .9) + o.e(k, 'kac') * .009, 0, .99) : fgProb(o, d, G)) }; // you only play the offense: the kick is the kicker's own
  },
  kickTap() {
    if (this.K.auto) return;
    if (this.K.kind === 'punt') return this.puntTap();
    const K = this.K; if (this.st !== 'kick' || K.t < .35) return; if (K.ph === 0) { K.ph = 1; K.t = .1; SND.play('power'); K.cam = Math.max(K.cam, 125 - this.wide()); } // look at the posts while aiming
    else if (K.ph === 1) { K.ph = 2; K.t = 0; this.toKicker(); const reach = K.rng * (.45 + K.p * .6); K.off = (K.a + K.wind * .2 + gauss(0, (11 - K.acc) * .1)) * Math.max(.75, K.d / 38); K.short = reach < K.d; K.good = !K.short && Math.abs(K.off) < POST; K.dur = .75 + K.d * .017; K.end = K.short ? 120 - (K.d - reach) - 1 : 122; }
  },
  // The moment the foot meets the ball.
  struck(punt) { const K = this.K; if (K.ph === 2 && K.t >= KICK_T && !K.hit) { K.hit = 1; SND.play('kick'); buzz(20); this.thump(K.x, MID - (punt ? .6 : 0)); } },
  kickUpdate(dt) {
    const K = this.K; if (K.auto && K.ph === 0 && K.t > .9) { K.ph = 2; K.t = 0; this.toKicker(); K.good = K.auto.good; K.short = !K.good && K.d > K.rng; K.off = K.good ? rnd(-.6, .6) * POST : (chance(.5) ? 1 : -1) * (POST + rnd(.3, 2.5)); K.dur = .75 + K.d * .017; K.end = K.short ? 120 - Math.min(8, K.d - K.rng) - 1 : 122; }
    if (K.kind === 'punt') return this.puntUpdate(dt);
    const me1 = this.kicker; K.t += dt; if (K.ph === 0) { K.pt += dt * (1.05 + kickLv() * .12); const c = K.pt % 2; K.p = c < 1 ? c : 2 - c; } if (K.ph === 1) K.a = Math.sin(K.t * (3.4 - K.acc * .13 + kickLv() * .3) * clamp(.9 + (K.d - 33) * .02, .9, 1.5)) * 7;
    if (K.ph === 2) { const run = K.t < KICK_T ? 1 : 0; me1.vx = run * 5.1; me1.vy = run * -2.9; me1.x += me1.vx * dt; me1.y += me1.vy * dt; this.struck(); if (K.t > KICK_T) { const v = this.wide(), k = clamp((K.t - KICK_T) / K.dur, 0, 1), bx = K.x + (K.end - K.x) * k; K.cam = Math.max(K.cam, clamp(bx - v * .45, -5, 125 - v)); } for (const e of this.ents) if (e !== me1 && e.r !== 'H') e.x += (e.sd ? -.5 : .25) * dt; }
    if (K.ph === 2 && K.t > K.dur + KICK_T && !K.said) { K.said = 1; this.msg = { t: K.good ? "It's good!" : K.short ? 'Short!' : K.off>0?'Wide left!':'Wide right!', big: K.good ? 1 : -1 }; SND.play(K.good ? 'good' : !K.short && Math.abs(K.off) < POST + .45 ? 'doink' : 'miss'); }
    if (K.ph === 2 && K.t > K.dur + KICK_T + 1.1) { const G = this.G; this.st = 'idle'; if (K.kind === 'xp') { rec(G, K.k, 'xpa'); if (K.good) rec(G, K.k, 'xpm'); else say(G, `${nm(K.k)} misses the extra point`); doPat(G, K.good); } else doFg(G, K.good, K.d); G.running = false; this.msg = null; this.ents = []; this.reset(); }
  },
  // ---- effects ----
  dust(e, n) { for (let i = 0; i < n; i++) this.parts.push({ x: e.x + rnd(-.4, .4), y: e.y + rnd(-.1, .3), vx: rnd(-3, 3), vy: rnd(-3, .5), g: 9, l: rnd(.2, .45), k: this.wx === 'snow' ? '#ffffff' : pick(['#8cc872', '#3d7f35', '#a08c5b']) }); },
  confetti() { const t = T(me()); for (let i = 0; i < 90; i++) this.parts.push({ x: this.cam + rnd(0, this.wide()), y: rnd(-8, 2), vx: rnd(-2, 2), vy: rnd(2, 9), g: 3, l: rnd(1.4, 2.4), k: pick([t.c1, t.c2, '#ffd23f', '#ffffff']), z: 2 }); },
  // ---- drawing ----
  draw() {
    const g = this.g; if (!this.VW) return; this.cx = Math.round(this.cam * PXX); this.scene(); g.save(); if (this.shake > .3) g.translate(Math.round(rnd(-this.shake, this.shake)), Math.round(rnd(-this.shake, this.shake))); if (this.rp) this.zoomIn(); this.drawField();
    const pre = this.st === 'pre', set = pre && !this.ret; if (this.st === 'kick') this.drawKickGround();
    if (set && !this.ret) this.drawRoutes(); else if (this.path && this.st === 'live') { g.globalAlpha = .45; this.drawRoutes([this.rb]); g.globalAlpha = 1; } if (this.ents.length && this.st !== 'kick' && this.rb && this.canGive() && (set || !pre)) this.drawCircle(this.rb);
    if (this.st === 'air') { const b = this.ball; g.fillStyle = 'rgba(0,0,0,.32)'; g.fillRect(this.sx(b.x) - 2, this.sy(b.y), 5, 2); this.mark(b.tx, b.ty, '#ffe14d'); }
    if (this.aim?.on && this.st === 'live') this.drawAim(1);
    if (this.how === 'inc' && this.st === 'dead' && this.ball) this.mark(this.ball.tx, this.ball.ty, '#ff3b2f');
    const who = this.st === 'air' ? null : this.st === 'kick' ? this.kicker : this.st === 'idle' ? null : this.carrier; if (who && !who.sd && this.st === 'live') this.ring(who, '#ffffff');
    for (const e of [...this.ents].sort((a, b) => (a.zy ?? a.y) - (b.zy ?? b.y))) this.drawMan(e, pre);
    if (who && !who.sd && this.canMove()) { const X = this.sx(who.x), Y = this.sy(who.y) - 28; for (let i = 0; i < 6; i++) { g.fillStyle = '#0a1030'; g.fillRect(X - 6 + i, Y + i - 1, 13 - i * 2, 3); } for (let i = 0; i < 5; i++) { g.fillStyle = '#ffd23f'; g.fillRect(X - 4 + i, Y + i, 9 - i * 2, 1); } } // a small arrow over the runner, on top of any pile
    if (set) { this.tags(); const e = this.qb; if (e.say && this.t - e.say.at < 1.1) this.text(e.say.t, this.sx(e.x), this.sy(e.y) - 32, e.say.c, 19); } // names, and the new route's name after a tap: see js/presnap.js
    if (set || this.st === 'live' || this.st === 'air') for (const e of this.def) if (!e.p.rand && stars(e.p) >= 4 && !(e.stun > .45) && !(e.bite > 0)) this.elite(e);
    if (set) { for (const e of [this.qb, ...this.elig]) if (stars(e.p) >= 4 && !(e.say && this.t - e.say.at < 1.1)) this.star(this.sx(e.x), this.sy(e.y) - 29); if (this.lineT < 1.3 && !this.two && !this.ret) this.pill(`${['', '1st', '2nd', '3rd', '4th'][this.G.dn]} & ${110 - this.los <= this.togo + .05 ? 'Goal' : Math.max(1, Math.round(this.togo))}`); }
    if (who && !who.sd && !(set && this.lineT < 1.3)) this.named(who.p, who); if (who && !who.sd && this.O && this.st !== 'kick' && !who.p.rand && !(set && this.lineT < 1.3)) this.gas(who.p);
    if (this.st === 'live' && !this.passing && !this.handed) { const k = clamp((this.t0 - this.giveAt) / TOSS, 0, 1), q = this.qb, b = this.rb; this.drawBall(this.sx(q.x + (b.x - q.x) * k), this.sy(q.y + (b.y - q.y) * k) - Math.round((1 + Math.sin(k * Math.PI) * .5) * PXY)); }
    if (this.aim?.on && this.st === 'live') this.drawAim(0); if (this.st === 'air') { const b = this.ball; for (let i = 1; i < 6; i++) { const k = b.t / b.T - i * .035; if (k < 0) break; g.fillStyle = `rgba(255,255,255,${.5 - i * .08})`; g.fillRect(this.sx(b.sx + (b.tx - b.sx) * k) - 1, this.sy(b.sy + (b.ty - b.sy) * k) - Math.round((1.7 * (1 - k) + 1.2 * k + Math.sin(k * Math.PI) * b.peak) * PXY) - 1, 3, 2); } this.drawBall(this.sx(b.x), this.sy(b.y) - Math.round(b.h * PXY)); } if (this.how === 'inc' && this.st === 'dead' && this.ball) this.drawBall(this.sx(this.ball.tx), this.sy(this.ball.ty));
    if (this.layAt != null && this.carrier && !this.rp && this.how !== 'inc') this.text('Diving catch!', clamp(this.sx(this.carrier.x), 60, this.VW - 60), Math.max(TOP + 12, this.sy(this.carrier.y) - 66), '#ffd23f', 17);
    if (this.slipAt != null && this.carrier && !this.carrier.sd && !this.rp && this.st === 'live' && this.pt - this.slipAt < .7) this.text('Slipped!', clamp(this.sx(this.carrier.x), 60, this.VW - 60), this.sy(this.carrier.y) - 32, '#9fd4ff', 17);
    if (this.wonAt != null && this.carrier && this.st !== 'air' && this.pt - this.wonAt < .9) this.text('Contested catch!', clamp(this.sx(this.carrier.x), 60, this.VW - 60), this.sy(this.carrier.y) - 30, '#ffd23f', 17);
    if (this.st === 'dead' && !this.rp && this.carrier && (this.res.k === 'fum' || this.res.loose)) { const k = Math.min(1, this.t - (this.deadAt || 0)), c = this.carrier; this.drawBall(this.sx(c.x + .4 + k * 1.3), this.sy(c.y + k * .9) - Math.round(Math.abs(Math.sin(k * 9)) * 13 * (1 - k))); } if (this.brokeAt != null && this.carrier && !this.carrier.sd && !this.rp && this.st !== 'air' && this.pt - this.brokeAt < .8 && this.st === 'live') this.text('Broken tackle!', clamp(this.sx(this.carrier.x), 60, this.VW - 60), this.sy(this.carrier.y) - 32, '#ffd23f', 17);
    if (this.st === 'kick') this.drawKickAir(); for (const p of this.parts) { g.fillStyle = p.k; g.fillRect(this.sx(p.x), this.sy(p.y), p.z || 1, p.z || 1); }
    this.weather(); g.restore(); if (this.rp) this.replaySign(); else if (this.msg) this.banner();
  },
  // How much energy the player with the ball has left.
  // The man with the ball, and his numbers today right next to his name. Nobody else's are shown.
  named(p, e) { const n = `${nm(p)} (${spotOf(p)})`; this.text(n, 14, VH - 7, '#ffffff', 17, 'left'); const w = this.g.measureText(n).width, s = this.G.tut ? '' : this.ui.day?.(p, this.gained(e)); if (!s) return; let x = 14 + w + 10, y = VH - 7, end = this.VW - 8; const pre = $('#pre'), c = this.cv; if (pre?.offsetWidth && this.sc) { const a = pre.getBoundingClientRect(), b = c.getBoundingClientRect(); if (a.bottom > b.bottom - 34 && a.top < b.bottom) end = Math.min(end, (a.left - b.left) / this.sc - 8); } const len = this.g.measureText(s).width; if (17 * (end - x) / len < 12) { x = 14; y = VH - 34; end = this.VW - 8; } this.text(s, x, y, '#ffe3a3', clamp(Math.floor(17 * (end - x) / len), 11, 17), 'left'); },
  // What this play has added so far, so his line moves with him: a carry or a catch, and the yards from the line of scrimmage.
  gained(e) {
    const r = this.res, done = this.st === 'dead' || this.rp; if (this.two || this.ret || !e || e.sd || !(done || this.st === 'live')) return null;
    const y = done ? r.y : Math.round(clamp(e.x, 0, 110) - this.los), td = done && r.td ? 1 : 0; if (r.k === 'pass') return r.tgt === e.p ? { rc: 1, rcy: y, rctd: td } : null;
    return (done ? r.car === e.p && !r.strip : r.k === 'run') ? { ra: 1, ry: y, rtd: td } : null;
  },
  gas(p) { const g = this.g, k = 1 - clamp((this.O.tr[p.id] || 0) * (1.3 - (p.att.sta ?? 5) * .11) / 1.4, 0, .95), w = 54, x = 14, y = VH - 28; g.fillStyle = '#0a1030'; g.fillRect(x - 1, y - 1, w + 2, 6); g.fillStyle = '#33544c'; g.fillRect(x, y, w, 4); g.fillStyle = k > .6 ? '#7af095' : k > .3 ? '#ffb347' : '#ff7a6b'; g.fillRect(x, y, Math.round(w * k), 4); },
  text(s, x, y, c = '#fff', z = 12, al = 'center') { const g = this.g; g.font = `${z}px "Jersey 15", monospace`; g.textAlign = al; g.lineJoin = 'round'; g.lineWidth = Math.max(2, z / 7); g.strokeStyle = '#0a1030'; g.strokeText(s, x, y); g.fillStyle = c; g.fillText(s, x, y); },
  banner() { // big moments get the wide band; an ordinary gain just floats up from the spot
    const m = this.msg, g = this.g; if (m.big === 0 && this.how !== 'inc') { const c = this.carrier; if (c) this.text(m.t, clamp(this.sx(c.x), 40, this.VW - 40), this.sy(c.y) - 26 - Math.min(14, (WHISTLE - this.deadT) * 30), '#ffffff', 19); return; }
    const c = this.carrier, near = c && this.sy(c.y) < 128, y = near ? VH - 104 : innerHeight > innerWidth ? 4 : 42, h = 50; g.fillStyle = 'rgba(8,12,24,.82)'; g.fillRect(0, y, this.VW, h); this.text(m.t.toUpperCase(), this.VW / 2, y + 38, m.big > 0 ? '#ffe14d' : m.big < 0 ? '#ff9a8a' : '#ffffff', Math.min(42, this.VW / (m.t.length * .56)));
  },
  // Goal posts: a padded base in the home colors, a curved neck, a raised crossbar and two tall uprights with ribbons.
  drawPosts() {
    const g = this.g, hc = T(this.G.h).c1; for (const [x, s] of [[120, 1], [0, -1]]) {
      const X = this.sx(x) - s * 6, lift = 20, k = 19, up = 66, a = this.sy(MID - POST), b = this.sy(MID + POST), m = this.sy(MID); if (X < -60 || X > this.VW + 60) continue;
      const A = [X - s * k, a - lift], B = [X + s * k, b - lift], C = [X, m - lift], base = X - s * 15, win = this.st === 'kick' && this.K.said && this.K.good && x === 120, y0 = win && Math.floor(this.t * 8) % 2 ? '#fff6b8' : '#ffd23f';
      g.fillStyle = 'rgba(0,0,0,.28)'; g.fillRect(base - 7, m - 1, 15, 5); this.line(A[0], a + 2, B[0], b + 2, 'rgba(0,0,0,.25)', 3);
      const bar = (p, q, c, w) => this.line(p[0], p[1], q[0], q[1], c, w), post = p => { g.fillStyle = '#4a3300'; g.fillRect(p[0] - 3, p[1] - up - 1, 7, up + 4); g.fillStyle = '#c98f14'; g.fillRect(p[0] - 2, p[1] - up, 5, up + 2); g.fillStyle = y0; g.fillRect(p[0] - 2, p[1] - up, 3, up + 2); g.fillStyle = '#ff6b2c'; const f = Math.round(Math.sin(this.t * 5 + p[1])); g.fillRect(p[0] + 3, p[1] - up + 1, 7, 3); g.fillRect(p[0] + 9, p[1] - up + 1 + f, 4, 3); };
      post(A); const neck = [[base, m - 10], [base, m - 14], [base + s * 5, m - lift + 1], C];
      for (const [c, w] of [['#4a3300', 8], ['#c98f14', 5]]) for (let n = 1; n < neck.length; n++) bar(neck[n - 1], neck[n], c, w);
      g.fillStyle = '#0a1030'; g.fillRect(base - 6, m - 13, 13, 16); g.fillStyle = hc; g.fillRect(base - 5, m - 12, 11, 14); g.fillStyle = 'rgba(255,255,255,.35)'; g.fillRect(base - 5, m - 12, 3, 14);
      bar(A, B, '#4a3300', 8); bar(A, B, '#c98f14', 5); bar([A[0], A[1] - 1], [B[0], B[1] - 1], y0, 2); post(B);
    }
  },
  // A sign over the men to watch: a lock for a lockdown corner, a flame for a linebacker, a bolt for a lineman. Four stars or better.
  elite(e) {
    const g = this.g, x = this.sx(e.x) - 5, y = this.sy(e.y) - 37, [art, c, d] = { DB: [['..####..', '.##..##.', '.##..##.', '########', '###..###', '###..###', '########'], '#ffe14d', '#0a1030'], LB: [['...#....', '..##.#..', '.######.', '.######.', '###..###', '##....##', '.######.'], '#ff7a2f', '#2a0d00'], DL: [['....###.', '...###..', '..###...', '.######.', '...###..', '..##....', '.##.....'], '#7fe3ff', '#07213a'] }[e.r] || []; if (!art) return;
    g.fillStyle = d; g.fillRect(x - 2, y - 1, 13, 10); g.fillRect(x - 1, y - 2, 11, 12); g.fillStyle = c; art.forEach((r, j) => { for (let i = 0; i < 8; i++) if (r[i] === '#') g.fillRect(x + i, y + j, 1, 1); });
  },
  line(x, y, x2, y2, c, w) { const g = this.g, n = Math.max(1, Math.ceil(Math.max(Math.abs(x2 - x), Math.abs(y2 - y)) / 2)); g.fillStyle = c; for (let i = 0; i <= n; i++) g.fillRect(Math.round((x + (x2 - x) * i / n) / 2) * 2 - (w >> 1), Math.round((y + (y2 - y) * i / n) / 2) * 2 - (w >> 1), w, w); },
  loop2(X, Y, rx, ry, c, w = 2) { const g = this.g; g.fillStyle = c; for (let i = 0; i < 48; i++) { const t = (i + .5) / 48 * Math.PI * 2; g.fillRect(Math.round((X + Math.cos(t) * rx) / 2) * 2, Math.round((Y + Math.sin(t) * ry) / 2) * 2, w, w); } },
  mark(x, y, c, z = 5) { const g = this.g, X = this.sx(x), Y = this.sy(y); for (const [k, o] of [['rgba(0,0,0,.45)', 1], [c, 0]]) { g.fillStyle = k; g.fillRect(X - z, Y - 1 + o, z * 2 + 1, 2); g.fillRect(X - 1, Y - z + 1 + o, 2, z * 2 - 2); } this.loop2(X - 1, Y, 12, 7, c); },
  ring(e, c) { this.loop2(this.sx(e.x) - 1, this.sy(e.y), 11, 7, c); },
  drawCircle(e) { const g = this.g, X = this.sx(e.x), Y = this.sy(e.y), p = Math.round(Math.sin(this.t * 7)); g.fillStyle = 'rgba(70,150,255,.32)'; g.fillRect(X - 10, Y - 6, 20, 12); g.fillRect(X - 13, Y - 3, 26, 6); this.loop2(X - 1, Y, 15 + p, 10 + p, '#8fc4ff', 3); },
  drawMan(e, pre) {
    const g = this.g, X = this.sx(e.x), Y = this.sy(e.y); if (X < -24 || X > this.VW + 24) return; const v = Math.hypot(e.vx, e.vy), live = this.st === 'live' || this.st === 'air', has = e === this.carrier && this.st !== 'air' && !(this.how === 'inc' && this.st === 'dead') && this.st !== 'kick' && !(live && !this.passing && !this.handed);
    // face the way he runs; small changes of speed never flip him back and forth
    let want = e.face; if (pre && v < 1 || e.eng || (live && this.passing && e === this.qb && !this.scram) || (e.r === 'OL' && (!this.carrier || this.carrier.x < this.los + 2))) want = e.sd ? -1 : 1; else if (v > 1.5 && Math.abs(e.vx) > .9) want = Math.sign(e.vx); if (want !== e.face) { e.ft = (e.ft || 0) + 1; if (e.ft > 5) { e.face = want; e.ft = 0; } } else e.ft = 0;
    const n0 = Math.floor(e.fx) % 8; e.fx += (v * 1.92 + (e.eng ? 3.6 : 0)) * this.dt; if (e.thr > 0) e.thr -= this.dt; const S = e.face > 0 ? e.spr.l : e.spr.r, n = Math.floor(e.fx) % 8, nf = Math.floor(e.fx * 2) % 16, idle = (set) => set[Math.floor(this.t * 5 + e.hy * 1.7) % set.length]; if (n !== n0 && n % 4 === 0 && v > .9 && !e.eng) this.stepped(e, has && live); let f, up = 0; // moving upfield is drawn facing left
    const M = this.moving(e, X, Y, has, live, v); if (M) { // in the middle of a move: see js/moves.js
      const x = X + M.x, y = Y - M.y; this.shade(x, y, M.f.flat ? 9 : 5); if (has && live && this.cutT > 0) this.trail(e, M.f); g.drawImage(M.f, x - 23, y - 34 - M.up, 46, 40); return;
    }
    if (e.stun > .45) f = S.down; else if ((up = this.party(e, S)).f) f = up.f; else if (e.bite > 0 && live) f = S.dive; else if (e === this.qb && this.st === 'live' && this.passing && !this.scram && has) f = this.aim?.on && !this.aim.run ? S.aim : v > 1 ? S.ball[nf] : S.hold; else if (e.eng) f = S.block[Math.floor((e.ttFight||0)*36+e.fx*.8) % 8]; else if (this.st === 'air' && this.ball.tgt === e && this.ball.T - this.ball.t < .22) f = S.reach; else if ((pre && v < .6 || this.st === 'kick') && (e.r === 'OL' || e.r === 'DL')) f = this.st === 'kick' && this.K.ph === 2 ? S.block[Math.floor(this.t * 24) % 8] : idle(S.set); else if (e.r === 'H') f = S.kneel; else if (v > .9) f = has ? live && !e.sd && e !== this.qb && this.def.some(d => !d.eng && !(d.stun > 0) && d.x > e.x - .3 && this.dist(d, e) < 1.8) ? S.stiff[nf] : S.ball[nf] : S.run[nf]; else if (e.r === 'OL' && live && this.passing) f = S.block[0]; else f = has ? S.hold : pre || live ? idle(S.idle) : S.stand;
    const lie = e.stun > .45 || (e.bite > 0 && live); this.shade(X, Y, lie ? 9 : 5);
    const shove=e.eng?Math.sin((e.ttFight||0)*10+(e.sd?Math.PI:0))*1.35:0;
    g.drawImage(f, X - (f.w >> 1)+shove, Y - f.h + 2 - (up.y || 0), f.w, f.h);
  },
  // A cut leaves a fading trail of the last few frames behind him.
  trail(e, f) { const g = this.g, G = this.ghosts; G.push([e.x, e.y, f]); if (G.length > 14) G.shift(); G.forEach((q, i) => { if (i % 3) return; g.globalAlpha = .2 + i / G.length * .35; g.drawImage(q[2], this.sx(q[0]) - 23, this.sy(q[1]) - 34, 46, 40); }); g.globalAlpha = 1; },
  star(x, y) { const g = this.g; ['....#....', '...###...', '#########', '.#######.', '..#####..', '.###.###.', '.#.....#.'].forEach((s, j) => { for (let i = 0; i < 9; i++) if (s[i] === '#') { g.fillStyle = j < 3 ? '#ffe14d' : '#e0b21f'; g.fillRect(x - 4 + i, y - 4 + j, 1, 1); } }); },
  pill(t) { const g = this.g, w = 92, x = Math.round(14), y = VH - 40; g.fillStyle = 'rgba(8,12,24,.88)'; g.fillRect(x + 2, y, w - 4, 24); g.fillRect(x, y + 2, w, 20); this.text(t, x + w / 2, y + 18, '#fff', 19); },
  drawBall(x, y) { const g = this.g; g.fillStyle = '#2a1408'; g.fillRect(x - 4, y - 3, 9, 6); g.fillRect(x - 5, y - 2, 11, 4); g.fillStyle = '#b8612e'; g.fillRect(x - 3, y - 2, 7, 4); g.fillRect(x - 4, y - 1, 9, 2); g.fillStyle = '#fff'; g.fillRect(x - 1, y - 1, 3, 1); },
  // Pale lines are pass routes, orange is the back's, and the thick gold one is the play's main target (see js/presnap.js). The blue one is where the back runs with a handoff.
  drawRoutes(who) {
    const g = this.g, main = who ? null : this.target(), all = who ? who.map(e => [e, e.route, '#7fb2ff']) : [[this.rb, this.rb.run, '#7fb2ff'], ...this.elig.map(e => [e, e.route, e === main ? '#ffe14d' : e === this.rb ? '#d69a62' : '#cfd3a6'])].sort((a, b) => (a[1] === main?.route) - (b[1] === main?.route)); // the target's goes on top
    for (const [e, r, c] of all) {
      const P = [e.from || [e.hx, e.hy], ...r.map(q => [Math.min(q[0], 118), q[1]])].map(q => [this.sx(q[0]), this.sy(q[1])]), hot = !!main && r === main.route, w = hot ? 5 : 3, z = hot ? 12 : 8, dk = hot ? 'rgba(6,20,10,.8)' : 'rgba(6,20,10,.5)', [a, b] = P.slice(-2), t = Math.atan2(b[1] - a[1], b[0] - a[0]);
      const tip = (o, k) => { for (const s of [2.4, -2.4]) this.line(b[0], b[1] + o, b[0] + Math.cos(t + s) * z, b[1] + o + Math.sin(t + s) * z, k, w); };
      for (const [k, o] of [[dk, 2], [c, 0]]) { for (let i = 1; i < P.length; i++) this.line(P[i - 1][0], P[i - 1][1] + o, P[i][0], P[i][1] + o, k, w); tip(o, k); }
    }
  },
  drawAim(low) {
    this.aimMove(); const g = this.g, A = this.aim, q = this.qb; if (A.run) { if (!low) this.text('RUN', this.sx(q.x), this.sy(q.y) - 28, '#ffd23f', 16); return; }
    const pk = this.arc(A.d, A.bullet), blow = wxDrift(this.G, A.d, this.thr(q.p, 'arm')), h = L.set.assist && this.hintFor(A.x, clamp(A.y + blow, 0, W), this.airTime(A.d, A.bullet)); const m = this.maxArm(), top = A.d > m - .3; if (low) { if (A.d > m - 5) { g.fillStyle = 'rgba(255,255,255,.4)'; for (let i = -12; i <= 12; i++) { const t = Math.atan2(A.dy, A.dx) + i * .035; g.fillRect(this.sx(q.x + Math.cos(t) * m) - 1, this.sy(q.y + Math.sin(t) * m) - 1, 3, 2); } } if (L.diff === 0 && Math.abs(blow) > .4) this.mark(A.x, A.y + blow, '#7af095', 4); return this.mark(A.x, A.y, h ? '#ffe14d' : '#ffffff', 6); } if (Math.abs(blow) > .4) this.text(`WIND ${blow > 0 ? '↓' : '↑'} ${Math.abs(this.G.wind)}`, this.sx(A.x), this.sy(A.y) + 41, '#ffd23f', 16); this.text(top ? 'MAX' : `${Math.round(A.d)} yd`, this.sx(A.x), this.sy(A.y) + 24, top ? '#ff9a8a' : '#ffffff', 16); const n = clamp(Math.round(A.d * .8), 6, 30); for (let i = 1; i < n; i++) { const k = i / n, z = 1.7 * (1 - k) + 1.2 * k + Math.sin(k * Math.PI) * pk, x = this.sx(q.x + A.dx * k), y = this.sy(q.y + A.dy * k) - Math.round(z * PXY); g.fillStyle = 'rgba(0,0,0,.3)'; g.fillRect(x - 1, this.sy(q.y + A.dy * k), 3, 2); g.fillStyle = 'rgba(6,14,10,.6)'; g.fillRect(x - 2, y - 1, 5, 5); g.fillStyle = A.bullet ? '#ff8a5c' : '#ffffff'; g.fillRect(x - 1, y, 3, 3); }
  },
  drawKickGround() { const g = this.g, K = this.K; if (K.kind === 'punt') return this.drawPunt(0); if (K.ph === 2) return; const X = this.sx(K.x), Y = this.sy(MID), P = this.sx(120); g.fillStyle = 'rgba(255,255,255,.16)'; g.beginPath(); g.moveTo(X, Y); g.lineTo(P, this.sy(MID - POST)); g.lineTo(P, this.sy(MID + POST)); g.fill();
    if (K.ph === 1) { const t = Math.atan2(this.sy(MID + K.a) - Y, P - X), l = Math.max(90, X - this.sx(116)), ex = X + Math.cos(t) * l, ey = Y + Math.sin(t) * l; g.strokeStyle = '#ffd23f'; g.lineWidth = 3; g.beginPath(); g.moveTo(X, Y); g.lineTo(ex, ey); g.stroke(); g.fillStyle = '#ffd23f'; g.beginPath(); g.moveTo(ex + Math.cos(t) * 9, ey + Math.sin(t) * 9); g.lineTo(ex + Math.cos(t + 2.2) * 9, ey + Math.sin(t + 2.2) * 9); g.lineTo(ex + Math.cos(t - 2.2) * 9, ey + Math.sin(t - 2.2) * 9); g.fill(); } },
  drawKickAir() {
    const g = this.g, K = this.K; if (K.kind === 'punt') return this.drawPunt(1); if (K.ph === 1 && K.wind && (dLv() < .5 || this.G.tut)) this.mark(120, MID - K.wind * .2, '#7af095', 4); // Rookie: where to aim in this wind
    if (K.ph < 2 || K.t < KICK_T) this.drawKicked(this.sx(K.x), this.sy(MID) - 5, .25, 0, 0); else { const top = 52 + K.d * .5; this.drawFlight(Math.min(1, (K.t - KICK_T) / K.dur), q => { const x = K.x + (K.end - K.x) * q; return [x, MID + K.off * (x - K.x) / K.d, Math.sin(q * Math.PI * (K.short ? 1 : .78)) * top + 4 * (1 - q)]; }, 3 + K.d * .06, 0, top); }
    if(K.ph===2&&K.said){const x=K.short?K.end:120,y=clamp(MID+K.off*(x-K.x)/K.d,0,W);this.mark(x,y,K.good?'#64e58b':'#ff7669',8);}
    if (K.ph < 2 && !K.auto) { const w = Math.min(190, this.VW * .5), x = this.VW - w - 16, y = VH - 28, need = clamp((K.d / K.rng - .45) / .6, 0, 1); g.fillStyle = '#0a1030'; g.fillRect(x - 3, y - 3, w + 6, 18); g.fillStyle = '#ffffff'; g.fillRect(x - 2, y - 2, w + 4, 16); g.fillStyle = '#0a1030'; g.fillRect(x, y, w, 12); g.fillStyle = '#ffd23f'; g.fillRect(x + w * (1 - K.p), y, w * K.p, 12); g.fillStyle = '#ff6b57'; g.fillRect(Math.round(x + w * (1 - need)) - 1, y - 5, 3, 22); }
    if (K.ph < 2) { this.text(K.kind === 'xp' ? 'EXTRA POINT' : K.d + ' YARD FIELD GOAL', this.VW / 2, 92, '#fff', 24); if (!K.auto) this.text(K.wind ? `WIND ${K.wind > 0 ? '↓' : '↑'} ${wxMph(K.wind)} MPH` : 'NO WIND', this.VW / 2, 112, '#ffd23f', 17); if (!K.auto) this.text(K.ph ? 'TAP TO AIM' : 'TAP FOR POWER', this.VW / 2, VH - 44, '#fff', 17); }
  },
};
// ---- input: one set of handlers for mouse, pen and touch ----
// The left side of the screen is upfield. The whole game area takes drags, not only the field.
function bindField(cv) {
  const box = document.querySelector('#game'); let p = null; const pos = e => { const r = cv.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; }, onBack = (x, y) => { if (!F.rb || !F.canGive()) return false; const d = e => Math.hypot(x / F.sc - F.sx(e.x), (y / F.sc - F.sy(e.y) + 8) * .9), b = d(F.rb); return b < Math.max(20, 26 / F.sc) && b < d(F.qb) + 3; };
  const onMan = (x, y) => F.st !== 'pre' ? null : F.elig.filter(e => e.r !== 'R').map(e => [e, Math.hypot(x / F.sc - F.sx(e.x) - 4, y / F.sc - F.sy(e.y) + 9)]).filter(a => a[1] < Math.max(19, 25 / F.sc)).sort((a, b) => a[1] - b[1])[0]?.[0]; // the receiver under your finger
  const aim = () => { F.keys = {}; if (F.st === 'live' && F.passing && F.carrier === F.qb && !F.scram) F.aim = { on: false, bullet: false }; };
  // Reads moves from a finger. Juke: 9 px up or down counts, a slant counts; one cut each way, so a finger that zigzags cuts back and forth without lifting. Hesi: 12 px back, to the right.
  const isBack = (dx, dy, n) => dx >= n && Math.abs(dy) < dx * .75, isSide = (dx, dy, n) => Math.abs(dy) >= n && Math.abs(dy) >= Math.abs(dx) * (dx > 0 ? .75 : .35);
  const isFwd = (dx, dy, n) => dx <= -n && Math.abs(dy) < -dx * .3; // forward, to the left: the dive
  const track = (x, y) => {
    if (p.dir && !p.hes && !p.fwd) { p.far = p.dir > 0 ? Math.max(p.far, y) : Math.min(p.far, y); if ((p.far - y) * p.dir >= 12) { p.dir = -p.dir; p.far = y; F.swipe(p.dir); } return; }
    if (p.dir || p.hes || p.fwd) return; // one move per deliberate gesture
    const dx = x - p.x, dy = y - p.y; if (!p.hes && isBack(dx, dy, 12)) { p.hes = 1; p.x = x; p.y = y; return F.swipe('h'); }
    if (isSide(dx, dy, p.hes ? 14 : 9) && !(p.hes && Math.abs(dy) < Math.abs(dx))) { p.dir = Math.sign(dy); p.far = y; F.swipe(p.dir); }
    else if (!p.hes && !p.fwd && isFwd(dx, dy, 26)) { p.fwd = 1; F.swipe('f'); }
  }, loose = () => F.canMove() || F.st === 'air' || (F.st === 'live' && !F.passing && !F.handed);
  box.addEventListener('pointerdown', e => {
    if (e.target.closest('button')) return; e.preventDefault(); window.focus(); SND.init(); if (F.rp) { F.rp.skip = 1; return; } if (p || e.button === 2) return;
    const [x, y] = pos(e); if (F.st === 'kick') return F.kickTap(); try { box.setPointerCapture(e.pointerId); } catch (z) { } p = { id: e.pointerId, x, y };
    if (onBack(x, y)) { p.back = 1; return; } const m = onMan(x, y); if (m) { p.man = m; return; } if (F.st === 'pre') F.snap(); aim();
  });
  box.addEventListener('pointermove', e => {
    if (!p || e.pointerId !== p.id) return; const [x, y] = pos(e), dx = x - p.x, dy = y - p.y; if (p.back || p.man) { if (Math.hypot(dx, dy) < 18) return; p.back = 0; p.man = null; if (F.st === 'pre') F.snap(); aim(); } if (F.aim) return F.aimAt(dx, dy); if (F.st === 'live' && F.passing && F.carrier === F.qb && !F.scram) { aim(); return F.aim && F.aimAt(dx, dy); }
    track(x, y);
  });
  const up = e => { if (!p || e.pointerId !== p.id) return; const back = p.back; if (p.man) { const m = p.man; p = null; if (F.audible(m)) Game.hud(); return; } if (!back && !F.aim && !p.dir && loose()) { const [x, y] = pos(e), dx = x - p.x, dy = y - p.y; if (p.hes || p.fwd) { } else if (isBack(dx, dy, 6)) F.swipe('h'); else if (isSide(dx, dy, 5)) F.swipe(Math.sign(dy)); else if (isFwd(dx,dy,12)) F.swipe('f'); } p = null; if (back) { if (F.canGive()) { if (F.st === 'pre') F.snap(true); else F.give(); } return; } const A = F.aim; if (A?.on) F.aimMove(); F.aim = null; if (!A || F.st !== 'live' || F.carrier !== F.qb || !A.on) return; if (A.run) F.scramble(); else F.throwIt(F.qb.x + A.dx, F.qb.y + A.dy, A.bullet); };
  box.addEventListener('pointerup', up); box.addEventListener('pointercancel', () => { p = null; F.aim = null; }); box.addEventListener('contextmenu', e => e.preventDefault());
  addEventListener('keydown', e => {
    if (e.ctrlKey || e.metaKey || !F.on || !document.querySelector('#modal').hidden || /INPUT|SELECT|TEXTAREA/.test(document.activeElement?.tagName)) return; const k = typeof r23Key==='function'?r23Key(e.key):e.key.toLowerCase(); if ([' ', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(k)) e.preventDefault(); if (e.repeat) return; SND.init(); if (F.rp) { F.rp.skip = 1; return; } const dir = { arrowup: 'u', w: 'u', arrowdown: 'd', s: 'd', arrowleft: 'l', a: 'l', arrowright: 'r', d: 'r' }[k];
    if (dir && F.st === 'live' && F.passing && F.carrier === F.qb && !F.scram) { F.keys[dir] = 1; return; } // while passing, the arrows move the target
    if (k === ' ' || k === 'enter') { const A = F.aim; if (A?.kb && A.on && F.st === 'live') { F.aimMove(); F.aim = null; F.keys = {}; if (A.run) F.scramble(); else F.throwIt(F.qb.x + A.dx, F.qb.y + A.dy, A.bullet); } else if (F.st === 'pre') F.snap(); else if (F.st === 'kick') F.kickTap(); } else if (k === 'h' && F.canGive()) { if (F.st === 'pre') F.snap(true); else F.give(); }
    else if (k === 'p') Game.act.newplay(); else if (k === 't') Game.act.timeout(); else if (k === 'w' || k === 'arrowup') F.swipe(-1); else if (k === 's' || k === 'arrowdown') F.swipe(1); else if (k === 'd' || k === 'arrowright') F.swipe('h'); else if (k === 'a' || k === 'arrowleft') F.swipe('f'); else if (k === 'r') F.scramble();
  });
  addEventListener('keyup', e => { const k = { arrowup: 'u', w: 'u', arrowdown: 'd', s: 'd', arrowleft: 'l', a: 'l', arrowright: 'r', d: 'r' }[typeof r23Key==='function'?r23Key(e.key):e.key.toLowerCase()]; if (k) F.keys[k] = 0; }); addEventListener('blur', () => { F.keys = {}; });
  addEventListener('resize', () => { if (F.on) { p = null; F.aim = null; F.size(); Game.panel(Game.shown); } });
}
