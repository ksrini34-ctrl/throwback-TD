// How players improve, age and retire: ceilings that move with what happens to them, training focus, camp, bodies that age at
// their own pace, and the talk before a veteran retires. The growth itself is weeklyDev() in league.js, all at once in the offseason (js/offseason.js), mentors are in care.js.
const markStart = () => { for (const p of Object.values(L.pl)) if (p.tid >= -1 && !(oneStep() && p.ry === L.year - 1)) p.r0 = Math.round(raw(p) * 100) / 100; };
const canGrow = p => p.age <= growAge(p) && raw(p) < p.pot - .03, gainOf = p => p.r0 === undefined ? null : raw(p) - p.r0;
// Work on one rating: a bit over a third of what he would gain goes there, and everything else grows more slowly. Speed and agility are hard to teach.
function devGrow(p, amt) {
  const k = (inMe(p) || L.online) && p.foc, w = k && WEIGHT[p.pos][k]; if (!w || p.att[k] >= 9.9) return grow(p, amt); grow(p, amt * .62);
  trainRating(p,k,amt*1.3*.42*Math.min(6,1/w)*(ABS_ATTR[k]?.25:1/.73));
}
// ---- the ceiling: a year of playing, good coaching or trouble moves what he can become ----
const gamesIn = (p, y) => (p.car || []).filter(c => c.y === y).reduce((a, c) => a + (c.s.gp || 0), 0), weeksOut = p => sum((p.hi || []).filter(x => x[0] === L.year), x => x[2]);
// Everything that pushes his ceiling this year, as [reason, size]. g: games played so far, of: how many there were.
function pushes(p, g, of) {
  const out = [], c = T(p.tid)?.coach, add = (x, v) => { if (Math.abs(v) >= .015) out.push([x, v]); };
  if (of > 3) { if (g >= of * .7) add('he plays every week', .09); else if (p.exp > 1 && g < of * .25) add('he hardly plays', -.12); }
  if (c && !c.player) add(c.dev > 5.5 ? 'your coach develops players' : 'your coach is not a teacher', (c.dev - 5.5) * .02); if (weeksOut(p) >= 8) add('a long injury', -.12);
  if (inMe(p)) { if (p.morale >= 75) add('he is happy here', .04); else if (p.morale < 42) add('he is unhappy', -.07); }
  return out;
}
function ceilingYear(p) {
  delete p.dv; if (p.age > Math.max(26, growAge(p) - 1) || p.tid < 0) return; const w = pushes(p, gamesIn(p, L.year), 17), was = p.pot; // L.gv 2 (new leagues and careers only): the yearly ceiling drift is about neutral for young players, so potential does not shrink on average.
  const gv2 = L.gv >= 2; let d = sum(w, x => x[1]) + (gv2 ? gauss(p.exp < 2 ? -.02 : -.06, p.exp < 2 ? .24 : .17) : gauss(-.13, p.exp < 2 ? .24 : .17)), late = 0;
  if (p.age >= 24 && raw(p) < 3.6 && chance(curveOn(p) && devCurve(p) === DEV_CURVES.late ? .14 : gv2 ? .05 : .03)) { d += rnd(.5, 1.1); late = 1; } // it can click late
  p.pot = clamp(p.pot + d, raw(p), 5); d = p.pot - was; if (!inMe(p) || L.auto) return; p.dv = Math.round(d * 100) / 100;
  const why = w.filter(x => x[1] * d > 0).sort((a, b) => Math.abs(b[1]) - Math.abs(a[1]))[0]?.[0];
  if (late && d > .3) news(`Something clicked for ${full(p)} at ${p.age}. Coaches see a much better player coming.`, { p: p.id, big: 1 }); else if (d > .22) news(`${full(p)} can become more than anyone thought${why ? `: ${why}` : ''}.`, { p: p.id }); else if (d < -.25) news(`${full(p)} is not coming along as hoped${why ? `: ${why}` : ''}.`, { p: p.id, bad: 1 });
}
// ---- aging ----
// Some bodies last longer than others. A year either way for most, two for a lucky few.
const declineAt = p => DECLINE[p.pos] + [-1, -1, 0, 0, 0, 0, 1, 1, 2][Math.floor(compHash('age' + p.id) * 9)];
const CRAFT = { acc: 1, poi: 1, rte: 1, cov: 1, pbk: 1, rbk: 1, blk: 1, kac: 1, pnt: 1, tkl: 1 };
// Legs go first. What a man knows about his job stays longest, and still grows a little in his best years.
function ageYear(p) {
  const over = p.age - declineAt(p); if (over <= 0 && p.age <= 27) return; const amt = over > 0 ? (.2 + Math.min(over, 6) * .08) * rnd(.4, 1.6) : rnd(0, .13);
  for (const k in WEIGHT[p.pos]) p.att[k] = clamp(p.att[k] - amt * 1.3 * rnd(.6, 1.4) * (over > 0 ? PHYS[k] ? 1.9 : CRAFT[k] ? .8 : 1.15 : PHYS[k] ? 1.7 : CRAFT[k] ? -.1 : .8), 1, 10);
}
// What the coming year should do to him.
const outlook = p => { const o = p.age + 1 - declineAt(p); return canGrow(p) ? p.pot - raw(p) > .9 ? ['Soaring', 'good'] : ['Rising', 'good'] : o > 2 ? ['Dropping', 'badc'] : o > 0 ? ['Fading', 'badc'] : o === 0 ? ['Aging', 'flag'] : p.age > 27 ? ['Prime', ''] : ['Steady', '']; };
// ---- training camp: a few young players come out of the summer better, one per team stands out ----
function camp() {
  for (const t of L.teams) { const a = roster(t.id).filter(p => p.age <= 26 && canGrow(p)), q = a.length ? wpick(a, p => .3 + p.pot - raw(p)) : null; if (!q) continue; const b = raw(q); grow(q, Math.min(rnd(.1, .28), q.pot - b)); if (t.id === me() && !L.auto) news(`Training camp: ${full(q)} (${spotOf(q)}) is the talk of the summer. ${raw(q) - b > .15 ? 'He looks like a different player.' : 'He keeps getting better.'}`, { p: q.id }); }
}
// ---- retirement ----
function retireOdds(p, ahead = 0) { // ahead: 1 before his birthday, right after the season
  const o = p.age + ahead - declineAt(p), s = raw(p); if (p.tour) return 1; if (p.tid === -1 && (p.age > 28 || p.exp > 2) && s < 2.8) return Math.max(.65, o * .16); if (o < 2) return p.age >= 31 && weeksOut(p) >= 14 ? .15 : 0;
  return clamp(.16 * o + (s < 2.5 ? .25 : s >= 4 ? -.15 : 0) + (weeksOut(p) >= 10 ? .12 : 0) + (p.tid === L.champ ? .08 : 0), .03, .95);
}
// Your own veterans tell you right after the season, while you can still talk to them.
function retireTalks() {
  if (L.auto || (L.mode && L.mode!=="franchise")) return; L.rety = L.year; const a = roster(me()).filter(p => { delete p.ret; return !p.tour && chance(retireOdds(p, 1)); }).sort((x, y) => raw(y) - raw(x)); for (const p of a) p.ret = 1;
  for (const p of a.slice(0, 2).reverse()) post('retire', { p: p.id }); if (a.length > 2) news(`Also retiring: ${andList(a.slice(2).map(nm))}.`);
}
const goesNow = p => !p.career && (p.tid === me() && L.rety === L.year ? !!(p.ret || p.tour) : chance(retireOdds(p)));
const stayOdds = p => clamp(.12 + p.morale / 260 + winPct(T(me())) * .3 + (raw(p) >= 3.5 ? .1 : 0) - Math.max(0, p.age - declineAt(p) - 2) * .08, .05, .85);
S.retire = {
  t: d => `${full(P(d.p))} is ready to retire`, b: d => { const p = P(d.p), n = (p.rg || 0); return `He is ${p.age}, has played ${p.exp + 1} seasons${n ? ` and has ${n === 1 ? 'a ring' : n + ' rings'}` : ''}. "I think that was it for me." If you say nothing, he goes.`; },
  o: [['Ask for one more year', 'Happy players on winning teams say yes more often', d => { const p = P(d.p); if (!p.ret) return 'He already made up his mind to stay.'; if (chance(stayOdds(p))) { delete p.ret; mor(p, 8); return p.con?.yrs > 1 ? 'He laughs. "Fine. One more."' : 'He laughs. "Fine. One more." His contract is up, so you still have to re-sign him.'; } return 'He thanks you, and means it. His mind is made up.'; }], ['Thank him for everything', 'The whole team lifts a little', d => { teamMor(3); L.rep = clamp(L.rep + 1, 0, 100); return 'The room stands up for him.'; }]],
};
