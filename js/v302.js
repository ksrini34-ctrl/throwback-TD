// v3.0.2: restored mode illustrations, prominent roster source, creation-time QB identity.
// Existing player ratings, contracts, input bindings and game engine are unchanged.
const C302_FACES=[
 ['Classic',0,2,2,0,0,0],['Buzz cut',0,1,1,1,1,0],['Side part',1,9,1,0,0,1],
 ['Curls',1,8,3,0,1,0],['High fade',2,13,0,0,0,1],['Short locs',3,14,0,1,1,0],
 ['Cornrows',3,15,0,0,0,0],['Flat top',2,3,0,0,1,0],['Long hair',0,5,4,0,0,1],
 ['Afro',3,4,0,0,1,1],['Close cut',2,12,1,0,0,0],['Slick back',1,18,2,1,1,0]
];
const c302Num=(v,lo,hi,def)=>v===null||v===undefined||v===''||!Number.isFinite(+v)?def:clamp(Math.round(+v),lo,hi);
function c302Profile(x,kind){
 const def=kind==='college'?205:220,a=x.profile||{};
 return x.profile={face:c302Num(a.face,0,C302_FACES.length-1,0),ht:c302Num(a.ht,68,80,75),wt:c302Num(a.wt,160,280,def)};
}
function c302HLabel(n){return Math.floor(n/12)+" ft "+(n%12)+" in"}
function c302FaceURL(i){const a=C302_FACES[i],id='c302-portrait-'+i;return ART[id]||(ART[id]=portrait({skin:SKIN[a[1]],hair:HAIRC[a[3]],hs:a[2],bs:a[4],nose:a[5],smile:a[6],wide:false,c1:'#3b596e',c2:'#e4bd78',num:12}))}
function c302CreatePanel(kind,x){
 const d=c302Profile(x,kind);
 const ht=Array.from({length:13},(_,i)=>68+i).map(i=>'<option value="'+i+'" '+(i===d.ht?'selected':'')+'>'+c302HLabel(i)+'</option>').join('');
 return polPanel('Appearance & measurements','<div class="c302-measure"><label class="pol-label">Height<select id="c302-height">'+ht+'</select></label><label class="pol-label">Weight (lb)<input id="c302-weight" type="number" inputmode="numeric" min="160" max="280" step="1" value="'+d.wt+'"></label></div><div class="c302-face-label">Choose a face preset</div><div class="c302-faces" role="group" aria-label="Face presets">'+C302_FACES.map((p,i)=>'<button class="c302-face '+(i===d.face?'selected':'')+'" data-a="c302face|'+kind+'|'+i+'" aria-pressed="'+(i===d.face)+'" aria-label="'+esc(p[0])+' face"><img src="'+c302FaceURL(i)+'" alt=""><span>'+esc(p[0])+'</span></button>').join('')+'</div><p class="v2muted">Face is cosmetic. Height and weight are saved as your actual player measurements.</p>','c302-identity');
}
function c302ReadProfile(x,kind){
 if(!x?.profile)return;
 const d=c302Profile(x,kind),h=$('#c302-height'),w=$('#c302-weight');
 if(h?.id==='c302-height')d.ht=c302Num(h.value,68,80,d.ht);
 if(w?.id==='c302-weight')d.wt=c302Num(w.value,160,280,d.wt);
}
{const old=v2CaptureName;v2CaptureName=function(){old();if(UI.v2?.mode==='player'&&UI.v2.step==='build')c302ReadProfile(UI.v2,'nfl')}}
{const old=c271Capture;c271Capture=function(){old();if(UI.c260setup?.career)c302ReadProfile(UI.c260setup,'college')}}
{const old=v2Setup;v2Setup=function(){const html=old(),x=UI.v2;return x?.mode==='player'&&x.step==='build'?html.replace('<main class="v2body">','<main class="v2body">'+c302CreatePanel('nfl',x)):html}}
ACT.c302face=s231Position((kind,i)=>{
 i=Number(i);if(!Number.isInteger(i)||!C302_FACES[i])return;
 const x=kind==='college'?UI.c260setup:kind==='nfl'?UI.v2:null;
 if(L||!x||(kind==='college'?!x.career:x.mode!=='player'||x.step!=='build'))return;
 if(kind==='college')c271Capture();else v2CaptureName();
 c302Profile(x,kind).face=i;
 if(kind==='college')screen(c271Setup);else titleScreen();
});
document.addEventListener('change',e=>{
 if(!['c302-height','c302-weight'].includes(e.target.id))return;
 const x=UI.scr===c271Setup&&UI.c260setup?.career?UI.c260setup:UI.v2?.mode==='player'&&UI.v2.step==='build'?UI.v2:null;
 if(!x)return;const kind=x===UI.c260setup?'college':'nfl';c302ReadProfile(x,kind);
 e.target.value=e.target.id==='c302-height'?x.profile.ht:x.profile.wt;
});
function c302ApplyProfile(p,x,kind){
 if(!p||!x?.profile)return p;
 const d=c302Profile(x,kind),a=C302_FACES[d.face];p.ht=d.ht;p.wt=d.wt;p.sk=a[1];
 p.v3Look={hair:a[2],color:a[3],beard:a[4],nose:a[5],smile:a[6],sleeve:0,visor:0};
 return p;
}
{const old=v2Begin;v2Begin=function(x){const out=old(x);if(x.mode==='player')c302ApplyProfile(v2QB(),x,'nfl');return out}}
{const old=c270StartCareer;c270StartCareer=function(x){const p=old(x);return c302ApplyProfile(p,x,'college')}}
// Real and fictional NFL sources are one-click choices; separately retain saved-team sources.
{const old=r23ExScreen;r23ExScreen=function(){
 const x=UI.r23ex,html=old();if(UI.c271League==='college'||x.src==='college')return html;
 const available=saves().filter(s=>(s.mode||'franchise')==='franchise'&&!s.bad);
 const rows=[['nfl','Real NFL players','Included roster snapshot'],['fiction','Fictional players','Generated players on NFL teams']];
 const controls='<div class="c302-rosters" role="group" aria-label="Exhibition rosters">'+rows.map(([k,n,d])=>'<button class="c302-roster '+(x.src===k?'selected':'')+'" data-a="c302exSource|'+k+'" aria-pressed="'+(x.src===k)+'"><strong>'+n+'</strong><small>'+d+'</small></button>').join('')+'</div>';
 const other=available.length?'<label class="pol-label">Or use a saved franchise<select data-r23-ex="src"><option value="" disabled '+(!available.some(s=>s.k===x.src)?'selected':'')+'>Choose saved franchise</option>'+available.map(s=>'<option value="'+esc(s.k)+'" '+(s.k===x.src?'selected':'')+'>'+esc(s.custom||savedName(s))+' · '+s.year+'</option>').join('')+'</select></label>':'';
 return html.replace(/<select data-r23-ex="src">[\s\S]*?<\/select>/,controls+other);
}}
ACT.c302exSource=s231Position(k=>{
 const x=UI.r23ex;if(!x||!['nfl','fiction'].includes(k)||x.src===k)return;
 if(['nfl','fiction'].includes(x.src)){x.src=k;x.depth={};return ACT.r23ex()}
 return ACT.r23exset('src',k);
});
if(!L)render();

// Shared archetypes respect each league's own caps, points and rating scale.
const C302_BUILD_WEIGHTS={balanced:{acc:1,arm:1,poi:1,sta:1,spd:1,agi:1},pocket:{acc:5,arm:3,poi:4,sta:2,spd:.8,agi:.7},dual:{acc:1.9,arm:1.6,poi:1.1,sta:2,spd:5,agi:4},strong:{acc:1.8,arm:6,poi:.7,sta:2.6,spd:2.1,agi:1.5}};
function c302NFLPreset(t,key){
 const w=C302_BUILD_WEIGHTS[key];if(!w)return null;
 const a=Object.fromEntries(V2ATTR.map(k=>[k,1])),cap=k=>t.free?10:v2Max(k);
 for(let left=t.budget;left>0;left--){const k=V2ATTR.filter(k=>a[k]<cap(k)).sort((x,y)=>w[y]/a[y]-w[x]/a[x])[0];if(!k)break;a[k]++}
 return a;
}
function c302NFLSkills(x){return polPanel('Skill presets',Object.entries(C271_PROFILES).map(([k,p])=>'<button class="c271-profile '+(x.preset===k?'selected':'')+'" data-a="c302nflpreset|'+k+'"><b>'+esc(p.name)+'</b><span>'+esc(p.desc)+'</span></button>').join('')+'<p class="v2muted">Uses your current tier’s skill budget. Customize individual ratings afterward.</p>')}
{const old=v2Setup;v2Setup=function(){const h=old(),x=UI.v2;if(x?.mode!=='player'||x.step!=='build')return h;return h.replace('<div class="v2builder">',c302NFLSkills(x)+'<div class="v2builder">')}}
ACT.c302nflpreset=s231Position(k=>{if(L||UI.v2?.mode!=='player'||UI.v2.step!=='build')return;const a=c302NFLPreset(v2Tier(),k);if(!a)return;v2CaptureName();UI.v2.atts=a;UI.v2.preset=k;titleScreen()});
for(const k of ['v2tier','v2attr','v2reset','v2balanced','tqset']){const old=ACT[k];ACT[k]=function(...a){if(!L&&UI.v2?.mode==='player')delete UI.v2.preset;return old.apply(this,a)}}

// Shared calendar menu. League-specific advancement stays in the existing engines.
function c302CanBatch(){return !!L&&!R23.ex&&!L.live&&!v2Career()?.done&&(!L.college?['reg','post'].includes(L.phase):L.college.stage!=='complete')}
// One Sim button in every mode. It opens the list of distances; the first one is the single game or week.
function c302AdvanceButton(main){return c302CanBatch()?polBtn('polbatchmenu','Sim',main?'v2primary':''):''}
{const old=v2Home;v2Home=function(){let h=old().replace(/<div class="v2row"><button[^>]*data-a="polbatchmenu"[^>]*>.*?<\/button><\/div>/,'').replace(/<div class="v2row"><button[^>]*data-a="v3customize"[^>]*>.*?<\/button><\/div>/,'');const b=c302AdvanceButton();if(!b)return h;const one=/<button[^>]*data-a="v2advance"[^>]*>.*?<\/button>/;return one.test(h)?h.replace(one,m=>c302AdvanceButton(/v2primary/.test(m))):'<div class="v2row">'+b+'</div>'+h}}
{const old=v2ScheduleRows;v2ScheduleRows=function(limit=18){return (limit===18?'<div class="v2row">'+c302AdvanceButton()+'</div>':'')+old(limit)}}
{const old=advance;advance=function(){const a=old();return c302CanBatch()&&!L.college?a.map(b=>/data-a="(simGame|bye)"/.test(b)?btn('polbatchmenu','Sim',b.includes('data-a="bye"')?'go':''):b):a}}

{const old=c270CollegeHome;c270CollegeHome=function(){const h=old();if(!c302CanBatch())return h;let n=0;return h.replace(/<button[^>]*data-a="(c260simmine|c260sim|c270sim4)"[^>]*>.*?<\/button>/g,()=>n++?'':c302AdvanceButton(!h.includes('data-a="c260play"')))}}
{const old=collegeSchedulePage;collegeSchedulePage=function(){return '<div class="v2row">'+c302AdvanceButton()+'</div>'+old()}}
const C302_BATCH_TARGETS=['2','4','8','post','checkpoint'];
ACT.polbatchmenu=()=>{
 if(!c302CanBatch()||POL.batch)return;
 const post=L.phase==='post',g=myGame(),open=g&&g.hs===undefined,unit=post?'round':'week',o=open&&T(g.h===me()?g.a:g.h),today=L.ttToday&&L.year===2026&&L.week===16&&!post&&!open;
 const items=[...(post?[2,4]:[2,4,8]).map(n=>[n,n+' '+unit+'s']),...(post?[]:[['post',L.college?'To the postseason':'To the playoffs']]),['checkpoint','To the end of the season']];
 modal('<h2>Sim how far?</h2><button class="v2btn v2primary simone" data-a="polone"><b>'+(today?'Finish week 16':'This '+unit)+'</b><small>'+(o?(g.h===me()?'vs ':'at ')+esc(o.city):'No game for your team')+'</small></button><div class="c302-rosters">'+items.map(([k,n])=>polBtn('polbatch|'+k,n)).join('')+'</div><p>Longer sims stop early for big decisions, roster problems and the offseason. Nobody is signed or traded for you.</p>'+polBtn('close','Cancel'));
};
// One game or week, through the same action its own button used to have.
ACT.polone=()=>{if(!c302CanBatch()||POL.batch)return;UI.onClose=null;closeModal();const g=myGame();if(L.college)return g&&g.hs===undefined?ACT.c260simmine():ACT.c260sim();if(!v2Franchise())return ACT.v2advance();return g?ACT.simGame():ACT.bye()};
let c302Stop=false;
ACT.c302stop=()=>{c302Stop=true};
function c302BatchClock(){return L.year+':'+L.phase+':'+L.week+':'+L.round+':'+(L.college?.stage||'')}
function c302BatchProgress(n){UI.onClose=null;modal('<h2>Simulating calendar</h2><p>'+plural(n,L.phase==='post'?'round':'week')+' completed · '+esc(weekLabel())+'</p>'+polBtn('c302stop','Stop after this week'))}
ACT.polbatch=async k=>{
 if(!C302_BATCH_TARGETS.includes(k)||!c302CanBatch()||POL.batch||(k==='post'&&L.phase!=='reg'))return;
 const start=L,year=L.year,unit=L.phase==='post'?'round':'week',limit=Number(k)||32,all=k==='checkpoint';let n=0,handled=0,reason='Target reached';
 UI.onClose=null;closeModal();POL.batch=1;c302Stop=false;
 try{while(n<limit&&L===start&&L.year===year){
  if(L.phase==='off'||L.college?.stage==='complete'){reason='Season checkpoint';break}
  if(!all&&L.phase==='post'&&k==='post'){reason='Postseason reached';break}
  if(!L.college){
   handled+=polBatchRoutine();
   if(pendingMoment()){reason='Required decision';break}
   if(v2Franchise()&&rosterProblem()){reason='Roster needs attention';break}
  }
  c302BatchProgress(n);
  const clock=c302BatchClock();
  if(L.college){if(!await collegeAdvance()){reason='Could not advance';break}}
  else if(v2Franchise()){if(myGame())ACT.simGame();else ACT.bye()}
  else ACT.v2advance();
  if(L!==start||clock===c302BatchClock()){reason='Required decision or calendar checkpoint';break}
  n++;
  if(L.phase==='off'||L.college?.stage==='complete'){reason='Season checkpoint';break}
  if(k==='post'&&L.phase==='post'){reason='Postseason reached';break}
  if(c302Stop){reason='Stopped';break}
  c302BatchProgress(n);await new Promise(r=>setTimeout(r,0));
 }}catch(e){console.error(e);reason='Simulation interrupted; progress retained'}finally{
  POL.batch=0;c302Stop=false;UI.onClose=null;closeModal();
  if(L===start){save();render();toast(plural(n,unit)+' simulated'+(handled?' · '+plural(handled,'routine decision')+' handled':'')+' · '+reason);if(pendingMoment())scheduleMoment()}
 }
 return n;
};
ACT.c270sim4=()=>ACT.polbatch('4');
{const old=Menus.back;Menus.back=function(){if(POL.batch){c302Stop=true;return true}return old.call(this)}}

// College league center mirrors the NFL's scores, standings, stats, rankings,
// awards, news and history. All results are from the actual college schedule.
function c302CollegeScores(){
 const w=clamp(UI.c302CollegeWeek||L.week,1,12),post=L.college.post||[];
 const game=(g,key,i)=>'<button class="pol-score" data-a="c302collegeBox|'+key+'|'+i+'">'+helmet(T(g.a),26)+'<b>'+esc(T(g.a).ab)+'</b><strong>'+(g.hs===undefined?'AT':g.as+' – '+g.hs)+'</strong><b>'+esc(T(g.h).ab)+'</b>'+helmet(T(g.h),26)+'</button>';
 return polPanel('Week '+w,'<div class="v2row">'+polBtn('c302collegeWeek|-1','Previous')+polBtn('c302collegeWeek|1','Next')+'</div>'+(L.sched[w]||[]).map((g,i)=>game(g,'w'+w,i)).join(''))+post.map((r,j)=>polPanel(C260_STAGES[r.stage],r.games.map((g,i)=>game(g,'p'+j,i)).join(''))).join('');
}
function c302CollegeLeague(){const key=UI.c302CollegeLeague||'stand',tabs=[['scores','Scores'],['stand','Standings'],['stats','Statistics'],['ladder','Heisman ladder'],['power','Rankings'],['awards','Awards'],['news','News'],['history','History']];let h='';
 if(key==='scores')h=c302CollegeScores();
 if(key==='stand')h=collegeStandings();
 if(key==='stats')h=collegeStats();
 if(key==='ladder')h=slLadder();
 if(key==='power')h=slRankings();
 if(key==='awards')h=c270AwardsPanel()+(L.college.stage==='complete'?polBtn('c270night','Award night'):'');
 if(key==='news')h=polPanel('Around the league',(L.college.upsets270||[]).map(x=>polRow('W'+x.week+' · '+esc(T(x.w).city)+' defeated '+esc(T(x.l).city),x.sc)).join('')+(L.news||[]).map(x=>'<p>'+esc(x.x||'')+'</p>').join('')||'<p>No stories recorded yet.</p>');
 if(key==='history')h=collegeHistory()+polBtn('c270hub|history','Historical rosters')+polBtn('c270hub|records','Record book');
 return v2Shell('League',esc(T(me()).city)+' · '+L.year,polTabs(tabs,key,'c302collegeLeague')+h+'<div class="v2row">'+polBtn('c270hub|directory','Players, history & records')+'</div>',polBtn('close','Back'));
}
ACT.c302collegeLeague=k=>{if(!L?.college)return;UI.c302CollegeLeague=k;screen(c302CollegeLeague)};
ACT.c302collegeWeek=d=>{UI.c302CollegeWeek=clamp((UI.c302CollegeWeek||L.week)+Number(d),1,12);screen(c302CollegeLeague)};
ACT.c302collegeBox=(key,i)=>{if(!L?.college)return;const games=key[0]==='w'?L.sched[Number(key.slice(1))]:L.college.post[Number(key.slice(1))]?.games,g=games?.[Number(i)];if(!g)return;const rows=L.preview270?.collegeBoxes?.[key+':'+i]||[];screen(()=>v2Shell(esc(T(g.a).city)+' at '+esc(T(g.h).city),g.hs===undefined?'Upcoming':g.as+' – '+g.hs,polPanel('Box score',rows.map(x=>polRow(esc(x[0]),esc(x[1]))).join('')||'<p>Detailed stats are retained for recent weeks and your own games from this update onward.</p>'),polBtn('c302collegeLeague|scores','Back')))};
{const old=collegeBook;collegeBook=function(g,G){const out=old(g,G);if(!R23.ex){const c=L.college,reg=c.stage==='regular',r=reg?L.sched[L.week]:L.bracket,key=reg?'w'+L.week:'p'+(c.post.length-1),i=r?.indexOf(g),mine=[g.h,g.a].includes(me());if(i>=0&&(mine||reg)){const d=c270Data();d.collegeBoxes||={};d.collegeBoxes[key+':'+i]=Object.entries(G.box).map(([id,x])=>P(id)?[full(P(id)),dayLine(P(id).pos,x)]:null).filter(Boolean);for(const k of Object.keys(d.collegeBoxes)){const [w,j]=k.split(':');if(w[0]==='w'&&+w.slice(1)<L.week){const old=L.sched[+w.slice(1)]?.[+j];if(old&&![old.h,old.a].includes(me()))delete d.collegeBoxes[k]}}}
 }return out}}
{const old=collegeNewYear;collegeNewYear=function(){const before=L.year,out=old();if(L.year!==before&&L.preview270){delete L.preview270.collegeBoxes;save()}return out}}
{const old=collegeHub;collegeHub=function(){const h=old();return h.replace('</nav>','</nav><div class="v2row c302-reference">'+polBtn('c302collegeLeague|stand','League center')+polBtn('c270hub|directory','Players & records')+'</div>')}}

{const old=ACT.c260scope;ACT.c260scope=k=>{old(k);if(UI.scr===c302CollegeLeague)screen(c302CollegeLeague)}}
document.addEventListener('change',e=>{if(UI.scr===c302CollegeLeague&&['c260conf','c260stat'].includes(e.target.id))screen(c302CollegeLeague)});

// Small navigation hubs: options are grouped, rather than crowding the dashboard.
function c302Menu(items){return '<div class="c302-menu-grid">'+items.filter(Boolean).map(([a,title,desc])=>'<button class="c302-menu" data-a="'+esc(a)+'"><strong>'+esc(title)+'</strong><small>'+esc(desc)+'</small></button>').join('')+'</div>'}
function c302TeamMenu(){return v2Shell('Team',L.year+' · '+esc(weekLabel()),tmPage(c302Menu([['view|roster','Roster','Players, depth and health'],['view|coaching','Coaching','Goals, schemes and staff'],['view|office','Front office','Draft, deals and roster management'],['view|dynasty','Dynasty','Team history and legacy']])),polBtn('close','Back'))}
ACT.c302team=()=>screen(c302TeamMenu);
{const old=page;page=function(o){if(L&&!L.college&&v2Franchise()&&UI.view==='home'&&o.foot.some(x=>x?.includes('data-a="view|office"'))){const foot=o.foot.filter(x=>!x||!['view|office','view|coaching','view|roster'].some(k=>x.includes('data-a="'+k+'"')));foot.splice(1,0,btn('c302team','Team'));o={...o,foot}}return old(o)}}

function c302LeagueMenu(college=false){const root=college?'c302collegeLeague|':'c302nflLeague|';return c302Menu([
 [root+'scores','Scores & schedule','Game results and upcoming games'],
 [root+'stand','Standings & rankings','League tables and playoff race'],
 [root+'stats','Statistics & awards','Leaders, honors and records'],
 [root+'ladder',college?'Heisman ladder':'MVP ladder','Who leads the race, and who moved this week'],
 ['c270hub|directory','Player reference','Search, compare, favorites and historical rosters'],
 [root+'history','League history','Champions, news and archives']
 ])}
ACT.c302nflLeague=k=>{if(!L||L.college)return;UI.polLeague=k;screen(polLeagueScreen)};
{const old=ACT.polleague;ACT.polleague=k=>{if(UI.scr===polLeagueScreen){UI.polLeague=k;screen(polLeagueScreen)}else old(k)}}
{const old=ACT.polweek;ACT.polweek=n=>{if(UI.scr===polLeagueScreen){UI.polWeek=clamp((UI.polWeek||L.week||1)+Number(n),1,18);screen(polLeagueScreen)}else old(n)}}
{const old=ACT.polmetric;ACT.polmetric=k=>{if(UI.scr===polLeagueScreen){UI.polMetric=k;screen(polLeagueScreen)}else old(k)}}
{const old=polLeagueScreen;polLeagueScreen=function(){return old().replace('data-a="poloriginal|Standings"','data-a="c302leagueMenu"').replace('Classic league views','League menu')}}
ACT.c302leagueMenu=()=>screen(()=>v2Shell('League',esc(tname(me())),c302LeagueMenu(!!L.college),polBtn('close','Back')));
{const old=ACT.polhub;ACT.polhub=()=>L&&!L.college?ACT.c302leagueMenu():old()}
{const old=v2LeaguePage;v2LeaguePage=function(){return c302LeagueMenu(false)+polBtn('c270hub|scout','Scouting report')}}

// College's five destinations use nested Team, League and Career menus.
function c302CollegeGroups(){const qb=!!L.collegeCareer;return [
 ['home','Home',['home']],['team-menu','Team',['team-menu','roster','strategy','training','recruit']],
 ['league-menu','League',['league-menu','standings','stats','schedule','awards']],
 ['career-menu',qb?'Career':'Dynasty',['career-menu','history','careerhistory','draft']],
 ['settings','Settings',['settings']]
]}
function c302CollegeGroupPage(tab){const qb=!!L.collegeCareer,complete=L.college.stage==='complete';
 if(tab==='team-menu')return c302Menu([
 qb?['c260tab|training','Development','Train and customize your quarterback']:['c260tab|roster','Roster & depth','Review your lineup and ratings'],
 qb?['c270hub|directory','Team players','Read-only roster and player comparisons']:['c260tab|strategy','Coaching','Schemes, uniforms and running back roles'],
 ['c270hub|scout','Scouting report','Compare your next matchup'],
 !qb&&complete?['c260tab|recruit','Recruiting','Build next season’s roster']:null]);
 if(tab==='league-menu')return c302LeagueMenu(true)+c302Menu([['c260tab|schedule','My schedule','Results and calendar advances']]);
 return c302Menu([
 [qb?'c260tab|careerhistory':'c260tab|history',qb?'Career history':'Dynasty history',qb?'Your college seasons and honors':'Season results and championships'],
 ['c270hub|history','Historical rosters','Browse prior seasons'],
 ['c270hub|records','Record book','Single game, season and career records'],
 ['v3summary','Season card','View or export a season'],
 complete?['c260tab|draft','NFL draft',qb?'Declare or return for another season':'Review the draft class']:null]);
}
{const old=collegeHub;collegeHub=function(){
 const tab=UI.c260tab||'home',group=c302CollegeGroups(),nav='<nav class="s231-tabbar c302-main-nav">'+group.map(([k,n,a])=>polBtn('c260tab|'+k,n,a.includes(tab)?'selected':'')).join('')+'</nav>';
 if(['team-menu','league-menu','career-menu'].includes(tab))return v2Shell(group.find(a=>a[0]===tab)[1],esc(tname(me()))+' · '+L.year,nav+c302CollegeGroupPage(tab),polBtn('c260exit','Save & exit'),'COLLEGE FOOTBALL');
 return old().replace(/<nav class="s231-tabbar">[\s\S]*?<\/nav>(?:<div class="v2row c302-reference">[\s\S]*?<\/div>)?/,nav);
}}
{const old=Menus.back;Menus.back=function(){if(L?.college&&!R23.ex&&!collegeBusy&&$('#modal').hidden&&$('#game').hidden&&UI.c260tab!=='home'){const tab=UI.c260tab||'home',group=c302CollegeGroups().find(x=>x[2].includes(tab));ACT.c260tab(group&&group[0]!==tab?group[0]:'home');return true}return old.call(this)}}

// College roster tools use college depth controls, not NFL transactions.
function c302CollegeRoster(){
 const lu=lineup(me()),d=c270Data(),filter=UI.c302RosPos||'all',sort=UI.c302RosSort||'depth',compact=!!UI.c302RosCompact;
 const all=roster(me()),start=p=>lu[p.pos].some(q=>q.id===p.id),status=p=>!healthy(p)?'Injured':start(p)?'Starter':'Depth';
 let ps=all.filter(p=>filter==='all'||filter==='favorites'&&d.favorites.includes(p.id)||p.pos===filter);
 ps.sort((a,b)=>sort==='rating'?raw(b)-raw(a):sort==='age'?a.age-b.age:sort==='name'?full(a).localeCompare(full(b)):POS.indexOf(a.pos)-POS.indexOf(b.pos)||Number(start(b))-Number(start(a))||raw(b)-raw(a));
 const trend=p=>{const v=p.c270Dev||[],n=v.length>1?c270OVR(p)-v[0][2]:null;return n===null?'—':(n>0?'+':'')+n};
 const cards=ps.map(p=>'<div class="pol-player '+(compact?'compact':'')+'" '+(!L.collegeCareer&&healthy(p)?'draggable="true" data-c302-player="'+p.id+'"':'')+'><button class="pol-identity" data-a="c260player|'+p.id+'">'+(compact?'':face(p))+'<span><b>'+esc(full(p))+'</b><small>'+p.pos+' · '+collegeClass(p)+' · '+status(p)+'</small></span></button><strong>'+c270OVR(p)+'</strong><span>'+trend(p)+'</span><div class="pol-player-actions">'+polBtn('c302collegeFavorite|'+p.id,d.favorites.includes(p.id)?'★':'☆')+polBtn('polcompare|'+p.id,'Compare')+(!L.collegeCareer&&healthy(p)?polBtn('c302depth|'+p.id,'Prioritize'):'')+'</div></div>').join('');
 const groups=POS.map(pos=>{const a=all.filter(p=>p.pos===pos);return '<button class="pol-group '+(filter===pos?'selected':'')+'" aria-pressed="'+(filter===pos)+'" data-a="c302rosPos|'+pos+'"><b>'+pos+'</b><span>'+a.filter(start).length+' starters</span><strong>'+(a.length?Math.round(avg(a,c270OVR)):'—')+'</strong></button>'}).join('');
 return polPanel('Position groups','<div class="pol-groups">'+groups+'</div>')+polTabs([['all','All'],['favorites','Pinned']],filter,'c302rosPos')+polTabs([['depth','Depth'],['rating','Rating'],['age','Age'],['name','Name']],sort,'c302rosSort')+'<div class="v2row">'+polBtn('c302rosCompact',compact?'Portrait view':'Compact view')+(!L.collegeCareer?polBtn('c260resetdepth','Auto-select starters'):'')+'</div>'+polPanel('Players',cards||'<p>No players in this selection.</p>');
}
collegeRosterPage=c302CollegeRoster;
for(const [k,prop] of [['c302rosPos','c302RosPos'],['c302rosSort','c302RosSort']])ACT[k]=v=>{UI[prop]=v;render()};
ACT.c302rosCompact=()=>{UI.c302RosCompact=!UI.c302RosCompact;render()};
ACT.c302collegeFavorite=id=>{if(!L?.college||!P(+id))return;const a=c270Data().favorites,i=a.indexOf(+id);if(i<0)a.push(+id);else a.splice(i,1);save();render()};
// College backups are rostered but marked reserve. Explicitly swapping availability
// stays within the same position, then lets the existing college lineup select.
ACT.c302depth=id=>{if(!L?.college||L.collegeCareer||L.live||collegeBusy||POL.batch)return;const p=P(+id);if(!p||p.tid!==me()||!healthy(p))return;
 const current=roster(me()).filter(q=>q.pos===p.pos&&!q.res&&q.id!==p.id).sort((a,b)=>raw(a)-raw(b));
 if(p.res){const swap=current[0];if(swap&&current.length>=LIMIT[p.pos])swap.res=true;p.res=false}
 ACT.c260priority(id)
};
function c302CollegeReorder(a,b){
 if(!L?.college||L.collegeCareer||L.live||POL.batch||collegeBusy)return false;
 const p=P(+a),q=P(+b);if(!p||!q||p.id===q.id||p.tid!==me()||q.tid!==me()||p.pos!==q.pos||!healthy(p)||!healthy(q))return false;
 const lu=lineup(me())[p.pos].filter(x=>!x.rand),rest=roster(me()).filter(x=>x.pos===p.pos&&healthy(x)&&!lu.includes(x)).sort((x,y)=>raw(y)-raw(x)),ids=[...lu,...rest].map(x=>x.id),i=ids.indexOf(p.id),j=ids.indexOf(q.id);if(i<0||j<0)return false;
 [ids[i],ids[j]]=[ids[j],ids[i]];
 if(p.res&&j<LIMIT[p.pos]){p.res=false;q.res=true}else if(q.res&&i<LIMIT[p.pos]){q.res=false;p.res=true}
 const t=T(me());t.cDepth||={};t.cDepth[p.pos]=ids.slice(0,LIMIT[p.pos]);save();render();return true
}
let c302Dragging=null;
document.addEventListener('dragstart',e=>{const x=e.target.closest?.('[data-c302-player]');if(x){c302Dragging=x.dataset.c302Player;e.dataTransfer?.setData('text/plain',c302Dragging)}});
document.addEventListener('dragover',e=>{if(c302Dragging&&e.target.closest?.('[data-c302-player]'))e.preventDefault()});
document.addEventListener('drop',e=>{const x=e.target.closest?.('[data-c302-player]');if(x&&c302Dragging){e.preventDefault();c302CollegeReorder(c302Dragging,x.dataset.c302Player)}c302Dragging=null});
document.addEventListener('dragend',()=>{c302Dragging=null});
{const old=c270Profile;c270Profile=function(p){const h=old(p);return h+polPanel('Career profile',polRow('Experience',L.college?collegeClass(p):p.exp+' seasons')+(!L.college?polRow('Draft pick',p.dr?.n?'#'+p.dr.n+' · '+p.dr.y:p.dr?.r&&p.dr.r<=7?'Round '+p.dr.r:'Not recorded'):'')+polRow('Career totals',esc(dayLine(p.pos,addSt([...(p.car||[]).map(x=>x.s||{}),p.st||{}])))))}}
{const old=ACT.polscore;ACT.polscore=(w,i)=>{if(L?.college)return;const g=L.sched?.[+w]?.[+i];if(!g)return;const d=polData().boxes?.[w+':'+i];screen(()=>v2Shell(esc(tname(g.a))+' at '+esc(tname(g.h)),g.hs===undefined?'Upcoming':g.as+' – '+g.hs,polPanel('Box score',d?d.map(r=>polRow(esc(r[0]),esc(r[1]))).join(''):'<p>Detailed statistics are retained for recent league weeks and your own games.</p>'),polBtn('c302nflLeague|scores','Back')))}}
if(!L)render();

// Keep a single favorite list across the two existing roster/reference interfaces.
{const data=c270Data,favorites=polFavorites;const shared=()=>{const d=data(),a=favorites();if(d.favorites!==a){for(const id of d.favorites||[])if(!a.includes(id))a.push(id);d.favorites=a}return a};c270Data=function(){const d=data();shared();return d};polFavorites=shared}

// Reuse the existing seasonal stat and historical-roster systems for program legacy.
function c302ProgramData(){const d=c270Data();return d.program302||={years:[],vs:{},streak:0,bestStreak:0}}
{const old=collegeBook;collegeBook=function(g,G){const fresh=g.hs===undefined&&!R23.ex&&[g.h,g.a].includes(me()),out=old(g,G);if(!fresh)return out;
 const d=c302ProgramData(),o=g.h===me()?g.a:g.h,won=collegeWinner(g)===me(),r=d.vs[o]||={w:0,l:0};r[won?'w':'l']++;d.streak=won?(d.streak||0)+1:0;d.bestStreak=Math.max(d.bestStreak||0,d.streak);
 const c=L.collegeCareer,s=c&&G.box[c.pid],p=c&&P(c.pid);if(s&&p&&(s.pa||s.ra)){const a=c.highlights302||=[],score=gameScore('QB',s);a.push({y:L.year,w:weekLabel(),o:T(o).city,score,stat:dayLine('QB',s),result:(won?'W ':'L ')+(g.h===me()?g.hs+'–'+g.as:g.as+'–'+g.hs)});a.sort((x,y)=>y.score-x.score);a.length=Math.min(a.length,16)}
 return out}}
{const old=collegeNextStage;collegeNextStage=function(){const stage=L.college.stage,out=old();if(stage==='title'&&L.college.stage==='complete'&&!R23.ex){const d=c302ProgramData();if(!d.years.some(x=>x.y===L.year)){const lu=lineup(me()),t=T(me());d.years.unshift({y:L.year,record:recStr(t),champ:L.college.champion===me(),roster:roster(me()).map(p=>({id:p.id,n:full(p),pos:p.pos,num:p.num,ovr:c270OVR(p),start:lu[p.pos].some(q=>q.id===p.id),s:Object.fromEntries(C270_KEYS.map(([k])=>[k,p.st?.[k]||0]))})),draft:(L.college.draft270||[]).filter(x=>x.team===me()).map(x=>({n:x.name,pos:x.pos,round:x.round,pick:x.pick}))});if(d.years.length>16)d.years.pop()}}return out}}
function c302LegacyMenu(){return v2Shell('Program legacy',esc(T(me()).city),c302Menu([['c302legacy|titles','Championships & timeline','Banners and season results'],['c302legacy|lineup','All-time players','Best starters and greatest individual seasons'],['c302legacy|rival','Opponent records','Head-to-head and winning streaks'],['c302legacy|classes','Yearbooks & draft classes','Historical rosters, player pairings and NFL selections']]),polBtn('close','Back'))}
ACT.c302legacyMenu=()=>{if(L?.college)screen(c302LegacyMenu)};
function c302LegacyPage(k){
 const d=c302ProgramData(),ys=d.years,all=ys.flatMap(y=>y.roster.map(p=>({...p,y:y.y}))),t=T(me());let h='';
 if(k==='titles'){const hist=L.college.history||[],titles=hist.filter(x=>x.champion===me()),dec={};for(const x of hist){const key=Math.floor(x.year/10)*10,r=dec[key]||=[0,0];const a=String(x.record||'').split('-').map(Number);r[0]+=a[0]||0;r[1]+=a[1]||0}h=polPanel('Championship banners',titles.length?'<div class="v21banners">'+titles.map(x=>'<div class="v21banner" style="--club:'+t.c1+'"><span>★</span><strong>'+x.year+'</strong><small>NATIONAL CHAMPIONS</small></div>').join('')+'</div>':'<p>Win a national championship to hang your first banner.</p>')+collegeHistory()+polPanel('Decade performance',Object.entries(dec).map(([y,r])=>polRow(y+'s',r.join('-'))).join('')||'<p>No completed seasons.</p>')}
 if(k==='lineup'){h=polPanel('Best recorded starters',POS.map(pos=>{const seen=new Set(),a=all.filter(p=>p.pos===pos&&p.start).sort((a,b)=>b.ovr-a.ovr).filter(p=>!seen.has(p.id)&&seen.add(p.id)).slice(0,LIMIT[pos]);return '<h3>'+pos+'</h3>'+(a.map(p=>polRow(esc(p.n)+' · '+p.y,p.ovr+' OVR')).join('')||'<p>Not recorded</p>')}).join(''))+polPanel('Greatest individual seasons',C270_KEYS.map(([key,n])=>{const p=[...all].sort((a,b)=>b.s[key]-a.s[key])[0];return polRow(n,p?.s[key]?esc(p.n)+' · '+p.y+' · '+v2Num(p.s[key]):'—')}).join(''))}
 if(k==='rival')h=polPanel('Head-to-head records',Object.entries(d.vs).map(([o,r])=>polRow(esc(T(+o).city),r.w+'–'+r.l)).join('')||'<p>No recorded matchups yet.</p>')+polPanel('Winning streaks',polRow('Current',d.streak||0)+polRow('Longest',d.bestStreak||0));
 if(k==='classes'){const pairs={};for(const y of ys){const q=y.roster.find(p=>p.pos==='QB'&&p.start);if(!q)continue;for(const p of y.roster.filter(x=>['WR','TE','RB'].includes(x.pos)&&x.start)){const n=q.id+':'+p.id,r=pairs[n]||={name:q.n+' + '+p.n,seasons:0,yards:0};r.seasons++;r.yards+=p.s.rcy||0}}h=polPanel('Historical rosters',polBtn('c270hub|history','Browse yearbooks'))+polPanel('NFL draft classes',ys.map(y=>'<details><summary>'+y.y+' · '+y.draft.length+' selected</summary>'+y.draft.map(p=>polRow(esc(p.n)+' · '+p.pos,'R'+p.round+' · #'+p.pick)).join('')+'</details>').join('')||'<p>No completed draft classes yet.</p>')+polPanel('Legendary player pairings',Object.values(pairs).sort((a,b)=>b.seasons-a.seasons||b.yards-a.yards).slice(0,20).map(p=>polRow(esc(p.name),p.seasons+' seasons · '+v2Num(p.yards)+' rec yd')).join('')||'<p>Pairings appear after completed seasons.</p>')}
 return v2Shell('Program legacy',esc(t.city),h+'<p class="v2muted">Detailed results are recorded from this update onward; the most recent 16 detailed yearbooks are retained.</p>',polBtn('c302legacyMenu','Back'));
}
ACT.c302legacy=k=>{if(L?.college)screen(()=>c302LegacyPage(k))};
{const old=collegeHistory;collegeHistory=function(){return old()+(!L.collegeCareer?polBtn('c302legacyMenu','Program legacy'):'' )}}
{const old=c270CareerHistory;c270CareerHistory=function(){const a=L.collegeCareer.highlights302||[];return old()+polPanel('Career-defining games',a.length?a.map(x=>polRow(x.y+' · '+esc(x.w)+' · '+esc(x.o),esc(x.result)+' · '+esc(x.stat))).join(''):'<p>Highlights appear after you play or simulate your games.</p>')}}
{const old=c270Transition;c270Transition=function(){const source=L,a=structuredClone(L?.collegeCareer?.highlights302||[]);const out=old();if(L!==source&&L?.career?.collegeOrigin&&a.length){L.career.collegeOrigin.highlights302=a;save()}return out};ACT.c270transition=c270Transition}
{const old=v2HistoryBase;v2HistoryBase=function(){const a=L.career?.collegeOrigin?.highlights302||[];return old()+(a.length?polPanel('College career-defining games',a.map(x=>polRow(x.y+' · '+esc(x.w)+' · '+esc(x.o),esc(x.result)+' · '+esc(x.stat))).join('')):'')}}
// A visible progress dialog protects the active save from clicks or Escape mid-batch.
document.addEventListener('click',e=>{if(POL.batch&&e.target.id==='modal'){e.preventDefault();e.stopImmediatePropagation();c302Stop=true}},true);
document.addEventListener('keydown',e=>{if(POL.batch&&e.key==='Escape'){e.preventDefault();e.stopImmediatePropagation();c302Stop=true}},true);
{const old=ACT.close;ACT.close=function(){if(POL.batch){c302Stop=true;return}return old.call(this)}}
