// The 2027 draft class is the real one (KS, 2026-12-31), in new and existing NFL leagues. Data in prospects27-data.js.
// The class is first made the usual way and then every made-up prospect hands his place to a real one: the best place on the league's board to the best
// real prospect, and so on. Ratings go by the real order (P27_OVR), and how good each man turns out still differs by league.
// He keeps the place's id and what your scouts know, so visits, scouts on the road and online knowledge stay valid. Ratings are made up, the photos are real.
const P27_POS = { EDGE: 'DL', IDL: 'DL', CB: 'DB', S: 'DB', G: 'IOL', C: 'IOL' }, P27_AGE = { RSO: 21, JR: 21, RJR: 22, SR: 22, RSR: 23 }, P27_YR = { RSO: 'Redshirt sophomore', JR: 'Junior', RJR: 'Redshirt junior', SR: 'Senior', RSR: 'Redshirt senior' };
const p27Of = p => p?.p27 ? PROS27[p.p27 - 1] : null;
const p27Open = () => !!L && !L.college && L.year === 2026 && L.clv?.y === 2027 && (L.p27 || 0) < 3 && !!L.cls?.length && !L.draft && (L.phase !== 'off' || STAGES.indexOf(L.stage) < STAGES.indexOf('draft'));
// What the man at each place on the real board can do now, as an overall (KS, 2027-01-01: better first rounders, weaker third rounders, Smith far
// above the rest, and some variance). The draft has 32 picks a round. Pairs of [place, overall].
const P27_OVR = [[1, 88], [5, 85], [10, 83], [20, 81], [32, 78], [33, 76], [64, 72], [65, 69], [96, 65], [97, 64], [150, 60]], P27_SMITH = [91, 99];
const p27Line = i => { let k = 1; while (k < P27_OVR.length - 1 && i > P27_OVR[k][0]) k++; const [a, x] = P27_OVR[k - 1], [b, y] = P27_OVR[k]; return x + (i - a) / (b - a) * (y - x); };
// Each place has one potential range, the same in every league; where a man lands inside it, and what he can do today, is rolled by each league
// (KS, 2027-01-01). p.rg is that range in overalls; unscouted, it is what the board shows.
const P27_SMITH_RG = [93, 99], p27Range = i => { if (i === 1) return P27_SMITH_RG; const base = Math.round(p27Line(i)), [lo, hi] = i <= 32 ? [4, 14] : i <= 64 ? [2, 12] : i <= 96 ? [0, 10] : [0, 9]; return [base + lo, Math.min(98, base + hi)]; };
function p27Rate(p, d) {
  const i = d.i, star = i === 1, ovr = star ? rnd(P27_SMITH[0] - 3, P27_SMITH[0] + 1) : p27Line(i) + clamp(gauss(0, 2.5), -5, 5), [lo, hi] = p27Range(i);
  const gem = i > 40 && chance(.05); // now and then a late man breaks out of his range
  setSkill(p, rawAt(ovr)); p.rg = [lo, hi]; p.bias = star ? 0 : gem ? rnd(-1, -.6) : rnd(-.5, .6);
  if (star) { const ks = Object.keys(WEIGHT[p.pos]).filter(k => !ABS_ATTR[k]); for (let n = 0; n < 80 && raw(p) < rawAt(ovr); n++) for (const k of ks) p.att[k] = clamp(p.att[k] + .1, 1, 10); } // he gets there, whatever ceiling a skill had
  p.pot = clamp(rawAt(gem ? Math.min(98, hi + rnd(1, 5)) : rnd(lo, hi)), raw(p), 5);
}
// The range on screen starts as his place's range and closes on where he landed as your scouts learn him.
{ const old = gradeRange; gradeRange = function (p) { if (!p.rg || p.tid !== -2) return old(p); const w = clamp((p.fog - .15) / .65, 0, 1), lo = Math.min(rawAt(p.rg[0]), p.pot), hi = Math.max(rawAt(p.rg[1]), p.pot); return [p.pot - (p.pot - lo) * w, p.pot + (hi - p.pot) * w]; }; }
function p27Player(d, old) {
  const pos = P27_POS[d.s] || d.s, nat = d.s === 'G' ? pick(['LG', 'RG']) : NAT[pos]?.includes(d.s) ? d.s : undefined, id = NEXT_ID, p = makePlayer(pos, clamp((p27Line(d.i) - 60) / 10 + 1, .8, 4), P27_AGE[d.yr], 5, nat); NEXT_ID = id;
  p.id = old.id; p.fn = d.fn; p.ln = d.ln; if (d.ht) { p.ht = d.ht; p.wt = d.wt; }
  const spd = (d.spd ?? PROS27_SPD[d.i]) || (pos === 'WR' && d.wt > 210 && p.att.spd > 8.2 ? 8.2 : 0); if (spd) { const was = p.att.spd; p.att.spd = spd; p.att.agi = clamp(p.att.agi + (spd - was) * .6, 1, physLimit(p, 'agi')); p.build = pos === 'QB' ? spd >= 6 ? 'Dual-threat passer' : undefined : spd >= 8.8 ? 'Deep threat' : undefined; if (!p.build) delete p.build; setAthleticCeilings(p); }
  p27Rate(p, d);
  for (const f of ['tid', 'exp', 'fog', 'sc', 'vis', 'cb', 'rk0']) if (old[f] !== undefined) p[f] = old[f]; if (old.rk0) p.iq = old.iq;
  p.p27 = d.i; return p;
}
function real27() {
  if (!p27Open()) return false;
  if (L.p27) { // a league that has the class with earlier ratings
    for (const p of prospects()) if (p.p27) p27Rate(p, p27Of(p)); L.reps = []; L.p27 = 3; NEED.key = ''; return true; }
  const was = prospects().filter(p => !p.career).sort((a, b) => lgVal(b) - lgVal(a)); if (!was.length) return false;
  was.slice(0, PROS27.length).forEach((old, i) => { L.pl[old.id] = p27Player(PROS27[i], old); });
  const n = {}; for (const p of prospects()) n[p.pos] = (n[p.pos] || 0) + 1;
  const deep = POS.filter(p => p !== 'K').sort((a, b) => (n[b] || 0) / (CLASS_MIX[b] || LIMIT[b]) - (n[a] || 0) / (CLASS_MIX[a] || LIMIT[a])); L.clv = { ...L.clv, up: deep.slice(0, 2), dn: deep.slice(-2) };
  L.reps = []; L.p27 = 3; NEED.key = ''; return true; // old reports are about the men who were there before
}
// ---- every other class, and leagues that have filled up with stars (KS, 2027-01-01: "in another there's SO many good players") ----
// Made-up classes go by the same picture as the real one: a strong first round, a modest third. Nobody had their real-class luck yet.
function p27Class() {
  if (!L || L.college || L.p27 || L.clsv === 3 || !L.cls?.length || L.draft || L.phase === 'off' && STAGES.indexOf(L.stage) >= STAGES.indexOf('draft')) return false;
  const a = prospects().filter(p => !p.career).sort((x, y) => lgVal(y) - lgVal(x)); if (!a.length) return false;
  a.forEach((p, i) => p27Rate(p, { i: i + 2 })); L.clsv = 3; L.reps = []; NEED.key = ''; return true; // place 1 is kept for Smith
}
// A league where far more men are good than in a new one comes back down: nobody goes up, the order stays, the very best lose next to nothing.
// Pairs of [share of the players on rosters who are better, overall]. A new NFL league has about 3 in 10 at 80 or better.
const P27_LEAGUE = [[0, 99], [.01, 96], [.04, 93], [.1, 89], [.2, 84], [.31, 80], [.5, 76], [.75, 71], [1, 63]];
function p27Level() {
  if (!L || L.college || L.live) return false; const a = Object.values(L.pl).filter(p => p.tid >= 0).sort((x, y) => raw(y) - raw(x));
  if (a.length < 500 || a.filter(p => ovrOf(raw(p), false) >= 80).length <= a.length * .38) return false;
  let k = 1; a.forEach((p, i) => { const f = i / (a.length - 1); while (k < P27_LEAGUE.length - 1 && f > P27_LEAGUE[k][0]) k++; const [x0, y0] = P27_LEAGUE[k - 1], [x1, y1] = P27_LEAGUE[k], to = rawAt(y0 + (f - x0) / (x1 - x0) * (y1 - y0)), was = raw(p);
    if (p.career || p.id === L.career?.pid || was <= to + .02) return; setSkill(p, to); p.pot = clamp(p.pot - (was - raw(p)), raw(p), 5); });
  NEED.key = ''; return true;
}
const p27All = () => { p27Level(); if (!real27()) p27Class(); };
const p27Dice = () => { if (L.online) olDice(Number(L.cls?.[0]) || 0, p27All); else p27All(); };
{ const old = makeClass; makeClass = function (...a) { delete L.p27; delete L.clsv; const r = old.apply(this, a); p27All(); return r; }; }
// Existing leagues get it when opened. An online one rolls dice that depend only on its own class, so every device that opens the same save
// sees the same men before anybody has simmed it; the next sim stores them.
{ const old = updateLeague; updateLeague = function (...a) { const r = old.apply(this, a); p27Dice(); return r; }; }
{ const old = olSim; olSim = async function (...a) { p27Dice(); return old(...a); }; }
// Where he really played, and what he did there when we know it.
{ const old = college; college = function (p) { const r = old(p), d = p27Of(p); return d ? { ...r, n: d.c, small: false, line: `${P27_YR[d.yr]}${d.st ? `. 2026 season: ${d.st[0].toLowerCase() + d.st.slice(1)}` : ''}` } : r; }; }
// His real photo, as NFL players have theirs. If it does not load, face() shows the drawn one.
{ const old = faceURL; faceURL = function (p) { const d = p27Of(p); return d ? `https://a.espncdn.com/combiner/i?img=/i/headshots/college-football/players/full/${PROS27_ESPN[d.i - 1]}.png&w=350&h=254` : old(p); }; }
