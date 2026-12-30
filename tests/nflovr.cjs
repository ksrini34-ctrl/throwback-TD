// Real NFL overalls: every player gets the number in NFL_OVR, and careers from before it move by the difference. Run: node tests/nflovr.cjs
require('./load.cjs')(`
const find = n => NFL2026.bios.find(b => b && nfl250Name(b) === n), ovr = n => ovrOf(nfl250Grade(find(n)), false);
check(ovr('Jaxon Smith-Njigba') === 99 && ovr('Pat Surtain II') === 96, 'the two KS named');
for (const b of NFL2026.bios) if (b) check(NFL_OVR[b.i] && Math.abs(ovrOf(nfl250Grade(b), false) - NFL_OVR[b.i]) <= 1, 'overall of ' + b.name);
olMake(true); const real = Object.values(L.pl).filter(p => nflBioFor(p) && p.tid >= 0), old = () => { for (const p of real) { p.att = nfl252Attributes(nflBioFor(p), p.pos, p.spot, true); p.nflSkillVersion = 305; p.pot = raw(p); } };
const jsn = real.find(p => p.ln === 'Smith-Njigba'), other = real.find(p => p.ln === 'Garrett'); L.phase = 'reg'; L.week = 6;
old(); jsn.att.rte -= 1; const before = raw(jsn); updateLeague(); check(raw(jsn) === before && jsn.nflSkillVersion === 305, 'an online league waits for its commissioner');
delete L.online; updateLeague(); const now = polOverall(jsn); check(polOverall(other) === 99, 'a career under way gets the new overall'); check(now < 99 && now > ovrOf(before), 'and what changed since stays: ' + now); updateLeague(); check(polOverall(jsn) === now, 'only once');
old(); L.year = 2027; const at = raw(jsn); updateLeague(); check(raw(jsn) === at, 'later seasons are left alone');
console.log('PASS real overalls');
`);
