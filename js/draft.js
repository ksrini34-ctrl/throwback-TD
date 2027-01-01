// The draft: what each class is like, what the league thinks of a prospect, his college record, the picks, and the undrafted
// players afterwards. No screens here, those are in draft-ui.js. Scouts and the combine are in care.js.
// ---- classes: 3 rounds, prospects show a star range until scouted ----
// Every class has two deep positions and two thin ones, and some years are simply better than others.
const CLASS_MIX = { QB: 1.25, K: .55, TE: 1.35, RB: 3.8, OT: 1.9, IOL: 2.7 };
function makeClass() {
  const ps = shuffle(POS.filter(p => p !== 'K')), v = L.clv = { y: L.year + 1, up: ps.slice(0, 2), dn: ps.slice(2, 4), q: Math.round(rnd(-.12, .14) * 100) / 100 };
  L.cls = []; L.scout = VISITS + (L.bonus || 0); L.bonus = 0; L.reps = [];
  for (let i = 0; i < 150; i++) {
    const pos = wpick(POS, p => (CLASS_MIX[p] || LIMIT[p]) * (v.up.includes(p) ? 1.45 : v.dn.includes(p) ? .6 : 1)), q = Math.pow(1 - i / 150, 1.4), lift = v.q + (v.up.includes(pos) ? .12 : v.dn.includes(pos) ? -.12 : 0);
    const s = clamp(gauss(1.35 + q * 1.55 + lift * .5, .35), .8, 3.6), p = makePlayer(pos, s, pick([21, 22, 22, 23]), clamp(s + Math.abs(gauss(.36 + q * .62, .52)) + lift, 1, 5));
    p.bias = rnd(-1, 1); if (i > 50 && chance(.08)) { p.pot = clamp(p.pot + rnd(.8, 1.7), 1, 5); p.bias = rnd(-1, -.6); } // a late pick now and then has far more in him than anyone thinks
    p.exp = 0; p.tid = -2; p.fog = rnd(.8, 1.4); L.pl[p.id] = p; L.cls.push(p.id);
  }
}
const classWord = v => v.q > .07 ? 'a strong class' : v.q < -.06 ? 'a weak class' : 'an average class';
const classTxt = v => `Scouts call ${v.y} ${classWord(v)}, deep at ${andList(v.up)} and thin at ${andList(v.dn)}.`;
const prospects = () => (L.cls || []).map(P).filter(p => p && p.tid === -2);
function gradeRange(p) { const c = p.pot + p.bias * p.fog, h = v => Math.round(clamp(v, .5, 5) * 2) / 2; let lo = h(c - p.fog), hi = h(c + p.fog); return [Math.min(lo, h(p.pot)), Math.max(hi, h(p.pot))]; }
// The range on screen. Once the scouts agree on one number it is the number he can reach.
const gradeShown = p => { const g = L.online && T(me())?.kn?.[p.id] ? [0, 0] : L.online && T(me())?.sf?.[p.id] ? olRange(p) : gradeRange(p); return g[0] === g[1] ? [Math.max(p.pot, raw(p)), Math.max(p.pot, raw(p))] : g; }, gradeT = p => { const [a, b] = gradeShown(p).map(v => ovrOf(v)); return a === b ? a + '' : a + ' to ' + b; };
const boardVal = p => { const [a, b] = gradeRange(p); return ((a + b) / 2 * .6 + stars(p) * .4) * (.75 + posW(p) * .25); };
// ---- what the league thinks ----
// The other teams have scouts of their own. What yours find out stays with you: rivals never see your reports.
const lgPot = p => p.pot + p.bias * .55;
const lgVal = p => (lgPot(p) * .6 + (newPrices() ? raw(p) : stars(p)) * .4) * (.75 + posW(p) * .25) - (p.pos === 'K' ? 1 : 0);
function ranking() { const o = {}; prospects().sort((a, b) => lgVal(b) - lgVal(a)).forEach((p, i) => { o[p.id] = i + 1; }); return o; }
// The order at the start of the draft is kept, so his rank does not climb as others are taken.
const lgRank = () => L.draft?.rank || ranking();
function projections() { const o = {}, r = lgRank(); for (const id in r) o[id] = r[id] <= 32 ? 1 : r[id] <= 64 ? 2 : r[id] <= 96 ? 3 : 4; return o; }
const roundW = r => r > 3 ? 'Undrafted' : 'Round ' + r;
// How badly a team needs his position. Below zero: it is set there for years.
function needAt(tid, pos) { const m = roster(tid).filter(x => x.pos === pos).sort((a, b) => raw(b) - raw(a)), w = m[LIMIT[pos] - 1]; return !w ? .8 : raw(w) < 2.6 ? .4 : pos === 'QB' && raw(m[0]) > 3.4 ? -1.2 : 0; }
// ---- college: worked out from his id and his ratings, so it is always the same and takes no room in a save ----
const BIG_SCHOOLS = ['Great Plains State', 'Cypress A&M', 'Lakeshore', 'Bluegrass State', 'Piedmont', 'Red River', 'Palmetto Coast', 'North Harbor', 'Capitol State', 'Cascadia', 'Gulf Tech', 'Iron Range', 'Sierra State', 'Old Dominion Valley', 'Heartland', 'Granite State Tech'];
const SMALL_SCHOOLS = ['Mesa Western', 'Fort Dawson', 'St. Brendan', 'Tidewater', 'Badlands State', 'Pine Hollow', 'Eastern Prairie', 'Copper Canyon', 'Harlow College', 'Bayou Southern'];
function college(p) {
  const h = k => compHash(k + p.id), small = h('sch') < .24, l = small ? SMALL_SCHOOLS : BIG_SCHOOLS, s = clamp(raw(p) + (h('prod') - .5) * 1.7 + (small ? .45 : 0) - 1, 0, 4), n = k => h(k) - .5, R = Math.round;
  const line = { QB: () => `${R((1900 + s * 640 + n('a') * 500) / 10) * 10} yards, ${R(12 + s * 6.5 + n('b') * 7)} TD, ${Math.max(2, R(14 - s * 2.4 + n('c') * 6))} INT`, RB: () => `${R(480 + s * 330 + n('a') * 260)} yards, ${Math.max(1, R(3 + s * 4 + n('b') * 5))} TD`, WR: () => `${R(28 + s * 17 + n('a') * 14)} catches, ${R(380 + s * 270 + n('b') * 180)} yards, ${Math.max(1, R(2 + s * 2.8 + n('c') * 4))} TD`, TE: () => `${R(17 + s * 12 + n('a') * 10)} catches, ${R(190 + s * 170 + n('b') * 120)} yards, ${Math.max(0, R(1 + s * 1.9 + n('c') * 3))} TD`,
    OT: () => `${R(9 + h('a') * 4)} starts, ${Math.max(0, R(8 - s * 1.9 + n('b') * 3))} sacks allowed`, IOL: () => `${R(9 + h('a') * 4)} starts, ${Math.max(0, R(6 - s * 1.4 + n('b') * 3))} sacks allowed`, DL: () => `${R(24 + s * 9 + n('a') * 12)} tackles, ${Math.max(0, 1 + s * 2.6 + n('b') * 3).toFixed(1)} sacks`, LB: () => `${R(48 + s * 19 + n('a') * 20)} tackles, ${Math.max(0, .5 + s * 1.2 + n('b') * 2).toFixed(1)} sacks`,
    DB: () => `${Math.max(0, R(s * 1.5 + n('a') * 2.4))} INT, ${Math.max(1, R(4 + s * 2.8 + n('b') * 5))} pass breakups`, K: () => `${R(clamp(66 + s * 6.5 + n('a') * 9, 55, 97))}% of field goals` }[p.pos]();
  return { n: l[Math.floor(h('nm') * l.length)], small, line, s };
}
// How close he is to his best, once your scouts have a rough idea.
const readyW = p => { if (p.fog >= .75) return ''; const [a, b] = gradeRange(p), g = (a + b) / 2 - raw(p); return g < .8 ? 'Now' : g > 1.6 ? 'Long project' : 'In 1-2 years'; };
// ---- mock draft: round 1 the way the league sees it this week ----
function mockDraft() {
  const strength = id => { const t = T(id), g = t.w + t.l + t.t; return (winPct(t) * g + (t.lp ?? .5) * 4) / (g + 4); }, order = L.phase === 'off' && L.draftOrder ? L.draftOrder : L.teams.map(t => t.id).sort((a, b) => strength(a) - strength(b)), w = L.year + weekLabel() + (L.phase === 'off' ? L.stage : ''), left = prospects().map(p => [p, lgVal(p) + (compHash('mk' + p.id + w) - .5) * .3]), out = [], got = {};
  for (const o of order) { const k = L.picks.find(k => k.y === L.year + 1 && k.r === 1 && k.o === o); if (!k || !left.length) continue; let bi = 0, bv = -9; left.forEach(([p, v], i) => { if (v < bv - .8) return; const x = v + (got[k.own + p.pos] ? -.5 : needAt(k.own, p.pos)); if (x > bv) { bv = x; bi = i; } }); const p = left.splice(bi, 1)[0][0]; got[k.own + p.pos] = 1; out.push({ n: out.length + 1, t: k.own, p }); }
  return out;
}
// ---- the picks ----
function startDraft() { L.draft = { i: 0, list: [], rank: ranking() }; for (let r = 1; r <= 3; r++) for (const o of L.draftOrder) { const k = L.picks.find(k => k.y === L.year + 1 && k.r === r && k.o === o); if (k) L.draft.list.push(k.id); } L.draft.n = L.draft.list.length; L.draft.log = []; }
const onClock = () => L.draft && L.draft.i < L.draft.n ? L.picks.find(k => k.id === L.draft.list[L.draft.i]) : null;
function draftPick(p, k) {
  const tid = k.own, evalPick=v21DraftGrade(p,k); signTo(p, tid, ROOKIE_PAY[k.r], 4, 1); p.exp = 0; p.dr = { y: L.year + 1, r: k.r, n: L.draft.i + 1 }; p.morale = 78; if (tid === me()) { const mates = roster(tid).filter(x => x.pos === p.pos && !x.res); if (mates.length > LIMIT[p.pos]) p.res = true; }
  pickUsed(p, k); noteRookie(p, k.r, L.draft.i + 1); L.draft.log.unshift({ n: L.draft.i + 1, r: k.r, t: tid, p: p.id, nm: full(p), pos:p.pos, rk:evalPick.rank, grade:evalPick.grade, score:evalPick.score, why:evalPick.why }); v21Picked(p,k,evalPick); L.draft.i++; if (tid !== me() && capRoom(tid) < 0) tidyTeam(tid); if (L.draft.i <= 5) news(`Pick ${L.draft.i}: ${tname(tid)} ${does(tid, 'take')} ${full(p)} (${spotOf(p)}).`, { p: p.id });
}
function aiPick() { // the better the rivals (general manager difficulty), the less a prospect's reputation fools them
  const k = onClock(), tid = k.own, eye = DIFF[L.gd].eye, later = -.12 * leanOf(tid) + v21DraftLean(tid), need = {}; for (const pos of POS) need[pos] = needAt(tid, pos);
  draftPick(prospects().map(p => [p, lgVal(p) + need[p.pos] * v21DraftNeed(tid) + later * (lgPot(p) - raw(p)) - (1 - eye) * p.bias * .22 - ORG.eye * orgOf(tid) * p.bias + gauss(0, .22 * eye) - (p.pos === 'K' && k.r < 3 ? 2 : 0)]).sort((a, b) => b[1] - a[1])[0][0], k);
}
function draftToMe() { let n = 0; while (onClock() && onClock().own !== me() && n++ < 200) aiPick(); }
function tradeDownOffer() { // a team behind you wants your pick
  const k = onClock(); if (!k || k.own !== me()) return null; const later = L.draft.list.slice(L.draft.i + 1).map(id => L.picks.find(x => x.id === id)).filter(x => x.own !== me() && x.r <= k.r + 1 && v21SpendPick(x.own,x)).slice(2, 26), v = pickSlotVal(L.draft.i);
  for (const x of shuffle(later)) { const add = L.picks.filter(z => z.own === x.own && z !== x && !(x.r===1&&z.r===1) && v21SpendPick(z.own,z) && (z.y > k.y || L.draft.list.indexOf(z.id) > L.draft.i)).sort((a, b) => pickValue(a) - pickValue(b)).find(z => pickSlotVal(L.draft.list.indexOf(x.id)) + pickValue(z) * .9 > v * .95 && pickSlotVal(L.draft.list.indexOf(x.id)) + pickValue(z) * .9 <= v * 1.22); if (add) return { tid: x.own, give: k.id, get: [x.id, add.id] }; } return null;
}
const pickSlotVal = i => pickAt(Math.min(3, (i >> 5) + 1))(1 - (i % 32) / 31);
function takeTradeDown(o) { const k = L.picks.find(x => x.id === o.give); k.own = o.tid; o.get.forEach(id => L.picks.find(x => x.id === id).own = me()); news(`${tname(me())} trade down with ${T(o.tid).name}.`); }
// ---- undrafted: they pick their team, and the phones ring everywhere at once ----
const udfaHome = p => shuffle([...L.teams]).find(t => t.id !== me() && (activeN(t.id, p.pos) < LIMIT[p.pos] || roster(t.id).filter(x => x.res).length < 3) && capRoom(t.id) > 3);
function joinUdfa(p, tid) { signTo(p, tid, 1, 3, 1); p.exp = 0; p.dr = { y: L.year + 1, r: 4 }; }
// What decides it: a chance to play, a visit from you, your reputation, and how many others are calling.
function udfaOdds(p) { const n = prospects().filter(x => lgVal(x) > lgVal(p)).length; return clamp(.62 + needAt(me(), p.pos) * .3 + (p.vis ? .18 : 0) + (L.rep - 50) / 250 - (n < 6 ? .22 : n < 16 ? .1 : 0), .15, .95); }
function rivalUdfa(p) { const t = udfaHome(p); if (t) { joinUdfa(p, t.id); return t.id; } p.tid = -1; return -1; }
// Your call. After every call another team lands somebody too.
function callUdfa(p) {
  if (!chance(udfaOdds(p))) { const t = rivalUdfa(p); return { ok: 0, x: t < 0 ? `${full(p)} turns you down and waits for something better.` : `${full(p)} signs with ${tname(t)} instead.` }; }
  joinUdfa(p, me()); p.nt = holdUntil(); p.sg = 1; noteRookie(p, 4, 0); const o = prospects().sort((a, b) => lgVal(b) - lgVal(a)).slice(0, 6), q = o.length ? pick(o) : null, t = q && rivalUdfa(q);
  return { ok: 1, x: `${full(p)} signs for 1M.${q && t >= 0 ? ` Meanwhile ${tname(t)} ${does(t, 'land')} ${nm(q)} (${spotOf(q)}).` : ''}` };
}
function finishUdfa() { for (const p of prospects().sort((a, b) => lgVal(b) - lgVal(a))) { const t = chance(.55) && udfaHome(p); if (t) joinUdfa(p, t.id); else if (raw(p) > 1.9 || p.pot > 3) p.tid = -1; else delete L.pl[p.id]; } }
// ---- your draft picks over the years ----
function noteRookie(p, r, n) { if (p.tid === me() && (!L.auto||L.qa)) L.dcl = [{ y: L.year + 1, r, n, id: p.id, nm: nm(p), pos: p.pos, s0: stars(p), pk: Math.round(raw(p) * 100) / 100, rk: L.draft?.rank?.[p.id] }, ...(L.dcl || [])].slice(0, 450); }
function noteDrafts() { for (const d of L.dcl || []) { const p = P(d.id); if (p) d.pk = Math.round(Math.max(d.pk, raw(p), p.pk || 0) * 100) / 100; } }
// Judged by the best he ever was against what his round usually brings.
function verdict(d) { const p = P(d.id), best = Math.max(d.pk, p ? raw(p) : 0), x = best - [0, 3.4, 2.8, 2.5, 2.4][d.r], seen = (L.phase === 'off' ? L.year + 1 : L.year) - d.y; return best >= 4.25 ? ['Star', 'good'] : x >= .25 ? ['Hit', 'good'] : x >= -.4 ? seen < 2 ? ['On track', ''] : ['Solid', ''] : seen < 2 ? ['Too early', 'dim'] : ['Miss', 'badc']; }
// Picked later than the league had him ranked, or earlier.
const valueW = d => !d.rk || !d.n ? '' : d.n - d.rk >= 10 ? 'Steal' : d.rk - d.n >= 14 ? 'Reach' : 'Fair';
