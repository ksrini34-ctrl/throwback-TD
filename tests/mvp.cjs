// Awards review, December 28, 2026: who wins MVP, and the touchdown leaders on every awards and stats page.
// Run: node tests/mvp.cjs [seasons] [real]. It prints the MVP of every season; more seasons give a better picture of the mix.
const seasons = +process.argv[2] || 3, real = process.argv[3] === 'real';
require('./load.cjs')(`
const mvpLine = p => p.pos === 'QB' ? p.st.py + ' yd, ' + (p.st.ptd || 0) + ' TD, ' + (p.st.pin || 0) + ' INT' : statTiles(p).map(([v, n]) => v + ' ' + n).join(', ');
{ // the ballot itself: the same season everywhere, so only the position and the record differ
  createLeague(5, 1, 1); L.mode = 'franchise';
  const f = (pos, x = {}) => ({ p: { pos, id: 1 }, v: MVP_TOP[pos], win: .3, seed: 2, led: [], rec: [], miss: 0, lean: 0, won: [], ...x }), sc = a => a.d + a.w + a.s, s = (pos, x) => sc(CASE.MVP(f(pos, x)));
  check(s('QB') > s('RB') && s('RB') > s('DL') && s('DL') > s('WR'), 'QB, then RB, then DL, then the rest'); for (const p of ['DB', 'LB', 'TE']) check(Math.abs(s(p) - s('WR')) < 1e-9, p + ' counts like a receiver');
  check(s('WR', { v: MVP_TOP.WR * 1.3 }) > s('QB'), 'a standout receiver can beat an ordinary best quarterback'); check(s('QB', { v: 1.1, win: 0 }) > s('QB', { win: .5 }), 'numbers beat the standings'); check(!CASE.MVP(f('QB', { p: { pos: 'OT' } })), 'no blockers');
}
${real ? `UI.step = 'setup'; R23.seedReal = true; createLeague(5, 1, 1); R23.seedReal = false;` : ''} L.auto = 1; L.qa = 1; L.mode = 'franchise';
const n = {}; let topRank = 0;
{ const old = awards; awards = function () { const F = voteRoom().F, r = old(); const f = F[L.aw.MVP.id]; n[f.p.pos] = (n[f.p.pos] || 0) + 1; if (f.rank === 1) topRank++; if (DEF_POS.includes(f.p.pos)) check(L.aw['Defensive player'].id === f.p.id, 'a defensive MVP is also the defensive player of the year');
  console.log('MVP', L.year, f.p.pos, full(f.p), recStr(f.t), mvpLine(f.p)); return r; }; }
for (let s = 0; s < ${seasons}; s++) {
  kickoffSeason(); let k = 0; while (L.phase !== 'off' && k++ < 30) {
    const g = myGame(); if (g) bookResult(g, simOut(newGame(g.h, g.a, { po: L.phase === 'post' }))); finishWeek();
    if (!s && L.phase === 'reg' && L.week === 8) { UI.polLeague = 'stats'; let h = polLeagueBody(); check(h.includes('Rush TD') && h.includes('Rec TD'), 'touchdown tabs on the statistics page'); UI.polLeague = 'awards'; UI.lpAw = 'race'; h = polLeagueBody(); check(h.includes('Most valuable player') && h.indexOf('Most valuable player') < h.indexOf('Coach of the year'), 'awards page'); UI.lpAw = 'lead'; h = polLeagueBody(); check(h.includes('Rushing TD') && h.includes('Receiving TD'), 'touchdown leaders during the season'); }
  }
  for (const [k] of LEADERS) check(L.hist[0].ld[k]?.[2] > 0, 'season leader kept: ' + k); check(L.hist[0].ld.rtd[2] === Math.max(...Object.values(L.pl).filter(p => p.tid >= -1).map(p => p.st.rtd || 0)), 'right rushing touchdown leader');
  UI.yr = 0; const y = yearScreen(); check(y.includes('Rushing TD') && y.includes('Receiving TD'), 'touchdown leaders in the season page');
  let m = 0; while (L.phase === 'off' && m++ < 25) { const old = L.stage; if (old === 'coach') for (const c of ['oc', 'dc']) if (!T(me())[c]) T(me())[c] = { ...L.coords[c][0], yrs: 3 }; L.final = []; const w = nextStage(); if (w && !/^fa/.test(old)) throw Error(old + ': ' + w); }
}
console.log('MIX', JSON.stringify(n), 'best at his position', topRank + "/" + ${seasons}); collegeCreate(0, 1);
for (const g of L.sched[1]) collegeBook(g, simOut(newGame(g.h, g.a))); const cs = collegeStats(); check(cs.includes('Rushing touchdowns') && cs.includes('Receiving touchdowns'), 'college statistics'); UI.lpAw = 'lead'; check(c270AwardsPanel().includes('Receiving TD'), 'college awards page');
console.log('PASS MVP order, touchdown leaders');
`);
