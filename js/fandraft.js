// Fantasy draft: a new NFL franchise can empty all 32 rosters into one pool and draft them again in snake order.
// Players bring the contract they have, so a cheap star is worth more than an expensive one, and every pick has to leave enough
// cap room for the picks still to come. While the draft is on, L.fd holds it and this page takes the place of the franchise.
// L.fd: { order: the teams in round 1, i: picks made, r: rounds, log: player ids in the order they went, done: 1 on the results page }
const FD_POOL = -3, FD_MIN = 1.5; // the pool has its own team number, so nobody in it counts as a free agent
const fdOn = () => !!L?.fd, fdTotal = () => L.fd.r * 32, fdRound = i => Math.floor(i / 32) + 1;
// f.ov: picks the commissioner swapped. Otherwise snake order.
const fdSlot = (f, i) => f.ov?.[i] ?? f.order[Math.floor(i / 32) % 2 ? 31 - i % 32 : i % 32], fdTeam = i => fdSlot(L.fd, i);

// ---- what a player is worth in this draft ----
// The next four years, measured against the last starter the league has at his position, times how much the position matters.
function fdWorth(p) { return sum(outYears(p).map((s, i) => playW(s) * YEARW[i] * clamp(1 - Math.max(0, p.age + i - DECLINE[p.pos] - 1) * .16, .1, 1)), x => x); }
let FDS = null;
function fdState() {
  if (FDS && FDS.L === L && FDS.i === L.fd.i) return FDS;
  const S = FDS = { L, i: L.fd.i, pool: [], v: {}, have: L.teams.map(() => Object.fromEntries(POS.map(k => [k, 0]))), n: Array(32).fill(0), pay: Array(32).fill(0), left: {}, need: {} }, all = Object.fromEntries(POS.map(k => [k, []]));
  for (const p of Object.values(L.pl)) {
    const drafted = p.tid >= 0; if (!drafted && p.tid !== FD_POOL) continue;
    S.v[p.id] = fdWorth(p); all[p.pos].push(S.v[p.id]);
    if (drafted) { S.have[p.tid][p.pos]++; S.n[p.tid]++; S.pay[p.tid] += p.con.sal; } else S.pool.push(p);
  }
  for (const k of POS) { const a = all[k].sort((x, y) => y - x), last = a[Math.min(a.length, LIMIT[k] * 32) - 1] || 0; S.left[k] = 0; S.need[k] = sum(S.have, h => Math.max(0, LIMIT[k] - h[k])); all[k] = last; }
  for (const p of Object.values(L.pl)) if (S.v[p.id] !== undefined) S.v[p.id] = (S.v[p.id] - all[p.pos]) * posW(p) * (p.pos === 'QB' ? 1.35 : 1) + clamp((market(p) - p.con.sal) * (L.realRoster ? .3 : .5), -8, 6); // the rosters of real teams leave far more cap room
  for (const p of S.pool) S.left[p.pos]++;
  return S;
}
const fdOpen = (S, tid) => sum(POS, k => Math.max(0, LIMIT[k] - S.have[tid][k]));
// The most a team can pay now and still give every later pick the minimum.
const fdMax = (S, tid) => CAP - S.pay[tid] - FD_MIN * (L.fd.r - S.n[tid] - 1);
// Why a team cannot take him. Everyone has to be able to fill all 24 starting spots in the end.
function fdBlock(p, tid, S = fdState()) {
  const h = S.have[tid], left = L.fd.r - S.n[tid], open = fdOpen(S, tid);
  if (h[p.pos] >= LIMIT[p.pos]) {
    if (left <= open) return `You need ${left === 1 ? 'your last pick' : `your last ${left} picks`} for open starting spots.`;
    if (S.left[p.pos] <= S.need[p.pos]) return `Every ${p.pos} left is needed by a team without one.`;
  }
  return p.con.sal > fdMax(S, tid) + .001 ? `He makes ${money(p.con.sal)}. The most you can pay with this pick is ${money(fdMax(S, tid))}.` : '';
}
// Everyone a team can take. When nobody it needs fits under the cap, the cheapest of them take a pay cut (cut: 1).
function fdChoices(tid, S = fdState()) {
  const ok = S.pool.filter(p => !fdBlock(p, tid, S)); if (ok.length) return { ok, cut: 0 };
  const max = fdMax(S, tid); return { ok: S.pool.filter(p => { const was = p.con; p.con = { ...was, sal: 0 }; const no = fdBlock(p, tid, S); p.con = was; return !no; }).sort((a, b) => a.con.sal - b.con.sal).slice(0, 5), cut: max };
}
// The same score ranks the list for you and picks for everyone else: starters first, then a bench that covers every position.
function fdScore(p, tid, S) {
  const h = S.have[tid], v = S.v[p.id], over = h[p.pos] - LIMIT[p.pos]; if (over < 0) return v - (p.pos === 'K' && S.n[tid] < L.fd.r * .6 ? 40 : 0);
  if (p.pos === 'K' || p.pos === 'QB' && over) return v - 200; // nobody needs a second kicker or a third passer
  return (v > 0 ? v * (p.pos === 'QB' ? .12 : .4) : v) - 9 * (over + 1);
}

// ---- the picks ----
function fdTake(p) {
  const S = fdState(), i = L.fd.i, tid = fdTeam(i), c = fdChoices(tid, S); if (!c.ok.includes(p)) return false;
  if (L.fd.was) L.fd.was[i] = [p.lastTid, p.con.sal, p.morale]; // to take the pick back
  if (c.cut) p.con.sal = Math.floor(Math.min(p.con.sal, c.cut) * 10) / 10;
  p.tid = tid; p.lastTid = tid; p.morale = 72; L.fd.log.push(p.id); L.fd.i++;
  if (S.have[tid][p.pos]++ < LIMIT[p.pos]) S.need[p.pos]--; S.left[p.pos]--; S.n[tid]++; S.pay[tid] += p.con.sal; S.pool.splice(S.pool.indexOf(p), 1); S.i = L.fd.i;
  return true;
}
function fdAuto() { // the computer's pick for whoever is up. Sharper rivals misjudge players less. Your own picks are made without guessing.
  const S = fdState(), tid = fdTeam(L.fd.i), eye = tid === me() ? 0 : DIFF[L.gd].eye; let best = null, top = -1e9;
  for (const p of fdChoices(tid, S).ok) { const v = fdScore(p, tid, S) + (eye ? gauss(0, 3 + Math.abs(S.v[p.id]) * .05) * eye : 0); if (v > top) { top = v; best = p; } }
  fdTake(best);
}
function fdRun(mine = 0) { // everyone picks until you are up again, after making this many picks for you
  while (L.fd.i < fdTotal()) { if (fdTeam(L.fd.i) === me() && mine-- <= 0) return; fdAuto(); }
  if (!L.fd.done) fdClose();
}

// ---- start and finish ----
function fdStart(spot) {
  const ids = shuffle(L.teams.map(t => t.id).filter(id => id !== me())), at = spot >= 0 ? clamp(spot, 0, 31) : ri(0, 31);
  ids.splice(at, 0, me()); fdEmpty(ids); fdRun();
}
function fdEmpty(ids) { // every roster goes into the pool; ids: the order of round 1
  const all = Object.values(L.pl).filter(p => p.tid >= 0), pool = L.realRoster ? all : [...all, ...faPool()];
  for (const p of pool) { if (p.ir) { delete p.ir; delete p.irg; p.inj = null; } p.con ||= { sal: FD_MIN, yrs: 1 }; p.con.sal = Math.min(p.con.sal, MAX_SAL[p.pos] * 1.5); p.lastTid = p.tid; p.tid = FD_POOL; p.res = false; p.neg = null; p.nt = p.sg = p.sy = 0; p.blk = false; }
  for (const k of L.picks) k.own = k.o; delete L.ttPickSnapshot; delete L.ttConditional2027; // a fresh start for draft picks too
  L.links = []; L.inbox = []; L.promises = []; L.news = []; for (const t of L.teams) { delete t.ord; t.rb = { split: 65 }; }
  L.fd = { order: ids, i: 0, r: Math.min(ROSTER, Math.floor(pool.length / 32)), log: [] }; FDS = null;
}
function fdClose() { // all picks are in: undrafted players become free agents and every roster is set up for Week 1
  L.fd.done = 1; FDS = null;
  for (const p of Object.values(L.pl)) if (p.tid === FD_POOL) release(p);
  L.nflDepthYear = 0; if (L.nflOverrides) L.nflOverrides = {}; // real depth charts mean nothing on these rosters: the best man plays
  for (const t of L.teams) {
    tidyTeam(t.id); const used = new Set(); for (const p of roster(t.id).sort((a, b) => raw(b) - raw(a))) { let n = 0; while (used.has(p.num) && n++ < 80) p.num = n > 50 ? ri(1, 99) : jersey(p.pos); used.add(p.num); }
    if (L.realRoster) ttBackDefaults(t.id); linkFriends(t.id);
  }
  stockPool(3); fixNumbers(); markStart(); delete L.needM; setStages(1);
}
const fdRank = tid => { const r = teamRate(tid); return L.teams.filter(t => teamRate(t.id) > r).length + 1; };
function fdLeave() {
  const first = P(L.fd.log.find(id => P(id)?.tid === me())), top = P(L.fd.log[0]);
  L.fan = L.year; delete L.fd; FDS = null; UI.fd = null;
  news(`The fantasy draft is over. ${full(top)} went first overall, to ${tname(top.tid)}.`, { p: top.id, big: 1 }); if (first && first !== top) news(`${tname(me())} build around ${full(first)}.`, { p: first.id });
  preseasonStories();
}
{ const old = createLeague; createLeague = function (...a) { const r = old(...a); if (UI.fdSeed) { UI.fdSeed = 0; fdStart(UI.nw?.spot ?? -1); } return r; }; }
{ const old = ACT.begin; ACT.begin = () => { const s = UI.nw; UI.fdSeed = s?.fan && !s.today && !s.when && !s.chal ? 1 : 0; try { return old(); } finally { UI.fdSeed = 0; } }; }
{ const old = preseasonStories; preseasonStories = function () { if (!fdOn()) old(); }; }
{ const old = pendingMoment; pendingMoment = function () { return fdOn() ? '' : old(); }; }
{ const old = Tut.offer; Tut.offer = function () { if (!fdOn()) old.call(Tut); }; }

// ---- choosing it when you start a franchise ----
const FD_SPOTS = [[-1, 'Random'], [0, '1st'], [15, '16th'], [31, '32nd']];
{ const old = s231RosterPanel; s231RosterPanel = function (s = UI.nw) {
  return old(s) + polPanel('Fantasy draft', s231Choices('fdset|fan', [[0, 'Off'], [1, 'On']], +!!s?.fan) + `<p>${s?.fan ? 'Every roster is emptied and all 32 teams draft again in snake order. Players keep their contracts. You can hand any part of it to the computer.' : 'Teams keep the players they have.'}</p>` + (s?.fan ? s231Row('Your pick in round 1', '', s231Choices('fdset|spot', FD_SPOTS, s.spot ?? -1)) : ''));
}; }
ACT.fdset = s231Position((k, v) => { if (L || !['fan', 'spot'].includes(k)) return; UI.nw ||= { tid: 5, diff: 1, gd: 1, start: 1 }; UI.nw[k] = +v; if (UI.nw.fan) { UI.nw.today = false; UI.nw.when = 0; UI.nw.chal = 0; } s231Refresh(); });
{ const old = ACT.tt303start; ACT.tt303start = v => { if (+v === 1 && UI.nw) UI.nw.fan = 0; return old(v); }; } // Week 16 and a new draft do not go together
{ const old = ACT.tt303today; ACT.tt303today = () => { old(); if (UI.nw?.fan) { UI.nw.fan = 0; titleScreen(); } }; }
{ const old = ACT.nw; ACT.nw = (k, v) => { if ((k === 'when' || k === 'chal') && +v && UI.nw) UI.nw.fan = 0; return old(k, v); }; }
{ const old = setupPage; setupPage = function (s) {
  let h = old(s); if (!s.fan) return h;
  for (const k of ['start', 'when', 'chal']) h = h.replace(new RegExp('<div class="v2setting"><div><b>[^<]*</b><small>[^<]*</small></div><div class="v2row">(?:<button[^>]*data-a="nw\\|' + k + '\\|\\d+"[^>]*>[^<]*</button>)+</div></div>'), '');
  return h.replace(/(<h2>Game setup<\/h2>)/, '$1' + polRow('Fantasy draft', 'On · ' + (s.spot >= 0 ? FD_SPOTS.find(x => x[0] === s.spot)[1] + ' pick' : 'random pick')));
}; }

// ---- the draft page ----
const FD_TABS = [['players', 'Players'], ['mine', 'My team'], ['grid', 'Draft board'], ['rank', 'Grades'], ['picks', 'All picks'], ['teams', 'Other teams']];
const FD_SORTS = { best: ['Best for you', null], ovr: ['Overall', (a, b) => raw(b) - raw(a)], pot: ['Potential', (a, b) => b.pot - a.pot], age: ['Youngest', (a, b) => a.age - b.age || raw(b) - raw(a)], sal: ['Cheapest', (a, b) => a.con.sal - b.con.sal || raw(b) - raw(a)] };
const fdUI = () => UI.fd ||= { tab: 'players', pos: 'All', sort: 'best', q: '', n: 40, team: null, rd: 0 };
const fdDeal = p => `${money(p.con.sal)} · ${p.con.yrs} yr`, fdPos = p => `<b class="ps" style="background:${POS_COL[p.pos]}">${spotOf(p)}</b>`;
function fdRow(p, o = {}) {
  return `<div class="fd-row ${o.no ? 'off' : ''}" style="--pc:${POS_COL[p.pos]}"><button class="fd-id" data-a="fdcard|${p.id}">${face(p)}<span><b>${esc(full(p))}</b><small>${fdPos(p)} Age ${p.age} · ${p.con ? fdDeal(p) : 'Free agent'}${o.was ? ' · ' + o.was : ''}${o.need ? ' <i class="fd-need">Need</i>' : ''}</small></span></button><strong>${polOverall(p)}${o.at ? `<small>${o.at}</small>` : upBar(p)}</strong>${o.act === undefined ? '' : `<span class="fd-acts">${fdStar(p)}${o.act ? polBtn('fdpick|' + p.id, olfForcing() ? 'Give' : 'Draft', o.no ? '' : 'v2primary') : ''}</span>`}</div>`;
}
const fdTurn = () => !L.online || olfUp() || olfForcing(); // online you only pick when you are up, or the commissioner picks for somebody
const fdFor = () => olfForcing() ? fdTeam(L.fd.i) : me();
function fdList() {
  const u = fdUI(), S = fdState(), tid = fdFor(), c = fdChoices(tid, S), q = u.q.trim().toLowerCase(), h = S.have[tid], can = new Set(c.ok);
  let a = S.pool.filter(p => (u.pos === 'All' || (u.pos === 'Need' ? h[p.pos] < LIMIT[p.pos] : p.pos === u.pos)) && (!q || full(p).toLowerCase().includes(q)));
  const by = FD_SORTS[u.sort][1]; if (by) a.sort(by); else { const v = new Map(a.map(p => [p, fdScore(p, tid, S) - (can.has(p) ? 0 : 500)])); a.sort((x, y) => v.get(y) - v.get(x)); }
  return a.slice(0, u.n).map(p => fdRow(p, { act: fdTurn(), no: !can.has(p), need: h[p.pos] < LIMIT[p.pos], was: p.lastTid >= 0 ? T(p.lastTid).ab : '' })).join('') + (a.length > u.n ? polBtn('fdmore', `Show more (${a.length - u.n} left)`) : '') || '<p>No players match.</p>';
}
function fdSquad(tid) { // a roster in lineup order, open spots included
  const at = Object.fromEntries(L.fd.log.map((id, i) => [id, i])), ps = roster(tid);
  return POS.map(k => { const a = ps.filter(p => p.pos === k).sort((x, y) => raw(y) - raw(x)), open = Math.max(0, LIMIT[k] - a.length); return polPanel(`${POS_NAME[k]} · ${Math.min(a.length, LIMIT[k])} of ${LIMIT[k]}`, a.map(p => fdRow(p, { at: at[p.id] === undefined ? '' : 'Round ' + fdRound(at[p.id]) })).join('') + (open ? `<p class="fd-open">${open} open</p>` : '')); }).join('');
}
function fdLine(i, p = P(L.fd.log[i])) { const t = T(fdTeam(i)); return `<button class="fd-pick ${t.id === me() ? 'me' : ''}" data-a="fdcard|${p?.id}"><em>${i + 1}</em>${helmet(t, 26)}<span>${esc(t.ab)}</span><b>${p ? esc(full(p)) : '-'}</b><i>${p ? spotOf(p) + ' ' + polOverall(p) : ''}</i></button>`; }
function fdPage() {
  const u = fdUI(), fd = L.fd, tid = me(), i = fd.i;
  if (fd.done) return fdResults();
  const S = fdState(), left = fd.r - S.n[tid], from = Math.max(0, fd.log.findLastIndex((id, k) => fdTeam(k) === tid)), since = fd.log.slice(from).map((_, k) => fdLine(from + k)).reverse();
  let next = i + 1; while (next < fdTotal() && fdTeam(next) !== tid) next++;
  const slots = POS.map(k => { const n = Math.max(0, LIMIT[k] - S.have[tid][k]); return `<button class="fd-slot ${n ? 'open' : ''}" data-a="fdpos|${k}"><small>${k}</small><b>${S.have[tid][k]}/${LIMIT[k]}</b></button>`; }).join('');
  const side = `<aside class="fd-side">${polPanel('Your team', `<div class="fd-slots">${slots}</div><div class="fd-cap"><span>Cap space <b>${money(CAP - S.pay[tid])}</b></span><span>Most you can pay now <b>${money(Math.max(0, fdMax(S, tid)))}</b></span><span>Picks left <b>${left}</b></span></div>`)}${fdPlusSide()}${polPanel(from ? 'Since your last pick' : 'Picks so far', `<div class="fd-feed">${since.join('') || '<p>You have the first pick.</p>'}</div>`)}</aside>`;
  let body = '';
  if (u.tab === 'players') body = polPanel('Available players · ' + S.pool.length, `<div class="fd-find">${polTabs([['All', 'All'], ['Need', 'Needs'], ...POS.map(k => [k, k])], u.pos, 'fdpos')}<div class="fd-tools"><input id="fdq" type="search" placeholder="Search by name" aria-label="Search by name" value="${esc(u.q)}"><select id="fdsort" aria-label="Sort players">${Object.entries(FD_SORTS).map(([k, x]) => `<option value="${k}" ${k === u.sort ? 'selected' : ''}>Sort: ${x[0]}</option>`).join('')}</select></div></div><div id="fdlist">${fdList()}</div>`);
  if (u.tab === 'mine') body = fdSquad(tid);
  if (u.tab === 'teams') { const t = u.team ?? fd.order.find(x => x !== tid); body = `<div class="fd-tools"><select id="fdteam" aria-label="Team">${L.teams.filter(x => x.id !== tid).map(x => `<option value="${x.id}" ${x.id === t ? 'selected' : ''}>${esc(tname(x.id))}</option>`).join('')}</select></div>` + polRow('Cap space', money(CAP - S.pay[t])) + fdSquad(t); }
  if (u.tab === 'picks') body = fdBoard(u, i);
  if (u.tab === 'grid') body = fdGrid(); if (u.tab === 'rank') body = fdRanks();
  return v2Shell('Fantasy draft', `Round ${fdRound(i)} of ${fd.r}, pick ${i + 1} overall. <b class="fd-up">You are up.</b> Your next pick after this: ${next < fdTotal() ? next + 1 : 'none'}.`, fdHero() + `<div class="fd-page">${side}<div class="fd-main">${polTabs(FD_TABS, u.tab, 'fdtab')}${body}</div></div>`,
    polBtn('fdauto|1', 'Pick for me', 'v2primary') + (left > 5 ? polBtn('fdauto|5', 'Sim 5 rounds') : '') + polBtn('fdall', 'Finish draft for me'), 'FRANCHISE · FANTASY DRAFT');
}
function fdBoard(u, i) {
  const last = fdRound(Math.max(0, i - 1)), rd = clamp(u.rd || last, 1, last), a = L.fd.log.slice((rd - 1) * 32, rd * 32);
  return `<div class="fd-tools"><select id="fdround" aria-label="Round">${Array.from({ length: last }, (_, k) => `<option value="${k + 1}" ${k + 1 === rd ? 'selected' : ''}>Round ${k + 1}</option>`).join('')}</select></div>` + polPanel('Round ' + rd, `<div class="fd-board">${a.map((_, k) => fdLine((rd - 1) * 32 + k)).join('') || '<p>No picks yet.</p>'}</div>`);
}
function fdResults() {
  const u = fdUI(), tid = me(), tab = ['picks', 'teams', 'grid', 'rank'].includes(u.tab) ? u.tab : 'mine', order = L.teams.map(t => [t, teamRate(t.id)]).sort((a, b) => b[1] - a[1]), n = order.findIndex(x => x[0].id === tid) + 1, t = u.team ?? L.fd.order.find(x => x !== tid);
  const body = `<div class="fd-top">${polPanel('Your team', polRow('Roster strength', `${n}${n % 10 === 1 && n !== 11 ? 'st' : n % 10 === 2 && n !== 12 ? 'nd' : n % 10 === 3 && n !== 13 ? 'rd' : 'th'} of 32`) + polRow('Players', roster(tid).length) + polRow('Cap space', money(capRoom(tid))))}${polPanel('Strongest rosters', order.slice(0, 5).map(([x], k) => polRow(`${k + 1}. ${esc(tname(x.id))}`, esc(nm(roster(x.id).sort((a, b) => raw(b) - raw(a))[0])))).join(''))}</div>`
    + polTabs(FD_TABS.slice(1), tab, 'fdtab') + (tab === 'grid' ? fdGrid() : tab === 'rank' ? fdRanks() : tab === 'picks' ? fdBoard(u, L.fd.i) : tab === 'teams' ? `<div class="fd-tools"><select id="fdteam" aria-label="Team">${L.teams.filter(x => x.id !== tid).map(x => `<option value="${x.id}" ${x.id === t ? 'selected' : ''}>${esc(tname(x.id))}</option>`).join('')}</select></div>` + fdSquad(t) : fdSquad(tid));
  return v2Shell('The draft is over', `${L.fd.i} picks are in. Undrafted players are free agents now.`, body, polBtn('fdgo', 'Start the season', 'v2primary'), 'FRANCHISE · FANTASY DRAFT');
}
function fdCard(p) {
  const S = L.fd.done || !fdTurn() ? null : fdState(), mine = S && p.tid === FD_POOL, c = mine && fdChoices(fdFor(), S), ok = c && c.ok.includes(p), why = mine && !ok ? fdBlock(p, fdFor(), S) : '', line = seasonLine(p, careerOf(p));
  modal(`<div class="fd-card">${face(p)}<div><h2>${esc(full(p))}</h2><p>${spotName(p)} · Age ${p.age}${p.exp ? ` · ${p.exp} season${p.exp > 1 ? 's' : ''} played` : ' · Rookie'}</p></div></div>` + polRow('Overall', polOverall(p)) + polRow('Potential', upBar(p)) + (p.con ? polRow('Contract', `${money(c?.cut && ok ? Math.min(c.cut, p.con.sal) : p.con.sal)} a year, ${p.con.yrs} year${p.con.yrs > 1 ? 's' : ''} left`) : '') + polRow(p.tid >= 0 ? 'Drafted by' : 'Last team', p.tid >= 0 ? esc(tname(p.tid)) : p.lastTid >= 0 ? esc(tname(p.lastTid)) : 'None')
    + `<div class="fd-atts">${Object.keys(WEIGHT[p.pos]).map(k => `<span>${ATTR[k]} <b>${p.att[k].toFixed(1)}</b></span>`).join('')}</div>` + (line && p.car?.length ? `<p class="dim">Career: ${esc(line)}</p>` : '') + (why ? `<p class="fd-why">${esc(why)}</p>` : '') + `<div class="row end">${btn('close', 'Back')}${ok ? btn('fdpick|' + p.id, 'Draft him', 'go') : ''}</div>`);
}
{ const old = render; render = () => { if (!fdOn()) return old(); theme(); Menus.keepFocus(() => { $("#app").innerHTML = fdPage(); }); }; }
const fdDraw = top => { const y = $('.v2body')?.scrollTop, w = window.scrollY; render(); if (!top) { const b = $('.v2body'); if (b) b.scrollTop = y || 0; window.scrollTo?.(0, w || 0); } };
Object.assign(ACT, {
  fdtab(k) { fdUI().tab = k; fdDraw(1); }, fdmore() { fdUI().n += 60; fdDraw(); },
  fdpos(k) { Object.assign(fdUI(), { pos: k, n: 40, tab: 'players' }); fdDraw(); },
  fdcard(id) { const p = P(+id); if (p && fdOn()) fdCard(p); },
  fdpick(id) {
    const p = P(+id); if (!fdOn() || L.fd.done || p?.tid !== FD_POOL || fdTeam(L.fd.i) !== me()) return; const why = fdChoices(me()).ok.includes(p) ? '' : fdBlock(p, me()) || 'Another player has to come first.'; if (why) return nope(why);
    fdTake(p); fdRun(); fdUI().q = ''; closeModal(); save(); fdDraw(1); toast(`You drafted ${full(p)}.`);
  },
  fdauto(n) { if (!fdOn() || L.fd.done) return; const at = L.fd.i; fdRun(+n); closeModal(); save(); fdDraw(1); const got = L.fd.log.slice(at).map(P).filter(p => p?.tid === me()); toast(got.length === 1 ? `Picked for you: ${full(got[0])}.` : `${got.length} players picked for you.`); },
  fdall() { const n = L.fd.r - fdState().n[me()]; modal(`<h2>Finish the draft?</h2><p>The computer makes your last ${n} pick${n > 1 ? 's' : ''}. You see the results before the season starts.</p><div class="row end">${btn('close', 'Back')}${btn('fdauto|' + n, 'Finish it', 'go')}</div>`); },
  fdgo() { if (!L?.fd?.done) return; fdLeave(); save(); openGame(); Tut.offer(); },
});
document.addEventListener('input', e => { if (e.target.id !== 'fdq' || !fdOn()) return; Object.assign(fdUI(), { q: e.target.value, n: 40 }); $('#fdlist').innerHTML = fdList(); });
document.addEventListener('change', e => { const k = { fdsort: 'sort', fdteam: 'team', fdround: 'rd' }[e.target.id]; if (!k || !fdOn()) return; fdUI()[k] = k === 'sort' ? e.target.value : +e.target.value; fdDraw(); });
if (!L) render();
