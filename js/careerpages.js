// What a My Career page shows first, NFL and college. Each page keeps one main thing in view; the rest sits below it in folds, one tap
// away with its gist on the line. The pages are still drawn where they always were: this only takes the finished page apart by its panel
// titles and puts it back in order. A panel nobody here knows stays in view, so something new is never hidden by accident.

const mcOpen = () => UI.mcOpen ||= {};
if (typeof document !== 'undefined') document.addEventListener?.('click', e => { const d = e.target?.closest?.('.mcfold>summary')?.parentElement; if (d) mcOpen()[d.dataset.mcf] = !d.open; }, true); // a redrawn page keeps its folds as you left them
const mcTitle = x => (x?.querySelector?.('h2')?.textContent || '').trim(), mcText = (x, s) => (x?.querySelector?.(s)?.textContent || '').trim();
// Takes panels out of a page by title, looking through the plain wrappers around them.
const mcPanels = root => [...root.querySelectorAll('section')].filter(x => !x.parentElement?.closest('section'));
const mcTake = (root, re) => { const a = mcPanels(root).filter(x => re.test(mcTitle(x))); a.forEach(x => x.remove()); return a; };
function mcFold(key, title, gist, ...kids) {
  kids = kids.flat().filter(Boolean); if (!kids.length) return null; const d = document.createElement('details'); d.className = 'mcfold'; d.dataset.mcf = key; if (mcOpen()[key]) d.setAttribute('open', '');
  const s = document.createElement('summary'), b = document.createElement('b'), i = document.createElement('small'); b.textContent = title; i.textContent = gist || ''; s.append(b, i); if (kids.length === 1) kids[0].querySelector?.('h2')?.remove(); d.append(s, mcBox('mcfoldin', ...kids)); return d;
}
const mcFolds = (...a) => { a = a.flat().filter(Boolean); return a.length ? mcBox('mcfolds', ...a) : null; };
const mcCols = (left, right, cl = '') => mcBox('mccols ' + cl, mcBox('mccol', ...left), mcBox('mccol', ...right));
const mcAdd = (root, ...a) => root.append(...a.flat().filter(Boolean));
const mcSweep = root => root.querySelectorAll('.cxtwo,.v2dashboardgrid,.v2row').forEach(x => { if (!x.children.length) x.remove(); });
const mcCut = (box, n) => [...(box?.children || [])].slice(n).forEach(x => x.remove());
const mcHas = (root, s) => root.querySelector(':scope>' + s);
const mcPanel = (title, rows) => { if (!rows.length) return null; const s = document.createElement('section'), h = document.createElement('h2'); s.className = 'v2panel'; h.textContent = title; s.append(h, mcBox('v2rows', ...rows)); return s; };

// ---- home: you, the next game, how it is going ----
function mcHomeClean(season, team) {
  if (season) { // four numbers of the season; before the first game these are his ratings and all of them stay
    const on = mcText(season, '.v2stat small') === CI_QB.py[0], n = season.querySelector('.cinote'); if (on) mcCut(season.querySelector('.citiles'), 4);
    if (n && on && /ranked/.test(n.textContent)) n.textContent = n.textContent.split('.')[0] + '.'; else n?.remove();
  }
  if (team) { mcCut(team.querySelector('.citiles'), 4); if (played(T(me()))) team.querySelector('.cinote')?.remove(); mcCut(team.querySelector('.cihead .v2row'), 1); }
}
function mcHome(main) {
  const hero = mcHas(main, '.v2hero:not(.cxend)'); if (!hero) return; // a finished career keeps its farewell page
  let game = mcHas(main, '.v2match'); if (!game && L.college && main.firstElementChild.matches('.v2panel')) { const box = main.firstElementChild; game = mcCollegeGame(box); box.remove(); }
  const [season, team] = main.querySelectorAll(':scope>.cihome'); for (const x of [season, team, hero, game]) x?.remove(); mcHomeClean(season, team); season?.classList.add('mcseason');
  mcTake(main, /^Team leaders$/i); const around = ciGroupName(T(me())); mcPanels(main).filter(x => mcTitle(x) === around).forEach(x => x.remove()); // both are on the Team page
  const [next] = mcTake(main, /^Schedule$/i); if (next) { if (game) next.querySelector('.current')?.remove(); mcCut(next.querySelector('.v2rows'), 3); } // the coming game is in the band above
  const [deal] = mcTake(main, /^Your contract$/i), [story] = mcTake(main, /^Storylines$/i), [note] = mcTake(main, /^Career update$/i), gold = [...main.querySelectorAll('.v2gold')]; gold.forEach(x => x.remove());
  main.querySelectorAll('[data-a="v3customize"]').forEach(x => x.remove()); mcSweep(main); // it is on the Training page
  const last = mcPanels(main).find(x => mcTitle(x) === 'Last game'), goals = last ? [...last.querySelectorAll('.cxres')] : [], met = goals.filter(x => x.querySelector('.good')).length; goals.forEach(x => x.remove()); const parts = last ? [...last.querySelectorAll('.cxgrade small')].slice(1) : []; parts.forEach(x => x.remove()); // the grade stays, how it came about is a fold
  const bars = mcPanels(main).filter(x => !mcTitle(x) && x.querySelector('.cxbar')); bars.forEach(x => x.remove());
  const rest = [...main.children].flatMap(x => x.matches('.cxtwo,.v2dashboardgrid') ? [...x.children] : [x]), more = rest.filter(x => x.matches('.v2row,.v2btn')), left = rest.filter(x => !more.includes(x)), right = [...bars, team, next].filter(Boolean); if (left.length < 2 && right.length > 1) left.push(right.shift());
  main.replaceChildren(...[mcBox('mcstage', hero, game), ...gold, mcAwards(), season, mcCols(left, right), more.length ? mcBox('mcmore', ...more.flatMap(e => e.matches('.v2row') ? [...e.children] : [e])) : null,
    mcFolds(mcFold('last', 'Your last game, part by part', goals.length ? `${met} of ${plural(goals.length, 'goal')} met` : '', parts.length ? mcBox('mcparts', ...parts) : null, goals.length ? mcBox('v2rows', ...goals) : null), mcFold('deal', 'Your contract', mcText(deal, 'p').replace(/\.$/, ''), deal), mcFold('story', 'Storylines', mcText(story, 'p') || mcText(story, 'span'), story), mcFold('note', 'Career update', mcText(note, 'p'), note))].filter(Boolean));
}

// What you have won, one tap from the home page.
function mcAwards() {
  const p = ciMe(), a = p ? ciWon(p) : []; if (!a.length) return null; const d = mcBox('mcawards'); d.innerHTML = `<button data-a="${ciTab('awards')}">${trophy(a[0].art, T(me()))}<span><b>My awards</b><small>${esc(ciWonLine(a))}</small></span><i>›</i></button>`; return d;
}

// ---- my stats: headline numbers first, the whole book in folds ----
function mcStatsPage(main) {
  if (UI.ciSub === 'all') return;
  for (const sec of mcPanels(main)) { // every heading with its table becomes a fold; Passing of this season starts open
    const hs = [...sec.querySelectorAll(':scope>h3')]; if (!hs.length || !sec.querySelector('.cifull')) continue; const t = mcTitle(sec), now = /\d season$/.test(t);
    sec.append(mcFolds(hs.map(h => {
      const name = h.textContent, body = h.nextElementSibling, key = 'st' + (now ? 's' : /totals/i.test(t) ? 'c' : 'p') + name, v = n => mcText([...body.querySelectorAll('.cxres')].find(x => mcText(x, 'span') === n), 'b'); if (now && name === 'Passing' && mcOpen()[key] === undefined) mcOpen()[key] = true;
      h.remove(); return mcFold(key, name, name === 'Passing' ? `${v('Completions')} of ${v('Attempts')}, ${v('Yards')} yards` : name === 'Rushing' ? `${v('Runs')} runs, ${v('Yards')} yards` : name === 'Receiving' ? `${v('Catches')} catches, ${v('Yards')} yards` : `${v('Total yards')} yards, ${v('Total touchdowns')} touchdowns`, body);
    })));
  }
  const f = mcPanels(main).find(x => mcTitle(x) === 'Career totals')?.querySelector('.mcfolds'); if (f && mcPanels(main).length > 1) main.append(f); // the seasons come before the detail
}

// ---- training ----
function mcTraining(main) {
  mcTake(main, /^Career development$/i); // the same chart is under Legacy
  const prep = mcPanels(main).find(x => mcTitle(x) === 'Weekly preparation'), up = mcPanels(main).find(x => mcTitle(x) === 'Upgrade attributes'), how = [prep?.querySelector(':scope>p:not(.v2muted)'), up?.querySelector(':scope>p.v2muted')].filter(Boolean), cust = main.querySelector('[data-a="v3customize"]'), dev = mcTake(main, /^Development history$/i);
  prep?.classList.add('mcprep'); how.forEach(x => x.remove()); cust?.remove(); const n = dev[0]?.querySelectorAll('.v2row').length;
  mcAdd(main, mcFolds(mcFold('dev', 'Development history', `${mcText(dev[0], '.pol-row strong')}${n ? ', ' + plural(n, 'change') + ' so far' : ''}`, dev), mcFold('how', 'How training works', 'XP, limits and what carries over', how)), cust);
}
// College had its training as one long list. It is laid out like the NFL page now; the actions are its own.
function mcCollegeTraining() {
  const c = L.collegeCareer, p = P(c.pid), done = c.lastTrain === L.year + ':' + weekLabel(), off = L.phase === 'off', b = (k, n) => v2Button('c270train|' + k, n, done || off ? 'disabled' : '');
  return `<div class="v2statgrid">${v2Stat('XP available', v2Num(c.xp || 0))}${v2Stat('Condition', Math.round(p.cond) + '%')}${v2Stat('Overall', c270OVR(p))}${v2Stat('Potential', reachBar(p))}</div>`
    + v2Panel('Weekly preparation', `<div class="v2row">${b('film', 'Film study')}${b('field', 'Field practice')}${b('rest', 'Rest')}</div><p class="v2muted">${off ? 'Preparation starts again with the season.' : done ? 'This week’s preparation is complete.' : 'Choose one session this week.'}</p>`)
    + v2Panel('Upgrade attributes', `<div class="v2attributes">${Object.entries(p.att).map(([k, v]) => `<div class="v2attribute"><span>${esc(ATTR[k] || k)}</span>${v2Meter(v, 10)}<strong>${v.toFixed(1)}</strong>${v < 9.95 ? `<button data-a="c270upgrade|${k}" ${c.xp >= 8 ? '' : 'disabled'}>Improve / 8 XP</button>` : '<i>Full</i>'}</div>`).join('')}</div>`)
    + polPanel('Development history', polRow('Archetype', c270Archetype(p)) + (p.c270Dev || []).map(([y, w, r]) => `<div class="v2row"><span>${y} · W${w}</span><div style="flex:1">${v2Meter(r, 100)}</div><b>${r}</b></div>`).join('') ) + polBtn('v3customize', 'Customize QB');
}
{ const old = c270Training; c270Training = function () { return P(L.collegeCareer?.pid) ? mcCollegeTraining() : old(); }; }

// ---- people: who gets your time, beside how they feel ----
function mcPeople(main) {
  const all = mcPanels(main), time = all.find(x => /^Your time/i.test(mcTitle(x))), side = all.filter(x => x !== time); if (!time || !side.length) return; all.forEach(x => x.remove()); main.append(mcCols([time], side, 'mcpeople'));
}

// ---- legacy ----
function mcLegacy(main) {
  const one = re => mcTake(main, re), hof = one(/^Hall of Fame$/i)[0], dev = one(/^Career development$/i), quit = one(/^Retirement$/i), diary = one(/^Career diary$/i), back = one(/^Career background$/i), high = one(/^Highlights$/i), great = one(/^Greatest quarterbacks/i), bio = one(/^Biography$/i), games = one(/^Career-defining games$/i), hs = one(/^High school profile$/i);
  const links = mcHas(main, '.v2row'), grid = mcHas(main, '.v2statgrid'), rank = mcTitle(great[0]).split(':')[1]?.trim(), game = mcText(games[0], '.pol-row span'); links?.remove(); if (grid && hof) grid.after(hof);
  mcAdd(main, mcFolds(
    mcFold('great', 'Greatest quarterbacks', rank ? rank.replace(/^./, c => c.toUpperCase()) : '', great), mcFold('games', 'Career-defining games', game || 'They appear after your games', games), mcFold('diary', 'Career diary', mcText(diary[0], '.v2newsrow p'), diary), mcFold('high', 'Highlights', mcText(high[0], '.v2newsrow p'), high),
    mcFold('dev', 'Career development', 'Your ratings by year', dev), mcFold('hs', 'High school profile', mcText(hs[0], '.pol-row strong'), hs), mcFold('bio', 'Background and biography', mcText(bio[0], 'p'), bio, back), mcFold('quit', 'Retirement', 'When you are ready', quit)), links);
}

// ---- team ----
function mcTeam(main) {
  const pg = main.querySelector('.tmpage'); if (!pg) return; const t = T(me()), one = re => mcTake(pg, re)[0], off = one(/^Offense$/), def = one(/^Defense$/), units = one(/^Starters by position$/), staff = one(/^Coaches$/), hurt = one(/^Injuries$/); one(/^Schedule$/); const col = pg.querySelector('.tmcol'); if (col && !col.children.length) col.remove(); // the schedule has its own tab
  const pf = ciTeamStat(0, t), pa = ciTeamStat(1, t), n = hurt?.querySelectorAll('.v2playerrow').length || 0, best = units && [...units.querySelectorAll('.tmunits>div')].map(d => [mcText(d, 'small'), +mcText(d, 'em').replace(/\D/g, '')]).sort((a, b) => a[1] - b[1])[0];
  if (L.college) { const box = [...pg.querySelectorAll('.tmbox')].find(x => x.querySelector('.sltab')), rows = box ? [...box.querySelectorAll('tbody tr')] : []; if (rows.length > 6) { const at = ciGroup(t).indexOf(t), keep = at < 5 ? [0, 1, 2, 3, 4] : [0, 1, 2, 3, at]; rows.forEach((r, i) => { if (!keep.includes(i)) r.remove(); }); box.insertAdjacentHTML('beforeend', v2Button('c302collegeLeague|stand', 'Full standings', 'v2subtle')); } }
  mcAdd(main, mcFolds(mcFold('tstat', 'Team numbers', pf && pa ? `${pf.v} points a game (${ciOrd(pf.r)}), ${pa.v} allowed (${ciOrd(pa.r)})` : '', off || def ? mcBox('mctwo', ...[off, def].filter(Boolean)) : null), mcFold('unit', 'Starters by position', best ? `Best: ${best[0].toLowerCase()} (${ciOrd(best[1])})` : '', units),
    mcFold('staff', 'Coaches', t.coach?.fn ? `Head coach ${cname(t.coach)}` : '', staff), mcFold('hurt', 'Injuries', n ? plural(n, 'player') : 'Everybody is healthy', hurt)));
  if (L.college) { const d = mcBox('v2row'); d.innerHTML = v2Button('c270hub|scout', 'Scouting report') + v2Button('c270hub|directory', 'Compare players'); main.append(d); }
}

// ---- roster: the starters on two sides, everybody else in a fold ----
function mcRoster(main) {
  const sec = mcPanels(main).find(x => mcTitle(x) === 'Players'); if (!sec) return;
  if (L.college) { sec.before(mcBox('mcbar', ...main.querySelectorAll(':scope>.pol-tabs,:scope>.v2row'))); mcPanels(main).find(x => mcTitle(x) === 'Position groups')?.querySelector('h2')?.remove(); if (!main.querySelector('.mcbar .selected[data-a="c302rosSort|depth"]')) return; } // one line of controls; another order keeps one list
  const row = [...sec.querySelectorAll('.v2playerrow,.pol-player')], side = [[], []], out = []; if (row.length < 15) return;
  for (const r of row) { const p = P(+(r.dataset.a || r.querySelector('[data-a^="c260player|"]')?.dataset.a || '').split('|')[1]); if (!p) return; (p !== ciMe() && (p.res || p.inj && !p.inj.play || /\bdepth\b/i.test(mcText(r, 'small'))) ? out : side[['QB', 'RB', 'TE', 'WR', 'OT', 'IOL'].includes(p.pos) ? 0 : 1]).push(r); }
  if (side.some(a => !a.length)) return; const tools = [...sec.children].filter(x => x.matches('.v2row,.v2btn')), hurt = out.filter(r => /injured/i.test(r.textContent)).length;
  sec.replaceWith(mcCols([mcPanel('Offense', side[0])], [mcPanel('Defense and kicker', side[1])], 'mcroster'), ...[mcFolds(mcFold('res', 'Reserves and injured', plural(out.length, 'player') + (hurt ? `, ${hurt} hurt` : ''), out.length ? mcBox('v2rows mcres', ...out) : null))].filter(Boolean), ...tools);
}

// ---- schedule: what is coming beside what was ----
function mcCollegeSchedule(main) { // the same rows as the NFL
  const all = [...L.sched.slice(1).map((wk, i) => ['WK ' + (i + 1), wk?.find(g => g.h === me() || g.a === me())]), ...L.college.post.flatMap(x => x.games.filter(g => g.h === me() || g.a === me()).map(g => [C260_STAGES[x.stage], g]))];
  mcPanels(main).forEach(x => x.remove()); main.insertAdjacentHTML('beforeend', v2Panel('Season schedule', `<div class="v2rows">${all.map(([w, g]) => { if (!g) return `<div class="v2schedulegame"><b>${w}</b><span>Bye week</span></div>`; const home = g.h === me(), o = T(home ? g.a : g.h), done = g.hs !== undefined, us = home ? g.hs : g.as, th = home ? g.as : g.hs, [r, c] = done ? ciWL(us, th) : []; return `<div class="v2schedulegame ${done ? '' : 'mcnext'}"><b>${w}</b>${helmet(o, 30)}<span>${home ? 'vs' : 'at'} ${esc(ciName(o))}</span>${done ? `<strong class="${c}">${r} ${us}–${th}</strong>` : `<small>${recStr(o)}</small>`}</div>`; }).join('')}</div>`));
}
function mcSchedule(main) {
  if (L.college) mcCollegeSchedule(main); const sim = main.querySelector('[data-a="polbatchmenu"]'), sec = mcPanels(main).find(x => mcTitle(x) === 'Season schedule'), rows = [...(sec?.querySelectorAll('.v2schedulegame') || [])]; if (!rows.length) return;
  let at = rows.findIndex(r => r.matches('.mcnext,.current') || r.lastElementChild.textContent === 'UPCOMING'); if (at < 0) at = rows.length;
  for (const r of rows) { const e = r.lastElementChild, m = e.tagName === 'SMALL' && e.textContent.match(/^([WLT]) \d/); if (m) { const s = document.createElement('strong'); s.className = { W: 'good', L: 'badc', T: '' }[m[1]]; s.textContent = e.textContent; e.replaceWith(s); } else if (e.textContent === 'UPCOMING') { const g = L.sched?.[+mcText(r, 'b').replace(/\D/g, '')]?.find(g => g.h === me() || g.a === me()); e.textContent = g ? recStr(T(g.h === me() ? g.a : g.h)) : ''; } }
  rows.forEach((r, i) => r.classList.toggle('current', i === at)); sim?.remove(); const soon = mcPanel('Coming up', rows.slice(at)), was = mcPanel('Results', rows.slice(0, at).reverse());
  sec.replaceWith(soon && was ? mcCols([soon], [was]) : soon || was); if (sim) main.append(sim);
}

// ---- which page gets what ----
const MC_TABS = [[['team-menu', 'Overview'], ['roster', 'Roster'], ['schedule', 'Schedule']], [['training', 'Training'], ['careerhistory', 'Legacy'], ['career-menu', 'Records']]];
const MC_PAGES = { home: mcHome, stats: mcStatsPage, mystats: mcStatsPage, training: mcTraining, people: mcPeople, history: mcLegacy, careerhistory: mcLegacy, team: mcTeam, 'team-menu': mcTeam, roster: mcRoster, schedule: mcSchedule };
function mcPage(main, tab) {
  let subs = mcHas(main, '.cxsub:not(.cistat)'); subs?.remove();
  if (L.college) { // the pages behind Team and Career get tabs, as in the NFL
    mcHas(main, '.cilinks')?.remove(); const set = MC_TABS.find(a => a.some(x => x[0] === tab)); if (set) { subs = mcBox('cxsub'); subs.setAttribute('role', 'group'); subs.innerHTML = set.map(([k, n]) => v2Button('c260tab|' + k, n, k === tab ? 'selected' : '')).join(''); }
    const twice = { 'career-menu': 'training', 'league-menu': 'schedule' }[tab]; if (twice) main.querySelectorAll(`[data-a="c260tab|${twice}"]`).forEach(x => { const g = x.parentElement; x.remove(); if (!g.children.length) g.remove(); });
  }
  if (!(tab === 'history' && L.college) && !(L.career?.done && tab === 'training')) MC_PAGES[tab]?.(main); mcSweep(main); if (subs) main.prepend(subs);
}
// Training is the page behind the Career button now, so Back goes home from there.
{ const old = Menus.back; Menus.back = function () { if (L?.college && L.collegeCareer && !R23.ex && $('#modal').hidden && $('#game').hidden && MC_TABS[1].some(x => x[0] === UI.c260tab)) { ACT.c260tab('home'); return true; } return old.call(this); }; }
