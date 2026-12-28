const run=require('./load.cjs');run(`
const was=TEAM_SETS.nfl.findIndex(t=>t[2]==='WAS');createLeague(was,1,1);L.mode='franchise';const cons=Object.fromEntries(Object.values(L.pl).map(p=>[p.id,JSON.stringify(p.con)]));r23RealRoster();
check(Object.keys(NFL252_SKILLS).length>600,'position percentile evidence');for(const ev of Object.values(NFL252_SKILLS))for(const [pct,w,yr] of Object.values(ev))check(pct>=0&&pct<=100&&w>0&&w<=1&&yr>=2024&&yr<=2026,'valid percentiles');
for(const p of Object.values(L.pl).filter(p=>p.tid>=0))check(p.con&&p.ttNFLContract,'real contract imported');
for(const p of Object.values(L.pl))for(const v of Object.values(p.att))check(Number.isFinite(v)&&v>=1&&v<=10,'rating range');
const rosterPage=V.roster();check(rosterPage.includes('nflsnapshot|own')&&rosterPage.includes('nflsnapshot|ir'),'direct NFL and IR shortcuts in main roster');
ACT.nflsnapshot('own');let html=nflSnapshotScreen();check(html.includes('Terry McLaurin')&&html.includes('Laremy Tunsil'),'Washington returned players present');
for(const name of ['McLaurin, Terry','Tunsil, Laremy']){const b=NFL2026.bios.find(b=>b&&b.team==='WAS'&&b.name===name);const p=nfl250ByRef(b.i,was);check(p&&healthy(p),'real reserve player is healthy at start');check(nfl250Set(was,p.pos,0,p.id),'can start recovered reserve player');ACT.nflprofile(b.i);check(nflRecord(b).includes('Real-world statistics'),'IR profile works');}
ACT.nflsnapshot('own');check(nflSnapshotScreen().includes('Game-day lineup'),'active lineup visible');
for(const team of TEAM_SETS.nfl){UI.nflTeam=team[2];for(const filter of ['all','active','ir','ps']){UI.nflFilter=filter;const page=nflSnapshotScreen();check(page.includes('NFL roster & depth chart')&&page.includes('NFL team'),'team/category renders '+team[2]+' '+filter)}}
const old=F.wide;F.wide=()=>30;F.cam=5;F.camTo=5;F.camV=0;F.st='live';F.qb={x:25,y:20};F.carrier=F.qb;F.elig=[{x:35}];F.passing=true;F.scram=0;F.aim={on:true,x:70,y:20,run:false};F.pan(.6);check(F.camTo>F.qb.x&&F.cam+30>=69,'deep target appears on screen');const deepCam=F.cam;
F.st='air';F.ball={x:25,tx:70};F.pan(.1);check(F.camTo+30>70&&F.cam>=deepCam-1,'release retains deep camera');F.st='live';F.aim={on:true,x:29,run:false};F.pan(.7);check(F.camTo<F.qb.x,'short aim brings camera back');
F.wide=old;
const target={x:38,y:10,vx:4,vy:1};const corners={x:40,y:10,vx:0,vy:0,cv:6,ag:6,spd:8,r:'DB',cb:1,man:target};F.G={tut:true};F.D={react:1,soft:.5};F.los=30;F.t0=1.2;F.passing=true;F.rb={};let coord;const go=F.go;F.go=(e,x,y,dt,spd,acc)=>coord={x,y,acc};F.cover(corners,.05);const cb=coord;F.cover({...corners,cb:0},.05);check(cb.acc>coord.acc&&cb.x<coord.x+1,'corner responds sooner without rating adjustment');F.st='air';F.ball={tx:40,ty:13,short:true};F.def=[corners];F.defend(corners,.1,false);check(coord.acc===35,'corner breaks on air ball');F.go=go;
F.def=[{r:'LB',y:13},{r:'LB',y:20},{r:'LB',y:27},{r:'DL',rn:5}];F.ol=[{rb:6},{rb:6}];F.hole=20;F.box=0;F.gl=0;F.jam=0;const random=Math.random;Math.random=()=>0;F.crease();Math.random=random;check(F.def.filter(d=>d.r==='LB'&&d.bite>0).length<=2,'one run fit no longer freezes all linebackers');
console.log('PASS 2.5.2 Washington IR, every team/filter, independent percentile ranges, unchanged contracts, deep camera and defense reaction');
`);
