// The fantasy draft: snake order, legal rosters and caps, saving halfway, and a full season and offseason afterwards.
require('./load.cjs')(`
Menus.fitHome=()=>{};
const start=(real,fan,spot=-1)=>{L=null;UI.nw={tid:5,diff:1,gd:1,start:1,real:!!real,fan,spot};const k=freeSlot();ACT.begin();check(L,'franchise created');return k};
const legal=(what)=>{for(const t of L.teams){const r=roster(t.id);check(r.length===r.filter(p=>!p.res).length+r.filter(p=>p.res).length&&benchN(t.id)<=MAX_RESERVE,what+' reserve '+t.ab);check(POS.every(k=>activeN(t.id,k)===LIMIT[k]),what+' starters '+t.ab);check(capUsed(t.id)<=CAP+.01,what+' cap '+t.ab+' '+capUsed(t.id));check(r.every(p=>p.con&&p.con.sal>0&&p.con.yrs>0),what+' contracts '+t.ab);check(new Set(r.map(p=>p.num)).size===r.length,what+' numbers '+t.ab)}};
const season=()=>{L.auto=1;L.qa=1;kickoffSeason();let n=0;while(L.phase!=='off'&&n++<30){const g=myGame();if(g)bookResult(g,simOut(newGame(g.h,g.a,{po:L.phase==='post'})));finishWeek()}check(L.phase==='off','season ends');let m=0;while(L.phase==='off'&&m++<25){const old=L.stage;if(old==='coach')for(const c of ['oc','dc'])if(!T(me())[c])T(me())[c]={...L.coords[c][0],yrs:3};L.final=[];const w=nextStage();if(w&&!/^fa/.test(old))throw Error(old+': '+w)}check(L.phase==='pre'&&L.year===2027,'next season');for(const t of L.teams)check(capRoom(t.id)>=-.11,'cap a year later '+t.ab)};
// Without a fantasy draft nothing changes.
start(1,0);check(!L.fd&&L.realCount===928&&nfl250DepthOn()&&L.ttPickSnapshot&&L.goal,'normal real start');const chalk=L.teams.map(t=>roster(t.id).map(p=>p.nflRef).join());legal('normal');
for(const real of [1,0]){
  // The order snakes and the pool holds everyone.
  let k=start(real,1,31);check(fdOn()&&!L.inbox.length&&!pendingMoment()&&L.fd.i===31&&fdTeam(31)===5&&fdTeam(32)===5,'last pick, then first of round 2');check(L.fd.order.every((t,i)=>fdTeam(i)===t&&fdTeam(63-i)===t&&fdTeam(64+i)===t),'snake order');
  check(!roster(5).length&&L.picks.every(p=>p.own===p.o)&&!faPool().some(p=>p.con),'clean start');check(fdPage().includes('Fantasy draft')&&Object.values(L.pl).filter(p=>p.tid===FD_POOL).every(p=>p.con),'page and pool');
  if(real)check(L.fd.r===29&&Object.values(L.pl).filter(p=>p.tid===FD_POOL||p.tid>=0).filter(p=>!Number.isInteger(p.nflRef)).length<50,'every real player in 29 rounds');
  // The greediest possible owner still ends with a legal team: always the biggest contract, then one position over and over.
  const third=fdState().pool.filter(p=>p.pos==='TE').slice(0,1)[0];ACT.fdpick(third.id);check(third.tid===5&&L.fd.i===32,'your pick counts');ACT.fdpick(third.id);check(L.fd.i===32,'nobody goes twice');
  let blocked=0,cuts=0;while(!L.fd.done){const S=fdState(),c=fdChoices(5,S);check(c.ok.length,'always somebody to take');cuts+=c.cut?1:0;blocked+=S.pool.some(p=>/open starting|fill/.test(fdBlock(p,5,S)));const p=[...c.ok].sort((a,b)=>(b.pos==='WR')-(a.pos==='WR')||b.con.sal-a.con.sal)[0];ACT.fdpick(p.id);
    if(roster(5).length===9){const i=L.fd.i,log=L.fd.log.join(),room=S.pay[5];check(save(),'save halfway');const raw0=localStorage.getItem(k);check(raw0,'slot '+k);L=null;slot=k;loadSave();FDS=null;check(L.fd.i===i&&L.fd.log.join()===log&&fdState().pool.length&&fdTeam(L.fd.i)===5,'resume where you left')}}
  check(blocked,'last picks are kept for open spots');legal('greedy '+real);check(L.fd.log.length===fdTotal()&&new Set(L.fd.log).size===fdTotal(),'every pick once');check(fdPage().includes('The draft is over'),'results');
  ACT.fdgo();check(!L.fd&&L.goal&&L.fan===2026&&!Object.values(L.pl).some(p=>p.tid===FD_POOL)&&faPool().every(p=>!p.con)&&!nfl250DepthOn(),'season ready');
  // Hand the whole draft to the computer, then play a season and an offseason.
  start(real,1,-1);const t0=Date.now();ACT.fdauto(L.fd.r);check(L.fd.done&&Date.now()-t0<4000,'whole draft in a moment');legal('auto '+real);const r=L.teams.map(t=>teamRate(t.id));check(Math.max(...r)-Math.min(...r)<.75,'balanced league');
  const q=L.teams.map(t=>raw(lineup(t.id).QB[0]));check(!real||!Object.values(L.pl).some(p=>p.ir),'nobody is out after a fantasy draft');check(Math.min(...q)>.5,'everyone has a passer '+Math.min(...q));if(real)check(L.teams.every((t,i)=>roster(t.id).filter(p=>chalk[i].split(',').includes(String(p.nflRef))).length<12),'rosters are new');
  for(const t of L.teams)for(const pos of POS){const a=roster(t.id).filter(p=>p.pos===pos).sort((x,y)=>raw(y)-raw(x)).slice(0,LIMIT[pos]).map(raw),b=lineup(t.id)[pos].map(raw);check(sum(a,x=>x)-sum(b,x=>x)<.3,'the best start '+t.ab+' '+pos)}
  ACT.fdgo();season();
}
console.log('PASS fantasy draft: snake order, real and fictional pools, legal rosters and cap, resume, season and offseason, normal start unchanged');
`);
