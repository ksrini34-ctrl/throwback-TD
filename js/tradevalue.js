// What a player is worth in a trade (KS, 2026-12-30): by his real overall instead of his stars, with his age and his position counting for what
// they really do. Takes over playerValue() from value.js and tt303.js. Pick prices are in value.js.
// Online leagues replay every trade on every device, so a league keeps the old prices until its commissioner sims it in a version that has these.
// L.tv marks a league that has moved over: 2 has the prices, 3 also lets trades cross positions, 4 has the package rules at the end,
// 5 pays more for young players and picks and counts contracts in full (KS, 2026-12-30: a mid first is an 85 overall receiver of 26, Jeanty a high first),
// 6 lets good, great and elite players keep most of their value when they are old (KS, 2026-12-30),
// 7 has firsts worth more than twice as much: Justin Jefferson and a mid first get Jaxon Smith-Njigba (KS, 2026-12-30),
// 8 makes that hold in a league under way: a man you traded for this season is not marked down much, buyers want firsts too, and a team asks no
// extra for its star when another star comes back,
// 9 is KS's trade logic (js/tradelogic.js): four team states, needs, contracts, and picks priced after real NFL trades.
const newPrices = () => !!L && !L.college && (!L.online || L.tv >= 2);
const anyPos = () => newPrices() && (!L.online || L.tv >= 3);
const packages = () => newPrices() && (!L.online || L.tv >= 4);
const youngPay = () => packages() && (!L.online || L.tv >= 5);
const oldPay = () => youngPay() && (!L.online || L.tv >= 6);
const firstPay = () => oldPay() && (!L.online || L.tv >= 7);
const starSwap = () => firstPay() && (!L.online || L.tv >= 8);
const realTrade = () => starSwap() && (!L.online || L.tv >= 9);
const youthTrade = () => realTrade() && (!L.online || L.tv >= 11);
const bigTrade = () => youthTrade() && (!L.online || L.tv >= 13);
const starTrade = () => bigTrade() && (!L.online || L.tv >= 14); // stars at 90+ at 1.4 and replaceable runners at .5 (3.19.0): their own step
const rbTrade = () => starTrade(); // runners (RB) at .5 in trade prices, with the same step as the stars
const iolTrade = () => youthTrade() && (!L.online || L.tv >= 12); // interior linemen at .85 in trade prices (3.19.0): its own step // the youth premium (tradelogic.js): its own step, so leagues on 3.19.0 and older keep their prices
{ const old = olMake; olMake = function (...a) { const r = old(...a); if (L) L.tv = 15; return r; }; }
{ const old = olSim; olSim = async function (...a) { L.tv = 15; L.rt = Math.max(L.rt || 0, 312); nfl306Rerate(); return old(...a); }; }

// Overall to value, before position and age: 97 is 85, 92 about 52, 88 about 32, 84 about 18, 80 about 9, 76 about 3.
// A passer who cannot start is easy to find, so for them it falls off sooner: 86 is about 22, 82 about 9, 79 about 4.
const TV_OVR = (v, qb, low = qb ? 72 : 66) => { return 85 * Math.pow(clamp((ovrLine(v, OVR_PRO) - low) / (97 - low), 0, 1.07), packages() ? qb ? 2.4 : 2.8 : qb ? 2.1 : 2.45); };
// Passers first, then the men who rush them, protect them, catch from them and cover. Kickers go for a late pick at most.
const TV_POS = { QB: 2, EDGE: 1.25, OT: 1.15, WR: 1.15, CB: 1.1, IDL: 1, DL: 1.1, DB: .95, S: .78, LB: .74, TE: .72, IOL: .7, RB: .62, K: .045 };
// The last age at full price, and what every year after that takes off. Runners fall first and fastest, passers and kickers last.
const TV_AGE = { QB: [31, .12], RB: [25, .17], WR: [27, .13], TE: [28, .13], OT: [29, .13], IOL: [29, .13], DL: [28, .13], LB: [27, .14], DB: [27, .14], K: [36, .15] };
const tvAge = p => { const [top, cut] = TV_AGE[p.pos], over = p.age - top; return over > 0 ? Math.max(.08, 1 - over * cut) : p.pos === 'K' ? 1 : 1 + clamp(25 - p.age, 0, 4) * .05; };
// Youth: what every year under 27 adds, on top of the football he still has in him. The part of a price above 45 gets half of it, so a young star
// is worth a lot more without costing a whole draft. A young passer is still paid for what he may become: teams wait for him until about 26.
const TV_YOUNG = [0, .16, .3, .44, .58, .7, .8], tvYoung = (p, v) => v <= 0 || p.pos === 'K' ? 0 : TV_YOUNG[clamp(27 - p.age, 0, 6)] * tvBase(v, .5);
// What age and contract add to a price is worked out on this: in full up to 45, on a share of the rest above it. Since 3.9.7 the share is smaller,
// so two superstars are not a whole star apart only because one is younger and cheaper.
const tvBase = (v, k) => Math.min(v, 45) + Math.max(0, v - 45) * (firstPay() ? .3 : k);
// The contract, both ways: how far under the market he plays and for how long adds up to 60%. Every million over it, for every year left, comes off.
function tvDeal(p, v, y) { const g = dealGap(p, y); return g < 0 ? Math.max(-40, g * clamp(y, 1, 4) * .6) : dealOver(p) || v <= 0 ? 0 : tvBase(v, 1) * .6 * clamp(g / Math.max(1, market(p)), 0, 1) * (.25 + .1875 * clamp(y, 0, 4)); }
// Old and still good: 0 at 77 overall, 1 from 95. The better he is, the less every year past his prime takes off, and the less he is expected to
// fade. His contract can take at most 40% of an elite player's price. Somebody who could retire any year
// (three years past DECLINE) loses a bit more. A veteran who is no longer good drops off as before.
const tvStill = p => clamp((ovrLine(raw(p), OVR_PRO) - 77) / 18, 0, 1), tvOld = p => { const [top, cut] = TV_AGE[p.pos], over = p.age - top, q = tvStill(p); return over <= 0 ? 1 : Math.max(.08 + .36 * q, 1 - over * Math.min(cut, p.pos === 'RB' ? .13 - .04 * q : 1) * (1 - .76 * q ** .7)) * (1 - .08 * clamp(p.age - DECLINE[p.pos] - (p.pos === 'RB' ? 4 : 2), 0, 6)); };
function youngWorth(p) {
  const y = p.con ? Math.max(p.con.yrs, 0) : 0, own = dealOver(p) ? 0 : Math.max(y, 1), qb = p.pos === 'QB', low = qb ? 72 - clamp(26 - p.age, 0, 3) * 2 : 66, still = oldPay(), q = still ? tvStill(p) : 0, now = raw(p); let v = 0; outYears(p).forEach((s, i) => { if (s < now) s = now - (now - s) * (1 - (p.pos === 'RB' ? .85 : .65) * q); v += TV_OVR(s, qb, low) * YEARW[i] * (i < own ? 1 : .6); });
  v *= (kindOf(p) === 'RB' ? .74 : TV_POS[kindOf(p)] ?? 1) * (still && p.pos !== 'K' ? tvOld(p) : Math.min(1, tvAge(p))); v += tvYoung(p, v); const deal = tvDeal(p, v, y); v += still && v > 0 ? Math.max(deal, q ? -v * (1.2 - .8 * q) : deal) : deal;
  if (p.inj && p.inj.w > 6) v *= v > 0 ? .75 : 1; if (v > 0) v *= clamp(v / 8, .3, 1); if (firstPay() && v > 100) v = 100 + (v - 100) * (starSwap() ? .75 : .8); return Math.max(-30, v); // one superstar and a first get a better one
}
function tradeWorth(p) {
  if (youngPay()) return youngWorth(p);
  const y = p.con ? Math.max(p.con.yrs, 0) : 0, own = dealOver(p) ? 0 : Math.max(y, 1); let v = 0; outYears(p).forEach((s, i) => { v += TV_OVR(s, p.pos === 'QB') * YEARW[i] * (i < own ? 1 : .5); });
  v *= (TV_POS[kindOf(p)] ?? 1) * tvAge(p);
  // A cheap deal adds up to 35% of what he is worth as a player, so it cannot make a star out of a backup. A bad one can still sink him.
  v += clamp(dealGap(p, y) * Math.min(y, 4) * .5, -30, v * .35); if (p.inj && p.inj.w > 6) v *= v > 0 ? .75 : 1; if (packages() && v > 0) v *= clamp(v / 8, .3, 1); return Math.max(-25, v); // every team has backups of its own
}
{ const old = playerValue; playerValue = function (p) { return newPrices() ? tradeWorth(p) : old(p); }; }
// A team that is starting over pays little for somebody who will be done before it is good again.
// Teams that are buying or contending pay the most for an old star, and do not let their own go cheap (KS, 2026-12-30). A team that is
// starting over takes little off for somebody who is still that good.
{ const old = stagePrice; stagePrice = function (a, id, giving) {
  let v = old(a, id, giving); if (starSwap() && !giving && id !== me()) { if (isPick(a)) return a.r === 1 ? Math.max(v, .97) : v; if (a.fl > clockNow()) v *= .97 / .93; }
  if (!newPrices() || isPick(a) || id === me() || a.pos === 'K') return v; const over = a.age - TV_AGE[a.pos][0], lean = over > 0 ? leanOf(id) : 0, q = lean && oldPay() ? tvStill(a) : 0;
  if (lean > 0) return a.fl > clockNow() ? v : v * (1 + (giving ? .1 : .2) * Math.min(lean, 1) * q); return giving || !lean ? v : v * (1 - Math.min(over, 4) * .06 * (1 - .75 * q));
}; }
// Any position for any position (KS, 2026-12-30). What a team needs only nudges the price now. Before, a man who would not start for them was
// worth half and one of their starters cost up to half more, unless the same position came back, so fair deals had to be swaps at one spot.
{ const old = fitOf; fitOf = function (a, tid, giving, ctx = NOCTX) {
  if (!anyPos()) return old(a, tid, giving, ctx); const m = roster(tid).filter(p => p.pos === a.pos && p !== a && healthy(p)).map(raw).sort((x, y) => y - x), d = raw(a) - (m[LIMIT[a.pos] - 1] ?? 1);
  if (giving && starSwap() && playerValue(a) >= 70 && ctx.inn.some(p => playerValue(p) >= playerValue(a) * .6)) return 1; // a star comes back, at any position
  if (giving) return d <= .1 || a.res ? 1 : (firstPay() ? 1.03 + clamp(d * .03, 0, .05) : 1.03 + clamp(d * .07, 0, .13)) + (a.pos === 'QB' && raw(a) >= 3.75 && a.age <= 33 && stageOf(tid) !== 'reb' ? .08 : 0);
  if (d > .2) return 1 + Math.min(.08, .02 + d * .04); return a.pos === 'QB' || a.pos === 'K' ? .75 : .93; // nobody needs a second passer that much
}; }
// ---- packages and mega deals (KS, 2026-12-30) ----
// A package of real pieces can land a star: anything worth 40% of the best thing they give up counts in full. Scraps count for much less, and
// so does every player after the third, because somebody has to be cut for him. That way a pile of backups never adds up to anything.
const pkCut = (a, v, big) => v <= 0 || big < 12 ? 1 : 1 - (isPick(a) ? .3 : .7) * clamp(1 - v / (big * .4), 0, 1), PK_MEN = [1, 1, 1, .7, .4, .15];
{ const old = tradeEval; tradeEval = function (tid, mine, theirs) {
  if (!packages()) return old(tid, mine, theirs); const ctx = dealCtx(mine, theirs), see = (ids, g) => ids.map(id => [asset(id), valueTo(asset(id), tid, g, ctx)]), A = see(mine).sort((x, y) => y[1] - x[1]), B = see(theirs, true), give = sum(B, x => x[1]), big = Math.max(0, ...B.map(x => x[1])), best = Math.max(0, A[0]?.[1] || 0);
  let men = -B.filter(x => !isPick(x[0])).length + 1; men = Math.min(0, men); // as many players back as they send costs them no roster spot
  const f = DIFF[L.gd].trade * (1 - clamp(L.rel[tid], -10, 10) * .012) * (sameDiv(tid, me()) ? 1.07 : 1), get = sum(A, ([a, v], i) => v <= 0 ? v : v * (i ? pkCut(a, v, big) : 1) * (isPick(a) ? 1 : PK_MEN[clamp(men++, 0, PK_MEN.length - 1)]));
  const thin = big > 35 && mine.length ? clamp(.5 + .5 * best / (big * .3), .5, 1) : 1; // somebody worth having has to lead the package for a star
  return { get, give, ratio: give <= 0 ? (get >= give ? 1.5 : 0) : get / (give * f) * thin };
}; }
// The finder also looks for the biggest name each team would send for everything you put in, then fills the deal up with more players and
// picks while they still say yes and it stays a fair price.
const MEGA = 40; // what your side has to be worth
function megaDeals(mine, pos) {
  const A = mine.map(asset), cap = sum(A, fairOf); if (cap < MEGA || pos === 'Picks') return []; const out = [], mate = roster(me()).filter(p => !A.includes(p)), gain = p => { const a = mate.filter(x => x.pos === p.pos && healthy(x)).map(raw).sort((x, y) => y - x); return clamp(raw(p) - (a[LIMIT[p.pos] - 1] ?? 1), 0, 2); };
  for (const t of L.teams) {
    if (t.id === me() || L.jobs?.includes(t.id)) continue; const all = tradeIds(t.id).map(asset).filter(a => !a.nflExtra && a.pos !== 'K').map(a => ({ a, f: fairOf(a) })).filter(x => x.f >= 4 && x.f <= cap).sort((x, y) => y.f - x.f), yes = s => { const ids = s.map(x => x.a.id); return tradeEval(t.id, mine, ids).ratio >= 1 && !tradeProblem(t.id, mine, ids); }; let top = null;
    for (const x of all.filter(x => !isPick(x.a) && x.f >= Math.max(30, cap * .4) && (pos === 'All' || x.a.pos === pos)).slice(0, 6)) {
      const s = [x]; if (!yes(s)) continue; let f = x.f; for (const y of all) { if (s.length >= 5) break; if (y === x || f + y.f > cap || y.a.pos === 'QB' && s.some(z => z.a.pos === 'QB') || !yes([...s, y])) continue; s.push(y); f += y.f; }
      const r = 100 + x.f + 40 * f / cap + 8 * gain(x.a); if (!top || r > top.r) top = { tid: t.id, mine: [...mine], theirs: s.map(z => z.a.id), r, big: 1 };
    }
    if (top) out.push(top);
  }
  return out.sort((a, b) => b.r - a.r).slice(0, 10);
}
{ const old = findOffers; findOffers = function (mine, pos = 'All') {
  const a = old(mine, pos); if (!packages() || tradeClosed()) return a; const big = megaDeals(mine, pos), key = o => o.tid + ':' + [...o.theirs].map(String).sort().join(), has = new Set(big.map(key)); return [...big, ...a.filter(o => !has.has(key(o)))].slice(0, 24);
}; }
