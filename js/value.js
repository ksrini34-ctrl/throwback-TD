// What players and picks are worth in a trade, and how one team sees them. The rules of a trade itself are in franchise.js.
// ---- position values ----
// How much a position matters when all else is equal. A passer is worth the most, then the men who protect him, rush him and
// cover his receivers. Runners, safeties and inside players are easier to replace. A player is priced by his natural spot, so
// moving him around the lineup does not change what others pay.
const POSW = { QB: 1.8, EDGE: 1.2, OT: 1.12, CB: 1.1, WR: 1.1, IDL: .95, S: .8, LB: .78, TE: .78, IOL: .75, RB: .6, DL: 1.07, DB: .95, K: .1 };
const kindOf = p => ['EDGE', 'IDL', 'CB', 'S'].includes(p.nat) ? p.nat : p.pos, posW = p => POSW[kindOf(p)] ?? 1;
// Between the season and free agency a deal in its last year is worth little: only the right to talk to him first.
const dealOver = p => L.phase === 'off' && !!p.con && (['review', 'coach'].includes(L.stage) ? p.con.yrs <= 1 : L.stage === 'resign' && p.con.yrs <= 0);
// ---- players ----
// Four years of football, the nearest one counting most. Stars are worth far more than two average players.
const YEARW = [.4, .26, .2, .14], playW = s => 100 * Math.pow(clamp((s - 1) / 4, 0, 1), 2.6);
// How good he should be in each of the next four years: young men grow toward most of their ceiling, older ones fade.
function outYears(p) {
  const out = [], top = raw(p) + (p.pot - raw(p)) * .8; let s = raw(p);
  for (let i = 0; i < 4; i++) { out.push(s); const age = p.age + i, gap = top - s, over = age + 1 - DECLINE[p.pos]; if (age <= 26 && gap > .05) s += Math.min(gap, .1 + gap * (age > 24 ? .2 : .32)); else if (over > 0) s -= .22 + Math.min(over, 5) * .09; }
  return out;
}
function playerValue(p) {
  const y = p.con ? Math.max(p.con.yrs, 0) : 0, own = dealOver(p) ? 0 : Math.max(y, 1), run = outYears(p); let v = 0;
  // Years past his contract count for half: his new team has to pay him again. Past his prime each year may be his last.
  for (let i = 0; i < 4; i++) v += playW(run[i]) * YEARW[i] * (i < own ? 1 : .5) * clamp(1 - Math.max(0, p.age + i - DECLINE[p.pos] - 1) * .16, .1, 1);
  v = v * posW(p) + clamp(dealGap(p, y) * Math.min(y, 4) * .65, -35, 32); if (p.inj && p.inj.w > 6) v *= v > 0 ? .75 : 1; return Math.max(-25, v);
}
// ---- picks ----
// Priced by where the pick should land: the real order once it is set, else the record so far on top of how good the team
// looks. Nobody knows a team two years out, so later picks sit nearer the middle and cost a little less.
const PICKV = [0, s => 20 + 14 * s + 22 * s ** 5, s => 10 + 6 * s, s => 4.5 + 3 * s];
// Worth more since 3.9.0 (youngPay in tradevalue.js): a first is about 27 late, 36 in the middle and 75 at the very top.
const PICKV5 = [0, s => 27 + 16 * s + 32 * s ** 5, s => 14 + 9 * s, s => 6.5 + 4 * s];
// And way more since 3.9.7 (firstPay): a first is about 66 late, 90 in the middle and 150 at the very top. Seconds and thirds only follow a little.
const PICKV7 = [0, s => 66 + 46 * s + 40 * s ** 5, s => 20 + 16 * s, s => 9 + 6 * s], 
// Since KS's trade logic (js/tradelogic.js): a first, a second and a third stand 650 : 310 : 155, on a scale where real NFL trades of 2025 and 2026 come out.
  PICKV9 = [0, s => 52 * (1 + (s - .5) * .56) + 22 * s ** 8, s => 24.8 * (1 + (s - .5) * .48), s => 12.4 * (1 + (s - .5) * .52)], pickAt = r => (realTrade() ? PICKV9 : firstPay() ? PICKV7 : youngPay() ? PICKV5 : PICKV)[r];
// While one search looks at hundreds of packages nothing about the teams changes, so each pick is only judged once.
let slotMemo = null;
const withPicksPriced = f => { if (slotMemo) return f(); slotMemo = new Map(); try { return f(); } finally { slotMemo = null; } };
function pickSlot(k) { // 1 is the first pick of a round, 0 the last
  if (!slotMemo) return judgeSlot(k); const id = k.y * 1000 + k.o; let v = slotMemo.get(id); if (v === undefined) slotMemo.set(id, v = judgeSlot(k)); return v;
}
// How good a team looks next to the rest of its league, .5 is average, so pick prices hold when the ratings of the whole league move.
function lookOf(tid) {
  let m = slotMemo?.get('league'); if (!m) { const r = L.teams.map(t => teamRate(t.id)), a = avg(r, x => x); m = { r, a, sd: Math.sqrt(avg(r, x => (x - a) ** 2)) || 1 }; slotMemo?.set('league', m); }
  return clamp(.5 + (m.r[tid] - m.a) / m.sd * .2, .1, .9);
}
function judgeSlot(k) {
  const now = k.y === L.year + 1, i = now && L.phase === 'off' && L.draftOrder ? L.draftOrder.indexOf(k.o) : -1; if (i >= 0) return 1 - i / 31;
  const t = T(k.o), g = t.w + t.l + (t.t || 0), look = packages() ? lookOf(k.o) : clamp((teamRate(k.o) - 2.4) / 1.3, .1, .9), good = (look * 6 + winPct(t) * g) / (6 + g), far = clamp(k.y - L.year - 1, 0, 3);
  return clamp(.5 + (.5 - good) * (far ? .5 / far : 1.15), 0, 1);
}
const pickValue = k => pickAt(k.r)(pickSlot(k)) * Math.pow(realTrade() ? .9 : .88, clamp(k.y - L.year - 1, 0, 3));
// ---- how one team sees it ----
// ctx: the whole deal from that team's side, { inn, out } as players, so two passers for one job or a replacement coming back both count.
const NOCTX = { inn: [], out: [] };
function fitOf(a, tid, giving, ctx = NOCTX) {
  const m = roster(tid).filter(p => p.pos === a.pos && p !== a && !ctx.out.includes(p)).concat(ctx.inn.filter(p => p.pos === a.pos && p !== a)).map(raw).sort((x, y) => y - x), next = m[LIMIT[a.pos] - 1], d = raw(a) - (next ?? 1), one = LIMIT[a.pos] === 1;
  if (!giving) return d > .25 ? 1 + Math.min(.16, .04 + d * .07) : a.age <= 25 && a.pot > raw(a) + .4 ? one ? .6 : .85 : one ? .3 : .5;
  if (d <= .1 || a.res) return a.age > 25 ? .92 : 1; // nobody misses a backup
  return (1 + clamp((d - .4) * .16, 0, .35)) * (a.pos === 'QB' && raw(a) >= 3.75 && a.age <= 33 && stageOf(tid) !== 'reb' ? 1.2 : 1); // a good passer is the last man a team lets go
}
function valueTo(a, tid, giving, ctx) { const v = teamValue(a, tid, giving, ctx); return isPick(a) || v <= 0 || tid === me() ? v : v * blockCut(a); }
function teamValue(a, tid, giving, ctx) {
  if (isPick(a)) return pickValue(a) * stagePrice(a, tid, giving); let v = playerValue(a); if (tid === me() || v <= 0) return v;
  v *= stagePrice(a, tid, giving); const f = fitOf(a, tid, giving, ctx); if (giving) return v * f;
  if (a.sg && a.nt > clockNow() - 20) v *= .6; // teams remember that he was free a few months ago
  return v * (a.fl > clockNow() ? Math.min(1, f) : f); // no extra for a man you only just traded for
}
const dealCtx = (inn, out) => { const f = a => a.map(asset).filter(x => x && !isPick(x)); return { inn: f(inn), out: f(out) }; };
// Small pieces do not add up to a big one: anything well below the best piece they give up counts for less, players most of all.
const smallCut = (a, v, big) => v <= 0 || big < 12 ? 1 : 1 - (isPick(a) ? .15 : .4) * clamp(1 - v / (big * .5), 0, 1);
const sameDiv = (a, b) => a !== b && T(a).conf === T(b).conf && T(a).div === T(b).div;
// mine / theirs: arrays of asset ids. ratio >= 1 means the other team says yes.
function tradeEval(tid, mine, theirs) {
  const ctx = dealCtx(mine, theirs), see = (ids, g) => ids.map(id => [asset(id), valueTo(asset(id), tid, g, ctx)]), A = see(mine), B = see(theirs, true), give = sum(B, x => x[1]), big = Math.max(0, ...B.map(x => x[1])), best = Math.max(0, ...A.map(x => x[1]));
  const f = DIFF[L.gd].trade * (1 - clamp(L.rel[tid], -10, 10) * .012) * (sameDiv(tid, me()) ? 1.07 : 1), get = sum(A, x => x[1] === best ? x[1] : x[1] * smallCut(x[0], x[1], big));
  return { get, give, ratio: give <= 0 ? (get >= give ? 1.5 : 0) : get / (give * f) };
}
