// Fourth down calls: situations with a known right answer, and the coach against the one before 3.2. Run: node tests/fourth.cjs
require('./load.cjs')(`{
let seed=4;Math.random=()=>{seed|=0;seed=seed+0x6D2B79F5|0;let t=Math.imul(seed^seed>>>15,1|seed);t=t+Math.imul(t^t>>>7,61|t)^t;return ((t^t>>>14)>>>0)/4294967296};
createLeague(0,1,1);L.mode='franchise';L.phase='reg';L.diff=1;
// t is in seconds of a full-length game. Every case is asked with 3 minute quarters and with a full game.
const game=(o,full)=>{seed=11;const G=newGame(5,20,full?{}:{Q:180,spp:11});G.my=-1;G.poss=G.first=0;G.tm[0].adv=0;const s={q:1,t:300,dn:4,tg:1,yl:50,phase:'play',to:[2,2],...o};s.t*=G.spp/28;return Object.assign(G,s)};
const want=(what,o,...ok)=>{for(const full of [0,1]){const G=game(o,full),r=fourthAdvice(G);check(ok.includes(r),what+(full?' (full game)':' (short quarters)')+': '+r+' '+JSON.stringify(fourthOdds(G)));for(let i=0;i<20;i++){const c=fourthCall(G);check(['go','fg','punt'].includes(c),'call '+c)}}};
want('4th and 4 from your own 30, tied early',{yl:30,tg:4},'punt');
want('4th and 1 from your own 10, tied early',{yl:10},'punt');
want('4th and 3 from your own 20, ahead late',{yl:20,tg:3,q:4,sc:[14,10]},'punt');
want('4th and 15 at midfield, tied early',{tg:15},'punt');
want('4th and 1 at midfield, tied early',{},'go4');
want('4th and 1 at their 2, tied early',{yl:98},'go4');
want('4th and 9 at their 20, tied early',{yl:80,tg:9},'fg');
want('4th and 12 from your own 20, down 7 with a minute left',{yl:20,tg:12,q:4,t:60,sc:[7,14]},'go4');
want('4th and 8 at midfield, down 3 with 1:30 left',{tg:8,q:4,t:90,sc:[10,13]},'go4');
want('4th and 8 at their 20, down 3 with 1:00 left',{yl:80,tg:8,q:4,t:60,sc:[10,13]},'fg');
want('4th and 8 at their 20, down 5 with 1:00 left',{yl:80,tg:8,q:4,t:60,sc:[10,15]},'go4');
want('4th and 5 at their 20, tied with 10 seconds left',{yl:80,tg:5,q:4,t:10,sc:[10,10]},'fg');
want('4th and 2 from your own 40, up 3 with 1:00 left',{yl:40,tg:2,q:4,t:60,sc:[13,10]},'punt');
want('4th and 1 at their 25, up 21 late',{yl:75,q:4,t:200,sc:[24,3]},'fg');
want('4th and 6 at midfield, down 14 with 5 minutes left',{tg:6,q:4,sc:[0,14]},'go4');
want('4th and 3 at their 25, last seconds of the half',{yl:75,tg:3,q:2,t:8},'fg');
want('4th and 12 at midfield, down 3 with 6 minutes left',{tg:12,q:4,t:360,sc:[10,13]},'punt');
want('overtime, down 3 with the only answer, 4th and 9 at midfield',{tg:9,q:5,t:200,otp:1,sc:[0,3]},'go4');
want('overtime, down 7 with the only answer, 4th and goal at their 9',{yl:91,tg:9,q:5,t:200,otp:1,sc:[0,7]},'go4');
want('overtime, next score wins, 4th and 2 at their 15',{yl:85,tg:2,q:5,t:200,otp:2,po:true},'fg');
// Every spot, distance, score and clock gives a usable answer, and more yards to go never turn a punt into a gamble.
let n=0;for(const q of [1,2,3,4,5])for(const t of [2,40,130,400])for(const d of [-30,-9,-4,-1,0,2,8,40])for(let yl=2;yl<99;yl+=8){let was='go4';for(const tg of [1,3,6,10,18]){if(yl+tg>100)continue;for(const otp of q>4?[0,1,2]:[0]){const G=game({q,t,yl,tg,otp,sc:d<0?[0,-d]:[d,0]}),o=fourthOdds(G);n++;for(const v of [o.go,o.punt,o.fg??0])check(v>=-1e-6&&v<=1+1e-6,'odds '+JSON.stringify([q,t,d,yl,tg,o]));const r=fourthAdvice(G);check(!(yl>=75&&r==='punt'),'no punts from close');if(!otp&&t>40){check(!(r==='go4'&&was==='punt'),'longer but bolder '+JSON.stringify([q,t,d,yl,tg]));was=r}}}}
let t=Date.now();FOURTH_TABS.clear();fourthAdvice(game({}));t=Date.now()-t;check(t<900,'tables are quick to build '+t);
// Against a coach who only looks at yards to go, on equal teams.
const smart=fourthCall;let me2=0,W=0,go=0,all=0;const N=2500;fourthCall=G=>{if(G.poss===me2){const c=smart(G);all++;if(c==='go')go++;return c}return G.yl>=62?(G.tg<=1.5?'go':'fg'):G.tg<=1.5&&G.yl>45?'go':'punt'};
for(let i=0;i<N;i++){me2=i&1;const h=ri(0,31),G=newGame(h,(h+1+ri(0,29))%32,{Q:180,spp:11});G.my=-1;G.lv=0;G.tm[1]=side(h,0,0);G.tm[0].adv=G.tm[1].adv=0;simOut(G);const x=G.sc[me2]-G.sc[1-me2];W+=x>0?1:x?0:.5}
console.log(n+' situations; tables '+t+' ms; wins '+(W/N*100).toFixed(1)+'% against a coach who only looks at yards to go; goes for it on '+(go/all*100).toFixed(0)+'% of fourth downs');
check(W/N>.515,'better than looking at yards to go '+W/N);check(go/all>.12&&go/all<.35,'how often '+go/all);
console.log('PASS fourth down calls');
}`);
