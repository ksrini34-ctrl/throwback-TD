// The screens. Each one returns a page() that fits the window: titled panels, player cards and one row of buttons.
const POS_COL = { QB: '#ff7a6b', RB: '#ffa53d', TE: '#ffd23f', WR: '#7af095', OT: '#5fd3f5', IOL: '#9db4ff', DL: '#d59bff', LB: '#ff9ec4', DB: '#f0d2a0', K: '#ffffff' };
const POS_NAME = { QB: 'Quarterback', RB: 'Running back', TE: 'Tight end', WR: 'Wide receiver', OT: 'Tackle', IOL: 'Interior line', DL: 'Defensive line', LB: 'Linebacker', DB: 'Defensive back', K: 'Kicker' };
const yrsT = y => y + (y === 1 ? ' year' : ' years'), deal = c => c ? c.yrs ? `${money(c.sal)} (${c.yrs}y)` : `${money(c.sal)}, ending` : 'None';
const isPros = p => p.tid === -2, homeB = () => ib('view|home', 'home', 'Home'), officeB = () => ib('view|office', 'back', 'GM office'), closeB = () => ib('close', 'back', 'Back');
const capChip = () => { const r = capRoom(me()); return chip(r < 0 ? `<i class="badc">Over the cap ${money(-r)}</i>` : `${space().port ? 'Cap' : 'Cap room'} ${money(r)}`, 'sub|ro|Cap'); };
const dateChip = () => chip(L.phase === 'off' ? `${L.year} ${space().port ? 'off' : 'offseason'}` : L.phase === 'post' ? `${L.year}` : L.phase === 'pre' ? `${L.year}` : space().port ? `${L.year} W${L.week}` : `${L.year}, week ${L.week}`);
const posTabs = (key, cur, more = []) => tabs(key, ['All', ...POS, ...more], cur);
// ---- cards ----
const flags = p => [p.inj || onIR(p) ? `<span class="chip r">${onIR(p) ? 'IR' : p.inj.w + 'w'}</span>` : '', p.susp ? '<span class="chip r">Sits</span>' : '', p.rest ? '<span class="chip">Rest</span>' : '', p.cap === L.year ? '<span class="chip y">C</span>' : '', p.blk ? '<span class="chip">Block</span>' : ''].filter(Boolean).slice(0, 2).join('');
// A player's numbers in a few letters, for the line under his name. Returns one or two short pieces, so a narrow card can break between them.
function statBits(p, s) {
  const v = k => s[k] || 0, n = x => x.toLocaleString('en-US'), sk = x => x % 1 ? x.toFixed(1) : x; switch (p.pos) {
    case 'QB': return [`${v('pc')} comp`, `${n(v('py'))} yd, ${v('ptd')} TD`];
    case 'RB': case 'WR': case 'TE': return [`${n(v('ry') + v('rcy'))} yd, ${v('rtd') + v('rctd')} TD`];
    case 'OT': case 'IOL': return [`${sk(v('ska'))} ${v('ska') === 1 ? 'sack' : 'sacks'} allowed`];
    case 'DB': return [`${v('tk')} tkl, ${v('int')} int`]; case 'K': return [`${v('fgm')}/${v('fga')} FG`]; default: return [`${v('tk')} tkl, ${sk(v('sk'))} sk`];
  }
}
// Today's line for one man: passing, then carries, then catches. add is what the play going on right now has given him so far.
function liveStats(p, s, add) {
  const v = k => (s[k] || 0) + (add?.[k] || 0), td = k => v(k) ? `, ${v(k)} TD` : '', out = []; if (!OFF_POS.includes(p.pos) || ['OT', 'IOL'].includes(p.pos)) return statBits(p, s).join(', ');
  if (p.pos === 'QB') out.push(`${v('pc')}/${v('pa')}, ${v('py')} yd${td('ptd')}${v('pin') ? `, ${v('pin')} int` : ''}`);
  if (v('ra') || p.pos === 'RB') out.push(`${v('ra')} car, ${v('ry')} yd${td('rtd')}`); if (v('rc') || ['WR', 'TE'].includes(p.pos)) out.push(`${v('rc')} rec, ${v('rcy')} yd${td('rctd')}`);
  return out.join('  |  ');
}
// This season's numbers, or last season's with the year in front until he has played.
// On a card there is only room for the main numbers, and none at all until he has some. The year shows only when it is not the season just played.
function cardBits(p) {
  const now = p.st?.gp, c = now || (L.phase === 'reg' && L.week > 1) ? null : p.car?.at(-1), s = now ? p.st : c && c.y ? c.s : null; if (!s || p.rand || isPros(p)) return null;
  const b = p.pos === 'QB' ? statBits(p, s).slice(1) : statBits(p, s).map(x => x.replace(/sacks? allowed/, 'sk allowed')); return now || c.y >= L.year - 1 ? b : [`${c.y}:`, ...b];
}
const statLine = p => { const b = cardBits(p); return b ? `<span class="stl">${b.map(x => `<i>${x}</i>`).join(' ')}</span>` : ''; };
function pcard(p, o = {}) { const pr = isPros(p) ? gradeShown(p) : null; return `<button class="pc ${o.sel ? 'sel' : ''}" data-a="${o.a || 'p|' + p.id}" title="${esc(full(p))}, ${p.age}${p.con?.sal ? `, ${deal(p.con)}` : ''}"><span class="art" style="background-color:${p.tid>=0?T(p.tid).c1:POS_COL[p.pos]}"><b${(p.spot || p.pos).length > 3 ? ' class="lo"' : ''}>${p.spot || p.pos}</b>${face(p)}${o.mood ? moodFace(p.morale) : ''}<span class="fl">${o.flags ?? flags(p)}</span></span><span class="nm">${esc(p.ln)}</span>${o.day ? `<span class="stl"><i>${o.day}</i></span>` : statLine(p)}${pr ? ovrH(pr[1], pr[0]) : ovrHP(p)}${o.foot === undefined ? `<span class="en" title="Energy ${Math.round(p.cond)}%">${bar(p.cond, 100, p.cond < 60 ? 'b' : 'g')}</span>` : `<span class="ft">${o.foot}</span>`}</button>`; }
const openCard = pos => `<div class="pc open"><span class="art"><b>${pos}</b></span><span class="nm">Open</span><span class="ft">Random 1.5M</span></div>`;
const byPos = (a, b) => POS.indexOf(a.pos) - POS.indexOf(b.pos) || raw(b) - raw(a);
const pgrid = (key, ps, w, h, o, extra = []) => { UI.list = ps.map(p => p.id); return ps.length || extra.length ? grid(key, [...ps.map(p => pcard(p, o(p))), ...extra], w, h) : '<p class="none">Nobody here.</p>'; };
const storyBar = () => { const s = pendingStories(); return s.length ? `<button class="msg" data-a="mail">${s[0].p && P(s[0].p) ? face(P(s[0].p)) : icon('fa', 30)}<span class="grow"><small>${s.length > 1 ? s.length + ' messages' : 'New message'}</small>${esc(s[0].t)}</span><u>Open</u></button>` : ''; };
const mini = (t, v, a) => a ? tapPn(a, t, v, 'mini') : pn(t, v, 'mini');
const morale = () => { const r = roster(me()); return r.length ? sum(r, p => p.morale) / r.length : 50; };
const prob = () => L.phase !== 'off' || ['udfa', 'camp', 'roster'].includes(L.stage) ? rosterProblem() : '';

// ---- home ----
// The strip across the top of Home: games during the season, steps during the offseason.
function strip(n) {
  let ev = [], at = 0;
  if (L.phase === 'off') { at = STAGES.indexOf(L.stage); ev = STAGES.map((s, i) => ({ a: { review: 'Review', ...NEXT, fa1: 'Wave 1' }[s], m: `<i class="dotn ${i < at ? 'g' : i === at ? 'w' : ''}"></i>`, b: i < at ? 'Done' : i === at ? 'Now' : '' })); }
  else {
    const ent = (g, lab) => { if (!g) return { a: lab, m: '<i class="dotn"></i>', b: 'Bye' }; const h = g.h === me(), o = T(h ? g.a : g.h), a = h ? g.hs : g.as, b = h ? g.as : g.hs; return { a: isRival(g) && L.phase !== 'post' && /^Week/.test(lab) ? `<i class="flag">${lab}: rival</i>` : lab, m: helmet(o, 48), t: o.id, d: a !== undefined, b: `${h ? 'vs' : 'at'} ${esc(o.name)}`, c: a === undefined ? recStr(o) : `<i class="${a > b ? 'good' : a < b ? 'badc' : ''}">${a > b ? 'W' : a < b ? 'L' : 'T'} ${a}-${b}</i>` }; }, mine = s => s.find(g => g.h === me() || g.a === me());
    ev = L.sched.slice(1).map((s, i) => ent(mine(s), 'Week ' + (i + 1))); at = L.phase === 'pre' ? 0 : L.week - 1;
    if (L.phase === 'post') { ev = ev.slice(0, 18); (L.po || []).forEach((r, i) => { const g = mine(r); ev.push(g ? ent(g, ROUND[i]) : { a: ROUND[i], m: '<i class="dotn"></i>', b: 'Not playing' }); }); at = ev.length - 1; }
  }
  const s = clamp(at - (n >> 1), 0, Math.max(0, ev.length - n)); return `<div class="strip2">${ev.slice(s, s + n).map((e, i) => `<${e.t === undefined ? 'div' : `button data-a="${s + i === at && !e.d && L.phase !== 'off' ? 'prev' : `team|${e.t}`}"`} class="nd ${s + i === at ? 'now' : s + i < at ? 'past' : ''}"><b>${e.a}</b>${e.m}<span>${e.b}</span>${e.c ? `<span>${e.c}</span>` : ''}</${e.t === undefined ? 'div' : 'button'}>`).join('')}</div>`;
}
const divPanel = (d, i, seeds, on) => pn(`<span>${DIVS[i]}</span><em>W</em><em>L</em><em>T</em>`, d.map(t => `<button class="tl ${t.id === me() ? 'me' : ''}" data-a="team|${t.id}">${helmet(t, 24)}<span>${esc(t.name)}${seeds.indexOf(t) < 7 && seeds.indexOf(t) >= 0 ? `<sup>${seeds.indexOf(t) + 1}</sup>` : ''}</span><em>${t.w}</em><em>${t.l}</em><em>${t.t}</em></button>`).join(''), 'dv ' + (on ? '' : 'off'));
const newsLine = n => `<button class="nl" ${n.p && P(n.p) ? `data-a="p|${n.p}"` : 'data-a="news"'}>${esc(n.x)}</button>`;
const V = {
  home() {
    const t = T(me()), foot = [ib('view|more', 'more', 'Settings'), btn('view|office', 'Office'), btn('view|coaching', 'Coaching / goals'), btn('view|roster', 'Roster'), btn('view|league', 'League'), ...advance()];
    if (L.phase === 'off' && ['tag','resign'].includes(L.stage)) return resignPage(foot);
    return page({ t: esc(t.name), sub: `${recStr(t)}, ranked ${power().findIndex(x => x.id === me()) + 1} of 32`, l: capChip(), r: dateChip(), foot, body(w, h, port) {
      const s = standings(t.conf), i = s.divs.findIndex(d => d.includes(t)); let left = divPanel(s.divs[i], i, s.seeds, 1), right = '';
      if (L.phase === 'off' && L.stage === 'review') { const x = L.legacy.at(-1); left = pn(`${L.year} season${L.card?.gm ? `, GM rank ${L.card.gm}` : ''}`, line(x.r, esc(x.f)) + (L.card?.goal ? line('Owner goal', `<i class="${L.card.goal.ok ? 'good' : 'badc'}">${L.card.goal.ok ? 'Met' : 'Missed'}: ${L.card.goal.x}</i>`) : '') + (L.card?.best ? line('Best move', `<i class="good">${esc(L.card.best)}</i>`) : '') + (L.card?.worst ? line('Worst move', `<i class="badc">${esc(L.card.worst)}</i>`) : '') + (L.card ? `<div class="rc">${[['Season', 'season'], ['Trades', 'trades'], ['Rookies', 'rookies'], ['Contracts', 'deals']].map(([n, k]) => `<span class="g${L.card[k]}"><b>${L.card[k]}</b>${n}</span>`).join('')}</div>` : bar(L.rep)));
        right = roomBar() + pn('Your franchise', '<p>You are the permanent head coach and general manager. This team is yours for as many seasons as you want.</p>' + line('Reputation', Math.round(L.rep))); }
      else if (L.phase === 'off') right = pn(STAGE_NAME[L.stage], `<p>${{ coach: 'Set your schemes and review your coordinators.', fa1: 'Players rated 82 and up decide now.', fa2: 'Players rated 76 to 81 decide now.', fa3: 'Last call. Everyone left is cheaper.', draft: 'Three rounds. Salaries are 7M, 4M and 3M.', udfa: 'Sign rookies for 1M, then get down to 29.', retire: 'See who is leaving the game.', scout: 'Look at this year’s draft class.', tag: 'You can keep one player with the franchise tag.', camp: 'Young players work on their game.', roster: 'Get down to 24 players and 5 reserves.' }[L.stage] || ''}</p>${prob() ? `<p class="badc">${prob()}</p>` : ''}${btn('view|' + ({ coach: 'coach', draft: 'draft', udfa: 'draft', scout: 'draft', retire: 'roster', tag: 'roster', camp: 'roster', roster: 'roster' }[L.stage] || 'fa'), 'Go there')}`);
      else right = pn('News', (L.last ? `<button class="nl flag" data-a="box">${esc(L.last.x)}. Box score</button>` : '') + L.news.filter(n => !n.big || !L.last).slice(0, 2).map(newsLine).join(''), 'nw');
      const msg = honorsBar() || todoBar(); if (msg && !(L.phase === 'off' && L.stage === 'review')) right = port ? msg + right : msg; const gl = goalPanel(); if (gl) right = right.replace(/^(<button class="msg"[\s\S]*?<\/button>)?/, m => m + gl);
      const minis = `<div class="minis">${mini('Morale', `${Math.round(morale())}% ${moodFace(morale())}`)}${mini('Offense', ovrH(offRate(me())), 'ros|Offense')}${mini('Defense', ovrH(defRate(me())), 'ros|Defense')}</div>`;
      return `<div class="hm2">${strip(3)}<div class="two">${port ? minis + left : left}<div class="col">${right}${port || (L.phase === 'off' && L.stage === 'review') ? '' : minis}</div></div></div>`; } });
  },
  roster() {
    const r = roster(me()), tab = UI.sub.ro || 'Offense', act = r.filter(p => !p.res).length, res = r.filter(p => p.res && !onIR(p)), nIR = irN(me()), x = prob(), now = rosNow(), sick = r.filter(p => p.inj && !p.inj.play).length;
    return page({ t: ROS[now].t, sub: ROS[now].s || `${act} of ${ACTIVE} players, ${benchN(me())} of ${MAX_RESERVE} reserves${irNote(me())}`, l: capChip(), r: chip(`${Math.round(morale())}% ${moodFace(morale())}`), foot: [ROS[now].c ? coachB() : homeB(), ROS[now].c ? btn('ros|Players', 'Players') : '', ...Object.keys(ROS).filter(n => !ROS[n].c === !ROS[now].c).map(n => btn('ros|' + n, (n === 'Health' && sick) || (n === 'Lineup' && callUps().length) ? `${n} <i class="dotr"></i>` : n, n === now ? 'on' : '')), ROS[now].c ? '' : btn('view|coaching', 'Coaching'), ...advOff()], body(w, h, port) {
      const note = x ? `<div class="note">${x}</div>` : ''; if (x) h -= 4; const list = ps => { const a = [], open = []; for (const pos of ps) { const q = r.filter(p => p.pos === pos && !p.res).sort((x, y) => raw(y) - raw(x)); a.push(...q); for (let i = q.length; i < LIMIT[pos]; i++) open.push(openCard(pos)); } return pgrid('ro', a, w, h, () => ({ mood: 1 }), open); };
      const bar3 = `<div class="tabs wide">${['Offense', 'Defense', 'Reserve'].map(n => btn('ros|' + n, n === 'Reserve' ? `Reserve (${res.length})` : n, n === tab ? 'on' : '')).join('')}${btn('ros|IR', `IR (${nIR})${irReady(me()).length ? ' <i class="dotr"></i>' : ''}`, tab === 'IR' ? 'on' : '')}</div>`; if (now === 'Players') h -= tabH(port);
      if (tab === 'IR') return note + bar3 + irPage(w, h); if (tab === 'Offense') return note + bar3 + list(OFF_POS); if (tab === 'Defense') return note + bar3 + list([...DEF_POS, 'K']); if (tab === 'Cap') return note + capPage(r, w, h, port); if (tab === 'Growth') return note + growthPage(w, h, port); if (tab === 'Depth') return note + depthPage(w, h, port);
      if (now === 'Health') return note + medicalPage(w, h); if (now === 'Mentors') return note + mentorPage(w, h);
      return note + bar3 + (res.length ? (UI.list = res.map(p => p.id), reserveRows(res, h - 3)) : '<p class="none">Nobody on reserve.</p>') + '<p class="dim ctr">Reserves never play or get hurt. Those in their first 4 seasons grow faster.</p>'; } });
  },
  league() {
    const s = UI.sub.lg || 'Standings'; return page({ t: { Standings: 'League', Power: 'Power ranking', History: 'Career' }[s] || s, sub: LGSUB[s]?.(), l: UI.sub.lgx && s === 'History' ? '' : s === 'Standings' ? chip(UI.sub.std ? 'Divisions' : 'Playoff race', 'sub|std|' + (UI.sub.std ? '' : 1)) : chip(recStr(T(me()))), r: dateChip(), foot: [homeB(), ...Object.keys(LG).map(x => btn('sub|lg|' + x, x, x === s ? 'on' : ''))], body: LG[s] });
  },
  more() {
    const s = L.set, seg = (n, k, o) => `<div class="sg"><span>${n}</span><div>${o.map(([v, n]) => btn(`set|${k}|${v}`, n, s[k] === v ? 'on' : '')).join('')}</div></div>`;
    const tog = (n, k) => `<button class="tg" role="switch" aria-checked="${!!s[k]}" data-a="set|${k}|${s[k] ? 0 : 1}"><span>${n}</span><i>${s[k] ? 'On' : 'Off'}</i></button>`;
    return page({ t: 'Settings', sub: 'Saved on this device after every step', foot: [homeB(), btn('sub|set|auto', space().port ? 'Auto' : 'Auto settings'), btn('sub|set|sys', 'Story'), btn('sub|set|god', 'God mode'), btn('edteam', 'Edit teams'), btn('backup', 'Backup'), btn('newgame', 'Save & exit')], body: () => `<div class="two sets">${pn('Difficulty', `<div class="sg"><span>On the field</span><div>${DIFF.map((d, i) => btn('diff|' + i, d.n, L.diff === i ? 'on' : '')).join('')}</div></div><p class="dim">${DIFF[L.diff].d}</p><div class="sg"><span>Trades and contracts</span><div>${DIFF.map((d, i) => btn('gd|' + i, d.n, L.gd === i ? 'on' : '')).join('')}</div></div><p class="dim">${DIFF[L.gd].g}</p><div class="sg"><span>How to play</span><div>${btn('tutorial', 'Tutorial')}${btn('howto', 'Controls')}${btn('words', 'Words')}</div></div>`, 'set')}${pn('Game', `${seg('Quarters', 'q', [[120, '2 min'], [180, '3 min'], [240, '4 min'], [300, '5 min']])}${Menus.sizeRow()}<div class="tgs">${tog('Throw help', 'assist')}${tog('Kick returns', 'kr')}${tog('Aim punts', 'pu')}${tog('Replays', 'rep')}${tog('Sound', 'sound')}${tog('Crowd noise', 'crowd')}</div>${typeof compLine === 'function' ? `<p class="dim">Real player data: nflverse (CC BY 4.0). Ratings are our own.</p>` : ''}`, 'set')}</div>` });
  },
};
const att = (n, v, t) => `<div class="att"><span>${n}</span>${bar(v, 10)}<b>${t}</b></div>`;
const coachCard = c => `<div class="pc cc"><span class="art"><b>HC</b>${coachFace(c)}</span><span class="nm">${esc(c.ln)}</span>${ovrH(clamp(((c.off + c.def + c.dev + c.mot) / 4) / 2, .5, 5))}</div>`;
const staffTabs = cur => [['oc', 'Off. coord.'], ['dc', 'Def. coord.'], ['hc', 'Schemes']].filter(x => x[0] !== cur).map(([k, n]) => btn('staff|' + k, n + (k !== 'hc' && !T(me())[k] ? ' <i class="dotr"></i>' : '')));
const coordCard = (k, c) => `<div class="pc cc"><span class="art"><b>${COORD[k].ab}</b>${coachFace(c)}</span><span class="nm">${esc(c.ln)}</span>${ovrH(clamp((c.sk) / 2, .5, 5))}</div>`;
let coordPage; // made in js/coachlook.js
function capPage(r, w, h, port) {
  const v = Object.fromEntries(POS.map(x => [x, sum(r.filter(p => p.pos === x && p.con && !(p.con.yrs === 0 && L.phase === 'off')), p => p.con.sal)])), n = openSpots(me()), wd = x => x / CAP * 100;
  return `<div class="col">${pn(`${money(capUsed(me()))} / ${CAP}M`, `<div class="capbar">${POS.map(x => `<i style="width:${wd(v[x])}%;background:${POS_COL[x]}" title="${x} ${money(v[x])}"></i>`).join('')}<i style="width:${wd(n * 1.5)}%;background:#8b97c9" title="Fill-ins"></i>${ttDeadCap(me())?'<i style="width:'+wd(ttDeadCap(me()))+'%;background:#a65050" title="Dead cap"></i>':''}</div>`)}${pn('By position', `<div class="lg">${ttDeadCap(me())?'<div><b style="background:#a65050">Dead cap</b>'+money(ttDeadCap(me()))+'</div>':''}${POS.map(x => `<div><b style="background:${POS_COL[x]}">${x}</b>${money(v[x])}</div>`).join('')}<div><b style="background:#8b97c9">Fill</b>${money(n * 1.5)}</div></div><p class="dim">${n ? `${n} fill-in${n > 1 ? 's' : ''} in open or injured spots at 1.5M each.` : 'Every spot is filled.'}${L.phase === 'off' ? ' Expired deals do not count.' : ''}</p>`)}</div>`;
}

// ---- league ----
const STAT = {
  Passing: ['pa', [['Cmp', 'pc'], ['Att', 'pa'], ['Pct', s => s.pc / s.pa * 100, 1], ['Yds', 'py'], ['Y/A', s => s.py / s.pa, 1], ['TD', 'ptd'], ['Int', 'pin'], ['Rate', passerRate, 1], ['20+', 'p20s'], ['Long', 'plg'], ['Sacked', 'psk']], 3, s => s.pa],
  Rushing: ['ra', [['Att', 'ra'], ['Yds', 'ry'], ['Avg', s => s.ry / s.ra, 1], ['TD', 'rtd'], ['10+', 'r10s'], ['Long', 'rlg'], ['After hit', 'ryc'], ['Broken', 'brk'], ['Fum', 'fum']], 1],
  Receiving: ['tg', [['Tgt', 'tg'], ['Rec', 'rc'], ['Yds', 'rcy'], ['Avg', s => s.rcy / (s.rc || 1), 1], ['TD', 'rctd'], ['Catch %', s => s.rc / s.tg * 100, 1], ['YAC', 'yac'], ['20+', 'r20s'], ['Drops', 'drp'], ['Long', 'rclg']], 2],
  Blocking: ['pbs', [['Pass snaps', 'pbs'], ['Pressures', 'pra'], ['Sacks', 'ska'], ['Win %', s => 100 - (s.pra || 0) / s.pbs * 100, 1], ['Run snaps', 'rbs'], ['Pancakes', 'pan']], 5],
  Defense: ['tk', [['Tkl', 'tk'], ['TFL', 'tfl'], ['Sacks', 'sk'], ['Pressures', 'prs'], ['Int', 'int'], ['Breakups', 'pbu'], ['FF', 'ff'], ['Missed', 'mtk'], ['TD', 'dtd']], 0],
  Coverage: ['tga', [['Tgt', 'tga'], ['Allowed', 'cma'], ['Yds', 'yda'], ['Yds/tgt', s => (s.yda || 0) / s.tga, 1], ['Catch %', s => (s.cma || 0) / s.tga * 100, 1], ['Int', 'int'], ['Breakups', 'pbu'], ['TD', 'tda'], ['Rate', coverRate, 1]], 5],
  Kicking: ['fga', [['FGM', 'fgm'], ['FGA', 'fga'], ['Pct', s => (s.fgm || 0) / s.fga * 100, 1], ['Long', 'fgl'], ['XPM', 'xpm'], ['XPA', 'xpa'], ['Punts', 'pn'], ['Punt avg', s => (s.pny || 0) / (s.pn || 1), 1], ['In 20', 'p20']], 0],
};
const schemeTxt = o => { const u = [], d = []; for (const k in o) if (k !== 'pass') (o[k] > 0 ? u : d).push(k); return `Helps ${u.join(', ')}${d.length ? `, hurts ${d.join(', ')}` : ''}`; };
const cell = (s, c) => { const v = typeof c[1] === 'function' ? c[1](s) : s[c[1]] || 0; return c[2] ? (v || 0).toFixed(1) : v.toLocaleString('en-US'); };
const LGSUB = { Standings: () => UI.sub.std ? 'Playoff race' : 'With playoff seeds', Schedule: () => UI.sub.sw === 'all' ? '' : 'Your season', Playoffs: () => L.po ? '' : 'Top 7 get in. The first seed rests a week', Stats: () => ({ Grades: '62 is average, 80 is a star', Teams: 'Where every team ranks', Race: 'What the voters think' }[UI.sub.st] || 'Every player and team in the league'), Power: () => UI.sub.pwt === 'stg' ? 'Who is buying and who is selling' : UI.sub.pwt === 'gm' ? L.gq === undefined ? 'Scores start after your first season' : L.phase === 'off' ? 'Scored after each season' : 'Scores through last season' : '' };
const LG = {
  Standings: (w, h) => scroller('std', h, `<div class="slk slpage">${slConfs(!!UI.sub.std, true)}</div>`),
  Stats: null, // in numbers.js
  Schedule(w, h, port) {
    const all = UI.sub.sw === 'all', top = tabs('sw', [['', 'Your season'], ['all', 'Whole league']], UI.sub.sw || ''); h -= tabH(port);
    if (all) return top + scroller('scl', h, `<div class="slpage">${lpScores()}</div>`);
    return top + `<div class="sea">${L.sched.slice(1).map((s, i) => { const g = s.find(g => g.h === me() || g.a === me()), now = L.phase === 'reg' && L.week === i + 1 ? 'now' : ''; if (!g) return `<div class="wk ${now}"><small>Week ${i + 1}</small><b>Bye</b></div>`; const hm = g.h === me(), o = T(hm ? g.a : g.h), a = hm ? g.hs : g.as, b = hm ? g.as : g.hs; return `<button class="wk ${now}" data-a="team|${o.id}"><small>Week ${i + 1}</small>${helmet(o, 32)}<b>${hm ? 'vs' : 'at'} ${o.ab}</b><span class="${a > b ? 'good' : a < b ? 'badc' : 'dim'}">${a === undefined ? recStr(o) : `${a > b ? 'W' : a < b ? 'L' : 'T'} ${a}-${b}`}</span></button>`; }).join('')}</div>`;
  },
  Playoffs(w, h) {
    if (!L.po) return `<div class="two">${[0, 1].map(c => pn(`<span>${CONFS[c]}</span>`, standings(c).seeds.slice(0, 9).map((t, i) => `<button class="tl ${t.id === me() ? 'me' : ''} ${i === 7 ? 'cut' : ''}" data-a="team|${t.id}"><em>${i + 1}</em>${helmet(t, 22)}<span>${esc(t.name)}</span><em class="w2">${recStr(t)}</em></button>`).join(''), 'dv')).join('')}</div>`;
    return `<div class="brk">${ROUND.map((n, i) => pn(n, (L.po[i] || []).map(g => `<div class="gm ${g.h === me() || g.a === me() ? 'me' : ''}"><span class="${g.as > g.hs ? 'win' : ''}">${T(g.a).ab}</span><b>${g.hs === undefined ? 'at' : `${g.as}-${g.hs}`}</b><span class="${g.hs > g.as ? 'win' : ''}">${T(g.h).ab}</span></div>`).join('') || '<p class="dim ctr">To come</p>')).join('')}</div>`;
  },
  Power(w, h, port) {
    const top = tabs('pwt', [['', 'Teams'], ['stg', 'Stages'], ['gm', port ? 'GMs' : 'General managers']], UI.sub.pwt || ''); h -= tabH(port);
    if (UI.sub.pwt === 'stg') return top + stagesBody(h, 'team');
    if (UI.sub.pwt === 'gm') return top + table('gmr', '<th></th><th>General manager</th><th>Team</th>' + (port ? '' : '<th class="num">Record</th>') + '<th class="num">Score</th>', gmRank().map((t, i) => `<tr class="click ${t.id === me() ? 'me' : ''}" data-a="team|${t.id}"><td>${i + 1}</td><td>${esc(gmName(t))}</td><td>${helmet(t, 22)} ${esc(port ? t.ab : t.name)}</td>${port ? '' : `<td class="num">${recStr(t)}</td>`}<td class="num">${L.gq === undefined ? '-' : Math.round(gmScore(t))}</td></tr>`), w, h);
    return top + scroller('pw', h, `<div class="slpage">${lpPower()}</div>`);
  },
  Records: () => '', // drawn in annals.js
  History(w, h, port) {
    const hk = UI.sub.his || '', tb = tabs('his', histTabs(port), hk); h -= tabH(port); if (hk) return tb + honorsPage(hk, w, h, port);
    const g = L.legacy, tot = g.reduce((a, x) => { const [w, l, t] = x.r.split('-'); return [a[0] + +w, a[1] + +l, a[2] + +(t || 0)]; }, [0, 0, 0]), hs = L.hist, i = hs.length ? UI.pg.aw = Math.min(UI.pg.aw || 0, hs.length - 1) : 0, x = hs[i], titles = hs.filter((z, i) => z.champ === g.at(-1 - i)?.t).length;
    return tb + `<div class="two"><div class="col">${pn('Your record', line('Finished seasons', g.length) + line('Record', `${tot[0]}-${tot[1]}${tot[2] ? '-' + tot[2] : ''}`) + line('Championships', titles) + line('Reputation', Math.round(L.rep)))}${pn('Your history', g.length ? scroller('hist', port ? 12.5 : 4.8, [...g].reverse().map(x => `<div class="ln"><span>${x.y} ${esc(x.t.split(' ').at(-1))}</span><i>${x.r}</i><b>${esc(x.f)}</b></div>`).join('')) : '<p class="dim">Your first season is still being written.</p>')}</div>${x ? pn(`${x.y} awards`, arrows(scroller('awl', port ? 24 : h - 4, line('Champions', esc(x.champ)) + Object.entries(x.aw || {}).filter(([k]) => k !== 'pro' && k !== 'x').map(([k, a]) => line(awardOf(k).s, `${esc(a.n)}, ${spotOf(a)} ${a.t}`)).join('') + (x.aw?.x?.coach ? line('Coach', `${esc(x.aw.x.coach.n)}, ${x.aw.x.coach.t}`) : '')), hs.length > 1 && `pg|aw|1|${hs.length}`, hs.length > 1 && `pg|aw|-1|${hs.length}`)) : pn('Awards', '<p class="dim">Awards come out after the season.</p>')}</div>`;
  },
};

// ---- player ----
const MAXK = ['plg', 'rlg', 'rclg', 'krlg', 'fgl'], addSt = a => a.reduce((o, s) => { for (const k in s) if (typeof s[k] === 'number') o[k] = MAXK.includes(k) ? Math.max(o[k] || 0, s[k]) : (o[k] || 0) + s[k]; return o; }, {});
let playerCard; // made in js/playerlook.js
function infoTab(p) {
  const mine = inMe(p), fa = p.tid === -1, pros = isPros(p), gr = pros ? gradeShown(p) : null, fr = friendOf(p.id), known = !pros || p.fog < .15;
  const val = pros ? '' : line(fa ? 'Asking' : 'Worth', fa ? (a => `${money(a.sal)} (${a.yrs}y)`)(askFor(p, me())) : money(market(p)));
  const port = space().port, more = `${typeof compLine === 'function' ? compLine(p) : ''}${pros ? collegeTxt(p) : fr && mine ? `<p class="dim">Friends with ${esc(nm(fr))}.</p>` : ''}${known ? pastInj(p) : ''}${(p.aw || []).length ? `<p class="flag">${p.aw.slice(-4).join(', ')}</p>` : ''}`;
  return `<div class="two">${pn(spotName(p), `<div class="row nw top"><div class="grow">${line('Size', sizeOf(p))}${line('Age', `${p.age}, ${p.exp ? p.exp + (p.exp === 1 ? ' season' : ' seasons') : 'rookie'}`)}${p.con ? line('Contract', deal(p.con)) : ''}${mine ? line('Morale', `${moodW(p.morale)} ${moodFace(p.morale)}`) + line('Energy', p.inj ? `<i class="badc">${irYear(p) ? 'Out for the year' : (p.inj.play ? 'Hurt ' : 'Out ') + p.inj.w + 'w'}</i>` : `${Math.round(p.cond)}%${/High/i.test(riskW(p)) ? ', <i class="badc">injury risk</i>' : ''}`) : ''}${val}${pros ? prosLines(p) : mine ? '' : line('Durability', durW(p))}${known && FIT[schemeOf(coach(), p.pos)] ? line(mine ? 'Scheme fit' : 'Fits you', wordT(fitW(schemeFit(p, schemeOf(coach(), p.pos))))) : ''}${pros ? '' : line('Stage', phaseOf(p))}${pros ? '' : line('Drafted', esc(draftLabel(p)))}</div><div class="bf" style="background-color:${p.tid>=0?T(p.tid).c1:POS_COL[p.pos]}">${face(p)}</div></div>
    <div class="rt"><div><span>${gr ? 'Could become' : 'Overall'}</span>${gr ? ovrH(gr[1], gr[0]) : ovrHP(p)}</div><div><span>${pros ? 'Ready' : 'Potential'}</span>${pros ? `<b>${readyW(p) || 'Unknown'}</b>` : mine ? upBar(p, upsideTxt(p)) : upBar(p, p.age < 26 ? 'Unknown' : 'Little', 1)}</div></div>${port ? more : ''}`)}
  ${pn('Attributes', `<p class="dim">Skills compare him with his position. Speed, agility and strength compare him with everyone.</p><div class="ats">${Object.keys(WEIGHT[p.pos]).map(k => known || knowsAtt(p, k) ? att(ATTR[k], qbMove(p, k), qbMove(p, k).toFixed(mine ? 1 : 0)) : att(ATTR[k], 0, '?')).join('')}${pros ? '' : att('Football IQ', iqOf(p), iqOf(p).toFixed(mine ? 1 : 0))}</div>${port ? '' : more}`)}</div>`;
}
// ---- team, messages, news ----
function teamCard(id) {
  if (UI.from !== id) UI.pg.tm = 0;
  screen(() => { UI.from = id; const t = T(id), c = t.coach, job = L.phase === 'off' && L.jobs?.includes(id); return page({ t: esc(t.name), sub: esc(ciGroupName(t)), l: chip(helmet(t, 30)), foot: [ib('leave', 'back', 'Back'), `<span class="fx">${stageTag(id)} ${c ? `${isYou(c) ? 'Head coach: You' : 'Coach ' + esc(c.ln)}<span class="fxs">, ${c.os}, ${c.ds}</span>` : 'No coach'}${L.riv?.[id] ? `. You are ${L.riv[id].slice(0, 2).join('-')} against them` : ''}</span>`, id !== me() && runsTeam() ? btn('trwith|' + id, 'Trade') : '', job ? btn('jobx|' + id, 'Hear the offer', 'go') : ''], body: (w, h, port) => tmStrip(t) + pgrid('tm', roster(id).sort((a, b) => a.res - b.res || byPos(a, b)), w, h - (port ? 13 : 8.4), p => ({ flags: p.res ? '<span class="chip">Res</span>' : undefined, foot: money(p.con?.sal || 0) })) }); });
}
let tradeDownCard; // made in js/officelook.js
let draftLog; // made in js/officelook.js
let editTeam; // made in js/rename.js
// ---- title ----
// Three steps: your franchises, all 32 teams, and how hard it should be.
function titleScreen() {
  theme(); const s = UI.nw || (UI.nw = { tid: 5, diff: 1, gd: 1, start: 1 }), app = $('#app'); if (UI.step === 'team') return app.innerHTML = teamPicker(); if (UI.step === 'setup') return app.innerHTML = setupPage(s);
  const sp = space(), a = saves(), when = x => x.ph === 'reg' ? 'Week ' + x.wk : { pre: 'Preseason', post: 'Playoffs', off: 'Offseason' }[x.ph] || '';
  const card = x => `<div class="sv"><button data-a="load|${x.k}">${helmet(x, 48)}<span><b>${esc(savedName(x))}</b><small>${x.bad ? 'Cannot be opened' : `${x.year}, ${when(x)}, ${x.rec}${x.gm ? `<br><b class="flag">${esc(x.gm)}</b>` : ''}`}</small></span></button><button class="del" data-a="delsave|${x.k}" aria-label="Delete ${esc(savedName(x))}">X</button></div>`;
  app.innerHTML = `<div class="pg tt ${sp.port ? 'port' : ''}"><div class="poster"><canvas id="pc"></canvas><h1>${GAME_TITLE}<small>${GAME_VERSION}</small></h1></div>${a.length ? `<main>${pn('Your franchises', `<div class="svs">${a.map(card).join('')}</div>`)}</main>` : ''}<footer class="n2">${btn('paste', 'Load backup')}${btn('step|team', a.length ? 'New franchise' : 'Start a franchise', 'go')}</footer></div>`; const d = a[0]; poster(d ? [0, 0, 0, d.c1, d.c2] : TEAM_DATA[s.tid]);
}
const teamPicker = () => page({ t: 'Pick your team', foot: [btn('step|', 'Back')], body: (w, h, port) => `<div class="teams" style="height:${h}rem">${[0, 1].map(c => DIVS.map((n, d) => `<section><h4>${CONFS[c]} ${n}</h4>${[0, 1, 2, 3].map(j => { const i = c * 16 + d * 4 + j, t = TEAM_DATA[i]; return `<button data-a="nt|${i}" aria-label="${t[0]}">${helmet({ c1: t[3], c2: t[4] }, 48)}<span>${t[1]}</span></button>`; }).join('')}</section>`).join('')).join('')}</div>` });
let setupPage; // made in js/v2.js
function poster(d) { // the picture on the title screen: a night game in your team's colours
  const c = $('#pc'), r = c.getBoundingClientRect(), h = 150, w = c.width = Math.max(160, Math.round(h * r.width / r.height)); c.height = h; const g = c.getContext('2d'), rs = (n => () => (n = (n * 16807) % 2147483647) / 2147483647)(77); g.fillStyle = '#101a33'; g.fillRect(0, 0, w, h); for (let i = 0; i < 50; i++) { g.fillStyle = '#8fa3cf'; g.fillRect(rs() * w | 0, rs() * 50 | 0, 1, 1); }
  g.fillStyle = '#0b1226'; g.fillRect(0, 62, w, 40); for (let y = 64; y < 98; y += 4) for (let x = (y % 8 ? 0 : 2); x < w; x += 4) { g.fillStyle = SKIN[rs() * 4 | 0]; g.fillRect(x, y, 2, 2); g.fillStyle = rs() < .55 ? d[3] : rs() < .5 ? d[4] : '#55607a'; g.fillRect(x, y + 2, 3, 2); } const ly = w < h * 1.2 ? 32 : 0; for (const x of [w * .1, w * .9]) { g.fillStyle = '#2b3557'; g.fillRect(x, 20 + ly, 3, 46 - ly); g.fillStyle = '#fff7d6'; for (let i = 0; i < 4; i++) for (let j = 0; j < 2; j++) g.fillRect(x - 9 + i * 6, 12 + ly + j * 5, 4, 3); g.fillStyle = 'rgba(255,247,214,.07)'; g.beginPath(); g.moveTo(x, 14 + ly); g.lineTo(x - 70, 150); g.lineTo(x + 70, 150); g.fill(); }
  g.fillStyle = d[3]; g.fillRect(0, 98, w, 5); for (let i = 0; i < 40; i++) { g.fillStyle = i % 2 ? '#2f8a5b' : '#277a4f'; g.fillRect(i * 28 - 10, 103, 28, 50); g.fillStyle = 'rgba(255,255,255,.7)'; g.fillRect(i * 28 - 10, 103, 1, 50); }
  const me1 = { j: d[3], h: d[3], s: d[4], p: '#f2f2ee' }, op = { j: '#f4f4f0', h: '#39435f', s: '#c9d3e8', p: '#39435f' }, put = (k, sk, f, x, y, l) => { const im = manSprites(k, sk)[l ? 'l' : 'r'], q = Array.isArray(im[f]) ? im[f][2 % im[f].length] : im[f]; g.fillStyle = 'rgba(0,0,0,.3)'; g.fillRect(x + 4, y + im.stand.h + 7, 16, 3); g.drawImage(q, x, y + 6 - (im.stand.h >> 2), q.w * 1.5, q.h * 1.5); }; g.imageSmoothingEnabled = false; const m = w / 2, q = Math.min(1, w / 230); put(me1, 1, 'thrown', m + 62 * q, 108, 1); put(op, 2, 'run', m - 40 * q - 4, 113); put(me1, 3, 'block', m + 16, 108, 1); put(op, 0, 'block', m - 8 * q, 108); put(me1, 2, 'run', m - 86 * q - 6, 112, 1); g.fillStyle = '#3d1c0c'; g.fillRect(m - 20, 86, 13, 7); g.fillStyle = '#b2622f'; g.fillRect(m - 19, 86, 11, 6); g.fillStyle = '#fff'; g.fillRect(m - 16, 88, 5, 1); g.fillStyle = 'rgba(255,255,255,.5)'; for (let i = 1; i < 7; i++) g.fillRect(m - 20 - i * 8, 87 + i * i * .35, 3, 2);
}

