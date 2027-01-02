// My Career with real teams and players (KS, 2027-01-01). The real 2026 season is finished from the results through week 16, the offseason
// runs, and your quarterback is picked in the 2027 draft with the real class. The first season you play is 2027.

// Plays the league from today's real standings to draft day. Nobody is in charge of any team: the computer runs all of them.
function r27ToDraft() {
  UI.nw = { ...UI.nw, today: false }; R23.seedReal = true;
  try { createLeague(5, UI.cxDiff ?? 1, 1, undefined, 2026); } finally { R23.seedReal = false; }
  preseasonStories(); ttStartToday(); L.auto = 1; let n = 0;
  while (L.phase !== 'off' && n++ < 12) { const g = myGame(); if (g && g.hs === undefined) bookResult(g, simOut(newGame(g.h, g.a, { po: L.phase === 'post' }))); finishWeek(); }
  n = 0; while (L.stage !== 'draft' && n++ < 30) {
    const t = T(me()); if (!t.coach) { t.coach = L.coaches.shift(); t.coach.yrs = 3; t.coach.trust = 60; t.coach.w = t.coach.l = 0; } for (const c of ['oc', 'dc']) if (!t[c]) t[c] = { ...L.coords[c].splice(0, 1)[0], yrs: 3 };
    L.final = []; const no = nextStage(); if (no && L.stage !== 'draft' && n > 25) throw Error(no);
  }
  if (L.stage !== 'draft') throw Error('The offseason did not reach the draft.');
}

function r27Begin(s) {
  r27ToDraft();
  const pr = v2Projection(s.atts, V2TIERS.find(x => x.id === s.tier)), at = pr.overall - 1;
  while (L.draft.i < at && onClock()) aiPick();
  const k = onClock(); if (!k) throw Error('The 2027 draft has no pick for you.');
  if (s.team >= 0 && k.own !== s.team) { // the club you asked for trades up for you
    const theirs = L.draft.list.slice(L.draft.i + 1).map(id => L.picks.find(x => x.id === id)).find(x => x.own === s.team);
    if (theirs) theirs.own = k.own; k.own = s.team;
  }
  const tid = k.own; L.me = tid;
  const p = v2MakeQB(s, pr), built = { att: { ...p.att }, pot: p.pot, iq: p.iq };
  p.tid = -2; draftPick(p, k); L.mode = 'player'; delete L.dyn;
  Object.assign(L, { inbox: [], soon: [], bets: [], promises: [], goal: null, jobs: [], news: [], v: 200 });
  L.career = v2NewCareer(s, p, pr, tid); const pick = full(p);
  let n = 0; while (L.phase === 'off' && n++ < 6) { const no = nextStage(); if (no) throw Error(no); }
  if (L.phase !== 'pre') throw Error('The 2027 season did not start.');
  // The summer belongs to the season just drafted for: he arrives as built, a rookie.
  Object.assign(p, built, { age: 22, exp: 0, res: false, st: {}, car: [], career: true });
  if (p.tid !== tid) signTo(p, tid, ROOKIE_PAY[pr.round], 4, 1);
  for (const t of L.teams) v2FillTeam(t.id);
  L.me = tid; T(me()).gm = ''; Object.assign(L, { legacy: [], rep: 50, card: null, bonus: 0, riv: {}, night: null, tlog: [], last: null, ach: {}, waveRes: null, dcl: [], news: [] });
  news('Draft night: ' + pick + ' is selected by ' + tname(tid) + ' at pick ' + pr.overall + ' of the 2027 draft.', { big: 1, p: p.id });
  tidyTeam(tid); v2ProtectQB(); markStart(); // not rookiesNow(): the real class keeps its own ratings
  L.auto = 0; staffSetup(); fixNumbers(); setStages(); L.set.kr = 0; L.set.pu = 0; L.set.q = 180;
}

// ---- the setup screens: the choice, and the real club names once it is made ----
const r27Names = h => TEAM_DATA.reduce((a, d, i) => a.split('<small>' + esc(d[0]) + '</small>').join('<small>' + esc(TEAM_SETS.nfl[i][0] + ' ' + TEAM_SETS.nfl[i][1]) + '</small>'), h);
{ const old = v2Setup; v2Setup = function () {
  let h = old(); const x = UI.v2; if (x?.mode !== 'player') return h;
  if (x.step === 'tier') {
    const b = (v, n) => '<button class="v2btn ' + (+!!x.real === v ? 'selected' : '') + '" aria-pressed="' + (+!!x.real === v) + '" data-a="r27real|' + v + '">' + n + '</button>';
    h = h.replace('<div class="v2tiergrid">', v2Panel('League', '<div class="v2row">' + b(0, 'Made-up league') + b(1, 'Real NFL') + '</div><p class="v2muted">' + (x.real ? 'Real teams and players. The 2026 season wraps up and you enter the 2027 draft with the real class.' : 'A made-up league that starts in 2026.') + '</p>') + '<div class="v2tiergrid">');
  }
  if (x.step === 'team' && x.real) h = r27Names(h).replace('>Enter the draft<', '>Enter the 2027 draft<');
  return h;
}; }
ACT.r27real = v => { if (!UI.v2) return; v2CaptureName(); UI.v2.real = +v === 1; titleScreen(); };
// Playing out the rest of 2026 takes a few seconds: say so first, and put the setup back if it fails.
{ const old = ACT.v2begin; ACT.v2begin = function () {
  const s = UI.v2; if (!s?.real || s.mode !== 'player') return old();
  if (!freeSlot()) return nope('No free save slot.');
  v2CaptureName(); toast('Finishing the 2026 season and holding the draft…');
  setTimeout(() => { try { old(); } catch (e) { console.error(e); L = null; UI.v2 = s; UI.step = 'v2setup'; titleScreen(); nope('Could not create the career: ' + e.message); } }, 60);
}; }
