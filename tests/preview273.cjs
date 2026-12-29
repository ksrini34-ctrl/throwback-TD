require('./load.cjs')(`
(async()=>{
 L=null;UI.c271League=null;check(v2ModePage().includes('c273-choice'),'compact title menu');check(!v2ModePage().includes('CHOOSE LEAGUE'),'redundant title labels removed');
 createLeague(5,1,1);L.mode='franchise';L.qa=1;L.auto=0;kickoffSeason();slot=freeSlot();save();
 L.set.style='realistic';const home=v2ModePage();check(home.indexOf('load|')>=0&&home.indexOf('load|')<home.indexOf('c271league|nfl'),'continue appears before modes');
 UI.s231Tab='presentation';check(s231Settings('franchise').includes('Detail level')&&!s231Settings('franchise').includes('s231-preset'),'compact presentation choices');
 UI.s231Tab='career';check(!s231Settings('franchise').includes('Player growth'),'fixed growth hidden');UI.s231Tab='gameplay';check((s231Settings('franchise').match(/Game style/g)||[]).length===1,'one game style setting');
 // Real QB movement function: same speed rating, identical state, only scramble changes.
 function pace(qb){const e={spd:8,ag:5,sta:8,vx:8,vy:0,x:40,y:15};const state={...F,pt:2,gotAt:2,qb:qb?e:{},scram:qb?1:0,def:[],gave:0,burst:0,jukeT:0,hes:0,dv:null,turnA:0,path:0}; for(let i=0;i<30;i++)F.runWithBall.call(state,e,1/60);check(e.spd===8,'no permanent speed change');return e.vx}
 check(pace(true)/pace(false)>1.11,'QB scramble speed roughly 12% higher');
 const G=newGame(me(),(me()+1)%32,{});G.poss=0;G.q=4;G.phase='pat';G.sc=[20,22];G.sum=[{n:6,s:0,sc:[20,22],x:'TD'}];const kicker=G.tm[0].lu.K[0],before=G.box[kicker.id]?.xpa||0;const good=simExtraPoint(G);check(G.phase!=='pat'&&G.box[kicker.id].xpa===before+1&&G.sc[0]===20+Number(good),'sim XP always one attempt, even at two-point advice score');
 check(Object.keys(S).every(k=>!S[k].o||Object.hasOwn(POL_BATCH_CHOICES,k)),'all known franchise story types have an explicit choice');
 L.inbox=[];post('goal',{k:1});post('call',{tid:(me()+1)%32,mine:[roster(me())[0].id],theirs:[roster((me()+1)%32)[0].id]});const contractSnapshot=JSON.stringify(Object.values(L.pl).map(p=>[p.id,p.tid,p.con]));check(polBatchRoutine()===2&&!pendingStories().length,'routine inbox cleared');check(JSON.stringify(Object.values(L.pl).map(p=>[p.id,p.tid,p.con]))===contractSnapshot,'no trade or contract change by routine resolver');
 // Real batch loop with the test harness's deferred timer advanced only for Promise resolution.
 setTimeout=(f)=>{if(String(f).includes('[native code]'))f();return 0};
 Menus.fitHome=()=>{};await ACT.polbatch('post');check(L.phase==='post','long sim reaches playoffs');check(!POL.batch,'batch lock released');
 L=null;UI.c271League='college';const p=c270StartCareer({tid:0,diff:1,style:'realistic',career:true,name:'Test QB',talent:2,hs:{stars:3,archetype:'dual',name:'Test QB',school:'Local High',hometown:'Dallas'}});const other=roster(me()).find(q=>q.pos==='QB'&&q.id!==p.id);for(const k in p.att)p.att[k]=2;for(const k in other.att)other.att[k]=10;c271Depth();check(c271Status()==='Backup QB','backup state');const h=c270CollegeHome();check(!h.includes('data-a="c260play"')&&(h.match(/data-a="polbatchmenu"/g)||[]).length===1,'one sim button for backup');
 p.cy=1;L.phase='off';L.college.stage='complete';check(c270CollegeHome().includes('c260newyear')&&c270CareerDraft().includes('c260newyear'),'freshman can advance');const yr=L.year;ACT.c260newyear();check(L.year===yr+1&&L.phase==='reg'&&P(p.id).cy===2,'freshman progresses into sophomore year');L.phase='off';L.college.stage='complete';check(c270CollegeHome().includes('c260newyear'),'sophomore can advance');
 console.log('PASS 2.7.3 compact menus, speed, one-point simulation, uninterrupted franchise calendar, no auto transactions, backup and freshman progression');
})().catch(e=>{console.error(e.stack);process.exit(1)});
`);
