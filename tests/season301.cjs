require('./load.cjs')(`
let seed=357931;Math.random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296};
function leaders(){return Object.fromEntries(Object.entries({QB:'py',RB:'ry',WR:'rcy',TE:'rcy',OT:'pbs',IOL:'rbs',DL:'sk',LB:'tk',DB:'int',K:'fgm'}).map(([pos,k])=>{const a=Object.values(L.pl).filter(p=>p.pos===pos).sort((a,b)=>(b.st[k]||0)-(a.st[k]||0)).slice(0,3);return [pos,a.map(p=>[full(p),p.st[k]||0,p.st.gp||0])]}))}
function audit(G){check(G.over&&G.sc.every(s=>Number.isFinite(s)&&s>=0),'score');for(const b of Object.values(G.box)){check(Object.values(b).every(Number.isFinite),'finite stats');check((b.pc||0)<=(b.pa||0),'pass completions');check((b.rc||0)<=(b.tg||0),'receiving targets');check((b.fgm||0)<=(b.fga||0),'field goals');check((b.xpm||0)<=(b.xpa||0),'extra points');check((b.drp||0)+(b.rc||0)<=(b.tg||0),'drops');}for(let i=0;i<2;i++)check((G.line[i]||[]).reduce((a,b)=>a+b,0)===G.sc[i],'scoring breakdown');}
createLeague(5,1,1);L.auto=1;L.set.style='realistic';kickoffSeason();let n=0;
for(const w of L.sched.slice(1,19))for(const g of w||[]){const G=simOut(newGame(g.h,g.a));audit(G);bankStats(G);n++;if(n%16===0)for(const p of Object.values(L.pl)){healWeek(p);p.cond=Math.min(100,p.cond+18)}}
console.log('NFL REGULAR-SCHEDULE GAMES',n,'LEADERS',JSON.stringify(leaders()));check(n>=250,'full NFL schedule');
collegeCreate(0,1);L.auto=1;L.set.style='realistic';n=0;let stages=[];
while(L.college.stage!=='complete'&&stages.length<20){
 const stage=L.college.stage;stages.push(stage);for(const g of collegeGames()){const G=simOut(newGame(g.h,g.a,{po:L.phase==='post'}));collegeBook(g,G);audit(G);check(g.hs!==g.as,'college tie');n++}
 for(const p of Object.values(L.pl)){healWeek(p);p.cond=Math.min(100,p.cond+18);c270Develop(p,false)}collegeNextStage();
}
console.log('COLLEGE FULL SEASON GAMES',n,'STAGES',stages.join(','),'LEADERS',JSON.stringify(leaders()));
check(L.college.stage==='complete'&&L.teams.every(t=>t.w+t.l===12)&&Number.isInteger(L.college.champion),'college season complete');
collegeNewYear();check(L.year===2027&&L.college.stage==='regular'&&L.teams.every(t=>t.w+t.l===0),'next college season');
console.log('PASS full schedules, season leaders, postseason and new year');
`);
