// Rivalries, coaching carousel, team plans and coverage in the awards, over two seasons. About 30 s.
require('./load.cjs')(`{
let seed=11;Math.random=()=>{seed|=0;seed=seed+0x6D2B79F5|0;let t=Math.imul(seed^seed>>>15,1|seed);t=t+Math.imul(t^t>>>7,61|t)^t;return ((t^t>>>14)>>>0)/4294967296};
R23.seedReal=true;createLeague(5,1,1);R23.seedReal=false;L.mode='franchise';updateLeague();kickoffSeason();L.auto=1;L.qa=1;
const season=()=>{while(L.phase!=='off'){if(L.phase==='pre')kickoffSeason();const g=myGame();if(g)bookResult(g,simOut(newGame(g.h,g.a,{po:L.phase==='post'})));finishWeek()}};
const offseason=()=>{let n=0;while(L.phase==='off'&&n++<40){L.final=[];if(L.stage==='coach')for(const k of ['oc','dc'])T(me())[k]||=makeCoord(k);nextStage()}check(L.phase!=='off','offseason stuck at '+L.stage)};
for(let y=0;y<2;y++){
  season();
  const dbs=Object.values(L.pl).filter(p=>['DB','LB'].includes(p.pos)&&p.st.tga>=30);check(dbs.length&&dbs.every(p=>p.st.tda!==undefined),'every cover man has a touchdown count');
  const dp=L.aw&&JSON.stringify(Object.entries(L.aw).find(([k])=>/Defensive player/.test(k)));console.log('DPOY',dp&&dp.slice(0,120),'clean sheets',dbs.filter(p=>!p.st.tda).length,'of',dbs.length);
  let n=0;for(let a=0;a<32;a++)for(let b=a+1;b<32;b++){const s=rvSeries(a,b);n+=s.w+s.l+s.t}
  const games=rvSeason().length+(y?272+13:0);console.log('series games',n,'booked',games,'rivalries of team 0',rvRivals(0).map(x=>rvAb(x.id)+' '+x.heat).join(', '));check(n===games,'each game counted once');
  offseason();
  const mv=L.moves.list;console.log('moves',mv.length,'coordinators gone up',mv.filter(m=>m.to&&m.to.k==='hc'&&m.k!=='hc').length,'new systems',mv.filter(m=>m.scheme).length);check(mv.length>0,'coaches move');
  const plans=L.teams.map(t=>plOf(t.id));console.log('plans',['con','buy','sell','reb'].map(k=>k+' '+plans.filter(p=>p.k===k).length).join(' '),'e.g.',JSON.stringify(plans.find(p=>p.mv.length)));check(plans.every(p=>p.need.length===2),'needs');
  for(const t of L.teams)check(roster(t.id).length<=ROSTER&&roster(t.id).length>=20&&capRoom(t.id)>-1,'roster and cap '+t.ab+' '+roster(t.id).length+' '+capRoom(t.id));
}
for(const k of ['rivals','carousel','plans']){UI.polLeague=k;const h=polLeagueBody();check(h.includes('wd-grid')||h.includes('pol-row'),k+' page');check(!/undefined|NaN/.test(h),k+' page has undefined')}
JSON.parse(JSON.stringify(L));console.log('PASS league world');
}`);
