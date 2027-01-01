// The season calendar: every week of your season with who you play, your bye, the trade deadline, the playoffs, the draft and the rest of the
// offseason, and what comes next. Franchise (page "Calendar" in the menu) and online leagues (tab "Calendar"). Only drawing, nothing is changed.
// Loads after js/olhome.js, js/gamelook.js and js/teamid.js.
MC_ART.season = '..#.....#.. ########### ########### #.........# #.##.#.##.# #.........# #.##.#.##.# #.........# #.##.#.##.# ########### ...........';
{
  const i = GP_NAV.findIndex(x => x[0] === 'home'); GP_NAV.splice(i + 1, 0, ['season', 'Calendar', 'view|season']);
  const at = GP.at; GP.at = function () { return UI.view === 'season' ? 'season' : at.call(this); };
}

const calDeadline = () => typeof omSet !== 'function' || !!omSet('dead');
const calPlayoffs = () => ROUND.map((n, i) => ({ n, games: L.po?.[i] || (L.phase === 'post' && L.round === i ? L.bracket : null) }));

// What comes next for one team, in order: a short word, a line about it, and the other team when there is one.
function calNext(tid) {
  if (L.phase === 'off') { const i = STAGES.indexOf(L.stage); return STAGES.slice(Math.max(0, i), i + 4).map((s, n) => ({ t: STAGE_NAME[s], s: n ? 'Offseason' : 'Now' })).concat(i > STAGES.length - 4 ? [{ t: 'New season', s: `${L.year + 1} schedule` }] : []); }
  if (L.phase === 'post') return [{ t: ROUND[L.round], s: 'Playoffs, now', o: (L.bracket || []).find(g => g.h === tid || g.a === tid) }, ...ROUND.slice(L.round + 1).map(n => ({ t: n, s: 'If you keep winning' })), { t: 'Draft', s: 'In the offseason' }].slice(0, 4);
  const a = [];
  for (let w = L.week; w <= 18 && a.length < 4; w++) {
    if (w === 12 && calDeadline() && L.week <= 12) a.push({ t: 'Trade deadline', s: 'Week 12' });
    const g = (L.sched[w] || []).find(g => g.h === tid || g.a === tid); if (g?.hs !== undefined) continue;
    a.push(g ? { t: '', s: w === L.week ? 'This week' : `Week ${w}`, o: g } : { t: 'Bye week', s: w === L.week ? 'This week' : `Week ${w}` });
  }
  return a.length < 4 ? a.concat([{ t: 'Playoffs', s: 'After week 18' }, { t: 'Draft', s: 'In the offseason' }]).slice(0, 4) : a.slice(0, 4);
}

function calBody(tid) {
  const other = g => T(g.h === tid ? g.a : g.h), off = L.phase === 'off';
  const result = g => { if (g.hs === undefined) return ''; const us = g.h === tid ? g.hs : g.as, them = g.h === tid ? g.as : g.hs; return `<b class="${us > them ? 'good' : us < them ? 'badc' : ''}">${us > them ? 'W' : us < them ? 'L' : 'T'} ${us}-${them}</b>`; };
  const next = calNext(tid).map((x, i) => { const o = x.o && other(x.o); return `<div class="calup ${i ? '' : 'first'}" ${o ? `style="${teamVars(o)}"` : ''}>${o ? teamLogo(o, i ? 34 : 52) : ''}<span><small>${x.s}</small><b>${o ? `${x.o.h === tid ? 'vs' : 'at'} ${esc(o.name)}` : x.t}</b>${o ? `<small>${x.o.h === tid ? 'Home' : 'Away'}, ${recStr(o)}</small>` : ''}</span></div>`; }).join('');
  const byes = []; let weeks = '';
  for (let w = 1; w <= 18; w++) {
    const games = L.sched?.[w] || [], g = games.find(g => g.h === tid || g.a === tid), o = g && other(g), now = L.phase === 'reg' && w === L.week, done = off || L.phase === 'post' || w < L.week;
    const out = L.teams.filter(t => !games.some(g => g.h === t.id || g.a === t.id)); if (games.length && out.length) byes.push([w, out]);
    weeks += `<li class="calwk ${now ? 'now' : ''} ${done ? 'done' : ''} ${g ? '' : 'bye'}" ${o ? `style="${teamVars(o)}"` : ''}><small>Week ${w}${now ? ', now' : ''}</small>${o ? `${teamLogo(o, 40)}<span>${g.h === tid ? 'vs' : 'at'} ${esc(o.ab)}</span>${result(g)}` : `<strong>BYE</strong><span>Your week off</span>`}${w === 12 && calDeadline() ? '<em>Trade deadline</em>' : ''}</li>`;
  }
  const po = calPlayoffs().map((r, i) => { const g = r.games?.find(g => g.h === tid || g.a === tid), o = g && other(g), now = L.phase === 'post' && L.round === i; return `<li class="calwk ${now ? 'now' : ''}" ${o ? `style="${teamVars(o)}"` : ''}><small>${r.n}</small>${o ? `${teamLogo(o, 40)}<span>${g.h === tid ? 'vs' : 'at'} ${esc(o.ab)}</span>${result(g)}` : `<strong>-</strong><span>${r.games ? 'Not you' : 'To come'}</span>`}</li>`; }).join('');
  const at = off ? STAGES.indexOf(L.stage) : -1, steps = STAGES.map((s, i) => `<li class="${off && i < at ? 'done' : ''} ${i === at ? 'now' : ''} ${s === 'draft' ? 'draftday' : ''}"><b>${STAGE_NAME[s]}</b><small>${i === at ? 'Now' : off && i < at ? 'Done' : s === 'draft' ? `${L.year + 1} draft` : ''}</small></li>`).join('');
  const season = `<section><h2>${L.year} season</h2><ol class="calgrid">${weeks}</ol></section><section><h2>Playoffs</h2><ol class="calgrid po">${po}</ol></section>`;
  const offseason = `<section><h2>Offseason</h2><ol class="calsteps">${steps}</ol></section>`;
  const league = byes.length ? `<section><h2>Byes around the league</h2><div class="calbyes">${byes.map(([w, a]) => `<div class="${L.phase === 'reg' && w === L.week ? 'now' : ''}"><small>Week ${w}</small><span>${a.map(t => `<i title="${esc(tname(t))}">${teamLogo(t, 24)}</i>`).join('')}</span></div>`).join('')}</div></section>` : '';
  return `<div class="cal clf" style="${teamVars(T(tid))}"><section class="calnext" aria-label="What is next">${next}</section>${off ? offseason + season : season + offseason}${league}</div>`;
}

V.season = () => {
  if (!L || L.college) { UI.view = 'home'; return V.home(); }
  return page({ t: 'Calendar', sub: `${L.year}, ${L.phase === 'reg' ? 'week ' + L.week : L.phase === 'post' ? 'playoffs' : L.phase === 'off' ? 'offseason' : 'preseason'}`, foot: [homeB()], body: () => calBody(me()) });
};

// Online leagues: a tab of its own.
if (typeof olBodies !== 'undefined') {
  const i = OL_TABS.findIndex(x => x[0] === 'league'); OL_TABS.splice(i < 0 ? OL_TABS.length : i, 0, ['cal', 'Calendar']);
  OH_ORDER.splice(OH_ORDER.indexOf('league'), 0, 'cal'); OH_MORE.push('cal'); OC_ICON.cal = 'season';
  olBodies.cal = () => calBody(OL.tid);
}
