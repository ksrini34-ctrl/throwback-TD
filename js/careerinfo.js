// Your numbers and your team, up front. My Career (NFL and college) and Coach Career show a strip of season and team numbers on
// the home page, and each has a full page behind it: My stats (stats) and the team overview (team). Everything here only reads
// the save; the one thing it adds to one is a college quarterback's game log and the college teams' yards, kept from now on.

const ciBtn = (p, cl = '') => `data-a="${L.college ? 'c260player' : 'v2profile'}|${p.id}"`, ciTab = k => L.college ? 'c260tab|' + k : 'v2tab|' + k;
const ciOrd = n => n + sfx(n), ciHeat = (r, n) => r <= n / 4 ? 'good' : r > n * 3 / 4 ? 'badc' : '';
const ciGood = (r, n) => r ? `<em class="${ciHeat(r, n)}">${ciOrd(r)}</em>` : '';
const ciTile = (label, v, sub = '') => `<div class="v2stat ci"><small>${label}</small><strong>${v}</strong>${sub}</div>`, ciTiles = a => `<div class="citiles">${a.join('')}</div>`;
const ciHead = (t, btns) => `<div class="cihead"><h2>${t}</h2><div class="v2row">${btns.map(([k, n]) => v2Button(ciTab(k), n)).join('')}</div></div>`;
const ciNote = x => `<em>${x}</em>`, ciWL = (a, b) => a > b ? ['W', 'good'] : a < b ? ['L', 'badc'] : ['T', ''];

// ---- your season ----
// This season once you have played; before that, the last one you played.
function ciSeason(p) { if (p.st?.gp || !p.car?.length) return { y: L.year, s: p.st || {}, now: 1 }; const c = [...p.car].sort((a, b) => b.y - a.y).find(c => c.s?.gp); return c ? { y: c.y, s: c.s } : { y: L.year, s: p.st || {}, now: 1 }; }
// Rates only rank quarterbacks with enough throws: 14 for every game their team has played.
function ciQBs() { const all = Object.values(L.pl).filter(p => p.pos === 'QB' && p.tid >= 0 && p.st?.pa); return { all, reg: all.filter(p => p.st.pa >= 14 * Math.max(1, played(T(p.tid)))) }; }
const CI_QB = { // label, value, digits, rate (ranked among regulars), fewer is better
  py: ['Pass yards', s => s.py || 0], ptd: ['Pass TD', s => s.ptd || 0], pin: ['INT', s => s.pin || 0, 0, 1, 1], rate: ['Rating', s => passerRate(s), 1, 1],
  pct: ['Comp %', s => s.pa ? 100 * (s.pc || 0) / s.pa : 0, 1, 1], ypa: ['Yards/pass', s => s.pa ? (s.py || 0) / s.pa : 0, 1, 1], ry: ['Rush yards', s => s.ry || 0], rtd: ['Rush TD', s => s.rtd || 0],
};
function ciRank(p, k, Q) { const [, f, , rate, low] = CI_QB[k], a = rate ? Q.reg : Q.all, v = f(p.st); if (!a.includes(p) || !low && !(v > 0)) return 0; return 1 + a.filter(q => (f(q.st) - v) * (low ? -1 : 1) > 1e-9).length; }
const ciNum = (k, s) => { const [, f, d] = CI_QB[k]; return d ? f(s).toFixed(d) : v2Num(f(s)); };
function ciSeasonTiles(p, S) { const Q = S.now && S.s.gp ? ciQBs() : null, n = Q ? Math.max(8, Q.reg.length) : 0; return ciTiles(Object.keys(CI_QB).map(k => ciTile(CI_QB[k][0], S.s.gp ? ciNum(k, S.s) : '—', Q ? ciGood(ciRank(p, k, Q), n) : ''))); }
const ciCareer = p => addSt([...(p.car || []).map(x => x.s), p.st || {}]);
const ciCareerLine = p => { const c = ciCareer(p); return c.gp ? `Career: ${plural(c.gp, 'game')}, ${v2Num(c.py)} yards, ${v2Num(c.ptd)} TD, ${v2Num(c.pin)} INT, ${passerRate(c).toFixed(1)} rating` : 'Your first numbers show up after your first game'; };
const ciRatings = p => ciTiles([ciTile('Overall', c270OVR(p)), ...V2ATTR.map(k => ciTile(ATTR[k], p.att[k].toFixed(1))), ciTile('Condition', Math.round(p.cond) + '%')]);
function ciSeasonPanel(p) { // before the first game of all there are only ratings to show
  const S = ciSeason(p), xp = L.college ? L.collegeCareer.xp || 0 : isTest(p) ? 0 : v2Career().xp || 0;
  return v2Panel('', ciHead(!S.s.gp ? 'Your ratings' : S.now ? 'Your season' : `Your ${S.y} season`, [[L.college ? 'career-menu' : 'stats', 'All my stats'], ['training', xp ? `Train (${v2Num(xp)} XP)` : isTest(p) ? 'Ratings' : 'Train']]) + (S.s.gp ? ciSeasonTiles(p, S) : ciRatings(p))
    + `<p class="v2muted cinote">${S.now && S.s.gp ? `${plural(S.s.gp, 'game')}, ranked among quarterbacks. ` : ''}${ciCareerLine(p)}.</p>`, 'cihome');
}

// ---- every number you have ----
const CI_FULL = [['Completions', s => s.pc], ['Attempts', s => s.pa], ['Longest pass', s => s.plg], ['Passes of 20+', s => s.p20s], ['Sacked', s => s.psk], ['Yards a game', s => (s.py || 0) / (s.gp || 1), 1], ['Runs', s => s.ra], ['Yards a run', s => s.ra ? (s.ry || 0) / s.ra : 0, 1], ['Longest run', s => s.rlg], ['Fumbles', s => s.fum]];
const ciFull = s => `<div class="cifull">${CI_FULL.map(([n, f, d]) => `<div class="cxres"><span>${n}</span><b>${d ? (f(s) || 0).toFixed(d) : v2Num(f(s))}</b></div>`).join('')}</div>`;
const ciGrade = v => `<strong class="${v >= 7.5 ? 'good' : v < 4 ? 'badc' : ''}">${v >= 10 ? '10' : v.toFixed(1)}</strong>`;
function ciLog(p) {
  const a = p.gl?.g || []; if (!a.length) return ''; const best = Math.max(...a.map(x => x[3]));
  return v2Panel(p.gl.y === L.year ? 'Game log' : `Game log ${p.gl.y}`, `<p class="v2muted">The number on the right is your game score, out of 10.</p>` + v2Rows([...a].reverse().map(([w, o, h, v, l, x, y]) => { const [r, c] = ciWL(x, y); return `<div class="v2schedulegame cilog ${v === best && a.length > 1 ? 'current' : ''}"><b>${typeof w === 'number' ? 'WK ' + w : w}</b>${helmet(T(o), 28)}<span>${h ? 'vs' : 'at'} ${esc(ciName(T(o)))}<small>${esc(l)}</small></span><i class="${c}">${r} ${x}–${y}</i>${ciGrade(v)}</div>`; })));
}
const ciName = t => L.college ? t.city : tname(t.id);
function ciYears(p) {
  const rows = [...(p.st?.gp ? [{ y: L.year, t: p.tid, s: p.st }] : []), ...[...(p.car || [])].filter(c => c.s?.gp).sort((a, b) => b.y - a.y)], col = L.career?.collegeOrigin, cell = s => `<td>${s.gp || 0}</td><td>${v2Num(s.pc)}/${v2Num(s.pa)}</td><td>${v2Num(s.py)}</td><td>${v2Num(s.ptd)}</td><td>${v2Num(s.pin)}</td><td>${passerRate(s).toFixed(1)}</td><td>${v2Num(s.ry)}</td><td>${v2Num(s.rtd)}</td>`;
  if (!rows.length && !col?.history?.length) return ''; const old = (col?.history || []).filter(x => x.s?.gp), tot = ciCareer(p);
  return v2Panel('Season by season', `<div class="ciscroll"><table class="qs"><thead><tr><th>Year</th><th>Team</th><th>G</th><th>C/A</th><th>Yards</th><th>TD</th><th>INT</th><th>Rating</th><th>Rush</th><th>R. TD</th></tr></thead><tbody>${rows.map(c => `<tr><td>${c.y}</td><td>${T(c.t) ? esc(T(c.t).ab) : ''}</td>${cell(c.s)}</tr>`).join('')}${rows.length > 1 ? `<tr class="citot"><td>Career</td><td></td>${cell(tot)}</tr>` : ''}${old.map(c => `<tr class="cicol"><td>${c.y}</td><td>College</td>${cell(c.s)}</tr>`).join('')}</tbody></table></div>`);
}
function ciStatsPage() {
  const p = L.college ? P(L.collegeCareer.pid) : v2QB(); if (!p) return v2Panel('My stats', '<p>No stats yet.</p>'); const S = ciSeason(p), c = ciCareer(p), aw = L.college ? (L.collegeCareer.history || []).flatMap(h => (h.aw || []).map(a => h.y + ' ' + a)) : p.aw || [], po = p.po?.gp && !L.college ? p.po : null;
  return v2Panel(`${S.y} season`, ciSeasonTiles(p, S) + (S.s.gp ? `<p class="v2muted cinote">${plural(S.s.gp, 'game')}.${S.now ? ' Ranked among quarterbacks.' : ''}</p>` + ciFull(S.s) : '<p class="v2muted cinote">Your first numbers show up after your first game.</p>'))
    + (po ? v2Panel('Playoffs', ciTiles(Object.keys(CI_QB).map(k => ciTile(CI_QB[k][0], ciNum(k, po))))) : '') + ciLog(p)
    + (c.gp ? v2Panel('Career totals', ciTiles([ciTile('Games', c.gp), ...['py', 'ptd', 'pin', 'rate', 'pct', 'ry', 'rtd'].map(k => ciTile(CI_QB[k][0], ciNum(k, c)))])) : '') + ciYears(p)
    + (aw.length ? v2Panel('Honors', aw.map(a => `<p class="v2yellow">${esc(a)}</p>`).join('')) : '');
}

// ---- your team ----
const ciGames = tid => (L.college ? [...L.sched.slice(1).flat(), ...L.college.post.flatMap(x => x.games)] : [...L.sched.slice(1).flat(), ...(L.po || []).flat()]).filter(g => g && g.hs !== undefined && (g.h === tid || g.a === tid));
function ciStreak(tid) { let n = 0, k = ''; for (const g of ciGames(tid).reverse()) { const r = ciWL(g.h === tid ? g.hs : g.as, g.h === tid ? g.as : g.hs)[0]; if (k && r !== k) break; k = r; n++; } return n ? k + n : '—'; }
const CI_TEAM = [ // label, value, fewer is better, whole number, needs the yards kept with the team
  ['Points a game', t => t.pf / played(t)], ['Points allowed', t => t.pa / played(t), 1], ['Yards a game', t => (t.ts.p + t.ts.r) / t.ts.n, 0, 0, 1], ['Yards allowed', t => (t.ts.op + t.ts.or) / t.ts.n, 1, 0, 1],
  ['Passing yards', t => t.ts.p / t.ts.n, 0, 0, 1], ['Passing allowed', t => t.ts.op / t.ts.n, 1, 0, 1], ['Rushing yards', t => t.ts.r / t.ts.n, 0, 0, 1], ['Rushing allowed', t => t.ts.or / t.ts.n, 1, 0, 1],
  ['Sacks', t => t.ts.sk, 0, 1, 1], ['Takeaways', t => t.ts.tk, 0, 1, 1], ['Giveaways', t => t.ts.to, 1, 1, 1], ['Turnover margin', t => t.ts.tk - t.ts.to, 0, 1, 1],
];
function ciTeamStat(i, t) { const [, f, low, whole, ts] = CI_TEAM[i], has = x => played(x) > 0 && (!ts || x.ts?.n); if (!has(t)) return null; const a = L.teams.filter(has), v = f(t), r = 1 + a.filter(x => (f(x) - v) * (low ? -1 : 1) > 1e-9).length; return { v: whole ? v : v.toFixed(1), r, n: a.length }; }
const ciTeamTile = (i, t, label) => { const x = ciTeamStat(i, t); return ciTile(label, x ? x.v : '—', x ? ciGood(x.r, Math.max(8, x.n)) : ''); };
const ciGroup = t => L.college ? collegeConfRank(t.conf) : standings(t.conf).divs[t.div], ciGroupName = t => L.college ? C260_CONF[t.conf] : `${CONFS[t.conf]} ${DIVS[t.div]}`;
function ciSeed(t) { // where the season stands: the live order until the playoffs, the real seed after
  const s = L.phase === 'post' || L.phase === 'off' ? L.seeds?.[t.conf]?.indexOf(t.id) ?? -1 : standings(t.conf).seeds.indexOf(t); if (L.phase === 'post' || L.phase === 'off') return L.champ === t.id && L.phase === 'off' ? ['Won it', 'good'] : s < 0 ? ['Missed', 'badc'] : L.phase === 'post' && L.alive?.[t.conf] && !L.alive[t.conf].includes(t.id) ? ['Out', 'badc'] : ['No. ' + (s + 1), 'good'];
  return [ciOrd(s + 1), s < 7 ? 'good' : ''];
}
function ciPreTiles(t) { // no games yet: how good the team is on paper
  const g = ciStrength(), mine = g[L.teams.indexOf(t)], all = g.map(x => avg(x.slice(0, 7), v => v)), v = avg(mine.slice(0, 7), x => x), rk = (a, x) => 1 + a.filter(y => y > x + 1e-9).length;
  return ciTiles([ciTile('Team', Math.round(v), ciGood(rk(all, v), g.length)), ...['QB', 'Runners', 'Receivers', 'Off. line', 'Def. line', 'Linebackers', 'Secondary'].map((n, i) => ciTile(n, Math.round(mine[i]), ciGood(rk(g.map(x => x[i]), mine[i]), g.length)))]);
}
function ciTeamTiles(t) { if (!played(t)) return ciPreTiles(t);
  const g = ciGroup(t), place = g.indexOf(t) + 1, on = played(t) > 0, first = L.college
    ? [ciTile('Record', recStr(t), ciNote(`${t.dw}-${t.dl} conf.`)), ciTile('National', on ? '#' + (collegeRank().indexOf(t) + 1) : '—', ciNote(`of ${L.teams.length}`)), ciTile('Conference', on ? ciOrd(place) : '—', ciNote(`of ${g.length}`))]
    : [ciTile('Record', recStr(t), ciNote(`${t.dw}-${t.dl} division`)), ciTile('Division', on ? ciOrd(place) : '—', ciNote(ciGroupName(t))), (() => { const [v, c] = on ? ciSeed(t) : ['—', '']; return ciTile(['post', 'off'].includes(L.phase) ? 'Playoffs' : 'Conference', v, `<em class="${c}">${L.phase === 'reg' && on ? c ? 'Playoffs' : 'Not in yet' : CONFS[t.conf]}</em>`); })()];
  return ciTiles([...first, ciTile('Streak', ciStreak(t.id)), ciTeamTile(0, t, 'Points/game'), ciTeamTile(1, t, 'Allowed'), ciTeamTile(2, t, 'Yards/game'), ciTeamTile(3, t, 'Yds allowed')]);
}
const ciTeamTitle = t => esc(L.college ? t.city + ' ' + t.name : tname(t.id));
function ciTeamPanel() {
  const t = T(me()), last = v2Career()?.history?.[0], was = !played(t) && last && last.team === t.id ? `Last season: ${last.rec}. ` : '';
  return v2Panel('', ciHead(ciTeamTitle(t), [[L.college ? 'team-menu' : 'team', 'Team page'], ['roster', 'Roster'], ['schedule', 'Schedule']]) + ciTeamTiles(t) + `<p class="v2muted cinote">${was}${played(t) ? '' : 'Starters’ ratings. '}Ranked among ${L.teams.length} teams.</p>`, 'cihome');
}
function ciStandings(t = T(me()), full) {
  const g = ciGroup(t), at = g.indexOf(t), a = full || g.length <= 5 ? g : at < 5 ? g.slice(0, 5) : [...g.slice(0, 4), t];
  return v2Panel(esc(ciGroupName(t)), v2Rows(a.map(x => `<div class="v2schedulegame ${x === t ? 'current' : ''}"><b>${g.indexOf(x) + 1}</b>${helmet(x, 27)}<span>${esc(ciName(x))}</span><small>${L.college ? `${x.dw}-${x.dl} conf.` : `${x.dw}-${x.dl} div.`}</small><strong>${recStr(x)}</strong></div>`)));
}
const CI_LEAD = [['Passing', 'py', 'yd'], ['Rushing', 'ry', 'yd'], ['Receiving', 'rcy', 'yd'], ['Tackles', 'tk', ''], ['Sacks', 'sk', ''], ['Interceptions', 'int', '']];
function ciLeaders(tid = me()) {
  const r = roster(tid), rows = CI_LEAD.map(([n, k, u]) => { const p = r.filter(p => p.st?.[k] > 0).sort((a, b) => b.st[k] - a.st[k])[0]; return p ? `<button class="v2playerrow cilead" ${ciBtn(p)}><b>${n}</b><span>${esc(full(p))}</span><strong>${v2Num(p.st[k])}${u ? ' ' + u : ''}</strong></button>` : ''; }).join('');
  return v2Panel('Team leaders', rows ? `<div class="v2rows">${rows}</div>` : '<p class="v2muted">Leaders show up after the first game.</p>');
}
function ciNext(n = 4) { // your last game and the next ones
  const t = me(), all = L.sched.slice(1).map((wk, i) => ({ w: i + 1, g: wk?.find(g => g.h === t || g.a === t) })), post = L.college ? L.college.post.map(x => [C260_STAGES[x.stage], x.games]) : (L.po || []).map((x, i) => [['Wild card', 'Division', 'Conference', 'Title game'][i], x]), list = [...all, ...post.map(([w, gs]) => ({ w, g: gs.find(g => g.h === t || g.a === t) })).filter(x => x.g)];
  let at = list.findIndex(x => x.g ? x.g.hs === undefined : typeof x.w === 'number' && L.phase === 'reg' && x.w >= L.week); if (at < 0) at = list.length; const from = clamp(at - 1, 0, Math.max(0, list.length - n));
  return v2Panel('Schedule', v2Rows(list.slice(from, from + n).map((x, i) => { const w = typeof x.w === 'number' ? 'WK ' + x.w : x.w; if (!x.g) return `<div class="v2schedulegame"><b>${w}</b><span>Bye week</span></div>`; const h = x.g.h === t, o = T(h ? x.g.a : x.g.h), done = x.g.hs !== undefined, [r, c] = done ? ciWL(h ? x.g.hs : x.g.as, h ? x.g.as : x.g.hs) : []; return `<div class="v2schedulegame ${from + i === at ? 'current' : ''}"><b>${w}</b>${helmet(o, 27)}<span>${h ? 'vs' : 'at'} ${esc(ciName(o))}</span>${done ? `<strong class="${c}">${r} ${h ? x.g.hs : x.g.as}–${h ? x.g.as : x.g.hs}</strong>` : `<small>${recStr(o)}</small>`}</div>`; })) + (L.last ? v2Button(L.college ? 'c260box' : 'v2last', 'Last game box score', 'v2subtle') : ''));
}
const CI_GROUPS = [['Quarterback', ['QB']], ['Running backs', ['RB']], ['Receivers', ['WR', 'TE']], ['Offensive line', ['OT', 'IOL']], ['Defensive line', ['DL']], ['Linebackers', ['LB']], ['Secondary', ['DB']], ['Kicker', ['K']]];
let ciGrpMemo = {};
function ciStrength() { // every team's starters, unit by unit
  const id = [L.year, L.phase, L.week, L.round, L.college?.stage, NEXT_ID].join(); if (ciGrpMemo.id !== id || ciGrpMemo.L !== L) ciGrpMemo = { id, L, a: L.teams.map(x => { const lu = lineup(x.id); return CI_GROUPS.map(([, ps]) => avg(ps.flatMap(k => lu[k] || []), p => 35 + raw(p) * 13)); }) }; return ciGrpMemo.a;
}
function ciGroups(t) {
  const a = ciStrength(), mine = a[L.teams.indexOf(t)]; return v2Panel('Position strength', `<div class="cifull">${CI_GROUPS.map(([n], i) => { const r = 1 + a.filter(x => x[i] > mine[i] + 1e-9).length; return `<div class="cxres"><span>${n}</span><b>${Math.round(mine[i])}</b><i class="cirk ${ciHeat(r, a.length)}">${ciOrd(r)}</i></div>`; }).join('')}</div>`);
}
function ciInjured() { const a = roster(me()).filter(p => p.inj).sort((x, y) => raw(y) - raw(x)); return v2Panel('Injuries', a.length ? `<div class="v2rows">${a.map(p => `<button class="v2playerrow" ${ciBtn(p)}><b>${spotOf(p)}</b><span>${esc(full(p))}<small>${esc((p.inj.n || 'injured').replace(/^./, c => c.toUpperCase()))}</small></span><strong>${p.inj.play ? 'Playing hurt' : p.inj.w > 0 && p.inj.w < 30 ? plural(Math.ceil(p.inj.w), 'week') : 'Out'}</strong></button>`).join('')}</div>` : '<p class="v2muted">Everybody is healthy.</p>'); }
function ciStaff(t) { const row = (n, c, x) => c?.fn ? `<div class="cxres"><span><b>${esc(cname(c))}</b><small>${n}</small></span><small>${esc(x || '')}</small></div>` : ''; return v2Panel('Coaches', row('Head coach', t.coach, recStr(t) + ' this season') + row('Offensive coordinator', t.oc, t.coach.os) + row('Defensive coordinator', t.dc, t.coach.ds)); }
function ciTeamTable(t) { return v2Panel('Team stats', CI_TEAM.some((_, i) => ciTeamStat(i, t)) ? `<div class="cifull">${CI_TEAM.map(([n], i) => { const x = ciTeamStat(i, t); return x ? `<div class="cxres"><span>${n}</span><b>${x.v}</b><i class="cirk ${ciHeat(x.r, x.n)}">${ciOrd(x.r)}</i></div>` : ''; }).join('')}</div>` : '<p class="v2muted">Team stats show up after the first game.</p>'); }
function ciTeamPage() { const t = T(me()); return v2Panel(ciTeamTitle(t), ciTeamTiles(t), 'cihome') + ciTeamTable(t) + `<div class="cxtwo">${ciStandings(t, 1)}${ciLeaders()}</div>` + ciGroups(t) + `<div class="cxtwo">${ciNext(5)}<div class="cxstack">${ciInjured()}${ciStaff(t)}</div></div>`; }

// ---- where they show ----
Object.assign(careerTabs, { stats: () => ciStatsPage(), team: () => ciTeamPage() }); Object.assign(careerTitles, { stats: 'My stats', team: 'My team' });
// College: Team opens on the team, Career on your numbers, and the old menu cards are buttons above them.
const ciCollegeQB = () => !!L?.collegeCareer && !!P(L.collegeCareer.pid);
{ const old = c302CollegeGroupPage; c302CollegeGroupPage = function (tab) {
  if (!ciCollegeQB() || tab === 'league-menu') return old(tab); const done = L.college.stage === 'complete', b = a => `<div class="v2row cilinks">${a.filter(Boolean).map(([k, n]) => v2Button(k, n)).join('')}</div>`;
  if (tab === 'team-menu') return b([['c260tab|roster', 'Roster'], ['c260tab|schedule', 'Schedule'], ['c270hub|scout', 'Scouting report'], ['c270hub|directory', 'Compare players'], ['c260tab|training', 'Development']]) + ciTeamPage();
  return b([['c260tab|training', 'Development'], ['c260tab|careerhistory', 'Career history'], ['c270hub|history', 'Old rosters'], ['c270hub|records', 'Record book'], ['v3summary', 'Season card'], done && ['c260tab|draft', 'NFL draft']]) + ciStatsPage();
}; }
{ const old = c302CollegeGroups; c302CollegeGroups = function () { const a = old(); if (L.collegeCareer) { a[1][2] = a[1][2].filter(k => k !== 'training').concat('schedule'); a[2][2] = a[2][2].filter(k => k !== 'schedule'); a[3][2] = [...a[3][2], 'training']; } return a; }; }
// The roster page was only reachable for a dynasty; a quarterback gets the same page to read.
{ const old = collegeHub; collegeHub = function () { const h = old(); if (!ciCollegeQB() || UI.c260tab !== 'roster') return h; const nav = h.match(/<nav class="s231-tabbar c302-main-nav">[\s\S]*?<\/nav>/)?.[0] || ''; return v2Shell('Roster', esc(tname(me())) + ' · ' + L.year, nav + collegeRosterPage(), polBtn('c260exit', 'Save & exit'), 'COLLEGE FOOTBALL'); }; }
function ciCollegeHome(html) { // the panels that were a line each become the strips; the last game is in the schedule
  const p = P(L.collegeCareer.pid), at = html.indexOf('<section', 10), tail = html.match(/<\/section>((?:<div class="v2row">|<button)[\s\S]*)$/), t = T(me()), hero = `<div class="v2hero"><div class="v2heronum">${c270OVR(p)}<small>OVERALL</small>${starH(stars(p))}<small class="cxpot">POTENTIAL ${Math.round(35 + p.pot * 13)}</small></div><div class="v2heroname"><small>QB · #${p.num} · ${collegeClass(p)}</small><h2>${esc(full(p))}</h2><p>${esc(t.city)} · ${recStr(t)} · Depth chart: ${esc(c271Status())}</p></div>${helmet(t, 80)}</div>`;
  return html.slice(0, at) + hero + ciSeasonPanel(p) + ciTeamPanel() + `<div class="cxtwo">${ciStandings()}${ciLeaders()}</div>` + ciNext(4) + (tail ? tail[1] : '');
}
{ const old = c270CollegeHome; c270CollegeHome = function () { const h = old(); return ciCollegeQB() ? ciCollegeHome(h) : h; }; }

// ---- college numbers that were not kept before ----
const CI_POST = { conference: 'CONF', bowl: 'BOWL', round1: 'RD 1', quarter: 'QTR', semi: 'SEMI', title: 'TITLE' };
{ const old = collegeBook; collegeBook = function (g, G) {
  const stage = L.college.stage, out = old(g, G); if (stage === 'regular' && G.tot) [T(g.h), T(g.a)].forEach((t, i) => { const m = G.tot[i], o = G.tot[1 - i], s = t.ts ||= {}; for (const [k, v] of Object.entries({ n: 1, p: m.p, r: m.r, op: o.p, or: o.r, sk: o.sk, tk: o.to, to: m.to })) s[k] = (s[k] || 0) + (v || 0); });
  const p = L.collegeCareer && P(L.collegeCareer.pid), i = g.h === me() ? 0 : g.a === me() ? 1 : -1, b = p && i >= 0 && G.box[p.id]; if (b) { if (p.gl?.y !== L.year) p.gl = { y: L.year, g: [] }; p.gl.g.push([stage === 'regular' ? L.week : CI_POST[stage], i ? g.h : g.a, i ? 0 : 1, gameScore('QB', b), dayLine('QB', b), G.sc[i], G.sc[1 - i]]); }
  return out;
}; }
{ const old = collegeNewYear; collegeNewYear = function (...a) { const y = L.year, out = old(...a); if (L.year !== y) { for (const t of L.teams) delete t.ts; save(); render(); } return out; }; }
if (L) render();
