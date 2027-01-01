// Your own offseason in an online league: new contracts, offers to free agents and a draft everybody makes their own picks in.
//  - The computer runs a team's offseason until its manager takes over. That lasts for one offseason, so nobody who is away gets hurt.
//  - Taking over, new contracts, releases and draft picks are moves of the kind 'gm': every device checks and adds them, see js/online.js.
//  - Offers to free agents are secret. The commissioner's device gets them when it sims that round and settles them together with the
//    computer's offers: the best one, in the player's eyes, gets him.
//  - In the draft the computer teams pick until somebody who picks for themselves is up. They have a minute, then the computer picks.
const OG = { CLOCK: 60, seen: {}, told: '' };
const olHand = tid => !!L && L.phase === 'off' && L.olhand?.[tid] === L.year, olHands = () => Object.keys(L.olhand || {}).map(Number).filter(olHand);
const olOffOn = () => L.phase === 'off' && STAGES.indexOf(L.stage) <= STAGES.indexOf('draft'), olDrafting = () => L.phase === 'off' && L.stage === 'draft' && L.oldraft === L.year && !!onClock();
// What a team pays at most for one more player. A starter fills a spot that already counts for a little.
const olRoomFor = (p, tid) => olAs(tid, () => capRoom(tid) + (p.tid === tid ? p.res ? 0 : 1.5 : activeN(tid, p.pos) < LIMIT[p.pos] ? 1.5 : 0));
const olPrice = (p, tid, yrs) => olAs(tid, () => priceFor(askFor(p, tid), yrs)), olLikes = (p, tid, o) => olAs(tid, () => appeal(p, tid, o));
const olExpiring = tid => roster(tid).filter(p => p.con?.yrs === 0 && !p.ret).sort((a, b) => raw(b) - raw(a));
const olCan = { // why something is not possible, or nothing
  keep: (p, tid, y) => !p || p.tid !== tid || p.con?.yrs !== 0 || !['tag', 'resign'].includes(L.stage) ? 'You cannot give him a new contract now.' : ![1, 2, 3, 4, 5].includes(y) ? 'Pick one to five years.' : olPrice(p, tid, y) > olRoomFor(p, tid) + .01 ? `That does not fit. You have ${money(Math.max(0, olRoomFor(p, tid)))} for him.` : '',
  cut: (p, tid) => !p || p.tid !== tid || !olOffOn() ? 'You cannot release him now.' : '',
  pick: (p, tid) => !olDrafting() || onClock().own !== tid ? 'It is not your turn.' : p?.tid !== -2 ? 'He is gone already.' : '',
  bid: (p, tid, o) => !p || p.tid !== -1 || !/^fa/.test(L.stage) || waveOf(p) > +L.stage[2] ? 'He is not taking offers now.' : !olAs(tid, () => roomFor(p)) ? 'No spot for him on your roster. Release somebody first.' : o.sal > olRoomFor(p, tid) + .01 ? `That does not fit. You have ${money(Math.max(0, olRoomFor(p, tid)))} for him.` : '',
};

// ==== the moves ====
function olGm(m) {
  const { a, get: g } = m; if (L.phase !== 'off' || !T(a)) return false; const p = P(g.p), hand = olHand(a);
  if (g.t === 'hand') { (L.olhand ||= {})[a] = g.on ? L.year : 0; if (L.olmiss) delete L.olmiss[a]; return true; }
  if (g.t === 'start') { if (L.stage !== 'draft' || L.oldraft === L.year) return false; L.oldraft = L.year; L.olmiss = {}; return true; }
  if (g.t === 'skip') { const k = olDrafting() && onClock(); if (!k || !olHand(k.own)) return false; const n = ((L.olmiss ||= {})[k.own] || 0) + 1; aiPick(); L.olmiss[k.own] = n; if (n > 1) L.olhand[k.own] = 0; return true; } // twice in a row: he is not there
  if (!hand) return false;
  if (g.t === 'keep') { if (olCan.keep(p, a, g.y)) return false; p.con = { sal: olPrice(p, a, g.y), yrs: g.y }; p.neg = null; p.morale = clamp(p.morale + 8, 0, 100); delete p.leave; news(`${full(p)} agrees to a new deal with ${tname(a)}: ${yearsT(g.y)}, ${money(p.con.sal)} a year.`, { p: p.id }); return true; }
  if (g.t === 'cut') { if (olCan.cut(p, a)) return false; olAs(a, () => { if (ttDeadEligible(p)) ttRecordDead(p); }); release(p); news(`${tname(a)} release ${full(p)}.`, { p: p.id }); return true; }
  if (g.t === 'pick') { if (olCan.pick(p, a)) return false; draftPick(p, onClock()); if (L.olmiss) delete L.olmiss[a]; return true; }
  return false;
}
// The computer teams pick until somebody is up who picks for themselves.
const olRoll = () => { let n = 0; while (olDrafting() && !olHand(onClock().own) && n++ < 200) aiPick(); };
{ const old = olApply; olApply = function (m) {
  const r = m.kind === 'gm' ? olDice(m.id, () => olAs(L.nobody, () => olKeeping([...olHands(), m.a], () => olGm(m)))) : old(m);
  if (r && L.phase === 'off' && L.stage === 'draft' && L.oldraft === L.year) { olDice(m.id + 7, () => olAs(L.nobody, olRoll)); olTidy(); } return r;
}; }
// The computer leaves the teams alone whose managers do it themselves.
{ const hold = f => function (...a) { if (!L?.online) return f(...a); const mine = olHands().filter(t => !ONLINE_HOLD.has(t)); mine.forEach(t => ONLINE_HOLD.add(t)); try { return f(...a); } finally { mine.forEach(t => ONLINE_HOLD.delete(t)); } }; aiTags = hold(aiTags); aiResign = hold(aiResign); aiBids = hold(aiBids); liveBids = hold(liveBids); lateSigns = hold(lateSigns); }
{ const old = draftToMe; draftToMe = function () { if (!L?.online) old(); }; }

// ==== free agency ====
// One round. The best players choose first, so an offer that no longer fits by the time he decides does not count.
function olWave(w) {
  const by = {}, out = {}; for (const b of OL.bids || []) if (olHand(b.tid)) { (by[b.p] ||= []).push(b); out[b.tid] ||= []; } OL.bids = null; L.final = [];
  for (const p of faPool()) {
    if (waveOf(p) > w) continue; const cpu = liveBids(p).map(b => ({ ...b, u: appeal(p, b.tid, b) })).sort((a, b) => b.u - a.u)[0], say = (b, ok, x) => out[b.tid].push([full(p), p.pos, ok ? 1 : 0, x]), all = [];
    for (const b of by[p.id] || []) { if (olCan.bid(p, b.tid, b)) say(b, 0, 'You had no room left for him.'); else all.push({ ...b, you: 1, u: olLikes(p, b.tid, b) }); }
    all.sort((a, b) => b.u - a.u || a.tid - b.tid); const good = all.filter(b => b.u >= .93), top = good[0] && (!cpu || good[0].u >= cpu.u) ? good[0] : cpu?.u > .85 ? cpu : null;
    if (top) { signTo(p, top.tid, top.sal, top.yrs); logDeal(p); if (top.you) p.morale = 80; if (top.you || raw(p) >= 3.7) news(`${full(p)} (${spotOf(p)}, ${ovrT(p)}) signs with ${tname(top.tid)}: ${top.yrs} yr, ${money(top.sal)}.`, { p: p.id, ...(top.you ? { big: 1 } : {}) }); } else p.faDrop = (p.faDrop || 1) * (all.length ? .92 : .87);
    for (const b of all) say(b, b === top, b === top ? `Signed: ${b.yrs} yr, ${money(b.sal)} a year.` : top ? `Chose ${tname(top.tid)}: ${top.yrs} yr, ${money(top.sal)} a year.` : 'Said no. He is still available.');
  }
  L.offers = {}; const hands = new Set(olHands()); for (const t of L.teams) if (!hands.has(t.id)) tidyTeam(t.id); L.olfa = { y: L.year, w, r: out }; L.waveRes = []; return [];
}
{ const old = runWave; runWave = function (w) { return L?.online ? olWave(w) : old(w); }; }
{ const old = olSim; olSim = async function (...a) {
  OL.bids = null; OL.market = 0; for (const t of olHands()) if (!OL.who(t)) L.olhand[t] = 0; // somebody left
  if (L.phase === 'off' && /^(resign|fa)/.test(L.stage) && OL.open()) { const m = await OL.rpc('league_market', { p_id: OL.id }); OL.bids = m.bids.map(b => ({ ...b, sal: +b.sal })); OL.market = m.n; } return old(...a);
}; }

// ==== pages ====
const ogUI = () => olUI().og ||= { pos: 'All', q: '' }, ogBids = () => (OL.info.bids || []).map(b => ({ ...b, sal: +b.sal })).filter(b => P(b.p)?.tid === -1), ogBid = id => ogBids().find(b => b.p === id);
const ogBill = tid => rookieBill(tid), ogNames = () => olHands().filter(t => OL.who(t)).map(t => esc(OL.who(t).name));
olMore = () => olOffOn() ? [['gm', L.stage === 'draft' ? 'Draft' : /^fa/.test(L.stage) ? 'Free agents' : 'Offseason']] : [];
olBossText = () => { if (L.phase !== 'off') return 'Simming moves the league forward for everybody.'; const n = ogNames(); return !olOffOn() ? 'The computer signs the undrafted players and gets every roster ready.' : (n.length ? `Doing their own offseason: ${n.join(', ')}. Give them time before you move on.` : 'Nobody does their own offseason yet, so the computer does it for every team.') + ' Trades stay open between steps.'; };
function ogHandPanel(link) {
  const on = olHand(OL.tid), n = olExpiring(OL.tid).length, b = ogBids().length, s = L.stage, say = !on ? 'The computer does your new contracts, free agency and draft picks. Take over to do them yourself.' : ['tag', 'resign'].includes(s) ? n ? `${n} of your players ${n > 1 ? 'have' : 'has'} no contract for next season. Whoever you do not re-sign can leave.` : 'All your players have a contract.' : /^fa/.test(s) ? `Round ${s[2]} of 3. You have ${b} offer${b === 1 ? '' : 's'} out.` : s === 'draft' ? olDrafting() ? 'The draft is on.' : L.oldraft === L.year ? 'The draft is over.' : oaOn() ? oaLine() : 'The draft starts when the commissioner opens it.' : 'You do your own offseason. New contracts come after the scouting step.';
  return polPanel('Your offseason', `<p>${say}</p><div class="v2row">${on ? (link ? polBtn('oltab|gm', { draft: 'Open the draft', tag: 'Your contracts', resign: 'Your contracts' }[s] || (/^fa/.test(s) ? 'Find free agents' : 'Open'), 'v2primary') : '') + polBtn('oghand|0', 'Let the computer do it') : polBtn('oghand|1', 'I’ll do it myself', 'v2primary')}</div>`);
}
const ogMoney = () => polPanel('Your cap', polRow('Cap space', money(capRoom(OL.tid))) + (ogBill(OL.tid) ? polRow('Your draft picks will cost', money(ogBill(OL.tid))) : '') + polRow('Players', `${roster(OL.tid).filter(p => p.con?.yrs !== 0).length} / ${ROSTER}`) + '<p class="v2muted">If you are over the cap when the season starts, the computer releases some players. If you have too many, you can cut until your first game.</p>');
const ogOwn = () => polPanel('Your players', roster(OL.tid).filter(p => p.con?.yrs !== 0).sort(olByPos).map(p => olRow(p, polBtn('ogcut|' + p.id, 'Release'))).join(''));
const ogFilter = () => { const u = ogUI(); return polTabs([['All', 'All'], ...POS.map(k => [k, k])], u.pos, 'ogpos') + `<div class="fd-tools"><input id="ogq" type="search" placeholder="Search by name" aria-label="Search by name" value="${esc(u.q)}"></div>`; }, ogFits = p => { const u = ogUI(), q = u.q.trim().toLowerCase(); return (u.pos === 'All' || p.pos === u.pos) && (!q || full(p).toLowerCase().includes(q)); };
const ogReach = p => { const [a, b] = gradeShown(p).map(v => ovrOf(v)); return a === b ? `Could reach ${a}` : `Could reach ${a} to ${b}`; };
function ogList() {
  const need = new Set((NEED.key = '', needsOf(OL.tid)));
  if (L.stage === 'draft') { const r = lgRank(), up = olDrafting() && onClock().own === OL.tid && olHand(OL.tid); return prospects().filter(ogFits).sort((a, b) => r[a.id] - r[b.id]).slice(0, 60).map(p => `<div class="fd-row"><button class="fd-id" data-a="ogcard|${p.id}">${face(p)}<span><b>${esc(full(p))}</b><small>${fdPos(p)} Age ${p.age} · ${esc(college(p).n)}${need.has(p.pos) ? ' · <i class="fd-need">Need</i>' : ''}</small><small>${ogReach(p)}</small></span></button><strong>${polOverall(p)}<small>Rank ${r[p.id]}</small></strong>${up ? polBtn('ogpick|' + p.id, 'Draft', 'v2primary') : ''}</div>`).join('') || '<p>Nobody matches.</p>'; }
  const w = +L.stage[2], on = olHand(OL.tid); return faPool().filter(p => waveOf(p) <= w && healthy(p) && ogFits(p)).slice(0, 50).map(p => { const a = olAs(OL.tid, () => askFor(p, OL.tid)), n = p.bids ? liveBids(p).length : 0, b = ogBid(p.id); return `<div class="fd-row"><button class="fd-id" data-a="olcard|${p.id}">${face(p)}<span><b>${esc(full(p))}</b><small>${fdPos(p)} Age ${p.age} · Wants ${money(a.sal)}, ${a.yrs} yr${need.has(p.pos) ? ' · <i class="fd-need">Need</i>' : ''}</small><small>${b ? `<i class="ol-new">You offer ${money(b.sal)}, ${b.yrs} yr</i> · ` : ''}${n ? `${n} computer team${n > 1 ? 's' : ''} interested` : 'No computer team interested'}</small></span></button><strong>${polOverall(p)}<small>${p.age > 27 ? 'At peak' : upside(p) + ' upside'}</small></strong>${on ? polBtn('ogoffer|' + p.id, b ? 'Change' : 'Offer', b ? 'selected' : '') : ''}</div>`; }).join('') || '<p>Nobody matches.</p>';
}
function ogDraft() {
  const k = onClock(), live = olDrafting(), me1 = live && k.own === OL.tid && olHand(OL.tid), names = ogNames(), mine = olPicks(OL.tid).filter(x => x.y === L.year + 1), at = x => L.draft.list.indexOf(x.id), got = L.draft.log.filter(x => x.t === OL.tid), next = live ? L.draft.list.slice(L.draft.i, L.draft.i + 8).map(id => L.picks.find(x => x.id === id)) : [];
  const top = live ? polPanel(`Round ${k.r}, pick ${L.draft.i + 1}`, `<p class="og-up ${me1 ? 'me' : ''}"><span>${helmet(T(k.own), 44)} ${me1 ? 'You are on the clock' : esc(tname(k.own)) + olTag(k.own)}</span><b id="og-clock">${ogLeft()}</b></p><p class="v2muted">${me1 ? 'When the time is up, the computer picks for you.' : 'The computer teams pick right away.'}</p><div class="v2row">${polBtn('dnopen', 'Watch draft night', 'v2primary')}</div><div class="og-next">${next.slice(1).map(x => `<span title="${esc(tname(x.own))}">${helmet(T(x.own), 24)}<small>${at(x) + 1}</small></span>`).join('')}</div>`) :
    L.oldraft === L.year ? polPanel('The draft is over', `<p>${OL.info.boss ? 'Move on when everybody is ready.' : 'The commissioner moves the league on.'}</p><div class="v2row">${polBtn('dnopen', 'Watch draft night', 'v2primary')}</div>`) :
      polPanel(`${L.year + 1} draft`, `<p>${names.length ? `Picking for themselves: ${names.join(', ')}.` : 'Nobody picks for themselves yet.'} The computer picks for every other team. ${OG.CLOCK} seconds for each pick.</p>` + (OL.info.boss ? `<div class="v2row">${polBtn('ogstart', 'Start the draft', 'v2primary')}</div><p class="v2muted">Start when everybody is here. Two missed picks in a row and the computer takes over for them.</p>` : `<p class="v2muted">${oaOn() ? oaLine() : 'The commissioner starts it.'} Keep this page open.</p>`));
  return '<div class="ol-cols og-draft"><div>' + top + polPanel('Players', ogFilter() + `<div id="oglist">${ogList()}</div>`) + '</div><div>' + (L.oldraft === L.year && !live ? '' : ogHandPanel()) + polPanel('Your picks', got.map(x => polRow(`${x.n}. ${esc(x.nm)}`, x.pos)).reverse().join('') + mine.sort((a, b) => at(a) - at(b)).map(x => polRow(`Round ${x.r}, pick ${at(x) + 1}`, x.o === OL.tid ? 'Still to come' : 'From ' + esc(T(x.o).ab))).join('') || '<p>None.</p>') + polPanel('Picked', L.draft.log.slice(0, 40).map(x => `<div class="og-pick"><em>${x.n}</em>${helmet(T(x.t), 24)}<b>${esc(x.nm)}</b><small>${x.pos}</small>${olTag(x.t)}</div>`).join('') || '<p>Nobody yet.</p>') + ogMoney() + '</div></div>';
}
function ogPage() {
  if (L.stage === 'draft') return ogDraft(); const on = olHand(OL.tid), fa = /^fa/.test(L.stage), res = L.olfa?.y === L.year && (fa || L.stage === 'draft') ? L.olfa.r[OL.tid] : null, ex = olExpiring(OL.tid), later = fa ? faPool().filter(p => waveOf(p) > +L.stage[2]).length : 0, tag = ['tag', 'resign'].includes(L.stage), bids = ogBids();
  const left = fa ? polPanel(`Round ${L.stage[2]} of 3`, `<p>Send offers now. When the commissioner moves on, every player takes the offer he likes best. The best players choose first. Nobody sees your offers.${later ? ` ${later} more players decide in a later round.` : ''}</p>` + (on ? '' : '<p class="fd-why">The computer makes your offers. Take over to make your own.</p>') + ogFilter() + `<div id="oglist">${ogList()}</div>`) :
    tag ? polPanel('Your players without a contract', ex.map(p => { const w = olAs(OL.tid, () => askFor(p, OL.tid)); return olRow(p, on ? polBtn('ogkeep|' + p.id, 'Re-sign', 'v2primary') : '').replace(fdDeal(p), `Wants ${money(w.sal)}, ${w.yrs} yr`); }).join('') || '<p>None. Everybody is signed for next season.</p>') : polPanel('What comes when', '<p>After the scouting step you decide who gets a new contract. Then come three rounds of free agency, and then the draft.</p>');
  return '<div class="ol-cols"><div>' + (res?.length ? polPanel(`Your offers in round ${L.olfa.w}`, res.map(([n, pos, ok, x]) => `<div class="v2newsrow"><small>${pos}</small><p><b class="${ok ? 'ol-new' : ''}">${esc(n)}</b>. ${esc(x)}</p></div>`).join('')) : '') + left + '</div><div>' + ogHandPanel() + (fa && on ? polPanel('Offers you have out', bids.map(b => olRow(P(b.p), polBtn('ogoffer|' + b.p, 'Change'))).join('') + (bids.length ? polRow('In all', money(sum(bids, b => b.sal))) + '<p class="v2muted">You can offer more than you have. Once your room is gone, the rest no longer count.</p>' : '<p>None.</p>')) : '') + ogMoney() + (on ? ogOwn() : '') + '</div></div>';
}
olBodies.gm = ogPage;

// ---- an offer ----
function ogOffer() {
  const d = ogUI().deal, p = P(d.id), a = olAs(OL.tid, () => askFor(p, OL.tid)), o = offerW(olLikes(p, OL.tid, d)), no = olCan.bid(p, OL.tid, d), step = (n, t) => polBtn('ogsal|' + n, t);
  modal(`<div class="fd-card">${face(p)}<div><h2>${esc(full(p))}</h2><p>${spotName(p)} · Age ${p.age} · ${polOverall(p)} overall</p></div></div>` + polRow('He wants', `${money(a.sal)} a year, ${a.yrs} yr`) + polRow('You have room for', money(Math.max(0, olRoomFor(p, OL.tid)))) + polRow('Computer teams interested', p.bids ? liveBids(p).length : 0) +
    `<div class="v2row og-yrs">${[1, 2, 3, 4, 5].map(y => polBtn('ogyrs|' + y, `${y} yr`, y === d.yrs ? 'selected' : '')).join('')}</div><div class="og-sal">${step(-1, '−1')}${step(-.1, '−.1')}<b>${money(d.sal)}</b>${step(.1, '+.1')}${step(1, '+1')}</div>` + polRow('Your offer', `<i class="${o[1]}">${o[0]}</i>`) + (no ? `<p class="fd-why">${esc(no)}</p>` : '') +
    `<div class="v2row">${polBtn('close', 'Back')}${ogBid(p.id) ? polBtn('ogdrop|' + p.id, 'Withdraw') : ''}${polBtn('ogsend', 'Send offer', 'v2primary' + (no ? ' ol-off' : ''))}</div>`);
}
const ogDo = (say, no, x) => OL.act(say, () => { const t = no?.(); if (t) { nope(t); return false; } return OL.rpc('league_gm', { p_id: OL.id, p_do: x, p_rev: OL.info.rev, p_move: OL.last }); }), ogReady = () => OL.open() && !OL.busy;
Object.assign(ACT, {
  oghand(v) { if (ogReady()) ogDo('One moment…', () => olOffOn() ? '' : 'The offseason has moved on.', { t: 'hand', on: +v }).then(r => r && toast(+v ? 'It is all yours now.' : 'The computer does it for you.')); },
  ogpos(k) { ogUI().pos = k; olDraw(); }, ogcard(id) { const p = P(+id); if (!p || !ogReady()) return; const c = college(p), up = olDrafting() && onClock().own === OL.tid && olHand(OL.tid); modal(`<div class="fd-card">${face(p)}<div><h2>${esc(full(p))}</h2><p>${spotName(p)} · Age ${p.age} · ${esc(c.n)}</p></div></div>` + polRow('Overall', polOverall(p)) + polRow('Potential', ogReach(p)) + polRow('League rank', lgRank()[p.id] || '') + polRow('Last college season', esc(c.line)) + `<div class="fd-atts">${Object.keys(WEIGHT[p.pos]).map(k => `<span>${ATTR[k]} <b>${p.att[k].toFixed(1)}</b></span>`).join('')}</div><div class="v2row">${polBtn('close', 'Back')}${up ? polBtn('ogpick|' + p.id, 'Draft him', 'v2primary') : ''}</div>`); },
  ogkeep(id) { const p = P(+id); if (!p || !ogReady()) return; const room = olRoomFor(p, OL.tid); modal(`<h2>Re-sign ${esc(full(p))}?</h2><p>${spotName(p)} · Age ${p.age} · ${polOverall(p)} overall. You have ${money(Math.max(0, room))} for him.</p><div class="v2row">${[1, 2, 3, 4, 5].map(y => { const s = olPrice(p, OL.tid, y); return polBtn(`ogkeepgo|${p.id}|${y}`, `${y} yr<br>${money(s)}`, s > room + .01 ? 'ol-off' : ''); }).join('')}</div><p class="v2muted">Salary for each year.</p><div class="v2row">${polBtn('close', 'Back')}</div>`); },
  async ogkeepgo(id, y) { const p = P(+id), no = () => olCan.keep(P(+id), OL.tid, +y); if (!ogReady()) return; if (no()) return nope(no()); closeModal(); if (await ogDo('Signing him…', no, { t: 'keep', p: +id, y: +y })) toast(`${full(p)} stays.`); },
  ogcut(id) { const p = P(+id); if (!p || !ogReady()) return; const dead = olAs(OL.tid, () => ttDeadEligible(p)) ? p.con.sal * .5 : 0; olSure(`Release ${esc(full(p))}?`, `He becomes a free agent.${dead ? ` ${money(dead)} of his salary still counts against your cap next season.` : ''}`, 'ogcutgo|' + id, 'Release'); },
  async ogcutgo(id) { const p = P(+id); closeModal(); if (ogReady() && await ogDo('Releasing him…', () => olCan.cut(P(+id), OL.tid), { t: 'cut', p: +id })) toast(`${full(p)} is released.`); },
  ogoffer(id) { const p = P(+id); if (!p || !ogReady()) return; const b = ogBid(+id), a = olAs(OL.tid, () => askFor(p, OL.tid)); ogUI().deal = { id: +id, yrs: b?.yrs || a.yrs, sal: b?.sal || olPrice(p, OL.tid, a.yrs) }; ogOffer(); },
  ogyrs(y) { const d = ogUI().deal; if (P(d.id)) { d.yrs = +y; d.sal = olPrice(P(d.id), OL.tid, d.yrs); ogOffer(); } }, ogsal(n) { const d = ogUI().deal, p = P(d.id); if (p) { d.sal = Math.round(clamp(d.sal + +n, 1.5, MAX_SAL[p.pos]) * 10) / 10; ogOffer(); } },
  async ogsend() { const d = { ...ogUI().deal }, p = P(d.id), no = () => olCan.bid(P(d.id), OL.tid, d) || (olHand(OL.tid) ? '' : 'The computer does your offseason now.'); if (!ogReady()) return; if (no()) return nope(no()); closeModal(); if (await OL.act('Sending your offer…', () => { if (no()) { nope(no()); return false; } return OL.rpc('league_bid', { p_id: OL.id, p_player: d.id, p_sal: d.sal, p_yrs: d.yrs, p_rev: OL.info.rev }); })) toast(`${full(p)} has your offer.`); },
  async ogdrop(id) { closeModal(); if (ogReady() && await OL.act('Withdrawing…', () => OL.rpc('league_bid', { p_id: OL.id, p_player: +id, p_sal: null, p_yrs: null, p_rev: OL.info.rev }))) toast('Offer withdrawn.'); },
  ogstart() { if (ogReady()) ogDo('Starting the draft…', () => L.stage === 'draft' && L.oldraft !== L.year ? '' : 'The draft has started already.', { t: 'start' }); },
  async ogpick(id) { const p = P(+id), no = () => olCan.pick(P(+id), OL.tid), r = p && L.draft && onClock(); if (!ogReady() || !p) return; if (no()) return nope(no()); closeModal(); if (await ogDo('Making your pick…', () => no() || (onClock().id === r.id ? '' : 'That pick is over.'), { t: 'pick', p: +id })) { SND.play('trade'); toast(`You drafted ${full(p)}.`); } },
});
{ const old = ACT.olsim; ACT.olsim = function (k) {
  if (!OL.busy && OL.open() && olOffOn() && OL_RUNS[k] && olHands().some(t => OL.who(t))) { const x = L.stage === 'draft' && L.oldraft !== L.year ? 'The draft has not started. If you move on now, the computer makes every pick.' : olDrafting() ? 'The draft is still going. If you move on now, the computer makes the rest of the picks.' : k !== 'stage' && L.stage !== 'draft' ? `${ogNames().join(', ')} would miss the steps in between.` : ''; if (x) return modal(`<h2>${esc(OL_RUNS[k].n())}?</h2><p>${x} This cannot be undone.</p><div class="v2row">${polBtn('close', 'Cancel', 'v2primary')}${polBtn('olsimgo|' + k, 'Move on')}</div>`); }
  return old.call(this, k);
}; }
document.addEventListener('input', e => { if (e.target.id === 'ogq' && OL.open()) { ogUI().q = e.target.value; $('#oglist').innerHTML = ogList(); } });

// ==== the clock ====
const ogSecs = () => OG.CLOCK - (OL.info?.clock ?? 0) - (Date.now() - OL.at) / 1000, ogLeft = () => { const s = Math.max(0, Math.ceil(ogSecs())); return `0:${String(Math.min(59, s)).padStart(2, '0')}`; };
OG.tick = async function () {
  if (!OL.open() || document.hidden || !olDrafting()) return; const k = onClock(), at = L.year + '.' + L.draft.i, e = $('#og-clock'), mine = k.own === OL.tid; if (e) e.textContent = ogLeft();
  if (!olHand(k.own)) return; this.seen = this.seen.at === at ? this.seen : { at, t: Date.now() };
  if (mine && this.told !== at) { this.told = at; SND.play('trade'); toast('You are on the clock.'); if (olUI().page !== 'gm') olDraw(); }
  if (OL.busy || this.busy) return; const late = ogSecs() < -1 && (!mine || Date.now() - this.seen.t > this.CLOCK * 1000); // coming back to the page gives you your full minute
  if (late && Date.now() - (this.tried || 0) > 4000) {
    this.tried = Date.now(); this.busy = 1; try { await OL.turn(async () => { if (OL.busy || !OL.open()) return; await OL.rpc('league_gm', { p_id: OL.id, p_do: { t: 'skip' }, p_rev: OL.info.rev, p_move: OL.last }); await OL.pull(); }); if (OL.open()) olDraw(); } catch (e) { OL.trouble(e); } finally { this.busy = 0; }
  } else if (Date.now() - OL.at > 3000) OL.check();
};
if (OL.on()) setInterval(() => OG.tick(), 1000);
