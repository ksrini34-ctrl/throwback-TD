// Weather: the forecast is the weather you get, rain, snow and wind matter on the field and in simulated plays, and a bad-weather game stays playable.
// PART=1 (runs and short throws), 2 (deep throws in the wind) or 3 (simulated games) runs one part, LOOK=1 only prints the numbers.
require('./load.cjs')(`{
let seed=2026;Math.random=()=>{seed|=0;seed=seed+0x6D2B79F5|0;let t=Math.imul(seed^seed>>>15,1|seed);t=t+Math.imul(t^t>>>7,61|t)^t;return ((t^t>>>14)>>>0)/4294967296};
const boot=d=>{createLeague(0,1,1);L.mode='franchise';L.phase='reg';L.diff=d;L.seen=20;L.set={...L.set,q:120,style:'realistic',kr:0,rep:0,pu:0,assist:1,sound:0,crowd:0}};
boot(1);
{const n={};let wind=0,all=0;for(L.week=1;L.week<=17;L.week++)for(let h=0;h<32;h++){const f=wxOf(h,(h+5)%32),G=newGame(h,(h+5)%32);check(f.k===G.wx&&f.w===G.wind,'the forecast is the weather');const k=f.k+(L.week>12&&COLD.includes(T(h).ab)?' late':'');n[k]=(n[k]||0)+1;all++;if(Math.abs(f.w)>=WX_CALM)wind++}console.log('a season of forecasts',JSON.stringify(n),'windy',Math.round(wind/all*100)+'%');check(!n.snow,'snow only late in cold cities');
T(3).dome=1;for(L.week=1;L.week<18;L.week++)check(wxOf(3,4).k==='clear'&&!wxOf(3,4).w,'no weather under a roof');delete T(3).dome;L.week=1}
let G;const line=(i,k,w)=>{if(i%15===0){F.stop();F.reset0();const a=1+i/15%30;G=newGame(0,a,{Q:120,spp:11,play:true});G.my=0;G.first=0;Game.bound=true;Game.start({h:0,a},G);document.querySelector('#modal').hidden=true}G.wx=F.wx=k;G.wind=w;Object.assign(G,{poss:0,yl:30,dn:1,tg:10,q:1,t:300,phase:'play',over:false,toss:0,newQ:false,drive:{n:0,y:30}});Game.mine=F.mine=0;F.reset0();F.setup(F.autoPlay());for(let j=0;j<99&&!F.ready();j++)F.update(1/60)};
const live=()=>['live','air'].includes(F.st),end=()=>{const r={...F.res};F.note(r.k==='run'?'r':(r.air??0)>=15?'d':'s');F.st='idle';return r};
const runs=(k,N=400)=>{let y=0,f=0,s=0;for(let i=0;i<N;i++){line(i,k,0);F.snap(true);let side=1;for(let j=0;j<2000&&live();j++){F.update(1/60);if(j%30===0&&F.canMove()){const was=F.slipAt;F.swipe(side);side=-side;if(F.slipAt!==was)s++}}const r=end();y+=r.y;if(r.k==='fum'||r.loose)f++}return [y/N,f/N,s/N]};
// Deep throws are made with the defense out of the way, to see the wind alone.
// lead: how much of the drift the thrower allows for. deep: wait for the go routes, otherwise the first open man.
const pass=(k,w,deep,lead,N=300)=>{let c=0,y=0,p=0,dr=0;for(let i=0;i<N;i++){line(i,k,w);if(deep)for(const e of [F.wa,F.wb])e.route=F.routePts(e,[[13,0]]);F.snap();if(deep)for(const e of F.def)e.stun=99;for(let j=0;j<3000&&live();j++){F.update(1/60);if(F.st==='live'&&F.passing&&F.carrier===F.qb&&!F.scram&&F.t0>(deep?2:1)){const gap=e=>Math.min(...F.def.filter(q=>!q.rush).map(q=>F.dist(q,e))),e=(deep?[F.wa,F.wb]:F.elig).slice().sort((a,b)=>gap(b)-gap(a))[0];let T=1,t;for(let n=0;n<4;n++){t=F.where(e,T);T=F.airTime(Math.hypot(t[0]-F.qb.x,t[1]-F.qb.y))}const d=Math.hypot(t[0]-F.qb.x,t[1]-F.qb.y);F.throwIt(t[0],t[1]-lead*wxDrift(G,d,F.O.e(F.qb.p,'arm')),false)}}const r=end();if(r.k==='pass'){c++;y+=r.y}if(r.k==='int')p++;if(r.drop)dr++}return [c/N,y/N,p/N,dr/N]};
const f1=a=>a.map((x,i)=>x.toFixed(2)).join(' ');const rows={},part=process.env.PART;
if(!part||part==='1'){for(const k of ['clear','rain','snow']){rows[k]={run:runs(k),short:pass(k,0,false,0)};console.log(k,'| run yards, fumbles, slips',f1(rows[k].run),'| pass caught, yards, picks, drops',f1(rows[k].short))}
if(!process.env.LOOK)for(const k of ['rain','snow']){check(rows[k].run[2]>0,'cuts slip in '+k);check(rows[k].short[0]<rows.clear.short[0]&&rows[k].short[0]>rows.clear.short[0]*.72,k+' passing is harder, not hopeless');check(rows[k].run[0]>rows.clear.run[0]*.7,k+' running still works')}}
if(!part||part==='2'){const blow=(w,lead)=>{const a=pass('clear',w,true,lead,200),b=pass('clear',-w,true,lead,200);return a.map((x,i)=>(x+b[i])/2)},deep={calm:blow(0,0),wind:blow(20,0),allowed:blow(20,1)};console.log('deep caught, yards, picks, drops | calm',f1(deep.calm),'| 20 mph',f1(deep.wind),'| 20 mph, aimed into it',f1(deep.allowed));
if(!process.env.LOOK){check(deep.wind[0]<deep.calm[0],'wind hurts deep throws');check(deep.allowed[0]>deep.wind[0],'aiming into the wind helps')}}
// simulated: both sides lose about the same, so the odds stay the same
if(!part||part==='3'){const sim=(k,w,N=400)=>{let p=0,win=0;for(let i=0;i<N;i++){if(i%64===0){createLeague(0,1,1);L.phase='reg';L.week=1}const g=newGame(i%32,(i+7)%32);g.lv=0;g.wx=k;g.wind=w;simOut(g);p+=g.sc[0]+g.sc[1];if(g.sc[0]>g.sc[1])win++}return [p/N,win/N]};
const pts={};for(const [n,k,w] of [['clear','clear',0],['rain','rain',10],['snow','snow',12],['windy','clear',22]]){pts[n]=sim(k,w);console.log('simulated',n,'points a game, home wins',f1(pts[n]))}
if(!process.env.LOOK)for(const k of ['rain','snow','windy'])check(pts[k][0]<pts.clear[0]&&pts[k][0]>pts.clear[0]*.72,k+' scoring')}
console.log('PASS weather');
}`);
