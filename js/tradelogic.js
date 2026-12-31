// KS's trade logic (2026-12-30): four team states, needs, contracts, guardrails, reasons and counteroffers, on top of the prices in tradevalue.js.
// Pick prices follow real trades. One first and a bit: Trent McDuffie, Jaylen Waddle, Jordan Davis, Dexter Lawrence. Two firsts or a first and more:
// Micah Parsons, Sauce Gardner, Jeffery Simmons, Myles Garrett. A second: DJ Moore, Jessie Bates. A third or later: most ordinary starters.
// Online leagues use it from L.tv 9 on (realTrade in tradevalue.js), so trades made before replay as they were.
const TL = {
  BUNDLE_TAX: .92, STATE_TOLERANCE: 1, RIVAL: 1.06, EAGER: .96, VET_FIRST: 1.35, DRAFT_WEEK: .08, REB_ROOM: 15, REDUNDANT: .82, TOP: .52, // the part of a price above 50 counts this much, so stars cost one to two firsts and a bit, as in real trades
  //            contending, buying, selling, rebuilding
  VET: { con: 1.18, buy: 1.16, sell: .78, reb: .75 }, YOUNG: { con: 1.02, buy: 1.1, sell: 1.18, reb: 1.22 }, // buying and selling teams are more aggressive (KS, 2026-12-31)
  PICK: [0, { con: .78, buy: .78, sell: 1.22, reb: 1.28 }, { con: .84, buy: .84, sell: 1.17, reb: 1.18 }, { con: .88, buy: .88, sell: 1.12, reb: 1.12 }],
  DUMP: { con: .7, buy: .8, sell: 1.05, reb: 1.1 },
  // Age to share of the price, straight lines between the points.
  AGE: { RB: [[25, 1.05], [27, .78], [29, .52], [33, .25]], QB: [[34, 1.08], [36, .9], [38, .9], [39, .7], [43, .35]], WR: [[28, 1.05], [30, .82], [35, .45]], CB: [[28, 1.05], [30, .82], [35, .45]], X: [[29, 1.04], [31, .84], [36, .5], [39, .35]] },
  // How far under (+) or over (-) the market he plays, to what it does to his price.
  DEAL: [[-1, .72], [-.3, .88], [-.1, .97], [.1, 1.03], [.3, 1.15], [.8, 1.28]],
};
// Online leagues on old rules (L.tv under 10) keep the prices they were played with, so trades made before still replay the same.
const TL_V9 = { ...TL, VET: { con: 1.18, buy: 1.12, sell: .88, reb: .75 }, YOUNG: { con: 1.02, buy: 1.05, sell: 1.12, reb: 1.22 }, PICK: [0, { con: .78, buy: .85, sell: 1.15, reb: 1.28 }, { con: .84, buy: .9, sell: 1.1, reb: 1.18 }, { con: .88, buy: .93, sell: 1.06, reb: 1.12 }] };
const tlv = () => !L?.online || L.tv >= 10 ? TL : TL_V9;
const tlLine = (a, x) => { if (x <= a[0][0]) return a[0][1]; for (let i = 1; i < a.length; i++) if (x <= a[i][0]) return a[i - 1][1] + (a[i][1] - a[i - 1][1]) * (x - a[i - 1][0]) / (a[i][0] - a[i - 1][0]); return a[a.length - 1][1]; };
const tlOvr = p => ovrLine(raw(p), OVR_PRO), tlOver = p => (p.con?.sal || 0) > 1.3 * market(p) && p.con.sal > 3, tlDump = p => tlOver(p) && tlOvr(p) < 78;
// 3.20: a single, identity-independent valuation. All inputs are live game data;
// no player/name/ID lookup, manual price, overall threshold bonus or age bracket floor.
function formulaTrade() { return !!L && (!L.online || L.tv >= 15); }
const FV_POS = { QB: 1.95, EDGE: 1.22, OT: 1.16, WR: 1.10, CB: 1.10, DL: 1.05, IDL: .98, DB: .94, IOL: .84, S: .80, LB: .76, TE: .76, RB: .57, K: .06 };
const FV_PRIME = { QB: 32, RB: 25, WR: 28, TE: 29, OT: 30, IOL: 30, DL: 29, LB: 28, DB: 28, K: 36 };
function formulaValue(p) {
  const college = !!L.college, scale = college ? OVR_COL : OVR_PRO, skill = raw(p), potential = clamp(Math.max(skill, Number.isFinite(p.pot) ? p.pot : skill), .5, 5);
  const age = Number.isFinite(p.age) ? p.age : 27, pos = kindOf(p), prime = college ? 22 : FV_PRIME[p.pos] ?? 28;
  const years = college ? Math.max(1, 23 - age) : dealOver(p) ? 0 : Math.max(0, p.con?.yrs ?? 0);
  const floor = p.pos === 'QB' ? 72 : 67, position = FV_POS[pos] ?? 1, decay = p.pos === 'RB' ? .18 : p.pos === 'QB' ? .075 : .105;
  let production = 0, projected = skill;
  for (let i = 0; i < YEARW.length; i++) {
    const ovr = ovrLine(projected, scale), quality = Math.pow(clamp((ovr - floor) / (97 - floor), 0, 1.12), 2.65);
    const ageFactor = Math.exp(-decay * (1 - .32 * clamp((ovr - 76) / 21, 0, 1)) * Math.pow(Math.max(0, age + i - prime), 1.18));
    const control = i < years ? 1 : .55;
    production += 95 * quality * YEARW[i] * position * ageFactor * control;
    const growth = clamp((prime - age - i) / 7, 0, 1) * .33;
    projected = clamp(projected + (potential - projected) * growth, .5, 5);
  }
  // The modest youth premium is smooth and tied to actual ability, not a minimum price.
  const youth = 1 + .025 * clamp((college ? 22 : 27) - age, 0, 7);
  const football = production * youth;
  const marketPay = Math.max(1, market(p)), salary = Number.isFinite(p.con?.sal) ? p.con.sal : marketPay;
  const term = clamp(years / 4, 0, 1), surplus = clamp((marketPay - salary) / marketPay, -2, 1);
  const discount = football * .36 * term * surplus;
  // A materially overpriced, multi-year contract can have negative trade value.
  const burden = Math.max(0, salary - marketPay) * Math.min(years, 4) * .36;
  const contract = college || !p.con ? 0 : discount - burden;
  const health = p.inj?.w ? 1 - .30 * clamp(p.inj.w / 16, 0, 1) : 1;
  const total = Math.max(-30, (football + contract) * (football + contract > 0 ? health : 1));
  return { football, contract, health, total };
}
{ const previous = playerValue; playerValue = function (p) { return formulaTrade() ? formulaValue(p).total : previous(p); }; }

// ---- what a player is worth ----
{ const old = youngWorth; youngWorth = function (p) {
  if (!realTrade() || p.pos === 'K') return old(p); const y = p.con ? Math.max(p.con.yrs, 0) : 0, own = dealOver(p) ? 0 : tlOver(p) ? 1 : Math.max(y, 1), qb = p.pos === 'QB', low = qb ? 72 - clamp(26 - p.age, 0, 3) * 2 : 66, q = tvStill(p), now = raw(p); let v = 0;
  outYears(p).forEach((s, i) => { if (s < now) s = now - (now - s) * (1 - (p.pos === 'RB' ? .85 : .65) * q); v += TV_OVR(s, qb, low) * YEARW[i] * (i < own ? 1 : .6); });
  // An old star keeps more of his price than an ordinary man of his age. Whoever could retire any year loses a bit.
  const f = tlLine(TL.AGE[kindOf(p)] || TL.AGE[p.pos] || TL.AGE.X, p.age); v *= (kindOf(p) === 'RB' ? (rbTrade() ? .5 : .74) : kindOf(p) === 'IOL' && bigTrade() ? 1 : kindOf(p) === 'IOL' && iolTrade() ? .85 : TV_POS[kindOf(p)] ?? 1) * (f >= 1 ? f : 1 - (1 - f) * (1 - .4 * q)) * (1 - .06 * clamp(p.age - DECLINE[p.pos] - (p.pos === 'RB' ? 4 : 2), 0, 6)); v += tvYoung(p, v);
  // Stars (general rule): a 90+ player costs more in trades at any position but runners.
  if (bigTrade() && p.pos !== 'K' && kindOf(p) !== 'RB' && v > 0 && ovrLine(raw(p), OVR_PRO) >= 90) v *= starTrade() ? 1.4 : 1.25;
  // Youth premium (KS, 2026-12-31): a 24 to 28 year old at 76 to 88 overall is worth at least 20 to 45, as he was in the real trades. His contract still counts.
  if (youthTrade() && p.age >= 24 && p.age <= 28 && p.pos !== 'K') { const o = ovrLine(raw(p), OVR_PRO); if (o >= 76 && o <= 88) v = Math.max(v, 20 + (o - 76) * 25 / 12); }
  if (v > 0 && y && !dealOver(p)) { // the longer the deal, the more it counts. A bad one on somebody who cannot play is a price of its own.
    const g = dealGap(p, y), m = 1 + (tlLine(TL.DEAL, g / Math.max(1, market(p))) - 1) * clamp(.4 + .2 * y, 0, 1), x = v + Math.min(0, g) * clamp(y, 1, 4) * .6 * (1 - .8 * q), w = clamp(x / v + 1, 0, 1); v = x < 0 ? v * m * w + x * (1 - w) : v * m;
  }
  if (p.inj && p.inj.w > 6) v *= v > 0 ? .75 : 1; if (v > 0) v *= clamp(v / 8, .3, 1); if (v > 50) v = 50 + (v - 50) * TL.TOP; return Math.max(-30, v);
}; }
// ---- how a team in each state sees it ----
function tlState(a, id) {
  const k = stageOf(id); if (isPick(a)) return (tlv().PICK[a.r]?.[k] ?? 1) + (L.phase === 'off' && L.stage === 'draft' ? TL.DRAFT_WEEK : 0); if (a.pos === 'K') return 1; if (tlDump(a)) return k === 'con' && capRoom(id) > 25 ? .9 : TL.DUMP[k];
  const good = clamp((tlOvr(a) - 76) / 10, 0, 1), up = clamp((ovrLine(a.pot || 0, OVR_PRO) - 78) / 10, 0, 1); let m = 1;
  if (a.age >= 27) { m = 1 + (tlv().VET[k] - 1) * good; if (m < 1) m = 1 - (1 - m) * (1 - .5 * tvStill(a)); } else if (a.age <= 25) m = 1 + (tlv().YOUNG[k] - 1) * Math.max(good, up);
  return k === 'reb' && a.con?.yrs === 1 ? m * .94 : m;
}
// What a team gives up counts at its plain price. A piece you only just traded for earns nothing extra, so passing it around does not pay.
{ const old = stagePrice; stagePrice = function (a, id, giving) { if (!realTrade()) return old(a, id, giving); if (tlv() === TL_V9) { if (giving || id === me()) return 1; const m = tlState(a, id); return a.fl > clockNow() ? Math.min(1, m) * .97 : m; } if (id === me()) return 1; const k = stageOf(id); // a buying team spends picks easily, a selling team lets go of veterans for less (KS, 2026-12-31)
  if (giving) return isPick(a) ? (k === 'buy' ? .85 : 1) : k === 'sell' && a.age >= 27 ? .85 : 1; const m = tlState(a, id); return a.fl > clockNow() ? Math.min(1, m) * .97 : m; }; }
// How badly a team needs a position: 0 is fine, 1 is a hole. From .6 on it pays extra.
const tlMates = (tid, pos, a, ctx = NOCTX) => roster(tid).filter(p => p.pos === pos && p !== a && healthy(p) && !ctx.out.includes(p)).concat(ctx.inn.filter(p => p.pos === pos && p !== a && a && raw(p) >= raw(a))).map(raw).sort((x, y) => y - x)[LIMIT[pos] - 1] ?? 1;
const needLvl = (tid, pos, a, ctx) => clamp((3.5 - tlMates(tid, pos, a, ctx)) / 1.5, 0, 1);
{ const old = fitOf; fitOf = function (a, tid, giving, ctx = NOCTX) {
  if (!realTrade()) return old(a, tid, giving, ctx); const w = tlMates(tid, a.pos, a, ctx), d = raw(a) - w; if (giving) return a.pos === 'QB' && d > .1 && raw(a) >= 3.75 && a.age <= 33 && stageOf(tid) !== 'reb' ? 1.08 : 1;
  if (d > .2) { const n = needLvl(tid, a.pos, a, ctx); return a.pos === 'QB' && n > .4 ? 1.15 : n > .6 ? 1.06 + .08 * (n - .6) / .4 : 1; } return w >= 2.6 && !(a.age <= 24 && a.pot > raw(a) + .4) ? TL.REDUNDANT : .93;
}; }
// ---- the answer ----
const tlRival = tid => sameDiv(tid, me()) && (stageOf(tid) === 'con' || stageOf(me()) === 'con');
const tlMen = ids => ids.map(asset).filter(a => a && !isPick(a)), tlOldVet = p => p.age >= (p.pos === 'RB' ? 27 : p.pos === 'QB' ? 34 : 29);
// A rebuilding team hands a first over for veterans only when it clearly wins the deal.
const tlVetFirst = (tid, mine, theirs) => stageOf(tid) === 'reb' && theirs.some(id => { const a = asset(id); return isPick(a) && a.r === 1; }) && sum(tlMen(mine).filter(p => p.age >= 27), p => Math.max(0, playerValue(p))) > .5 * nowVal(mine);
// A star you only just traded for counts in full when another star comes back.
function tlRead(tid, mine, theirs) {
  const ctx = dealCtx(mine, theirs), room = roomAfter(tid, theirs, mine), k = stageOf(tid), star = tlMen(theirs).some(p => playerValue(p) >= 60), one = (id, g) => { const a = asset(id); let v = valueTo(a, tid, g, ctx), tax = 1; if (!g && star && !isPick(a) && a.fl > clockNow() && playerValue(a) >= 60) v *= Math.max(1, tlState(a, tid)) / .97; if (!g && !isPick(a)) { if (v < 0) v /= tlState(a, tid); else if (tlDump(a) && k === 'reb' && room < TL.REB_ROOM) tax = .7; else if (tlOver(a) && room < 10) tax = .9; } return { a, v: v * tax, tax, base: isPick(a) ? pickValue(a) : playerValue(a) }; };
  const A = mine.map(id => one(id, 0)).sort((x, y) => y.v - x.v), B = theirs.map(id => one(id, 1)), give = sum(B, x => x.v), big = Math.max(0, ...B.map(x => x.v)), best = Math.max(0, A[0]?.v || 0); let men = Math.min(0, 1 - B.filter(x => !isPick(x.a)).length);
  let get = sum(A, ({ a, v }, i) => v <= 0 ? v : v * (i ? pkCut(a, v, big) : 1) * (isPick(a) ? 1 : PK_MEN[clamp(men++, 0, PK_MEN.length - 1)])); if (get > 0 && A.length >= 3 && B.length === 1 && big > 35) get *= TL.BUNDLE_TAX;
  const eager = (k === 'sell' || k === 'reb') && B.length && B.every(x => !isPick(x.a) && tlOldVet(x.a)), f = TL.STATE_TOLERANCE * DIFF[L.gd].trade * (1 - clamp(L.rel[tid], -10, 10) * .012) * (tlRival(tid) ? TL.RIVAL : 1) * (eager ? TL.EAGER : 1) * (tlVetFirst(tid, mine, theirs) ? TL.VET_FIRST : 1);
  const thin = big > 35 && A.length ? clamp(.5 + .5 * best / (big * .3), .5, 1) : 1; return { A, B, get, give, need: give * f / thin, room, ratio: give <= 0 ? (get >= give ? 1.5 : 0) : get / (give * f) * thin };
}
{ const old = tradeEval; tradeEval = function (tid, mine, theirs) { if (!realTrade()) return old(tid, mine, theirs); const { get, give, ratio } = tlRead(tid, mine, theirs); return { get, give, ratio }; }; }
// What they never do, at any price.
function tlRule(tid, mine, theirs) {
  const k = stageOf(tid), many = ids => [1, 2, 3].find(r => ids.map(asset).filter(a => a && isPick(a) && a.r === r).length > 2), r = many(mine) || many(theirs), top = Math.max(0, ...[...mine, ...theirs].map(id => nowVal([id])));
  if (r && !(k === 'reb' && top >= 60)) return `They do no deals with more than two picks from round ${r}.`;
  if (k === 'con' && L.phase === 'reg' && theirs.some(id => { const p = asset(id); return v21CoreQB(p) && raw(p) >= tlMates(tid, 'QB', p); }) && !mine.some(id => v21CoreQB(asset(id))) && !(mine.some(id => { const a = asset(id); return isPick(a) && a.r === 1; }) && tlMen(mine).some(p => playerValue(p) >= 8))) return 'They are chasing a title with that quarterback. In the season it takes a first and a starter or a young talent.';
  return '';
}
{ const old = tradeProblem; tradeProblem = function (tid, mine, theirs) { return old(tid, mine, theirs) || (realTrade() ? tlRule(tid, mine, theirs) : ''); }; }
// Why they say no. The biggest thing that costs you value gets named, and otherwise how big a pick is missing.
function tradeNo(tid, mine, theirs) {
  const r = tlRead(tid, mine, theirs), gap = r.need - r.get, k = stageOf(tid), out = [], ctx = dealCtx(mine, theirs); if (!mine.length) return { tag: 'NEEDS_MORE_PICK_VALUE', say: 'What would we get for that?' };
  if (tlVetFirst(tid, mine, theirs) && r.get * TL.VET_FIRST >= r.need) return { tag: 'WRONG_TIMELINE', say: 'We are rebuilding. We do not give up a first for a veteran unless we clearly win the deal.' };
  for (const x of r.A) if (x.base > 0) {
    const s = stagePrice(x.a, tid, false), n = isPick(x.a) ? pickName(x.a) + ' pick' : nm(x.a); if (s < .97) out.push([x.base * (1 - s), 'WRONG_TIMELINE', isPick(x.a) ? 'We want to win now, so picks count for less here. We would rather have a player.' : x.a.age >= 27 ? `${n} is ${x.a.age}, and we are building for later. We want picks and young players.` : `${n} does not fit our plans right now.`]);
    if (x.tax < 1) out.push([x.base * (1 - x.tax), 'CAP_TOO_TIGHT', `The money is a problem. ${n} makes ${money(x.a.con.sal)} a year and we have little cap room.`]);
    if (!isPick(x.a)) { const f = fitOf(x.a, tid, false, ctx); if (f < 1) out.push([x.base * (1 - f), 'POSITION_REDUNDANT', `We are set at ${POS_NAME[x.a.pos].toLowerCase()}, so ${n} is worth less to us.`]); }
  }
  const o = out.sort((a, b) => b[0] - a[0])[0]; if (o && o[0] >= gap * .4 && o[0] > 2) return { tag: o[1], say: o[2] };
  const p = [3, 2, 1].find(n => pickAt(n)(.5) * (tlv().PICK[n][k]) >= gap); return { tag: 'NEEDS_MORE_PICK_VALUE', say: p ? `We need more. ${r.ratio >= .85 ? 'It is close, about' : 'You are about'} a ${['', 'first', 'second', 'third'][p]}-round pick short.` : 'We are a long way apart. That takes more than another first.' };
}
// ---- counteroffers ----
// One pick more, one pick swapped for a better one, or one of their bad contracts for you to take. Then the ways there were before.
{ const old = waysToYes; waysToYes = function (tid, mine, theirs) {
  if (!realTrade()) return old(tid, mine, theirs); const yes = (m, t) => tradeEval(tid, m, t).ratio >= 1 && !tradeProblem(tid, m, t), out = [], ks = tradeIds(me()).map(asset).filter(a => isPick(a) && !mine.includes(a.id)).sort((a, b) => pickValue(a) - pickValue(b));
  const add = ks.find(k => yes([...mine, k.id], theirs)); if (add) out.push({ add: [add.id], v: pickValue(add) });
  let sw = null; for (const id of mine) { const a = asset(id); if (!isPick(a)) continue; const k = ks.find(k => pickValue(k) > pickValue(a) && yes([...mine.filter(i => i !== id), k.id], theirs)); if (k && (!sw || pickValue(k) - pickValue(a) < sw.v)) sw = { add: [k.id], out: [id], v: pickValue(k) - pickValue(a), txt: `You send ${pieceTxt(k.id)} instead of ${pieceTxt(id)}` }; } if (sw) out.push(sw);
  const bad = tlMen(tradeIds(tid)).filter(p => !theirs.includes(p.id) && playerValue(p) < -1).sort((a, b) => playerValue(b) - playerValue(a)).find(p => yes(mine, [...theirs, p.id])); if (bad) out.push({ more: [bad.id], v: -playerValue(bad), txt: `You also take ${pieceTxt(bad.id)}, a contract they want to lose` });
  const seen = new Set(out.map(o => JSON.stringify([o.add, o.out, o.more]))); return [...out, ...old(tid, mine, theirs).filter(o => !seen.has(JSON.stringify([o.add, o.out, o.more])))].slice(0, 4);
}; }
{ const old = ACT.olmore; ACT.olmore = function () {
  if (!realTrade()) return old.call(this); const s = olDeal(), o = olAs(OL.tid, () => withPicksPriced(() => waysToYes(s.tid, s.give, s.get))).find(o => { const g = [...s.give.filter(i => !o.out?.includes(i)), ...(o.add || [])], t = [...s.get.filter(i => !o.drop?.includes(i)), ...(o.more || [])]; return !olProblem(OL.tid, s.tid, g, t); }); if (!o) return nope('Nothing you have would close this one.');
  s.give = [...s.give.filter(i => !o.out?.includes(i)), ...(o.add || [])]; s.get = [...s.get.filter(i => !o.drop?.includes(i)), ...(o.more || [])]; olDraw(); toast(o.txt ? `${o.txt}, and they say yes.` : o.drop ? `Without ${olNames(o.drop)} they say yes.` : `Add ${olNames(o.add || o.more)} and they say yes.`);
}; }
// ---- trades between other teams ----
// A buyer with a hole and a seller with a veteran to spare. The seller gets what it gives up, within 5%, in picks.
{ const old = sellerDeal; sellerDeal = () => realTrade() ? slotMemo ? tlSell() : withPicksPriced(tlSell) : old(); }
function tlSell() {
  const by = f => L.teams.filter(t => !isMine(t.id) && t.id !== me() && f(leanOf(t.id))), B = by(x => x > 0), top = power().slice(0, 2), c = [];
  for (const a of shuffle(by(x => x < 0)).slice(0, 8)) { if (a.sold?.y === L.year && a.sold.n >= 2) continue; for (const p of roster(a.id)) { if (p.pos === 'K' || v21CoreQB(p) || !healthy(p) || noTrade(p) || playerValue(p) < 8 || p.age < 27 || (p.sold || 0) >= clockNow()) continue; for (const b of B) { if (top.includes(b) || capRoom(b.id) < p.con.sal + 1) continue; const n = needLvl(b.id, p.pos, p); if (n < .35 || raw(p) < tlMates(b.id, p.pos, p) + .3) continue; c.push([(.4 + n) * (p.blk ? 1.6 : 1) * (tlOver(p) || capRoom(a.id) < 10 ? 1.4 : 1) * rnd(.5, 1), a, p, b]); } } }
  for (const [, a, p, b] of c.sort((x, y) => y[0] - x[0]).slice(0, 40)) {
    const ask = valueTo(p, a.id, true), most = valueTo(p, b.id), ks = L.picks.filter(k => k.own === b.id && !usedPick(k) && v21SpendPick(b.id, k)), eff = new Map(ks.map(k => [k, valueTo(k, a.id)])), sets = ks.flatMap((x, i) => [[x], ...ks.slice(0, i).flatMap((y, j) => [[y, x], ...ks.slice(0, j).map(z => [z, y, x])])]).filter(s => s.filter(k => k.r === 1).length < 2 || ask > 70).filter(s => ![1, 2, 3].some(r => s.filter(k => k.r === r).length > 2));
    const ok = sets.map(s => [s, sum(s, k => eff.get(k)) / ask]).filter(([s, r]) => r >= .95 && r <= 1.05 && sum(s, pickValue) <= most).sort((x, y) => x[0].length - y[0].length || Math.abs(x[1] - 1) - Math.abs(y[1] - 1))[0]; if (ok) return { a, b, p, ks: ok[0] };
  } return null;
}
// A contract nobody wants, with a second on top, to a team with the cap room for it. A third comes back.
function dumpDeal() {
  for (const a of shuffle(otherTeams().filter(t => capRoom(t.id) < 25))) for (const p of roster(a.id).filter(p => p.pos !== 'K' && !noTrade(p) && healthy(p) && p.con.sal > 4 && playerValue(p) < -2 && playerValue(p) > -14)) for (const b of shuffle(otherTeams().filter(t => t !== a && capRoom(t.id) - p.con.sal > TL.REB_ROOM))) {
    const own = (t, r) => L.picks.filter(k => k.own === t.id && k.r === r && !usedPick(k)), k2 = own(a, 2)[0], k3 = own(b, 3)[0]; if (!k2 || !k3) continue; const A = [p, k2], B = [k3]; if (valueTo(k2, b.id) + playerValue(p) < pickValue(k3) * .95 || afterTrade(b.id, [], [p]).cap > CAP) continue; return { a, b, A, B };
  } return null;
}
{ const old = needDeal; needDeal = function () { return realTrade() && chance(.15) && dumpDeal() || old(); }; }
