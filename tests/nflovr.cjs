// Real NFL overalls: every player gets the number in NFL_OVR, careers with an older set move by the difference, and the players who are out for
// the year are on injured reserve. Run: node tests/nflovr.cjs
require('./load.cjs')(`
const find = n => NFL2026.bios.find(b => b && nfl250Name(b) === n), ovr = n => ovrOf(nfl250Grade(find(n)), false), here = () => Object.values(L.pl).filter(p => nflBioFor(p) && p.tid >= 0);
check(ovr('Jaxon Smith-Njigba') === 99 && ovr('Pat Surtain II') === 98 && ovr('Sonny Styles') === 90 && nfl250Role(find('Derwin James'))[1] === 'S', 'what KS set');
for (const b of NFL2026.bios) if (b) check(NFL_OVR[b.i] && Math.abs(ovrOf(nfl250Grade(b), false) - NFL_OVR[b.i]) <= 2, 'overall of ' + b.name + ' ' + nfl250Grade(b) + ' ' + NFL_OVR[b.i]);
const qb = NFL2026.bios.filter(b => b && nfl250Role(b)[0] === 'QB').map(b => NFL_OVR[b.i]).sort((a, b) => b - a); check(qb[0] >= 97 && qb[44] <= 68, 'backup quarterbacks are far behind: ' + qb[44]);
// Out for the year: on his real team, not one of the 29, back next season.
olMake(true); const out = here().filter(p => p.ir); check(out.length === NFL_OUT.length + Object.keys(NFL_OUT_IN).length + 1, 'everybody is there: ' + out.length); check(out.every(p => irYear(p) !== NFL_OUT_BACK.has(p.nflRef)) && T(out.find(p => p.ln === 'Hurts').tid).ab === 'PHI', 'who can still play comes back'); const sew = out.find(p => p.ln === 'Sewell'); check(T(sew.tid).ab === 'DET' && Math.abs(polOverall(sew) - NFL_OVR[sew.nflRef]) < 2 && onIR(sew) && !Object.values(lineup(sew.tid)).flat().includes(sew), 'Sewell is a Lion on injured reserve');
for (const t of L.teams) check(benchN(t.id) <= MAX_RESERVE && !overBy(t.id) && capUsed(t.id) <= CAP + .01, 'limits ' + t.ab + ' ' + capUsed(t.id)); check(L.teams.reduce((a, t) => { tidyTeam(t.id); return a + irN(t.id); }, 0) === out.length, 'nobody is cut for them');
// Saves with an older set: 306 is the first one, 305 what came before.
const real = here().filter(p => !p.ir), old = v => { for (const p of real) { p.att = nfl252Attributes(nflBioFor(p), p.pos, p.spot, v > 305 ? v : true); p.nflSkillVersion = v; p.pot = raw(p); } };
const by = n => real.find(p => p.ln === n), jsn = by('Smith-Njigba'), other = by('Garrett'), mid = by('Meyers'); L.phase = 'reg'; L.week = 6;
for (const v of [305, 306, 307]) {
  old(v); L.online = 1; jsn.att.rte -= 1; const before = raw(jsn), had = polOverall(mid); updateLeague(); check(raw(jsn) === before && jsn.nflSkillVersion === v, 'an online league waits for its commissioner');
  delete L.online; updateLeague(); const now = polOverall(jsn); check(Math.abs(polOverall(other) - 99) < 2 && Math.abs(polOverall(mid) - NFL_OVR[mid.nflRef]) < 4, v + ': a career under way gets the new overall ' + polOverall(other) + ' ' + polOverall(mid)); check(now < 99 && now >= ovrOf(before), 'and what changed since stays: ' + now); updateLeague(); check(polOverall(jsn) === now, 'only once');
}
// Online a league goes by the set its moves were made with (307) until it is brought up to date (L.rt), then it moves to the new one, once.
const set2 = p => ovrOf(raw({ ...p, att: nfl252Attributes(nflBioFor(p), p.pos, p.spot, 307) })); L.online = 1; L.week = 6; delete L.rt;
old(307); let all = JSON.stringify(real.map(p => p.att)); nfl306Rerate(); check(JSON.stringify(real.map(p => p.att)) === all, 'an online league under way stays as it is');
old(306); nfl306Rerate(); check(Math.abs(polOverall(mid) - set2(mid)) < 2 && mid.nflSkillVersion === 307, 'an older one gets the 307 set'); all = JSON.stringify(real.map(p => p.att)); nfl306Rerate(); check(JSON.stringify(real.map(p => p.att)) === all, 'only once');
old(307); mid.att.rte -= 1; const edit = raw(mid), m0 = { type: 'gm', kind: 'gm', id: 1, a: 1, b: 0, give: [], get: { t: 'up', v: 308 } }, mv0 = NFL_OVR[mid.nflRef] - NFL_OVR2[mid.nflRef]; L.irl = 1; check(olGm(m0) && L.rt === 308 && real.every(p => p.nflSkillVersion === 308) && Math.abs(polOverall(mid) - ovrOf(edit) - mv0) < 3, 'the up move brings the new set'); all = JSON.stringify(real.map(p => p.att)); check(!olGm(m0) && JSON.stringify(real.map(p => p.att)) === all, 'once'); L.year = 2028; for (const p of real) p.nflSkillVersion = 307; nfl306Rerate(); check(real.every(p => p.nflSkillVersion === 308), 'in later seasons too'); L.year = 2026; delete L.online;
const shown = NFL2026.bios.filter(Boolean).map(b => ovrOf(nfl250Grade(b), false)), top = n => shown.filter(v => v >= n).length; check(top(95) < 50 && top(90) < 115, 'few players near the top: ' + top(95) + ', ' + top(90));
// A save from before gets the players who are out, and no team goes over the cap.
const add = out.filter(p => p.nflRef >= 2700); for (const p of add) delete L.pl[p.id]; delete L.nflOut; old(306); updateLeague(); check(here().filter(p => p.ir && p.nflRef >= 2700).length === add.length && L.teams.every(t => capUsed(t.id) <= CAP + .01 && !overBy(t.id)), 'added to a career under way');
old(306); L.year = 2027; const at = raw(jsn); updateLeague(); check(raw(jsn) === at, 'later seasons are left alone');
// A whole season goes by: they miss it, then come back.
olMake(true); delete L.online; L.mode = 'franchise'; L.me = 5; L.auto = 1; kickoffSeason(); const s2 = Object.values(L.pl).find(p => p.ln === 'Sewell' && p.ir); let n = 0; while (L.phase !== 'off' && n++ < 30) { const g = myGame(); if (g) bookResult(g, simOut(newGame(g.h, g.a, { po: L.phase === 'post' }))); finishWeek(); }
check(s2.inj && !s2.st?.gp, 'out all year'); n = 0; while (L.phase === 'off' && n++ < 25) { if (L.stage === 'coach') for (const c of ['oc', 'dc']) if (!T(me())[c]) T(me())[c] = { ...L.coords[c][0], yrs: 3 }; L.final = []; nextStage(); }
check(L.year === 2027 && !s2.inj && !onIR(s2) && L.teams.every(t => benchN(t.id) <= MAX_RESERVE), 'back next season');
console.log('PASS real overalls, ' + out.length + ' players out for the year');
`);
