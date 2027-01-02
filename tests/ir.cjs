// Injured reserve and no trades for injured players: a franchise, computer teams over a season, and an online league. Run: node tests/ir.cjs
require('./load.cjs')(`
const hurt=(p,w)=>{p.inj={n:'broken leg',w,t:w,r:1};},starter=(t,pos)=>roster(t).filter(p=>p.pos===pos&&!p.res&&healthy(p))[0];
(async()=>{
// ==== a franchise of your own ====
R23.seedReal=true;createLeague(5,1,1);R23.seedReal=false;L.mode='franchise';kickoffSeason();for(const p of roster(5))if(!p.ir)p.inj=null;
console.log('out for the year at the start',L.teams.map(t=>t.ab+irN(t.id)).filter(x=>+x.slice(-1)>4).join(' '));
const a=starter(5,'WR'),b=starter(9,'WR'),pk=L.picks.find(k=>k.own===5&&!usedPick(k));hurt(a,2);
check(/cannot be traded/.test(tradeProblem(9,[a.id],[b.id])),'yours');a.inj=null;hurt(b,2);check(/cannot be traded/.test(tradeProblem(9,[pk.id],[b.id])),'theirs');a.inj=null;
check(!tradeIds(9).includes(b.id)&&myAssets(9).includes(b.id),'finders leave him out');b.inj=null;check(!/cannot be traded/.test(tradeProblem(9,[a.id],[b.id])),'healthy again, he can be traded');
check(irNo(a),'only injured players');const n0=irN(5),bench=benchN(5);hurt(a,2);check(!irNo(a),irNo(a));irPutMine(a);check(onIR(a)&&irN(5)===n0+1&&benchN(5)<=bench,'on IR, not on the bench');
check(irBackNo(a)&&toggleReserve(a),'he has to stay');let games=0;for(let w=0;w<9&&a.irg>0;w++){const g=myGame();if(g){games++;const G=newGame(g.h,g.a,{});check(!G.tm.some(s=>Object.values(s.lu).flat().includes(a)),'he does not play');bookResult(g,simOut(G));}finishWeek();}
check(games===4&&!a.inj,'four games, healthy: '+games+JSON.stringify(a.inj));check(!healthy(a)&&!irBackNo(a)&&/injured reserve/.test(tradeProblem(9,[a.id],[b.id])),'healthy, waits for you');
check(L.news.some(n=>/can come off/.test(n.x)),'you hear about it');irBack(a);check(healthy(a)&&!onIR(a),'back');
const men=roster(5).filter(p=>!onIR(p)&&p.pos!=='K');for(const p of men)if(!irNo(hurt(p,6)||p))irPut(p);check(irN(5)===Math.max(IR_MAX,n0)&&/full/.test(irNo(men.find(p=>!onIR(p)))),'five at most: '+irN(5));
// ==== the computer runs every team for a season and a half ====
createLeague(3,1,1);L.mode='franchise';L.auto=1;kickoffSeason();let most=0,sum1=0,wk=0;while(L.phase!=='off'){const g=myGame();if(g&&g.hs===undefined)bookResult(g,simOut(newGame(g.h,g.a,{po:L.phase==='post'})));finishWeek();if(L.phase==='off')break;for(const t of L.teams){most=Math.max(most,irN(t.id));check(benchN(t.id)<=5,'bench');}sum1+=sum(L.teams,t=>irN(t.id));wk++;}
console.log('computer teams: most on IR',most,'a week in the league',(sum1/wk).toFixed(1));check(most>0&&most<=IR_MAX,'used, within the limit');
for(let i=0;i<40&&L.phase==='off';i++){if(L.stage==='coach')for(const c of ['oc','dc'])if(!T(me())[c])T(me())[c]={...L.coords[c][0],yrs:3};L.final=[];nextStage();}check(L.phase==='pre'&&!Object.values(L.pl).some(p=>p.tid>=0&&onIR(p)),'empty in the new season');
// ==== online ====
const load=s=>{const x=JSON.parse(s);L=x.L;NEXT_ID=x.NEXT_ID;NEED.key='';};
OL.id='x';OL.tid=3;OL.info={people:[{tid:3,name:'A',you:true},{tid:9,name:'B'}],games:[]};olMake(false);const p=starter(3,'WR'),q=starter(9,'WR');for(const x of roster(3))x.inj=null;hurt(p,5);q.inj=null;
delete L.irl;check(!olProblem(3,9,[p.id],[q.id])&&olOld(),'a 3.7.0 league keeps its rules');const s0=olPack(),mv=[{id:4,kind:'gm',a:3,b:0,give:[],get:{t:'up',v:308}},{id:5,kind:'gm',a:3,b:0,give:[],get:{t:'ir',p:p.id,on:1}}];
check(olDice(3,()=>olGm({id:3,kind:'gm',a:3,b:0,give:[],get:{t:'up'}}))===false&&!L.irl,'the old move does not switch it on');
const run=()=>mv.map(m=>olDice(m.id,()=>olAs(L.nobody,()=>olGm(m)))).join();check(run()==='true,true'&&onIR(p),'switched on, and on IR');const e1=olPack();load(s0);run();check(olPack()===e1,'every device agrees');
check(/cannot be traded/.test(olProblem(3,9,[p.id],[q.id])),'no trade online');for(let i=0;i<4;i++)await olSim('week');const p2=P(p.id);check(onIR(p2)&&p2.irg<=1,'still there, his manager decides: '+p2.irg);await olSim('week');if(!p2.inj)check(!OM.no.ir(3,{on:0},p2)&&(OM.do.ir(3,{on:0},p2),healthy(P(p.id))),'back');
console.log('PASS injured reserve');
})().catch(e=>{console.error(e.stack.split('\\n').slice(0,9).join('\\n'));process.exit(1)});
`);
