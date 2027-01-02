const run=require('./load.cjs');run(`
createLeague(0,1,1);L.mode='franchise';const contracts=Object.fromEntries(Object.values(L.pl).map(p=>[p.id,JSON.stringify(p.con)]));r23RealRoster();
check(NFL250.players.length===NFL2026.bios.length&&NFL250.players.filter(Boolean).every(b=>b.head&&b.dob),'photo reference and birth date for every player');check(NFL250.players.filter(b=>b?.seasons?.length).length>=850,'historical stats coverage');
const henry=NFL2026.bios.find(b=>b&&b.team==='BAL'&&b.name==='Henry, Derrick');check(henry.dob==='01/04/1994'&&henry.age===32,'corrected Derrick Henry birth date');
check(NFL2026.bios.filter(Boolean).every(b=>Number.isFinite(nfl250Grade(b))),'all players have a game rating estimate');check(!L.nflDepth,'supplemental depth removed');
for(const p of Object.values(L.pl).filter(p=>p.tid>=0))check(p.con&&(p.ttNFLContract||p.nflRef===undefined),'real-roster contract populated');
for(const t of L.teams){const lu=lineup(t.id),a=Object.values(lu).flat();check(a.length===sum(POS,k=>LIMIT[k])&&new Set(a.map(p=>p.id)).size===a.length-(a.some(p=>p.nflRef===TWO_WAY.ref)?1:0),'full lineup, only the two-way player twice');for(const p of a)check(p.rand||healthy(p)&&!p.nflPractice,'healthy eligible starters')}
const tid=me(),qb=[...roster(tid),...nfl250Extra(tid)].find(p=>p.res&&p.pos==='QB'&&healthy(p)&&!p.nflPractice);check(qb,'backup QB exists');check(nfl250Set(tid,'QB',0,qb.id)&&lineup(tid).QB[0]===qb,'backup playable as starter');check(P(qb.id)===qb,'backup lookup');
L.phase='reg';L.week=1;const g={h:tid,a:3};const G=simOut(newGame(tid,3,{}));bookResult(g,G);check(qb.st.gp>0&&G.box[qb.id],'backup QB sim stats banked');check(nfl250StatsTable(henry).includes('CAREER'),'historic stats table');
check(nflSnapshotScreen().includes('Game-day lineup')&&nflSnapshotScreen().includes('NFL roster & depth chart'),'playable depth screen');check(faceURL(qb).startsWith('https://'),'actual headshot link');
F.G={tut:true};F.st='live';F.pt=1;F.def=[];F.qb=null;F.scram=0;F.dv=null;F.turnA=0;F.hes=null;F.jukeT=0;F.path=0;F.ret=0;F.gave=0;F.burst=0;F.cutT=0;F.res={};F.D={soft:0,react:1};F.moves=0;F.lastJ=-9;F.lastFake=-9;F.lastMove=null;F.lastJDir=0;F.dust=()=>{};const e={x:30,y:20,spd:8,ag:8,sta:7,vx:0,vy:0,sd:0};F.carrier=e;
function testAdvance(seconds){for(let i=0;i<Math.round(seconds/.01);i++){F.runWithBall(e,.01);e.x+=e.vx*.01;e.y+=e.vy*.01;F.pt+=.01}}
L.set.style='realistic';F.keys={u:1};testAdvance(.2);check(e.vx>0&&Math.abs(e.y-20)<.01,'automatic forward, no held steering');
F.juke(-1);check(F.moves===1,'first cut');for(let i=0;i<30;i++)F.juke(-1);check(F.moves===1,'spam ignored');const recovery=F.jukeDur+F.jukeRecovery(-1);testAdvance(recovery+.025);const first=e.y;check(first<19.4,'first lateral cut');check(!F.jukeT,'animation finished');F.juke(-1);check(F.moves===2&&!F.cutSlip,'same direction cut accepted without another tackle fake');testAdvance(F.jukeDur+F.jukeRecovery(1)+.025);check(e.y<first-.6,'second lateral cut');const second=e.y;F.juke(1);check(F.moves===3,'reverse direction cut');testAdvance(.45);check(e.y>second+1&&e.vx>0,'reverse cut resumes forward motion');
check(F.jukeRecovery(1,{ag:9})<F.jukeRecovery(1,{ag:2}),'agility shortens recovery');
function auto(style){L.set.style=style;F.keys={};e.vx=0;e.vy=0;for(let i=0;i<25;i++)F.runWithBall(e,.05);return e.vx}check(auto('arcade')>auto('realistic')*1.1,'arcade faster than realistic');
check(g250StylePanel('realistic').includes('Arcade'),'style controls');
// Exercise the actual pointer binding with a fake canvas and event dispatch.
const events={};elem.getBoundingClientRect=()=>({left:0,top:0,width:600,height:600});elem.addEventListener=(k,h)=>events[k]=h;window.focus=()=>{};SND.init=()=>{};F.rp=null;F.rb=null;F.elig=[];F.sc=1;
const moves=[];F.swipe=d=>moves.push(d);bindField(elem);
function pointer(type,x,y,id=1){events[type]({pointerId:id,button:0,clientX:x,clientY:y,target:{closest:()=>null},preventDefault(){}})}
F.st='live';F.carrier=e;F.qb=null;F.passing=false;F.aim=null;
for(let i=0;i<2;i++){pointer('pointerdown',100,100);pointer('pointermove',100,80);pointer('pointermove',100,40);pointer('pointerup',100,20)}
check(moves.length===2&&moves.every(d=>d===-1),'one cut per swipe, same direction can repeat');
const actions=[];F.qb={x:30,y:20};F.carrier=F.qb;F.passing=true;F.scram=0;F.st='pre';F.snap=()=>{actions.push('snap');F.st='live'};F.maxArm=()=>55;F.throwIt=()=>actions.push('throw');F.scramble=()=>actions.push('scramble');
pointer('pointerdown',100,100);pointer('pointermove',145,100);pointer('pointerup',145,100);
pointer('pointerdown',100,100);pointer('pointermove',55,100);pointer('pointerup',55,100);
check(actions.join(',')==='snap,throw,scramble','pull back to pass and backward aim release to scramble');
console.log('PASS NFL ages, photos, career statistics, actual playable backups, contracts, banking, repeatable lateral cuts, anti-spam, automatic forward running, Arcade pace');
`);
