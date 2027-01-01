// Contracts, trades, free agency, coaches and the offseason calendar. The draft is in draft.js, aging and retirement in growth.js.
const slotsFull = tid => roster(tid).length >= ROSTER;
// What a player asks for. Salary only: no bonuses, no dead cap.
function askFor(p, tid) { // the reasons behind the price are in askParts, the price of each length in m (contracts.js)
  const yrs = p.age >= DECLINE[p.pos] ? 1 : p.age >= DECLINE[p.pos] - 2 ? 2 : p.age <= 25 && p.pot > raw(p) + .6 ? 3 : raw(p) > 3.4 ? 4 : 3, m = lengthCosts(p, yrs), mx = MAX_SAL[p.pos]; let v = Math.max(market(p), 1.5);
  if (p.age <= 26 && p.pot > raw(p) + .3) v = Math.max(1.5, avg(growthPath(p, yrs), s => marketAt(p.pos, s))); // a young man on the way up asks for what he will be worth
  for (const [, x] of askParts(p, tid)) v *= x;
  if (p.tid === tid && p.con?.yrs > 0 && p.con.sal > v) v += (p.con.sal - v) * .45; // he gives up some of a rich deal, not all of it
  return { sal: Math.round(clamp(v, 1.5, mx) * 10) / 10, yrs, m, mx };
}
const offerScore = (o, ask) => o.sal / priceFor(ask, o.yrs);
// One round of contract talks. Returns {ok, msg, neg}
function negotiate(p, sal, yrs) {
  const tid = me(), n = talks(p); if (grudge(p)) return { msg: `You cut ${nm(p)}. He is not coming back this year.` }; if (n.pat <= 0) return { msg: `${nm(p)}'s agent is not taking calls right now.${L.phase === 'reg' ? ' Try again in a few weeks.' : ''}` };
  const v = offerScore({ sal, yrs }, n.ask), signing = p.tid !== tid, room = capRoom(tid) + (signing ? (activeN(tid, p.pos) < LIMIT[p.pos] ? 1.5 : 0) : p.con.yrs === 0 && L.phase === 'off' ? (p.res ? 0 : 1.5) : p.con.sal);
  if (sal > room + .01) return { msg: `That does not fit. You have ${money(Math.max(0, room))} of room for this deal.` };
  if (signing && !roomFor(p)) return { msg: onIR(p) ? irFull() : 'No open spot for him. Clear an active or reserve spot first.' };
  if (v >= .995 || (v >= .965 && chance(.5))) {
    if (signing) signTo(p, tid, sal, yrs); else { p.con = { sal, yrs }; p.neg = null; p.nt = holdUntil(); p.sy = thisYear(); }
    p.morale = clamp(p.morale + (v > 1.08 ? 14 : 8), 0, 100);
    news(`${full(p)} ${signing ? 'signs with' : 'agrees to a new deal with'} ${tname(tid)}: ${yrs} year${yrs > 1 ? 's' : ''}, ${money(sal)} a year.`, { p: p.id }); return { ok: true, msg: `${full(p)} signs. ${yrs} year${yrs > 1 ? 's' : ''} at ${money(sal)}.${signing ? overT(overBy(tid), 1) : ''}` };
  }
  if (v < .7) { n.pat -= 2; p.morale = clamp(p.morale - 7, 0, 100); return { msg: n.pat > 0 ? `"That is an insult." The agent wants ${money(priceFor(n.ask, yrs))} for ${yrs} year${yrs > 1 ? 's' : ''}.` : 'The agent hangs up. Talks are off for now.' }; }
  n.pat--; const floor = (n.floor || (n.floor = n.ask.sal * .92)); n.ask = { ...n.ask, sal: Math.round(Math.max(floor, n.ask.sal * (.62 + v * .38)) * 10) / 10 };
  return { msg: n.pat > 0 ? `"We can move a little." New ask: ${money(priceFor(n.ask, yrs))} for ${yrs} year${yrs > 1 ? 's' : ''}. ${n.pat} more round${n.pat > 1 ? 's' : ''} before they walk.` : 'The agent walks away from the table for now.' };
}
const canAdd = p => activeN(me(), p.pos) < LIMIT[p.pos] || onIR(p) || benchN(me()) < MAX_RESERVE;
// Trades and signings may take a team over the roster limit. It has to cut down before its next game: rosterProblem() holds a franchise
// back until then, and in an online league the sim does it for whoever did not (js/online.js). The autopilot still only fills open spots.
const mayGoOver = () => L.online ? !!L.over : !L.auto && (!L.mode || L.mode === 'franchise'), roomFor = p => !(irRules() && onIR(p) && irN(me()) >= IR_MAX) && (mayGoOver() || canAdd(p)); // a free agent who is out for the year needs an IR spot
// How many players a team is over the limit. Before free agency opens nobody counts yet: contracts are about to end.
const overBy = tid => L.phase === 'off' && STAGES.indexOf(L.stage) < STAGES.indexOf('fa1') ? 0 : Math.max(0, benchN(tid) - MAX_RESERVE);
const overT = (n, sp) => n > 0 ? `${sp ? ' ' : ''}You are ${n} over the roster limit. Cut ${n} before your next game.` : '';
const overSoon = (tid, out, inn) => { // the same for a trade that is still on the table
  const f = a => a.map(asset).filter(x => x && !isPick(x)); if (!mayGoOver() || !f(inn).length || L.phase === 'off' && STAGES.indexOf(L.stage) < STAGES.indexOf('fa1')) return '';
  const n = afterTrade(tid, f(out), f(inn)).extra - MAX_RESERVE; return n > 0 ? ` You would be ${n} over the roster limit and have to cut ${n} before your next game.` : '';
};
const holeSoon = (tid, out, inn) => { // a spot the trade leaves empty: no reason to stop it, there is time to fill it
  if (!anyPos() || L.online || L.phase === 'off') return ''; const f = a => a.map(asset).filter(x => x && !isPick(x)), O = f(out), r = roster(tid), n = (a, k) => a.filter(p => p.pos === k && healthy(p)).length;
  const k = POS.filter(k => O.some(p => p.pos === k) && n(r.filter(p => !O.includes(p)).concat(f(inn)), k) < Math.min(LIMIT[k], n(r, k))); return k.length ? ` You would be short at ${andList(k.map(k => POS_NAME[k].toLowerCase()))}. Sign somebody before your next game, or a fill-in plays.` : '';
};
function cutPlayer(p) { if(ttDeadEligible(p))ttRecordDead(p); const f = friendOf(p.id); if (f && inMe(f)) { f.morale = clamp(f.morale - 10, 0, 100); } const s = stars(p), quick = p.sg && p.sy === thisYear() && L.phase !== 'post'; p.cutAt = clockNow() + 20; release(p); if (quick) { L.brk = (L.brk || 0) + 1; L.rep = clamp(L.rep - 1.5, 0, 100); news(`Agents noticed: ${tname(me())} cut ${full(p)} soon after signing him.`, { p: p.id, bad: 1 }); } if (s >= 3.5) roster(me()).forEach(x => x.morale = clamp(x.morale - 2, 0, 100)); news(`${tname(me())} release ${full(p)}.`, { p: p.id }); }
function toggleReserve(p) {
  if (onIR(p)) return irSay(p);
  if (p.res) { if (activeN(me(), p.pos) >= LIMIT[p.pos]) return `Active ${p.pos} spots are full (${LIMIT[p.pos]}). Swap him with a starter instead.`; p.res = false; keepPromise(p.id, 'start'); return ''; }
  if (benchN(me()) >= MAX_RESERVE) return `Reserve is full (${MAX_RESERVE}).`; p.res = true; return '';
}
function swapPlayers(a, b) { if (onIR(a) || onIR(b)) return; [a.res, b.res] = [b.res, a.res]; if (a.pos === 'DB') { a.spot = a.nat; b.spot = b.nat; pairBacks(a.tid); } else if (NAT[a.pos]) [a.spot, b.spot] = [b.spot, a.spot]; for (const p of [a, b]) if (!p.res) keepPromise(p.id, 'start'); }

// ---- promises ----
const promiseFor = (id, k) => L.promises.find(x => x.p === id && x.k === k);
function promise(id, k, due) { L.promises = L.promises.filter(x => !(x.p === id && x.k === k)); L.promises.push({ p: id, k, y: due.y, w: due.w }); }
function keepPromise(id, k) { const x = promiseFor(id, k); if (!x) return; L.promises = L.promises.filter(y => y !== x); const p = P(id); if (p) { p.morale = clamp(p.morale + 12, 0, 100); news(`${full(p)}: "They told me it would happen, and it did."`, { p: id }); } }
function checkPromises() {
  const now = L.year * 100 + (L.phase === 'off' ? 60 : L.phase === 'pre' ? 0 : L.phase === 'post' ? 30 : L.week);
  for (const x of [...L.promises]) if (now >= x.y * 100 + x.w) {
    L.promises = L.promises.filter(y => y !== x); const p = P(x.p); if (!p || !inMe(p)) continue; if (x.k === 'start' && !p.res) { p.morale = clamp(p.morale + 8, 0, 100); continue; }
    p.morale = clamp(p.morale - 30, 0, 100); roster(me()).forEach(q => q.morale = clamp(q.morale - 3, 0, 100)); L.rep = clamp(L.rep - 3, 0, 100);
    news(`${full(p)} says ${tname(me())} broke a promise. Teammates noticed.`, { p: p.id, bad: 1 });
  }
}
// ---- trades ----
const pickName = k => `${k.y} round ${k.r}${k.o !== k.own ? ' (' + T(k.o).ab + ')' : ''}`;
const asset = id => String(id)[0] === 'k' ? L.picks.find(k => k.id === id) : P(id);
const isPick = a => a && a.r !== undefined && a.o !== undefined;
// A player on the block goes for a bit less. The team that gets him cannot sell him on at full price for a year.
const BLOCK_CUT = .88, blockCut = p => (p.blk || (p.bb || 0) > clockNow() ? BLOCK_CUT : 1) * ddCut(p); // ddCut: the last hour of deadline day
// A roster and its cap after players leave and arrive.
function afterTrade(t, out, inn) {
  const r = roster(t).filter(p => !out.includes(p)).concat(inn); let extra = 0, open = 0; for (const pos of POS) { const n = r.filter(p => p.pos === pos && !onIR(p)).length; extra += Math.max(0, n - LIMIT[pos]); open += Math.max(0, LIMIT[pos] - r.filter(p => p.pos === pos && healthy(p)).length); }
  return { extra, cap: sum(r, p => p.con && !(p.con.yrs === 0 && L.phase === 'off') ? p.con.sal : 0) + open * RANDOM_COST + ttDeadCap(t) };
}
const roomAfter = (t, out, inn) => { const f = a => a.map(asset).filter(x => x && !isPick(x)); return capRoom(t) - afterTrade(t, f(out), f(inn)).cap + afterTrade(t, [], []).cap; };
const badAssets = (tid, mine, theirs) => tid === me() || !T(tid) ? 'Select a different franchise.' : (new Set([...mine,...theirs].map(String)).size!==mine.length+theirs.length || mine.some(id=>!asset(id)||asset(id).nflExtra||(isPick(asset(id))?asset(id).own:asset(id).tid)!==me()) || theirs.some(id=>!asset(id)||asset(id).nflExtra||(isPick(asset(id))?asset(id).own:asset(id).tid)!==tid)) ? 'An asset is no longer available.' : '';
function tradeProblem(tid, mine, theirs) {
  const lost = badAssets(tid, mine, theirs); if (lost) return lost; if(theirs.some(id=>v21CoreQB(asset(id)))&&!mine.some(id=>v21CoreQB(asset(id))) && tradeEval(tid,mine,theirs).ratio<(anyPos()?1.1:1.5)) return 'They are building around their franchise quarterback.'; const rt = mine.map(asset).find(p => p && p.ret); if (rt) return `${full(rt)} is about to retire.`;
  const A = mine.map(asset).filter(a => !isPick(a)), B = theirs.map(asset).filter(a => !isPick(a)); if (!mine.length && !theirs.length) return 'Add players or picks.';
  const hurt = [...A, ...B].find(noTrade); if (hurt) return noTradeSay(hurt); if (tradeClosed()) return 'The trade deadline has passed. Trades reopen after the season.';
  const fresh = A.find(justSigned); if (fresh) return `${nm(fresh)} just signed. You can trade him ${fresh.nt % 20 ? 'from Week ' + (fresh.nt % 20) : 'after the season'}.`;
  if (L.jobs?.includes(tid)) return `The ${T(tid).name} offered you a job, so no trades with them right now.`; if ([...mine, ...theirs].map(asset).some(a => isPick(a) && usedPick(a))) return 'That pick has already been used.';
  const m = afterTrade(me(), A, B), o = afterTrade(tid, B, A), before = capUsed(me()); if (m.extra > MAX_RESERVE && !mayGoOver()) return 'You would have too many players. Reserve holds 5.'; if (m.cap > CAP + .01 && m.cap > before) return `You would be ${money(m.cap - CAP)} over the cap.`; if (o.cap > CAP + .01 && o.cap > capUsed(tid)) return `${tname(tid)} cannot fit that under the cap.`; return '';
}
// Free agents you sign cannot be traded for eight weeks, so signing players only to flip them does not pay.
const clockNow = () => L.phase === 'off' || L.phase === 'pre' ? (L.year + (L.phase === 'off' ? 1 : 0)) * 20 : L.year * 20 + Math.min(L.week, 19);
// Eight weeks, but never past the end of a season.
const holdUntil = () => { const n = clockNow(), w = n % 20; return w + 8 > 18 ? n - w + 20 : n + 8; };
const justSigned = p => (p.nt || 0) > clockNow();
const usedPick = k => !!L.draft && k.y === L.year + 1 && L.phase === 'off' && (['udfa','camp','roster'].includes(L.stage) || (L.draft.list.indexOf(k.id) >= 0 && L.draft.list.indexOf(k.id) < L.draft.i));
const tradeClosed = () => !(L.online && L.olmk?.trade === 2) && (ddShut() || (L.phase === 'reg' && L.week > 12 && L.olset?.dead !== 0) || L.phase === 'post'); // olset: what the commissioner of an online league switched off
const short = a => { const b = [...a].sort((x, y) => (isPick(y) ? pickValue(y) : playerValue(y)) - (isPick(x) ? pickValue(x) : playerValue(x)))[0]; return (isPick(b) ? `a round ${b.r} pick` : nm(b)) + (a.length > 1 ? ` +${a.length - 1}` : ''); };
function doTrade(tid, mine, theirs) {
  const A = mine.map(asset), B = theirs.map(asset), ev = tradeEval(tid, mine, theirs), nameOf = a => isPick(a) ? pickName(a) : `${full(a)} (${spotOf(a)})`, txt = `Trade: ${tname(me())} ${does(me(), 'send')} ${A.map(nameOf).join(', ') || 'nothing'} to ${tname(tid)} for ${B.map(nameOf).join(', ') || 'nothing'}.`;
  const move = (a, to) => { if (to === me()) a.fl = clockNow() + 12; else delete a.fl; if (isPick(a)) { a.own = to; return; } const f = friendOf(a.id), from = a.tid; if (f && f.tid === from && from === me()) { f.morale = clamp(f.morale - 14, 0, 100); news(`${full(f)} is upset that his close friend ${nm(a)} was traded.`, { p: f.id, bad: 1 }); } a.tid = to; a.res = irRules() && onIR(a); if (to === me()) { if (a.blk) a.bb = clockNow() + 20; } else a.sold = clockNow() + 20; a.blk = false; a.neg = null; a.morale = clamp(a.morale + 10, 45, 85); a.lastTid = to; L.promises = L.promises.filter(x => x.p !== a.id); };
  const val = a => Math.max(1, isPick(a) ? pickValue(a) : playerValue(a)), got = sum(B, val), gave = sum(A, val);
  A.forEach(a => move(a, tid)); B.forEach(a => move(a, me()));
  for (const a of A) if (!isPick(a)) { const up = roster(me()).filter(p => p.pos === a.pos && p.res && healthy(p)).sort((x, y) => raw(y) - raw(x))[0]; if (up && activeN(me(), a.pos) < LIMIT[a.pos]) up.res = false; }
  fitMine(); if (tid !== me()) { tidyTeam(tid); if (anyPos() && L.phase !== 'off') { fillHoles(tid); if (youngPay() && POS.some(k => activeN(tid, k) < LIMIT[k])) { stockPool(1); fillHoles(tid); } tidyTeam(tid); } } (L.tlog || (L.tlog = [])).push({ y: L.phase === 'off' ? L.year + 1 : L.year, got, gave, tid, a: [...mine], b: [...theirs], x: `${B.length ? 'Got ' + short(B) : 'Dumped'}${A.length ? (B.length ? ' for ' : ' ') + short(A) : ''}` }); if (L.tlog.length > 30) L.tlog.shift(); L.rel[tid] += ev.ratio > 1.25 ? 1 : ev.ratio < 1.02 ? -1 : 0; news(txt, { big: 1 }); return txt;
}
function fitMine() { for (const pos of POS) { const a = roster(me()).filter(p => p.pos === pos && !p.res).sort((x, y) => raw(y) - raw(x)); a.slice(LIMIT[pos]).forEach(p => p.res = true); } }
const myAssets = tid => [...roster(tid).map(p => p.id), ...L.picks.filter(k => k.own === tid && !usedPick(k)).map(k => k.id)];
// Ask the other GM what would make it work: smallest addition from your side that gets a yes.
function askWhatWorks(tid, mine, theirs) {
  const cand = tradeIds(me()).filter(id => !mine.includes(id)).map(id => ({ id, v: valueTo(asset(id), tid) })).filter(x => x.v > 1).sort((a, b) => a.v - b.v), good = add => { const m = [...mine, ...add]; return tradeEval(tid, m, theirs).ratio >= 1 && !tradeProblem(tid, m, theirs); };
  for (const x of cand) if (good([x.id])) return [x.id]; const small = cand.filter(x => isPick(asset(x.id)) || !P(x.id) || raw(P(x.id)) < 3.6).slice(-26); for (let i = 0; i < small.length; i++) for (let j = 0; j < i; j++) if (good([small[i].id, small[j].id])) return [small[i].id, small[j].id]; return null;
}
// An AI team calls you with an offer.
function makeCall(force) {
  if (tradeClosed()) return null; if (chance(.25)) { const c = sellerCall(); if (c) return c; } const pool = roster(me()).filter(p => p.pos !== 'K' && !justSigned(p) && !noTrade(p) && playerValue(p) > 6); if (!pool.length) return null;
  const w = p => (p.blk ? 60 : 1) * (p.res ? 1.6 : 1);
  for (let i = 0, real = realTrade(); i < (force ? 40 : 14) * (real ? 2 : 1); i++) {
    const p = wpick(pool, w), t = wpick(L.teams, x => 1 + 2.5 * Math.max(0, wantOf(p, x.id)) + (real ? 3 * needLvl(x.id, p.pos) : 0)); if (t.id === me() || L.rel[t.id] < -6 || (!p.blk && wantOf(p, t.id) < -.25)) continue; const mates = roster(t.id).filter(x => x.pos === p.pos).sort((a, b) => raw(b) - raw(a)), worst = mates[LIMIT[p.pos] - 1]; if (worst && raw(p) < raw(worst) + .25 && p.age > 24) continue;
    const goal = valueTo(p, t.id) * (real ? rnd(.95, 1.05) : rnd(.82, 1.02) * 1.03) * (1 / DIFF[L.gd].trade), give = []; let v = 0; for (const id of shuffle(tradeIds(t.id)).map(id => [id, wantOf(asset(id), t.id) + rnd(0, 1.2)]).sort((a, b) => a[1] - b[1]).map(z => z[0])) { const a = asset(id), x = valueTo(a, t.id, true); if (x < 3 || (!isPick(a) && (raw(a) > 4.2 || v21CoreQB(a)))) continue; if (!isPick(a) && (anyPos() ? raw(a) < Math.min(...lineup(me())[a.pos].map(raw)) - .3 : a.pos !== p.pos && raw(a) < Math.min(...lineup(me())[a.pos].map(raw)) + .2) && a.age > 24) continue; if (v + x <= goal * 1.03) { give.push(id); v += x; } if (give.length === 3 || v > goal * .85) break; }
    if (v < goal * (real ? .92 : .75) || !give.length || tradeProblem(t.id, [p.id], give)) continue; return { tid: t.id, mine: [p.id], theirs: give };
  } return null;
}
// ---- offseason ----
const STAGES = ['review', 'retire', 'coach', 'scout', 'tag', 'resign', 'fa1', 'fa2', 'fa3', 'draft', 'udfa', 'camp', 'roster'];
const STAGE_NAME = { review: 'Season review', retire: 'Retirements', scout: 'Scouting & combine', tag: 'Franchise tag deadline', camp: 'Training camp', roster: 'Final roster', coach: 'Staff & schemes', resign: 'Re-sign your players', fa1: 'Free agency: stars', fa2: 'Free agency: middle class', fa3: 'Free agency: bargains', draft: 'Draft', udfa: 'Undrafted players' };
function startOffseason() {
  L.phase = 'off'; L.stage = 'review'; L.promises.length && checkPromises();
  const t = T(me()), al = L.po.findIndex(r => r.some(g => (g.h === me() && g.hs < g.as) || (g.a === me() && g.as < g.hs)));
  const fin = L.champ === me() ? 'Champions' : al >= 0 ? 'Lost in ' + ROUND[al].toLowerCase() : 'Missed playoffs';
  L.rep += (50 - L.rep) * .15; const ok = L.goal && goalMet(L.goal.k, t, al), g = L.goal; reportCard(t, al); // reputation drifts back to the middle, so it has to be earned every year
  if (g) { L.rep = clamp(L.rep + (ok ? g.bold ? 14 : 7 : g.bold ? -9 : -6), 0, 100); if (ok) L.bonus = g.bold ? 5 : 3; for (const p of roster(me())) p.morale = clamp(p.morale + (ok ? 6 : -4), 0, 100); L.card.goal = { x: GOALS[g.k], ok, bold: g.bold }; news(ok ? `The owner got what he asked for: ${GOALS[g.k]}. You get ${L.bonus} extra private visits.` : `The owner wanted more: ${GOALS[g.k]}. It did not happen.`, { big: ok, bad: !ok }); L.goal = null; vowDue(ok); }
  L.legacy.push({ y: L.year, t: tname(me()), id: me(), r: recStr(t), f: fin, rep: Math.round(L.rep) });
  L.hist.unshift({ y: L.year, champ: tname(L.champ), aw: L.aw }); stampSeason(); stampYear();
  // Draft order: teams that missed the playoffs by record, then the rest by the round they went out in, so the title game loser picks 31st.
  const went = id => id === L.champ ? 9 : L.seeds.flat().includes(id) ? 1 + L.po.findIndex(r => r.some(g => (g.h === id && g.hs < g.as) || (g.a === id && g.as < g.hs))) : 0, gap = id => T(id).pf - T(id).pa; L.draftOrder = L.teams.map(x => x.id).sort((a, b) => went(a) - went(b) || winPct(T(a)) - winPct(T(b)) || gap(a) - gap(b));
  for (const x of L.teams) x.lp = winPct(x) + (x.pf - x.pa) / 5000; setStages();
  if (!v21Franchise()) retireTalks(); else { delete L.tagDeadline; delete L.campDone; } jobOffers(); checkAch('season', seasonFacts());
}
// ---- the owner's goal and the yearly report card ----
const GOALS = ['win 7 games', 'win 9 games', 'make the playoffs', 'win a playoff game', 'reach the title game', 'win the championship'];
function goalMet(k, t, al) { // al: playoff round you lost in, -1 if you never lost one
  const inPo = L.seeds.flat().includes(t.id), champ = L.champ === t.id, wins = champ ? 9 : inPo && L.po ? sum(L.po.flat(), g => (g.h === t.id && g.hs > g.as) || (g.a === t.id && g.as > g.hs) ? 1 : 0) : 0;
  return [t.w >= 7, t.w >= 9, inPo, wins > 0, champ || al === ROUND.length - 1, champ][k];
}
function setGoals() { const n = [...L.teams].sort((a, b) => teamRate(b.id) - teamRate(a.id)).findIndex(t => t.id === me()), k = Math.max(0, (n < 12 ? 2 : n < 22 ? 1 : 0) - (L.easy === L.year ? 1 : 0)); L.rank0 = { y: L.year, n }; L.goal = { k, bold: 0 }; return k; }
const letter = x => x >= 1.3 ? 'A' : x >= 1.05 ? 'B' : x >= .85 ? 'C' : x >= .65 ? 'D' : 'F';
// Your best and worst move of the year: every trade, plus every deal measured against what the player is worth now.
function yearMoves() {
  const m = (L.tlog || []).filter(x => x.y === L.year && x.x && x.gave).map(x => ({ x: x.x, v: (x.got - x.gave) / 3 })); // about 3 value points to 1M
  for (const p of roster(me())) if (p.sy !== L.year || !p.con) continue; else if (p.dr?.y !== L.year) m.push({ x: `Signing ${nm(p)} at ${money(p.con.sal)}`, v: market(p) - p.con.sal }); else m.push({ x: `${p.dr.r > 3 ? 'Signing' : 'Drafting'} ${nm(p)} ${p.dr.r > 3 ? 'after the draft' : `in round ${p.dr.r}`}`, v: market(p) - p.con.sal });
  m.sort((a, b) => b.v - a.v); return { best: m[0]?.v > .5 ? m[0].x : '', worst: m.length > 1 && m.at(-1).v < -.5 ? m.at(-1).x : '' };
}
// Every general manager gets a score for the season: wins against what the roster promised, playoff wins and smart contracts.
function rankGMs() {
  const by = [...L.teams].sort((a, b) => teamRate(b.id) - teamRate(a.id)), inPo = L.seeds.flat();
  for (const t of L.teams) {
    const a = roster(t.id).filter(p => p.con), val = sum(a, p => market(p)) / Math.max(1, sum(a, p => p.con.sal)), won = L.po.flat().filter(g => (g.h === t.id && g.hs > g.as) || (g.a === t.id && g.as > g.hs)).length;
    const s = clamp(20 + winPct(t) * 45 + (winPct(t) - (.7 - by.indexOf(t) / 31 * .4)) * 30 + (inPo.includes(t.id) ? 5 : 0) + won * 4 + (val - 1) * 30, 0, 100), k = t.id === me() ? L : t; k.gq = k.gq === undefined ? s : k.gq * .6 + s * .4;
  }
}
const gmScore = t => (t.id === me() ? L.gq : t.gq) ?? 50;
// Older career saves put your name where the team's own coach and general manager belong.
function fixRoles() {
  if (!L || runsTeam() || L.online) return; const own = c => c && c.fn ? `${c.fn} ${c.ln}` : 'The head coach', hc = L.mode === 'coach' && L.coachCareer?.role === 'hc';
  if (qbOnly() && !L.college) { const c = T(me())?.coach; if (c?.player) { delete c.player; if (c.fn === 'Head' && c.ln === 'Coach') Object.assign(c, { fn: pick(FN), ln: pick(LN) }); if (c.yrs > 99) c.yrs = 3; } }
  for (const aw of [L.aw, ...(L.hist || []).map(h => h.aw)]) { const x = aw?.x; if (!x) continue; if (x.gm?.n === 'You') x.gm.n = gmOf(x.gm.tid).n; if (qbOnly() && x.coach?.n === 'You') x.coach.n = own(T(x.coach.tid)?.coach); }
  for (const a of L.night?.list || []) for (const w of a.nom || []) if (w.gm && w.n === 'You') { w.n = gmOf(w.tid).n; const f = gmFace(T(w.tid)); for (const k of ['c', 'face']) if (w[k]?.ln === 'Boss') w[k] = f; } else if (qbOnly() && w.c?.player) { delete w.c.player; w.n = own(w.c); }
  if (!hc) for (const n of L.news || []) if (n.x) n.x = n.x.replace(/You are (\d+-\d+) against them since you took over/, 'Your team is $1 against them since you arrived');
}
const gmName = t => { if (!runsTeam()) return gmOf(t.id).n; if (t.id === me()) return 'You'; if (!t.gm) { const c = makeCoach(5); t.gm = `${c.fn[0]}. ${c.ln}`; } return t.gm; };
const gmRank = () => [...L.teams].sort((a, b) => gmScore(b) - gmScore(a) || winPct(b) - winPct(a) || a.id - b.id);
function reportCard(t, al) {
  rankGMs();
  const tr = (L.tlog || []).filter(x => x.y === L.year && x.gave), got = sum(tr, x => x.got), gave = sum(tr, x => x.gave);
  const rk = Object.values(L.pl).filter(p => p.tid >= 0 && p.dr?.y === L.year && p.dr.r <= 3), mine = rk.filter(inMe), rook = mine.length ? avg(mine, p => raw(p) / Math.max(1, avg(rk.filter(q => q.dr.r === p.dr.r), raw))) : 0;
  const deal = id => { const a = roster(id).filter(p => p.con); return sum(a, p => market(p)) / Math.max(1, sum(a, p => p.con.sal)); }, mineD = deal(me()), money1 = L.teams.filter(x => deal(x.id) < mineD).length / 31, exp = .3 + .4 * (1 - (L.rank0?.y === L.year ? L.rank0.n : [...L.teams].sort((a, b) => teamRate(b.id) - teamRate(a.id)).indexOf(t)) / 31);
  L.card = { season: letter(L.champ === t.id ? 2 : winPct(t) / Math.max(.25, exp) + (al >= 0 ? .1 : 0)), trades: tr.length ? letter(got / Math.max(1, gave)) : '-', rookies: mine.length ? letter(1 + (rook - 1) * 2.2) : '-', deals: money1 > .84 ? 'A' : money1 > .58 ? 'B' : money1 > .3 ? 'C' : money1 > .12 ? 'D' : 'F', ...yearMoves(), gm: gmRank().indexOf(t) + 1 };
}
function jobOffers() { L.jobs = []; }
function takeJob() { return 'This franchise is yours permanently.'; }
// The strategy record is retained for compatibility with the simulation and older saves.
// It represents YOU, not an employee. It cannot age out, leave, or be fired.
function permanentCoach() {
  if (L.mode && L.mode !== "franchise") { L.v=200; return; }
  const t = T(me()), c = t.coach || {};
  if (!c.player) {
    const history = L.legacy || [], w = sum(history, x => +(x.r || '0-0').split('-')[0]), l = sum(history, x => +(x.r || '0-0').split('-')[1]);
    t.coach = { player: true, fn: 'Head', ln: 'Coach', os: O_SCHEME[c.os] ? c.os : 'Pro Style', ds: D_SCHEME[c.ds] ? c.ds : Object.keys(D_SCHEME)[0], w: t.w || 0, l: t.l || 0, tot: [w, l, history.filter(x => x.f !== 'Missed playoffs').length, history.filter(x => x.f === 'Champions').length], hs: [] };
  }
  Object.assign(t.coach, { player: true, off: 6, def: 6, dev: 5.5, mot: 5.5, trust: 55, age: 40, yrs: 9999 });
  L.jobs = []; L.cneed = null;
  L.set ||= {}; delete L.set.aStaff; delete L.set.aMail; delete L.set.aCall;
  L.sug = (L.sug || []).filter(x => !['aStaff','aMail','aCall'].includes(x.k) && !['hc','xhc'].includes(x.f));
  L.inbox = (L.inbox || []).filter(x => !REMOVED_STORIES.includes(x.k));
  L.soon = (L.soon || []).filter(x => !REMOVED_STORIES.includes(x.k));
  L.bets = (L.bets || []).filter(x => x.k !== 'exjob');
  L.v = 200;
}
// ---- coordinators ----
const coordOpen = k => L.phase === 'pre' || !T(me())[k] || (L.phase === 'off' && L.stage === 'coach');
function coordMarket() { L.coords = {}; for (const k of ['oc', 'dc']) L.coords[k] = Array.from({ length: 6 }, () => makeCoord(k, rnd(4.5, 8.5))).sort((a, b) => b.sk - a.sk); }
const coordWants = c => c.sk < 8.5 || L.rep >= 55 || winPct(T(me())) >= .55 ? '' : 'He wants a winning team, or a general manager with a reputation of 55.';
function hireCoord(k, i) { const t = T(me()), c = L.coords[k][i], old = t[k]; if (!c || !coordOpen(k) || coordWants(c)) return coordWants(c || { sk: 0 }) || 'He is no longer free.'; L.coords[k].splice(i, 1); if (old) L.coords[k].push(old); t[k] = { ...c, yrs: 3 }; news(`${tname(me())} ${does(me(), 'hire')} ${c.fn} ${c.ln} as ${COORD[k].n.toLowerCase()}.`, { big: 1 }); return ''; }
function coordCarousel() {
  coordMarket();
  for (const t of L.teams) for (const k of ['oc', 'dc']) {
    const c = t[k], mine = isMine(t.id); if (!c) { if (!mine) t[k] = makeCoord(k); continue; } c.age++; c.yrs--; c.sk = clamp(c.sk + pick([0, 0, .5, -.5]), 2, 10);
    if (mine) { // a very good one on a winning team gets a head coaching job
      if (c.sk >= 7.5 && winPct(t) >= .6 && chance(.35)) { const to = pick(L.teams.filter(x => x.id !== me() && winPct(x) < .5)); if (to) { L.tree.push({ n: c.fn + ' ' + c.ln, tid: to.id, y: L.year }); to.coach = { ...makeCoach(c.sk - 1), fn: c.fn, ln: c.ln, age: c.age, yrs: 4, tree: true }; t[k] = null; news(`${c.fn} ${c.ln} leaves to become head coach of ${theT(to)}. You need a new ${COORD[k].n.toLowerCase()}.`, { bad: 1, big: 1 }); continue; } }
      if (c.yrs <= 0 || c.age > 66) { t[k] = null; news(`${COORD[k].n} ${c.fn} ${c.ln} ${c.age > 66 ? 'retires' : 'is out of contract'}. You need a new one.`, { bad: 1 }); if (c.age <= 66) L.coords[k].push({ ...c, yrs: 2 }); }
    } else if (c.age > 66 || (c.yrs <= 0 && (winPct(t) < .45 || chance(.25)))) t[k] = makeCoord(k, rnd(4.5, 8)); else if (c.yrs <= 0) c.yrs = 2;
  }
  for (const k of ['oc', 'dc']) L.coords[k].sort((a, b) => b.sk - a.sk);
}
function carousel() { // AI teams fire and hire; your coach can be poached
  coachYear();
  L.coaches = Array.from({ length: 7 }, () => makeCoach(rnd(4.5, 8)));
  for (const t of L.teams) { if (t.id === me() && (!L.mode || L.mode === "franchise" || L.coachCareer?.role === "hc")) continue; t.coach && t.coach.age++; t.coach.yrs--; if (winPct(t) < .32 && chance(.6) || (t.coach.yrs <= 0 && winPct(t) < .45) || t.coach.age > 68) { const c = t.coach; if (c.age < 66 && c.off + c.def > 12) L.coaches.push({ ...c, yrs: 3, w: 0, l: 0 }); t.coach = makeCoach(rnd(4.5, 7.5)); fitCoach(t); if (chance(.3)) news(`${tname(t.id)} ${does(t.id, 'fire')} coach ${c.ln} and ${does(t.id, 'hire')} ${t.coach.fn} ${t.coach.ln}.`); } else { if (t.coach.yrs <= 0) t.coach.yrs = 3; fitCoach(t, .15); } }
  permanentCoach();
}
const picky = c => c.off >= 8 || c.def >= 8, coachWants = c => !picky(c) || L.coaches.every(picky) ? '' : L.rep >= 60 || winPct(T(me())) >= .55 ? '' : 'He wants a winning team, or a general manager with a reputation of 60.';
function hireCoach() { return "You are the permanent head coach."; }
function endContracts() {
  noteDrafts();
  for (const p of Object.values(L.pl)) {
    if (p.tid < -1) continue;
    if (Object.keys(p.st).length) { p.car.push({ y: L.year, t: p.tid, s: p.st }); if (inMe(p)) p.um = 1; trimCar(p); } p.pk = Math.max(p.pk || 0, raw(p)); p.st = {}; p.po = null;
    if (p.con) p.con.yrs--; p.neg = null; offseasonAge(p); p.faDrop = 1;
  }
  for (const p of Object.values(L.pl)) { // retirements
    if (p.tid < -1) continue; if (goesNow(p)) { if ((p.ap || 0) > 1 || inMe(p)) news(`${full(p)} (${spotOf(p)}) retires after ${p.exp} seasons${p.ap ? ' and ' + p.ap + (p.ap === 1 ? ' All-Pro pick' : ' All-Pro picks') : ''}.`); retireTo(p); delete L.pl[p.id]; L.links = L.links.filter(l => l.a !== p.id && l.b !== p.id); }
  }
}
function rumors() { L.rumors = []; const ex = Object.values(L.pl).filter(p => p.tid >= 0 && p.con?.yrs === 0 && raw(p) >= 3.2 && !inMe(p)); for (const p of shuffle(ex).slice(0, 5)) { const real = chance(.7); L.rumors.push(p.id); news(`Rumor: ${full(p)} (${spotOf(p)}, ${ovrT(p)}) ${real ? 'is expected to test free agency' : 'is close to re-signing'} with ${T(p.tid).name}.`, { p: p.id }); p.leave = real; } }
function aiResign() { for (const t of L.teams) { if (isMine(t.id)) continue; for (const p of roster(t.id).filter(p => p.con.yrs === 0 && !p.career).sort((a, b) => (v21CoreQB(b)?10:0)+raw(b)-(v21CoreQB(a)?10:0)-raw(a))) { const a = askFor(p, t.id), keep = Math.max(12, rookieBill(t.id)); let want = p.leave === false ? 1 : p.leave ? 0 : raw(p) >= 3.6 ? .72 : raw(p) >= 2.4 ? .55 : .25; if (p.pos === 'QB' && raw(p) >= 3.75 && p.age < 34) want = Math.max(want, .95); delete p.leave; // nobody lets a good passer walk if they can pay him. sharper rivals let fewer good players go
    want = want === 1 ? 1 : clamp(want * (1 + .25 * wantOf(p, t.id)), 0, .95) * (.7 + .3 * DIFF[L.gd].bid); if (v21CoreQB(p)) want = .995; else want=clamp(want*v21GmKeep(p,t.id),0,.98); if (chance(want) && capRoom(t.id) - a.sal > (v21CoreQB(p)?Math.min(keep,rookieBill(t.id)):keep)) p.con = { sal: a.sal, yrs: a.yrs }; } } }
function openFA() { if (!L.tagDeadline) aiTags(); aiResign(); for (const p of Object.values(L.pl)) if (p.tid >= 0 && p.con?.yrs === 0) { const t = p.tid; p.lastTid = t; if (t === me()) news(`${full(p)} hits free agency.`, { p: p.id, bad: raw(p) >= 3.5 }); release(p); } for (const t of L.teams) if (!isMine(t.id)) tidyTeam(t.id); L.offers = {}; L.final = []; L.heat = marketHeat(); L.hosts = HOSTS; L.deals = []; openBids(1); }
const faPool = () => Object.values(L.pl).filter(p => p.tid === -1).sort((a, b) => raw(b) - raw(a));
const waveOf = p => stars(p) >= 3.5 ? 1 : stars(p) >= 2.5 ? 2 : 3;
const offersTotal = () => sum(Object.values(L.offers), o => o.sal);
function appeal(p, tid, o) { // how much a player likes an offer, 1 = exactly what he asked for
  const t = T(tid); let u = offerScore(o, askFor(p, tid)); u = Math.min(u, 1.25);
  u += (winPct(t) - .5) * .12; const st = roster(tid).filter(x => x.pos === p.pos && raw(x) > raw(p)).length; u += st >= LIMIT[p.pos] ? -.14 : .03; if (p.lastTid === tid) u += .04; if (tid === me()) u += (L.rep - 50) / 700 + (p.host ? .05 : 0) - (grudge(p) ? .5 : 0); if (t.coach?.tree && p.lastTid === me()) u += .06; return u;
}
function aiBids(p) {
  const out = []; for (const t of L.teams) { if (isMine(t.id)) continue; const free = capRoom(t.id); if (free < 2) continue; const mates = roster(t.id).filter(x => x.pos === p.pos).sort((a, b) => raw(b) - raw(a)), worst = mates[LIMIT[p.pos] - 1], a = askFor(p, t.id), room = free + 1.5 - Math.max(3, rookieBill(t.id) * .8); if (worst && raw(p) < raw(worst) + .45) continue; if (!chance((worst ? .3 : .75) * (room > 45 ? 1.35 : 1) * DIFF[L.gd].bid * (1 + .4 * wantOf(p, t.id)) * v21GmBid(p,t.id))) continue; const yrs = clamp(a.yrs + ri(-1, 1), 1, 5), full = priceFor(a, yrs), sal = Math.round(Math.min(room, full * (rnd(.9, 1.2) + (DIFF[L.gd].bid - 1) * .1) * v21GmPrice(t.id), MAX_SAL[p.pos]) * 10) / 10; if (sal < full * .8) continue; out.push({ tid: t.id, sal, yrs }); } return out;
}
function runWave(w) {
  const res = []; L.final = [];
  for (const p of faPool()) {
    if (waveOf(p) > w) continue; const mine = L.offers[p.id], bids = liveBids(p).map(b => ({ ...b, u: appeal(p, b.tid, b) })).sort((a, b) => b.u - a.u), top = bids[0];
    if (mine) {
      const u = appeal(p, me(), mine); if (!roomFor(p) || mine.sal > capRoom(me()) + 1.51) { res.push({ p: p.id, t: 'no', x: 'You no longer have room, so the offer was pulled.' }); }
      else if (u >= .93 && (!top || u >= top.u)) { signTo(p, me(), mine.sal, mine.yrs); p.morale = 80; res.push({ p: p.id, t: 'yes', x: `signs with you: ${mine.yrs} yr, ${money(mine.sal)}${top ? `. ${tname(top.tid)} offered ${money(top.sal)}` : ''}` }); news(`${full(p)} (${spotOf(p)}, ${ovrT(p)}) signs with ${tname(me())}.`, { p: p.id, big: 1 }); logDeal(p); continue; }
      else if (top && u > top.u - .16 && raw(p) >= 2.8) { L.final.push({ p: p.id, tid: top.tid, u: top.u, rs: top.sal, ry: top.yrs, sal: mine.sal, yrs: mine.yrs }); continue; }
      else if (!top) { res.push({ p: p.id, t: 'no', x: 'said no to your offer. He is still available.' }); p.faDrop = (p.faDrop || 1) * .92; continue; }
    }
    if (top && top.u > .85) { signTo(p, top.tid, top.sal, top.yrs); logDeal(p); if (mine) res.push({ p: p.id, t: 'no', x: `chose ${tname(top.tid)}: ${top.yrs} yr, ${money(top.sal)}` }); if (raw(p) >= 3.7) news(`${full(p)} (${spotOf(p)}, ${ovrT(p)}) signs with ${tname(top.tid)}: ${top.yrs} yr, ${money(top.sal)}.`, { p: p.id }); }
    else p.faDrop = (p.faDrop || 1) * .87;
  }
  L.offers = {}; for (const t of L.teams) if (!isMine(t.id)) tidyTeam(t.id); L.waveRes = res; return res;
}
function finalOffer(i, sal, yrs) { // one blind last offer against the rival
  const f = L.final[i], p = P(f.p); L.final.splice(i, 1); const ok = sal && roomFor(p) && sal <= capRoom(me()) + 1.51 && appeal(p, me(), { sal, yrs }) >= f.u;
  if (ok) { signTo(p, me(), sal, yrs); logDeal(p); p.morale = 82; news(`${full(p)} picks ${tname(me())} after a last-minute offer.`, { p: p.id, big: 1 }); return `${full(p)} is yours: ${yrs} yr, ${money(sal)}.`; }
  signTo(p, f.tid, f.rs, f.ry); logDeal(p); news(`${full(p)} signs with ${tname(f.tid)}.`, { p: p.id }); return `${full(p)} chose ${tname(f.tid)} at ${money(f.rs)}.`;
}
function newSeason() {
  for (const i in L.rel) L.rel[i] = Math.trunc(L.rel[i] * .6); // other teams slowly forget
  lateSigns(); closeMarket(); stockPool(3); L.picks = L.picks.filter(k => k.y > L.year + 1); L.year++; addPicks(L.year + 2);
  for (const t of L.teams) { if (!isMine(t.id)) { fillHoles(t.id, 8); tidyTeam(t.id); } Object.assign(t, { w: 0, l: 0, t: 0, pf: 0, pa: 0, dw: 0, dl: 0, strk: 0, ts: null }); if (chance(.5)) linkFriends(t.id); }
  stockPool(2); L.links = L.links.filter(l => P(l.a) && P(l.b) && P(l.a).tid === P(l.b).tid); L.promises = L.promises.filter(x => P(x.p));
  const fa = faPool(); fa.slice(70).forEach(p => delete L.pl[p.id]); L.phase = 'pre'; L.week = 1; L.draft = null; L.champ = null; L.po = null; L.bracket = null; L.inbox = L.inbox.filter(x => !x.done).slice(0, 10); L.tagged = null;
  L.night = null; L.stars = null; sysTurn(); fixNumbers(); makeSchedule(); makeClass(); markStart(); if (!L.campDone) camp(); delete L.campDone; news(classTxt(L.clv)); checkPromises(); if (typeof preseasonStories === 'function') preseasonStories(); setStages();
}
// Turns a fresh league into one of the challenges.
function startChallenge(i) {
  L.chal = i; const r = roster(me());
  if (i === 1) { L.rep = 35; T(me()).coach.w = 0; T(me()).coach.l = 17; for (const p of r) p.morale = clamp(p.morale - 28, 15, 50); news('Last season: 0-17. It cannot get worse, can it?', { big: 1 }); }
  if (i === 2) { // the veterans are paid far too much, for a long time
    const v = r.filter(p => !p.con.rk).sort((a, b) => b.age - a.age); let n = 0; for (const p of v) p.con.yrs = ri(3, 5);
    while (capRoom(me()) > .4 && n++ < 4000) { const p = pick(v); if (p.con.sal < Math.min(MAX_SAL[p.pos], market(p) * 2.6 + 2)) p.con.sal = Math.round((p.con.sal + Math.min(.4, Math.max(.1, Math.floor(capRoom(me()) * 10) / 10))) * 10) / 10; }
    news(`The last general manager handed out terrible contracts. You have ${money(Math.max(0, capRoom(me())))} of cap room.`, { big: 1 });
  }
  if (i === 3) {
    for (const p of r.filter(p => p.pos === 'QB')) delete L.pl[p.id]; const q = makePlayer('QB', 4.9, 36, 4.9); q.tid = me(); q.con = { sal: 40, yrs: 2 }; q.morale = 80; q.ap = 5; L.pl[q.id] = q; if (isWash(me())) sachin(q); addPast(q, L.year);
    // he lifts the team a lot, so the men around him are made worse until it ranks where a rebuild belongs
    const want = ri(...CHALS[3].rank), above = () => L.teams.filter(t => t.id !== me() && teamRate(t.id) > teamRate(me())).length, rest = roster(me()).filter(p => p !== q); let k = 0;
    while (above() < want && k++ < 400) { const p = pick(rest); if (raw(p) > 1.2) { grow(p, -.12); p.con.sal = Math.max(1, Math.min(p.con.sal, Math.round(market(p) * 10) / 10)); } }
    let n = 0; while (capRoom(me()) < 0 && n++ < 9) { const p = roster(me()).filter(p => p !== q && p.con.sal > 3).sort((a, b) => b.con.sal - market(b) - a.con.sal + market(a))[0]; if (!p) break; p.con.sal = Math.max(1.5, Math.round((p.con.sal + capRoom(me())) * 10) / 10); }
    fixNumbers(); news(`${full(q)} is 36 and wants one more ring. The clock is ticking.`, { p: q.id, big: 1 });
  }
}
// Starting before Week 1: last season is played without you, then you take over in the offseason or on draft day.
// A season can change a team a lot, so it is played again (for a few seconds at most) until your team is about as good as you asked for.
function newEarly(s, k) {
  const want = STARTS[s.start].rank; let best = null, gap = 99, n = 0;
  do {
    createLeague(s.tid, s.diff, s.gd, s.start, 2025); startEarly(k); const r = teamRate(s.tid), better = L.teams.filter(t => t.id !== s.tid && teamRate(t.id) > r).length, g = Math.max(0, want[0] - 3 - better, better - want[1] - 3);
    if (g < gap) { gap = g; best = { L, id: NEXT_ID }; }
  } while (gap && ++n < 4); // counted, not timed: the team preview and the start must come out the same
  L = best.L; NEXT_ID = best.id; sachinHome();
}
function startEarly(k) {
  L.auto = 1; kickoffSeason(); let n = 0;
  while (L.phase !== 'off' && n++ < 40) { const g = myGame(); if (g) bookResult(g, simOut(newGame(g.h, g.a, { po: L.phase === 'post' }))); finishWeek(); }
  L.jobs = []; L.legacy = []; L.rep = 50; L.card = null; L.bonus = 0; L.promises = []; L.riv = {}; L.night = null; L.scout = VISITS;
  const champ = tname(L.champ), staff = () => { const t = T(me()); if (!t.coach) { t.coach = L.coaches.shift(); t.coach.yrs = 3; t.coach.trust = 60; t.coach.w = t.coach.l = 0; } for (const c of ['oc', 'dc']) if (!t[c]) t[c] = { ...L.coords[c].splice(2, 1)[0], yrs: 3 }; };
  if (k === 2) { nextStage(); staff(); n = 0; while (L.stage !== 'draft' && n++ < 20) { L.final = []; nextStage(); } }
  L.auto = 0; if (k === 1) nextStage();
  for (const p of Object.values(L.pl)) { delete p.um; if (inMe(p)) { p.morale = clamp(p.morale, 55, 85); p.sy = L.year + 1; p.nt = p.sg = 0; } }
  T(me()).gm = ''; L.gq = undefined; L.tlog = []; L.inbox = []; L.last = null; L.ach = {}; L.tree = []; L.rank0 = null; L.waveRes = null; L.goal = null;
  L.news = L.news.filter(x => /^(Rumor|Combine|Pick \d|The .* wins the All)/.test(x.x)).slice(0, 12); news(`${champ} won it all last season. ${tname(me())} went ${recStr(T(me()))} and ${does(me(), 'hand')} you the keys.`, { big: 1 });
}
// Move the offseason forward one stage. Returns a warning string if something blocks it.
function nextStage() {
  const s = L.stage; if (!L.final?.length) offTrades(); if (v21Franchise()) { const result=v21Offseason(s); if(result!==null) return result; } if (s === 'review') { L.jobs = []; carousel(); coordCarousel(); staffSetup(); combine(); L.scm = null; L.stage = 'coach'; }
  else if (s === 'coach') { if (L.mode && L.mode!=="franchise") { for (const k of ["oc","dc"]) if(!T(me())[k]) T(me())[k]=makeCoord(k); } if (!T(me()).oc || !T(me()).dc) return `Hire ${T(me()).oc ? 'a defensive' : 'an offensive'} coordinator first.`; endContracts(); rumors(); L.stage = 'resign'; L.heat = marketHeat(); if (typeof offseasonStories === 'function') offseasonStories(); }
  else if (s === 'resign') { openFA(); L.stage = 'fa1'; }
  else if (/^fa/.test(s)) { if (L.final?.length) return 'Answer your final offers first.'; const n = +s[2]; if (!L.waveDone) { runWave(n); L.waveDone = true; return L.final.length ? 'Some players want your final offer.' : ''; } L.waveDone = false; L.waveRes = null; if (n < 3) { L.stage = 'fa' + (n + 1); openBids(n + 1); } else { L.stage = 'draft'; startDraft(); draftToMe(); } }
  else if (s === 'draft') { while (onClock()) aiPick(); L.stage = 'udfa'; }
  else if (s === 'udfa') { if ((!L.mode || L.mode==="franchise") && rosterProblem()) return rosterProblem(); finishUdfa(); newSeason(); }
  return '';
}
