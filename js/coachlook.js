// The look of every coaching page: Coach Career from the first job to the last, and Coaching, Staff and Schemes in a franchise.
// The week's plan reads like a call sheet, a scheme is drawn on the board, and the staff has faces. Only the drawing lives here:
// every button keeps the action it had, and the rules stay in coaching.js, universe.js and staff.js.

// ---- small parts ----
const clBox = (title, body, cl = '', side = '') => `<section class="clbox ${cl}">${title ? `<div class="clhd"><h2>${title}</h2>${side}</div>` : ''}${body}</section>`;
const clTone = v => v >= 70 ? 'good' : v >= 40 ? '' : 'badc';
const clSeg = (v, n = 10, tone = clTone(v)) => { const on = v <= 0 ? 0 : clamp(Math.round(v / 100 * n), 1, n); return `<span class="clseg ${tone}" aria-hidden="true">${Array.from({ length: n }, (_, i) => `<i class="${i < on ? 'on' : ''}"></i>`).join('')}</span>`; };
const clGauge = (n, v, word, tone) => `<div class="clgauge"><small>${n}</small><b>${v === null ? '' : Math.round(v)}</b>${v === null ? '' : clSeg(v, 10, tone)}<em class="${tone ?? clTone(v ?? 50)}">${word}</em></div>`;
const clFact = (n, v, s = '') => `<div class="clfact"><small>${n}</small><b>${v}</b>${s ? `<em>${s}</em>` : ''}</div>`;
const clLine = (a, b, sub = '') => `<div class="clline"><span>${a}${sub ? `<small>${sub}</small>` : ''}</span><b>${b}</b></div>`;
const clSuit = (n, t = T(me())) => { const k = [...n].reduce((a, x) => a * 31 + x.charCodeAt(0) | 0, 11), id = 'cs' + [t.c2, k].join(); return `<img class="fc" src="${ART[id] || (ART[id] = portrait({ skin: SKIN[spin(k, 1) % 4], hair: spin(k, 2) % 2 ? '#c3c7d2' : HAIRC[spin(k, 3) % 3], hs: [2, 9, 18, 0][spin(k, 4) % 4], bs: BEARDS[spin(k, 5) % 13], wide: spin(k, 6) % 3 === 0, c1: '#34414f', c2: t.c2, suit: 1, old: 1 }))}" alt="">`; };
const clMe = () => { const c = cc(); return coachFace({ ...v2Identity(c.name), age: c.age }); };
const clSkill = x => x.sk ?? Math.round((x.off + x.def) / 2);

// ---- schemes on the board: circles are the offense, crosses the defense, the bright lines are what the scheme does ----
const CL_LINE = [[48, 47], [54, 47], [60, 46], [66, 47], [72, 47]], CL_RUSH = [[44, 38], [55, 38], [65, 38], [76, 38]];
const CL_BOARD = {
  'Track Meet': { o: [[8, 46], [29, 49], [112, 46], [92, 49], [60, 58], [51, 58]], go: [[[51, 58], [33, 57], [20, 46], [15, 20]], [[92, 47], [88, 36], [42, 32]], [[29, 47], [33, 28], [84, 23]]], soft: [[[112, 44], [112, 12]]] },
  'Vertical': { o: [[8, 46], [28, 49], [112, 46], [92, 49], [60, 58], [70, 58]], go: [[[8, 44], [8, 5]], [[28, 47], [28, 18], [36, 5]], [[92, 47], [92, 18], [84, 5]], [[112, 44], [112, 5]]], soft: [[[70, 58], [80, 50]]] },
  'Power Run': { o: [[8, 46], [79, 47], [41, 47], [86, 51], [60, 53], [60, 65]], go: [[[60, 63], [66, 52], [73, 38], [75, 10]]], block: [[[54, 49], [57, 55], [76, 54], [80, 38]], [[79, 45], [79, 37]], [[72, 45], [70, 37]], [[60, 44], [58, 37]], [[41, 45], [43, 37]]] },
  'West Coast': { o: [[8, 46], [27, 49], [112, 46], [80, 47], [60, 58], [69, 58]], go: [[[8, 44], [8, 38], [24, 27]], [[27, 47], [27, 30], [36, 30]], [[80, 45], [80, 30], [90, 30]], [[112, 44], [112, 38], [98, 25]]], soft: [[[69, 58], [88, 55], [102, 46]]] },
  'Pro Style': { o: [[8, 46], [80, 47], [112, 46], [96, 49], [60, 53], [60, 65]], go: [[[8, 44], [8, 22], [22, 7]], [[96, 47], [96, 26], [109, 14]], [[60, 63], [54, 50], [52, 32]]], soft: [[[112, 44], [112, 32], [106, 35]], [[80, 45], [80, 36], [62, 27]]] },
  'Pressure Front': { x: [[34, 27], [60, 27], [86, 27], [10, 33], [110, 33], [40, 11], [80, 11]], go: [[[44, 40], [44, 52], [54, 58]], [[55, 40], [57, 55]], [[65, 40], [63, 55]], [[76, 40], [76, 52], [66, 58]]] },
  'Zone Shell': { x: [[30, 27], [60, 27], [90, 27], [10, 28], [110, 28], [34, 10], [86, 10]], zone: [[34, 9, 27, 8], [86, 9, 27, 8], [30, 27, 15, 7], [60, 27, 13, 7], [90, 27, 15, 7]] },
  'Blitz Happy': { x: [[38, 27], [60, 27], [82, 27], [10, 34], [110, 34], [60, 9], [96, 22]], go: [[[38, 29], [48, 42], [55, 56]], [[60, 29], [60, 54]], [[82, 29], [73, 42], [65, 56]], [[96, 24], [84, 42], [70, 58]]], soft: [[[44, 40], [44, 50]], [[76, 40], [76, 50]]] },
};
function clBoard(s) {
  const b = CL_BOARD[s] || CL_BOARD['Pro Style'], def = !!b.x, ring = ([x, y]) => `<circle cx="${x}" cy="${y}" r="2.5"/>`, cross = ([x, y]) => `<path d="M${x - 2.2} ${y - 2.2}l4.4 4.4m0-4.4l-4.4 4.4"/>`, path = p => 'M' + p.map(q => q.join(' ')).join('L');
  const tip = (p, bar) => { const [a, z] = p.slice(-2), d = Math.atan2(z[1] - a[1], z[0] - a[0]), at = (r, o) => `${(z[0] + Math.cos(d + o) * r).toFixed(1)} ${(z[1] + Math.sin(d + o) * r).toFixed(1)}`; return bar ? `M${at(3, 1.571)}L${at(3, -1.571)}` : `M${at(4, 2.55)}L${z.join(' ')}L${at(4, -2.55)}`; };
  const draw = (list, cl, bar) => (list || []).map(p => `<path class="${cl}" d="${path(p)}${tip(p, bar)}"/>`).join('');
  return `<svg class="clboard" viewBox="0 0 120 70" aria-hidden="true"><path class="yd" d="M0 10H120M0 26H120M0 58H120"/><path class="los" d="M0 42H120"/>${(b.zone || []).map(([x, y, w, h]) => `<ellipse class="zn" cx="${x}" cy="${y}" rx="${w}" ry="${h}"/>`).join('')}${draw(b.block, 'soft', 1)}${draw(b.soft, 'soft')}${draw(b.go, 'go')}<g class="${def ? 'ghost' : 'men'}">${[...CL_LINE, ...(b.o || [[60, 57]])].map(ring).join('')}</g><g class="men">${def ? [...CL_RUSH, ...b.x].map(cross).join('') : ''}</g></svg>`;
}
function clScheme(s, off, o = {}) { // one scheme as a card: the drawing, what it is, and how your players suit it
  const v = schemeWorth(me(), s), need = off && NEED_MID[s] ? needW(schemeNeed(s, lineup(me()))) : null, tag = o.now ? '<u>Now</u>' : o.best ? '<u class="alt">Best fit</u>' : '';
  return `<${o.a ? `button data-a="${o.a}"` : 'div'} class="clscheme ${o.now ? 'cur' : ''}">${clBoard(s)}<span class="cltx"><b>${s}${tag}</b><small>${off ? PLAYBOOK[s].t : schemeTxt(D_SCHEME[s]) + '.'}${need ? ` Needs ${PLAYBOOK[s].need}.` : ''}</small><em>${need ? `<span>Your players ${wordT(need)}</span>` : off ? '<span>Suits any roster</span>' : ''}<span>Starters ${plusT(v.v)}</span><span>Fits <i>${v.fit} of ${v.n}</i></span></em>${o.more || ''}</span></${o.a ? 'button' : 'div'}>`;
}

// ---- the frame of Coach Career: who you are, every page in one list, and the page ----
const CL_ART = { plan: '########### #.........# #.#.#.###.# #..#......# #.#.#.###.# #.........# #.###.#.#.# #......#..# #.###.#.#.# #.........# ###########' };
Object.assign(MC_ART, CL_ART);
function clGroups() { // the same pages as careerNav(), with the coaching pages in a group of their own
  const out = []; for (const [k, n, sub] of careerNav()) {
    if (!sub) out.push({ k, n, a: [[k, n]] }); else { const work = sub.filter(x => ['plan', 'training', 'schemes'].includes(x[0])).map(([a, b]) => [a, { plan: 'Game plan', training: 'Development' }[a] || b]), rest = sub.filter(x => !work.some(w => w[0] === x[0])); if (work.length) out.push({ k: 'plan', n: 'Coaching', a: work }); if (rest.length) out.push({ k, n, a: rest }); }
  } return out;
}
const clIcon = k => mcIcon({ home: 'home', plan: 'plan', team: 'team', jobs: 'me', playing: 'star', history: 'star', league: 'league', settings: 'settings' }[k] || 'star');
function clFrame(html) {
  const main = html.match(/<main class="v2body">([\s\S]*)<\/main>/)?.[1], title = html.match(/<h1>([\s\S]*?)<\/h1>/)?.[1]; if (main === undefined) return html;
  const c = cc(), t = T(me()), at = UI.v2tab || 'home', gs = clGroups(), cur = gs.find(g => g.a.some(x => x[0] === at)) || gs[0], item = ([k, n], cl = '') => `<button class="v2btn ${cl} ${k === at || (cur === gs[0] && k === 'home') ? 'selected' : ''}" ${k === at ? 'aria-current="page"' : ''} data-a="v2tab|${k}">`;
  const side = gs.map(g => g.a.length > 1 ? `<h3>${clIcon(g.k)}${g.n}</h3>${g.a.map(x => item(x, 'clsub') + `${x[1]}</button>`).join('')}` : item(g.a[0]) + `${clIcon(g.k)}${g.n}</button>`).join('');
  const bar = gs.map(g => `<button class="v2btn ${g === cur ? 'selected' : ''}" data-a="v2tab|${g.a[0][0]}">${clIcon(g.k)}${g.n}</button>`).join(''), tabs = cur.a.length > 1 ? `<div class="cxsub cltabs" role="group">${cur.a.map(([k, n]) => v2Button('v2tab|' + k, n, k === at ? 'selected' : '')).join('')}</div>` : '';
  const role = c.done ? 'Retired' : saFirst() ? 'Former quarterback' : V2ROLES[c.role];
  return `<div class="v2shell mcgrid clgrid" id="mc"><div class="mcid clid"><span class="clface">${clMe()}</span><div><b>${esc(c.name)}</b><small>${role}</small><small>${esc(t.ab)}, ${recStr(t)}</small></div></div><div class="mcsave">${manualSaveButton()}</div><header class="v2head"><div><h1>${title}</h1><p>${L.year} · ${esc(weekLabel())}</p></div></header><main class="v2body cl">${tabs}${main.replace(/<div class="cxsub"[^>]*>[\s\S]*?<\/div>/, '')}</main><nav class="cxnav mcnav clside" aria-label="Coach Career">${side}</nav><nav class="cxnav mcnav clbar" aria-label="Coach Career">${bar}</nav></div>`;
}
{ const old = v2CareerPage; v2CareerPage = function () { const h = old(); return cc() ? clFrame(h) : h; }; }
{ const old = v2Setup; v2Setup = function () { const h = old(); return UI.v2?.mode === 'coach' ? mcSetup(h) : h; }; }

// ---- home ----
// The buttons and words of the week come from the page underneath, so everything that adds a button there still works.
function clWeek(html) {
  const top = html.slice(0, Math.max(0, html.indexOf('class="v2hero"'))), all = [...top.matchAll(/<button[^>]*data-a="([^"|]+)[^"]*"[^>]*>[\s\S]*?<\/button>/g)], got = k => top.match(k)?.[1] || '', order = b => /v2primary/.test(b[0]) ? 0 : 1;
  return { small: got(/<small>([\s\S]*?)<\/small>/), title: got(/<h2>([\s\S]*?)<\/h2>/), text: got(/<p>([\s\S]*?)<\/p>/), btns: all.sort((a, b) => order(a) - order(b)).map(b => b[0]).join('') };
}
const clSide = (t, sub) => `<div class="clteam">${helmet(t, 112)}<span><b>${esc(tname(t))}</b><small>${sub}</small></span></div>`;
function clStage(w) {
  const g = L.phase === 'off' || L.phase === 'pre' ? null : myGame(), t = T(me()), o = g && T(g.h === me() ? g.a : g.h);
  return `<section class="clstage ${o ? '' : 'solo'}" style="--tc:${t.c1};--oc:${o ? o.c1 : t.c1}">${clSide(t, recStr(t))}<div class="clvs"><small>${w.small}</small><h2>${o ? g.h === me() ? 'vs' : 'at' : w.title}</h2>${o ? '' : `<p>${w.text}</p>`}${wxLine(g)}</div>${o ? clSide(o, recStr(o)) : ''}<div class="clgo">${w.btns}${o ? `<p>${w.text.replace(/^[^·]*·\s*/, '')}</p>` : ''}</div></section>`;
}
function clStanding() { // how you are doing, in four numbers
  const c = cc(), s = jobSafety(), t = T(me()); return `<section class="clstand"><div class="clwho"><span class="clface">${clMe()}</span><span><b>${esc(c.name)}</b><small>${V2ROLES[c.role]}, ${c.age}</small><small>${c.history.length ? plural(c.history.length, 'season') + ' in coaching' : 'First season in coaching'}</small></span></div>${opt('car') ? clGauge('Job security', s, safeWord(s)[0]) : ''}${clGauge('Reputation', c.grade, 'Around the league')}${clGauge('Staff trust', c.trust, relWord(c.trust))}<div class="clgauge"><small>Last game</small><b class="clgrade">${c.ex ? gradeW(c.ex.n) : '—'}</b><em>${c.ex ? `${c.ex.won ? 'Won' : 'Lost'} ${c.ex.sc.join('-')}` : 'Not graded yet'}</em></div></section>${opt('car') ? `<p class="clnote cltight">This roster should win about ${Math.round(wantPct() * 17)}${L.phase !== 'off' && t.w + t.l ? `. You are ${recStr(t)}` : ''}. You have called ${plural(c.played || 0, 'game')}.</p>` : ''}`;
}
const clLevel = z => z > 1 ? 5 : z > .35 ? 4 : z > -.35 ? 3 : z > -1 ? 2 : 1;
const clScout = (k, z) => { const [w, cl] = rankWord(z); return `<div class="clscout"><span>${SCOUT[k]}</span>${clSeg(clLevel(z) * 20, 5, cl)}<i class="${cl}">${w}</i></div>`; };
function clLastGame() { const x = cc().ex; return x && opt('weekly') ? clBox('Last game', `<div class="clmark"><strong>${gradeW(x.n)}</strong><div><b>${esc(x.w)}, ${x.won ? 'won' : 'lost'} ${x.sc.join('-')} against ${esc(theT(T(x.foe)))}</b><small>You got ${x.n}. 70 is what this lineup should do against that opponent.${x.big ? ' A big game counts for more.' : ''}</small></div></div>${x.why.map(([n, v]) => `<div class="clwhy"><i class="${v >= 74 ? 'good' : v < 62 ? 'badc' : ''}">${gradeW(v)}</i><span>${esc(n)}</span></div>`).join('')}`) : ''; }
function clHome(html) {
  const c = coachReady(), w = clWeek(html), z = ['reg', 'post'].includes(L.phase) && opt('weekly') ? gpAdvice() : null, foe = gpFoe(), o = L.phase === 'off' && !c.contractNeeded && !c.jobNeeded && c.history[0]?.y === L.year ? offYear() : null, left = o ? offMax() - o.a.length : 0, note = (c.notes || [])[0];
  const plan = z ? clBox('This week', Object.entries(z.z).sort((a, b) => Math.abs(b[1]) - Math.abs(a[1])).slice(0, 3).map(([k, v]) => clScout(k, v)).join('') + `<p class="clnote">${planLine()}</p><div class="v2row">${gamePlan().locked ? '' : v2Button('cxrec', 'Use the staff’s plan', 'v2primary')}${v2Button('v2tab|plan', 'Open game plan')}</div>`, 'clscouts', `<span>What ${esc(tname(foe))} do best and worst</span>`) : '';
  const lefts = [o ? clBox('Your offseason', `<p>${left ? `You have ${plural(left, 'free block')} before the season.` : 'Your offseason is planned.'}</p>${v2Button('v2tab|offs', left ? 'Plan your offseason' : 'See your offseason', left ? 'v2primary' : '')}`) : '', plan, clLastGame(), opt('stories') && storyRows(1).length ? v2Panel('Storylines', storyHtml(1)) : '', note ? clBox('Career update', `<div class="v2newsrow"><small>${esc(note.w || '')} · ${note.y}</small><p>${esc(note.s)}</p></div>`) : '', ciLeaders()], rights = [ciTeamPanel(), ciStandings(), ciNext(4)];
  return clStage(w) + clStanding() + `<div class="mccols"><div class="mccol">${lefts.join('')}</div><div class="mccol">${rights.join('')}</div></div>` + (L.phase === 'off' ? `<div class="v2row">${polBtn('v3summary', 'Season card')}</div>` : '');
}
{ const old = v2Home; v2Home = function () { const h = old(), c = cc(); return !c || c.done || c.first ? h : clHome(h); }; }

// ---- the call sheet ----
function clCol(title, a, list, v, rec, off, cl = '') { // one column of the sheet: pick one line
  return `<div class="clcol ${cl}"><h3>${title}</h3>${Object.entries(list).map(([k, [n, d]]) => `<button class="${String(k) === String(v) ? 'cur' : ''}" aria-pressed="${String(k) === String(v)}" ${off ? 'disabled' : ''} data-a="${a}|${k}"><b>${n}${String(k) === String(rec) ? '<u>Staff pick</u>' : ''}</b>${d ? `<small>${d}</small>` : ''}</button>`).join('')}</div>`;
}
function clUnits() { // where the group you coach ranks
  const c = cc(), pos = V2GROUPS[c.role]?.length ? V2GROUPS[c.role] : OFF_POS, a = L.teams.map(t => ({ t, v: ovrLine(avg(pos, k => avg(lineup(t.id)[k], raw)), OVR_PRO) })).sort((x, y) => y.v - x.v), r = a.findIndex(x => x.t.id === me());
  return clBox('Unit comparison', [...a.slice(0, 5), ...(r >= 5 ? [a[r]] : [])].map(x => `<div class="clrank ${x.t.id === me() ? 'own' : ''}"><i>${a.indexOf(x) + 1}</i>${helmet(x.t, 28)}<span>${esc(tname(x.t))}</span>${tmBar(a.indexOf(x) + 1, 32)}<b>${Math.round(x.v)}</b></div>`).join(''), '', `<span>${isPosCoach(c.role) ? 'Your position group' : 'Starting offenses'}, best in the league first</span>`);
}
planPage = function () {
  const c = coachReady(), foe = gpFoe(); if (foe < 0 || !['reg', 'post'].includes(L.phase)) return clBox('No opponent this week', '<p>Your next scouting report comes with your next game.</p>') + clUnits();
  const a = gpAdvice(), g = gamePlan(), t = T(foe), off = !!g.locked, r = c.role, pos = isPosCoach(r), half = (n, ks) => `<div><h3>${n}</h3>${ks.map(k => clScout(k, a.z[k])).join('')}</div>`;
  const report = `<section class="clreport" style="--oc:${t.c1}"><div class="clfoe">${helmet(t, 104)}<div><small>Scouting report</small><h2>${esc(tname(foe))}</h2><p>${recStr(t)}. ${esc(t.coach.os)} offense, ${esc(t.coach.ds)} defense.</p></div>${a.star ? `<button class="clstar" data-a="v2profile|${a.star.id}">${face(a.star)}<span><small>Watch</small><b>${esc(full(a.star))}</b><small>${spotOf(a.star)}, ${ovrT(a.star)}</small></span></button>` : ''}</div><div class="clhalves">${half('When you have the ball', ['cov', 'rund', 'rush'])}${half('When they have the ball', ['pass', 'run', 'prot'])}</div><p class="clnote">Compared with the league. ${c.sk.scheme >= 7 ? 'Your reports are sharp.' : 'Your reports get sharper as your scheme skill grows.'}</p></section>`;
  const nobody = { 0: ['Nobody', 'Spread it around.'] }, feat = [[0, nobody[0]], ...wide().map(p => [p.id, [esc(nm(p)), `${p.pos}, ${ovrT(p)}`]])], cols = [];
  if (pos) cols.push(clCol('Your unit this week', 'cxgp|unit', GP_UNIT[r], g.unit, a.unit, off, 'span'));
  else {
    if (r === 'hc') cols.push(clCol('Who runs the offense', 'cxgp|own', { 0: ['Your coordinator', `${T(me()).oc ? cname(T(me()).oc) : 'He'} plans it. You keep your eye on the whole team.`], 1: ['You do', 'You set every detail. The rest of the team gets a little less of you.'] }, +g.own, null, off));
    if (r === 'oc' || g.own) cols.push(clCol('Attack', 'cxgp|atk', GP_ATK, g.atk, a.atk, off), clCol('Personnel', 'cxgp|pers', GP_PERS, g.pers, a.pers, off), clCol('Protection', 'cxgp|prot', GP_PROT, g.prot, a.prot, off), `<div class="clcol"><h3>Feature one player</h3>${feat.map(([k, [n, d]]) => `<button class="${+k === +g.feat ? 'cur' : ''}" aria-pressed="${+k === +g.feat}" ${off ? 'disabled' : ''} data-a="cxgp|feat|${k}"><b>${n}${+k === +a.feat ? '<u>Staff pick</u>' : ''}</b><small>${d}</small></button>`).join('')}</div>`);
    if (r === 'hc') cols.push(clCol('Defense', 'cxgp|def', GP_DEF, g.def, a.def, off), clCol('Practice', 'cxgp|prac', GP_PRAC, g.prac, null, off));
  }
  const stale = !pos && g.seen.filter(x => x === g.atk && x !== 'bal').length >= 2 && !off ? '<p class="flag clnote">You have leaned on this attack for weeks. They will be ready for it.</p>' : '', bar = `<div class="clsheethd"><div><h2>${off ? 'The plan is set' : pos ? 'Unit plan' : r === 'oc' ? 'Offensive call sheet' : 'Call sheet'}</h2><p>${planLine()}</p></div>${off ? '' : v2Button('cxrec', 'Use the staff’s plan', 'v2primary')}</div>`;
  const ask = pos ? clBox('A word with the coordinator', `<p>${g.ask === 1 ? `He agrees: more ${r === 'rb' ? 'runs' : 'throws'} this week.` : g.ask ? 'He is staying with his own plan this week.' : `You do not call the plays. You can ask for more ${r === 'rb' ? 'runs' : 'throws'}, and your trust decides how that goes.`}</p>${g.ask || off ? '' : v2Button('cxask', 'Ask for more work')}`) : '';
  return report + `<section class="clsheet ${off ? 'set' : ''}">${bar}<div class="clcols n${cols.length}">${cols.join('')}</div>${stale}</section>` + (ask ? `<div class="cltwo">${ask}${clUnits()}</div>` : clUnits());
};

// ---- development ----
const clPlus = v => { const n = Math.round(v) || 0; return (n > 0 ? '+' : '') + n; };
const clRange = p => { const w = v => clamp((ovrLine(v, OVR_PRO) - 55) / 44 * 100, 0, 100); return `<span class="clrange" aria-hidden="true"><i style="width:${w(raw(p)).toFixed(0)}%"></i><u style="left:${w(Math.max(p.pot, raw(p))).toFixed(0)}%"></u></span>`; }, clOvr = v => ovrOf(v);
const clSkills = (note = 1) => clBox('Your skills', Object.entries(SK).map(([k, n]) => `<div class="clskill"><b>${n}</b>${clSeg(cc().sk[k] * 10, 10, '')}<strong>${cc().sk[k].toFixed(1)}</strong>${note ? `<small>${{ teach: 'How well plans take.', scheme: 'Sharper reports and plans.', lead: 'Your voice with the team, the GM and owners.' }[k]}</small>` : ''}</div>`).join(''));
devPage = function () {
  const c = coachReady(), slots = c.role === 'qb' ? Math.min(PLAN_SLOTS.qb, planPlayers().length * 2) : PLAN_SLOTS[c.role], out = ['Went backwards', 'Leveled off', 'On track', 'Breakthrough'], who = p => `<button class="clname" data-a="v2profile|${p.id}">${face(p)}<span><b>${esc(full(p))}</b><small>${spotOf(p)}, ${p.age}${p.res ? ', reserve' : ''}${p.inj && !p.inj.play ? ', <i class="badc">injured</i>' : ''}</small></span></button>`;
  const cards = c.plans.map(x => { const p = P(x.p); if (!p) return ''; const w = paceWord(planPace(p, x.f)); return `<div class="clplan">${who(p)}<div class="clwork"><b>${PLAN_KIND[x.f][0]}${x.k ? ': ' + ATTR[x.k].toLowerCase() : ''}</b><span class="clseg clwk" aria-hidden="true">${Array.from({ length: PLAN_WEEKS }, (_, i) => `<i class="${i < x.w ? 'on' : ''}"></i>`).join('')}</span><small>Week ${x.w} of ${PLAN_WEEKS}. Outlook: <i class="${w[1]}">${w[0].toLowerCase()}</i></small></div>${v2Button(`cxstop|${p.id}|${x.f}`, 'Stop', 'v2subtle')}</div>`; }).join('');
  const open = Math.max(0, slots - c.plans.length), full_ = c.plans.length >= PLAN_SLOTS[c.role], a = planPlayers().filter(p => planRoom(p.id)).sort((x, y) => planPace(y, 'tech') - planPace(x, 'tech')).filter(p => c.role !== 'hc' || p.age <= growAge(p) + 1 || (p.fm ?? 5) < 4.5).slice(0, 26);
  const rows = a.map(p => `<div class="cldev">${who(p)}<div class="clgrow">${clRange(p)}<small><b>${clOvr(raw(p))}</b> now, ${clOvr(Math.max(p.pot, raw(p)))} possible</small></div><small class="clstate">${phaseOf(p)}<br>IQ ${iqWord(iqOf(p)).toLowerCase()}</small>${v2Button('cxplan|' + p.id, 'Plan', full_ ? 'disabled' : '')}</div>`).join('');
  const intro = c.role === 'hc' ? 'You pick two priorities for the whole team. Your assistants do the teaching, so their skill counts as much as yours.' : c.role === 'oc' ? 'Three projects from the whole offense, next to your game planning.' : c.role === 'qb' ? 'Your room is small, so each quarterback can work on two things at once.' : 'You work with your unit every day. Four players can have a long plan at the same time.';
  return clBox('Development plans', `<div class="clplans">${cards}${Array.from({ length: open }, () => `<div class="clplan open"><b>Open slot</b><small>Pick a player below.</small></div>`).join('')}</div><p class="clnote">${intro} A plan runs ${PLAN_WEEKS} weeks and does not always work. Age, room to grow, playing time, form and your teaching decide.</p>`, '', `<span>${c.plans.length} of ${slots} in use</span>`)
    + `<div class="clmain"><div>${clBox('Who could grow', rows || '<p>Nobody else has room for a plan.</p>', '', '<span>Most to gain first</span>')}</div><aside>${clSkills()}${c.role === 'rb' ? clBox('Carry distribution', '<p>Share of ordinary carries for the starter.</p><div class="v2row">' + [50, 55, 60, 65, 70, 75, 80].map(n => v2Button('v2split|' + n, n + '/' + (100 - n), T(me()).rb.split === n ? 'selected' : '')).join('') + '</div>') : ''}${c.log.length ? clBox('Finished plans', c.log.slice(0, 10).map(x => clLine(`${esc(x.n)}`, clPlus((x.r1 - x.r0) * 20), `<i class="${x.o > 1 ? 'good' : x.o ? '' : 'badc'}">${out[x.o]}</i>. ${PLAN_KIND[x.f][0]}, ${x.y}`)).join('')) : ''}</aside></div>`;
};

// ---- schemes ----
v2SchemesPage = function () {
  const c = cc(), t = T(me()); if (!c) return ''; const group = isPosCoach(c.role), best = bestScheme(me()), part = (n, k, obj, now) => clBox(n, `<div class="clschemes">${Object.keys(obj).map(s => clScheme(s, k === 'o', { a: `v2scheme|${k}|${s}`, now: s === now, best: k === 'o' && s === best })).join('')}</div>`, '', `<span>${group ? 'Recommend one. The head coach decides.' : 'Tap a scheme to run it. It counts right away.'}</span>`);
  return part('Offense', 'o', O_SCHEME, t.coach.os) + (c.role === 'hc' ? part('Defense', 'd', D_SCHEME, t.coach.ds) : '');
};

// ---- people ----
const clPerson = (img, n, role, v, text) => `<div class="clperson"><span class="clface f84">${img}</span><div><small>${role}</small><b>${n}</b>${clSeg(v)}<em class="${clTone(v)}">${relWord(v)}</em></div><p>${text}</p></div>`;
const clSeat = (x, k, cl = '') => x ? `<div class="clseat ${isYou(x) ? 'you' : ''} ${cl}"><span class="clface">${isYou(x) ? clMe() : coachFace(x)}</span><span><small>${JOB_NAME[k].replace(/^./, a => a.toUpperCase())}</small><b>${isYou(x) ? 'You' : esc(cname(x))}</b>${isYou(x) ? '' : `<small>${x.age}, skill ${Math.round(clSkill(x))} of 10</small>`}</span></div>` : '';
const clTree = t => `<div class="cltree">${clSeat(t.coach, 'hc', 'top')}<div class="clrow2">${clSeat(t.oc, 'oc')}${clSeat(t.dc, 'dc')}</div><div class="clrow3">${PCS.map(k => clSeat(seatOf(t, k), k)).join('')}</div></div>`;
{ const old = peoplePage; peoplePage = function () {
  if (!cc()) return old(); const c = coachReady(), t = T(me()), g = gmOf(me()), o = teamOwner(me());
  return clBox('Front office', `<div class="cltwo">${clPerson(clSuit(g.n), esc(g.n), 'General manager', c.gm, `${esc(g.style)}. He makes the roster decisions. ${c.role === 'hc' ? 'You can argue, and a good relationship makes him listen.' : 'Your voice counts more with trust, results and a bigger job.'} Today you would change his mind about ${Math.round(sway() * 100)}% of the time.`)}${clPerson(clSuit(o.n), esc(o.n), 'Owner', c.own, `${o.t[0]}. ${o.t[1]}.${c.goal?.y === L.year ? ` You agreed on ${c.goal.w} wins.` : ''}`)}</div>`) + clBox('The staff', clTree(t) + (c.role === 'hc' ? '<p class="clnote">You hire and replace assistants after the season, once your own job is settled.</p>' : ''));
}; }

// ---- jobs ----
const clOdds = p => p > .7 ? ['Very likely', 5] : p > .45 ? ['Good chance', 4] : p > .2 ? ['Outside chance', 3] : p > .06 ? ['Long shot', 2] : ['Very unlikely', 1];
const clKnows = t => { const s = cc()?.qb ? saKnows(t) : ''; return s ? `<small class="good">${esc(s)}</small>` : ''; };
const clOffer = (o, i) => `<div class="cloffer" style="--oc:${T(o.t).c1}">${helmet(T(o.t), 84)}<div><small>${esc(o.label)}</small><b>${V2ROLES[o.role]}</b><span>${esc(tname(o.t))}, ${recStr(T(o.t))}</span></div><p>${/left$/.test(o.label) ? '' : `${yrsT(o.yrs)}. `}${o.t === me() ? 'You know everybody here.' : `GM: ${esc(gmOf(o.t).style)}. Owner: ${teamOwner(o.t).t[0].toLowerCase()}.`}${clKnows(o.t)}</p>${v2Button('v2job|' + i, 'Accept', 'v2primary')}</div>`;
const CL_WHY = { fired: 'The last one was fired', 'let go': 'The last one was let go', retired: 'The last one retired', promoted: 'The last one was promoted', left: 'The last one left' };
const clOpening = (j, i, left) => { const [w, n] = clOdds(j.p); return `<div class="clopen">${helmet(T(j.t), 40)}<span><b>${V2ROLES[j.k]}</b><small>${esc(tname(j.t))}, ${recStr(T(j.t))}. ${CL_WHY[j.why] || 'Open'}.</small>${clKnows(j.t)}</span><span class="clodds">${j.st ? `<i class="${j.st > 0 ? 'good' : 'badc'}">${j.st > 0 ? 'Offer' : 'They said no'}</i>` : `${clSeg(n * 20, 5, n > 3 ? 'good' : n < 3 ? 'badc' : '')}<small>${w}</small>`}</span>${j.st || !left ? '<span></span>' : v2Button('cxint|' + i, 'Interview')}</div>`; };
const clMarket = (m, note = '') => clBox('Offers', m.offers.length ? `<div class="cloffers">${m.offers.map(clOffer).join('')}</div>` : '<p>No offers yet. Interview for an open job below.</p>') + clBox('Open jobs', note + (m.jobs.map((j, i) => [j, i]).filter(([j]) => cc().first || j.p > .015).slice(0, cc().first ? 99 : 14).map(([j, i]) => clOpening(j, i, m.left)).join('') || '<p>Nothing open that fits you this year.</p>'), '', `<span>${m.left} ${m.left === 1 ? 'interview' : 'interviews'} left</span>`);
const clAide = (k, act) => { const x = seatOf(T(me()), k); return x ? `<div class="clseatrow">${clSeat(x, k)}${act}</div>` : ''; };
const clStaff = () => { const c = cc(), cap = s => s.replace(/^./, a => a.toUpperCase()); return clBox('Build your staff', L.vac.filter(v => v.t === me()).map(v => `<h3>${cap(JOB_NAME[v.k])}</h3><div class="clhires">${(c.pool?.[v.k] || []).map((x, i) => { const [fn, ...ln] = String(x.n).split(' '); return `<div class="clhire"><span class="clface">${coachFace({ fn, ln: ln.join(' '), age: x.age })}</span><span><b>${esc(x.n)}</b><small>${x.age}. ${x.from}. Reputation ${x.rp}</small></span><strong>${x.sk}<small>of 10</small></strong>${v2Button(`cxhire|${v.k}|${i}`, 'Hire', 'v2primary')}</div>`; }).join('') || '<p>No strong candidates. The team will find someone.</p>'}</div>`).join(''), '', v2Button('cxstaff', 'Let the GM fill the rest', 'v2subtle')); };
jobsPage = function () {
  const c = coachReady(), m = c.mkt, v = c.verdict, s = jobSafety(), quit = canRetire() ? clBox('Retirement', `<p>You can end your career any time after a season.</p>${v2Button('cxretire', c.jobNeeded ? 'Retire from coaching' : 'Retire', 'v2subtle')}`) : '';
  const head = `<section class="clstand job"><div class="clwho">${helmet(T(me()), 72)}<span><b>${V2ROLES[c.role]}</b><small>${esc(tname(me()))}, ${recStr(T(me()))}</small><small>${yrsT(c.contractYears)} on your contract</small></span></div>${opt('car') ? clGauge('Job security', s, safeWord(s)[0]) : ''}${clGauge('Reputation', c.grade, 'Around the league')}${clGauge('Staff trust', c.trust, relWord(c.trust))}</section>`;
  const review = v && v.y >= L.year - 1 ? clBox(`Review of ${v.y}`, `<div class="clmark"><strong>${gradeW(v.s)}</strong><div>${v.txt.map(x => `<p>${esc(x)}</p>`).join('')}</div></div>`) : '';
  if (c.staff) return clStaff() + head + review;
  if (!c.jobNeeded || !m) return head + `<div class="cltwo">${review || clBox('The job market', '<p>The market opens after the season. Jobs open when teams fire, lose or promote someone.</p>')}${clSkills(0)}</div>` + (c.role === 'hc' && L.phase === 'off' && L.stage === 'resign' ? clBox('Your assistants', ['oc', 'dc', ...PCS].map(k => clAide(k, v2Button('cxfire|' + k, 'Replace', 'v2subtle'))).join('')) : review ? '<p class="clnote">The market opens after the season. Jobs open when teams fire, lose or promote someone.</p>' : '') + quit;
  return (m.gone ? `<section class="clgone"><h2>You are out of a job</h2><p>${esc(m.gone)} It happens to almost every coach. The way back starts here.</p></section>` : '') + clMarket(m) + head + `<div class="cltwo">${review}${clSkills(0)}</div>` + quit;
};
saFirstPage = function () {
  const c = coachReady(), m = c.mkt, q = c.qb; return `<section class="clstand job"><div class="clwho"><span class="clface">${clMe()}</span><span><b>Former quarterback</b><small>${esc(tname(q.home))}, ${c.age} years old</small><small>${esc(saSum(L.qbPast))}${q.hall ? ', Hall of Fame' : ''}</small></span></div>${clGauge('Reputation', c.grade, 'Around the league')}${Object.entries(SK).map(([k, n]) => clGauge(n, c.sk[k] * 10, 'On day one', '')).join('')}</section>` + clMarket(m, '<p>Almost everyone starts with a position group. A coordinator job right away takes a big name.</p>') + saBring() + `<div class="v2row">${v2Button('sastay', 'Stay retired for now', 'v2subtle')}</div>`;
};

// ---- the offseason ----
{ const old = offPage; offPage = function () {
  if (!cc() || L.phase !== 'off') return old(); const o = offYear(), n = offMax(), left = n - o.a.length;
  return clBox('Your offseason', `<div class="clweeks" aria-hidden="true">${Array.from({ length: n }, (_, i) => `<i class="${i < o.a.length ? 'on' : ''}">${i < o.a.length ? esc(offList().find(x => x[0] === o.a[i])?.[1] || 'Done') : 'Free'}</i>`).join('')}</div><div class="cloffs">${offList().map(([k, a, d]) => `<button class="${o.a.includes(k) ? 'cur' : ''}" ${o.a.includes(k) || !left ? 'disabled' : ''} data-a="cxoff|${k}"><b>${a}</b><small>${o.a.includes(k) ? 'Done' : d}</small></button>`).join('')}</div>`, '', `<span>${left} of ${n} blocks left</span>`) + (opt('life') ? lifePanel() : '');
}; }

// ---- legacy ----
{ const old = v2HistoryPage; v2HistoryPage = function () {
  const c = cc(); if (!c || c.first) return old(); coachReady(); const b = coachBook(), v = clamp(b.sc / b.bar * 100, 0, 100), by = Object.entries(b.by), w = sum(by, x => x[1].w), l = sum(by, x => x[1].l), aides = aidesHtml(), peak = Math.max(1, ...c.history.map(h => h.w ?? +String(h.rec).split('-')[0]));
  const hall = `<section class="clhall"><div class="clcase"><small>Hall of Fame case</small><b>${Math.round(v)}<i>%</i></b>${clSeg(v, 20, v >= 100 ? 'good' : '')}<p>${b.sc >= b.bar ? 'You have done enough.' : 'Results, titles, player development and the coaches you raised all count. Head coach or not.'}</p></div><div class="clfacts">${clFact('Seasons', c.history.length)}${clFact('Record', `${w}-${l}`)}${clFact('Titles', c.history.filter(x => x.champ).length)}${clFact('Breakthroughs', b.great, b.found ? `${b.found} overlooked before` : 'players with you')}${b.coy ? clFact('Coach of the year', b.coy) : ''}</div></section>`;
  const line = c.history.length ? `<div class="clyears">${c.history.map(h => { const t = T(h.team), n = h.w ?? +String(h.rec).split('-')[0]; return `<div class="clyear ${h.champ ? 'won' : ''}"><i>${h.y}</i>${helmet(t, 38)}<span><b>${esc(tname(h.team))}</b><small>${V2ROLES[h.role] || ''}, age ${h.age}</small></span><span class="clwins"><u style="width:${(n / peak * 100).toFixed(0)}%;background:${t.c1}"></u></span><em>${esc(h.rec)}</em><strong>${gradeW(h.s ?? h.grade)}</strong>${h.champ ? '<small class="flag">Champion</small>' : ''}</div>`; }).join('')}</div>` : '<p>Your history begins at the end of your first season.</p>';
  return (saPast() ? saLegacy() : '') + hall + clBox('Season by season', line, '', `<div class="v2row">${polBtn('v3summary', 'Season card')}${polBtn('v3clips', 'Saved highlights')}</div>`) + `<div class="cltwo"><div class="clstack">${by.length ? clBox('Record by job', by.map(([k, x]) => clLine(V2ROLES[k], gradeW(x.ev / x.y), `${plural(x.y, 'season')}, ${x.w}-${x.l}${x.ti ? ', ' + plural(x.ti, 'title') : ''}`)).join('')) : ''}${clSkills(0)}${aides ? v2Panel('Coaches who worked for you', aides) : ''}</div>${clBox('Career diary', (c.notes || []).map(n => `<div class="v2newsrow"><small>${n.y} · ${esc(n.w)}</small><p>${esc(n.s)}</p></div>`).join('') || '<p>No entries yet.</p>')}</div>`;
}; }

// ---- a franchise: Coaching, Staff and Schemes ----
const clSpec = (k, x) => `Teaches ${x.sp.toLowerCase()}`;
function clCoord(k) { // one coordinator as a card that opens his page
  const x = T(me())[k], K = COORD[k]; return x ? `<button class="clcoord" data-a="staff|${k}"><span class="clface">${coachFace(x)}</span><span><small>${K.n}</small><b>${esc(cname(x))}</b>${clSeg(x.sk * 10, 10, '')}<small>Skill ${x.sk} of 10. ${clSpec(k, x)}. ${yrsT(x.yrs)} left</small></span></button>` : `<button class="clcoord none" data-a="staff|${k}"><span class="clface"></span><span><small>${K.n}</small><b class="badc">Open job</b><small>Tap to see who is free</small></span></button>`;
}
const clOwnScheme = off => { const c = coach(), s = off ? c?.os : c?.ds; return c ? clScheme(s, off, { a: 'schemes|' + (off ? 'o' : 'd'), more: `<span class="clmore"><span>${sysT(T(me()), off)}.</span><b>Change ${off ? 'offense' : 'defense'}</b></span>` }) : ''; };
const clGoals = (a, cl = '') => `<div class="clgoals ${cl}">${a.map(x => `<div class="${x.ok === undefined ? '' : x.ok ? 'yes' : 'no'}"><i aria-hidden="true">${x.ok === undefined ? '' : x.ok ? '✓' : '✗'}</i><span><b>${esc(x.x)}</b>${x.got ? `<small>${x.ok ? 'Met' : 'Missed'}: ${x.got}</small>` : ''}</span></div>`).join('')}</div>`;
const clPage = (key, h, body) => scroller(key, h, `<div class="cl clf">${body}</div>`);
V.coaching = () => {
  const t = T(me()), up = callUps().length, sick = roster(me()).filter(p => p.inj && !p.inj.play).length, young = roster(me()).filter(canGrow).length, duo = roster(me()).filter(mentorOf).length, g = teamGoals(), last = (g || L.fg)?.last;
  const row = (a, n, s, c = '') => `<button class="clduty" data-a="${a}"><b>${n}</b><span class="${c}">${s}</span><i aria-hidden="true">▸</i></button>`;
  return page({ t: 'Coaching', sub: 'Staff, goals and player growth', l: dateChip(), r: chip(`${Math.round(morale())}% ${moodFace(morale())}`), foot: [homeB(), btn('view|moves', 'Trades'), btn('view|agency', 'Free agency'), btn('view|deals', 'Contracts & draft'), btn('coaches', 'League coaches'), ...advOff()], body: (w, h) => clPage('coaching', h, `<div class="cltwo"><div class="clstack">${clBox('Your staff', clCoord('oc') + clCoord('dc'), '', btn('view|coach', 'Staff and schemes', 'v2btn'))}${clBox(g ? 'Goals this week' : 'Goals', g ? clGoals(g.a) : `<p>${L.phase === 'reg' ? 'No game this week.' : 'Three new goals come with every game.'}</p>`)}</div><div class="clstack">${clBox('Your players', row('ros|Growth', 'Growth', `${young} can still improve`))}${last ? clBox(`${last.w}: ${last.met} of 3 met`, clGoals(last.a)) : ''}</div></div>`) });
};
V.coach = () => {
  if (UI.sub.stf && UI.sub.stf !== 'hc') return coordPage(UI.sub.stf);
  return page({ t: 'Staff and schemes', sub: 'You are the head coach', l: capChip(), r: dateChip(), foot: [coachB(), ...staffTabs('hc'), ...advOff()], body: (w, h) => clPage('hc', h, clBox('Your schemes', `<div class="clschemes two">${clOwnScheme(1)}${clOwnScheme(0)}</div>`) + clBox('Your staff', `<div class="cltwo">${clCoord('oc')}${clCoord('dc')}</div><p class="clnote">Coordinators improve player execution and development, regardless of the playbook you choose.</p>`)) });
};
coordPage = function (k) {
  const t = T(me()), c = t[k], K = COORD[k], open = coordOpen(k), all = [...(c ? [c] : []), ...(open ? L.coords[k] : [])], i = UI.ci = clamp(UI.ci || 0, 0, Math.max(0, all.length - 1)), x = all[i], cand = x !== c, up = p => (x.sk - 6) * .065 + (K.sp[x.sp].includes(p) ? .3 : 0);
  const lift = p => { const v = up(p), w = clamp(Math.abs(v) / .6 * 50, 0, 50); return `<div class="cllift"><b>${p}</b><span><i class="${v > .045 ? 'good' : v < -.045 ? 'badc' : ''}" style="${v < 0 ? 'right' : 'left'}:50%;width:${w.toFixed(0)}%"></i></span>${plusT(v)}</div>`; };
  const list = all.length > 1 ? clBox(c ? 'Yours and who is free' : 'Who is free', all.map((y, n) => `<button class="clcand ${n === i ? 'cur' : ''}" aria-pressed="${n === i}" data-a="cp|${n}"><span class="clface">${coachFace(y)}</span><span><b>${esc(cname(y))}</b><small>${y === c ? 'Yours' : y.age + ' years old'}. ${clSpec(k, y)}</small></span><strong>${y.sk}</strong></button>`).join('')) : '';
  return page({ t: space().port ? k === 'oc' ? 'Offense coach' : 'Defense coach' : K.n, sub: open ? cand ? `Candidate ${i + (c ? 0 : 1)} of ${L.coords[k].length}` : 'Yours. The list shows who is free' : 'Changes open after the season', l: capChip(), r: dateChip(), foot: [coachB(), ...staffTabs(k), x && !cand && x.yrs < 3 ? btn('extco|' + k, 'Extend') : '', x && !cand && canPromote(k) ? btn('promo|' + k, 'Make head coach') : '', x && cand ? btn(`hireco|${k}|${L.coords[k].indexOf(x)}`, c ? 'Hire instead' : 'Hire', 'go') : '', ...advOff()], body: (w, h) => !x ? '<p class="none">Nobody is free right now.</p>' : clPage('co' + k, h, `<section class="clcoach" style="--tc:${t.c1}"><span class="clface f128">${coachFace(x)}</span><div><small>${cand ? 'Candidate' : K.n}</small><h2>${esc(cname(x))}</h2>${cand ? '' : btn('namec|' + k, 'Change name', 'v2btn')}</div><div class="clfacts">${clFact('Skill', x.sk, 'of 10')}${clFact('Age', x.age)}${clFact('Teaches', x.sp)}${cand ? '' : clFact('Contract', yrsT(x.yrs))}</div></section><div class="${list ? 'cltwo' : ''}">${clBox('What he does for your ' + (k === 'oc' ? 'offense' : 'defense'), K.side.map(lift).join('') + `<p class="clnote">Added to every rating in games. No scheme-match bonus or penalty. Young ${x.sp.toLowerCase()} also develop 15% faster.</p>`)}${list}</div>`) });
};
offenseCard = function (c) {
  const best = bestScheme(me()); modal(`<div class="cl clpick"><h2>Pick your offense</h2><p>It decides the plays you get. You can change it between games. A new system takes time to learn.</p><div class="clschemes">${Object.keys(O_SCHEME).map(s => clScheme(s, 1, { a: 'setsch|' + s, now: s === c.os, best: s === best })).join('')}</div><div class="row end">${btn('close', 'Close')}</div></div>`);
};
{ const old = schemesCard; schemesCard = function (side) {
  const c = coach(); if (side === 'o' || !c) return old(side); modal(`<div class="cl clpick"><h2>Choose your defense</h2><p>You can change it between games. A new system takes time to learn.</p><div class="clschemes">${Object.keys(D_SCHEME).map(s => clScheme(s, 0, { a: 'setsch|' + s, now: s === c.ds })).join('')}</div><div class="row end">${btn('close', 'Close')}</div></div>`);
}; }
coachesScreen = function () { // every head coach, best record first
  const sum2 = t => { const m = t.coach.tot || [0, 0], now = t.coach.hs?.[0]?.[0] !== L.year; return [m[0] + (now ? t.w : 0), m[1] + (now ? t.l : 0)]; }, pct = t => { const [w, l] = sum2(t); return w + l ? w / (w + l) : 0; };
  const a = L.teams.filter(t => t.coach).sort((x, y) => winPct(y) - winPct(x) || pct(y) - pct(x)), hot = t => t.id !== me() && t.w + t.l > 5 && (winPct(t) < .32 || (t.coach.yrs <= 1 && winPct(t) < .45)), good = c => clamp(Math.round((c.off + c.def + c.dev + c.mot) / 4) / 2, .5, 5);
  return page({ t: 'Head coaches', sub: 'Around the league', r: dateChip(), foot: [closeB()], body: (w, h) => clPage('hcs', h, `<div class="clleague">${a.map((t, i) => { const c = t.coach; return `<button class="clhc ${t.id === me() ? 'own' : ''}" style="--tc:${t.c1}" data-a="team|${t.id}"><i>${i + 1}</i><span class="clface">${coachFace(c, t)}</span><span class="clhcn"><b>${esc(cname(c))}</b><small>${esc(t.ab)}, ${c.os} and ${c.ds}</small>${hot(t) ? '<small class="badc">Hot seat</small>' : ''}</span><span class="clhcr"><b>${recStr(t)}</b><small>${sum2(t).join('-')} career</small></span>${ovrH(good(c))}</button>`; }).join('')}</div>`) });
};
if (L) render();
