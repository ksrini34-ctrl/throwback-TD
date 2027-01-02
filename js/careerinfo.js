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
  return v2Panel('', ciHead(!S.s.gp ? 'Your ratings' : S.now ? 'Your season' : `Your ${S.y} season`, [[L.college ? 'mystats' : 'stats', 'All my stats'], ['training', xp ? `Train (${v2Num(xp)} XP)` : isTest(p) ? 'Ratings' : 'Train']]) + (S.s.gp ? ciSeasonTiles(p, S) : ciRatings(p))
    + `<p class="v2muted cinote">${S.now && S.s.gp ? `${plural(S.s.gp, 'game')}, ranked among quarterbacks. ` : ''}${ciCareerLine(p)}.</p>`, 'cihome');
}

// ---- every number you have ----
// [label, value, digits, needs enough throws to rank (or 'run' for enough runs), fewer is better, only shown when there is one]
const ciPer = (k, by) => s => s[by] ? (s[k] || 0) / s[by] : 0, ciPct = (k, by) => s => 100 * ciPer(k, by)(s), ciAll = (...ks) => s => sum(ks, k => s[k] || 0);
const CI_BOOK = {
  Passing: [['Completions', s => s.pc], ['Attempts', s => s.pa], ['Completion %', ciPct('pc', 'pa'), 1, 1], ['Yards', s => s.py], ['Yards a pass', ciPer('py', 'pa'), 1, 1], ['Yards a game', ciPer('py', 'gp'), 1, 1], ['Touchdowns', s => s.ptd], ['Touchdown %', ciPct('ptd', 'pa'), 1, 1], ['Interceptions', s => s.pin, 0, 1, 1], ['Interception %', ciPct('pin', 'pa'), 1, 1, 1], ['Passer rating', s => passerRate(s), 1, 1], ['Passes of 20+', s => s.p20s], ['Longest pass', s => s.plg], ['Times sacked', s => s.psk, 0, 1, 1]],
  Rushing: [['Runs', s => s.ra], ['Yards', s => s.ry], ['Yards a run', ciPer('ry', 'ra'), 1, 'run'], ['Yards a game', ciPer('ry', 'gp'), 1, 1], ['Touchdowns', s => s.rtd], ['Runs of 10+', s => s.r10s], ['Longest run', s => s.rlg], ['Yards after contact', s => s.ryc], ['Broken tackles', s => s.brk], ['Fumbles', s => s.fum, 0, 1, 1]],
  Receiving: [['Targets', s => s.tg], ['Catches', s => s.rc], ['Yards', s => s.rcy], ['Touchdowns', s => s.rctd], ['Longest catch', s => s.rclg]],
  'All together': [['Games', s => s.gp], ['Total yards', ciAll('py', 'ry', 'rcy')], ['Total touchdowns', ciAll('ptd', 'rtd', 'rctd')], ['Turnovers', ciAll('pin', 'fum'), 0, 1, 1], ['Tackles', s => s.tk, 0, 0, 0, 1], ['Forced fumbles', s => s.ff, 0, 0, 0, 1]],
};
function ciBookRank(p, row, Q) { const [, f, , rate, low] = row, a = rate === 'run' ? Q.reg.filter(q => (q.st.ra || 0) >= 2 * Math.max(1, played(T(q.tid)))) : rate ? Q.reg : Q.all, v = f(p.st) || 0; if (!a.includes(p) || !low && !(v > 0)) return 0; return 1 + a.filter(q => ((f(q.st) || 0) - v) * (low ? -1 : 1) > 1e-9).length; }
function ciBook(s, p) { // every number of one season, a career or the playoffs; with p it is this season and gets ranks
  const Q = p && ciQBs(), n = Q ? Math.max(8, Q.reg.length) : 0; return Object.entries(CI_BOOK).filter(([k]) => k !== 'Receiving' || s.tg).map(([k, rows]) => `<h3>${k}</h3><div class="cifull">${rows.filter(r => !r[5] || r[1](s) > 0).map(r => { const v = r[1](s) || 0, rk = Q && r[0] !== 'Games' ? ciBookRank(p, r, Q) : 0; return `<div class="cxres"><span>${r[0]}</span><b>${r[2] ? v.toFixed(r[2]) : v2Num(v)}</b>${Q ? `<i class="cirk ${rk ? ciHeat(rk, n) : ''}">${rk ? ciOrd(rk) : ''}</i>` : ''}</div>`; }).join('')}</div>`).join('');
}
const ciGrade = v => `<strong class="${v >= 7.5 ? 'good' : v < 4 ? 'badc' : ''}">${v >= 10 ? '10' : v.toFixed(1)}</strong>`;
const ciOwn = () => L.college ? L.collegeCareer : L.career;
function ciLogs(p) { const a = { ...(ciOwn()?.logs || {}) }; if (p.gl?.g?.length) a[p.gl.y] = p.gl.g; return a; } // { year: games }
function ciLog(p) {
  const all = ciLogs(p), ys = Object.keys(all).map(Number).sort((a, b) => b - a); if (!ys.length) return v2Panel('Game log', '<p class="v2muted">Your games show up here one by one.</p>'); const y0 = ys.includes(UI.ciYear) ? UI.ciYear : ys[0], a = all[y0], best = Math.max(...a.map(x => x[3]));
  return v2Panel(`Game log ${y0}`, (ys.length > 1 ? `<div class="v2row">${ys.map(y => v2Button('ciyear|' + y, y, y === y0 ? 'selected' : '')).join('')}</div>` : '') + `<p class="v2muted">Your team won ${a.filter(x => x[5] > x[6]).length} and lost ${a.filter(x => x[5] < x[6]).length} of the games you played in. The number on the right is your game score, out of 10.</p>` + v2Rows([...a].reverse().map(([w, o, h, v, l, x, y]) => { const [r, c] = ciWL(x, y); return `<div class="v2schedulegame cilog ${v === best && a.length > 1 ? 'current' : ''}"><b>${typeof w === 'number' ? 'WK ' + w : w}</b>${helmet(T(o), 28)}<span>${h ? 'vs' : 'at'} ${esc(ciName(T(o)))}<small>${esc(l)}</small></span><i class="${c}">${r} ${x}–${y}</i>${ciGrade(v)}</div>`; })));
}
// Your best games. Kept with the career from now on; a career from before starts with the games of its current log.
const CI_BEST = [['py', 'Passing yards', /^\d+\/\d+, (-?\d+) yd/], ['ptd', 'Touchdown passes', /^\d+\/\d+, -?\d+ yd, (\d+) TD/], ['pc', 'Completions', /^(\d+)\//], ['ry', 'Rushing yards', /car, (-?\d+) yd/], ['sc', 'Game score']];
function ciBests(p) {
  const b = { ...(ciOwn()?.best || {}) }; for (const [y, gs] of Object.entries(ciLogs(p))) for (const g of gs) for (const [k, , re] of CI_BEST) { const v = re ? +(g[4].match(re)?.[1] || 0) : g[3]; if (v > (b[k]?.[0] || 0)) b[k] = [v, +y, g[0], g[1]]; } return b;
}
function ciBestHtml(p) {
  const b = ciBests(p), g = CI_BEST.filter(([k]) => b[k]).map(([k, n]) => { const [v, y, w, o] = b[k]; return `<div class="cxres"><span>${n}<small>${typeof w === 'number' ? 'Week ' + w : w}, ${y}, against ${esc(ciName(T(o)))}</small></span><b>${k === 'sc' ? (v >= 10 ? '10' : v.toFixed(1)) : v2Num(v)}</b></div>`; }).join('');
  const ss = ciSeasons(p), top = [['Passing yards', s => s.py], ['Touchdown passes', s => s.ptd], ['Passer rating', s => s.pa >= 100 ? passerRate(s) : 0, 1], ['Rushing yards', s => s.ry]].map(([n, f, d]) => { const c = [...ss].sort((x, z) => (f(z.s) || 0) - (f(x.s) || 0))[0], v = c && f(c.s); return v > 0 ? `<div class="cxres"><span>${n}<small>${c.y}</small></span><b>${d ? v.toFixed(d) : v2Num(v)}</b></div>` : ''; }).join('');
  return `<div class="cxtwo">${v2Panel('Best games', g || '<p class="v2muted">Play a game first.</p>')}${v2Panel('Best seasons', top || '<p class="v2muted">Play a game first.</p>')}</div>`;
}
const ciSeasons = p => [...(p.st?.gp ? [{ y: L.year, t: p.tid, s: p.st }] : []), ...[...(p.car || [])].filter(c => c.s?.gp).sort((a, b) => b.y - a.y)];
function ciPlayoffs(p) { // { year: numbers }; the league itself forgets them every summer
  const a = {}; if (L.college) for (const h of L.collegeCareer.history || []) if (h.po?.gp) a[h.y] = h.po; Object.assign(a, ciOwn()?.poy || {}); if (p.po?.gp) a[L.year] = p.po; return a;
}
const ciName = t => L.college ? t.city : tname(t.id);
const ciTable = rows => `<div class="ciscroll"><table class="qs"><thead><tr><th>Year</th><th>Team</th><th>G</th><th>C/A</th><th>%</th><th>Yards</th><th>TD</th><th>INT</th><th>Rating</th><th>Sacked</th><th>Runs</th><th>Rush yd</th><th>Rush TD</th></tr></thead><tbody>${rows.map(([y, t, s, cl]) => `<tr class="${cl || ''}"><td>${y}</td><td>${t}</td><td>${s.gp || 0}</td><td>${v2Num(s.pc)}/${v2Num(s.pa)}</td><td>${CI_QB.pct[1](s).toFixed(1)}</td><td>${v2Num(s.py)}</td><td>${v2Num(s.ptd)}</td><td>${v2Num(s.pin)}</td><td>${passerRate(s).toFixed(1)}</td><td>${v2Num(s.psk)}</td><td>${v2Num(s.ra)}</td><td>${v2Num(s.ry)}</td><td>${v2Num(s.rtd)}</td></tr>`).join('')}</tbody></table></div>`;
function ciYears(p) {
  const rows = ciSeasons(p).map(c => [c.y, T(c.t) ? esc(T(c.t).ab) : '', c.s]), old = (L.career?.collegeOrigin?.history || []).filter(x => x.s?.gp).map(c => [c.y, 'College', c.s, 'cicol']); if (rows.length > 1) rows.push(['Career', '', ciCareer(p), 'citot']); if (!rows.length && !old.length) return '';
  const po = Object.entries(ciPlayoffs(p)).sort((a, b) => b[0] - a[0]).map(([y, s]) => [y, '', s]); if (po.length > 1) po.push(['Career', '', addSt(po.map(x => x[2])), 'citot']);
  return v2Panel('Season by season', ciTable([...rows, ...old])) + (po.length ? v2Panel(L.college ? 'Postseason by year' : 'Playoffs by year', ciTable(po)) : '');
}
// ---- everything you have won, on one page ----
// Each entry: { k: name, art: its trophy, n: how many, ys: the years that are known }. Nothing shows before awards night opens it.
function ciWon(p) {
  const got = {}, col = !!L.college, sealed = lpSealed(), add = (k, art, y) => { const x = got[k] || (got[k] = { k, art, n: 0, ys: [] }); x.n++; if (y) x.ys.push(y); };
  const school = list => { for (const h of list || []) { if (sealed && h.y === L.year) continue; if (h.title) add('College championship', 'ring', h.y); for (const a of h.aw || []) { const n = String(a).replace(/^\d{4} /, ''); add(n, /heisman/i.test(n) ? 'mvp' : /all-america/i.test(n) ? 'shield' : 'man', h.y); } } };
  if (col) school(L.collegeCareer.history);
  else {
    const me1 = L.career?.pid ?? p.id, seasons = [...(L.hist || []).map(h => [h.y, h.aw]), ...(L.aw && !(L.hist || []).some(h => h.y === L.year) && ['post', 'off'].includes(L.phase) ? [[L.year, L.aw]] : [])].filter(([y]) => !(sealed && y === L.year));
    const rings = (L.career?.history || []).filter(h => h.rings).map(h => h.y); for (let i = 0; i < (p.rg || 0); i++) add('Championship', 'ring', rings[i]);
    for (const a of p.aw || []) { const y = +String(a).slice(0, 4), w = awardOf(String(a).slice(5)); if (!(sealed && y === L.year)) add(w.n, w.art, y); }
    for (const [k, n, of, total] of [['All-Pro', 'All-Pro', a => a?.pro, p.ap], ['All-Pro second team', 'All-Pro second team', a => a?.x?.pro2, p.ap2]]) {
      const ys = seasons.filter(([, a]) => (of(a)?.QB || []).some(x => x.id === me1)).map(([y]) => y); for (let i = 0; i < (total || 0) - (sealed && (of(L.aw)?.QB || []).some(x => x.id === me1) ? 1 : 0); i++) add(k, 'shield', ys[i]);
    }
    const bowls = [...(p.pb || [])]; if (L.stars && !bowls.includes(L.stars.y) && (L.stars.c || []).some(c => c.QB?.includes(me1))) bowls.push(L.stars.y); // picked before the years were kept
    for (let i = 0; i < Math.max(p.as || 0, bowls.length); i++) add('Pro Bowl', 'star', bowls[i]); for (let i = 0; i < (p.asm || 0); i++) add('Pro Bowl MVP', 'star');
    school(L.career?.collegeOrigin?.history);
  }
  const order = ['Championship', 'Most valuable player', 'College championship', 'Heisman Trophy', 'All-Pro', 'Pro Bowl'], at = k => { const i = order.indexOf(k); return i < 0 ? order.length : i; };
  return Object.values(got).sort((a, b) => at(a.k) - at(b.k));
}
const ciWonLine = a => a.map(x => `${x.n} ${x.k === 'Most valuable player' ? 'MVP' : x.k === 'Championship' ? (x.n > 1 ? 'rings' : 'ring') : x.k === 'Pro Bowl' && x.n > 1 ? 'Pro Bowls' : x.k}`).join(' · ');
function ciAwardsPage() {
  const p = ciMe(); if (!p) return v2Panel('My awards', '<p>Nothing yet.</p>'); const a = ciWon(p), t = T(me()), col = !!L.college;
  const when = x => { const ys = [...new Set(x.ys)].sort(), more = x.n - x.ys.length; return [ys.join(', '), more > 0 && ys.length ? `and ${more} earlier` : ''].filter(Boolean).join(' '); };
  const shelf = a.length ? `<div class="ciwon">${a.map(x => `<div>${trophy(x.art, t)}<b>${esc(x.k)}${x.n > 1 ? ` <i>×${x.n}</i>` : ''}</b><small>${esc(when(x))}</small></div>`).join('')}</div>`
    : `<p class="v2muted">Nothing on the shelf yet. ${col ? 'Awards come after the season.' : 'Pro Bowls, All-Pros and awards are handed out after the last week of the regular season.'}</p>`;
  const years = {}; for (const x of a) for (const y of x.ys) (years[y] ||= []).push(x.k);
  const list = Object.keys(years).sort((x, y) => y - x).map(y => `<div class="cxres"><span><b>${y}</b></span><small>${esc(years[y].join(', '))}</small></div>`).join('');
  return v2Panel('', shelf) + (list ? v2Panel('Year by year', list) : '');
}
const CI_MENU = [['season', 'This season'], ['games', 'Game log'], ['career', 'Career'], ['best', 'Bests and honors'], ['all', 'Everything']];
const ciMe = () => L.college ? P(L.collegeCareer?.pid) : v2QB() || L.career?.fin;
function ciStatsPage() {
  const p = ciMe(); if (!p) return v2Panel('My stats', '<p>No stats yet.</p>'); const k = CI_MENU.some(x => x[0] === UI.ciSub) ? UI.ciSub : 'season', on = x => k === 'all' || k === x, S = ciSeason(p), c = ciCareer(p), po = ciPlayoffs(p)[S.y];
  return `<div class="cxsub cistat" role="group">${CI_MENU.map(([x, n]) => v2Button('cisub|' + x, n, x === k ? 'selected' : '')).join('')}</div>`
    + (on('season') ? v2Panel(`${S.y} season`, ciSeasonTiles(p, S) + (S.s.gp ? `<p class="v2muted cinote">${plural(S.s.gp, 'game')}.${S.now ? ' Ranked among quarterbacks.' : ''}</p>` + ciBook(S.s, S.now && !L.career?.done ? p : null) : '<p class="v2muted cinote">Your first numbers show up after your first game.</p>')) + (po ? v2Panel(`${S.y} ${L.college ? 'postseason' : 'playoffs'}`, ciBook(po)) : '') : '')
    + (on('games') ? ciLog(p) : '')
    + (on('career') ? (c.gp ? v2Panel('Career totals', ciTiles([ciTile('Games', c.gp), ...['py', 'ptd', 'pin', 'rate', 'pct', 'ry', 'rtd'].map(k => ciTile(CI_QB[k][0], ciNum(k, c)))]) + ciBook(c)) : v2Panel('Career totals', '<p class="v2muted">Your career starts with your first game.</p>')) + ciYears(p) : '')
    + (on('best') ? ciBestHtml(p) + v2Panel('Honors', `<p class="v2yellow">${esc(ciWonLine(ciWon(p)) || 'No awards yet.')}</p>` + v2Button(ciTab('awards'), 'Open my awards')) : '');
}
Object.assign(ACT, { cisub(k) { UI.ciSub = k; render(); }, ciyear(y) { UI.ciYear = +y; render(); } });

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
  const id = [L.year, L.phase, L.week, L.round, L.college?.stage, NEXT_ID].join(); if (ciGrpMemo.id !== id || ciGrpMemo.L !== L) ciGrpMemo = { id, L, a: L.teams.map(x => { const lu = lineup(x.id); return CI_GROUPS.map(([, ps]) => avg(ps.flatMap(k => lu[k] || []), p => ovrOf(raw(p)))); }) }; return ciGrpMemo.a;
}
function ciInjured() { const a = roster(me()).filter(p => p.inj).sort((x, y) => raw(y) - raw(x)); return v2Panel('Injuries', a.length ? `<div class="v2rows">${a.map(p => `<button class="v2playerrow" ${ciBtn(p)}><b>${spotOf(p)}</b><span>${esc(full(p))}<small>${esc((p.inj.n || 'injured').replace(/^./, c => c.toUpperCase()))}</small></span><strong>${p.inj.play ? 'Playing hurt' : p.inj.w > 0 && p.inj.w < 30 ? plural(Math.ceil(p.inj.w), 'week') : 'Out'}</strong></button>`).join('')}</div>` : '<p class="v2muted">Everybody is healthy.</p>'); }
function ciStaff(t) { const row = (n, c, x) => c?.fn ? `<div class="cxres"><span><b>${esc(cname(c))}</b><small>${n}</small></span><small>${esc(x || '')}</small></div>` : ''; return v2Panel('Coaches', row('Head coach', t.coach, recStr(t) + ' this season') + row('Offensive coordinator', t.oc, t.coach.os) + row('Defensive coordinator', t.dc, t.coach.ds)); }

// ---- where they show ----
Object.assign(careerTabs, { stats: () => ciStatsPage(), team: () => tmPage(), awards: () => ciAwardsPage() }); Object.assign(careerTitles, { stats: 'My stats', team: 'My team', awards: 'My awards' });
// College: My stats has its own button, and Team opens on the team with the old menu cards as buttons above it.
const ciCollegeQB = () => !!L?.collegeCareer && !!P(L.collegeCareer.pid);
{ const old = c302CollegeGroupPage; c302CollegeGroupPage = function (tab) {
  if (!ciCollegeQB() && tab === 'team-menu') return tmPage(old(tab)); if (!ciCollegeQB() || tab === 'league-menu') return old(tab); const done = L.college.stage === 'complete', b = a => `<div class="v2row cilinks">${a.filter(Boolean).map(([k, n]) => v2Button(k, n)).join('')}</div>`;
  if (tab === 'team-menu') return b([['c260tab|roster', 'Roster'], ['c260tab|schedule', 'Schedule'], ['c270hub|scout', 'Scouting report'], ['c270hub|directory', 'Compare players'], ['c260tab|training', 'Development']]) + tmPage();
  return c302Menu([['c260tab|training', 'Development', 'Train and customize your quarterback'], ['c270hub|history', 'Historical rosters', 'Browse prior seasons'], ['c270hub|records', 'Record book', 'Single game, season and career records'], ['v3summary', 'Season card', 'View or export a season'], done && ['c260tab|draft', 'NFL draft', 'Declare or return for another season']]);
}; }
{ const old = c302CollegeGroups; c302CollegeGroups = function () { const a = old(); if (L.collegeCareer) { a[1][2] = a[1][2].filter(k => k !== 'training').concat('schedule'); a[2][2] = a[2][2].filter(k => k !== 'schedule'); a[3][2] = [...a[3][2].filter(k => k !== 'careerhistory'), 'training']; a.splice(1, 0, ['mystats', 'My stats', ['mystats', 'careerhistory']]); } return a; }; }
// The roster page was only reachable for a dynasty; a quarterback gets the same page to read.
{ const old = collegeHub; collegeHub = function () { const h = old(), page = { roster: ['Roster', collegeRosterPage], mystats: ['My stats', ciStatsPage], awards: ['My awards', ciAwardsPage] }[UI.c260tab]; if (!ciCollegeQB() || !page) return h; const nav = h.match(/<nav class="s231-tabbar c302-main-nav">[\s\S]*?<\/nav>/)?.[0] || ''; return v2Shell(page[0], esc(tname(me())) + ' · ' + L.year, nav + page[1](), polBtn('c260exit', 'Save & exit'), 'COLLEGE FOOTBALL'); }; }
function ciCollegeHome(html) { // the panels that were a line each become the strips; the last game is in the schedule
  const p = P(L.collegeCareer.pid), at = html.indexOf('<section', 10), tail = html.match(/<\/section>((?:<div class="v2row">|<button)[\s\S]*)$/), t = T(me()), hero = `<div class="v2hero"><div class="v2heronum">${c270OVR(p)}<small>OVERALL</small><small class="cxpot">${reachBar(p)}</small></div><div class="v2heroname"><small>QB · #${p.num} · ${collegeClass(p)}</small><h2>${esc(full(p))}</h2><p>${esc(t.city)} · ${recStr(t)} · Depth chart: ${esc(c271Status())}</p></div>${helmet(t, 80)}</div>`;
  return html.slice(0, at) + hero + ciSeasonPanel(p) + ciTeamPanel() + `<div class="cxtwo">${ciStandings()}${ciLeaders()}</div>` + ciNext(4) + (tail ? tail[1] : '');
}
{ const old = c270CollegeHome; c270CollegeHome = function () { const h = old(); return ciCollegeQB() ? ciCollegeHome(h) : h; }; }

// ---- numbers that were not kept before ----
// Your playoff numbers by year, the game logs of past seasons and your best games stay with the career.
function ciKeep(p, G, w, opp) {
  const c = ciOwn(), b = G.box[p.id]; if (!c || !b) return; if (G.po || L.phase === 'post') (c.poy ||= {})[L.year] = { ...p.po };
  const k = c.best ||= {}; for (const [key] of CI_BEST) { const v = key === 'sc' ? gameScore('QB', b) : b[key] || 0; if (v > (k[key]?.[0] || 0)) k[key] = [v, L.year, w, opp]; }
}
function ciOldLog(p) { if (p.gl?.g?.length && p.gl.y !== L.year) (ciOwn().logs ||= {})[p.gl.y] = p.gl.g; } // before a new season starts its own log
{ const old = logGame; logGame = function (g, G) { const p = L.mode === 'player' && !L.college && g.h < 32 ? v2QB() : null, mine = p && (g.h === me() || g.a === me()) && G.box[p.id]; if (mine) { ciOwn().best ||= ciBests(p); ciOldLog(p); } const n = p?.gl?.y === L.year ? p.gl.g.length : 0, out = old(g, G); if (mine && (p.gl?.y !== L.year || p.gl.g.length === n)) { // hurt or benched before the end: he is off the final lineup, but he played
    const i = g.h === me() ? 0 : 1; if (p.gl?.y !== L.year) p.gl = { y: L.year, g: [] }; p.gl.g.push([G.po ? ['WC', 'Div', 'Conf', 'Title'][L.round] : L.week, i ? g.h : g.a, i ? 0 : 1, gameScore('QB', mine), dayLine('QB', mine), G.sc[i], G.sc[1 - i]]); }
  if (mine) ciKeep(p, G, p.gl.g.at(-1)?.[0] ?? L.week, g.h === me() ? g.a : g.h); return out; }; }
const CI_POST = { conference: 'CONF', bowl: 'BOWL', round1: 'RD 1', quarter: 'QTR', semi: 'SEMI', title: 'TITLE' };
{ const old = collegeBook; collegeBook = function (g, G) {
  const stage = L.college.stage, out = old(g, G); if (stage === 'regular' && G.tot) [T(g.h), T(g.a)].forEach((t, i) => { const m = G.tot[i], o = G.tot[1 - i], s = t.ts ||= {}; for (const [k, v] of Object.entries({ n: 1, p: m.p, r: m.r, op: o.p, or: o.r, sk: o.sk, tk: o.to, to: m.to })) s[k] = (s[k] || 0) + (v || 0); });
  const p = L.collegeCareer && P(L.collegeCareer.pid), i = g.h === me() ? 0 : g.a === me() ? 1 : -1, b = p && i >= 0 && G.box[p.id]; if (b) { L.collegeCareer.best ||= ciBests(p); ciOldLog(p); if (p.gl?.y !== L.year) p.gl = { y: L.year, g: [] }; p.gl.g.push([stage === 'regular' ? L.week : CI_POST[stage], i ? g.h : g.a, i ? 0 : 1, gameScore('QB', b), dayLine('QB', b), G.sc[i], G.sc[1 - i]]); ciKeep(p, G, p.gl.g.at(-1)[0], i ? g.h : g.a); }
  return out;
}; }
{ const old = collegeNewYear; collegeNewYear = function (...a) { const y = L.year, out = old(...a); if (L.year !== y) { for (const t of L.teams) delete t.ts; save(); render(); } return out; }; }
if (L) render();
