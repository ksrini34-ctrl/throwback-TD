// Do good and bad teams still exist after years of simming? node tests/spread.cjs [seasons] (about 6 s each).
// Before js/orgs.js the gap between teams (standard deviation of teamRate) fell from .21 to .10 by season 5.
require('./load.cjs')(`{
const N=+process.argv[2]||8,sd=a=>{const m=avg(a,x=>x);return Math.sqrt(avg(a,x=>(x-m)**2))},seen=[];
UI.nw={tid:5,diff:1,gd:1,start:1,real:true};R23.seedReal=true;createLeague(5,1,1);R23.seedReal=false;L.auto=1;L.qa=1;L.mode='franchise';
for(let s=0;s<N;s++){
 kickoffSeason();const r=L.teams.map(t=>teamRate(t.id));let n=0;
 while(L.phase!=='off'&&n++<30){const g=myGame();if(g)bookResult(g,simOut(newGame(g.h,g.a,{po:L.phase==='post'})));finishWeek();}
 const w=L.teams.map(t=>t.w+t.t/2);seen.push(sd(r));
 console.log('Season',s+1,'gap',sd(r).toFixed(2),'wins',Math.min(...w)+' to '+Math.max(...w),'13+ wins:',w.filter(x=>x>=13).length,'4 or fewer:',w.filter(x=>x<=4).length,'champion',tname(L.champ));
 let m=0;while(L.phase==='off'&&m++<25){const old=L.stage;if(old==='coach')for(const c of ['oc','dc'])if(!T(me())[c])T(me())[c]={...L.coords[c][0],yrs:3};L.final=[];const e=nextStage();if(e&&!/^fa/.test(old))throw Error(old+': '+e);}
}
const late=avg(seen.slice(4),x=>x);if(N>5)check(late>.14,'teams drifted to the middle: '+late.toFixed(2));
L.auto=0;check(orgOf(me())===0,'your own team gets no help');for(const t of L.teams)delete t.org;updateLeague();check(L.teams.every(t=>Number.isFinite(t.org)),'older saves');
console.log('Spread test passed');}`);
