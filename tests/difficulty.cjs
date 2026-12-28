// Difficulty, defensive back anticipation and receiver speed, measured on real field snaps.
require('./load.cjs')(`
let seed=4242;Math.random=()=>{seed|=0;seed=seed+0x6D2B79F5|0;let t=Math.imul(seed^seed>>>15,1|seed);t=t+Math.imul(t^t>>>7,61|t)^t;return ((t^t>>>14)>>>0)/4294967296};
const boot=d=>{createLeague(0,1,1);L.mode='franchise';L.phase='reg';L.diff=d;L.seen=20;L.set={...L.set,q:120,style:'realistic',kr:0,rep:0,pu:0,assist:1,sound:0,crowd:0}};
const start=(a=1)=>{F.stop();F.reset0();const G=newGame(0,a,{Q:120,spp:11,play:true});G.poss=G.my=0;G.first=0;G.drive.kr=0;Game.bound=true;Game.start({h:0,a},G);document.querySelector('#modal').hidden=true;return G};
const snap=(G,rush=true)=>{Object.assign(G,{poss:0,yl:30,dn:1,tg:10,q:1,t:300,phase:'play',over:false,drive:{n:0,y:30}});Game.mine=F.mine=0;F.reset0();const p=PLAYS.find(p=>p.n==='verticals');F.setup({...p,side:1,gun:true,r:{...p.r,R:BACKS.arrow},run:'inside'});for(let i=0;i<99&&!F.ready();i++)F.update(1/60);F.snap();if(!rush)for(const d of F.def)if(d.rush)d.stun=99};
// every opponent on GOAT reaches a 5-star day; yours and the easy levels are untouched
const opp=d=>{seed=99;boot(d);const G=newGame(0,1,{play:true}),men=s=>DEF_POS.flatMap(k=>G.tm[s].lu[k]);const o=men(1).flatMap(p=>Object.keys(p.att).filter(k=>!ABS_ATTR[k]).map(k=>G.tm[1].e(p,k)));return {min:Math.min(...o),avg:avg(o),G}};
const lv=[0,1,2,3,4].map(opp);console.log('opponent skill, worst / average',lv.map(x=>x.min.toFixed(1)+' / '+x.avg.toFixed(1)).join('   '));
check(lv[4].min>=8.79,'GOAT: nobody below a 5-star day');for(let i=1;i<5;i++)check(lv[i].avg>lv[i-1].avg,'each level is better than the last');check(JSON.stringify(lv[4].G.st5)==='[0,1]'&&JSON.stringify(lv[1].G.st5)==='[0,0]','only the opponent is lifted');
{boot(4);const G=newGame(0,1,{play:true}),H=side(0),p=G.tm[0].lu.WR[0];check(G.tm[0].e(p,'hnd')===H.e(p,'hnd'),'your own players are unchanged')}
// a defender chasing a man at full speed settles on him instead of a step behind
{boot(4);const G=start();snap(G);const e={x:30,y:20,vx:0,vy:0,spd:9},m={x:33,y:20,vx:8};for(let i=0;i<480;i++){m.x+=m.vx/60;F.match(e,m.x,m.y,m.vx,0,1/60,9,17);e.x+=e.vx/60}check(Math.abs(m.x-e.x)<.3,'no trailing gap '+(m.x-e.x))}
{const e={x:0,y:0},c={x:10,y:0,vx:0,vy:6};const t=F.meet(e,c,9,5);check(Math.abs(Math.hypot(10,6*t)-9*t)<.01,'pursuit angle meets the runner')}
// speed: how open the outside men are 2 seconds into a go route
const gap=(d,spd)=>{boot(d);let n=0,s=0;for(let i=0;i<16;i++){const G=start(1+i);for(const p of G.tm[0].lu.WR){p.att.spd=spd;p.att.rte=6}snap(G,false);while(F.t0<2&&F.st==='live')F.update(1/60);for(const w of [F.wa,F.wb]){s+=w.x-Math.max(...F.def.filter(q=>!q.rush&&Math.abs(q.y-w.y)<6).map(q=>q.x),w.x-9);n++}}return s/n};
const g=[gap(4,6),gap(4,10)];console.log('yards past the nearest defender on GOAT, speed 6 and 10',g.map(x=>x.toFixed(1)));check(g[1]<1,'a burner alone does not run past GOAT coverage');
check(routeSpeed(10,9)>routeSpeed(10,4)&&routeSpeed(10,6)-routeSpeed(8,6)<(fieldSpeed(10)-fieldSpeed(8))*.7&&routeSpeed(6,6)===fieldSpeed(6),'route speed curve');
// a game left in the middle by the previous version comes back with this level's opponents
{boot(4);const g=myGame();F.stop();F.reset0();Game.bound=true;Game.start(g);Game.keep();check(L.live.st5,'saved with the game');delete L.live.st5;Game.G=null;Game.resume();const o=g.h===me()?1:0,G=Game.G;check(G&&G.tm[o].e(G.tm[o].lu.DB[0],'cov')>=8.79&&G.tm[1-o].e(G.tm[1-o].lu.DB[0],'cov')===side(me()).e(G.tm[1-o].lu.DB[0],'cov'),'older game in progress resumes');F.stop()}
console.log('PASS difficulty, anticipation and receiver speed');
`);
