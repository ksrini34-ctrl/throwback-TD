// NFL and college review, December 28, 2026: ratings, fullbacks, real backups, college field, draft board, awards, and the move to the NFL.
require('./load.cjs')(`
const find=n=>Object.values(L.pl).find(p=>full(p)===n);
UI.nw={...(UI.nw||{}),real:true,today:true,mode:'franchise'};R23.seedReal=true;createLeague(5,1,1);
check(L.teams.every(t=>Object.values(lineup(t.id)).flat().every(p=>!p.rand)),'no unnamed fill-in starts in Jump into today');
check(L.teams.every(t=>roster(t.id).length===29&&roster(t.id).filter(p=>p.res).length===5&&capRoom(t.id)>-.1),'legal rosters');
for(const n of ['Riq Woolen','Josh Jobe'])check(find(n).inj,'hurt: '+n);
for(const [a,b] of [['Derrick Henry','Hunter Luepke'],['Ashton Jeanty','Adam Prentice'],['Drake London','Xavier Smith'],['Garrett Wilson','Greg Dortch']])if(find(a)&&find(b))check(raw(find(a))>raw(find(b)),a+' rated over '+b);
const fbs=Object.values(L.pl).filter(tt305Fullback);check(fbs.length>8&&fbs.every(p=>raw(p)<2.1),'fullbacks are not rated as lead backs');
L.year=2027;for(const t of L.teams){if(t.id===me())continue;const lu=lineup(t.id),r=rbRoles(t.id,lu);check(r.split>=35&&r.split<=85,'split range');check(!tt305Fullback(r.main)||lu.RB.every(tt305Fullback),'fullback is never the lead back');}
const ages=Object.values(L.pl).filter(p=>['Abdul Carter','Brock Purdy'].includes(full(p))).map(p=>full(p)+p.age).sort().join();check(ages==='Abdul Carter23,Brock Purdy27','ages on December 28 '+ages);
R23.seedReal=false;UI.nw.today=false;
// A college season, then the user's quarterback goes pro.
collegeCreate(136,1);const c=L.college,x={tid:136,diff:1,style:'realistic',name:'Test Passer',talent:3};
c270StartCareer(x);const me2=P(L.collegeCareer.pid);check(me2.cy===1&&me2.tid===136,'freshman start');
c270Transition();check(L.college,'a freshman cannot declare');
let n=0;const c2=L.college;while(c2.stage!=='complete'&&n++<30){for(const g of collegeGames())if(g.hs===undefined)collegeBook(g,simOut(newGame(g.h,g.a,{po:L.phase==='post'})));collegeNextStage()}
check(c2.seeds.length===12&&new Set(c2.seeds).size===12,'12 team field');
for(const conf of [1,2,3,8])check(c2.seeds.some(s=>c2.cc.includes(s)&&T(s).conf===conf),'power conference champion in the field');
const g6=c2.seeds.filter(s=>[0,4,5,6,7,9].includes(T(s).conf)).length;check(g6>=1&&g6<=4,'group of six teams '+g6);
check(c2.post.map(p=>p.stage+p.games.length).join().replace(/bowl\\d+/,'bowl')==='conference10,bowl,round14,quarter4,semi2,title1','bracket '+c2.post.map(p=>p.stage+p.games.length));
check(c2.draft270.length===224&&c2.draft270.slice(0,64).every(d=>d.pos!=='K'),'no kicker in the first two rounds');
check(c2.draft270.every(d=>P(d.id).cy>=3),'only juniors and seniors are drafted');check(new Set(c2.draft270.map(d=>d.id)).size===224,'nobody drafted twice');
check(c2.history[0].award.name===c2.awards270[0].player,'history shows the Heisman winner');check(c2.awards270.length===6&&c2.allAmerican270.length===24,'award list');
me2.cy=3;me2.age=20;for(const k of V2ATTR)me2.att[k]=9;c270Draft();let order=[];{const old=createLeague;createLeague=function(...a){const r=old(...a);order=L.teams.map(t=>t.id).sort((a,b)=>teamRate(a)-teamRate(b));return r}}
const sel=c2.draft270.find(d=>d.id===me2.id),school=T(me()).city;c270Transition();
check(!L.college&&L.career&&v2QB(),'now an NFL career');const q=v2QB();check(full(q)==='Test Passer'&&q.age===21&&q.college===school,'same person');
check(sel&&L.career.overall===sel.pick&&Math.abs(order.indexOf(me())+1-L.career.pick)<=2,'drafted where the board said, by the club that owns the pick (weakest first)');
console.log('PASS NFL and college review',{g6,pick:sel?.pick||'undrafted'});
`);
