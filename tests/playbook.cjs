// The premade plays: every one is well formed, belongs to an offense, lines up legally in its formation, and none pays better than the old ones.
require('./load.cjs')(`{
let seed=1357;Math.random=()=>{seed|=0;seed=seed+0x6D2B79F5|0;let t=Math.imul(seed^seed>>>15,1|seed);t=t+Math.imul(t^t>>>7,61|t)^t;return ((t^t>>>14)>>>0)/4294967296};
const names=PLAYS.map(p=>p.n),FIRST=names.indexOf('slantflat');check(new Set(names).size===names.length&&names.length>=45,'45 different plays, got '+names.length);
for(const [s,B] of Object.entries(PLAYBOOK)){for(const n of Object.keys(B.plays))check(names.includes(n),s+' calls a play that does not exist: '+n);for(const r of Object.keys(B.runs))check(RUNS[r],s+' calls a run that does not exist: '+r);check(Object.keys(B.plays).length>=18,s+' has enough plays')}
for(const p of PLAYS){check(Object.values(PLAYBOOK).some(B=>B.plays[p.n]),p.n+' belongs to an offense');check(!p.f||FORMATIONS[p.f],p.n+' formation');check(p.b.length&&p.b.every(b=>BACKS[b]),p.n+' back routes');
 for(const k of 'NFSE'){let [x,y]=[0,0];for(const [i,[a,b]] of p.r[k].entries()){const slant=a!==x&&b!==y;check(!slant||i===1&&p.r[k].length===2,p.n+' '+k+' turns 90 degrees');x=a;y=b}}
 check(Object.values(p.r).some(r=>r[0][0]<=8&&r.length>1),p.n+' has a short throw')}
const boot=d=>{createLeague(0,1,1);L.mode='franchise';L.phase='reg';L.diff=d;L.seen=20;L.set={...L.set,q:120,style:'realistic',kr:0,rep:0,pu:0,assist:1,sound:0,crowd:0}};
let G,ln=0;const line=play=>{if(ln++%15===0||!G){F.stop();F.reset0();const a=1+(ln/15|0)%30;G=newGame(0,a,{Q:120,spp:11,play:true});G.my=0;G.first=0;Game.bound=true;Game.start({h:0,a},G);document.querySelector('#modal').hidden=true}Object.assign(G,{poss:0,yl:30,dn:1,tg:10,q:1,t:300,phase:'play',over:false,toss:0,newQ:false,drive:{n:0,y:30}});G.defHab=null;G.jmpSides=null;Game.mine=F.mine=0;F.reset0();F.setup(play||F.autoPlay());for(let k=0;k<99&&!F.ready();k++)F.update(1/60)};
const call=(p,side,run='inside')=>({...p,r:{...p.r,R:BACKS[pick(p.b)]},run,gun:chance(.7),side:side||(chance(.5)?1:-1)});
boot(1);
// every play from both sides, against many calls
for(const p of PLAYS)for(const side of [1,-1])for(let i=0;i<4;i++){line(call(p,side));check(F.ents.length===22&&F.def.length===11&&F.def.every(e=>e.rush||e.man||e.zone),p.n+': 11 men with jobs');check(F.ents.every(e=>e.y>=.8&&e.y<=W-.8&&Number.isFinite(e.x)),p.n+': on the field');
 const trips=F.ws.y>MID===F.te.y>MID;check(trips===(p.f==='trips'),p.n+': slot man on the right side');const wide=F.elig.filter(e=>e!==F.rb);for(const a of wide)for(const b of wide)check(a===b||Math.abs(a.y-b.y)>2.4,p.n+': nobody stands on a teammate')}
// a new play before the snap keeps everyone where he stands
for(const f of [undefined,'trips','tight'])for(let i=0;i<12;i++){line(call(pick(PLAYS.filter(p=>p.f===f&&!p.split))));G.used={};const at=F.ents.map(e=>e.y),n=F.play.n;if(!F.changePlay())continue;check(F.play.n!==n,'a different play');check((F.play.f||undefined)===f,'the same formation');check(at.every((y,j)=>y===F.ents[j].y),'nobody moves')}
// each run goes where its line points
for(const run of Object.keys(RUNS))for(const side of [1,-1]){line(call(pick(PLAYS),side,run));const end=F.rb.run.at(-1)[1],want=clamp(MID+side*2.7+side*RUNS[run].at(-1)[1],2.6,W-2.6);check(Math.abs(end-want)<.01,run+' aims at its gap');F.snap(true);for(let k=0;k<200&&!F.handed;k++)F.update(1/60);check(F.carrier===F.rb,run+' is handed off');F.st='idle'}
// every offense really uses its book
for(const s of Object.keys(PLAYBOOK)){line();G.tm[0].c={...G.tm[0].c,os:s};const seen=new Set(),runs=new Set();for(let i=0;i<300;i++){const p=F.autoPlay();seen.add(p.n);runs.add(p.run);check(PLAYBOOK[s].plays[p.n],s+' only calls its own plays')}console.log(s.padEnd(11),seen.size,'plays,',runs.size,'runs, new',[...seen].filter(n=>names.indexOf(n)>=FIRST).length);check(seen.size>=17,s+' variety')}
// the same read on old and new plays, in turn against the same teams: throw to the most open man
const read=(d,N)=>{const Y=[0,0],n=[0,0];for(let i=0;i<N;i++){if(i%300===0){boot(d);G=null;ln=0}const w=i%2,list=w?PLAYS.slice(FIRST):PLAYS.slice(0,FIRST);line(call(list[(i>>1)%list.length]));F.snap();let th=0;for(let k=0;k<3000&&['live','air'].includes(F.st);k++){F.update(1/60);if(!th&&F.st==='live'&&F.passing&&F.carrier===F.qb&&F.t0>1.3){let best=null,gap=-1;for(const e of F.elig){let T=1,w;for(let j=0;j<4;j++){w=F.where(e,T);T=F.airTime(Math.hypot(w[0]-F.qb.x,w[1]-F.qb.y))}const s=Math.min(...F.def.filter(q=>!q.rush).map(q=>Math.hypot(q.x-w[0],q.y-w[1])));if(s>gap&&w[0]>F.los+2&&w[1]>1&&w[1]<W-1){gap=s;best=w}}if(!best)break;F.throwIt(best[0],best[1],false);th=1}}if(th){n[w]++;Y[w]+=F.res.k==='int'?-25:F.res.y||0}F.st='idle'}return [Y[0]/n[0],Y[1]/n[1]]};
for(const d of [1,4]){const [a,b]=read(d,1500);console.log(DIFF[d].n+' yards a throw (a pick costs 25), old plays and new',a.toFixed(1),b.toFixed(1));check(b<a+1.8&&b>a-2.5,'new plays are neither a cheat code nor useless')}
console.log('PASS premade playbook,',names.length,'plays');
}`);
