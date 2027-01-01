// The league world: rivalries with stakes and history, the coaching carousel, and teams that move with a direction.
// NFL leagues only (college keeps its own named games). Loads after teamhub.js. Test: node tests/world.cjs
const rvOn = () => !!L && !L.college;

// ==== rivalries ====
// L.h2h holds every finished season, by pair 'low-high' team id: w [low wins, high wins], t, po [low, high] playoff wins,
// strk [team, n], last [year, winner, winner points, loser points], py: last year they met in the playoffs.
// The season being played is counted live from the schedule, so a corrected or redone score follows on its own.
const RV_NAMED = [ // two team abbreviations of a new league (the teams keep the history if they are renamed or moved), and the name of the series
  ['CHI', 'GB', 'The Oldest Rivalry'], ['GB', 'MIN', 'The Border Battle'], ['CHI', 'DET', 'The Lake Shore Series'], ['DAL', 'PHI', 'The Eastern Grudge'], ['DAL', 'WAS', 'The Old Feud'], ['DAL', 'NYG', 'The Star and the Giant'],
  ['BAL', 'PIT', 'The Steel Feud'], ['CIN', 'CLE', 'The Battle of Ohio'], ['CLE', 'PIT', 'The Turnpike Game'], ['NE', 'NYJ', 'The I-95 Grudge'], ['BUF', 'MIA', 'Snow against Sun'], ['MIA', 'NYJ', 'The Long Island Sound'],
  ['KC', 'LV', 'The Old League War'], ['DEN', 'KC', 'The Mile High Feud'], ['LV', 'LAC', 'The Coast Scrap'], ['ATL', 'NO', 'The Southern Feud'], ['SF', 'LAR', 'The State Line'], ['SF', 'SEA', 'The Pacific Clash'],
  ['HOU', 'TEN', 'The Oilers Question'], ['IND', 'TEN', 'The Crossroads Game'], ['NYG', 'NYJ', 'Bragging Rights of New York'], ['LAR', 'LAC', 'The Battle for Los Angeles'], ['SF', 'DAL', 'The January Classic'],
];
const rvAb = id => TEAM_DATA[id]?.[2];
const rvNamed = (a, b) => RV_NAMED.find(([x, y]) => (rvAb(a) === x && rvAb(b) === y) || (rvAb(a) === y && rvAb(b) === x))?.[2] || '';
const rvKey = (a, b) => a < b ? a + '-' + b : b + '-' + a;
const rvBlank = () => ({ w: [0, 0], t: 0, po: [0, 0], strk: null, last: null, py: 0 });
function rvAdd(s, g, po, year) { // one finished game on a series
  const lo = Math.min(g.h, g.a), d = g.hs - g.as;
  if (!d) { s.t++; s.strk = null; s.last = [year, -1, g.hs, g.as]; }
  else {
    const w = d > 0 ? g.h : g.a, i = w === lo ? 0 : 1; s.w[i]++; if (po) s.po[i]++;
    s.strk = s.strk && s.strk[0] === w ? [w, s.strk[1] + 1] : [w, 1]; s.last = [year, w, Math.max(g.hs, g.as), Math.min(g.hs, g.as)];
  }
  if (po) s.py = year;
}
const rvSeason = () => [...(L.sched || []).flatMap(w => (w || []).map(g => [g, 0])), ...(L.po || []).flatMap(w => w.map(g => [g, 1]))].filter(([g]) => g.hs !== undefined && g.h !== g.a && g.h < 32 && g.a < 32);
function rvFold() { // the season that is ending goes into the books, once
  if (!rvOn() || L.h2hY === L.year) return;
  const games = rvSeason(); if (!games.length) return;
  const all = L.h2h || (L.h2h = {}); for (const [g, po] of games) rvAdd(all[rvKey(g.h, g.a)] || (all[rvKey(g.h, g.a)] = rvBlank()), g, po, L.year);
  L.h2hY = L.year;
}
function rvRaw(a, b) { // books plus the season being played
  const k = rvKey(a, b), was = L.h2h?.[k], s = was ? { w: [...was.w], t: was.t, po: [...was.po], strk: was.strk && [...was.strk], last: was.last, py: was.py } : rvBlank();
  if (L.h2hY !== L.year) for (const [g, po] of rvSeason()) if (rvKey(g.h, g.a) === k) rvAdd(s, g, po, L.year);
  return s;
}
function rvSeries(a, b) { // from a's side
  const s = rvRaw(a, b), i = a < b ? 0 : 1;
  return { w: s.w[i], l: s.w[1 - i], t: s.t, pow: s.po[i], pol: s.po[1 - i], strk: s.strk, last: s.last, py: s.py };
}
const rvDiv = (a, b) => T(a).conf === T(b).conf && T(a).div === T(b).div;
function rvHeat(a, b) {
  if (!rvOn() || a === b || a >= 32 || b >= 32 || !T(a) || !T(b)) return 0;
  const s = rvRaw(a, b), n = s.w[0] + s.w[1] + s.t; let h = (rvDiv(a, b) ? 30 : 0) + (rvNamed(a, b) ? 30 : 0);
  h += Math.min(36, (s.po[0] + s.po[1]) * 12) + (s.py && L.year - s.py <= 2 ? 15 : 0);
  if (n >= 3 && Math.abs(s.w[0] - s.w[1]) <= 1) h += 10;
  if (s.strk && s.strk[1] >= 3) h += 10;
  if (L.defect?.[rvKey(a, b)] >= L.year - 3) h += 20;
  return h;
}
const RV_TIERS = ['', 'Rivalry', 'Heated rivalry', 'Blood feud'];
const rvTier = (a, b) => { const h = rvHeat(a, b); return h >= 80 ? 3 : h >= 55 ? 2 : h >= 30 ? 1 : 0; };
const rvGrudge = (a, b) => rvHeat(a, b) >= 55; // counts like a division game for morale and reputation
const rvTitle = (a, b) => rvNamed(a, b) || `${T(a).city} against ${T(b).city}`;
const rvRivals = tid => L.teams.filter(t => t.id !== tid && t.id < 32).map(t => ({ id: t.id, heat: rvHeat(tid, t.id) })).filter(x => x.heat >= 30).sort((a, b) => b.heat - a.heat || a.id - b.id);
function rvLine(a, b) { // one sentence on where the series stands, from a's side
  const s = rvSeries(a, b), n = s.w + s.l + s.t; if (!n) return 'First meeting on the books.';
  const lead = s.w > s.l ? `${theT(a)} lead ${s.w}-${s.l}` : s.l > s.w ? `${theT(b)} lead ${s.l}-${s.w}` : `Tied ${s.w}-${s.l}`;
  const run = s.strk && s.strk[1] >= 2 ? ` ${tname(s.strk[0])} ${does(s.strk[0], 'have')} won ${s.strk[1]} in a row.` : '';
  return lead.charAt(0).toUpperCase() + lead.slice(1) + (s.t ? ` with ${s.t} tied` : '') + '.' + run;
}
// What the winner takes: a morale swing through the whole locker room, bigger the hotter it is.
function rvStakes(g) {
  if (!rvOn() || (typeof R23 !== 'undefined' && R23.ex) || g.hs === g.as || g.h >= 32 || g.a >= 32) return;
  const tier = rvTier(g.h, g.a); if (!tier) return;
  const w = g.hs > g.as ? g.h : g.a, l = w === g.h ? g.a : g.h, m = [0, 1.5, 3, 5][tier];
  for (const [t, x] of [[w, m], [l, -m]]) {
    if (t === me() && !L.online) continue; // your own locker room is handled with the rest of your week (league.js myMorale)
    for (const p of roster(t)) p.morale = clamp((p.morale ?? 60) + x, 0, 100);
  }
}
{ const old = bookResult; bookResult = function (g, G) { const r = old(g, G); rvStakes(g); return r; }; }
function rvSeasonStakes() { // sweep your rival, or be swept: owners and fans remember
  if (!rvOn()) return;
  const games = rvSeason();
  for (const t of L.teams) {
    const top = rvRivals(t.id).find(x => games.some(([g]) => rvKey(g.h, g.a) === rvKey(t.id, x.id))); if (!top) continue;
    const met = games.filter(([g]) => rvKey(g.h, g.a) === rvKey(t.id, top.id)), won = met.filter(([g]) => (g.h === t.id ? g.hs > g.as : g.as > g.hs)).length, lost = met.filter(([g]) => (g.h === t.id ? g.as > g.hs : g.hs > g.as)).length;
    if (met.length < 2) continue;
    if (!won && lost >= 2) { t.hot = 1; if (t.id === me() && !L.online) { L.rep = clamp(L.rep - 3, 0, 100); news(`Swept by ${theT(top.id)}. The owner noticed, and so did the town.`, { bad: 1 }); } }
    if (!lost && won >= 2 && t.id === me() && !L.online) { L.rep = clamp(L.rep + 3, 0, 100); news(`You swept ${theT(top.id)}. ${rvTitle(t.id, top.id)} stays here.`, { big: 1 }); }
  }
}
{ const old = startOffseason; startOffseason = function () { const r = old.apply(this, arguments); rvSeasonStakes(); rvFold(); return r; }; }
function rvWeekNews() { // the week of a big one
  if (!rvOn() || L.online || L.phase !== 'reg') return;
  const g = myGame(); if (!g || g.hs !== undefined) return;
  const o = g.h === me() ? g.a : g.h, tier = rvTier(me(), o); if (tier < 1) return;
  news(`${RV_TIERS[tier]} week: ${rvTitle(me(), o)}. ${rvLine(me(), o)}`, {});
}
{ const old = finishWeek; finishWeek = function () { const r = old.apply(this, arguments); rvWeekNews(); return r; }; }

// ==== the coaching carousel ====
// L.moves: { y, list: [{ t, k, out, to, n, scheme }] }. Coordinators who leave take their system with them, and the new one installs his.
const cwName = c => c ? c.fn + ' ' + c.ln : '';
const CW_ROLE = { hc: 'Head coach', oc: 'Offensive coordinator', dc: 'Defensive coordinator' };
const cwSnap = () => L.teams.map(t => ({ hc: cwName(t.coach), oc: cwName(t.oc), dc: cwName(t.dc), os: t.coach?.os, ds: t.coach?.ds }));
const cwWhere = n => { for (const t of L.teams) for (const k of ['hc', 'oc', 'dc']) if (cwName(seatOf(t, k)) === n) return { t: t.id, k }; return null; };
const cwHuman = t => isMine(t.id) || t.id === me() && !L.online || !!(L.online && (t.osch || t.dsch));
function cwSettle(before) {
  const list = [];
  for (const t of L.teams) {
    const b = before[t.id];
    for (const k of ['hc', 'oc', 'dc']) {
      const now = cwName(seatOf(t, k)), was = b[k]; if (now === was) continue;
      const to = was ? cwWhere(was) : null, m = { t: t.id, k, out: was, to: to && to.t !== t.id ? to : null, n: now };
      if (m.to && rvTier(t.id, m.to.t) >= 1) { (L.defect || (L.defect = {}))[rvKey(t.id, m.to.t)] = L.year; news(`${was} crosses over from ${theT(t.id)} to ${theT(m.to.t)}. That one will not be forgotten.`, { big: t.id === me() || m.to.t === me() }); }
      list.push(m);
    }
    // a new coordinator brings his own system, and the team rebuilds around it
    if (cwHuman(t) || !t.coach) continue;
    for (const [k, key, book] of [['oc', 'os', O_SCHEME], ['dc', 'ds', D_SCHEME]]) {
      const c = t[k]; if (cwName(c) === b[k] || !c?.sc || !book[c.sc] || cwName(t.coach) !== b.hc) continue; // a new head coach has already picked
      if (t.coach[key] !== c.sc) { t.coach[key] = c.sc; const m = list.find(x => x.t === t.id && x.k === k); if (m) m.scheme = c.sc; }
    }
  }
  L.moves = { y: L.year, list };
}
{ const old = carousel; carousel = function () {
  if (!rvOn()) return old.apply(this, arguments);
  staffPeople(); const before = cwSnap(); const r = old.apply(this, arguments); cwSettle(before); return r;
}; }
// A coordinator who ran one of the best units is the first name on head coaching lists.
{ const old = candidates; candidates = function (k, tid) {
  const a = old(k, tid);
  if (k === 'hc' && rvOn()) { for (const x of a) if (x.t && (x.from === 'oc' ? offRank(x.t.id) : defRank(x.t.id)) <= 6) x.v += 8; a.sort((p, q) => q.v - p.v); }
  return a;
}; }
// Your own hire: install his system or keep yours.
{ const old = hireCoord; hireCoord = function (k, i) {
  const e = old(k, i), t = T(me()), c = t?.[k], key = k === 'oc' ? 'os' : 'ds';
  if (!e && rvOn() && !L.online && !L.auto && c?.sc && t.coach && (k === 'oc' ? O_SCHEME : D_SCHEME)[c.sc] && t.coach[key] !== c.sc && typeof setTimeout === 'function') {
    const side = k === 'oc' ? 'offense' : 'defense';
    setTimeout(() => modal(`<h2>${esc(c.fn + ' ' + c.ln)} runs ${esc(c.sc)}</h2><p>You run the ${esc(t.coach[key])} ${side}. Installing his takes a season to settle in.</p><div class="v2row">${polBtn('rvsch|' + c.sc, `Install the ${esc(c.sc)} ${side}`, 'v2primary')}${polBtn('close', `Keep the ${esc(t.coach[key])}`)}</div>`), 50);
  }
  return e;
}; }
ACT.rvsch = s => { const e = switchScheme(s); if (e) return nope(e); save(); closeModal(); render(); toast(`${s} installed.`); };

// ==== team direction ====
// t.plan: { y, k: stage, need: [two positions], mv: [what the team did toward it] }. Every signing, re-signing and draft pick of a computer team reads it.
const PL_SAY = {
  con: 'Win now. Keep the stars, pay for proven players.', buy: 'One or two pieces short. Fill the holes with starters.',
  sell: 'Getting younger. Veterans listen to offers, picks matter.', reb: 'Start over. Cut expensive veterans, play the young, save cap room.',
};
function plNeeds(tid) { // the two spots where this team is furthest behind the league
  const spots = POS.filter(p => p !== 'K'), lus = L.teams.map(t => lineup(t.id)), mean = pos => avg(lus, l => avg(l[pos], raw));
  return spots.map(pos => [pos, (mean(pos) - avg(lus[tid][pos], raw)) * POSW[pos]]).sort((a, b) => b[1] - a[1]).slice(0, 2).map(x => x[0]);
}
function plMake(tid) { const t = T(tid); return t.plan = { y: L.year, k: stageOf(tid), need: plNeeds(tid), mv: t.plan?.mv || [] }; }
const plOf = tid => { const t = T(tid); return t.plan?.y === L.year && t.plan.k === stageOf(tid) ? t.plan : plMake(tid); };
const plAll = () => { if (rvOn()) for (const t of L.teams) plMake(t.id); };
// How much this player is what the team is looking for: 1 is neutral.
function plFit(p, tid) {
  const plan = plOf(tid), k = plan.k, q = raw(p); let f = 1;
  if (k === 'reb') f *= p.age >= 29 && p.pos !== 'QB' ? .5 : p.age <= 25 ? 1.35 : 1;
  else if (k === 'sell') f *= p.age >= 30 && p.pos !== 'QB' ? .75 : p.age <= 25 ? 1.15 : 1;
  else if (k === 'con') f *= q >= 3.2 ? 1.25 : p.age <= 23 && q < 2.5 ? .85 : 1;
  else f *= q >= 3 ? 1.12 : 1;
  if (plan.need.includes(p.pos) && q >= 2.5) f *= 1.3;
  const c = T(tid).coach, s = c && schemeOf(c, p.pos); if (s) f *= 1 + clamp(schemeFit(p, s), -.3, .3) * .6;
  return clamp(f, .4, 1.9);
}
{ const old = v21GmKeep; v21GmKeep = function (p, id) { const v = old(p, id); return rvOn() ? v * plFit(p, id) : v; }; }
{ const old = v21GmBid; v21GmBid = function (p, id) { const v = old(p, id); return rvOn() ? v * plFit(p, id) : v; }; }
{ const old = needAt; needAt = function (tid, pos) { const v = old(tid, pos); return rvOn() && L.phase === 'off' && L.stage === 'draft' && tid !== me() && plOf(tid).need.includes(pos) ? v + .2 : v; }; }
function plNote(tid, x) { const plan = plOf(tid); (plan.mv || (plan.mv = [])).unshift(x); plan.mv.length = Math.min(plan.mv.length, 5); }
{ const old = signTo; signTo = function (p, tid, sal, yrs, rk) {
  const from = p.tid, r = old.apply(this, arguments);
  if (rvOn() && L.phase === 'off' && tid !== me() && tid >= 0 && tid < 32 && (rk ? p.dr?.r === 1 || L.draft && L.draft.i < 32 : raw(p) >= 2.8 && from !== tid)) plNote(tid, `${rk ? 'Drafted' : 'Signed'} ${full(p)} (${spotOf(p)}, ${p.age})`);
  return r;
}; }
// A rebuilding team does not carry an expensive old veteran into free agency. Online leagues are left alone: people own those rosters.
function plClear() {
  if (!rvOn() || L.online) return;
  for (const t of L.teams) {
    if (t.id === me() || isMine(t.id) || plOf(t.id).k !== 'reb') continue;
    const p = roster(t.id).filter(p => p.pos !== 'QB' && p.pos !== 'K' && !p.career && p.age >= 31 && p.con?.yrs > 0 && p.con.sal > 4 && p.con.sal > 1.15 * market(p)).sort((a, b) => b.con.sal - a.con.sal)[0];
    if (!p) continue;
    if (ttDeadEligible(p)) ttRecordDead(p);
    plNote(t.id, `Released ${full(p)} (${spotOf(p)}, ${p.age}) to save ${money(p.con.sal)}`); if (raw(p) >= 3) news(`${tname(t.id)}, rebuilding, ${does(t.id, 'release')} ${full(p)} (${spotOf(p)}, ${p.age}).`, { p: p.id }); release(p); tidyTeam(t.id);
  }
}
{ const old = openFA; openFA = function () { for (const t of L.teams) if (t.plan) t.plan.mv = []; plAll(); plClear(); return old.apply(this, arguments); }; }
{ const old = newSeason; newSeason = function () { rvFold(); const r = old.apply(this, arguments); plAll(); return r; }; }

// ==== pages: Rivalries, Coaching moves, Team plans (league center, every NFL mode) ====
const wdTag = (id, z = 28) => `${helmet(T(id), z)} <b>${esc(tname(id))}</b>`;
function rvCard(a, b) {
  const s = rvSeries(a, b), tier = rvTier(a, b), hold = s.last && s.last[1] >= 0 ? s.last[1] : -1;
  return `<div class="wd-card t${tier}" style="--a:${T(a).c1};--b:${T(b).c1}"><div class="wd-vs"><span>${wdTag(a)}</span><span class="wd-rec">${s.w}-${s.l}${s.t ? '-' + s.t : ''}</span><span>${wdTag(b)}</span></div>`
    + `<p class="wd-name">${esc(rvTitle(a, b))} <em>${RV_TIERS[tier]}</em></p><p>${esc(rvLine(a, b))}</p>`
    + (s.last ? `<p class="v2muted">Last: ${s.last[0]}, ${hold < 0 ? `a ${s.last[2]}-${s.last[3]} tie` : `${esc(theT(hold))} won ${s.last[2]}-${s.last[3]}`}${s.pow + s.pol ? `. Playoffs: ${s.pow}-${s.pol}` : ''}.</p>` : '')
    + (hold >= 0 ? `<p class="v2muted">Trophy held by ${esc(theT(hold))}.</p>` : '') + '</div>';
}
function rvPage() {
  const mine = rvRivals(me()).slice(0, 6);
  const seen = new Set(mine.map(x => rvKey(me(), x.id))), hot = [];
  for (let a = 0; a < 32; a++) for (let b = a + 1; b < 32; b++) { const h = rvHeat(a, b); if (h >= 55 && !seen.has(rvKey(a, b))) hot.push([h, a, b]); }
  hot.sort((x, y) => y[0] - x[0] || x[1] - y[1]);
  return polPanel('Your rivals', `<p class="v2muted">A rivalry game swings the locker room. Sweep your top rival and the owner remembers; get swept and your coach feels the heat.</p><div class="wd-grid">${mine.map(x => rvCard(me(), x.id)).join('') || '<p>No rivals yet.</p>'}</div>`)
    + polPanel('Around the league', `<div class="wd-grid">${hot.slice(0, 8).map(x => rvCard(x[1], x[2])).join('')}</div>`);
}
function cwPage() {
  const mv = L.moves, staff = t => polRow(wdTag(t.id, 20), `OC ${esc(cwName(t.oc) || 'open')} (${t.oc?.sk ?? '-'}) · ${esc(t.coach?.os || '')}<br>DC ${esc(cwName(t.dc) || 'open')} (${t.dc?.sk ?? '-'}) · ${esc(t.coach?.ds || '')}`);
  const line = m => polRow(wdTag(m.t, 20), `${CW_ROLE[m.k]}: ${m.out ? `${esc(m.out)} ${m.to ? `to ${esc(theT(m.to.t))} (${CW_ROLE[m.to.k].toLowerCase()})` : 'out'}` : 'was open'}${m.n ? `, ${esc(m.n)} in` : ''}${m.scheme ? `. New system: ${esc(m.scheme)}` : ''}`);
  const own = m => m.t === me() || m.to?.t === me() ? 0 : m.k === 'hc' ? 1 : 2;
  return polPanel(mv ? `Coaching moves after ${mv.y}` : 'Coaching moves', mv?.list.length ? [...mv.list].sort((a, b) => own(a) - own(b)).map(line).join('') : '<p>Nothing yet. Coaches move after the season.</p>')
    + polPanel('Coordinators today', L.teams.map(staff).join(''));
}
function wdPlansPage() {
  const order = { con: 0, buy: 1, sell: 2, reb: 3 };
  const card = t => { const p = plOf(t.id); return `<div class="wd-card" style="--a:${t.c1};--b:${t.c2}"><div class="wd-head">${wdTag(t.id)}<span class="wd-rec">${STG[p.k].n}</span></div><p>${PL_SAY[p.k]}</p><p class="v2muted">Looking for: ${p.need.map(x => POS_NAME[x].toLowerCase()).join(', ')}.</p>${(p.mv || []).slice(0, 3).map(x => `<p class="v2muted">${esc(x)}</p>`).join('')}</div>`; };
  return polPanel('Team plans', `<div class="wd-grid">${[...L.teams].sort((a, b) => (b.id === me()) - (a.id === me()) || order[plOf(a.id).k] - order[plOf(b.id).k]).map(card).join('')}</div>`);
}
const WD_TABS = { rivals: ['Rivalries', rvPage], carousel: ['Coaches', cwPage], plans: ['Plans', wdPlansPage] };
polLeagueTabs.push(...Object.entries(WD_TABS).map(([k, [n]]) => [k, n]));
{ const old = polLeagueBody; polLeagueBody = function () { const h = old.apply(this, arguments), t = WD_TABS[UI.polLeague]; return t && rvOn() ? h + t[1]() : h; }; }
// The page before a rivalry game says what is on the line.
{ const old = lpPreview; lpPreview = function (g) {
  const tier = rvOn() ? rvTier(g.h, g.a) : 0;
  return (tier ? `<div class="wd-banner t${tier}"><b>${esc(rvTitle(g.a, g.h))}</b> <em>${RV_TIERS[tier]}</em><span>${esc(rvLine(g.a, g.h))}</span></div>` : '') + old(g);
}; }
