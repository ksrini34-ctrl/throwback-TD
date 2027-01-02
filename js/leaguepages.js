// Three pages of the league center, one look for every mode (franchise, careers, college, online): scores with box scores, power rankings and awards.
// Only the drawing and the box score rows live here. Who ranks where is decided by power() and collegeRank(), who wins what by awards.js.

const lpOnline = () => !!L.online || typeof OL !== 'undefined' && OL.open(), lpN = n => n + sfx(n), lpFlat = n => esc(L.college ? T(n).city : tname(n));
const lpTeamTag = (id, cl, style, body) => v2Franchise() && !L.college && !lpOnline() ? `<button class="plain ${cl}" style="${style}" data-a="team|${id}">${body}</button>` : `<div class="${cl}" style="${style}">${body}</div>`;
const lpMine = g => g.h === me() || g.a === me(), lpPlayed = g => g.hs !== undefined;
// A long page that opened another one comes back to where it was.
function lpGo(set, back) { const b = () => (($('#modal').hidden ? $('#app') : $('#sheet')).querySelector('.v2body,.scr,main')); if (!back) UI.lpY = b()?.scrollTop || 0; set(); slDraw(); const e = b(); if (e) e.scrollTop = back ? UI.lpY || 0 : 0; }

// ---- the weeks ----
function lpWeeks() { // every week with games: k is the key its box scores are kept under
  const out = (L.sched || []).map((g, i) => ({ k: 'w' + i, i, s: String(i), n: 'Week ' + i, g: g || [] })).slice(1).filter(w => w.g.length);
  const po = L.college ? (L.college.post || []).map((r, i) => ({ k: 'p' + i, s: { conference: 'Conf', bowl: 'Bowls', round1: 'Rd 1', quarter: 'Qtr', semi: 'Semi', title: 'Final' }[r.stage] || r.stage, n: C260_STAGES[r.stage], g: r.games })) : (L.po || []).map((g, i) => ({ k: 'p' + i, s: ['WC', 'Div', 'Conf', 'Final'][i], n: ROUND[i], g }));
  return [...out, ...po.filter(w => w.g?.length)];
}
const lpStamp = () => [L.year, L.phase, L.week, L.round, L.college?.stage || ''].join(':');
function lpWeek(all) { // the week on screen: the one that was picked, else the last one with a result
  const now = lpStamp(); if (UI.lpAt !== now) { UI.lpAt = now; UI.lpWk = ''; UI.lpG = ''; } return all.find(w => w.k === UI.lpWk) || all.filter(w => w.g.some(lpPlayed)).at(-1) || all[0];
}
const lpNow = w => L.phase === 'reg' && w.i === L.week;
function lpRecords(upto) { const r = L.teams.map(() => [0, 0, 0]); (L.sched || []).forEach((wk, i) => { if (i <= upto) for (const g of wk || []) if (lpPlayed(g)) { const d = g.hs - g.as; r[g.h][d > 0 ? 0 : d < 0 ? 1 : 2]++; r[g.a][d < 0 ? 0 : d > 0 ? 1 : 2]++; } }); return r.map(x => x[0] + '-' + x[1] + (x[2] ? '-' + x[2] : '')); }

// ---- box scores: what is kept of a game ----
// A row is [name, line, side (0 home, 1 away), position, game score, id]. Rows from older saves only have the first two.
function lpRows(G) {
  return Object.entries(G.box).map(([id, s]) => { const p = P(id), l = p && dayLine(p.pos, s); return !p || l === 'No stats' || l === 'no sacks' ? null : [full(p), l, p.tid === G.h ? 0 : 1, p.pos, Math.round(gameScore(p.pos, s) * 10) / 10, p.id]; }).filter(Boolean);
}
function lpKeep(d, boxes, key, G) { // the quarters, the team numbers and every score, as long as the rows are kept
  const L1 = d.lines || (d.lines = {}); for (const k in L1) if (!boxes[k]) delete L1[k];
  L1[key] = { q: G.line, t: G.tot.map(t => { const o = {}; for (const k of ['p', 'r', 'fd', 'c3', 't3', 'to', 'top']) o[k] = Math.round(t[k] || 0); return o; }), s: (G.sum || []).map(x => [x.q, x.t, x.s, x.n, x.pat ?? -1, x.sc[0], x.sc[1], x.x]) };
}
{ const old = bookResult; bookResult = function (g, G) { // playoff games, which the weekly boxes leave out
  if (L.phase === 'post' && !L.college && !R23.ex && !g.star) { const i = L.po?.[L.round]?.indexOf(g); if (i >= 0) { const d = polData(), k = `p${L.round}:${i}`; d.boxes ||= {}; d.boxes[k] = lpRows(G);
    // Online keeps the last 4 weeks of box scores, playoff rounds included: every playoff round drops the oldest week still there.
    if (L.online) for (const key in d.boxes) if (+key.split(':')[0] <= L.sched.length - 4 + L.round) delete d.boxes[key];
    lpKeep(d, d.boxes, k, G); } } return old(g, G);
}; }
// A game of this week that somebody played is over, though it only counts when the week is simmed. It shows like any finished game.
const lpSeen = g => { const r = !lpPlayed(g) && lpOnline() && OL.open() && olWeek().includes(g) && olRes(g); return r ? { ...g, hs: r.sc[0], as: r.sc[1], ot: r.q > 4, res: r } : g; };
const lpResBox = (g, r) => ({ rows: lpRows({ box: r.box, h: g.h }), q: r.line, t: r.tot.map(t => Object.fromEntries(['p', 'r', 'fd', 'c3', 't3', 'to', 'top'].map(k => [k, Math.round(t[k] || 0)]))), s: [] });
function lpBox(w, i, g) { if (g?.res) return lpResBox(g, g.res); const c = !!L.college, d = c ? L.preview270 : L.polish, k = (c || w.k[0] === 'p' ? w.k : w.i) + ':' + i, b = c ? d?.collegeBoxes : d?.boxes, rows = b?.[k]; return rows ? { rows, ...(d.lines?.[k] || {}) } : null; }
const LP_LINE = ['OT', 'IOL', 'K']; // never the man of the game
function lpStar(w, g, i) { // the man of the game
  if (!lpPlayed(g)) return ''; const r = lpBox(w, i, g)?.rows?.filter(x => x[4] !== undefined && !LP_LINE.includes(x[3]) && (g.hs === g.as || (x[2] ? g.as > g.hs : g.hs > g.as))).sort((a, b) => b[4] - a[4])[0];
  if (r) return `<b>${esc(shortName(r[0]))}</b> ${esc(r[1])}`; const p = g.star && P(g.star); return p ? `Best player: <b>${esc(shortName(full(p)))}</b>` : '';
}

// ---- scores ----
function lpGameCard(w, g, i, o) { // o: rank (place of every team that week), rec, big, tag
  g = lpSeen(g); const done = lpPlayed(g), lv = !done && lpNow(w) && lpOnline() && OL.open() ? lpLive(g) : null, row = s => { const t = T(s ? g.a : g.h), pt = lv ? lv.sc[s ? 1 : 0] : s ? g.as : g.hs, ot = s ? g.hs : g.as, r = o.rank[t.id]; return `<span class="lpside ${done && pt > ot ? 'lpwin' : ''} ${done && pt < ot ? 'lplose' : ''}" style="--tc:${t.c1}">${helmet(t, o.big ? 56 : 32)}<span class="slpname"><b>${r && L.college && r <= 25 ? `<i>${r}</i> ` : ''}${o.big ? lpFlat(t.id) : slName(t)}</b><small>${o.rec[t.id]}${o.big && !L.college ? `, ${lpN(r)} in the rankings` : ''}</small></span>${done || lv ? `<strong>${+pt || 0}</strong>` : ''}</span>`; };
  const star = lpStar(w, g, i), up = done && lpUpset(g, o.rank);
  return `<button class="plain lpcard ${o.big ? 'lpbig' : ''} ${lpMine(g) ? 'slown' : ''}" data-a="lpg|${w.k}:${i}"><span class="lphead"><span>${o.tag || (done ? g.ot ? 'Final, overtime' : 'Final' : lv ? lpLiveTag(lv) : lpNow(w) ? 'This week' : 'To come')}</span>${up ? '<em>Upset</em>' : ''}</span>${row(1)}${row(0)}<span class="lpfoot">${star || (done ? 'Final score' : lv ? 'Live score, updates by itself' : 'Compare the teams')}</span></button>`;
}
// The score of a league game being played now, from the league's live games (OL.info, refreshed every few seconds). Null when none.
function lpLive(g) { const x = OL.info?.games?.find(x => x.slot === olSlot(g) && x.status === 'live' && x.brief?.sc); return x ? x.brief : null; }
function lpLiveTag(b) { const t = Math.max(0, +b.t || 0); return `Live · ${b.q > 4 ? 'overtime' : 'Q' + (+b.q || 1)} ${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}`; }
function lpUpset(g, rank) { const a = rank[g.hs > g.as ? g.h : g.a], b = rank[g.hs > g.as ? g.a : g.h]; return g.hs !== g.as && a && (L.college ? b <= 25 && a - b >= 15 : a - b >= 12); }
function lpScores() {
  const all = lpWeeks(); if (!all.length) return `<section class="slk">${slTop('Scores', '')}<p class="slnote">The schedule is not out yet.</p></section>`;
  const w = lpWeek(all), at = all.indexOf(w); if (UI.lpG) { const [k, i] = UI.lpG.split(':'), x = all.find(z => z.k === k), g = x?.g[+i]; if (g) return lpGame(x, g, +i); UI.lpG = ''; }
  const upto = w.i ? w.i - 1 : 99, order = L.college ? collegeRank(L.teams, upto) : power(upto), rank = {}; order.forEach((t, i) => rank[t.id] = i + 1);
  const rec = w.i && w.g.some(lpPlayed) ? lpRecords(w.i) : L.teams.map(recStr), o = { rank, rec }, list = w.g.map((g, i) => [g, i]), best = ([g]) => rank[g.h] + rank[g.a] + Math.max(rank[g.h], rank[g.a]) * .5;
  const mine = list.find(x => lpMine(x[0])), top = list.filter(x => x !== mine).sort((a, b) => best(a) - best(b)), big = w.g.length > 3 ? [mine, ...top].filter(Boolean).slice(0, 2) : [], conf = T(me()).conf, f = L.college && w.i ? UI.lpF || 'top' : 'all';
  const rest = list.filter(x => !big.includes(x)).filter(([g]) => f === 'all' || (f === 'conf' ? [g.h, g.a].some(t => T(t).conf === conf) : rank[g.h] <= 25 || rank[g.a] <= 25)); if (L.college) rest.sort((a, b) => Math.min(rank[a[0].h], rank[a[0].a]) - Math.min(rank[b[0].h], rank[b[0].a]));
  const off = !L.college && w.i ? L.teams.filter(t => !w.g.some(g => g.h === t.id || g.a === t.id)) : [], n = w.g.filter(g => lpPlayed(lpSeen(g))).length;
  const step = (d, t) => `<button class="plain lpstep" data-a="lpw|${all[at + d]?.k || ''}" aria-label="${t}" ${all[at + d] ? '' : 'disabled'}><i class="lpar ${d < 0 ? 'lparl' : ''}"></i></button>`;
  const strip = `<div class="lpweeks">${step(-1, 'Week before')}<div class="lpstrip" style="--n:${all.length}">${all.map(x => `<button class="plain ${x === w ? 'slon' : ''} ${x.g.some(lpPlayed) ? '' : 'lpahead'}" aria-pressed="${x === w}" aria-label="${x.n}" data-a="lpw|${x.k}">${x.s}</button>`).join('')}</div><select id="lpweek" aria-label="Week">${all.map(x => `<option value="${x.k}" ${x === w ? 'selected' : ''}>${x.n}</option>`).join('')}</select>${step(1, 'Week after')}</div>`;
  const side = L.college && w.i ? slSwitch('Which games', [['top', 'Top 25'], ['conf', 'My conference'], ['all', 'All games']], f, 'lpf') : '';
  return `<section class="slk lps">${slTop(w.n, n === w.g.length ? 'Pick a game for its box score.' : n ? `${n} of ${w.g.length} games are over.` : lpNow(w) ? 'These games are up next. Pick one to compare the teams.' : 'Pick a game to compare the teams.', side)}${strip}${big.length ? `<div class="lpbigs">${big.map(([g, i]) => lpGameCard(w, g, i, { ...o, big: 1, tag: (g === mine?.[0] ? 'Your game' : g === top[0][0] ? 'Game of the week' : 'Also big') + (lpPlayed(g) ? g.ot ? ', final in overtime' : ', final' : '') })).join('')}</div>` : ''}<div class="lpgrid">${rest.map(([g, i]) => lpGameCard(w, g, i, o)).join('')}</div>${rest.length || big.length ? '' : '<p class="slnote">No games here this week.</p>'}${off.length ? `<p class="lpbye"><b>Week off</b>${off.map(t => `<span>${helmet(t, 24)}${esc(t.ab)}</span>`).join('')}</p>` : ''}</section>`;
}

// ---- one game ----
const lpTone = v => v >= 8 ? 'lphi' : v >= 6 ? 'lpok' : v >= 4 ? '' : 'lplow';
function lpHero(w, g) {
  const done = lpPlayed(g), rec = L.teams.map(recStr), side = s => { const t = T(s ? g.a : g.h), pt = s ? g.as : g.hs, ot = s ? g.hs : g.as; return `<div class="lpteam ${done && pt < ot ? 'lplose' : ''}" style="--tc:${t.c1}">${helmet(t, 92)}<span class="slpname"><b>${lpFlat(t.id)}</b><small>${rec[t.id]}, ${s ? 'away' : 'home'}</small></span>${done ? `<strong>${pt}</strong>` : ''}</div>`; };
  return `<div class="lphero">${side(1)}${side(0)}<p>${w.n}${done ? g.ot ? ', final in overtime' : ', final' : ''}</p></div>`;
}
function lpGame(w, g, i) {
  g = lpSeen(g); const back = `<button class="plain lpback" data-a="lpback"><i class="lpar lparl"></i> All ${w.n.toLowerCase().startsWith('week') ? w.n.toLowerCase() : ''} scores</button>`, wrap = h => `<section class="slk lps lpin">${back}${lpHero(w, g)}${h}</section>`;
  if (!lpPlayed(g)) return wrap(lpPreview(g)); const B = lpBox(w, i, g), ab = s => esc(T(s ? g.a : g.h).ab), note = `<p class="slnote">Only the score is left of this game. Full numbers stay for ${lpOnline() ? 'the last 4 weeks' : 'the last few weeks and for all of your games'}.</p>`; if (!B) return wrap(note);
  const names = {}; for (const id of [g.h, g.a]) for (const p of roster(id)) names[full(p)] ??= p; // rows from older saves do not say the team
  const rows = B.rows.map(r => { const p = r[5] !== undefined ? P(r[5]) : names[r[0]]; return { n: r[0], l: r[1], s: r[2] ?? (p ? p.tid === g.h ? 0 : 1 : -1), pos: r[3] || p?.pos || '', v: r[4], p }; }).filter(r => r.l && r.l !== 'No stats' && r.l !== 'no sacks');
  const man = r => { const h = `${r.v === undefined ? '' : `<em class="${lpTone(r.v)}">${r.v === 10 ? 10 : r.v.toFixed(1)}</em>`}<span class="slpname"><b>${esc(r.n)}${r.pos ? ` <i>${r.pos}</i>` : ''}</b><small>${esc(r.l)}</small></span>`; return r.p ? slBtn(r.p, `lpman ${slMine(r.p) ? 'slme' : ''}`, h) : `<div class="lpman">${h}</div>`; };
  const group = (s, n, ps) => { const a = rows.filter(r => r.s === s && ps.includes(r.pos)).sort((x, y) => (y.v ?? 0) - (x.v ?? 0)); return a.length ? `<h4>${n}</h4>${a.map(man).join('')}` : ''; };
  const team = s => `<div class="lpcol"><h3 class="slname">${helmet(T(s ? g.a : g.h), 28)} ${lpFlat(s ? g.a : g.h)}</h3>${group(s, 'Offense', ['QB', 'RB', 'WR', 'TE'])}${group(s, 'Defense', DEF_POS)}${group(s, 'Blocking and kicking', ['OT', 'IOL', 'K'])}</div>`;
  const line = B.q ? `<table class="lpqs"><thead><tr><th></th>${['1', '2', '3', '4', ...(B.q.some(l => l[4] !== undefined) ? ['OT'] : []), 'Total'].map(x => `<th class="num">${x}</th>`).join('')}</tr></thead><tbody>${[1, 0].map(s => `<tr><td>${ab(s)}</td>${[0, 1, 2, 3, ...(B.q.some(l => l[4] !== undefined) ? [4] : [])].map(k => `<td class="num">${B.q[s][k] || 0}</td>`).join('')}<td class="num"><b>${s ? g.as : g.hs}</b></td></tr>`).join('')}</tbody></table>` : '';
  const nums = B.t ? lpCompare(g, [['Total yards', t => t.p + t.r], ['Passing', t => t.p], ['Rushing', t => t.r], ['First downs', t => t.fd], ['Third downs', t => t.t3 ? t.c3 / t.t3 : 0, t => `${t.c3} of ${t.t3}`], ['Turnovers', t => t.to, , 1], ['Time with ball', t => t.top, t => `${t.top / 60 | 0}:${String(t.top % 60).padStart(2, '0')}`]], [B.t[0], B.t[1]]) : '';
  const pat = x => x[3] !== 6 ? '' : x[4] === 2 ? ' (two-point try good)' : x[4] === 0 ? ' (no extra point)' : '', sum = B.s?.length ? `<div class="lpsum"><h3 class="slname">Scoring</h3>${B.s.map(x => `<div><small>${x[0] > 4 ? 'OT' : 'Q' + x[0]} ${clockStr({ t: x[1] })}</small>${helmet(T(x[2] ? g.a : g.h), 24)}<span>${esc(String(x[7]).replace(/, touchdown!$/, ', TD'))}${pat(x)}</span><b>${x[6]}-${x[5]}</b></div>`).join('')}</div>` : '';
  const star = rows.filter(r => r.v !== undefined && !LP_LINE.includes(r.pos) && (g.hs === g.as || (r.s ? g.as > g.hs : g.hs > g.as))).sort((a, b) => b.v - a.v)[0], loose = rows.filter(r => r.s < 0), pog = star?.p ? `<div class="lppog"><h3 class="slname">Player of the game</h3><div class="slpod" style="--tc:${T(star.s ? g.a : g.h).c1}">${face(star.p)}<span class="slpname"><b>${esc(star.n)}</b><small>${star.pos}, ${ab(star.s)}</small><small>${esc(star.l)}</small></span><strong>${star.v.toFixed(1)}</strong></div></div>` : '';
  return wrap(`${line || nums || sum ? `<div class="lptwo"><div>${line}${pog}${sum}</div><div>${nums}</div></div>` : ''}<div class="lptwo">${team(1)}${team(0)}</div>${loose.length ? `<h3 class="slname">Others</h3>${loose.map(man).join('')}` : ''}`);
}
function lpCompare(g, list, d) { // d: [home, away]. list: name, number, how it reads, 1 when less is better
  const tc = s => T(s ? g.a : g.h).c1; return `<div class="lpcmp"><h3 class="slname"><span>${esc(T(g.a).ab)}</span><span>${lpPlayed(g) ? 'Team numbers' : 'Side by side'}</span><span>${esc(T(g.h).ab)}</span></h3>${list.map(([n, f, say = x => f(x), low]) => { const a = +f(d[1]) || 0, h = +f(d[0]) || 0, s = a + h || 1, win = a === h ? -1 : (a > h) !== !!low ? 1 : 0; return `<div><b class="${win === 1 ? 'lpup' : ''}">${say(d[1])}</b><span>${n}</span><b class="${win === 0 ? 'lpup' : ''}">${say(d[0])}</b><i><u style="width:${a || h ? a / s * 100 : 50}%;background:${tc(1)}"></u><u style="background:${tc(0)}"></u></i></div>`; }).join('')}</div>`;
}
function lpPreview(g) { // two teams that have not met yet
  const R = lpRanks(), d = [g.h, g.a].map(id => { const t = T(id), n = Math.max(1, played(t)); return { t, r: R.place[id], o: ovrOf(R.off[id]), f: ovrOf(R.def[id]), p: t.pf / n, a: t.pa / n, w: winPct(t) }; });
  const best = (s, k) => roster(d[s].t.id).filter(p => p.st?.[k] > 0).sort((a, b) => b.st[k] - a.st[k])[0], cats = [['py', 'Passing'], ['ry', 'Rushing'], ['rcy', 'Receiving'], ['sk', 'Sacks']].filter(([k]) => best(0, k) || best(1, k));
  const who = (s, k) => { const p = best(s, k); return p ? slBtn(p, 'lpduel', `${face(p)}<span class="slpname"><b>${esc(shortName(full(p)))}</b><small>${v2Num(p.st[k])}${k === 'sk' ? '' : ' yards'}</small></span>`) : '<div class="lpduel"></div>'; };
  return `<div class="lptwo"><div>${lpCompare(g, [['Place in the rankings', x => L.teams.length + 1 - x.r, x => lpN(x.r)], ['Record', x => x.w, x => recStr(x.t)], ['Offense', x => x.o], ['Defense', x => x.f], ...(d.some(x => played(x.t)) ? [['Points a game', x => x.p, x => x.p.toFixed(1)], ['Points allowed', x => x.a, x => x.a.toFixed(1), 1]] : [])], d)}</div><div>${cats.length ? `<h3 class="slname">Best players</h3>${cats.map(([k, n]) => `<div class="lpduels">${who(1, k)}<span>${n}</span>${who(0, k)}</div>`).join('')}` : '<p class="slnote">Their best players show up here after the first games.</p>'}</div></div>`;
}

// ---- power rankings ----
const lpDone = () => { let n = 0; (L.sched || []).forEach((w, i) => { if (w?.some(lpPlayed)) n = i; }); return L.phase === 'pre' ? 0 : n; };
function lpRanks() { // order, place, offense, defense and the place after every week
  const col = !!L.college, off = L.teams.map(t => offRate(t.id)), def = L.teams.map(t => defRate(t.id)), rate = off.map((x, i) => (x + def[i]) / 2), order = col ? collegeRank() : power(99, rate), spot = a => { const o = []; a.forEach((t, i) => o[t.id] = i + 1); return o; }, by = v => spot([...L.teams].sort((a, b) => v[b.id] - v[a.id]));
  return { order, place: spot(order), off, def, offAt: by(off), defAt: by(def), at: w => spot(col ? collegeRank(L.teams, w) : power(w, rate)) };
}
function lpStory(t, R, open) { // one or two short facts
  const a = ciGames(t.id), g = a.at(-1), won = g && (g.h === t.id ? g.hs > g.as : g.as > g.hs), tie = g && g.hs === g.as, s = ciStreak(t.id), n = +s.slice(1) || 0, o = g && (g.h === t.id ? g.a : g.h), sc = g && Math.max(g.hs, g.as) + '-' + Math.min(g.hs, g.as), out = [];
  if (!g) return `${lpN(R.offAt[t.id])}-best offense, ${lpN(R.defAt[t.id])}-best defense`; const champ = L.college ? L.college.stage === 'complete' && L.college.champion === t.id : L.phase === 'off' && L.champ === t.id;
  if (champ) out.push(`Won the ${L.college ? 'national championship' : 'championship'}`); else if (n >= 3) out.push(`${s[0] === 'W' ? 'Won' : 'Lost'} ${n} in a row`);
  const r = R.place[o]; out.push(`${tie ? 'Tied' : won ? 'Beat' : 'Lost to'} ${won && r <= (L.college ? 10 : 5) ? `No. ${r} ` : ''}${L.college ? esc(T(o).city) : esc(T(o).name)} ${sc}`);
  if (open && L.phase === 'reg') { const x = L.sched[L.week]?.find(z => !lpPlayed(z) && (z.h === t.id || z.a === t.id)); if (x) out.push(`Next: ${x.h === t.id ? '' : 'at '}${L.college ? esc(T(x.h === t.id ? x.a : x.h).city) : esc(T(x.h === t.id ? x.a : x.h).name)}`); }
  return out.join('. ');
}
function lpLine(h, max, z = [104, 30]) { // the place after every week, first place on top
  if (h.length < 2) return ''; const x = i => 4 + i / (h.length - 1) * (z[0] - 10), y = r => 4 + (r - 1) / (max - 1) * (z[1] - 8), end = h.length - 1; return `<svg class="lpline" viewBox="0 0 ${z[0]} ${z[1]}" width="${z[0]}" height="${z[1]}" role="img" aria-label="Place by week: ${h.join(', ')}"><polyline points="${h.map((r, i) => `${x(i).toFixed(1)},${y(r).toFixed(1)}`).join(' ')}"/><circle cx="${x(end).toFixed(1)}" cy="${y(h[end]).toFixed(1)}" r="3.5"/></svg>`;
}
const lpMove = d => d ? `<i class="slmv ${d > 0 ? 'slup' : 'sldn'}" aria-label="${d > 0 ? 'Up' : 'Down'} ${Math.abs(d)}">${Math.abs(d)}</i>` : '<i class="slmv" aria-label="No change">–</i>';
function lpPower() {
  const col = !!L.college, R = lpRanks(), W = lpDone(), sort = col ? '' : UI.lpSort || '', N = L.teams.length, max = col ? 60 : N, weeks = []; for (let w = W > 0 ? 0 : 1; w <= W; w++) weeks.push(R.at(w));
  const after = L.phase !== 'reg' && W > 0 && (col ? L.college.post.length : L.po?.length), was = W > 0 ? after ? weeks[W] : weeks[W - 1] : null, hist = t => [...weeks.slice(1).map(p => Math.min(max, p[t.id])), ...(after ? [Math.min(max, R.place[t.id])] : [])], move = t => was ? was[t.id] - R.place[t.id] : 0;
  const order = sort ? [...L.teams].sort((a, b) => R[sort + 'At'][a.id] - R[sort + 'At'][b.id]) : R.order, list = col ? order.slice(0, 25) : order, one = list[0], unit = (t, k) => `<span class="lpunit"><b>${ovrOf(R[k][t.id])}</b><small>${lpN(R[k + 'At'][t.id])}</small></span>`, field = col && W && typeof wsField === 'function' ? wsField() || [] : [];
  const meta = t => col ? `${esc(C260_CONF[t.conf])}` : `${CONFS[t.conf]} ${DIVS[t.div]}`, tag = t => field.includes(t.id) ? '<i class="lpin12">Playoff spot</i>' : '';
  const hero = lpTeamTag(one.id, `lpone ${one.id === me() ? 'slown' : ''}`, `--tc:${one.c1}`, `<em>1</em>${helmet(one, 150)}<span class="slpname"><b>${lpFlat(one.id)}</b><small>${recStr(one)}, ${meta(one)}</small><small>${lpStory(one, R, 1)}</small><span class="lpfacts"><span><b>${ovrOf(R.off[one.id])}</b>Offense, ${lpN(R.offAt[one.id])}</span><span><b>${ovrOf(R.def[one.id])}</b>Defense, ${lpN(R.defAt[one.id])}</span>${W ? `<span><b>${slSigned(one)}</b>Points</span>` : ''}</span></span>`);
  const pool = R.order.slice(0, col ? 40 : N), up = [...pool].sort((a, b) => move(b) - move(a))[0], dn = [...L.teams].filter(t => !col || was?.[t.id] <= 25).sort((a, b) => move(a) - move(b))[0], find = k => L.teams.find(t => R[k + 'At'][t.id] === 1), mine = T(me());
  const note = (n, t, x) => t ? lpTeamTag(t.id, `lpnote ${t.id === me() ? 'slown' : ''}`, `--tc:${t.c1}`, `${helmet(t, 40)}<span class="slpname"><small>${n}</small><b>${col ? esc(t.city) : slName(t)}</b></span><strong>${x}</strong>`) : '';
  const side = [was && up && move(up) > 0 ? note('Biggest climb', up, `Up ${move(up)}`) : '', was && dn && move(dn) < 0 ? note('Biggest drop', dn, `Down ${-move(dn)}`) : '', note('Best offense', find('off'), ovrOf(R.off[find('off').id])), note('Best defense', find('def'), ovrOf(R.def[find('def').id])), mine !== one ? note('Your team', mine, lpN(R.place[mine.id])) : ''].join('');
  const row = (t, i) => { const h = hist(t); return `<li>${lpTeamTag(t.id, `lprow ${t.id === me() ? 'slme' : ''}`, `--tc:${t.c1}`, `<em>${i + 1}</em>${was && !sort ? lpMove(move(t)) : '<i></i>'}${helmet(t, 40)}<span class="slpname"><b>${lpFlat(t.id)}${tag(t)}</b><small>${lpStory(t, R)}</small></span><span class="lprec">${recStr(t)}</span>${unit(t, 'off')}${unit(t, 'def')}${lpLine(h, max) || '<i></i>'}`)}</li>`; };
  const head = `<div class="lprow lprowh"><em></em><i></i><i></i><span>${col ? 'School' : 'Team'}</span><span class="lprec">Record</span><span class="lpunit">Offense</span><span class="lpunit">Defense</span><span class="lplineh">${W > 1 ? 'By week' : ''}</span></div>`;
  const rest = col ? `<h3 class="slname lpgap">Everybody else</h3><div class="lpcols">${order.slice(25).map((t, i) => `<div class="lpmini ${t.id === me() ? 'slme' : ''}"><em>${i + 26}</em>${helmet(t, 24)}<span class="slpname"><b>${esc(t.city)}</b></span><small>${esc(C260_CONF[t.conf])}</small><strong>${recStr(t)}</strong></div>`).join('')}</div>${slChamps()}` : '';
  const say = !W ? 'By roster. Results count once the games start.' : col ? 'Record, schedule and wins over good teams.' : L.phase === 'reg' ? 'Results, schedule and how good each roster is right now.' : 'The final order, playoffs included.';
  return `<section class="slk lpp">${slTop(col ? 'National rankings' : 'Power rankings', say, col ? '' : slSwitch('Order', [['', 'Overall'], ['off', 'Offense'], ['def', 'Defense']], sort, 'lpsort'))}${sort ? '' : `<div class="lptop">${hero}<div class="lpnotes">${side}</div></div>`}${head}<ol class="lprows">${(sort ? list : list.slice(1)).map((t, i) => row(t, sort ? i : i + 1)).join('')}</ol>${rest}</section>`;
}

// ---- awards ----
const LP_COL = { 'Heisman Trophy': ['Heisman', 'mvp'], 'Quarterback of the Year': ['Best quarterback', 'off'], 'Running Back of the Year': ['Best running back', 'shirt'], 'Receiver of the Year': ['Best receiver', 'star'], 'Defensive Player of the Year': ['Best defender', 'def'], 'Lineman of the Year': ['Best lineman', 'block'] };
const LP_WHAT = { MVP: 'The best season in the league', 'Offensive player': 'The best season on offense', 'Defensive player': 'The best season on defense', Coach: 'Got the most out of his roster', 'General manager': 'Built the best team for the money', 'Offensive rookie': 'The best first season on offense', 'Defensive rookie': 'The best first season on defense', 'Comeback player': 'Back after a long injury', Blocker: 'The best season on the offensive line' };
const lpSealed = () => { const N = L.night; return L.college ? L.college.stage === 'complete' && !!L.college.awardNightPending : !!N && N.y === L.year && (L.phase === 'post' || nightOn() && v2Franchise() && !lpOnline()) && !N.done && N.i < N.list.length; };
let LP_RACE = {}; // counted once a week, not on every redraw
function lpRace() { // { live, y, list: [{ k, n, art, a: [candidate] }] }. a candidate: id or c (a coach), n, pos, tid, st, why, pts, fv
  if (L.college) {
    const c = L.college, any = Object.values(L.pl).some(p => p.st?.gp > 0), item = (name, a) => ({ k: name, n: name, art: LP_COL[name]?.[1] || 'mvp', a });
    if (c.stage === 'complete' || !any) { const aw = c.stage === 'complete' && c.awards270 || c.history[0]?.awards || []; return { live: false, y: c.stage === 'complete' ? L.year : c.history[0]?.year, list: aw.map(x => item(x.name, [{ id: P(x.id) ? x.id : null, n: x.player, pos: x.pos, tid: x.team, line: x.stat, st: [], why: [] }])) }; }
    const id = [lpStamp(), slot, T(me()).w].join(); if (LP_RACE.id !== id || LP_RACE.L !== L) { const r = c270Race(10); LP_RACE = { id, L, r: { live: true, y: L.year, list: r.list.map(([name, a], i) => item(name, a.filter(x => x[1] > 0).map(([p, v]) => ({ ...slCollegeMan({ id: p.id, pts: Math.round(v) }), hide: i > 0 })))), team: r.team } }; } return LP_RACE.r;
  }
  const item = (k, a) => ({ k, n: awardOf(k).n, art: awardOf(k).art, a });
  if (L.phase === 'reg' && L.week > 1) { const id = [lpStamp(), slot, L.me, T(me()).w, T(me()).l].join(); if (LP_RACE.id !== id || LP_RACE.L !== L) { const { out, R } = runVotes(); LP_RACE = { id, L, r: { live: true, y: L.year, list: [...AWARDS].reverse().map(({ k }) => item(k, (out[k] || []).filter(x => x.pts > 0).slice(0, 10).map(x => nominee(k, x, R)))), F: R.F, must: ['MVP', 'Offensive player', 'Defensive player', 'Blocker'].map(k => out[k]?.[0]?.id) } }; } return LP_RACE.r; }
  const N = L.night; return { live: false, y: N?.y, list: N ? [...N.list].reverse().map(a => item(awardOf(a.k).k, [...a.nom].sort((x, y) => (y === a.nom[a.w]) - (x === a.nom[a.w]) || (y.pts || 0) - (x.pts || 0)))) : [] };
}
const lpFace = x => x.c ? coachFace(x.c, T(x.tid)) : x.id && P(x.id) ? face({ ...P(x.id), tid: x.tid }) : helmet(T(x.tid), 60), lpStats = x => x.st?.length ? x.st.map(([v, n]) => `${v} ${n.toLowerCase().replace(/td$/, 'TD').replace(/(pick|sack|win|catche?|tackle|breakup|pancake|field goal)e?s$/, (m, a) => String(v) === '1' ? a.replace(/che$/, 'ch') : m)}`).join(', ') : x.line || x.l || '';
const lpRole = x => `${x.gm ? 'General manager' : x.c ? 'Coach' : x.pos || P(x.id)?.pos || ''}, ${esc(L.college ? T(x.tid).city : tname(x.tid))}`, lpOwn = x => x.id && P(x.id) && slMine(P(x.id)) ? 'slme slyou' : x.tid === me() ? 'slme' : '';
const lpWho = (x, cl, body) => { const p = x.id && P(x.id); return p ? slBtn(p, cl, body) : `<div class="${cl}">${body}</div>`; };
const lpTrophy = (a, t) => trophy(a.art, T(t ?? me()));
function lpAwardCard(a, live, big) {
  const [x, ...o] = a.a, more = o.slice(0, big ? 4 : 2), top = x?.pts || 1, say = s => live ? slTell(s) : s, open = o.length > (big ? 4 : 2) || o.length && !big;
  if (!x) return `<div class="lpaw"><h3>${lpTrophy(a)}<span>${esc(a.n)}</span></h3><p class="slnote">Nobody has a strong case yet.</p></div>`;
  return `<div class="lpaw ${big ? 'lpmvp' : ''}" style="--tc:${T(x.tid).c1}"><h3>${lpTrophy(a, x.tid)}<span>${esc(a.n)}</span>${open ? `<button class="plain" data-a="lpaward|${esc(a.k)}">Full ${live ? 'race' : 'vote'} <i class="lpar"></i></button>` : ''}</h3>${lpWho(x, `lplead ${lpOwn(x)}`, `<span class="lpface">${lpFace(x)}</span><span class="slpname"><b>${esc(x.n)}</b><small>${helmet(T(x.tid), 22)}${lpRole(x)}</small><small class="slline">${esc(lpStats(x))}</small>${big && x.why?.length ? `<small class="slline">${x.why.map(s => esc(say(s))).join('. ')}</small>` : ''}</span>${x.pts && !x.hide ? `<strong>${v2Num(x.pts)}<small>${x.fv ? `${x.fv} first` : 'points'}</small></strong>` : ''}`)}${more.length ? `<ol>${more.map((y, i) => `<li>${lpWho(y, `lpchase ${lpOwn(y)}`, `<em>${i + 2}</em>${helmet(T(y.tid), 24)}<span class="slpname"><b>${esc(y.n)}</b>${big ? `<small>${esc(lpStats(y))}</small>` : ''}</span>${y.pts ? `<i class="slbar"><i style="width:${Math.max(3, y.pts / top * 100).toFixed(1)}%"></i></i>${y.hide ? '' : `<strong>${v2Num(y.pts)}</strong>`}` : ''}`)}</li>`).join('')}</ol>` : ''}</div>`;
}
function lpAwardFull(a, live) { // everybody in one race
  const top = a.a[0]?.pts || 1, say = s => live ? slTell(s) : s; return `<section class="slk lpa lpin"><button class="plain lpback" data-a="lpback"><i class="lpar lparl"></i> All awards</button><div class="lpfullh">${lpTrophy(a, a.a[0]?.tid)}<div><h2>${esc(a.n)}</h2><p>${live ? L.college ? 'Who leads the race today' : `If the ${VOTERS} voters had to choose today` : `How the ${VOTERS} voters saw it`}</p></div></div><ol class="lpfull">${a.a.map((x, i) => `<li style="--tc:${T(x.tid).c1}">${lpWho(x, `lplead ${lpOwn(x)}`, `<em>${i + 1}</em><span class="lpface">${lpFace(x)}</span><span class="slpname"><b>${esc(x.n)}</b><small>${helmet(T(x.tid), 22)}${lpRole(x)}</small><small class="slline">${esc(lpStats(x))}</small>${x.why?.length ? `<small class="slline">${x.why.map(s => esc(say(s))).join('. ')}</small>` : ''}</span>${x.pts ? `<i class="slbar"><i style="width:${Math.max(3, x.pts / top * 100).toFixed(1)}%"></i></i>${x.hide ? '' : `<strong>${v2Num(x.pts)}<small>${x.fv ? `${x.fv} first` : i ? '' : 'points'}</small></strong>`}` : ''}`)}</li>`).join('')}</ol></section>`;
}
function lpSeal() { return `<div class="lpseal">${trophy('mvp', T(me()))}<h3>The envelopes are sealed</h3><p>The votes are in. Nobody knows the winners before awards night.</p>${L.college ? polBtn('c270night', 'Go to award night', 'v2primary') : nightOn() && v2Franchise() && !lpOnline() ? polBtn('night', 'Go to awards night', 'v2primary') : ''}</div>`; }
function lpRaces(r) {
  if (!r.list.length) { const all = L.college ? Object.entries(LP_COL).map(([n, x]) => ({ n, art: x[1], w: '' })) : [...AWARDS].reverse().map(a => ({ ...a, w: LP_WHAT[a.k] })); return `<div class="lpshelf">${all.map(a => `<div>${lpTrophy(a)}<b>${esc(a.n)}</b><small>${a.w}</small></div>`).join('')}</div>`; }
  const mine = r.live ? r.list.flatMap(a => a.a.map((x, i) => [a, x, i])).filter(z => z[1].tid === me() && z[2] < 10).slice(0, 6) : [];
  return `${lpAwardCard(r.list[0], r.live, 1)}${mine.length ? `<div class="lpyours"><h3 class="slname">Your team in the races</h3><div class="lpcols">${mine.map(([a, x, i]) => `<button class="plain lpmini" data-a="lpaward|${esc(a.k)}"><em>${lpN(i + 1)}</em>${lpTrophy(a)}<span class="slpname"><b>${esc(x.n)}</b></span><small>${esc(L.college ? LP_COL[a.k][0] : awardOf(a.k).s)}</small></button>`).join('')}</div></div>` : ''}<div class="lpawards">${r.list.slice(1).map(a => lpAwardCard(a, r.live)).join('')}</div>`;
}
// The All-Pro team. rows: { pos: [{ n, id, ab }] }, second the same.
function lpTeamSheet(rows, second) {
  const spot = (pos, x) => { const p = x.id !== undefined && P(x.id), t = L.teams.find(z => z.ab === x.ab) || p && p.tid >= 0 && T(p.tid), own = t && t.id === me() ? 'slme' : '', h = `<em>${p ? spotOf(p) : pos}</em><span class="lpface">${p ? face(p) : t ? helmet(t, 34) : ''}</span><span class="slpname"><b>${esc(x.n)}</b><small>${t ? helmet(t, 20) : ''}${esc(x.ab)}${x.l ? `, ${esc(x.l)}` : ''}</small></span>`; return p ? slBtn(p, `lpstar ${own}`, h) : `<div class="lpstar ${own}">${h}</div>`; };
  const side = (n, ps, d) => { const a = ps.flatMap(pos => (d[pos] || []).map(x => spot(pos, x))); return a.length ? `<div><h3 class="slname">${n}</h3>${a.join('')}</div>` : ''; }, sheet = d => `<div class="lptwo lpteams">${side('Offense', OFF_POS, d)}${side('Defense and kicking', [...DEF_POS, 'K'], d)}</div>`;
  return sheet(rows) + (second && Object.values(second).some(a => a?.length) ? `<h2 class="lpsecond">Second team</h2>${sheet(second)}` : '');
}
const lpKept = d => d && Object.fromEntries(Object.entries(d).map(([k, a]) => [k, a.map(x => ({ n: x.n, id: x.id, ab: x.t }))])), lpAmer = a => { const o = {}; for (const x of a || []) (o[x.pos] ||= []).push({ n: x.player, id: x.id, ab: T(x.team).ab }); return o; };
function lpBestTeam(r) {
  const man = p => ({ n: full(p), id: p.id, ab: T(p.tid).ab, l: ['OT', 'IOL'].includes(p.pos) ? '' : seasonLine(p) }), none = s => `<p class="slnote">${s}</p>`;
  if (L.college) { if (r.live) { const o = {}; for (const p of r.team) (o[p.pos] ||= []).push(man(p)); return lpTeamSheet(o); } const a = L.college.stage === 'complete' && L.college.allAmerican270 || L.college.history[0]?.allAmerican; return a?.length ? lpTeamSheet(lpAmer(a)) : none('The first team is picked once games have been played.'); }
  if (r.live) { const t = proTeams(r.F, r.must).teams.map(x => Object.fromEntries(Object.entries(x).map(([k, a]) => [k, a.map(man)]))); return lpTeamSheet(t[0], t[1]); }
  const a = L.phase === 'off' || L.phase === 'post' ? L.aw : L.hist[0]?.aw; return a?.pro ? lpTeamSheet(lpKept(a.pro), lpKept(a.x?.pro2)) : none('The first team is picked once games have been played.');
}
// The Pro Bowl teams, one conference at a time. Before this season's are picked, the last ones stay up.
function lpProBowl() {
  const b = L.pbLast || L.stars && { y: L.stars.y, c: pbSheets(L.stars.c) }; if (!b) return '<p class="slnote">The Pro Bowl teams are picked after the last week of the regular season.</p>';
  return `<p class="slnote">${b.y === L.year ? `The ${b.y} Pro Bowlers.` : `The ${b.y} Pro Bowlers. This season’s are picked after the last week of the regular season.`}</p>${b.c.map((d, i) => `<h2 class="lpsecond">${CONFS[i]}</h2>${lpTeamSheet(d)}`).join('')}`;
}
// Finished seasons: pick a year, see who won everything.
function lpPastList() {
  if (L.college) return L.college.history.filter(h => !(lpSealed() && h.year === L.year)).map(h => ({ y: h.year, champ: h.champion, cn: T(h.champion).city, mvp: h.awards?.[0]?.player || h.award?.name || '', mt: h.awards?.[0]?.team ?? h.award?.team, aw: (h.awards || []).map(a => ({ art: LP_COL[a.name]?.[1] || 'mvp', n: a.name, w: a.player, id: a.id, tid: a.team, s: a.stat })), pro: h.allAmerican && lpAmer(h.allAmerican), ld: [] }));
  const tid = ab => L.teams.find(t => t.ab === ab)?.id;
  return (L.hist || []).filter(h => !(lpSealed() && h.y === L.year)).map(h => ({ y: h.y, champ: h.g?.w ?? L.teams.find(t => tname(t.id) === h.champ)?.id, cn: h.champ, g: h.g, tm: h.tm, mvp: h.aw?.MVP?.n || '', mt: tid(h.aw?.MVP?.t), aw: [...AWARDS].reverse().map(a => { const x = a.k === 'Coach' ? h.aw?.x?.coach : a.k === 'General manager' ? h.aw?.x?.gm : h.aw?.[a.k]; return x && { art: a.art, n: a.n, w: x.n, id: x.id, tid: x.tid ?? tid(x.t), s: x.pos ? spotOf(x) : '' }; }).filter(Boolean), pro: lpKept(h.aw?.pro), pro2: lpKept(h.aw?.x?.pro2), ld: LEADERS.filter(([k]) => h.ld?.[k]).map(([k, n]) => [n, h.ld[k]]) }));
}
function lpPast() {
  const all = lpPastList(); if (!all.length) return '<p class="slnote">The first winners go on the wall after this season.</p>'; const x = all.find(h => String(h.y) === String(UI.lpY1)) || all[0], c = T(x.champ), won = w => { const p = w.id && P(w.id), t = w.tid !== undefined && T(w.tid), h = `${trophy(w.art, t || T(me()))}<span class="slpname"><small>${esc(w.n)}</small><b>${esc(w.w)}</b><small>${t ? helmet(t, 20) + esc(t.ab) : ''}${w.s ? `, ${esc(w.s)}` : ''}</small></span>`; return p ? slBtn(p, `lpwon ${w.tid === me() ? 'slme' : ''}`, h) : `<div class="lpwon ${w.tid === me() ? 'slme' : ''}">${h}</div>`; };
  const list = `<nav class="lpyears" aria-label="Seasons">${all.map(h => `<button class="plain ${h === x ? 'slon' : ''}" aria-pressed="${h === x}" data-a="lpyear|${h.y}"><b>${h.y}</b>${h.champ !== undefined ? helmet(T(h.champ), 26) : '<i></i>'}<span class="slpname"><small>${L.college ? 'Heisman' : 'MVP'}</small><b>${esc(h.mvp || 'Not kept')}</b></span></button>`).join('')}</nav><select id="lpyear" aria-label="Season">${all.map(h => `<option value="${h.y}" ${h === x ? 'selected' : ''}>${h.y}</option>`).join('')}</select>`;
  return `<div class="lppast">${list}<div><div class="lpchamp" style="--tc:${c?.c1 || 'var(--line)'}">${c ? helmet(c, 84) : ''}<span class="slpname"><small>${x.y} ${L.college ? 'national champion' : 'champion'}</small><b>${esc(x.cn)}</b>${x.g ? `<small>Beat ${esc(theT(x.g.l))} ${x.g.a}-${x.g.b}${x.tm ? `. ${esc(x.tm.n)} was the best player of the game` : ''}</small>` : ''}</span>${trophy('cup', c || T(me()))}</div><div class="lpwons">${x.aw.map(won).join('')}</div>${x.ld.length ? `<h3 class="slname lpgap">Stat leaders</h3><div class="lpcols">${x.ld.map(([n, a]) => `<div class="lpmini lpld"><small>${n}</small><span class="slpname"><b>${esc(a[0])}</b></span><small>${esc(a[1])}</small><strong>${v2Num(a[2])}</strong></div>`).join('')}</div>` : ''}${x.pro && Object.keys(x.pro).length ? `<h2 class="lpsecond">${L.college ? 'All-America team' : 'All-Pro team'}</h2>${lpTeamSheet(x.pro, x.pro2)}` : ''}</div></div>`;
}
const lpCollegePast = () => L.college.history.length ? `<section class="slk lpa">${slTop('Past winners', '')}${lpPast()}</section>` : '';
function lpAwards() {
  const col = !!L.college, r = lpRace(), sealed = lpSealed(), tab = UI.lpAw || 'race', full = UI.lpAward && !sealed && r.list.find(a => a.k === UI.lpAward); if (full && tab === 'race') return lpAwardFull(full, r.live);
  const title = { race: 'Awards', bowl: 'Pro Bowl', team: col ? 'All-America team' : 'All-Pro team', past: 'Past winners', lead: 'Stat leaders' }[tab], note = tab === 'race' ? sealed ? `The ${L.year} season` : r.live ? `${L.year}, ${esc(weekLabel()).toLowerCase()}. ${col ? 'Who leads every race' : `If the ${VOTERS} voters had to choose today`}.` : r.list.length ? `The ${r.y} winners${r.y !== L.year ? '. The new races open after the first week.' : ''}` : 'The races open after the first week.' : tab === 'team' ? sealed ? '' : r.live ? 'If it was picked today.' : '' : '';
  const body = tab === 'bowl' && !col ? lpProBowl() : tab === 'past' ? lpPast() : tab === 'lead' ? (h => h.replace(/<div class="sltop">.*?<\/div><\/div>/, '') || '<p class="slnote">Nobody has a number yet.</p>')(slLeaders()) : sealed ? lpSeal() : tab === 'team' ? lpBestTeam(r) : lpRaces(r);
  return `<section class="slk lpa">${slTop(title, note, slSwitch('Awards', [['race', r.live ? 'Races' : 'Winners'], ['team', col ? 'All-America' : 'All-Pro'], ...(col ? [] : [['bowl', 'Pro Bowl']]), ['past', 'Past winners'], ['lead', 'Stat leaders']], tab, 'lpaw'))}${body}</section>`;
}

// ---- wiring ----
Object.assign(ACT, {
  lpw(k) { if (!k) return; UI.lpWk = k; UI.lpG = ''; slDraw(); }, lpf(k) { UI.lpF = k; slDraw(); }, lpsort(k) { UI.lpSort = k; slDraw(); }, lpaw(k) { UI.lpAw = k; UI.lpAward = ''; slDraw(); }, lpyear(y) { UI.lpY1 = y; slDraw(); },
  lpg(k) { lpGo(() => { UI.lpG = k; UI.lpWk = k.split(':')[0]; }); }, lpaward(k) { lpGo(() => { UI.lpAward = k; UI.lpAw = 'race'; }); }, lpback() { lpGo(() => { UI.lpG = ''; UI.lpAward = ''; }, 1); },
  // Links from older saves to one game.
  polscore(w, i) { if (!L || L.college || !L.sched?.[+w]?.[+i]) return; UI.lpAt = lpStamp(); UI.lpG = `w${+w}:${+i}`; UI.lpWk = 'w' + +w; UI.polLeague = 'scores'; lpOnline() ? render() : screen(polLeagueScreen); },
  c302collegeBox(k, i) { if (!L?.college) return; UI.lpAt = lpStamp(); UI.lpG = k + ':' + i; UI.lpWk = k; UI.c302CollegeLeague = 'scores'; screen(c302CollegeLeague); },
});
for (const k of ['polleague', 'c302nflLeague', 'c302collegeLeague', 'ollg']) { const old = ACT[k]; if (old) ACT[k] = function (...a) { if (k !== 'ollg' || a[0] === 'polleague') { UI.lpG = ''; UI.lpAward = ''; } return old.apply(this, a); }; }
document.addEventListener('change', e => { if (e.target.id === 'lpweek') ACT.lpw(e.target.value); if (e.target.id === 'lpyear') ACT.lpyear(e.target.value); });
// Escape and the back button leave a box score or one award before they leave the page.
const lpInside = () => !!L && $('#game').hidden && !!($('#modal').hidden ? $('#app') : $('#sheet')).querySelector?.('.lpin');
addEventListener('keydown', e => { if (e.key === 'Escape' && !e.defaultPrevented && lpInside()) { e.preventDefault(); e.stopImmediatePropagation(); ACT.lpback(); } }, true);
{ const old = Menus.back; Menus.back = function () { if (lpInside()) { ACT.lpback(); return true; } return old.call(this); }; }
if (L) render();
