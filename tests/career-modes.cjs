// Career modes review: coaches can climb, moved careers keep their old rosters, My Career's league keeps its level. Run: node tests/career-modes.cjs
const fs = require('fs'), src = fs.readFileSync(__dirname + '/careers.cjs', 'utf8').split('\n').slice(5, 11).join('\n'); // the same start, season and summer helpers
globalThis.FAILS = 0;
require('./load.cjs')(src + `
{ // promotions: five strong years open a head coaching job, five poor ones do not
  start('coach', { role: 'oc', team: 6 }, {}); season(); ACT.v2review(); const base = JSON.stringify(L);
  const odds = (s, grade, years) => { L = JSON.parse(base); const c = cc(); c.history = []; c.sk = { teach: 4.5, scheme: 5.5, lead: 3.6 }; for (let i = 0; i < years; i++) { c.history.unshift({ y: 2020 + i, team: me(), role: 'oc', s, rec: '10-7' }); coachYearSkills({ s }); } c.grade = grade; c.verdict = { y: L.year, s, txt: [] }; const top = Array.from({ length: 41 }, () => candidates('hc', 3)[0].v).sort((a, b) => a - b)[20]; return 1 / (1 + Math.exp(-(myCase('hc') - top + 1) / 7)); };
  const good = odds(80, 85, 5), early = odds(80, 80, 1), poor = odds(45, 55, 5); ok(good > .2, 'a coordinator with five strong seasons is a real candidate (' + good.toFixed(2) + ')'); ok(early < .1, 'one good season is not enough (' + early.toFixed(2) + ')'); ok(poor < .05, 'nor are five poor ones (' + poor.toFixed(2) + ')');
}
{ // a season teaches something even when nothing was planned
  start('coach', { role: 'qb', team: 6 }, {}); season(); const was = { ...coachReady().sk }; ACT.v2review(); ok(Object.keys(was).every(k => cc().sk[k] > was[k]), 'every coaching skill grows with a season');
}
{ // old rosters follow the career, not the current team
  start('player', { tier: 'great', team: 4 }, {}); const d = c270Data(), row = id => roster(id).map(p => [p.id, full(p), p.pos, p.num, p.age, 70, 75, 0, '']); d.snap = [2025, 2024, 2023, 2022, 2021, 2020].map((y, i) => ({ y, me: i > 2 ? 9 : 4, rows: i < 4 ? Object.fromEntries(L.teams.map(t => [t.id, row(t.id)])) : { 9: row(9) }, teams: [] }));
  UI.c270histTeam = null; UI.c270histYear = 2020; let h = c270SnapshotPage(); ok(h.includes('<table') && h.includes('value="9" selected') && !h.includes('value="4"'), 'an old season opens on the team you were with'); UI.c270histTeam = 12; h = c270SnapshotPage(); ok(h.includes('<table'), 'a team that was not kept falls back to yours'); UI.c270histYear = 2024; ok(c270SnapshotPage().includes('value="12" selected'), 'recent seasons still have every team'); UI.c270histTeam = UI.c270histYear = null;
}
{ // My Career: a league that has crept up comes back down a little each year, and you are left alone
  start('player', { tier: 'great' }, {}); const a = Object.values(L.pl).filter(p => p.tid >= 0 && !p.career), q = v2QB(), mine = raw(q); for (const p of a) setSkill(p, raw(p) + .9); const up = avg(a, raw); levelLeague(); ok(avg(a, raw) === up, 'nothing moves at kickoff'); for (const p of a) osLevel(p); const now = avg(a, raw); ok(now < up - .05 && now > up - .14, 'veterans give a little back (' + up.toFixed(2) + ' to ' + now.toFixed(2) + ')'); ok(raw(q) === mine, 'your own rating does not move'); for (const p of a) setSkill(p, raw(p) - 1.2); const low = avg(a, raw); levelLeague(); ok(avg(a, raw) === low, 'a normal league is not touched');
}
console.log(FAILS ? FAILS + ' FAILED' : 'ALL PASS'); if (FAILS) process.exit(1);
`);
