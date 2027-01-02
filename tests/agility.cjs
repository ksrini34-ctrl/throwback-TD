// Cuts have weight, and agility decides them: how far, how much speed they cost, how fast he can cut back, and what that is worth on real runs. About 25 s.
require('./load.cjs')(`wxOf = () => ({ k: 'clear', w: 0 });{
let seed=31337;Math.random=()=>{seed|=0;seed=seed+0x6D2B79F5|0;let t=Math.imul(seed^seed>>>15,1|seed);t=t+Math.imul(t^t>>>7,61|t)^t;return ((t^t>>>14)>>>0)/4294967296};
// one runner alone: a cut down the screen at once, then back up as soon as he can
const alone=(ag,two=0,y=20)=>{F.reset(true);L={diff:1,set:{style:'realistic'}};F.G={tut:true};Object.assign(F,{st:'live',pt:1,def:[],qb:null,scram:0,ret:0,gave:0,res:{},D:{soft:0,react:1},moves:0,dust(){}});const e={x:30,y,spd:7.8,ag,sta:7,vx:7.8,vy:0};F.carrier=e;const o={slow:9,jump:0};F.juke(1);
  for(let i=0;i<150;i++){const vy=e.vy;if(two&&!o.back&&i>10){F.juke(-1);if(F.moves>1){o.back=i}}F.runWithBall(e,.01);e.x+=e.vx*.01;e.y+=e.vy*.01;F.pt+=.01;if(!o.back)o.slow=Math.min(o.slow,e.vx);o.jump=Math.max(o.jump,Math.abs(e.vy-vy))}o.x=e.x-30;o.far=e.y-y;o.vy=e.vy;o.y=e.y;return o};
const A=[2,6,10].map(a=>({...alone(a),back:alone(a,1).back}));console.log('agility 2 / 6 / 10: yards sideways',A.map(o=>o.far.toFixed(1)).join(' / '),' cuts back after',A.map(o=>o.back/100).join(' / '),' yards upfield meanwhile',A.map(o=>o.x.toFixed(1)).join(' / '));
for(const i of [1,2])check(A[i].far>A[i-1].far*1.15&&A[i].back<A[i-1].back&&A[i].x>A[i-1].x-.1,'agility decides a cut');
check(A.every(o=>o.jump<=1.31&&o.vy===0),'speed builds up and dies down, and he ends up running straight');check(alone(10,0,W-1.5).y<W-.3,'a cut near the line stays in bounds in practice');F.reset(true);
const boot=()=>{createLeague(0,1,1);L.mode='franchise';L.phase='reg';L.diff=1;L.seen=20;L.set={...L.set,q:120,style:'realistic',kr:0,rep:0,pu:0,assist:1,sound:0,crowd:0}};delete F.dust;F.dust=()=>{};
let G;const line=(i,ag)=>{if(i%15===0){F.stop();F.reset0();const a=1+i/15%30;G=newGame(0,a,{Q:120,spp:11,play:true});G.my=0;G.first=0;const S=G.tm[0],e0=S.e;S.e=(p,k)=>k==='agi'&&S.lu.RB.includes(p)?ag:k==='spd'&&S.lu.RB.includes(p)?7:e0(p,k);Game.bound=true;Game.start({h:0,a},G);document.querySelector('#modal').hidden=true}Object.assign(G,{poss:0,yl:30,dn:1,tg:10,q:1,t:300,phase:'play',over:false,toss:0,newQ:false,drive:{n:0,y:30}});Game.mine=F.mine=0;F.reset0();F.setup(F.autoPlay());for(let k=0;k<99&&!F.ready();k++)F.update(1/60)};
// a sensible player cuts away from the nearest man in front
const runs=ag=>{seed=31337;boot();const a=[];for(let i=0;i<300;i++){line(i,ag);F.snap(true);for(let k=0;k<2000&&['live','air'].includes(F.st);k++){F.update(1/60);if(k%3||!F.canMove())continue;const c=F.carrier,n=F.def.filter(e=>!e.eng&&!(e.stun>0)&&!(e.bite>0)&&e.x>c.x-.3&&F.dist(e,c)<3).sort((p,q)=>F.dist(p,c)-F.dist(q,c))[0];if(n){let s=n.y>c.y?-1:1;if((s<0?c.y:W-c.y)<3)s=-s;F.swipe(s)}}a.push(F.res.y||0);F.note('r');F.st='idle'}return avg(a)};
const r=[3,9.5].map(runs);console.log('Pro yards a carry with agility 3 / 9.5',r.map(x=>x.toFixed(1)).join(' / '));check(r[1]>r[0]+1,'agility is worth yards');
console.log('PASS agility');
}`);
