// Plays real offensive snaps through the original pointer and keyboard handlers,
// with the actual frame loop and native canvas rendering. No browser required.
require('./load.cjs')(`
const {createCanvas,GlobalFonts}=require('@napi-rs/canvas'),fs=require('fs'),path=require('path');
GlobalFonts.registerFromPath(path.resolve('fonts/jersey-15-400.woff2'),'Jersey 15');
let seed=281330;Math.random=()=>{seed|=0;seed=seed+0x6D2B79F5|0;let t=Math.imul(seed^seed>>>15,1|seed);t=t+Math.imul(t^t>>>7,61|t)^t;return ((t^t>>>14)>>>0)/4294967296};
const globalHandlers={},nodes={},makeNode=()=>({...elem,style:{setProperty(){}},hidden:true,children:[],classList:{add(){},remove(){},toggle(){},contains:()=>false},getBoundingClientRect(){return {left:0,top:0,width:980,height:560}},addEventListener(k,f){(this.handlers[k]||=[]).push(f)},handlers:{},insertAdjacentHTML(){},focus(){},setPointerCapture(){}});
const cv=createCanvas(980,560);cv.getBoundingClientRect=()=>({left:0,top:0,width:980,height:560});cv.addEventListener=()=>{};nodes['#cv']=cv;
document.querySelector=s=>/data-required/.test(s)?null:(nodes[s]||=(makeNode()));document.getElementById=s=>document.querySelector('#'+s);
document.createElement=t=>t==='canvas'?createCanvas(1,1):makeNode();document.activeElement=null;window.focus=()=>{};addEventListener=(k,f)=>(globalHandlers[k]||=[]).push(f);
innerWidth=1120;innerHeight=700;Menus.fitHome=()=>{};for(const k of Object.keys(ART))delete ART[k];
const pointer=(kind,x,y)=>{for(const f of nodes['#game'].handlers[kind]||[])f({pointerId:1,button:0,target:{closest:()=>null},clientX:x,clientY:y,preventDefault(){}})};
const key=(kind,k)=>{for(const f of globalHandlers[kind]||[])f({key:k,preventDefault(){}})};
const click=(x,y)=>{pointer('pointerdown',x,y);pointer('pointerup',x,y)};
const frames=(t,draw=false)=>{for(let i=0;i<Math.ceil(t/.025);i++){F.update(.025);if(draw&&i%9===0)F.draw();}};
const safe=()=>{check(F.ents.every(e=>[e.x,e.y,e.vx,e.vy].every(Number.isFinite)), 'nonfinite field coordinates');if(F.ball)check([F.ball.x,F.ball.y,F.ball.tx,F.ball.ty,F.ball.t].every(Number.isFinite),'nonfinite ball');};
const books=new Set();const report={passes:0,deep:0,completions:0,deepCompletions:0,misses:{},runs:0,scrambles:0,swipes:0,sacks:0,plays:0,games:0,calls:{}};
function boot(league,style='realistic',real=false){
 if(league==='college')collegeCreate(0,1,[0,1]);else {createLeague(0,1,1);if(real)r23RealRoster();}
 L.mode=league==='college'?'college':'franchise';L.phase='reg';L.set={...L.set,q:120,style,kr:0,rep:0,pu:0,assist:1,sound:0,crowd:0};POL.prefs.reduced=1;L.set.thrown=1;L.seen=20;R23.ex={L:null,id:0,slot:null};Game.bound=false;document.querySelector('#game').handlers={};Object.keys(globalHandlers).forEach(k=>delete globalHandlers[k]);Game.G=null;F.stop();F.reset0();const G=newGame(0,1,{Q:120,spp:11,play:true});G.poss=G.my=0;G.first=0;G.drive.kr=0;Game.start({h:0,a:1},G);document.querySelector('#modal').hidden=true;return G;
}
function lineupPlay(G,yl=35,dn=1,tg=10,which='verticals'){
 Object.assign(G,{poss:0,yl,dn,tg,over:false,phase:'play',q:1,t:120,ht:0,toss:0,running:false,newQ:false,drive:{n:0,y:yl},to:[3,3]});
 Game.mine=F.mine=0;F.reset0();const p=PLAYS.find(p=>p.n===which)||PLAYS[0];F.setup({...p,side:1,gun:true,r:{...p.r,R:BACKS.arrow},run:'inside'},false);frames(.4,true);check(F.ready(),'ready frame reached');
}
function drag(x,y,dx,dy){pointer('pointerdown',x,y);pointer('pointermove',x+dx,y+dy);pointer('pointerup',x+dx,y+dy)}
function releaseAimed(e){
 // Use the existing pull/release input; compute the drag producing a lead target on this receiver.
 let target=[e.x+e.vx*.55,e.y+e.vy*.55];for(let j=0;j<8;j++){const T=F.airTime(Math.hypot(target[0]-F.qb.x,target[1]-F.qb.y));target=F.where(e,T);}
 const dx=target[0]-F.qb.x,dy=target[1]-F.qb.y;
 // invert monotonic existing drag scaling, preserving the public gesture.
 const ux=dx*PXX,uy=-dy*PXY,dist=Math.hypot(ux,uy),g=F.sc/clamp(F.sc/1.15,1,1.5),l=dist*g<=209?dist*g/1.9:110+(dist*g-209)/4.15;
 const x=360,y=12;drag(x,y,ux/dist*l,uy/dist*l);
}
function collect(kind){const r=F.res;if(!r)return;report.plays++;if(r.k==='pass')report.completions++;if(r.k==='inc')report.misses[r.miss||'incomplete']=(report.misses[r.miss||'incomplete']||0)+1;if(r.k==='sack')report.sacks++;if(kind==='deep'){report.deep++;if(r.k==='pass')report.deepCompletions++;}if(kind==='run')report.runs++;if(kind==='scramble')report.scrambles++;}
function finishLive(kind){
 let k=0;while(['live','air'].includes(F.st)&&k++<650){F.update(.02);if(k%25===0){F.draw();safe();}if(F.st==='live'&&F.carrier&&F.carrier!==F.qb&&k%55===0){drag(360,12,0,k%110?38:-38);report.swipes++}}
 check(F.st==='dead','actual snap ended at whistle: '+F.st);safe();collect(kind);F.draw();const result={...F.res};const msg=F.msg?.t; if(process.env.V3_IMAGE_DIR&&kind==='deep'&&result.k==='pass'&&!fs.existsSync(path.join(process.env.V3_IMAGE_DIR,'tt301-catch.png')))fs.writeFileSync(path.join(process.env.V3_IMAGE_DIR,'tt301-catch.png'),cv.toBuffer('image/png'));
 frames(2.8);return {result,msg};
}
let G=boot('nfl');
lineupPlay(G);
// Go route forecast and real running must stay in the same lane, beyond the old 15-yard turn point.
const go=F.wa,predict=F.where(go,4.2);check(predict[0]>F.los+23&&Math.abs(predict[1]-go.y)<.08,'go route prediction continues downfield');
const test={...go};for(let i=0;i<420;i++)F.rail(test,.01);check(test.x>F.los+23&&Math.abs(test.y-go.y)<.08,'actual vertical route continues past old cap');
const z=(F.c272Zoom||1);pointer('pointerdown',360,12);frames(.7);pointer('pointermove',760,12);frames(.4,true);check(F.aim?.on&&F.c272Zoom<z,'deep aiming camera zooms out');pointer('pointercancel',760,12);if(F.st==='live'){releaseAimed(F.wa);finishLive('deep')}
// Test every call shape repeatedly, including blitz, run fronts and late prevent. No rating boosts.
for(const scenario of [{dn:1,tg:10,yl:25},{dn:3,tg:1,yl:48},{dn:3,tg:14,yl:25},{dn:2,tg:6,yl:94}]){
 for(let i=0;i<40;i++){lineupPlay(G,scenario.yl,scenario.dn,scenario.tg);const c=F.covn;books.add(F.defCall.book);report.calls[c]=(report.calls[c]||0)+1;check(F.def.length===11&&F.ents.length===22,'11 on 11');check(F.def.every(e=>e.rush||e.man||e.zone),'every defender has assignment');check(F.def.filter(e=>e.rush).length>=3,'rush responsibility');}
}
check(Object.keys(report.calls).length>=6,'mixed defensive play calls');check(books.size>=14,'distinct live defensive playbook calls '+[...books]);console.log('LIVE PLAYBOOK',books.size,[...books].sort());
// 3 league/roster setups, both styles and all three main control families.
for(const [league,style,real] of [['nfl','realistic',false],['nfl','realistic',true],['college','realistic',false],['nfl','arcade',false],['college','arcade',false]]){
 G=boot(league,style,real);
 for(let i=0;i<32;i++){
  const kind=['short','deep','run','scramble'][i%4];lineupPlay(G,20+(i%7)*7,1+(i%3),i%2?6:10,kind==='deep'?'verticals':'slants');
  if(kind==='run'){
    // tap the blue circle via the real pointer handler
    F.draw();const bx=F.sx(F.rb.x)*F.sc,by=(F.sy(F.rb.y)-8)*F.sc;click(bx,by);check(F.st==='live'&&!F.passing,'blue circle snaps and hands off');
  } else if(kind==='scramble'){
    // backward throw command must still go into scramble.
    drag(450,12,-180,0);check(F.st==='live'&&F.scram,'backward release scrambles');
    frames(.3);drag(360,12,0,40);frames(.32);drag(360,12,0,-40);report.swipes+=2;
  }else{
    pointer('pointerdown',360,12);check(F.st==='live','pointer snaps the ball');pointer('pointerup',360,12);frames(kind==='deep'?1.45:.52,true);
    if(F.st==='live'){const e=kind==='deep'?F.elig.filter(e=>e.r==='A'||e.r==='B').sort((a,b)=>Math.abs(F.where(a,.85)[1]-MID)-Math.abs(F.where(b,.85)[1]-MID))[0]:F.elig.slice().sort((a,b)=>F.where(a,.6)[0]-F.where(b,.6)[0])[0];releaseAimed(e);report.passes++;}
  }
  finishLive(kind);
 }
 console.log('LIVE',league,real?'real roster':style,'32 real field snaps',JSON.stringify(report));
}
// Hold the actual snapped ball without releasing to verify live pressure gets home.
G=boot('nfl','realistic',true);
for(let i=0;i<8;i++){lineupPlay(G,40,3,12);pointer('pointerdown',360,12);pointer('pointerup',360,12);const {result}=finishLive('hold');check(result.k==='sack'||result.strip,'held pass ends in sack');}
check(report.sacks>=5,'live defensive pressure');
console.log('LIVE PRESSURE',report.sacks,'sacks after holding ball');
// Finish four complete short exhibitions, with actual player-controlled possessions and simulated opposition.
for(const [league,style] of [['nfl','realistic'],['college','realistic'],['nfl','arcade'],['college','arcade']]){
 G=boot(league,style);Game.next();let n=0,live=0;
 while(!G.over&&n++<400){
  if(G.ht){Game.act.half();continue}if(G.toss){Game.act.toss1();continue}
  if(G.poss!==Game.mine){simStep(G);if(G.over||G.poss===Game.mine||G.newQ)Game.next();continue}
  if(G.phase==='pat'){if(F.st!=='idle')Game.pat();Game.act.simxp();continue}
  if(F.st==='kick'){frames(2);F.kickTap();frames(1);F.kickTap();frames(3.2);continue}
  if(G.dn===4&&F.st!=='pre'){if(G.yl>=75)Game.act.simfg();else if(fgProb(G.tm[G.poss],fgDist(G))>.58)Game.act.fg();else if(G.tg<3)Game.act.go4();else Game.act.punt();continue}
  if(F.st!=='pre'){Game.line();continue}
  frames(.4);if(!F.ready())continue;
  if(live++%3===0){F.draw();click(F.sx(F.rb.x)*F.sc,(F.sy(F.rb.y)-8)*F.sc);}
  else {pointer('pointerdown',360,12);pointer('pointerup',360,12);frames(.58);if(F.st==='live')releaseAimed(F.elig[1]);}
  finishLive('game');
 }
 check(G.over&&n<400&&G.sc.every(Number.isFinite),'complete live game');
 Game.end();check(UI.box&&UI.box.sc.every(Number.isFinite),'final box score rendered');report.games++;console.log('FINAL LIVE GAME',league,style,G.sc,'human-controlled snaps',live,'total snaps',G.plays);
}
check(v3ValidClip(V3.lastClip),'actual live play produces valid tactical replay');const cr=v3StoreClip(V3.lastClip);check(cr==='Highlight saved.'&&v3Clips().some(c=>c.id===V3.lastClip.id),'actual clip saved');{const o=hlStage(V3.lastClip,cv);hlDraw(o,0);hlDraw(o,o.len)}console.log('PASS live highlight capture, storage and canvas playback');
check(report.runs>=30&&report.scrambles>=30&&report.passes>=55&&report.deepCompletions>0&&report.completions>20,'meaningful live snap sample');
if(process.env.V3_IMAGE_DIR)fs.writeFileSync(path.join(process.env.V3_IMAGE_DIR,'tt301-live.png'),cv.toBuffer('image/png'));
console.log('PASS gameplay through actual pointer handlers, frame loop, canvas renderer, direct snap + pass + run + scramble, full games',JSON.stringify(report));
// 3.0.3 direct boundary, timeout, field-goal trajectory and outcome regression.
G=boot('nfl','realistic',true);lineupPlay(G,68,1,10,'verticals');
pointer('pointerdown',360,12);pointer('pointerup',360,12);frames(.35);
check(F.st==='live','snap for boundary test');F.aim={on:true,dx:500,dy:-500};F.aimMove();check(F.aim.x<=120&&F.aim.y>=0,'aim bounded');F.throwIt(500,-500,false);check(F.ball.tx>=0&&F.ball.tx<=120&&F.ball.ty>=0&&F.ball.ty<=W,'throw endpoint stays inside field');finishLive('boundary');
lineupPlay(G,40,1,10,'slants');F.draw();click(F.sx(F.rb.x)*F.sc,(F.sy(F.rb.y)-8)*F.sc);frames(.45);if(!F.carrier||F.carrier===F.qb)frames(.6);check(F.carrier===F.rb,'handoff carrier');F.dead('tackle',F.def[0]);const to=G.to[0];check(nodes['#pre'].innerHTML.includes('timeout'),'post-play timeout visible');Game.act.timeout();check(F.ttTimeout,'post-play timeout queued');F.finish();check(G.to[0]===to-1&&!G.ro,'post-play timeout deducted once; no runoff');
for(const [a,good] of [[0,true],[-35,false],[35,false]]){lineupPlay(G,70,4,6);F.kick('fg');Object.assign(F.K,{ph:1,t:1,p:1,a,wind:0,acc:10,rng:80});F.kickTap();check(F.K.good===good,'direction determines kick result');if(a)check(Math.sign(F.K.off)===Math.sign(a),'directional flight');F.K.t=F.K.dur+KICK_T+.1;F.kickUpdate(0);F.draw();check(F.msg.t===(good?"It's good!":F.K.off>0?'Wide left!':'Wide right!') /* js/kickcam.js: above 0 is the kicker's left */,'correct directional kick presentation')}
console.log('PASS 3.0.3 boundary, post-play timeout, and three directional kick animations');

`);
