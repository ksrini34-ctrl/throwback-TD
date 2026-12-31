// Dynamic ratings (js/form.js) and coverage in game scores and defensive player of the year. About 20 s.
require('./load.cjs')(`{
let seed=11;Math.random=()=>{seed|=0;seed=seed+0x6D2B79F5|0;let t=Math.imul(seed^seed>>>15,1|seed);t=t+Math.imul(t^t>>>7,61|t)^t;return ((t^t>>>14)>>>0)/4294967296};
createLeague(5,1,1);L.auto=1;L.mode='franchise';L.qa=1;
const box={tk:4,tga:8},shut={...box,cma:1,yda:7},burnt={...box,cma:7,yda:118,tda:2};
for(const k of ['DB','LB'])check(gameScore(k,shut)>gameScore(k,box)+.2-1&&gameScore(k,shut)>gameScore(k,burnt)+2,k+': coverage decides the game score '+gameScore(k,shut)+' '+gameScore(k,burnt));check(coverRate(shut)<45&&coverRate(burnt)>140,'passer rating allowed');
const p0=Object.values(L.pl).find(p=>p.pos==='DB'),yr={gp:17,tk:60,int:3,pbu:14,tga:100};check(seasonWorth(p0,{...yr,cma:45,yda:480,tda:1})>seasonWorth(p0,{...yr,cma:68,yda:900,tda:8})+30,'coverage counts for the award');
kickoffSeason();const att=JSON.stringify(Object.values(L.pl).slice(0,40).map(p=>raw(p)));check(Object.values(L.pl).every(p=>hotPts(p)===0),'nobody starts hot');
for(let w=0;w<8;w++){const g=myGame();if(g)bookResult(g,simOut(newGame(g.h,g.a)));finishWeek()}
const a=Object.values(L.pl).filter(p=>p.tid>=0&&p.dy),n=k=>Math.round(a.filter(p=>hotPts(p)===k).length/a.length*100);console.log('after 8 weeks, share of players at -3 to +3:',[-3,-2,-1,0,1,2,3].map(k=>n(k)+'%').join(' '));
check(a.length>600&&a.every(p=>Math.abs(ovrNow(p)-ovrOf(raw(p)))<=3),'three points at most');check(n(0)>20&&n(3)+n(-3)<15&&Math.abs(a.reduce((s,p)=>s+hotPts(p),0)/a.length)<.5,'ratings do not drift up or down');
const h=a.find(p=>hotPts(p)>=2&&ovrOf(raw(p))<95);check(polOverall(h)===ovrOf(raw(h))+hotPts(h),'the overall people see');const m=market(h),s=side(h.tid),k=Object.keys(WEIGHT[h.pos]).find(k=>!ABS_ATTR[k]&&k!=='arm'),v=s.own(h,k),d=h.dy;delete h.dy;check(s.own(h,k)<=v&&market(h)===m,'counts in games, not in what he costs');h.dy=d;
L.year++;check(hotPts(h)===0,'a new season starts from zero');L.year--;console.log('PASS dynamic ratings, coverage in game score and awards');
}`);
