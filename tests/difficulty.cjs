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
// Gameplay review checks: scrambles, sideline catches, late fourth downs, arcade on the hard levels.
require('./load.cjs')(`{
let seed=777;Math.random=()=>{seed|=0;seed=seed+0x6D2B79F5|0;let t=Math.imul(seed^seed>>>15,1|seed);t=t+Math.imul(t^t>>>7,61|t)^t;return ((t^t>>>14)>>>0)/4294967296};
const boot=(d,style='realistic')=>{createLeague(0,1,1);L.mode='franchise';L.phase='reg';L.diff=d;L.seen=20;L.set={...L.set,q:120,style,kr:0,rep:0,pu:0,assist:1,sound:0,crowd:0}};
let G;const line=(i,play)=>{if(i%15===0){F.stop();F.reset0();G=newGame(0,1+i/15%30,{Q:120,spp:11,play:true});G.my=0;G.first=0;Game.bound=true;Game.start({h:0,a:1+i/15%30},G);document.querySelector('#modal').hidden=true}Object.assign(G,{poss:0,yl:30,dn:1,tg:10,q:1,t:300,phase:'play',over:false,toss:0,newQ:false,drive:{n:0,y:30}});Game.mine=F.mine=0;F.reset0();F.setup(play||F.autoPlay());for(let k=0;k<99&&!F.ready();k++)F.update(1/60)};
const out=()=>{for(let k=0;k<2000&&['live','air'].includes(F.st);k++)F.update(1/60);const r={...F.res};F.st='idle';return r};
boot(1);let sc=[];for(let i=0;i<60;i++){line(i);F.snap();while(F.st==='live'&&F.t0<1.4)F.update(1/60);F.scramble();sc.push(out().y)}console.log('Pro scramble average',avg(sc).toFixed(1));check(avg(sc)>2&&avg(sc)<11,'a scramble is worth taking');
let toe=0,oob=0;const p=PLAYS.find(p=>p.n==='speedouts');for(let i=0;i<120;i++){line(i,{...p,side:1,gun:true,r:{...p.r,R:BACKS.arrow},run:'inside'});F.snap();while(F.st==='live'&&F.t0<1)F.update(1/60);if(F.st!=='live')continue;const w=F.where(F.wb,1);F.throwIt(w[0],W-.4,false);const r=out();if(r.catchStyle==='toe-tap'){toe++;if(r.oob&&r.k==='pass')oob++}}console.log('toe-tap catches',toe);check(toe>0&&toe===oob,'sideline catches count and stop the clock');
{const G=newGame(0,1);Object.assign(G,{q:4,t:35*G.spp/28,yl:15,dn:4,tg:6});G.sc[1-G.poss]=14;check(fourthCall(G)==='go','no punt when trailing in the last minute')}
const runs=(d,st)=>{boot(d,st);const a=[];for(let i=0;i<150;i++){line(i);F.snap(true);a.push(out().y)}return avg(a)};const r=[runs(1,'arcade'),runs(4,'arcade')];console.log('Arcade yards a carry, Pro and GOAT',r.map(x=>x.toFixed(1)));check(r[0]>r[1]+1.5,'Arcade still gets harder with the level');
console.log('PASS scrambles, sideline catches, late fourth downs and Arcade difficulty');
}`);
// Two habits that used to beat every level: bouncing each run outside with repeated cuts, and throwing deep on each play.
require('./load.cjs')(`{
let seed=31337;Math.random=()=>{seed|=0;seed=seed+0x6D2B79F5|0;let t=Math.imul(seed^seed>>>15,1|seed);t=t+Math.imul(t^t>>>7,61|t)^t;return ((t^t>>>14)>>>0)/4294967296};
const boot=d=>{createLeague(0,1,1);L.mode='franchise';L.phase='reg';L.diff=d;L.seen=20;L.set={...L.set,q:120,style:'realistic',kr:0,rep:0,pu:0,assist:1,sound:0,crowd:0}};
let G;const line=i=>{if(i%15===0){F.stop();F.reset0();const a=1+i/15%30;G=newGame(0,a,{Q:120,spp:11,play:true});G.my=0;G.first=0;Game.bound=true;Game.start({h:0,a},G);document.querySelector('#modal').hidden=true}Object.assign(G,{poss:0,yl:30,dn:1,tg:10,q:1,t:300,phase:'play',over:false,toss:0,newQ:false,drive:{n:0,y:30}});Game.mine=F.mine=0;F.reset0();F.setup(F.autoPlay());for(let k=0;k<99&&!F.ready();k++)F.update(1/60)};
const live=()=>['live','air'].includes(F.st),end=()=>{const r={...F.res};F.note(r.k==='run'?'r':(r.air??0)>=15?'d':'s');F.st='idle';return r};
const run=(d,bounce)=>{boot(d);const a=[];for(let i=0;i<150;i++){line(i);F.snap(true);let side=0;for(let k=0;k<2000&&live();k++){F.update(1/60);if(bounce&&k%5===0&&F.canMove()){const c=F.carrier;if(!side)side=c.y<MID?-1:1;if((side<0?c.y:W-c.y)>4)F.swipe(side)}}a.push(end().y)}return avg(a)};
const deep=d=>{boot(d);let y=0,c=0,n=0;for(let i=0;i<150;i++){line(i);for(const e of [F.wa,F.wb])e.route=F.routePts(e,[[13,0]]);F.snap();for(let k=0;k<3000&&live();k++){F.update(1/60);if(F.st==='live'&&F.passing&&F.carrier===F.qb&&!F.scram&&F.t0>2){const gap=e=>Math.min(...F.def.filter(q=>!q.rush).map(q=>F.dist(q,e))),e=gap(F.wa)>gap(F.wb)?F.wa:F.wb;let T=1.5,w;for(let j=0;j<4;j++){w=F.where(e,T);T=F.airTime(Math.hypot(w[0]-F.qb.x,w[1]-F.qb.y))}F.throwIt(w[0],w[1],false)}}const r=end();n++;if(r.k==='pass'){c++;y+=r.y}}return [y/n,c/n]};
const rows=[0,1,2,4].map(d=>[DIFF[d].n,run(d,true),...deep(d)]);console.log('every run bounced outside, every play thrown deep: yards a play, completions',rows.map(r=>r[0]+' '+r[1].toFixed(1)+' '+r[2].toFixed(1)+' '+Math.round(r[3]*100)+'%').join('   '));
const cap={Rookie:[13,18],Pro:[9.5,10],'All-Pro':[6,9],GOAT:[5,9]};for(const [n,b,y] of rows){check(b<cap[n][0],n+': bouncing every run outside pays too much '+b);check(y<cap[n][1],n+': throwing deep every play pays too much '+y)}
// an open checkdown thrown a bit ahead is caught on the run, and good hands turn more of the bigger leads into yards
const led=(hands,lead)=>{seed=31337;boot(1);let n=0,dive=0,yards=0;for(let i=0;i<120;i++){line(i);{const S=G.tm[0];S.e0||=S.e;S.e=(p,a)=>a==='hnd'?hands:a==='acc'?7.4:S.e0(p,a)}F.snap();for(let k=0;k<2000&&live();k++){F.update(1/60);if(F.st==='live'&&F.passing&&F.carrier===F.qb&&F.t0>.9){let T=.6,w;const e=F.rb;for(let j=0;j<4;j++){w=F.where(e,T);T=F.airTime(Math.hypot(w[0]-F.qb.x,w[1]-F.qb.y))}const u=F.where(e,T-.1),h=Math.hypot(w[0]-u[0],w[1]-u[1])||1;F.throwIt(w[0]+(w[0]-u[0])/h*lead,w[1]+(w[1]-u[1])/h*lead,false)}}n++;if(F.ball?.lay)dive++;const r=end();if(r.k==='pass')yards+=r.y}return {dive:dive/n,y:yards/n}};
{const a=led(6.5,2),b=led(4,3),c=led(9,3);console.log('checkdown led 2 yards: dives',Math.round(a.dive*100)+'%','; led 3 yards, hands 4 and 9:',b.y.toFixed(1),c.y.toFixed(1),'yards');check(a.dive<.06,'needless dives on open checkdowns '+a.dive);check(c.y>b.y+1,'better hands get more after a led throw')}
// the habits are remembered, and they fade once you mix it up
{boot(1);line(0);for(let i=0;i<8;i++)F.note('d');check(F.deepHab()>.9,'deep habit noticed');for(let i=0;i<8;i++)F.note(i%2?'r':'s');check(F.deepHab()<.1,'deep habit forgotten')}
console.log('PASS outside runs and deep throws are not automatic');
}`);
// Quarterback accuracy: the same throws at the same open men, by ratings of 4.5, 7.4 (an average starter) and 9.5.
require('./load.cjs')(`{
let seed=2468;Math.random=()=>{seed|=0;seed=seed+0x6D2B79F5|0;let t=Math.imul(seed^seed>>>15,1|seed);t=t+Math.imul(t^t>>>7,61|t)^t;return ((t^t>>>14)>>>0)/4294967296};
const boot=d=>{seed=2468;createLeague(0,1,1);L.mode='franchise';L.phase='reg';L.diff=d;L.seen=20;L.set={...L.set,q:120,style:'realistic',kr:0,rep:0,pu:0,assist:1,sound:0,crowd:0}};
let G;const line=(i,acc)=>{if(i%15===0){F.stop();F.reset0();const a=1+i/15%30;G=newGame(0,a,{Q:120,spp:11,play:true});G.my=0;G.first=0;Game.bound=true;Game.start({h:0,a},G);document.querySelector('#modal').hidden=true}{const S=G.tm[0];S.e0||=S.e;S.e=(p,a)=>p===S.lu.QB[0]&&a==='acc'?acc:p===S.lu.QB[0]&&a==='poi'?6.5:S.e0(p,a)}Object.assign(G,{poss:0,yl:30,dn:1,tg:10,q:1,t:300,phase:'play',over:false,toss:0,newQ:false,drive:{n:0,y:30}});G.defHab=null;Game.mine=F.mine=0;F.reset0();F.setup(F.autoPlay());for(let k=0;k<99&&!F.ready();k++)F.update(1/60)};
const live=()=>['live','air'].includes(F.st);
const pass=(d,acc)=>{boot(d);let n=0,c=0,y=0,off=0;for(let i=0;i<220;i++){line(i,acc);F.snap();let thrown=0;for(let k=0;k<3000&&live();k++){F.update(1/60);if(F.st==='live'&&F.passing&&F.carrier===F.qb&&!F.scram&&F.t0>1.3){let best=null,gap=-1;for(const e of F.elig){let T=1,w;for(let j=0;j<4;j++){w=F.where(e,T);T=F.airTime(Math.hypot(w[0]-F.qb.x,w[1]-F.qb.y))}const s=Math.min(...F.def.filter(q=>!q.rush).map(q=>Math.hypot(q.x-w[0],q.y-w[1])));if(s>gap&&w[0]>F.los+2&&w[1]>1&&w[1]<W-1){gap=s;best=w}}if(!best)break;F.throwIt(best[0],best[1],false);thrown=1;off+=Math.hypot(F.ball.tx-best[0],F.ball.ty-best[1])}}if(thrown){n++;if(F.res.k==='pass'){c++;y+=F.res.y}}F.st='idle'}return {off:off/n,c:c/n,y:y/n}};
for(const d of [1,4]){const r=[4.5,7.4,9.5].map(a=>pass(d,a));console.log(DIFF[d].n+' by accuracy 4.5 / 7.4 / 9.5: yards off target',r.map(x=>x.off.toFixed(1)).join(' / '),' completions',r.map(x=>Math.round(x.c*100)+'%').join(' / '),' yards a throw',r.map(x=>x.y.toFixed(1)).join(' / '));check(r[0].off>r[1].off*1.6&&r[1].off>r[2].off*1.15,'accuracy moves where the ball lands');check(r[2].c>r[0].c*(d===1?1.3:1.2),'accuracy decides completions '+r[0].c+' '+r[2].c);check(r[2].y>r[0].y*1.4,'accuracy decides yards')}
console.log('PASS quarterback accuracy');
}`);
