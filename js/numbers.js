// League, Stats: season grades, the leaderboard, every player and team, and the stats tab on a player's page with his game log.
// Loads after views.js and night.js. The columns of each kind of stat are in STAT (views.js).

// ---- season grades ----
// One number for a season, against the other starters at his position: 62 is an average starter, 80 a star, 94 and up the best in football.
// It is the same measure the award voters start from (seasonWorth in awards.js). Counted once a week.
let GRD = {};
const gradeOf = d => clamp(Math.round(62 + d * 33), 25, 99), gradeC = g => g >= 85 ? 'hi' : g >= 72 ? 'ok' : g >= 52 ? '' : 'lo';
function grades() {
  if (L.phase === 'pre') return []; const id = [L.me, L.year, L.phase, L.week, L.teams[0].w, T(me()).w, T(me()).l, NEXT_ID].join(); if (GRD.id === id && GRD.L === L) return GRD.a;
  const a = Object.values(voteRoom().F).filter(f => f.ok).map(f => ({ id: f.p.id, pos: f.p.pos, g: gradeOf(f.d), d: f.d, r: f.rank })).sort((x, y) => y.d - x.d); GRD = { id, L, a }; return a;
}
const myGrade = p => grades().find(x => x.id === p.id), gradeB = g => `<b class="grd ${gradeC(g)}">${g}</b>`;

// ---- whose numbers, and from when ----
const NWHO = { all: ['League'], me: ['My team'], rook: ['Rookies'], c0: [CONFS[0]], c1: [CONFS[1]] }, NSPAN = { now: ['This season'], last: ['Last season'], po: ['Playoffs'], car: ['Career'] };
const nWho = () => NWHO[UI.sub.nw] ? UI.sub.nw : 'all';
// Until somebody has played this year, last season's numbers are the ones to look at.
function nSpan() { const k = UI.sub.ns; if (NSPAN[k]) return k; return L.phase === 'pre' || (L.phase === 'reg' && L.week < 2) ? Object.values(L.pl).some(p => p.car?.at(-1)?.y === L.year - 1) ? 'last' : 'now' : 'now'; }
const spanSt = (p, k) => k === 'po' ? p.po || {} : k === 'last' ? p.car?.findLast(c => c.y === L.year - 1)?.s || {} : k === 'car' ? addSt([...(p.car || []).map(c => c.s), p.st || {}]) : p.st || {};
const spanWks = k => k === 'last' ? 17 : k === 'po' ? 1 : k === 'car' ? 20 : Math.max(1, L.phase === 'reg' ? L.week - 1 : 17);
const inWho = (p, w) => w === 'all' ? p.tid >= -1 : w === 'me' ? inMe(p) : w === 'rook' ? p.exp === 0 && p.tid >= -1 : p.tid >= 0 && T(p.tid).conf === +w[1];
// Every player with something to show: [player, his numbers].
function numPool(w = nWho(), k = nSpan()) { return Object.values(L.pl).filter(p => !isPros(p) && inWho(p, w)).map(p => [p, spanSt(p, k)]).filter(x => x[1].gp); }
const numPick = () => `<div class="npk">${pickOne('nsel|nw', 'Whose numbers', NWHO, nWho())}${pickOne('nsel|ns', 'From when', NSPAN, nSpan())}</div>`;
CHG.nsel = (v, k) => { UI.sub[k] = v; UI.pg.lead = UI.pg.st = 0; redraw(); };
const noNum = () => ({ now: 'Stats show up after Week 1.', last: 'No numbers from last season.', po: 'Playoff numbers show up after the first round.', car: 'No numbers yet.' }[nSpan()]);

// ---- the leaderboard: grouped overview + a full sortable ranking for every metric ----
const LEAD = [
  ['Passing yards','Passing','py'], ['Passing touchdowns','Passing','ptd'], ['Passer rating','Passing', s => passerRate(s),1,'pa',14],
  ['Completion %','Passing',s=>100*(s.pc||0)/s.pa,1,'pa',14], ['Completions','Passing','pc'], ['Yards / attempt','Passing',s=>(s.py||0)/s.pa,1,'pa',14],
  ['Rushing yards','Rushing','ry'], ['Rushing touchdowns','Rushing','rtd'], ['Yards / carry','Rushing',s=>(s.ry||0)/s.ra,1,'ra',6], ['Rush attempts','Rushing','ra'],
  ['Receiving yards','Receiving','rcy'], ['Receptions','Receiving','rc'], ['Receiving touchdowns','Receiving','rctd'], ['Yards after catch','Receiving','yac'], ['Catch %','Receiving',s=>100*(s.rc||0)/s.tg,1,'tg',3],
  ['Scrimmage yards','Rushing',s=>(s.ry||0)+(s.rcy||0)], ['Total TD (rush + rec)','Rushing',s=>(s.rtd||0)+(s.rctd||0)],
  ['Sacks','Defense','sk'], ['Tackles','Defense','tk'], ['Tackles for loss','Defense','tfl'], ['Forced fumbles','Defense','ff'], ['Pressures','Defense','prs'], ['Defensive touchdowns','Defense','dtd'],
  ['Interceptions','Coverage','int'], ['Pass breakups','Coverage','pbu'], ['Lowest yards / target','Coverage',s=>(s.yda||0)/s.tga,1,'tga',2.5,1], ['Lowest passer rating allowed','Coverage',coverRate,1,'tga',2.5,1],
  ['Pancake blocks','Blocking','pan'], ['Pass block win %','Blocking',s=>100*(1-(s.pra||0)/s.pbs),1,'pbs',15], ['Fewest sacks allowed / 100 snaps','Blocking',s=>100*(s.ska||0)/s.pbs,1,'pbs',15,1],
  ['Field goals made','Kicking','fgm'], ['Field goal %','Kicking',s=>100*(s.fgm||0)/s.fga,1,'fga',.8], ['Longest field goal','Kicking','fgl'], ['Punt average','Kicking',s=>(s.pny||0)/s.pn,1,'pn',1], ['Kick return yards','Kicking','kry']
];
const leadTeam = p => nSpan() === 'last' ? p.car?.findLast(c => c.y === L.year-1)?.t ?? p.tid : p.tid;
function leadRank(metric, all) {
  const [label, group, stat, dec, base, min, low] = metric, weeks = spanWks(nSpan());
  return all.filter(([p,s]) => (!base || s[base] >= min * (nSpan()==='car' ? Math.max(1,s.gp) : weeks)) &&
    (group !== 'Blocking' || ['OT','IOL'].includes(p.pos)) && (group !== 'Coverage' || DEF_POS.includes(p.pos)))
    .map(([p,s])=>({p,s,v: typeof stat === 'function' ? stat(s) : s[stat]||0}))
    .filter(x=>Number.isFinite(x.v)&&(low ? x.v>=0 : x.v>0)).sort((a,b)=>(low? a.v-b.v:b.v-a.v)||b.s.gp-a.s.gp||a.p.id-b.p.id);
}
const leadFormat = (v,m) => m[3] ? v.toFixed(1) : v.toLocaleString('en-US',{maximumFractionDigits:1});
function leadersPage(w,h) {
  const all = numPool(), group = UI.sub.leadgroup || 'All', selected = UI.sub.leadmetric, metric = selected !== undefined && selected !== '' ? LEAD[+selected] : null;
  const categories = ['All',...Object.keys(STAT)], top = tabs('leadgroup', categories, group).replace('class="tabs', 'class="tabs one');
  if (!all.length) return top + `<p class="none">${noNum()}</p>`;
  UI.list = [];
  const current = LEAD.map((m,i)=>({m,i})).filter(({m})=>group==='All'||m[1]===group);
  const shown = metric && (group==='All'||metric[1]===group) ? metric : null;
  const selector = `<div class="lead-controls"><label>Metric <select data-c="leadpick"><option value="">All category leaders</option>${current.map(({m,i})=>`<option value="${i}" ${shown===m?'selected':''}>${m[0]}</option>`).join('')}</select></label>${shown?'<label>Rows <select data-c="leadrows">'+[10,25,50,100].map(n=>`<option ${n===+(UI.sub.leadrows||25)?'selected':''}>${n}</option>`).join('')+'</select></label>':''}</div>`;
  const fmt = (p,s) => { const id=leadTeam(p); return `${id>=0?helmet(T(id),22):''}<span>${esc(full(p))}<small>${spotOf(p)} · ${id>=0?T(id).ab:'FA'}</small></span>`; };
  if(shown) {
    const a = leadRank(shown,all).slice(0,+(UI.sub.leadrows||25)); UI.list=a.map(x=>x.p.id);
    const per = typeof shown[2]==='string' && !['fgl'].includes(shown[2]);
    return top+selector+table('lead','<th>#</th><th>Player / team</th><th class="num">GP</th><th class="num">'+shown[0]+'</th>'+(per?'<th class="num">Per game</th>':''),a.map(({p,s,v},i)=>`<tr class="click ${inMe(p)?'me':''}" data-a="p|${p.id}"><td>${i+1}</td><td><div class="lead-player">${fmt(p,s)}</div></td><td class="num">${s.gp}</td><td class="num lead-val">${leadFormat(v,shown)}</td>${per?`<td class="num">${(v/s.gp).toFixed(1)}</td>`:''}</tr>`),w,Math.max(10,h-tabH(space().port,2)-4.5)) + (shown[4] ? '<p class="dim ctr">Rate leaders must meet minimum attempts or snaps.</p>' : '');
  }
  return top+selector+scroller('lead',Math.max(10,h-tabH(space().port,2)-4.5),`<div class="lead-grid">${current.map(({m,i})=>{
    const a=leadRank(m,all).slice(0,3); UI.list.push(...a.map(x=>x.p.id).filter(id=>!UI.list.includes(id)));
    return `<section class="lead-card"><button class="lead-title" data-a="leadmetric|${i}"><b>${m[0]}</b><small>Top 25 ›</small></button>${a.map(({p,s,v},j)=>`<button class="lead-entry ${inMe(p)?'me':''}" data-a="p|${p.id}"><em>${j+1}</em><div class="lead-player">${fmt(p,s)}</div><strong>${leadFormat(v,m)}</strong></button>`).join('')||'<p class="dim">No qualified players yet</p>'}</section>`;
  }).join('')}</div>`);
}
ACT.leadmetric = i => { UI.sub.leadmetric=i; UI.pg.lead=0; redraw(); };
CHG.leadpick = v => { UI.sub.leadmetric=v; UI.pg.lead=0; redraw(); };
CHG.leadrows = v => { UI.sub.leadrows=v; UI.pg.lead=0; redraw(); };
// ---- every player ----
const NMIN = { Passing: 14, Rushing: 6, Receiving: 3, Blocking: 10, Defense: 0, Coverage: 2.5, Kicking: .8 }, NLOW = { Coverage: ['Yds/tgt', 'Catch %', 'Allowed', 'Yds', 'TD', 'Rate'], Blocking: ['Pressures', 'Sacks'] };
function playersPage(k, w, h, port) {
  const [base, cols, def] = STAT[k], si = UI.sub['s_' + k] ?? def, c0 = cols[si], low = NLOW[k]?.includes(c0[0]), rate = typeof c0[1] === 'function', wk = spanWks(nSpan()), val = s => rate ? c0[1](s) || 0 : s[c0[1]] || 0;
  const a = numPool().filter(([, s]) => (s[base] || 0) > 0 && (nWho() === 'me' || !(rate || low) || s[base] >= NMIN[k] * wk)).sort((x, y) => (val(y[1]) - val(x[1])) * (low ? -1 : 1) || (y[1][base] || 0) - (x[1][base] || 0)).slice(0, 100); if (!a.length) return `<p class="none">${noNum()}</p>`; UI.list = a.map(x => x[0].id);
  const show = port ? [...new Set([c0, ...cols.filter((_, i) => i !== si)])].slice(0, 4) : cols;
  return table('st', `<th></th><th>Player</th>${port ? '' : '<th class="num">G</th>'}${show.map(c => `<th class="num s ${c === c0 ? 'on' : ''}" data-a="sub|s_${k}|${cols.indexOf(c)}">${c[0]}</th>`).join('')}`, a.map(([p, s], i) => `<tr class="click ${inMe(p) ? 'me' : ''}" data-a="p|${p.id}"><td class="dim">${i + 1}</td><td>${p.tid >= 0 && !port ? helmet(T(p.tid), 22) + ' ' : ''}${esc(nm(p))} <span class="dim">${spotOf(p)} ${p.tid >= 0 ? T(p.tid).ab : 'FA'}</span></td>${port ? '' : `<td class="num">${s.gp}</td>`}${show.map(c => `<td class="num">${cell(s, c)}</td>`).join('')}</tr>`), w, h);
}
function gradesPage(w, h, port) {
  const pos = UI.sub.gp || 'All', who = nWho(), a = grades().map(x => ({ ...x, p: P(x.id) })).filter(x => x.p && (pos === 'All' ? x.pos !== 'K' : x.pos === pos) && inWho(x.p, who)).slice(0, 100), top = posTabs('gp', pos); h -= tabH(port, 2);
  if (!a.length) return top + '<p class="none">Grades show up once a player has played more than half of the games.</p>'; UI.list = a.map(x => x.id);
  return top + table('grd', `<th></th><th>Player</th><th class="num">Grade</th><th>${port ? 'Rank' : 'At his position'}</th>${port ? '' : '<th>Season</th>'}`, a.map((x, i) => `<tr class="click ${inMe(x.p) ? 'me' : ''}" data-a="p|${x.id}"><td class="dim">${i + 1}</td><td>${x.p.tid >= 0 ? helmet(T(x.p.tid), 22) + ' ' : ''}${esc(nm(x.p))} <span class="dim">${spotOf(x.p)}${port ? '' : ' ' + (x.p.tid >= 0 ? T(x.p.tid).ab : 'FA')}</span></td><td class="num">${gradeB(x.g)}</td><td>${x.r}${sfx(x.r)}</td>${port ? '' : `<td>${esc(seasonBits(x.p))}</td>`}</tr>`), w, h);
}
const sfx = n => n % 100 > 10 && n % 100 < 14 ? 'th' : ['th', 'st', 'nd', 'rd'][n % 10] || 'th', seasonBits = p => statTiles(p).map(([v, n]) => `${v} ${n.toLowerCase().replace('td', 'TD')}`).join(', ');

// ---- teams ----
// Yards are per game. low: fewer is better, tot: a season total.
const TEAMSTAT = [['Points', t => t.pf / (played(t) || 1)], ['Against', t => t.pa / (played(t) || 1), 1], ['Yards', t => (t.ts.p + t.ts.r) / t.ts.n], ['Pass', t => t.ts.p / t.ts.n], ['Run', t => t.ts.r / t.ts.n], ['Allowed', t => (t.ts.op + t.ts.or) / t.ts.n, 1], ['Pass all.', t => t.ts.op / t.ts.n, 1], ['Run all.', t => t.ts.or / t.ts.n, 1], ['Sacks', t => t.ts.sk, 0, 1], ['Takeaways', t => t.ts.tk, 0, 1], ['Giveaways', t => t.ts.to, 1, 1], ['+/-', t => t.ts.tk - t.ts.to, 0, 1]];
function teamStats(w, h, port) {
  const a = L.teams.filter(t => t.ts?.n), mine = T(me()), n = TEAMSTAT.length, ck = TEAMSTAT[+(UI.sub.tsi || 0)] || TEAMSTAT[0]; if (!a.length) return '<p class="none">Team stats show up after Week 1.</p>';
  const rk = c => 1 + a.filter(t => (c[1](t) - c[1](mine)) * (c[2] ? -1 : 1) > 1e-9).length, show = port ? [...new Set([ck, ...TEAMSTAT])].slice(0, 4) : TEAMSTAT, fmt = (c, t) => { const v = c[1](t); return c[3] ? (c[0] === '+/-' && v > 0 ? '+' : '') + v : v.toFixed(1); }; a.sort((x, y) => (ck[1](y) - ck[1](x)) * (ck[2] ? -1 : 1));
  const strip = mine.ts?.n ? `<div class="rks">${TEAMSTAT.map((c, i) => { const r = rk(c); return `<button class="${c === ck ? 'on' : ''}" data-a="sub|tsi|${i}"><b class="${r <= 8 ? 'good' : r > 24 ? 'badc' : ''}">${r}${sfx(r)}</b><small>${{ Takeaways: 'Taken', Giveaways: 'Given' }[c[0]] || c[0]}</small></button>`; }).join('')}</div>` : '';
  return strip + table('tms', `<th></th><th>Team</th>${show.map(c => `<th class="num s ${c === ck ? 'on' : ''}" data-a="sub|tsi|${TEAMSTAT.indexOf(c)}">${c[0]}</th>`).join('')}`, a.map((t, i) => `<tr class="click ${t.id === me() ? 'me' : ''}" data-a="team|${t.id}"><td class="dim">${i + 1}</td><td>${helmet(t, 22)} ${esc(port ? t.ab : t.name)}</td>${show.map(c => `<td class="num">${fmt(c, t)}</td>`).join('')}</tr>`), w, h - (strip ? port ? 9.2 : 4.8 : 0));
}
LG.Stats = (w, h, port) => {
  const k = UI.sub.st || 'Leaders', pl = !!STAT[k]; if (pl) UI.nk = k;
  const top = tabs('st', ['Leaders', [UI.nk || 'Passing', 'Players'], 'Grades', 'Teams', ['Race', port ? 'Awards' : 'Awards race']], pl ? UI.nk : k).replace('class="tabs', 'class="tabs one'); h -= tabH(port);
  if (k === 'Race') return top + racePage(w, h, port); if (k === 'Teams') return top + teamStats(w, h, port); if (k === 'Grades') return top + gradesPage(w, h, port);
  if (!pl) return top + numPick() + leadersPage(w, h - 4.2);
  const cat = tabs('st', Object.keys(STAT).map(x => [x, port ? { Passing: 'Pass', Rushing: 'Rush', Receiving: 'Catch', Blocking: 'Block', Defense: 'Def', Coverage: 'Cover', Kicking: 'Kick' }[x] : x]), k).replace('class="tabs', 'class="tabs one');
  return top + (port ? cat + numPick() : `<div class="nrow">${cat}${numPick()}</div>`) + playersPage(k, w, h - tabH(port) - (port ? 4.2 : 0), port);
};

// ---- a player's own numbers ----
// Every game one of your players plays is kept until the next season starts: week, opponent, game score, his line. p.gl { y, g: [...] }.
function logGame(g, G) {
  if (g.h > 31) return; for (const i of [0, 1]) if ([g.h, g.a][i] === me()) for (const pos of POS) for (const p of G.tm[i].lu[pos]) {
    if (p.rand) continue; const b = G.box[p.id]; if (!b) continue; if (p.gl?.y !== L.year) p.gl = { y: L.year, g: [] };
    p.gl.g.push([G.po ? ['WC', 'Div', 'Conf', 'Title'][L.round] : L.week, i ? g.h : g.a, i ? 0 : 1, gameScore(pos, b), dayLine(pos, b), G.sc[i], G.sc[1 - i]]);
  }
}
const RANKLOW = ['pin', 'psk', 'fum', 'drp', 'pra', 'ska', 'mtk', 'cma', 'yda', 'tga', 'tda'];
function statRank(p, c) { // where this number puts him in the league, if it is in the top ten
  const k = c[1]; if (typeof k === 'function' || RANKLOW.includes(k) || !(p.st[k] > 0)) return ''; let n = 1; for (const q of Object.values(L.pl)) if (q.st && q.st[k] > p.st[k] && ++n > 10) return ''; return `<sup class="rk1">${n}${sfx(n)}</sup>`;
}
function gameLog(p, w, h) {
  const a = p.gl?.y === L.year || L.phase === 'pre' ? p.gl?.g || [] : []; if (!a.length) return '<p class="none">His games show up here as he plays them for you.</p>'; const best = Math.max(...a.map(x => x[3]));
  return table('glog', '<th>Week</th><th>Game</th><th class="num">Score</th><th>His day</th>', [...a].reverse().map(([wk, o, hm, v, l, x, y]) => `<tr class="${v === best && a.length > 1 ? 'bst' : ''}"><td>${wk}</td><td>${hm ? 'vs' : 'at'} ${T(o).ab} <span class="${x > y ? 'good' : x < y ? 'badc' : 'dim'}">${x > y ? 'W' : x < y ? 'L' : 'T'} ${x}-${y}</span></td><td class="num"><b class="grd ${v >= 8 ? 'hi' : v >= 6 ? 'ok' : v >= 4 ? '' : 'lo'}">${v === 10 ? 10 : v.toFixed(1)}</b></td><td class="dayl">${esc(l)}</td></tr>`), w, h);
}
function statTab(p, w, h, port) {
  const has = Object.keys(STAT).filter(k => { const b = STAT[k][0]; return (p.st[b] || p.po?.[b] || p.car.some(c => c.s[b])) && !(k === 'Rushing' && !['QB', 'RB', 'WR'].includes(p.pos)) && !(k === 'Receiving' && p.pos === 'QB'); }), k = has.includes(UI.sub.pk) ? UI.sub.pk : has[0]; if (!k) return '<p class="none">No stats yet.</p>';
  const [b, cols] = STAT[k], yrs = [...(p.st[b] ? [{ y: L.year, t: p.tid, s: p.st }] : []), ...[...p.car].reverse().filter(c => c.s[b])], car = addSt(yrs.map(c => c.s)), by = UI.sub.yr === 'log' && !p.gl ? '' : UI.sub.yr, now = !!p.st[b], g = now && p.tid >= 0 && myGrade(p), list = (s, r) => line('Games', s.gp || 0) + cols.map(c => line(c[0], (r ? statRank(p, c) : '') + cell(s, c))).join('');
  const n1 = pn(now ? `${L.year} season` : yrs[0]?.y ? `${yrs[0].y} season` : 'Earlier', `${g ? `<div class="grl">${gradeB(g.g)}<span>Season grade, ${g.r}${sfx(g.r)} of ${grades().filter(x => x.pos === p.pos).length} ${GROUP[p.pos][1]}</span></div>` : ''}<div class="ls">${list(yrs[0]?.s || {}, now)}</div>`), n2 = pn('Career', `<div class="ls">${list(car)}</div>`), n3 = p.po?.[b] ? pn(`${L.year} playoffs`, `<div class="ls">${list(p.po)}</div>`) : '';
  const top = `<div class="tabs wide">${has.length > 1 ? has.map(x => btn('sub|pk|' + x, x, x === k && by !== 'log' ? 'on' : '')).join('') : ''}${btn('sub|yr|' + (by === '1' ? '' : 1), port ? 'Years' : 'Year by year', by === '1' ? 'on' : '')}${p.gl ? btn('sub|yr|' + (by === 'log' ? '' : 'log'), port ? 'Games' : 'Game log', by === 'log' ? 'on' : '') : ''}</div>`, th = tabH(port, Math.ceil((has.length > 1 ? has.length + 2 : 2) / 4));
  return top + (by === 'log' ? gameLog(p, w, h - th) : by === '1' ? table('yr', `<th>Year</th><th>Team</th><th class="num">G</th>${cols.map(c => `<th class="num">${c[0]}</th>`).join('')}`, [...yrs.map(c => `<tr><td>${c.y || 'Earlier'}</td><td>${c.y ? c.t >= 0 ? T(c.t).ab : 'FA' : ''}</td><td class="num">${c.s.gp || 0}</td>${cols.map(x => `<td class="num">${cell(c.s, x)}</td>`).join('')}</tr>`), `<tr class="ttl"><td>Total</td><td></td><td class="num">${car.gp || 0}</td>${cols.map(x => `<td class="num">${cell(car, x)}</td>`).join('')}</tr>`], w, h - th) : scroller('pst', h - th, `<div class="two st">${n1}${n3}${n2}</div>`));
}
