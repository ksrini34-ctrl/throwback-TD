// Stat leaders and standings, one look for every mode: franchise, careers, college and online leagues.
// Only the drawing lives here. The order of teams and players comes from the same rules as before.

const slDraw = () => { if (!$('#modal').hidden && UI.scr) screen(UI.scr); else render(); };
const slMine = p => (L.mode === 'player' || !!L.collegeCareer) && ciMe() === p;
const slDiff = t => { const d = t.pf - t.pa; return `<td class="num sldiff"><span class="${d > 0 ? 'good' : d < 0 ? 'badc' : ''}">${d > 0 ? '+' : ''}${d}</span></td>`; };
const slStreak = t => { const s = L.college ? ciStreak(t.id) : t.strk ? (t.strk > 0 ? 'W' : 'L') + Math.abs(t.strk) : '-'; return `<td class="num slwk">${s === '—' ? '-' : s}</td>`; };
const slSwitch = (label, list, cur, act) => `<div class="slsw" role="group" aria-label="${label}">${list.map(([k, n]) => `<button class="plain ${k === cur ? 'slon' : ''}" aria-pressed="${k === cur}" data-a="${act}|${k}">${n}</button>`).join('')}</div>`;
const slTop = (title, note, side = '') => `<div class="sltop"><div><h2>${title}</h2>${note ? `<p>${note}</p>` : ''}</div>${side}</div>`;

const slName = t => L.college ? esc(t.city) : solo(t.id) ? esc(tname(t.id)) : `<i class="slcity">${esc(tm0(t.id).city)} </i>${esc(tm0(t.id).name)}`; // a narrow table drops the city

// ---- standings ----
const slHead = (first, wide, div = 'Div') => `<thead><tr><th class="slno"><span class="slsr">Place</span></th><th>${first}</th><th class="num">W-L</th><th class="num sldv">${div}</th>${wide ? '<th class="num slpts">PF</th><th class="num slpts">PA</th>' : ''}<th class="num sldiff">Diff</th><th class="num slwk">Streak</th></tr></thead>`;
function slTeamRow(t, no, o = {}) { // o: note under the name, in (holds a playoff place), click
  return `<tr class="${t.id === me() ? 'slme' : ''} ${o.in ? 'slin' : ''} ${o.click ? 'click' : ''} ${o.cut ? 'slcut' : ''}" ${o.click ? `data-a="team|${t.id}"` : ''}><td class="slno">${no}</td><td class="slteam"><div>${helmet(t, 28)}<span>${slName(t)}${o.note ? `<small>${o.note}</small>` : ''}</span></div></td><td class="num slrec">${recStr(t)}</td><td class="num sldv">${t.dw}-${t.dl}</td><td class="num slpts">${t.pf}</td><td class="num slpts">${t.pa}</td>${slDiff(t)}${slStreak(t)}</tr>`;
}
const slOn = () => L.teams.some(t => played(t)), slSigned = t => { const d = t.pf - t.pa; return (d > 0 ? '+' : '') + d; };
const slRun = t => { const s = L.college ? ciStreak(t.id) : t.strk ? (t.strk > 0 ? 'W' : 'L') + Math.abs(t.strk) : ''; return s === '—' ? '' : s; };
const slPress = (t, click, cl, body, style = '') => `<${click ? 'button' : 'div'} class="${click ? 'plain ' : ''}${cl} ${t.id === me() ? 'slown' : ''}" style="--tc:${t.c1};${style}" ${click ? `data-a="team|${t.id}"` : ''}>${body}</${click ? 'button' : 'div'}>`;
// A team on its own color: first place of a division, a playoff team, a ranked school.
const slTile = (t, o = {}) => slPress(t, o.click, 'sltile ' + (o.cl || ''), `${o.no ? `<em>${o.no}</em>` : ''}${helmet(t, o.z || 46)}<span class="slpname"><b>${slName(t)}</b><small>${o.note || ''}</small></span><strong>${recStr(t)}</strong>`);
const slBack = (a, b) => { const g = ((a.w - b.w) + (b.l - a.l)) / 2; return g > 0 ? String(g) : '-'; }; // games behind first place
function slDivision(d, name, seeds, click) { // first place on its color, the other three under it
  const on = slOn(), seed = t => { const i = seeds.indexOf(t); return on && i >= 0 && i < 7 ? i + 1 : 0; }, more = t => [`${t.dw}-${t.dl} div`, slSigned(t), slRun(t)].filter(Boolean).join(' · ');
  return `<div class="sldiv"><div class="sldivh"><b>${name}</b><span>Behind</span></div>${slTile(d[0], { click, no: seed(d[0]) || '', note: more(d[0]) })}${d.slice(1).map(t => slPress(t, click, 'slmate', `<em>${seed(t) || ''}</em>${helmet(t, 28)}<span class="slpname"><b>${slName(t)}</b><small>${more(t)}</small></span><strong>${recStr(t)}</strong><i>${on ? slBack(d[0], t) : ''}</i>`)).join('')}</div>`;
}
const slDivisions = (c, click) => { const s = standings(c); return `<div class="sldivs">${s.divs.map((d, i) => slDivision(d, DIVS[i], s.seeds, click)).join('')}</div>`; };
function slRace(c, click) { // the first round as it stands, then everybody in order
  const s = standings(c), n = s.seeds, side = i => slTile(n[i], { click, no: i + 1, z: 34, note: DIVS[s.divs.findIndex(d => d.includes(n[i]))] }), label = t => typeof tt304PlayoffLabel === 'function' ? esc(tt304PlayoffLabel(t)) : '';
  return `<div class="slround"><div class="slbye">${side(0)}<p>Rests the first week</p></div>${[[1, 6], [2, 5], [3, 4]].map(([a, b]) => `<div class="slgame">${side(a)}${side(b)}</div>`).join('')}</div><table class="sltab slrace">${slHead('All teams', 1)}<tbody>${n.map((t, i) => slTeamRow(t, i + 1, { in: i < 7, cut: i === 6, click, note: label(t) })).join('')}</tbody></table>`;
}
const slConfs = (race, click) => `<div class="slconfs ${race ? '' : 'slstack'}">${[0, 1].map(c => `<div class="slconf ${T(me()).conf === c ? 'slhome' : ''}"><h3 class="slname">${esc(CONFS[c])}</h3>${(race ? slRace : slDivisions)(c, click)}</div>`).join('')}</div>`;
function slStandings() {
  const race = UI.slView === 'race';
  return `<section class="slk">${slTop(race ? 'Playoff race' : 'Standings', race ? 'The first round if the season ended today.' : slOn() ? 'A number beside a team is its playoff seed.' : 'The season has not started.', slSwitch('Standings view', [['', 'Divisions'], ['race', 'Playoff race']], race ? 'race' : '', 'slview'))}${slConfs(race)}</section>`;
}
ACT.slview = k => { UI.slView = k; slDraw(); };
const slPower = () => `<section class="slk">${slTop('Power rankings', 'Every team by strength, with offense and defense ratings.')}<div class="slconf"><table class="sltab"><thead><tr><th class="slno"><span class="slsr">Rank</span></th><th>Team</th><th class="num">W-L</th><th class="num">Offense</th><th class="num">Defense</th></tr></thead><tbody>${power().map((t, i) => `<tr class="${t.id === me() ? 'slme' : ''}"><td class="slno">${i + 1}</td><td class="slteam"><div>${helmet(t, 28)}<span>${slName(t)}</span></div></td><td class="num slrec">${recStr(t)}</td><td class="num">${offRate(t.id).toFixed(1)}</td><td class="num">${defRate(t.id).toFixed(1)}</td></tr>`).join('')}</tbody></table></div></section>`;

// ---- college: your conference beside the Top 25 ----
const slStars = t => (t.prestige ?? t.tier).toFixed(1) + '★';
const slChamps = () => { const a = L.college.cc || []; return `<h3 class="slname">Conference champions</h3>` + (a.length ? `<div class="slchamps">${a.map(id => `<div>${helmet(T(id), 28)}<span>${esc(T(id).city)}<small>${esc(C260_CONF[T(id).conf])}</small></span></div>`).join('')}</div>` : '<p class="slnote">Decided after the regular season.</p>'); };
const slSchools = (a, stars, top = 2) => `<div class="slconf"><div class="sltops">${a.slice(0, top).map((t, i) => slTile(t, { no: i + 1, note: stars ? `${esc(C260_CONF[t.conf])} · ${slStars(t)}` : [`${t.dw}-${t.dl} conf`, slSigned(t), slRun(t)].filter(Boolean).join(' · ') })).join('')}</div><table class="sltab">${slHead('School', 1, 'Conf')}<tbody>${a.slice(top).map((t, i) => slTeamRow(t, i + top + 1, { note: stars ? `${esc(C260_CONF[t.conf])} · ${slStars(t)}` : '' })).join('')}</tbody></table></div>`;
function slCollege() {
  const conf = UI.c260conf ?? T(me()).conf, all = conf === -1, pick = `<select id="c260conf" aria-label="Conference"><option value="-1" ${all ? 'selected' : ''}>All FBS rankings</option>${C260_CONF.map((x, i) => `<option value="${i}" ${i === conf ? 'selected' : ''}>${esc(x)}</option>`).join('')}</select>`;
  if (all) return `<section class="slk">${slTop('National rankings', `All ${L.teams.length} schools`, pick)}${slSchools(collegeRank(), 1, 4)}${slChamps()}</section>`;
  const top = `<table class="sltab"><thead><tr><th class="slno"><span class="slsr">Rank</span></th><th>School</th><th class="num">W-L</th><th class="num">Prestige</th></tr></thead><tbody>${collegeRank().slice(0, 25).map((t, i) => `<tr class="${t.id === me() ? 'slme' : ''}"><td class="slno">${i + 1}</td><td class="slteam"><div>${helmet(t, 28)}<span>${esc(t.city)}</span></div></td><td class="num slrec">${recStr(t)}</td><td class="num">${slStars(t)}</td></tr>`).join('')}</tbody></table>`;
  return `<section class="slk">${slTop(esc(C260_CONF[conf]), `Conference standings, ${L.year}`, pick)}<div class="slconfs slwide"><div>${slSchools(collegeConfRank(conf))}${slChamps()}</div><div class="slconf"><h3 class="slname">National Top 25</h3>${top}</div></div></section>`;
}
const slRankings = () => `<section class="slk">${slTop('National rankings', `All ${L.teams.length} schools, with conference and prestige`)}${slSchools(collegeRank(), 1, 4)}${slChamps()}</section>`;

// ---- stat leaders: every category with its leader, the top three, then the rest ----
const SL_CATS = [['py', 'Passing yards', 'Pass yards'], ['ptd', 'Passing touchdowns', 'Pass TD'], ['ry', 'Rushing yards', 'Rush yards'], ['rtd', 'Rushing touchdowns', 'Rush TD'], ['rcy', 'Receiving yards', 'Rec yards'], ['rctd', 'Receiving touchdowns', 'Rec TD'], ['rc', 'Receptions', 'Catches'], ['tk', 'Tackles', 'Tackles'], ['sk', 'Sacks', 'Sacks'], ['int', 'Interceptions', 'Int']];
const slBest = (pool, k) => pool.filter(p => p.st?.[k] > 0).sort((a, b) => b.st[k] - a.st[k]);
const slWho = p => `${spotOf(p)} · ${p.tid >= 0 ? esc(T(p.tid).ab) : 'FA'}`;
const slBtn = (p, cl, body) => L.college ? `<div class="${cl}">${body}</div>` : `<button class="plain ${cl}" data-a="p|${p.id}">${body}</button>`;
const slMark = p => slMine(p) ? 'slme slyou' : p.tid === me() ? 'slme' : '';
function slBoard(a, label) { // a: players in order, [player, number]
  if (!a.length) return '<p class="slnote">Nobody has a number here yet. It fills up after the first games.</p>';
  const max = a[0][1], lead = ([p, v], i) => { const t = p.tid >= 0 ? T(p.tid) : null; return `<li style="--tc:${t?.c1 || 'var(--line)'}">${slBtn(p, `slpod ${slMark(p)}`, `<em>${i + 1}</em>${face(p)}<span class="slpname"><b>${esc(full(p))}</b><small>${t ? helmet(t, 22) : ''}${slWho(p)}</small></span><strong>${v2Num(v)}${i ? '' : `<small>${label}</small>`}</strong>`)}</li>`; };
  const row = ([p, v], i) => `<li>${slBtn(p, `slrow ${slMark(p)}`, `<em>${i + 4}</em>${p.tid >= 0 ? helmet(T(p.tid), 26) : ''}<span class="slpname"><b>${esc(full(p))}</b><small>${slWho(p)}</small></span><i class="slbar"><i style="width:${Math.max(2, v / max * 100).toFixed(1)}%"></i></i><strong>${v2Num(v)}</strong>`)}</li>`;
  return `<ol class="slpods">${a.slice(0, 3).map(lead).join('')}</ol>${a.length > 3 ? `<ol class="slrows" start="4">${a.slice(3).map(row).join('')}</ol>` : ''}`;
}
function slPoints() {
  return `<div class="slconf"><table class="sltab"><thead><tr><th class="slno"><span class="slsr">Rank</span></th><th>Team</th><th class="num">W-L</th><th class="num">PF</th><th class="num">PA</th><th class="num sldiff">Diff</th></tr></thead><tbody>${[...L.teams].sort((a, b) => (b.pf - b.pa) - (a.pf - a.pa)).map((t, i) => `<tr class="${t.id === me() ? 'slme' : ''}"><td class="slno">${i + 1}</td><td class="slteam"><div>${helmet(t, 28)}<span>${slName(t)}</span></div></td><td class="num slrec">${recStr(t)}</td><td class="num">${t.pf}</td><td class="num">${t.pa}</td>${slDiff(t)}</tr>`).join('')}</tbody></table></div>`;
}
function slStats() {
  const col = !!L.college, mine = col && UI.c260statScope === 'team', pool = mine ? roster(me()) : Object.values(L.pl).filter(p => p.tid >= 0), cats = SL_CATS.filter(([k]) => col || k !== 'rc'), act = col ? 'c260stat' : 'polmetric', cur = (col ? UI.c260stat : UI.polMetric) || 'py', teams = !col && cur === 'teams', cat = cats.find(([k]) => k === cur) || cats[0], best = Object.fromEntries(cats.map(([k]) => [k, slBest(pool, k)]));
  const item = (k, long, short, who, v) => `<button class="plain slcat ${k === (teams ? 'teams' : cat[0]) ? 'slon' : ''}" aria-pressed="${k === (teams ? 'teams' : cat[0])}" aria-label="${long}" data-a="${act}|${k}"><b><span class="sllong">${long}</span><span class="slshort">${short}</span></b><small>${who}</small><strong>${v}</strong></button>`;
  const top = col ? null : [...L.teams].sort((a, b) => (b.pf - b.pa) - (a.pf - a.pa))[0], menu = cats.map(([k, a, b]) => { const p = best[k][0]; return item(k, a, b, p ? esc(shortName(full(p))) + ', ' + (p.tid >= 0 ? esc(T(p.tid).ab) : 'FA') : 'Nobody yet', p ? v2Num(p.st[k]) : ''); }).join('') + (col ? '' : item('teams', 'Team points', 'Teams', esc(tname(top.id)), (top.pf - top.pa > 0 ? '+' : '') + (top.pf - top.pa)));
  const note = `${L.year} · ${esc(weekLabel())}${mine ? ' · ' + esc(tname(me())) : ''}`, side = col ? slSwitch('Whose players', [['all', 'FBS'], ['team', 'My team']], mine ? 'team' : 'all', 'c260scope') : '';
  return `<section class="slk"><div class="slstats"><nav class="slcats" aria-label="Stat categories">${menu}</nav><div class="slmain">${slTop(teams ? 'Team points' : cat[1], note, side)}${teams ? slPoints() : slBoard(best[cat[0]].slice(0, col ? 50 : 40).map(p => [p, p.st[cat[0]]]), cat[2].toLowerCase().replace('td', 'TD'))}</div></div></section>`;
}
ACT.c260stat = k => { UI.c260stat = k; slDraw(); };
// The top three of every category, on the awards pages.
function slLeaders() {
  const h = LEADERS.map(([k, n]) => { const a = leadersOf(k); return a.length ? `<div class="slcard"><h3>${n}</h3>${a.map((p, i) => `<div class="slmini ${slMark(p)}"><em>${i + 1}</em>${p.tid >= 0 ? helmet(T(p.tid), 24) : ''}<span class="slpname"><b>${esc(full(p))}</b><small>${slWho(p)}</small></span><strong>${v2Num(p.st[k])}</strong></div>`).join('')}</div>` : ''; }).join('');
  return h ? `<section class="slk">${slTop('Season stat leaders', '')}<div class="slcards">${h}</div></section>` : '';
}

// ---- the MVP ladder: the top ten, who moved, and where yours stands. The final vote uses the same voters. ----
const SL_LADDER = 10, slTell = s => s.replace(/^Led the league/, 'Leads the league').replace(/^Had the best/, 'Has the best');
function slMove(id, i, was) { // was: the order a week ago
  if (!was.length) return ''; const j = was.indexOf(id), d = j - i;
  return j < 0 ? i >= SL_LADDER ? '' : '<i class="slmv slup" aria-label="New on the ladder">New</i>' : d ? `<i class="slmv ${d > 0 ? 'slup' : 'sldn'}" aria-label="${d > 0 ? 'Up' : 'Down'} ${Math.abs(d)}">${Math.abs(d)}</i>` : '<i class="slmv" aria-label="No change">–</i>';
}
function slCollegeMan(x) { // the same card for a Heisman candidate
  const p = P(x.id), t = T(p.tid), led = LEADERS.filter(([k]) => leadersOf(k, 1)[0] === p).map(([, n]) => n.toLowerCase().replace(/td$/, 'touchdowns')), r = collegeRank().indexOf(t) + 1;
  return { id: p.id, n: full(p), pos: p.pos, tid: p.tid, st: statTiles(p), pts: x.pts, why: [led.length ? `Leads the country in ${andList(led.slice(0, 2))}` : '', `${recStr(t)}${r <= 25 ? `, ranked #${r}` : ''}`].filter(Boolean) };
}
function slLadder() {
  const col = !!L.college, name = col ? 'Heisman ladder' : 'MVP ladder', N = L.night, wrap = (note, h) => `<section class="slk sllad">${slTop(name, note)}${h}</section>`, say = s => `<p class="slnote">${s}</p>`;
  let list, note, was = [], own = '';
  const online = typeof OL !== 'undefined' && OL.open(), live = col ? L.college.stage !== 'complete' : L.phase === 'reg' && L.week > 1;
  if (col ? !Object.values(L.pl).some(p => p.st?.gp > 0) : !live && !N?.v) { const w = col && L.college.history[0]?.awards?.[0]; return wrap('', say(`The race opens after the first week.${w ? ` Last winner: ${esc(w.player)}, ${esc(T(w.team).city)}.` : ''}`)); }
  if (!live && !col) { // the vote is in, or a new season has not started yet
    if (N.y === L.year && (L.phase === 'post' || nightOn() && v2Franchise() && !online) && !N.done && N.i < N.list.length) return wrap('', say('The votes are in, and the envelope is sealed until awards night.') + (nightOn() && !online ? `<div class="v2row">${polBtn('night', 'Go to awards night', 'v2primary')}</div>` : ''));
    list = [...(N.list.find(a => awardOf(a.k).k === 'MVP')?.nom || [])].sort((a, b) => b.pts - a.pts); note = `The final vote, ${N.y}`;
  } else {
    const { a, R } = ladderOrder(); if (L.lad?.y === L.year && live) was = L.lad.b;
    const card = x => col ? slCollegeMan(x) : { ...nominee('MVP', x, R), pts: x.pts }; list = a.slice(0, SL_LADDER).filter(x => x.pts > 0).map(card);
    note = live ? `${L.year} · ${esc(weekLabel())} · ${col ? 'Winning teams and big schools count too' : `If the ${VOTERS} voters had to choose today`}` : `The final order, ${L.year}`;
    const me1 = L.mode === 'player' || L.collegeCareer ? ciMe() : null, at = me1 ? a.findIndex(x => x.id === me1.id) : a.findIndex(x => P(x.id).tid === me());
    if (at >= list.length) { const x = card(a[at]); own = `<h3 class="slname">${me1 ? 'You' : 'Your best'}</h3><ol class="slrows">${slRung(x, at, 0, was)}</ol>`; }
  }
  if (!list.length) return wrap(note, say('Nobody has a strong case yet.'));
  const top = list[0].pts || 1; return wrap(note, `<ol class="slpods">${list.slice(0, 3).map((x, i) => slRung(x, i, top, was, live ? slTell : s => s)).join('')}</ol>${list.length > 3 ? `<ol class="slrows" start="4">${list.slice(3).map((x, i) => slRung(x, i + 3, top, was)).join('')}</ol>` : ''}${own}`);
}
function slRung(x, i, top, was, tell = slTell) { // top 0: a single row outside the ladder, without a bar
  const p = P(x.id), t = T(x.tid), pod = i < 3, stats = x.st.map(([v, n]) => `${v} ${n.toLowerCase().replace(/td$/, 'TD')}`).join(', '), mark = p && slMine(p) ? 'slme slyou' : x.tid === me() ? 'slme' : '';
  const who = `<span class="slpname"><b>${esc(x.n)}</b><small>${pod ? helmet(t, 22) : ''}${x.pos} · ${esc(t.ab)}</small><small class="slline">${stats}</small>${pod ? `<small class="slline slwhy">${x.why.map(s => esc(tell(s))).join('. ')}</small>` : ''}</span>`;
  const no = `<em>${i + 1}${slMove(x.id, i, was)}</em>`, pts = `<strong>${top || x.pts ? v2Num(x.pts) : ''}${pod ? `<small>${x.fv ? `${x.fv} first` : i ? '' : 'points'}</small>` : ''}</strong>`;
  const body = pod ? no + (p ? face(p) : helmet(t, 50)) + who + pts : no + helmet(t, 26) + who + `<i class="slbar">${top ? `<i style="width:${Math.max(2, x.pts / top * 100).toFixed(1)}%"></i>` : ''}</i>` + pts, cl = `${pod ? 'slpod' : 'slrow'} ${mark}`;
  return `<li${pod ? ` style="--tc:${t.c1}"` : ''}>${p ? slBtn(p, cl, body) : `<div class="${cl}">${body}</div>`}</li>`;
}
