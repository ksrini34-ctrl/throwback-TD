// What a player is worth in a trade (KS, 2026-12-30): by his real overall instead of his stars, with his age and his position counting for what
// they really do. Takes over playerValue() from value.js and tt303.js. Picks keep their prices: a first is about 20 to 35, a second 10 to 14, a third 5.
// Online leagues replay every trade on every device, so a league keeps the old prices until its commissioner sims it in a version that has these.
// L.tv marks a league that has moved over: 2 has the prices, 3 also lets trades cross positions.
const newPrices = () => !!L && !L.college && (!L.online || L.tv >= 2);
const anyPos = () => newPrices() && (!L.online || L.tv >= 3);
{ const old = olMake; olMake = function (...a) { const r = old(...a); if (L) L.tv = 3; return r; }; }
{ const old = olSim; olSim = async function (...a) { L.tv = 3; nfl306Rerate(); return old(...a); }; }

// Overall to value: 97 is 85, 92 about 55, 88 about 35, 84 about 20, 80 about 11, 76 about 4.
// A passer who cannot start is easy to find, so for them it falls off sooner: 86 is about 26, 82 about 12, 79 about 6.
const TV_OVR = (v, qb) => { const low = qb ? 72 : 66; return 85 * Math.pow(clamp((ovrLine(v, OVR_PRO) - low) / (97 - low), 0, 1.07), qb ? 2.1 : 2.45); };
// Passers first, then the men who rush them, protect them, catch from them and cover. Kickers go for a late pick at most.
const TV_POS = { QB: 2, EDGE: 1.25, OT: 1.15, WR: 1.15, CB: 1.1, IDL: 1, DL: 1.1, DB: .95, S: .78, LB: .74, TE: .72, IOL: .7, RB: .62, K: .045 };
// The last age at full price, and what every year after that takes off. Runners fall first and fastest, passers and kickers last.
const TV_AGE = { QB: [31, .12], RB: [25, .17], WR: [27, .13], TE: [28, .13], OT: [29, .13], IOL: [29, .13], DL: [28, .13], LB: [27, .14], DB: [27, .14], K: [36, .15] };
const tvAge = p => { const [top, cut] = TV_AGE[p.pos], over = p.age - top; return over > 0 ? Math.max(.08, 1 - over * cut) : p.pos === 'K' ? 1 : 1 + clamp(25 - p.age, 0, 4) * .05; };
function tradeWorth(p) {
  const y = p.con ? Math.max(p.con.yrs, 0) : 0, own = dealOver(p) ? 0 : Math.max(y, 1); let v = 0; outYears(p).forEach((s, i) => { v += TV_OVR(s, p.pos === 'QB') * YEARW[i] * (i < own ? 1 : .5); });
  v *= (TV_POS[kindOf(p)] ?? 1) * tvAge(p);
  // A cheap deal adds up to 35% of what he is worth as a player, so it cannot make a star out of a backup. A bad one can still sink him.
  v += clamp(dealGap(p, y) * Math.min(y, 4) * .5, -30, v * .35); if (p.inj && p.inj.w > 6) v *= v > 0 ? .75 : 1; return Math.max(-25, v);
}
{ const old = playerValue; playerValue = function (p) { return newPrices() ? tradeWorth(p) : old(p); }; }
// A team that is starting over pays little for somebody who will be done before it is good again.
{ const old = stagePrice; stagePrice = function (a, id, giving) { const v = old(a, id, giving); if (!newPrices() || giving || isPick(a) || id === me() || a.pos === 'K') return v; const over = a.age - TV_AGE[a.pos][0]; return over > 0 && leanOf(id) < 0 ? v * (1 - Math.min(over, 4) * .06) : v; }; }
// Any position for any position (KS, 2026-12-30). What a team needs only nudges the price now. Before, a man who would not start for them was
// worth half and one of their starters cost up to half more, unless the same position came back, so fair deals had to be swaps at one spot.
{ const old = fitOf; fitOf = function (a, tid, giving, ctx = NOCTX) {
  if (!anyPos()) return old(a, tid, giving, ctx); const m = roster(tid).filter(p => p.pos === a.pos && p !== a && healthy(p)).map(raw).sort((x, y) => y - x), d = raw(a) - (m[LIMIT[a.pos] - 1] ?? 1);
  if (giving) return d <= .1 || a.res ? 1 : 1.03 + clamp(d * .07, 0, .13) + (a.pos === 'QB' && raw(a) >= 3.75 && a.age <= 33 && stageOf(tid) !== 'reb' ? .08 : 0);
  if (d > .2) return 1 + Math.min(.08, .02 + d * .04); return a.pos === 'QB' || a.pos === 'K' ? .75 : .93; // nobody needs a second passer that much
}; }
