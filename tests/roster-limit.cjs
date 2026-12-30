// Going over the roster limit: allowed for trades and signings, cut down before the next game. Alone and in an online league.
require('./load.cjs')(`
const spare=(t,n)=>roster(t).filter(p=>p.pos!=='QB'&&p.pos!=='K').sort((a,b)=>playerValue(a)-playerValue(b)).slice(0,n);
const res=benchN; // injured reserve does not count
(async()=>{
// ==== a franchise of your own ====
createLeague(5,1,1);L.mode='franchise';for(const p of Object.values(L.pl))if(p.con)p.con.sal=1;
let guys=[];for(const t of L.teams)if(t.id!==5&&guys.length<8)guys.push(...spare(t.id,1));
const from=guys[0].tid,got=spare(from,7).map(p=>p.id),best=roster(5).filter(p=>p.pos!=='QB').sort((a,b)=>playerValue(b)-playerValue(a))[0].id;
check(tradeProblem(from,[best],got)==='','a trade for more players is allowed: '+tradeProblem(from,[best],got));
doTrade(from,[best],got);check(overBy(5)>0,'over the limit '+overBy(5));check(res(from)<=MAX_RESERVE,'the computer team is legal');
const before=roster(5).length;let fa=faPool().find(p=>healthy(p)),r;for(let i=0;i<40&&!(r=negotiate(fa,MAX_SAL[fa.pos],1)).ok;i++);check(r.ok&&roster(5).length===before+1&&/over the roster limit/.test(r.msg),'a signing on top: '+r.msg);
check(/limit is 5/.test(rosterProblem()),'the next game is blocked');ACT.startSeason();check(L.phase==='pre','the season does not start');
while(overBy(5))cutPlayer(roster(5).filter(p=>p.res)[0]);check(rosterProblem()==='','legal after the cuts: '+rosterProblem());ACT.startSeason();check(L.phase==='reg','the season starts');
for(let w=0;w<3;w++){const g=myGame();if(g)bookResult(g,simOut(newGame(g.h,g.a,{})));finishWeek()}check(L.teams.every(t=>t.id===5||res(t.id)<=MAX_RESERVE),'computer teams stay legal');
// Somebody else runs the roster in the careers, so nothing changes there.
L.mode='coach';check(!mayGoOver(),'careers as before');L=null;
// ==== an online league ====
OL.rest=()=>Promise.resolve();OL.info={people:[3,9,20].map((tid,i)=>({tid,name:'P'+i}))};const load=s=>{const d=JSON.parse(s);L=d.L;NEXT_ID=d.NEXT_ID};
olMake(false);for(const p of Object.values(L.pl))if(p.con)p.con.sal=1;const s0=olPack();
const give=t=>spare(t,1).map(p=>p.id),m1={id:11,kind:'user',a:3,b:9,give:give(3),get:spare(9,8).map(p=>p.id)};
// a league last simmed by an older version keeps the old rule
L.over=0;check(/too many players/.test(olProblem(3,9,m1.give,m1.get)),'old rule until the first sim');load(s0);
check(olApply(m1)&&overBy(3)>0,'the trade goes through and nobody is cut: '+overBy(3));check(m1.get.every(id=>P(id).tid===3),'all eight are there');
const moves=[m1];
const end=olPack();load(s0);for(const m of moves)olApply(m);check(olPack()===end,'every device ends up with the same league');
const left=overBy(3);check(left>0,'still over');await olSim('week');check(L.week===2&&L.sched[1].every(g=>g.hs!==undefined),'the commissioner can sim anyway');check(!overBy(3)&&res(3)<=5,'the computer cut down');check(L.news.some(n=>/over the roster limit, so the computer releases/.test(n.x)),'and it is in the news');
// Over the limit after this week's game was played: there is time until the next one.
const g=olWeek().find(g=>g.h===9||g.a===9),R={h:g.h,a:g.a,sc:[20,10],q:4,line:[[],[]],tot:[{},{}],box:{},hurt:[]};check(olApply({id:21,kind:'result',a:g.h,b:g.a,give:[olSlot(g)],get:R}),'own game');
const o=20,m2={id:22,kind:'user',a:9,b:o,give:give(9),get:spare(o,9).map(p=>p.id)};check(olApply(m2)&&overBy(9)>0,'a trade after the game');await olSim('week');check(overBy(9)>0,'still time to choose');await olSim('week');const bye=L.sched[3].every(g=>g.h!==9&&g.a!==9);check(bye||!overBy(9),'cut before the next game');
await olSim('playoffs');await olSim('title');while(L.phase==='off')await olSim('stage');console.log('players in the preseason',[3,9,20].map(t=>roster(t).length).join());await olSim('week');check(L.teams.every(t=>res(t.id)<=MAX_RESERVE),'everybody legal after week 1 of the next season');
console.log('PASS roster limit');
})().catch(e=>{console.error(e.stack.split('\\n').slice(0,9).join('\\n'));process.exit(1)});
`);
