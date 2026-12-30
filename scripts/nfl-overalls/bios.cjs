require('/home/claude/throwback-td/tests/load.cjs')(`
const fs=require('fs');const out=[];for(const b of NFL2026.bios){if(!b)continue;const m=nfl250Meta(b),role=nfl250Role(b),c=nfl250Chart(b),r=nflStatsFor(b);if(!role.length)continue;out.push({i:b.i,id:m.id,n:nfl250Name(b),team:nflTeam(b.team),pos:role[0],spot:role[1],age:b.age,exp:b.exp,sec:b.section,rank:c?.rank,cp:c?.pos,now:r?.now,st:r?.stars,hon:r?.honors,draft:b.draft,old:ovrOf(nfl250Grade(b),false),raw:+nfl250Grade(b).toFixed(3)})}
for(const x of NFL305_BACKUPS){const b=x.bio;if(out.some(o=>o.i===b.i))continue;}
UI.nw={...(UI.nw||{}),real:true,today:true,mode:'franchise'};R23.seedReal=true;createLeague(5,1,1);const ro=new Set(Object.values(L.pl).map(p=>p.nflRef));for(const o of out)o.ro=ro.has(o.i)?1:0;console.log(out.length,ro.size,Object.values(L.pl).length,avg(Object.values(L.pl).filter(p=>p.tid>=0),raw));
console.log(NFL305_BACKUPS.map(x=>x.bio.i+' '+out.some(o=>o.i===x.bio.i)).join());console.log(JSON.stringify(out.find(o=>o.n.includes('Surtain'))),Object.keys(nflStatsFor(NFL2026.bios.find(b=>b&&b.name.startsWith('Surtain')))).join());fs.writeFileSync('/tmp/nfl/bios.json',JSON.stringify(out));
`)
