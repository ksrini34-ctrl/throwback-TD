// One ratings change a year with form carried over, the two-way player, weighted team ratings, set 313. About 30 s.
require('./load.cjs')(`{
let seed=7;Math.random=()=>{seed|=0;seed=seed+0x6D2B79F5|0;let t=Math.imul(seed^seed>>>15,1|seed);t=t+Math.imul(t^t>>>7,61|t)^t;return ((t^t>>>14)>>>0)/4294967296};
R23.seedReal=true;createLeague(5,1,1);R23.seedReal=false;L.mode='franchise';updateLeague();
const by=r=>Object.values(L.pl).find(p=>p.nflRef===r),h=by(819);
console.log('Willis, Ward, Jones, Nix, Mendoza, Downs, Love',[126,933,2439,992,1151,1286,2273].map(r=>ovrOf(raw(by(r)))).join(' '));check(ovrOf(raw(by(126)))===70&&ovrOf(raw(by(933)))===75&&ovrOf(raw(by(2439)))===70,'KS numbers');
console.log('Hunter',ovrOf(raw(h)),'DB',ovrOf(raw(twoOf(h))),'WR, stamina',h.att.sta,'team',h.tid);check(h.two==='WR'&&h.att.sta===10&&ovrOf(raw(h))===80&&Math.abs(ovrOf(raw(twoOf(h)))-80)<=4,'two-way ratings');
console.log('teams',[...L.teams].sort((a,b)=>teamRate(b.id)-teamRate(a.id)).map(t=>t.ab+' '+ovrOf(teamRate(t.id))+'/'+ovrOf(offRate(t.id))+'/'+ovrOf(defRate(t.id))).join(', '));
kickoffSeason();const lu=lineup(h.tid);if(healthy(h)&&!h.res)check(lu.WR.some(p=>p.id===h.id)&&lu.DB.some(p=>p.id===h.id),'he starts on both sides');
const before={};for(const p of Object.values(L.pl))before[p.id]=raw(p);L.auto=1;L.qa=1;
while(L.phase!=='off'){const g=myGame();if(g)bookResult(g,simOut(newGame(g.h,g.a,{po:L.phase==='post'})));finishWeek()}
console.log('Hunter season',JSON.stringify(h.st));check(h.st.tg>20&&h.st.tk>10,'he catches and tackles');
for(const p of Object.values(L.pl))if(before[p.id]!==undefined&&!p.career&&Math.abs(raw(p)-before[p.id])>1e-9)console.log('moved',full(p),p.pos,p.age,before[p.id],raw(p),p.gb,p.tid,L.me);
check(Object.values(L.pl).every(p=>before[p.id]===undefined||p.career||Math.abs(raw(p)-before[p.id])<1e-9),'nobody changes during the season');
const old=Object.values(L.pl).filter(p=>p.age>=31&&p.tid>=0),q=old.find(p=>hotPts(p)>=2)||old[0],c=JSON.parse(JSON.stringify(q));c.dy=undefined;const hot=hotPts(q);let s=seed;offseasonAge(c);seed=s;offseasonAge(q);console.log('form',hot,'without',osDiff(c),'with',osDiff(q));check(Math.abs(osDiff(q)-osDiff(c)-hot)<=1,'form carries over');
const A=Object.values(L.pl).filter(p=>p.tid>=0&&p!==q);const mean=()=>{const a=Object.values(L.pl).filter(p=>p.tid>=0);return avg(a,raw).toFixed(3)+' elite '+a.filter(p=>ovrOf(raw(p))>=90).length};console.log('league',mean(),'mean form',avg(A,hotPts).toFixed(2));
const yr=()=>{let n=0;while(L.phase==='off'&&n++<40){L.final=[];if(L.stage==='coach')for(const k of ['oc','dc'])T(me())[k]||=makeCoord(k);const no=nextStage();if(no&&n>25)console.log(L.stage,no)}while(L.phase!=='off'){if(L.phase==='pre')kickoffSeason();const g=myGame();if(g)bookResult(g,simOut(newGame(g.h,g.a,{po:L.phase==='post'})));finishWeek()}};
for(let y=0;y<+(process.env.YEARS||2);y++){yr();console.log(L.year,mean(),'lvUp',(L.lvUp||0).toFixed(3),'form',avg(Object.values(L.pl).filter(p=>p.tid>=0),hotPts).toFixed(2),'changes by age',[[20,23],[24,26],[27,29],[30,32],[33,45]].map(([a,b])=>{const x=Object.values(L.pl).filter(p=>p.tid>=0&&p.ry===L.year-1&&p.age>=a&&p.age<=b);return a+'-'+b+': '+avg(x,osDiff).toFixed(1)}).join(', '))}
JSON.parse(JSON.stringify(L));console.log('PASS one change a year, two-way player, team ratings');
}`);
