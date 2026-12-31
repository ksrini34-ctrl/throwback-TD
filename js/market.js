// The trade market: what other teams need and think, answers with several options, players who would help you, your past
// trades, and the trades other teams make with each other.
// ---- needs and opinions ----
// The two positions where a team's weakest starter is furthest behind. Worked out again when a roster changes.
const NEED = { key: '', m: {} };
function needsOf(tid) {
  const key = `${clockNow()}${L.phase}${L.stage || ''}${(L.tlog || []).length}${me()}`; if (NEED.key !== key) { NEED.key = key; NEED.m = {}; } if (NEED.m[tid]) return NEED.m[tid];
  const r = roster(tid), w = POS.filter(k => k !== 'K').map(k => { const a = r.filter(p => p.pos === k && (!p.inj || p.inj.w < 5)).map(raw).sort((x, y) => y - x); return [k, a[LIMIT[k] - 1] ?? 1]; });
  return NEED.m[tid] = w.filter(x => x[1] < 2.6).sort((a, b) => (a[1] - 2.6) * POSW[a[0]] - (b[1] - 2.6) * POSW[b[0]]).slice(0, 2).map(x => x[0]);
}
const needSay = tid => { const n = needsOf(tid).map(k => POS_NAME[k].toLowerCase()); return n.length ? ` We could use help at ${n.join(' and ')}.` : ''; };
const nowVal = ids => sum(ids, id => { const a = asset(id); return a ? Math.max(0, isPick(a) ? pickValue(a) : playerValue(a)) : 0; });
// Why a team puts the price it does on one piece, in a few words. giving: it is theirs, and you want it.
function whyOf(a, tid, giving, ctx = NOCTX) {
  const w = wantOf(a, tid), out = []; if (isPick(a)) { if (w > .3) out.push(giving ? 'they hold on to picks' : 'picks are what they want'); else if (w < -.3) out.push(giving ? 'they are happy to spend picks' : 'they would rather have players'); const g = teamRate(a.o); if (a.r === 1) out.push(pickValue(a) > (realTrade() ? 59 : firstPay() ? 105 : youngPay() ? 45 : 34) ? 'likely an early pick' : pickValue(a) < (realTrade() ? 45 : firstPay() ? 77 : youngPay() ? 31 : 25) ? 'likely a late pick' : 'likely in the middle'); return out; }
  const y = Math.max(a.con?.yrs || 0, 0), d = market(a) - (a.con?.sal || 0), mates = roster(tid).filter(p => p.pos === a.pos && p !== a && !ctx.out.includes(p)).concat(ctx.inn.filter(p => p.pos === a.pos && p !== a)).map(raw).sort((x, z) => z - x), worst = mates[LIMIT[a.pos] - 1];
  if (!giving) out.push(worst === undefined || raw(a) > worst + .3 ? 'would start for them' : a.age > 25 ? 'would not start for them' : 'a backup for now'); else if (a.pos === 'QB' && fitOf(a, tid, true, ctx) >= 1.2) out.push('their franchise passer'); else if (!a.res && raw(a) > 2.4 && raw(a) - (worst ?? 1) >= 1) out.push('nobody good behind him');
  const pw = posW(a); if (raw(a) >= 2.8 && a.pos !== 'K') { if (pw >= 1.09) out.push('plays a prized position'); else if (pw <= .8) out.push('his position is easier to fill'); }
  if (w > .3) out.push(giving ? 'part of their plan' : 'fits their plan'); else if (w < -.3) out.push(giving ? 'not part of their plan' : a.age > 26 ? 'too old for their plan' : 'too young to help them now');
  if (dealOver(a)) out.push('his deal is over, so they only get to talk to him first'); else if (y <= 1) out.push('his deal runs out'); if (d > 2.5 && y > 1) out.push('cheap deal'); else if (d < -2.5) out.push('paid too much'); if (a.age >= DECLINE[a.pos] - 1) out.push(`${a.age} years old`); else if (a.age <= 25 && a.pot > raw(a) + .5) out.push('still getting better');
  if (a.inj?.w > 6) out.push(`out ${a.inj.w} weeks`); if (blockCut(a) < 1) out.push('on the block, so a bit cheaper'); if (!giving && justSigned(a)) out.push('just signed'); return out.slice(0, 4);
}
function whyCard() {
  const s = UI.tr, t = T(s.tid), ctx = dealCtx(s.mine, s.theirs), see = (ids, g) => ids.map(asset).filter(Boolean).map(a => ({ a, v: valueTo(a, s.tid, g, ctx), y: whyOf(a, s.tid, g, ctx) })), A = see(s.mine, 0), B = see(s.theirs, 1), top = Math.max(10, ...[...A, ...B].map(x => x.v)), r = tradeEval(s.tid, s.mine, s.theirs).ratio, bigGive = Math.max(0, ...B.map(x => x.v)), bestGet = Math.max(0, ...A.map(x => x.v)), counted = A.map(x => ({ ...x, v: x.v === bestGet ? x.v : x.v * smallCut(x.a, x.v, bigGive) })), gotTotal = counted.reduce((m, x) => m + Math.max(0, x.v), 0), giveTotal = B.reduce((m, x) => m + Math.max(0, x.v), 0), needTotal = giveTotal * DIFF[L.gd].trade * (1 - clamp(L.rel[s.tid], -10, 10) * .012) * (sameDiv(s.tid, me()) ? 1.07 : 1);
  const list = a => a.map(x => `<div class="see"><b>${esc(isPick(x.a) ? pickName(x.a) : `${spotOf(x.a)} ${nm(x.a)}`)}</b>${bar(Math.max(0, x.v), top, x.v <= 0 ? 'b' : '')}${x.y.length ? `<small>${esc(x.y.join(', ').replace(/^./, c => c.toUpperCase()))}</small>` : ''}</div>`).join('') || '<p class="dim">Nothing yet.</p>';
  modal(`<h2>How ${esc(theT(s.tid))} ${solo(s.tid) ? 'sees' : 'see'} it</h2><p>${stageTag(s.tid)} ${esc(STG[stageOf(s.tid)].d)}${needsOf(s.tid).length ? ` Needs: ${needsOf(s.tid).join(', ')}.` : ''}${L.rel[s.tid] < -1 ? ' They remember a bad deal with you, so they ask for more.' : L.rel[s.tid] > 1 ? ' They like dealing with you, so they ask for a bit less.' : ''}${sameDiv(s.tid, me()) ? ' You share a division, so they ask for a bit more.' : ''}</p><h3>They get</h3>${list(counted)}<p class="dim">Counts for them: ${Math.round(gotTotal)} of ${Math.round(needTotal)} needed. ${r >= 1 ? 'Enough, so they say yes.' : 'Not enough yet.'}</p><h3>They give up</h3>${list(B)}${r < 1 && s.mine.length > 1 && s.mine.some(id => { const v = valueTo(asset(id), s.tid, false, ctx); return v > 0 && v < B.reduce((m, x) => Math.max(m, x.v), 0) * .4; }) ? '<p class="dim">Several small pieces count for less than one good one.</p>' : ''}<div class="row end">${btn('close', 'Back')}${B.length ? btn('trask', r >= 1.1 ? 'Ask for more' : 'What works?', 'go') : ''}</div>`);
}
// ---- answers ----
// Different ways to get a yes: a pick, a player, two small pieces, or asking for less.
function waysToYes(tid, mine, theirs) {
  const out = [], yes = (m, t) => tradeEval(tid, m, t).ratio >= 1 && !tradeProblem(tid, m, t), c = tradeIds(me()).filter(id => !mine.includes(id)).map(id => ({ id, a: asset(id), v: valueTo(asset(id), tid) })).filter(x => x.v > 1).sort((a, b) => a.v - b.v);
  for (const f of [x => isPick(x.a), x => !isPick(x.a) && x.a.res, x => !isPick(x.a) && !x.a.res]) { const x = c.find(x => f(x) && yes([...mine, x.id], theirs)); if (x) out.push({ add: [x.id], v: nowVal([x.id]) }); }
  if (theirs.length > 1) { const x = theirs.map(id => [id, nowVal([id])]).sort((a, b) => a[1] - b[1]).find(([id]) => yes(mine, theirs.filter(i => i !== id))); if (x) out.push({ drop: [x[0]], v: x[1] }); }
  if (out.length < 2 || Math.min(...out.map(x => x.v)) > 25) { const r = askWhatWorks(tid, mine, theirs); if (r && r.length > 1) out.push({ add: r, v: nowVal(r) }); }
  return out.sort((a, b) => a.v - b.v).slice(0, 4);
}
// When you offer too much: what they would add. Never more than your side is worth, so asking cannot create value.
function sweeteners(tid, mine, theirs) {
  const left = nowVal(mine) - nowVal(theirs), ok = id => { const t = [...theirs, id]; return tradeEval(tid, mine, t).ratio >= 1 && !tradeProblem(tid, mine, t); }, c = tradeIds(tid).filter(id => !theirs.includes(id)).map(id => ({ id, a: asset(id), v: nowVal([id]) })).filter(x => x.v >= 2 && x.v <= left).sort((a, b) => b.v - a.v), out = [];
  for (const f of [x => isPick(x.a), x => !isPick(x.a) && upgrade(x.a), x => !isPick(x.a) && youth(x.a)]) { const x = c.filter(f).slice(0, 25).find(x => !out.some(o => o.more[0] === x.id) && ok(x.id)); if (x) out.push({ more: [x.id], v: x.v }); } return out;
}
const pieceTxt = id => { const a = asset(id); return isPick(a) ? `a ${pickName(a)} pick` : `${spotOf(a)} ${full(a)}, ${ovrNow(a)} overall, ${a.age}, ${money(a.con?.sal || 0)}`; };
function askTeam(lead) {
  const s = UI.tr; if (!s.theirs.length) return nope('First pick what you want from them.'); const r = tradeEval(s.tid, s.mine, s.theirs).ratio, bad = tradeProblem(s.tid, s.mine, s.theirs); if (r >= 1 && bad) return nope(bad);
  const more = r >= 1.1 && s.mine.length > 0, a = more ? sweeteners(s.tid, s.mine, s.theirs) : r >= 1 ? [] : waysToYes(s.tid, s.mine, s.theirs); if (!a.length) return nope(r >= 1 ? 'They already like this deal.' : '"You do not have what we need for that."');
  UI.ways = { at: JSON.stringify([s.tid, s.mine, s.theirs]), a }; const txt = o => o.txt ? o.txt : o.more ? `They add ${o.more.map(pieceTxt).join(' and ')}` : o.drop ? `Leave out ${o.drop.map(pieceTxt).join(' and ')}` : `You add ${o.add.map(pieceTxt).join(' and ')}`;
  modal(`<h2>${more ? 'They have room to add' : 'What would work'}</h2><p>${lead ? lead + ' ' : ''}${more ? `Your side is worth more, so ${esc(theT(s.tid))} would add one of these.` : `${esc(tname(s.tid))} would say yes to ${a.length > 1 ? 'any one of these' : 'this'}.`}</p><div class="opts" style="grid-auto-flow:row">${a.map((o, i) => `<button data-a="trway|${i}">${esc(txt(o))}</button>`).join('')}</div><div class="row end">${btn('close', 'Back')}</div>`);
}
// ---- who would help you ----
// Better players at a position, each with the cheapest single thing of yours that gets him.
function targetsAt(pos) {
  if (tradeClosed()) return []; const s = starterOf(pos), mine = tradeIds(me()).map(id => ({ id, v: nowVal([id]) })).filter(x => x.v > 1).sort((a, b) => a.v - b.v);
  const c = Object.values(L.pl).filter(p => p.tid >= 0 && p.tid !== me() && p.pos === pos && healthy(p) && !L.jobs?.includes(p.tid) && (!s || raw(p) > raw(s) + .25)).map(p => ({ p, v: valueTo(p, p.tid, true) })).sort((a, b) => raw(b.p) / Math.sqrt(Math.max(0, b.v) + 12) - raw(a.p) / Math.sqrt(Math.max(0, a.v) + 12)), young = c.filter(x => x.p.age <= 27).slice(0, 8), all = [...young, ...c.filter(x => !young.includes(x)).slice(0, 14 - young.length)];
  return all.map(({ p, v }) => ({ p, give: mine.find(m => m.v > v * .55 && tradeEval(p.tid, [m.id], [p.id]).ratio >= 1 && !tradeProblem(p.tid, [m.id], [p.id]))?.id })).sort((a, b) => (b.give ? 1 : 0) - (a.give ? 1 : 0) || raw(b.p) - raw(a.p)).slice(0, 12);
}
function helpPage() {
  const pos = POS.includes(UI.sub.hp) ? UI.sub.hp : needsOf(me())[0] || 'WR', s = starterOf(pos), key = JSON.stringify([pos, clockNow(), L.phase, L.stage, L.gd, me(), (L.tlog || []).length, capUsed(me()), roster(me()).length, L.draft?.i]); if (UI.tg?.key !== key) UI.tg = { key, a: targetsAt(pos) }; const a = UI.tg.a.filter(x => P(x.p.id)); UI.list = a.map(x => x.p.id);
  const none = tradeClosed() ? 'The trade deadline has passed. Trades reopen after the season.' : 'Nobody better than your starter is within reach.', n = needsOf(me());
  return page({ t: 'Find a player', sub: s ? `To beat: ${esc(nm(s))}, ${ovrT(s)}` : `You have an open ${pos} spot`, l: capChip(), r: chip(n.length ? `Needs ${n.join(', ')}` : 'No big needs'), foot: [ib('sub|ts|', 'back', 'Back to the trade table'), btn('sub|ts|block', 'Trade block'), btn('stages', 'Team stages')], body: (w, h, port) => tabs('hp', POS.filter(x => x !== 'K'), pos).replace('tabs wide', 'tabs') + (a.length ? scroller('hp', h - tabH(port, 2), `<div class="tgr">${a.map(({ p, give }) => tradeCard(p, { a: give ? `tgo|${p.id}|${give}` : `want|${p.id}`, flags: `<span class="chip ${p.blk ? 'y' : ''}">${T(p.tid).ab}</span>` }).replace('</button>', `<span class="gv ${give ? '' : 'no'}">${give ? 'for ' + esc(isPick(asset(give)) ? giveName(give) : asset(give).ln.length > 6 ? asset(give).ln : `${spotOf(asset(give))} ${asset(give).ln}`) : 'costs more'}</span></button>`)).join('')}</div>`) : `<p class="none">${none}</p>`) });
}
// ---- past trades ----
// A pick you traded turns into the player who was taken with it.
function pickUsed(p, k) { for (const t of L.tlog || []) for (const s of [t.a, t.b]) { const i = s ? s.indexOf(k.id) : -1; if (i >= 0) s[i] = p.id; } }
const wonW = d => `<i class="${d > 4 ? 'good' : d < -4 ? 'badc' : 'dim'}">${d > 4 ? 'Won' : d < -4 ? 'Lost' : 'Even'}</i>`;
function pastTrades() {
  const a = (L.tlog || []).filter(x => x.a).slice().reverse(), part = id => { const x = asset(id); return !x ? 'a player now out of the league' : isPick(x) ? pickName(x) : `${spotOf(x)} ${nm(x)} (${ovrT(x)})`; };
  return page({ t: 'Past trades', sub: a.length ? 'Who won then, and who is ahead now' : '', l: capChip(), r: dateChip(), foot: [ib('sub|ts|', 'back', 'Back to the trade table')], body: (w, h, port) => a.length ? table('pmt', `<th>Year</th>${port ? '' : '<th>With</th>'}<th>You got, for what you sent</th><th class="num">Then</th><th class="num">Now</th>`, a.map(x => `<tr><td class="dim">${x.y}</td>${port ? '' : `<td>${T(x.tid).ab}</td>`}<td class="wr"><span class="good">${esc(x.b.map(part).join(', ') || 'Nothing')}</span> for ${esc(x.a.map(part).join(', ') || 'nothing')}</td><td class="num">${wonW(x.got - x.gave)}</td><td class="num">${wonW(nowVal(x.b) - nowVal(x.a))}</td></tr>`), w, h) : '<p class="none">Trades you make from now on show up here, with how they look today.</p>' });
}
Object.assign(ACT, {
  trwhy() { whyCard(); }, trhelp() { UI.sub.hp = needsOf(me())[0] || 'WR'; ACT.sub('ts', 'help'); }, trpast() { ACT.sub('ts', 'past'); },
  trway(i) { const s = UI.tr, w = UI.ways, o = w?.a[+i]; closeModal(); if (!o || w.at !== JSON.stringify([s.tid, s.mine, s.theirs])) return; if (o.add) s.mine.push(...o.add); if (o.more) s.theirs.push(...o.more); if (o.out) s.mine = s.mine.filter(id => !o.out.includes(id)); if (o.drop) s.theirs = s.theirs.filter(id => !o.drop.includes(id)); render(); },
  tgo(id, g) { const p = P(id); UI.tr = { tid: p.tid, mine: [g[0] === 'k' ? g : +g], theirs: [p.id] }; ACT.sub('ts', ''); },
});
// ---- the cap after a trade ----
// The player a team over the cap can best do without: the least value lost for every million it frees, so nobody drops a star to save a little.
function capCut(tid) {
  const r = roster(tid), need = -capRoom(tid); let best = null, low = 1e9;
  for (const p of r) {
    if(p.career)continue; const b = r.filter(x => x !== p && x.pos === p.pos && healthy(x)).map(raw).sort((x, y) => y - x), next = b[LIMIT[p.pos] - 1], saves = p.con.sal - (p.res || !healthy(p) || next !== undefined ? 0 : RANDOM_COST); if (saves < .05) continue;
    const v = (Math.max(1, playerValue(p) + 25 + (v21CoreQB(p)?500:0)) + (p.res ? 0 : Math.max(0, raw(p) - (next ?? 1)) * 9 * Math.max(.5, POSW[p.pos]))) / Math.min(saves, need); if (v < low) { low = v; best = p; }
  }
  return best;
}
// ---- trades between other teams ----
function aiMove(a, b, A, B) { // A leaves team a for team b, B comes back
  for (const [out, to] of [[A, b], [B, a]]) for (const x of out) if (isPick(x)) x.own = to.id; else { x.tid = x.lastTid = to.id; x.sold = clockNow() + 20; x.blk = false; x.res = false; }
  tidyTeam(a.id); tidyTeam(b.id); const n = x => isPick(x) ? `a ${pickName(x)} pick` : `${full(x)} (${spotOf(x)}, ${ovrT(x)})`; news(`Trade: ${tname(b.id)} ${does(b.id, 'get')} ${A.map(n).join(' and ')} from ${tname(a.id)} for ${B.map(n).join(' and ')}.`, { p: A.find(x => !isPick(x))?.id });
}
const otherTeams = () => L.teams.filter(t => !isMine(t.id) && t.id !== me());
// Two teams fix each other's problem: a player one can spare for a player the other can spare, with a pick to even it out.
function needTrade() { const d = needDeal(); if (!d) return false; aiMove(d.a, d.b, d.A, d.B); NEED.key = ''; return true; }
function needDeal() {
  const ts = shuffle(otherTeams()), spare = t => roster(t.id).filter(p => p.pos !== 'K' && !v21CoreQB(p) && healthy(p) && !noTrade(p) && playerValue(p) > 6 && (p.sold || 0) < clockNow()), gain = (t, p, out) => { const a = roster(t.id).filter(x => x !== out && x.pos === p.pos && healthy(x)).map(raw).sort((x, y) => y - x); return (raw(p) - (a[LIMIT[p.pos] - 1] ?? 1)) * posW(p); };
  const loss = (t, p) => { if (p.res) return 0; const a = roster(t.id).filter(x => x !== p && x.pos === p.pos && healthy(x)).map(raw).sort((x, y) => y - x); return (raw(p) - (a[LIMIT[p.pos] - 1] ?? 1)) * posW(p); };
  for (const a of ts.slice(0, 7)) for (const b of ts.slice(7, 20)) {
    const na = needsOf(a.id), nb = needsOf(b.id); if (!na.length || !nb.length) continue; const X = spare(a).filter(p => nb.includes(p.pos) && gain(b, p) > .3), Y = spare(b).filter(p => na.includes(p.pos) && gain(a, p) > .3);
    for (const x of X) for (const y of Y) {
      if (x.pos === y.pos || Math.abs(raw(x) - raw(y)) > 1.1 || gain(a, y, x) <= loss(a, x) || gain(b, x, y) <= loss(b, y)) continue; const d = playerValue(x) - playerValue(y); let A = [x], B = [y];
      if (Math.abs(d) > 5) { const from = d > 0 ? b : a, k = L.picks.filter(k => k.own === from.id && !usedPick(k)).find(k => Math.abs(pickValue(k) - Math.abs(d)) < 5); if (!k) continue; (d > 0 ? B : A).push(k); }
      const cA = afterTrade(a.id, [x], [y]), cB = afterTrade(b.id, [y], [x]); if (cA.cap > CAP || cB.cap > CAP || !v21FairSwap(a,b,A,B)) continue; return { a, b, A, B };
    }
  }
  return null;
}
function aiTrades() { // every week of the season: sellers get busy near the deadline
  if (tradeClosed()) return; const hot = L.week > 9; for (let i = hot ? 3 : 1; i > 0; i--) if (chance(hot ? .55 : L.week > 4 ? .4 : .2)) sellerTrade(); if (chance(hot ? .35 : .15)) needTrade();
  if (L.week === 11) { const a = L.teams.filter(t => leanOf(t.id) < 0 && t.id !== me()).length; news(`The trade deadline is one game away. ${a} teams are willing to sell, and trades close after Week 12.`, { big: 1 }); }
}
function offTrades() { // once at each step of the offseason, while other teams rebuild their rosters
  if (L.phase !== 'off' || !['fa1', 'fa2', 'fa3', 'udfa'].includes(L.stage) || L.offT === L.year + L.stage) return; L.offT = L.year + L.stage; if (chance(.45)) sellerTrade(); if (chance(.35)) needTrade();
}
