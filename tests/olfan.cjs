// The rules of a fantasy draft in an online league, without the service: the same moves give the same league on every device, whenever it joined.
// 'real' or 'fiction' runs one half, so both can run at the same time.
require('./load.cjs')(`
OL.rest=()=>Promise.resolve();const load=s=>{const d=JSON.parse(s);L=d.L;NEXT_ID=d.NEXT_ID;FDS=null};let id=100,now=1e12;const log=[];
const go=(a,d,wait=5000)=>{now+=wait;const m={id:++id,kind:'gm',a,b:0,give:[],get:{t:'fan',at:now,do:d}};const r=olApply(m);log.push(m);return r};
OL.info={people:[3,9,20].map((tid,i)=>({tid,name:'P'+i,boss:!i}))};
(async()=>{for(const real of process.argv[2]?[process.argv[2]==="real"]:[true,false]){
  log.length=0;olMake(real);olfReady();const s0=olPack();load(s0);check(olfOn()&&!olfLive()&&olMeta().fd===1&&/Fantasy draft/.test(olWhen(olMeta())),'waits');check(!OL_RUNS.week.on(),'no sim before the draft');
  check(!olApply({id:++id,kind:'gm',a:3,b:0,give:[],get:{t:'sign',p:+Object.keys(L.pl)[0],y:1}}),'no signing before the draft');
  check(go(3,{k:'shuf'}),'shuffle');const o=[...L.fd.order];o.splice(o.indexOf(9),1);o.unshift(9);check(!go(3,{k:'order',ids:o.slice(1)})&&go(3,{k:'order',ids:o})&&L.fd.order[0]===9,'order by hand');check(go(3,{k:'set',clk:60,hand:L.fd.r}),'settings');
  check(!go(9,{k:'pick',p:1,i:0}),'no pick before the start');check(go(3,{k:'start',who:[3,9,20]})&&L.fd.i===0&&fdTeam(0)===9,'starts with a person');check(!go(3,{k:'shuf'}),'the order is final');
  const best=t=>{const S=fdState();return fdChoices(t,S).ok.sort((a,b)=>fdScore(b,t,S)-fdScore(a,t,S))[0]},p=best(9);
  check(!go(3,{k:'pick',p:p.id,i:0}),'not your turn');check(!go(3,{k:'skip',i:0},100),'time is not up');check(go(9,{k:'pick',p:p.id,i:0})&&p.tid===9,'pick');check(!go(9,{k:'pick',p:p.id,i:0}),'once only');
  const team=()=>fdTeam(L.fd.i);let t=team();check(L.fd.on[t]===1,'stops at people');check(go(3,{k:'skip',i:L.fd.i},80000)&&L.fd.miss[t]===1&&L.fd.on[t]===1,'one miss');
  const joined=fdTeam(L.fd.i+3)===3?0:L.fd.order.find(x=>![3,9,20].includes(x));if(joined){const had=roster(joined).length;check(go(joined,{k:'in'})&&L.fd.on[joined]===1&&roster(joined).length>=had,'joins late')}
  let mid=null,at=0,n=0;const away=20;while(L.fd&&n++<400){const k=team();if(k===away)go(3,{k:'skip',i:L.fd.i},80000);else go(k,{k:'pick',p:best(k).id,i:L.fd.i});
    if(L.fd&&L.fd.on[away]===2&&!mid){mid=olPack();at=log.length;check(!go(20,{k:'pick',p:1,i:L.fd.i}),'auto-draft goes on');}
    if(n===30){check(go(3,{k:'pause',on:1}),'pause');check(!go(team(),{k:'pick',p:best(team()).id,i:L.fd.i}),'paused');check(go(3,{k:'pause',on:0}),'go on')}
    if(n===40){check(go(9,{k:'auto',tid:9,on:1})&&team()!==9,'hands it to the computer');check(go(9,{k:'auto',tid:9,on:0}),'and takes it back');if(joined)check(go(3,{k:'gone',tid:joined})&&team()!==joined,'somebody left')}}
  check(!L.fd&&L.olfd.log.length===L.olfd.r*32&&mid,'over after '+n);const end=olPack();
  load(s0);for(const m of log)olApply(m);check(olPack()===end,'same league when replayed from the start');load(mid);for(const m of log.slice(at))olApply(m);check(olPack()===end,'same league from halfway');
  // An update of the game in the middle of the draft touches no roster.
  load(mid);const was=L.teams.map(t=>roster(t.id).length).join(),fa=L.fd.log.join();L.build='3.9.0';olDice(1,()=>olAs(L.nobody,updateLeague));check(was===L.teams.map(t=>roster(t.id).length).join()&&L.fd.log.join()===fa&&Object.values(L.pl).filter(p=>p.tid===FD_POOL).length>50,'an update in between');
  load(end);for(const t of L.teams){const r=roster(t.id),c=k=>r.filter(p=>p.pos===k).length;check(POS.every(k=>activeN(t.id,k)===LIMIT[k])&&benchN(t.id)<=MAX_RESERVE&&capRoom(t.id)>=-.01,'legal '+t.ab);if(![3,9,20].includes(t.id))check(c('QB')<=2&&c('K')<=1,'silly roster '+t.ab)}
  check(!Object.values(L.pl).some(p=>p.tid===FD_POOL)&&OL_RUNS.week.on()&&!olMeta().fd,'ready for week 1');console.log(real?'real':'fictional','moves',log.length);
  await olSim('week');check(L.week===2&&L.sched[1].every(g=>g.hs!==undefined),'week 1');await olSim('playoffs');await olSim('title');while(L.phase==='off')await olSim('stage');check(L.year===2027&&!L.olfd,'next season');
}
// The computer makes the rest.
olMake(true);olfReady();go(3,{k:'start',who:[3]});check(go(3,{k:'end'})&&!L.fd&&L.olfd,'finish the draft');console.log('PASS online fantasy draft rules');})().catch(e=>{console.error(e.stack.split('\\n').slice(0,9).join('\\n'));process.exit(1)});
`);
