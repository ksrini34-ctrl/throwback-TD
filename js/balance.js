// Long-run balance (KS, 2027-01-02). Over ten simulated seasons quarterbacks and blockers used to climb every year while pass rushers, defensive backs
// and kickers sank, because a climbing league gave its points back across every position. Scoring went from 25 to 36 points a team. Now every position
// is held near the level it has in a fresh league: the yearly step gives back, or adds, a part of what that position's starters have moved.
// LV_REAL and LV_MADE: average raw() of the league's starters at each position in a new league with real and with made-up players.
// L.lp marks a league that uses it: new leagues, and single-player saves when they open. L.lvp is measured at kickoff and used in the next offseason.
// Measure: node tests/longrun.cjs 12
const LV_REAL = { QB: 3.38, RB: 2.76, TE: 3.09, WR: 2.92, OT: 3.28, IOL: 2.52, EDGE: 3.08, IDL: 2.98, LB: 2.5, CB: 3.24, S: 2.87, K: 2.67 }, LV_MADE = { QB: 2.85, RB: 2.84, TE: 2.41, WR: 2.73, OT: 2.62, IOL: 2.56, EDGE: 2.61, IDL: 2.55, LB: 2.58, CB: 2.62, S: 2.6, K: 2.77 };
const LV_STEP = { k: 1, max: .4 }; // k: share given back a year, max: most a player moves
// Made-up prospects had weaker arms, quicker feet and less stamina than the real players they replace, so a real league slowly changed shape: by year 14
// the average arm was 5.9 instead of 8 and scoring fell. What a prospect's body differs by, per spot; his overall and potential stay the same.
const LV_BODY = { QB: { spd: -.8, agi: -1.8 }, RB: { spd: -.7, agi: -1.2, sta: 2.5 }, TE: { agi: -1, sta: 2 }, WR: { spd: -1, agi: -1, sta: 1.7 }, OT: { spd: .2, agi: -.8, str: -.3, sta: .8 }, IOL: { spd: .2, agi: -1, str: -.6, sta: 1 },
  EDGE: { spd: .6, agi: -1, sta: .5, prs: .6, tkl: -.8 }, IDL: { spd: .8, agi: -.9, str: -.6, sta: 1.6 }, LB: { spd: -.5, agi: -1.2, sta: 1, prs: -.7 }, CB: { spd: -.3, agi: -1, sta: 1.2 }, S: { agi: -.9, sta: 1 } };
const lvArm = v => clamp(7.9 + (v - 5) * .4, 5.8, 9.8);
function lvShape(p) {
  const was = raw(p), pot = p.pot, m = LV_BODY[p.nat] || LV_BODY[p.pos]; if (!m || p.lb || p.career) return; p.lb = 1;
  for (const k in m) if (p.att[k] !== undefined && !(k === 'spd' && (p.p27 || p.p28 || p.fp))) p.att[k] = clamp(p.att[k] + m[k], 1, ABS_ATTR[k] ? physLimit(p, k) : 10); // the real prospects keep their real speed
  if (p.pos === 'QB') p.att.arm = lvArm(p.att.arm); const arm = p.att.arm; setAthleticCeilings(p); setSkill(p, was); if (arm) { p.att.arm = arm; setSkill(p, was); } p.pot = clamp(pot, raw(p), 5);
}
const LV_KEYS = { QB: 1, RB: 2, TE: 1, WR: 3, OT: 2, IOL: 3, EDGE: 2, IDL: 2, LB: 3, CB: 2, S: 2, K: 1 }; // starters a team, edge rushers apart from tackles and corners apart from safeties
const lvKey = p => LV_KEYS[p.pos] ? p.pos : LV_KEYS[p.nat] ? p.nat : p.pos === 'DL' ? 'IDL' : 'CB';
function lvNow() {
  const by = {}; for (const p of Object.values(L.pl)) if (p.tid >= 0 && !p.career) (by[lvKey(p)] ||= []).push(raw(p));
  return Object.fromEntries(Object.entries(LV_KEYS).map(([k, n]) => [k, avg((by[k] || [0]).sort((a, b) => b - a).slice(0, L.teams.length * n), x => x)]));
}
const lvMeasure = () => { const want = L.realRoster ? LV_REAL : LV_MADE, now = lvNow(); L.lvp = Object.fromEntries(Object.keys(want).map(k => [k, Math.round((now[k] - want[k]) * 1000) / 1000])); };
const lvOn = () => !!L?.lp && !L.college && oneStep();
{ const old = osLevel; osLevel = function (p) {
  if (!lvOn()) return old(p); const d = L.lvp?.[lvKey(p)]; if (!d || p.tid < -1 || p.career) return;
  const mv = clamp(-d * LV_STEP.k, -LV_STEP.max, LV_STEP.max); if (Math.abs(mv) < .01) return; const r = raw(p);
  setSkill(p, clamp(r + mv, .5, 5)); p.pot = clamp(p.pot + mv, raw(p), 5);
}; }
{ const old = makeClass; makeClass = function (...a) { const r = old.apply(this, a); if (lvOn()) { lvMeasure(); if (L.realRoster) prospects().forEach(lvShape); } return r; }; }
{ const old = createLeague; createLeague = function (...a) { const r = old.apply(this, a); L.lp = 1; if (L.realRoster) prospects().forEach(lvShape); return r; }; }
{ const old = updateLeague; updateLeague = function (...a) { const r = old.apply(this, a); if (!L.online && !L.college) L.lp = 1; return r; }; }
