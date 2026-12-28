require('./load.cjs')(`{
let seed=219743;Math.random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296};
createLeague(1,1,1);let G=newGame(0,1);G.poss=0;G.q=2;G.t=500;G.yl=40;G.dn=1;G.tg=10;const O=G.tm[0],D=G.tm[1],N=1200;
const calls=()=>{let a={box:0,shell:0,blitz:0,spy:0};for(let i=0;i<N;i++){const z=defensiveCall(G,O,D);for(const k in a)a[k]+=+!!z[k]}return a};
const base=calls();G.dn=3;G.tg=1;const short=calls();G.tg=14;const long=calls();G.dn=1;G.tg=10;G.q=4;G.t=70;G.sc=[7,17];const prevent=calls();G.q=2;G.t=500;G.sc=[0,0];for(let i=0;i<15;i++)defNote(G,'r',true);const run=calls();delete G.defHab;for(let i=0;i<15;i++)defNote(G,'d',false);const deep=calls();
console.log({base,short,long,prevent,run,deep});check(short.box>base.box*2,'short-yardage front');check(long.shell>base.shell*1.25,'long-yardage shell');check(prevent.shell>base.shell*1.6&&prevent.blitz<base.blitz*.4,'prevent risk');check(run.box>base.box*2&&run.spy>base.spy,'run & mobile QB recognition');check(deep.shell>base.shell*1.2,'deep threat recognition');G.poss=1;check(!defTendencies(G).strength,'separate offenses');console.log('PASS situational and adaptive defense');
}`);
