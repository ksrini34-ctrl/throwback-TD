// One change a year. Ratings stay put during the season; when the contracts run out, every player gets a single step that holds the growth of the season,
// a year of age, and the form he finished with (KS, 2026-12-31: "No weekly growth; just one change for regression and progression in the offseason ...
// Make dynamic ratings carry over. So if you're a +2 at the end of the season, and normally gonna decrease by -3, it's only a -1").
// Online leagues made before 4.6.0 change over at their next sim (KS, 2026-12-31: yes to leagues under way). Until then L.gv is below 3 and oneStep() (data.js) is off,
// so every move made before that sim replays by the rules it was made with. Test: node tests/offseason.cjs
const OS_WEEKS = 20, OS_COLLEGE = 14; // how many weeks of growth the step is worth
const osLeft = n => Math.max(0, n - (L.osw?.y === L.year ? L.osw.w : 0)); // a save from an older version has had some of them already
const osSeason = () => ['reg', 'post'].includes(L.phase);
{ const old = olMake; olMake = function (...a) { const r = old(...a); L.gv = 3; return r; }; }
const osHad = () => ({ y: L.year, w: L.phase === 'off' ? OS_WEEKS : L.phase === 'post' ? 17 : L.phase === 'reg' ? Math.max(0, L.week - 1) : 0 }); // weeks of growth under the old rules this year
{ const old = updateLeague; updateLeague = function (...a) { const r = old(...a); if (!L.online && !L.osw) L.osw = osHad(); return r; }; }
{ const old = olSim; olSim = async function (...a) {
  if (!(L.gv >= 3)) { L.osw = osHad(); L.gv = 3; L.rt = 313; nfl306Rerate(); for (const p of Object.values(L.pl)) twoWay(p); }
  return old(...a);
}; }
// What he learns from a story during the season is kept for the step (p.gb).
const osGrow = grow; grow = function (p, amt) { if (oneStep() && osSeason() && !p.career) { p.gb = Math.round(((p.gb || 0) + amt) * 1000) / 1000; return; } return osGrow(p, amt); };
const osWeek = weeklyDev; weeklyDev = function (p) { if (!oneStep()) return osWeek(p); };
const osMentor = mentorWeek; mentorWeek = function (p) { if (!oneStep()) return osMentor(p); };
function osBank(p) { // stories and lasting injuries of the season
  if (p.gb) osGrow(p, p.gb); if (p.gi) for (const k in PHYS) if (p.att[k]) p.att[k] = clamp(p.att[k] - .5 * p.gi, 1, 10); for (const k in p.gx) { p.att[k] = clamp(p.att[k] - p.gx[k], 1, 10); if (p.athCap?.[k]) p.athCap[k] = Math.max(p.att[k], p.athCap[k] - p.gx[k]); }
  delete p.gb; delete p.gi; delete p.gx;
}
function osYear(p) { // the growth of a whole season at once; weeks he was hurt count for a quarter, as they did before
  const inj = p.inj, n = osLeft(OS_WEEKS), out = Math.min(n, weeksOut(p)); p.inj = null; grow = osGrow;
  try { for (let i = Math.round(n - out * .75); i > 0; i--) { osWeek(p); if (p.ment) osMentor(p); } } finally { p.inj = inj; }
}
// His form becomes part of what he is. Free of the step's own size: +2 and a drop of 3 is a drop of 1.
function osCarry(p, hot) { if (hot) { setSkill(p, clamp(rawAt(ovrLine(raw(p), L.college ? OVR_COL : OVR_PRO) + hot, !!L.college), .5, 5)); p.pot = Math.max(p.pot || 0, raw(p)); } delete p.dy; }
{ const old = offseasonAge; offseasonAge = function (p) {
  if (!oneStep() || isTest(p)) { old(p); if (oneStep()) delete p.dy; return; }
  const was = raw(p), cov = p.att.cov, hot = hotPts(p), keep = grow; p.r0 = Math.round(was * 100) / 100; p.ry = L.year;
  try { grow = osGrow; if (p.tid >= 0) osYear(p); osBank(p); } finally { grow = keep; }
  old(p); osLevel(p); osCarry(p, hot); if (p.two) for (const k of ['rte', 'ctc']) p.att[k] = clamp(p.att[k] + p.att.cov - cov, 1, 10);
}; }
// A league that climbed past its usual level gives a little back. It used to happen at kickoff as a change of its own; now the step has it (L.lvUp, one year later).
function osLevel(p) {
  const up = L.lvUp || 0; if (up <= 0 || p.tid < 0 || p.career) return; const r = raw(p), cut = realPool() ? Math.min(.2, up) * clamp((4.3 - r) / 1.6, 0, 1.3) : Math.min(.12, up * .6); if (cut < .01) return;
  setSkill(p, Math.max(.5, r - cut)); p.pot = clamp(p.pot - cut, raw(p), 5);
}
const osDiff = p => p.r0 === undefined ? 0 : ovrOf(raw(p)) - ovrOf(p.r0);
{ const old = endContracts; endContracts = function (...a) {
  const r = old(...a); if (!oneStep()) return r; L.osw = { y: L.year, w: OS_WEEKS };
  if (!L.auto && !L.online) { const all = roster(me()).filter(p => p.ry === L.year && osDiff(p)).sort((x, y) => osDiff(y) - osDiff(x)), say = a => andList(a.map(p => `${nm(p)} ${ovrOf(raw(p))} (${osDiff(p) > 0 ? '+' : ''}${osDiff(p)})`)), up = all.filter(p => osDiff(p) > 0).slice(0, 4), dn = all.filter(p => osDiff(p) < 0).slice(-4).reverse();
    if (up.length || dn.length) news(`New ratings for the coming season.${up.length ? ` Up: ${say(up)}.` : ''}${dn.length ? ` Down: ${say(dn)}.` : ''}`, { big: 1 }); }
  return r;
}; }
// Training camp talks about whoever made the biggest jump. It changes nobody any more.
{ const old = camp; camp = function () {
  if (!oneStep()) return old(); if (L.auto || L.online) return; const y = L.phase === 'off' ? L.year : L.year - 1, q = roster(me()).filter(p => p.age <= 26 && p.ry === y && osDiff(p) > 0).sort((a, b) => osDiff(b) - osDiff(a))[0];
  if (q) news(`Training camp: ${full(q)} (${spotOf(q)}) is the talk of the summer. He came back ${plural(osDiff(q), 'point')} better.`, { p: q.id });
}; }
// College: the same, once a year.
{ const old = c270Develop; c270Develop = function (p, off) {
  if (!oneStep()) return old(p, off); if (!off) return; const hot = hotPts(p), keep = grow; grow = osGrow;
  try { for (let i = osLeft(OS_COLLEGE); i > 0; i--) old(p, false); old(p, true); osBank(p); } finally { grow = keep; } osCarry(p, hot);
}; }

// ==== two-way player ====
// Travis Hunter plays receiver and cornerback in every game. He is one man: the offense sees him through twoOf(), which says WR, and everything else
// (injuries, energy, stats, contract) is the player himself. Online leagues from before 4.6.0 get him at their next sim (olSim above).
const TWO_WAY = { ref: 819, pos: 'WR', rte: 4.9, ctc: 5.5, sta: 10 }, TWINS = new WeakMap();
const twoOf = p => { let t = TWINS.get(p); if (!t) TWINS.set(p, t = new Proxy(p, { get: (o, k) => k === 'pos' ? o.two : k === 'spot' || k === 'nat' ? undefined : o[k] })); return t; };
function twoWay(p) {
  if (p?.nflRef !== TWO_WAY.ref || p.pos !== 'DB' || p.career || p.two && p.att.rte !== undefined && p.att.ctc !== undefined) return;
  const goal = ovrOf(raw(p), false); p.att.sta = TWO_WAY.sta; p.att.hnd = Math.max(p.att.hnd, 6.4); const near = (q, ks, g) => { for (let i = 0; i < 300 && ovrOf(raw(q), false) !== g; i++) for (const k of ks) q.att[k] = clamp(q.att[k] + (ovrOf(raw(q), false) < g ? .03 : -.03), 1, 10); };
  near(p, ['cov', 'tkl'], goal); p.two = TWO_WAY.pos; p.att.rte = TWO_WAY.rte; p.att.ctc = TWO_WAY.ctc;
}
{ const old = nflApply; nflApply = function (p, ...a) { const r = old(p, ...a); delete p.two; twoWay(p); return r; }; }
{ const old = updateLeague; updateLeague = function (...a) { const r = old(...a); if (!L.online && !L.college) for (const p of Object.values(L.pl)) if (p.nflRef === TWO_WAY.ref) twoWay(p); return r; }; }
{ const old = lineup; lineup = function (tid) {
  const lu = old(tid); if (allStarTeam(tid)) return lu;
  for (const p of lu.DB) if (p.two && p.pos === 'DB' && lu[p.two] && !lu[p.two].some(q => q.id === p.id)) { const a = lu[p.two], i = a.reduce((m, q, n) => (q.rand ? -1 : raw(q)) < (a[m].rand ? -1 : raw(a[m])) ? n : m, 0); a[i] = twoOf(p); }
  return lu;
}; }
// His day and his season count both jobs.
{ const old = impact; impact = function (p, s) { return p.two && p.pos !== p.two ? old(p, s) + old({ pos: p.two }, s) : old(p, s); }; }
{ const old = plRatings; plRatings = function (p) { const h = old(p); return p.two ? h + foNote(`Two-way player: he also starts at receiver, ${ovrOf(raw(twoOf(p)))} overall there. Routes ${p.att.rte.toFixed(1)}, contested catch ${p.att.ctc.toFixed(1)}.`) : h; }; }
