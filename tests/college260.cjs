require('./load.cjs')(`
collegeCreate(136,1);
check(L.teams.length===138,'FBS count');
check(new Set(L.teams.map(t=>t.city)).size===138,'unique schools');
for(let w=1;w<=12;w++){const g=L.sched[w];check(g.length===69,'69 games');check(new Set(g.flatMap(x=>[x.h,x.a])).size===138,'one game per school')}
check(new Set(L.sched.slice(1).flat().map(x=>[x.h,x.a].sort((a,b)=>a-b).join(':'))).size===828,'no repeats');
console.log('Players',Object.keys(L.pl).length,'Save size',JSON.stringify({L,NEXT_ID},trim).length);
const g=L.sched[1].find(g=>g.h===me()||g.a===me()),G=simOut(newGame(g.h,g.a,{})); collegeBook(g,G);
check(g.hs!==undefined&&g.hs!==g.as,'played game');console.log('Score',G.sc);
check(r23Validate(JSON.stringify({L,NEXT_ID},trim)).L.college,'college backup');
collegeHub();collegeSchedulePage();collegeStandings();collegeStats();collegeRosterPage();
for(let w=1;w<=12;w++){L.week=w;for(const g of L.sched[w])if(g.hs===undefined){g.hs=24;g.as=17;T(g.h).w++;T(g.a).l++}}collegeNextStage();
check(L.college.stage==='conference'&&L.bracket.length===10,'conference championship');
for(let i=0;i<6;i++){L.bracket.forEach(g=>{g.hs=24;g.as=17});collegeNextStage()}
check(L.college.stage==='complete'&&L.college.history.length===1,'season finished');
collegeNewYear();check(L.year===2027&&L.college.stage==='regular','new year');check(L.teams.every(t=>t.ids.length===L.teams[0].ids.length),'rosters replenished');
UI.r23ex={src:'college',mine:135,opp:136,home:1,q:180,kit:'home',diff:1,style:'arcade'};
const old=L;R23.ex={L:old,id:NEXT_ID,slot};const ex=r23ExBuild(UI.r23ex);check(L.college&&ex.h===135,'college exhibition');const E=simOut(newGame(ex.h,ex.a,{play:true}));Game.G=E;Game.end();check(UI.box.exhibition&&UI.box.box&&UI.box.tot,'exhibition box');r23ExExit();check(L===old,'restore dynasty');
console.log('College tests passed');
`)
