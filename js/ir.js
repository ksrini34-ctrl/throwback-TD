// Injured reserve and "injured players cannot be traded".
//  - IR_MAX spots a team, next to the 24 active players and the 5 reserves. Whoever goes there sits out at least IR_GAMES games of his team
//    (a bye does not count) and stays until the team brings him back. Real players who are out for the season take a spot as well; some real
//    teams start 2026 with more than five, and they keep them, but nobody else gets in before there is room.
//  - Computer teams use it for everybody who is out four weeks or longer. A team run by a person is left alone.
//  - Not in college. An online league has both rules once L.irl is set: made or simmed in 3.8.0 or later, or brought up to date (js/olboss.js).
//  - p.ir is the season, p.irg the games still to sit out. onIR and irYear are in js/nflout.js. God mode and the commissioner may trade anybody.
const IR_MAX = 5, IR_GAMES = 4;
const irRules = () => !!L && !L.college && (!L.online || !!L.irl);

// ==== trades ====
const noTrade = a => irRules() && !!a && !isPick(a) && (!!a.inj || onIR(a)), noTradeSay = p => `${nm(p)} is ${p.inj ? 'hurt' : 'on injured reserve'}. Injured players cannot be traded.`;
const tradeIds = tid => myAssets(tid).filter(id => !noTrade(asset(id)));

// ==== the rules. irNo, irBackNo: why it is not possible, or nothing ====
const irFull = () => `Injured reserve is full. It holds ${IR_MAX}.`, irOpen = () => irRules() && ['pre', 'reg', 'post'].includes(L.phase);
const irSay = p => irYear(p) ? `${full(p)} is out for the rest of the season.` : p.irg > 0 ? `${full(p)} has to stay on injured reserve for ${plural(p.irg, 'more game')}.` : `${full(p)} is on injured reserve. Bring him back first.`;
const irNo = p => !irOpen() ? 'Injured reserve opens with the season.' : onIR(p) ? `${full(p)} is on injured reserve already.` : !p.inj ? 'Only an injured player can go on injured reserve.' : irN(p.tid) >= IR_MAX ? irFull() : '';
const irBackNo = p => !onIR(p) ? `${full(p)} is not on injured reserve.` : irYear(p) || p.irg > 0 ? irSay(p) : '';
const irLine = p => irYear(p) ? 'Out for the rest of the season.' : `${p.inj ? `${foCaps(p.inj.n)}, ${wks(p.inj.w)} left.` : 'Healthy again.'} ${p.irg > 0 ? `He has to stay ${plural(p.irg, 'more game')}.` : 'He can come back now.'}`;
const irReady = tid => roster(tid).filter(p => p.irg !== undefined && !p.inj && !irBackNo(p));
function irPut(p, played = 0) { // played: this week's game is over already, so it does not count
  p.ir = L.year; p.irg = IR_GAMES + played; p.inj.play = 0; p.res = true; p.blk = false; delete p.olb; delete p.irn; if (p.rest) p.rest = 0; NEED.key = '';
}
function irBack(p) { delete p.ir; delete p.irg; delete p.irn; p.res = false; p.res = activeN(p.tid, p.pos) > LIMIT[p.pos]; NEED.key = ''; }
{ const old = release; release = function (p) { if (p.irg !== undefined) { delete p.irg; delete p.ir; delete p.irn; } return old(p); }; }

// ==== every week (from weekly() in js/league.js) ====
function irWeek() { // one game less for everybody on it whose team played
  if (!irRules()) return; const now = new Set(((L.phase === 'reg' ? L.sched[L.week] : L.phase === 'post' ? L.bracket : null) || []).flatMap(g => g.h === g.a ? [] : [g.h, g.a]));
  for (const p of Object.values(L.pl)) if (p.irg > 0 && onIR(p) && now.has(p.tid)) p.irg--;
}
function irTeams() {
  if (!irOpen()) return;
  for (const t of L.teams) {
    if (L.online ? OL.who(t.id) : isMine(t.id)) { if (!L.online) for (const p of irReady(t.id)) if (!p.irn) { p.irn = 1; news(`${full(p)} can come off injured reserve.`, { p: p.id }); } continue; }
    if (L.phase === 'post' && !L.alive?.flat().includes(t.id)) continue; // their season is over, nobody looks after that roster now
    for (const p of irReady(t.id)) irBack(p);
    for (const p of roster(t.id).filter(p => p.inj?.w >= IR_GAMES && !p.career && !p.nflExtra && !p.nflPractice).sort((a, b) => raw(b) - raw(a))) if (!irNo(p)) irPut(p);
  }
}

// ==== your own franchise ====
const irRedo = p => redo($('#modal').hidden ? undefined : p); // from a list you stay on the list
function irPutMine(p) { // the best healthy reserve at his position takes the spot
  irPut(p); const up = roster(p.tid).filter(q => q.pos === p.pos && q.res && healthy(q)).sort((a, b) => raw(b) - raw(a))[0]; if (up && activeN(p.tid, p.pos) < LIMIT[p.pos]) up.res = false; return up && !up.res ? up : null;
}
const irRoom = p => activeN(p.tid, p.pos) < LIMIT[p.pos] || benchN(p.tid) < MAX_RESERVE || mayGoOver() ? '' : 'No open spot for him. Clear an active or reserve spot first.';
Object.assign(ACT, {
  ir(id) { const p = P(+id), e = p && inMe(p) ? irNo(p) : 'He is not on your team.'; if (e) return nope(e); const up = irPutMine(p); irRedo(p); toast(`${full(p)} is on injured reserve for at least ${IR_GAMES} games.${up ? ` ${nm(up)} takes his spot.` : ''}`); },
  irout(id) { const p = P(+id), e = p && inMe(p) ? irBackNo(p) || irRoom(p) : 'He is not on your team.'; if (e) return nope(e); irBack(p); irRedo(p); toast(`${full(p)} is back ${p.res ? 'in your reserve' : 'on the active roster'}.${overT(overBy(p.tid), 1)}`); },
});
const irBtns = p => irYear(p) || !irRules() ? [] : onIR(p) ? irBackNo(p) ? [] : [btn('irout|' + p.id, 'Bring him back', 'go')] : irNo(p) ? [] : [btn('ir|' + p.id, 'Put on IR')];
function irPage(w, h) { // the IR tab of the roster page
  const r = roster(me()), on = r.filter(onIR).sort((a, b) => (a.irg ?? 99) - (b.irg ?? 99)), hurt = r.filter(p => p.inj && !onIR(p)).sort((a, b) => b.inj.w - a.inj.w); UI.list = [...on, ...hurt].map(p => p.id);
  const sm = b => b.replace(/class="/, 'class="sm '), row = (p, x) => pn('', `<div class="med">${pcard(p, { foot: x ? irYear(p) ? 'Out for year' : p.irg > 0 ? p.irg + ' to go' : 'Can return' : `Out ${p.inj.w}w` })}<div class="grow"><b>${esc(full(p))}</b><p>${x ? irLine(p) : `${foCaps(p.inj.n)}, ${wks(p.inj.w)} left.${p.inj.play ? ' Plays hurt.' : ''}`}</p><div class="row nw">${irBtns(p).map(sm).join('')}</div></div></div>`);
  const free = Math.max(0, IR_MAX - on.length);
  return scroller('irl', h, `<p class="dim ctr">${on.length} of ${IR_MAX} spots used. They do not count toward your reserves. Whoever goes on injured reserve stays for at least ${IR_GAMES} games.</p>${on.length ? `<div class="two">${on.map(p => row(p, 1)).join('')}</div>` : '<p class="none">Nobody is on injured reserve.</p>'}${hurt.length ? `<h3 class="ctr">${free && irOpen() ? 'Hurt, and could go there' : 'Hurt'}</h3><div class="two">${hurt.map(p => row(p)).join('')}</div>` : ''}`);
}
// The autopilot, where it looks after the reserves.
DO.ir = { ok: id => { const p = P(id); return !!p && inMe(p) && !irNo(p); }, go: id => { irPutMine(P(id)); return true; } };
DO.irout = { ok: id => { const p = P(id); return !!p && inMe(p) && !irBackNo(p) && canAdd(p); }, go: id => { irBack(P(id)); return true; } };
{ const old = Auto.aRes; Auto.aRes = function (...a) {
  if (irOpen()) {
    for (const p of irReady(me())) if (canAdd(p)) this.mv('aRes', 'irout', [p.id], `Bring ${full(p)} back from injured reserve`, `${full(p)} is back from injured reserve.`, 'He is healthy again');
    for (const p of roster(me()).filter(p => p.inj?.w >= IR_GAMES && !p.inj.play).sort((a, b) => b.inj.w - a.inj.w)) if (!irNo(p)) this.mv('aRes', 'ir', [p.id], `Put ${full(p)} on injured reserve`, `${full(p)} is on injured reserve.`, `${foCaps(p.inj.n)}, ${wks(p.inj.w)}`);
  }
  return old.apply(this, a);
}; }
// Nobody who is hurt gets onto the trade table.
{ const old = ACT.tr; ACT.tr = function (k, id) { const p = P(+id); return id[0] !== 'k' && !UI.tr[k].includes(+id) && noTrade(p) && !god('trade') ? nope(noTradeSay(p)) : old.call(this, k, id); }; }
{ const old = ACT.want; ACT.want = function (id) { const p = P(+id); return noTrade(p) && !god('trade') ? nope(noTradeSay(p)) : old.call(this, id); }; }
{ const old = ACT.findfor; ACT.findfor = function (id) { const p = P(+id); return noTrade(p) ? nope(noTradeSay(p)) : old.call(this, id); }; }

// ==== online leagues ====
{ const old = olMake; olMake = function (...a) { const r = old(...a); L.irl = 1; L.rt = 313; return r; }; }
{ const old = olSim; olSim = async function (...a) { L.irl = 1; return old(...a); }; }
{ const old = olProblem; olProblem = function (a, b, give, get) { const e = old(a, b, give, get); if (e) return e; const p = [...give, ...get].map(asset).find(noTrade); return p ? noTradeSay(p) : ''; }; }
{ const old = ACT.oladd; ACT.oladd = function (k, id) { const p = P(+id); return id[0] !== 'k' && noTrade(p) && !olDeal()[k]?.includes(p.id) ? nope(noTradeSay(p)) : old.call(this, k, id); }; }
{ const old = ACT.olput; ACT.olput = function (id) { const p = P(+id); return noTrade(p) ? nope(noTradeSay(p)) : old.call(this, id); }; }
// Two moves for the manager of a team, through league_manage: { t: 'ir', p, on: 1 or 0 }.
OM.no.ir = (a, g, p) => omOwn(p, a) || (!irRules() ? 'The league is being brought up to date. Try again in a moment.' : g.on ? irNo(p) : irBackNo(p));
OM.do.ir = (a, g, p) => { if (g.on) { const x = olWeek().find(x => (x.h === a || x.a === a) && x.h !== x.a); irPut(p, x && L.olres?.[olSlot(x)] ? 1 : 0); } else irBack(p); omSync(a); if (T(a).ord) delete T(a).ord; };
{ const old = OM.no.hurt; OM.no.hurt = (a, g, p) => old(a, g, p) || (onIR(p) ? 'He is on injured reserve.' : ''); }
{ const old = OM.no.blk; OM.no.blk = (a, g, p) => old(a, g, p) || (noTrade(p) && p.olb !== a ? noTradeSay(p) : ''); }
const irOlBtns = p => irYear(p) || !irRules() ? [] : onIR(p) ? irBackNo(p) ? [] : [btn(`omir|${p.id}|0`, 'Bring him back', 'go')] : irNo(p) ? [] : [btn(`omir|${p.id}|1`, 'Put on IR')];
ACT.omir = async function (id, on) { const p = P(+id); if (!p || !OL.open()) return; closeModal(); await omDo('One moment…', { t: 'ir', p: p.id, on: +on }, +on ? `${full(p)} is on injured reserve for at least ${IR_GAMES} games.` : `${full(p)} is back from injured reserve.`); };
{ const old = ohWaits; ohWaits = function () { const out = old(); if (irRules()) for (const p of irReady(OL.tid)) out.unshift([`${esc(full(p))} is healthy and can come off injured reserve.`, 'run', 'My team']); return out; }; }
