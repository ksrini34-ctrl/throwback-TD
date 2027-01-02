const run=require('./load.cjs');run(`
createLeague(18,1,1);L.mode='franchise';const contracts=Object.fromEntries(Object.values(L.pl).map(p=>[p.id,JSON.stringify(p.con)]));r23RealRoster();
check(L.realRoster&&L.realCount>700,'playable real roster count');check(L.teams.length===32,'teams');
check(NFL2026.bios.filter(Boolean).length===928+NFL305_BACKUPS.length+NFL_OUT.length,'retained all-team roster');check(NFL2026.bios.filter(b=>b&&nflStatus(b)==='IR').length>0,'IR records');
check(L.sched.flat().length===272,'real schedule game count');const d=L.sched[1].find(g=>g.a===18);check(d?.h===16,'Cowboys at Giants in week 1');for(const t of L.teams)check(L.sched.flat().filter(g=>g.h===t.id||g.a===t.id).length===17,'17 games per club');
for(const p of Object.values(L.pl).filter(p=>p.tid>=0))check(p.con&&(p.ttNFLContract||p.nflRef===undefined),'real contract imported '+p.id);
const j=roster(3).find(p=>full(p)==='Josh Allen');check(j&&j.num===17&&j.college==='Wyoming'&&j.sk===0&&j.att.arm===10,'Allen bio, skin, rating, number');
check(draftLabel(j).includes('#7 overall'),'draft actual');
check(bioHtml(j).includes('Firebaugh')&&bioHtml(j).includes('Real-world statistics')&&bioHtml(j).includes('Simulated career'),'real biography, stat separation');
const ir=NFL2026.bios.find(b=>b&&b.team==='ARZ'&&b.name==='Conner, James');if(ir)check(nflStatus(ir)==='IR','James Conner injured reserve data');check(roster(31).every(p=>healthy(p)||p.ir),'healthy normal season start');
check(nflSnapshotScreen().includes('NFL roster & depth chart'),'snapshot screen');
check(armDistance(10)===65&&armDistance(1)<25,'throw distance range');
for(const a of [2,6,9])for(const p of [2,6,9]){check(throwSpread(10,a,p,false)<throwSpread(30,a,p,false)&&throwSpread(30,a,p,false)<throwSpread(60,a,p,false),'monotonic depth error');check(depthLoss(10,p)<depthLoss(40,p),'depth loss monotonic')}
check(throwSpread(55,7,9,false)<throwSpread(55,7,2,false),'poise mitigates deep throw spread');check(depthLoss(55,9)<depthLoss(55,2),'poise mitigates sim depth drop');
const G=simOut(newGame(3,18,{}));check(G.over&&G.log.length>40,'sim game');console.log('NFL players seeded',L.realCount,'IR records',NFL2026.bios.filter(b=>b&&nflStatus(b)==='IR').length,'full profile stats available',NFL2026.bios.filter(b=>b&&nflStatsFor(b)).length,'known towns',Object.values(NFL2026.extras).filter(x=>x.town).length, 'QB range',armDistance(1),armDistance(10));
console.log('PASS real NFL metadata, depth, schedule, contract preservation, arm strength, accuracy and poise');
`);
