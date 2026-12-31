const run=require('./load.cjs');run(`
createLeague(18,1,1); L.mode='franchise'; slot='patch-test';
check(save(),'initial save');
ACT.saveNow();check(JSON.parse(ttSaveRead(slot)).L.build==='3.19.0','manual save');
ACT.ros('Carries');check(V.roster().includes('data-a="ros|Players"'),'carries to portrait roster');
ACT.ros('Players');check(UI.sub.ro==='Offense'&&V.roster().includes('class="pc '),'portrait roster recovered');
const p=roster(me()).find(p=>p.dr?.n);check(p&&draftLabel(p).includes('overall'),'generated pick exposed');
check(draftLabel({dr:{y:2028,r:2,n:40}}).includes('#40 overall'),'exact draft pick');
check(draftLabel({dr:{y:2028,r:2}}).includes('not recorded'),'legacy unknown');
check(draftLabel({dr:{y:2028,r:4}}).includes('Undrafted'),'undrafted');
const mahomes=Object.values(realDb()).find(r=>r.name==='Patrick Mahomes');
check(draftLabel({realKey:mahomes.key,tid:0,dr:{y:2025,r:2,n:42}}).includes('#10 overall'),'real data overrides fictional history');
// A fake selected conference roster, with a team that is in the title game.
L.round=3;L.bracket=[{h:me(),a:0}];L.stars={y:L.year,c:[0,1].map(cf=>Object.fromEntries(POS.map(pos=>[pos,Object.values(L.pl).filter(p=>p.tid>=0&&T(p.tid).conf===cf&&p.pos===pos&&healthy(p)).sort((a,b)=>Number(b.tid===me())-Number(a.tid===me())).slice(0,PB_LIMIT[pos]).map(p=>p.id)])))};
buildStars();const pb=newGame(32,33,{}), seen=new Set();
for(let k=0;k<30;k++){pb.log=Array.from({length:k},(_,i)=>({s:i%2}));pbRotate(pb);for(const s of pb.tm)for(const pos of POS)for(const x of s.lu[pos])seen.add(x.id)}
const selected=myStars().filter(healthy);check(selected.length>0,'user selections');for(const x of selected)check(seen.has(x.id),'selected player rotated '+full(x));
buildStars();const finished=simOut(newGame(32,33,{}));check(finished.over&&Object.keys(finished.box).length>20,'complete Pro Bowl');
const oldMove=F.canMove,oldDust=F.dust;F.canMove=()=>true;F.dust=()=>{};F.G={tut:false};F.carrier={x:45,y:20,vx:5,vy:0,ag:6,spd:8};F.def=[];F.res={};F.D={soft:0,react:1};F.reset(true);F.moves=0;F.juke(1);check(F.moves===1||F.jukeT>0,'first juke');const before=F.moves;for(let i=0;i<30;i++)F.juke(-1);check(F.moves===before&&F.nextJ===0,'spam ignored and not queued');F.jukeT=0;F.pt=.04;F.juke(1);F.hesi();check(F.moves===before&&!F.hes,'shared cooldown');F.pt=.6;F.juke(-1);check(F.jukeT>0,'recovered juke');F.canMove=oldMove;F.dust=oldDust;
let stats={},total=0;
for(let i=0;i<48;i++){const h=i%32,a=(i+14)%32,G=simOut(newGame(h,a,{}));for(const [id,s] of Object.entries(G.box)){const p=P(id);if(!p)continue;const x=stats[p.pos]??={};for(const key of ['tg','rc','rcy','ra','ry','pa','py'])x[key]=(x[key]||0)+(s[key]||0)}total+=2}
for(const k of ['WR','TE','RB','QB'])for(const x in stats[k])stats[k][x]=Math.round(stats[k][x]/total*10)/10;
console.log('Simulated averages per team game ('+total+' teams):',JSON.stringify(stats));check(stats.WR.tg>stats.TE.tg&&stats.WR.tg>stats.RB.tg,'receiver target distribution');check(stats.TE.rc>2&&stats.RB.ra>15,'TE involvement and RB rushing volume');
console.log('PASS v2.3.2 manual save, roster portraits, exact draft, Pro Bowl rotation, juke cooldown and skill stats');
`);
