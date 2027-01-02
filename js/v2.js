// Throwback TD 2.0 — original football engine shared by three distinct careers.
// A role changes permissions, not the simulated league. Saves retain the v1.3 format.
const V2MODES = [
 {id:'franchise',title:'Franchise',subtitle:'Head coach + GM',desc:'Build a dynasty. Run the roster, the business and every game.',color:'#a74a29',icon:'office'},
 {id:'player',title:'My Career',subtitle:'Quarterback',desc:'Create your QB. Earn your draft pick, perform, improve and sign your own deals.',color:'#b89c51',icon:'player'},
 {id:'coach',title:'Coach Career',subtitle:'Climb the sideline',desc:'Start at 35. Train players, call games and earn your next coaching job.',color:'#527d6e',icon:'coach'}
];
const V2TIERS = [
 {id:'unlimited',name:'Unlimited',round:1,budget:33,free:1,desc:'A test player. Set every rating yourself, now and at any time. He never improves, ages or gets worse on his own.',color:'#e8c775'},
 {id:'great',name:'Great',round:1,budget:27,desc:'A first-round pick, about 83 overall. You start from day one.',color:'#86cdc0'},
 {id:'good',name:'Good',round:2,budget:21,desc:'A second-round pick, about 80 overall. With storylines on, you compete for the job in camp.',color:'#83a7de'},
 {id:'scraps',name:'Scraps',round:3,budget:18,desc:'A third-round pick, about 78 overall. You have to win the job in camp.',color:'#c89378'}
];
const V2ROLES = { qb:'Quarterbacks coach',rb:'Running backs coach',wr:'Receivers & tight ends coach',oc:'Offensive coordinator',hc:'Head coach' };
const V2SHORT = { qb:'QB coach',rb:'RB coach',wr:'WR coach',oc:'Coordinator',hc:'Head coach' }; // where a full title does not fit
const V2GROUPS = { qb:['QB'],rb:['RB'],wr:['WR','TE'],oc:OFF_POS,hc:[] };
const V2ROLEINFO = {qb:'Develop passers, suggest schemes, play featured games.',rb:'Train backs, manage carries, suggest schemes, play featured games.',wr:'Train receivers and tight ends, suggest schemes, play featured games.',oc:'Set the offense, train the unit and play every offense.',hc:'Set both schemes, advise the GM and coach every game.'};
const V2ATTR=Object.keys(WEIGHT.QB), v2Franchise=()=>!L?.mode||L.mode==='franchise'||!!L.college, v2Career=()=>L?.mode==='player'?L.career:L?.coachCareer, v2QB=()=>L?.career&&(L.career.done?L.career.fin:P(L.career.pid));
const v2ModeTitle=k=>k==='college'?'College dynasty':V2MODES.find(m=>m.id===k)?.title||'Franchise';
const v2TeamIcon=(id,size=60)=>helmet({c1:TEAM_DATA[id][3],c2:TEAM_DATA[id][4]},size);
const v2Num=n=>Math.round(n||0).toLocaleString('en-US');
const v2Spend=a=>sum(V2ATTR,k=>a[k]-1);
const v2Tier=()=>V2TIERS.find(x=>x.id===UI.v2?.tier)||V2TIERS[1];
function v2Projection(a,t){const max=t.round===1?V2TIERS[0].budget:t.budget;const q=clamp(v2Spend(a)/max,0,1);return {round:t.round,pick:clamp(32-Math.round(q*31),1,32),overall:(t.round-1)*32+clamp(32-Math.round(q*31),1,32)};}
const v2Overall=(a,college=false)=>ovrOf(raw({pos:'QB',att:a}),college);
const v2Paced=()=>typeof qbCost==='function'&&L?.career&&(opt('dev')||v2QB()?.pk!==undefined);
const v2UpgradeCost=k=>v2Paced()?qbCost(k):ABS_ATTR[k]?10:6, v2UpgradeStep=k=>(ABS_ATTR[k]?.15:.5)*(v2Paced()?.5:1);
const v2Min=()=>1, v2Max=k=>ABS_ATTR[k]?10:ROOKIE_MAX;
function v2NewSetup(mode){UI.v2={mode,tier:'great',atts:Object.fromEntries(V2ATTR.map(k=>[k,1])),role:'qb',name:mode==='player'?'Jordan Mercer':'Alex Morgan',team:-1,life:true,diff:1,step:mode==='player'?'tier':'role'};UI.v2.pk=2;UI.v2.sd=ri(1,999999);UI.modePick=mode;UI.step='v2setup';titleScreen();}
function v2SeedBuild(t){const a=Object.fromEntries(V2ATTR.map(k=>[k,1]));let left=t.budget;const order=['acc','arm','poi','sta','acc','arm','poi','spd','agi','sta'];while(left>0){let hit=false;for(const k of order){if(left>0&&a[k]<v2Max(k)){a[k]++;left--;hit=true;}}if(!hit)break;}return a;}
function v2Button(a,t,cl=''){return cl==='disabled'?'<button class="v2btn disabled" disabled>'+t+'</button>':btn(a,t,'v2btn '+cl);}
function v2Panel(title,body,cl=''){return '<section class="v2panel '+cl+'">'+(title?'<h2>'+title+'</h2>':'')+body+'</section>';}
const v2Stat=(a,b,c='')=>'<div class="v2stat '+c+'"><small>'+a+'</small><strong>'+b+'</strong></div>';
const v2Meter=(n,max=100)=>'<div class="v2meter"><i style="width:'+clamp(n/max*100,0,100)+'%"></i></div>';
const v2Shell=(title,sub,body,foot='',tag='')=>'<div class="v2shell"><header class="v2head"><div><small class="v2eyebrow">'+esc(tag||'THROWBACK TD · VERSION 4.2')+'</small><h1>'+title+'</h1>'+(sub?'<p>'+sub+'</p>':'')+'</div>'+(L?'<div class="v2headteam">'+helmet(T(me()),56)+'<b>'+esc(T(me()).ab)+'</b>'+manualSaveButton()+'</div>':'<div class="v2stamp">TD<span>3</span></div>')+'</header><main class="v2body">'+body+'</main>'+(foot?'<footer class="v2foot">'+foot+'</footer>':'')+'</div>';
function v2ModeArt(m){const C={franchise:['#b55936','#f6d3a7'],player:['#d3b85c','#f8edce'],coach:['#406959','#dce9ce']}[m.id];return '<div class="v2art v2art-'+m.id+'" style="--art:'+C[0]+';--art2:'+C[1]+'"><div class="v2field"></div><div class="v2icon">'+(m.id==='player'?helmet({c1:'#ae7834',c2:'#f9e8ab'},162):m.id==='franchise'?'<div class="v2playbook"><i></i><i></i><i></i><i></i><b>GM</b></div>':'<div class="v2clipboard"><b>HC</b><span>× &nbsp; × &nbsp; ×</span><span>○ &nbsp; ○ &nbsp; ○</span><span>────────</span></div>')+'</div><span class="v2artword">'+(m.id==='player'?'QB':m.id==='coach'?'PLAYBOOK':'DYNASTY')+'</span></div>';}
function v2ModePage(){const a=saves();return v2Shell('Choose your mode','One league. Three different ways to make your mark.', '<div class="v2modegrid">'+V2MODES.map(m=>'<button class="v2modecard" data-a="v2mode|'+m.id+'" style="--accent:'+m.color+'">'+v2ModeArt(m)+'<div class="v2modecopy"><small>'+m.subtitle+'</small><h2>'+m.title+'</h2><p>'+m.desc+'</p><span class="v2select">SELECT MODE <i>▸</i></span>'+(a.filter(x=>(x.mode||'franchise')===m.id).length?'<small class="v2saved">'+a.filter(x=>(x.mode||'franchise')===m.id).length+' saved</small>':'')+'</div></button>').join('')+'</div>',v2Button('paste','Load backup')+'<span class="v2footnote">Version 4.1 · Local saves</span>');}
function v2SavePage(mode){const a=saves().filter(s=>(s.mode||'franchise')===mode), m=V2MODES.find(x=>x.id===mode);const newAct='cu|'+mode;
 return v2Shell(m.title+' careers',m.desc,'<div class="v2saves">'+(a.length?a.map(s=>'<div class="v2save">'+helmet(s,60)+'<button class="v2saveopen" data-a="load|'+s.k+'"><b>'+esc(s.who||savedName(s))+'</b><span>'+esc(savedName(s))+' · '+(s.year||'')+' · '+(s.ph==='reg'?'Week '+s.wk:s.ph||'')+' · '+esc(s.rec||'')+'</span>'+(s.role?'<small>'+V2ROLES[s.role]+'</small>':'')+(s.gm?'<small>'+esc(s.gm)+'</small>':'')+'</button>'+v2Button('delsave|'+s.k,'Delete','v2subtle')+'</div>').join(''):v2Panel('Start something new','<p class="v2empty">No saved '+m.title.toLowerCase()+' yet.</p>'))+'</div>',v2Button('v2hub','All modes')+v2Button(newAct,'New '+(mode==='franchise'?'franchise':'career'),'v2primary'));}
const v2Field=(name,id,value)=>'<label class="v2label">'+name+'<input id="'+id+'" type="text" maxlength="35" value="'+esc(value)+'"></label>';
function v2Setup(){const x=UI.v2,t=v2Tier(),pr=x.atts?v2Projection(x.atts,t):null;let body='',foot='',title='',sub='';
 if(x.step==='tier'){
 title='How do you start?';sub='A better start means more skill points and an earlier pick.';
 body='<div class="v2tiergrid">'+V2TIERS.map(t=>'<button class="v2tier" data-a="v2tier|'+t.id+'" style="--tier:'+t.color+'"><div class="v2tierbadge">R'+t.round+'<span>'+helmet({c1:t.color,c2:'#172f32'},88)+'</span></div><h2>'+t.name+'</h2><div class="v2tierpts">'+(t.free?'∞':t.budget)+'<small> SKILL POINTS</small></div><p>'+t.desc+'</p><b>Pick '+t.name+'</b></button>').join('')+'</div>';
 foot=v2Button('cu|player','Back');
 }else if(x.step==='build'&&t.free){
 title='Build your QB';sub='No points to count. Set every rating where you want it.';body=testSetup(x);
 foot=v2Button('v2step|tier','Back')+v2Button('v2step|team','Choose team','v2primary');
 }else if(x.step==='build'){
 title='Build your QB';sub='What you can do today and how good you can become are separate choices.';
 const used=v2Spend(x.atts),lim=qbLimits(x.atts,x.pk=Math.max(x.pk,potFrom(x.atts)),x.sd);
 body='<div class="v2builder">'+v2Panel('Player attributes',v2Field('Player name','v2name',x.name)+'<div class="v2attributes">'+V2ATTR.map(k=>'<div class="v2attribute"><span>'+ATTR[k]+'</span><div class="cxcap" style="--cap:'+lim[k]*10+'%">'+v2Meter(x.atts[k],10)+'</div><button data-a="v2attr|'+k+'|-1" '+(x.atts[k]<=v2Min()?'disabled':'')+'>−</button><strong>'+x.atts[k]+'</strong><button data-a="v2attr|'+k+'|1" '+(x.atts[k]>=v2Max(k)||used>=t.budget?'disabled':'')+'>+</button></div>').join('')+'</div><div class="v2row">'+v2Button('v2reset','Reset')+v2Button('v2balanced','Balanced build')+'</div><p class="v2muted">The line on each bar is as far as that skill can go. Football skills start at '+ROOKIE_MAX+' or lower.</p>')+'<div class="cxstack">'+v2Panel('Your potential','<p>How good can you become? This does not change where you start.</p>'+cxPick('v2pot',Object.fromEntries(QB_POT.map((p,i)=>[i,[p[0],p[2]]]).slice(potFrom(x.atts))),String(x.pk)))+v2Panel('Draft projection','<div class="v2project"><small>'+t.name+' • QB</small><strong>R'+pr.round+' · P'+pr.pick+'</strong><p>Overall pick #'+pr.overall+'</p><div class="cxnowmax"><div class="v2ovr">'+v2Overall(x.atts)+'<small> now</small></div><div class="v2ovr">'+v2Overall(lim)+'<small> potential</small></div></div><div class="v2points"><b>'+(t.budget-used)+'</b> remaining points</div>'+v2Meter(used,t.budget)+'<p class="v2muted">Use points to move up your round. Earlier picks go to weaker teams when fate decides. Speed '+x.atts.spd+' = '+fortyFromSpeed(x.atts.spd).toFixed(2)+'s estimated 40-yard dash.</p></div>','v2gold')+'</div></div>';
 foot=v2Button('v2step|tier','Back')+v2Button('v2step|team','Choose team','v2primary');
 }else if(x.step==='role'){
 title='Pick your first job';sub='Age 35 · You coach the team. The GM runs the business.';
 body=v2Field('Coach name','v2name',x.name)+'<div class="v2rolegrid">'+Object.entries(V2ROLES).map(([k,n])=>'<button class="v2role '+(x.role===k?'selected':'')+'" data-a="v2role|'+k+'"><small>'+(k==='hc'?'HEAD COACH':k==='oc'?'COORDINATOR':'POSITION GROUP')+'</small><h2>'+n+'</h2><p>'+V2ROLEINFO[k]+'</p></button>').join('')+'</div>';
 foot=v2Button('cu|coach','Back')+v2Button('v2step|team','Choose team','v2primary');
 }else{
 title=x.mode==='player'?'Where will you land?':'Pick your team';sub=x.mode==='player'?'Choose a club or let your projected draft pick decide.':'Pick your club, or take an opening chosen for you.';
 body='<div class="v2teamsetup">'+v2Panel('Starting team','<button class="v2fate '+(x.team===-1?'selected':'')+'" data-a="v2team|-1"><b>LET FATE DECIDE</b><span>'+(x.mode==='player'?'Projected round '+pr.round+', pick '+pr.pick:'Random coaching opening')+'</span></button><div class="v2teamgrid">'+TEAM_DATA.map((d,i)=>'<button data-a="v2team|'+i+'" class="'+(x.team===i?'selected':'')+'">'+v2TeamIcon(i,40)+'<small>'+esc(d[0])+'</small></button>').join('')+'</div>')+v2Panel('Career settings','<div class="v2info">'+v2Stat(x.mode==='player'?'Draft projection':'Role',x.mode==='player'?'R'+pr.round+' P'+pr.pick:V2SHORT[x.role])+v2Stat('Starting age',x.mode==='player'?22:35)+'</div><h3>Your setup</h3><p>Games you play: '+DIFF[x.diff].n+'<br>Keeping your job: '+CAR_LV[setupOpt().car][0]+'<br>'+(x.mode==='player'&&!t.free?'Getting better: ':'Player growth: ')+REAL_LV[setupOpt().real][0]+optList(x.mode).map(o=>'<br>'+optText(o[1],x.mode)+': '+(setupOpt()[o[0]]?'On':'Off')).join('')+'</p>'+v2Button('cu|'+x.mode,'Change'))+'</div>';
 foot=v2Button('v2step|'+(x.mode==='player'?'build':'role'),'Back')+v2Button('v2begin',x.mode==='player'?'Enter the draft':'Accept job','v2primary');
 }return v2Shell(title,sub,body,foot,x.mode==='player'?'MY CAREER · CREATE QB':'COACH CAREER · SETUP');
}
function v2CaptureName(){const a=$('#v2name');if(a&&UI.v2)UI.v2.name=a.value.trim().slice(0,35)||(UI.v2.mode==='player'?'Jordan Mercer':'Alex Morgan');}
const v2OriginalTitle=titleScreen;
titleScreen=function(){if(L)return render();theme();if(UI.step==='team'||UI.step==='setup')return v2OriginalTitle();if(UI.step==='v2setup'&&UI.v2)$('#app').innerHTML=v2Setup();else if(UI.modePick)$('#app').innerHTML=v2SavePage(UI.modePick);else $('#app').innerHTML=v2ModePage();};
setupPage=function(s){const d=TEAM_DATA[s.tid],sel=(label,k,list,detail)=>'<div class="v2setting"><div><b>'+label+'</b><small>'+detail+'</small></div><div class="v2row">'+list.map((x,i)=>v2Button('nw|'+k+'|'+i,x.n,i===(s[k]||0)?'selected':'')).join('')+'</div></div>';
 return v2Shell('Franchise settings','Take full control of a franchise as head coach and general manager.', '<div class="v2setupcols">'+v2Panel('Your franchise','<div class="v2teambig">'+helmet({c1:d[3],c2:d[4]},110)+'<h2>'+esc(d[0])+'</h2>'+v2Button('step|team','Change team')+'</div>')+v2Panel('Game setup',(s.real?'':s.chal?'':sel('Starting roster','start',STARTS,STARTS[s.start].d)+sel('Start date','when',WHENS,WHENS[s.when||0].d))+sel('Gameplay difficulty','diff',DIFF,DIFF[s.diff].d)+sel('GM difficulty','gd',DIFF,DIFF[s.gd].g)+ (s.real?'':sel('Challenge','chal',CHALS,CHALS[s.chal||0].d)))+'</div>',v2Button('cu|franchise','Back')+v2Button('step|team','Pick your team','v2primary'),'FRANCHISE · SETUP');};
Object.assign(ACT,{
 v2hub(){UI.modePick=null;UI.v2=null;UI.step='';closeModal();titleScreen();},
 v2mode(k){UI.modePick=k;UI.step='';UI.v2=null;titleScreen();},
 v2new(k){if(!freeSlot())return nope('All six save slots are occupied. Delete a save first.');v2NewSetup(k);},
 v2tier(k){const t=V2TIERS.find(x=>x.id===k);if(!t)return;UI.v2.tier=k;UI.v2.atts=t.free?testAtt(7):v2SeedBuild(t);UI.v2.iq=7;UI.v2.pk={unlimited:3,great:2,good:2,scraps:1}[k];UI.v2.step='build';titleScreen();},
 v2attr(k,n){v2CaptureName();let a=UI.v2.atts;if(!V2ATTR.includes(k))return;const v=clamp(a[k]+ +n,v2Min(),v2Max(k));if(+n>0&&v2Spend(a)>=v2Tier().budget)return;a[k]=v;titleScreen();},
 v2pot(i){v2CaptureName();if(QB_POT[+i])UI.v2.pk=+i;titleScreen();},
 v2reset(){v2CaptureName();UI.v2.atts=Object.fromEntries(V2ATTR.map(k=>[k,1]));titleScreen();},
 v2balanced(){v2CaptureName();UI.v2.atts=v2SeedBuild(v2Tier());titleScreen();},
 v2role(k){v2CaptureName();if(V2ROLES[k])UI.v2.role=k;titleScreen();},
 v2step(k){v2CaptureName();UI.v2.step=k;titleScreen();},
 v2team(i){UI.v2.team=+i;titleScreen();},
 v2diff(i){UI.v2.diff=+i;titleScreen();},v2life(v){UI.v2.life=+v===1;titleScreen();},
 v2begin(){v2CaptureName();const s=UI.v2;const k=freeSlot();if(!k)return nope('No free save slot.');if(!s||!s.mode)return;slot=k;SND.init();v2Begin(s);UI.v2=null;UI.step='';UI.v2tab='home';L.v=200;save();openGame();}
});
function v2Identity(n){const a=n.trim().split(/\s+/);return {fn:a.shift()||'Alex',ln:a.join(' ')||'Morgan'};}
function v2MakeQB(s,pr){const p=makePlayer('QB',raw({pos:'QB',att:s.atts}),22,5);Object.assign(p,v2Identity(s.name),{career:true,age:22,exp:0,att:{...s.atts},pot:5,morale:78,cond:100,dr:{y:L.year,r:pr.round,n:pr.overall},num:12,car:[],st:{}});setAthleticCeilings(p);if(s.tier==='unlimited')p.iq=s.iq??8;else startRookie(p,Math.max(s.pk??2,potFrom(s.atts)),s.sd||1);body(p);L.pl[p.id]=p;return p;}
const v2NewCareer=(s,p,pr,tid)=>({pid:p.id,name:full(p),tier:s.tier,round:pr.round,pick:pr.pick,overall:pr.overall,life:s.life,xp:0,cash:0,brand:30,happiness:70,chemistry:55,agent:50,rookieSigned:false,history:[],contracts:[],event:null,lastTrain:'',notes:[],drafted:tid,chosen:s.team>=0});
function v2Begin(s){
 if(s.mode==='player'&&s.real&&!s.originYear)return r27Begin(s); // js/realcareer.js
 const first=s.team>=0?s.team:5;createLeague(first,s.diff,1,undefined,s.originYear||2026);T(first).coach=makeCoach(6);L.mode=s.mode;delete L.dyn;L.inbox=[];L.soon=[];L.bets=[];L.promises=[];L.goal=null;L.jobs=[];L.news=[];L.v=200;
 if(s.mode==='player'){
 const pr=s.originDraft||v2Projection(s.atts,V2TIERS.find(x=>x.id===s.tier));let tid=s.team;
 if(tid<0){const ordered=[...L.teams].sort((a,b)=>teamRate(a.id)-teamRate(b.id));tid=ordered[pr.pick-1].id;}
 L.me=tid;const p=v2MakeQB(s,pr);if(s.originUndrafted)joinUdfa(p,tid);else signTo(p,tid,ROOKIE_PAY[pr.round],4,1);p.exp=0;p.res=false;L.career=v2NewCareer(s,p,pr,tid);tidyTeam(tid);v2ProtectQB();rookiesNow();news(s.originUndrafted?'Undrafted: '+full(p)+' receives a free-agent opportunity with '+tname(tid)+'.':'Draft night: '+full(p)+' is selected by '+tname(tid)+' at pick '+pr.overall+'.',{big:1,p:p.id});
 }else{
 L.me=s.team>=0?s.team:ri(0,31);L.coachCareer={name:s.name,age:35,role:s.role,life:s.life,grade:65,trust:60,happiness:72,cash:0,history:[],notes:[],event:null,trainKey:'',sessions:0,featureYear:0,featured:[],played:0,lastEval:'',balance:0,contractYears:3,jobOffers:[]};v2ApplyCoach();news(tname(me())+' hires '+s.name+' as '+V2ROLES[s.role].toLowerCase()+'.',{big:1});
 }
 L.auto=0;staffSetup();fixNumbers();setStages();L.set.kr=0;L.set.pu=0;L.set.q=180;
}
function v2ProtectQB(){const p=v2QB();if(!p||p.tid<0)return;L.me=p.tid;if(healthy(p)){for(const q of roster(p.tid).filter(q=>q.pos==='QB'))q.res=q!==p;}else tidyTeam(p.tid);}
function v2ApplyCoach(){const c=L.coachCareer;if(!c)return;const t=T(me());if(c.role==='hc'){const old=t.coach, saved=c.hcStats||{};t.coach={...old,...v2Identity(c.name),player:true,age:c.age,yrs:9999,off:clamp(4+c.grade/25,4,8),def:clamp(4+c.grade/25,4,8),dev:6,mot:6,tot: saved.tot||[0,0,0,0],hs:saved.hs||[],w:t.w,l:t.l};}
 else if(c.role==='oc'){t.oc={...makeCoord('oc',6),...v2Identity(c.name),age:c.age,yrs:3,sk:clamp(4+c.grade/25,4,9)};}
}
// Career calendars, AI-only front offices, training and career consequences.
const v2Clock=()=>L.year+':'+L.phase+':'+(L.phase==='post'?L.round:L.phase==='off'?L.stage:L.week);
const v2Name=()=>v2Career()?.name||'';
function v2Note(s){const c=v2Career();if(!c)return;c.notes=[{y:L.year,w:weekLabel(),s},...(c.notes||[])].slice(0,30);}
function v2Featured(){const c=L.coachCareer;if(!c||c.featureYear===L.year)return;const weeks=[];for(let w=1;w<=18;w++){const g=L.sched?.[w]?.find(g=>g.h===me()||g.a===me());if(g)weeks.push({w,g,rank:teamRate(g.h===me()?g.a:g.h)+(isRival(g)?.7:0)});}
 const result=[];for(const [min,max] of [[1,4],[5,9],[10,13],[14,18]]){const a=weeks.filter(x=>x.w>=min&&x.w<=max).sort((x,y)=>y.rank-x.rank);if(a[0])result.push(a[0].w);}c.featured=result;c.featureYear=L.year;c.played=0;}
function v2CanPlay(){if(!myGame())return false;if(L.mode==='player')return v2QB()&&healthy(v2QB());const c=L.coachCareer;if(['oc','hc'].includes(c.role))return true;v2Featured();return L.phase==='post'?[1,3].includes(L.round):c.featured.includes(L.week);}
function v2Group(){const c=L.coachCareer;return c?roster(me()).filter(p=>V2GROUPS[c.role].includes(p.pos)).sort((a,b)=>a.res-b.res||raw(b)-raw(a)):[];}
function v2Preparation(){const c=v2Career();if(c.trainKey!==v2Clock()){c.trainKey=v2Clock();c.sessions=0;c.trained=[];}}
function v2GameRecord(g,G){
 if(v2Franchise()||!v2Career()||g.star)return;
 const i=g.h===me()?0:1,c=v2Career(),team=G.tm[i],won=G.sc[i]>G.sc[1-i],gs=G.box;
 if(L.mode==='player'){
  const p=v2QB(),s=gs[p.id];if(s){const grade=gameScore('QB',s);c.xp+=Math.max(1,Math.round(grade*.6)+(won?1:0));c.lastGrade=grade;c.lastGame={s:{...s},score:G.sc[i],opp:G.sc[1-i],y:L.year,w:weekLabel()};c.brand=clamp(c.brand+(grade>=8?2:grade<4?-1:0),0,100);c.chemistry=clamp(c.chemistry+(won?2:-1),0,100);}
 }else{
  const pos=c.role==='hc'?OFF_POS:V2GROUPS[c.role],a=Object.entries(gs).filter(([id])=>P(id)?.tid===me()&&pos.includes(P(id).pos)).map(([id,s])=>gameScore(P(id).pos,s)),best=a.length?avg(a):5;
  const stats=Object.entries(gs).filter(([id])=>P(id)?.tid===me()),pa=sum(stats.filter(([id])=>P(id).pos==='QB'),x=>x[1].pa||0),ra=sum(stats,x=>x[1].ra||0),qbRush=sum(stats.filter(([id])=>P(id).pos==='QB'),x=>x[1].ra||0),tg=sum(stats,x=>x[1].tg||0),most=Math.max(0,...stats.map(x=>x[1].tg||0));
  const total=pa+ra;let penalty=0;
  if(total>12&&G.played&&['qb','rb','wr'].includes(c.role)){
   if(pa/total>.82||ra/total>.76)penalty+=5;
   if(c.role==='qb'&&ra>8&&qbRush/ra>.72)penalty+=3;
   if(c.role==='wr'&&tg>10&&most/tg>.70)penalty+=3;
  }
  const n=clamp((best-5)*1.8+(won?1.6:-1.2)-penalty,-10,8);
  c.grade=clamp(c.grade+n,0,100);c.trust=clamp(c.trust+(won?1:-1)-penalty*.5,0,100);c.balance=clamp((c.balance||0)+penalty,0,100);c.lastEval=(penalty?'Imbalanced offense · −'+penalty+' review points':best>=7?'Your group impressed':'Performance recorded');c.lastGroupGrade=best;if(G.played)c.played=(c.played||0)+1;
  if(penalty)v2Note('Review: overly concentrated play calling hurt your evaluation by '+penalty+' points. Use the entire offense.');
 }
}
const V2PERSONAL=[
 {t:'A local brand calls',b:'Your agent has an offer for a community commercial. It pays, but costs recovery time.',o:[['Accept the sponsorship','Brand +8 · income +$0.15M','brand',8,'cash',.15,'fatigue',4],['Spend the day recovering','Condition +8','recovery',8],['Visit the youth football camp','Happiness +5 · chemistry +4','happiness',5,'chemistry',4]]},
 {t:'Friends and family in town',b:'The people closest to you have come to visit. Your schedule is already packed.',o:[['Make time for them','Happiness +9','happiness',9],['Hold a team dinner','Chemistry +8 · income −$0.02M','chemistry',8,'cash',-.02],['Stay in the film room','XP +4 · happiness −4','xp',4,'happiness',-4]]},
 {t:'A big interview request',b:'A sports reporter wants a sit-down interview about your young career.',o:[['Stay humble','Brand +4 · chemistry +3','brand',4,'chemistry',3],['Talk about your ambitions','Brand +9 · happiness +2','brand',9,'happiness',2],['Decline respectfully','Recovery +4','recovery',4]]},
 {t:'A teammate needs a lift',b:'A teammate is going through a tough week. He asks if you have some time to talk.',o:[['Make time after practice','Chemistry +7 · happiness +3','chemistry',7,'happiness',3],['Organize a group workout','Chemistry +3 · XP +3','chemistry',3,'xp',3],['Keep your routine','Recovery +3','recovery',3]]},
 {t:'Off-day plans',b:'Your calendar finally has a free day. How will you spend it?',o:[['Take a real rest day','Condition +10 · happiness +4','recovery',10,'happiness',4],['Work with a private coach','XP +5 · condition −5','xp',5,'fatigue',5],['Give back locally','Brand +5 · happiness +5','brand',5,'happiness',5]]},
 {t:'Agent strategy meeting',b:'Your agent asks how to approach your endorsements and future contract talks.',o:[['Prioritize football','Chemistry +4 · agent +4','chemistry',4,'agent',4],['Build your public image','Brand +8','brand',8],['Review future deals','Agent +8','agent',8]]},
 {t:'The long road trip',b:'An away game is coming. How will you handle the travel and the people waiting back home?',o:[['Call home and rest','Happiness +6 · condition +5','happiness',6,'recovery',5],['Extra film session','XP +4 · condition −3','xp',4,'fatigue',3],['Team bonding night','Chemistry +6','chemistry',6]]}
];
const V2COACHLIFE=[
 {t:'Dinner with family',b:'The team has a night off, and your family has made plans.',o:[['Keep the evening free','Happiness +9','happiness',9],['Finish the game plan','Trust +4 · happiness −4','trust',4,'happiness',-4]]},
 {t:'A coaching clinic invitation',b:'A regional coaching clinic wants you to speak this weekend.',o:[['Attend the clinic','Reputation +4','grade',4],['Rest and recharge','Happiness +7','happiness',7]]},
 {t:'A reporter asks about your future',b:'The team is gaining attention. A reporter asks where you want to go next.',o:[['Praise your colleagues','Trust +6','trust',6],['Speak about your ambition','Reputation +4','grade',4]]}
];
const V2PRO=[
 {t:'Offensive staff meeting',b:'The head coach wants to see better balance across the entire offense.',o:[['Emphasize balanced offense','Trust +4 · reputation +2','trust',4,'grade',2],['Develop the weakest area','Trust +2 · reputation +3','trust',2,'grade',3]]},
 {t:'Preparation under pressure',b:'The team is preparing for a particularly difficult opponent.',o:[['Focus on fundamentals','Trust +4','trust',4],['Ask for an intensive film session','Reputation +3 · happiness −2','grade',3,'happiness',-2]]},
 {t:'The GM asks your opinion',b:'The general manager asks which football priority matters most. The front office retains the final roster decision.',o:[['Prioritize protection','Trust +3 · offensive line confidence +3','trust',3,'opinion','OL'],['Prioritize offensive depth','Trust +3 · offensive confidence +3','trust',3,'opinion','O'],['Prioritize defensive depth','Trust +3 · defensive confidence +3','trust',3,'opinion','D']]}
];
function v2MakeEvent(){const c=v2Career();if(!c||c.event||L.phase!=='reg')return;const w=L.week;if(w<2||w>18)return;const k=L.year+':'+w;if(c.eventKey===k)return;c.eventKey=k;
 let event=null;if(L.mode==='player'&&c.life&&w%2===0)event=V2PERSONAL[(Math.floor(w/2)+L.year)%V2PERSONAL.length];
 if(L.mode==='coach'){if(w%3===0)event=V2PRO[(Math.floor(w/3)+L.year)%V2PRO.length];else if(c.life&&w%4===1)event=V2COACHLIFE[(w+L.year)%V2COACHLIFE.length];}
 if(event)c.event={...event,personal:V2PERSONAL.includes(event)||V2COACHLIFE.includes(event)};
}
function v2Effect(k,n){const c=v2Career(),p=v2QB();if(k==='fatigue'||k==='recovery'){if(p)p.cond=clamp(p.cond+(k==='recovery'?n:-n),0,100);return;}if(k==='opinion'){const pos=n==='OL'?['OT','IOL']:n==='O'?OFF_POS:DEF_POS;for(const p of roster(me()).filter(p=>pos.includes(p.pos)))p.morale=clamp(p.morale+3,0,100);c.gmOpinion=n;return;}if(k==='xp')c.xp=(c.xp||0)+n;else if(k==='cash')c.cash=Math.max(0,(c.cash||0)+n);else c[k]=clamp((c[k]||0)+n,0,100);}
function v2EventCard(){const c=v2Career(),e=c.event;if(!e)return;modal('<div class="moment v2event" data-required="v2event"><small class="moment-kicker">'+(e.personal?'PERSONAL LIFE':'COACHING STAFF')+'</small><h2>'+esc(e.t)+'</h2><p>'+esc(e.b)+'</p><div class="v2eventchoices">'+e.o.map((o,i)=>'<button data-a="v2answer|'+i+'"><b>'+esc(o[0])+'</b><small>'+esc(o[1])+'</small></button>').join('')+'</div>'+(e.personal?v2Button('v2offlife','Turn personal life off','v2subtle'):'')+'</div>');}
function v2Nominated(){const c=v2Career();if(!c||!L.night)return false;return L.night.list.some(a=>a.nom.some(x=>L.mode==='player'?x.id===c.pid:L.coachCareer.role==='hc'&&x.c?.player&&x.tid===me()));}
function v2StarSelected(){const p=v2QB();return !!p&&L.stars?.c?.[T(me()).conf]?.QB?.includes(p.id);}
function v2Moment(){const c=v2Career();if(!c)return '';if(L.mode==='player'&&!c.rookieSigned)return 'v2rookie';if(winnersDue())return 'winners';if(starsOn()&&L.mode==='player'&&v2StarSelected())return 'stars';if(nightOn()&&v2Nominated())return 'night';if(c.event)return 'v2event';return '';}
const v2oldShow=showMoment;
showMoment=function(kind=pendingMoment()){if(kind==='v2event')return v2EventCard();if(kind==='v2rookie')return v2RookieCard();return v2oldShow(kind);};
momentActions.v2event=['v2answer','v2offlife'];momentActions.v2rookie=['v2rookiesign'];
function v2RookieCard(){const c=L.career,p=v2QB();modal('<div class="moment v2event" data-required="v2rookie"><small class="moment-kicker">DRAFT NIGHT · ROUND '+c.round+' · PICK '+c.pick+'</small><div class="v2draftreveal">'+helmet(T(me()),110)+'<h2>'+esc(c.name)+'</h2><p>'+esc(tname(me()))+' selects you with pick #'+c.overall+'.</p></div><h3>Rookie contract</h3>'+line('Annual salary',money(p.con.sal))+line('Length',p.con.yrs+' years')+line('Total value',money(p.con.sal*p.con.yrs))+line('Starting job',campNeeded()?'You compete for it in camp':'Yours from week 1')+'<div class="row end">'+v2Button('v2rookiesign','Sign rookie contract','v2primary')+'</div></div>');}
function v2AfterWeek(phase,week){const c=v2Career();if(!c||v2Franchise())return;const p=v2QB();if(phase==='reg'){if(L.mode==='player'){c.cash=(c.cash||0)+(p?.con?.sal||0)/18;c.happiness=clamp(c.happiness+.4,0,100);v2ProtectQB();}else{c.cash=(c.cash||0)+.08;c.happiness=clamp(c.happiness+.25,0,100);}}
 else if(L.mode==='player')v2ProtectQB(); // healthy again in the playoffs or once the season is over
 if(L.phase==='reg')v2MakeEvent();if(L.phase==='off')c.event=null;
 if((L.phase==='off'||L.phase==='post'&&L.round===3)&&L.night&&!v2Nominated()&&!L.night.done){nightNews();L.night.done=1;}
}
const v2Finish=finishWeek;finishWeek=function(){const phase=L.phase,w=L.week;v2Finish();if(!v2Franchise())v2AfterWeek(phase,w);};
function v2CareerYear(){const c=v2Career(),p=v2QB(),t=T(me());if(c.history.some(x=>x.y===L.year))return;
 if(L.mode==='player'){c.history.unshift({y:L.year,team:t.id,rec:recStr(t),age:p.age,s:{...p.st},ovr:v2Overall(p.att),aw:(p.aw||[]).filter(a=>a.startsWith(L.year+' ')),rings:L.champ===me()?1:0});}
 else{c.history.unshift({y:L.year,team:t.id,rec:recStr(t),role:c.role,age:c.age,grade:Math.round(c.grade),champ:L.champ===me(),played:c.played||0});c.age++;c.contractYears=Math.max(0,(c.contractYears||3)-1);if(c.role==='hc'&&t.coach.player)c.hcStats={tot:[...(t.coach.tot||[0,0,0,0])],hs:[...(t.coach.hs||[])]};}
}
function v2ContractOffers(){const p=v2QB(),c=L.career;if(!p||p.con?.yrs>0)return;const val=clamp(market(p),1.5,MAX_SAL.QB),cur=T(me()),tms=L.teams.map(t=>{const qs=roster(t.id).filter(x=>x.pos==='QB'&&x.id!==p.id).sort((a,b)=>raw(b)-raw(a));const best=qs[0],need=best?raw(p)-raw(best):3,room=Math.max(0,capRoom(t.id)+(t.id===cur.id?p.con?.sal||0:0));return {t:t.id,need,room,rank:need*2+room/35+(t.id===cur.id?2:0),record:recStr(t)};}).sort((a,b)=>b.rank-a.rank);
 const a=[tms.find(x=>x.t===cur.id),...tms.filter(x=>x.t!==cur.id&&x.room>=3).slice(0,4)].filter(Boolean);
 c.offers=a.map((o,i)=>{let sal=Math.round(clamp(Math.min(Math.max(1.5,o.room-2),val*(i===0?.95:1.02+i*.035)),1.5,MAX_SAL.QB)*10)/10;return {t:o.t,sal,yrs:raw(p)>=3.5?3+i%2:2+i%2,record:o.record};});c.contractNeeded=true;v2Note('Your contract expired. Your agent has secured '+c.offers.length+' offers.');
}
function v2CoachOffers(){const c=L.coachCareer,role=c.role,good=c.grade>=74&&c.trust>=52,bad=c.grade<40;
 const next=role==='hc'?'hc':role==='oc'?'hc':'oc',down=role==='hc'?'oc':role==='oc'?'qb':role;
 const current={t:me(),role:bad?down:role,label:bad?'Reassignment':'Extend with current staff',yrs:3};
 const clubs=L.teams.filter(t=>t.id!==me()).sort((a,b)=>winPct(a)-winPct(b));c.jobOffers=[current];
 if(good&&next!==role)c.jobOffers.push({t:me(),role:next,label:'In-house promotion',yrs:3});
 if(good||c.contractYears<=0||bad){const a=clubs.slice(0,8);for(let i=0;i<2;i++){const t=a[(L.year+i*3)%a.length];if(t)c.jobOffers.push({t:t.id,role:good?next:bad?down:role,label:good&&next!==role?'Promotion offer':'New opening',yrs:3});}}
 c.jobNeeded=true;
}
function v2BeforeMarket(){const c=v2Career();v2CareerYear();if(L.stage==='review')nextStage();if(L.stage==='coach'){nextStage();if(L.mode==='player'){if(v2QB()?.con?.yrs===0&&!c.contractNeeded)v2ContractOffers();}else if(!c.jobNeeded)v2CoachOffers();}L.inbox=[];save();render();}
function v2RunMarket(){const c=v2Career();if(c.contractNeeded||c.jobNeeded)return nope('Decide your own contract or coaching job first.');let n=0;while(L.phase==='off'&&['resign','fa1','fa2','fa3'].includes(L.stage)&&n++<9){L.final=[];nextStage();}L.inbox=[];save();render();}
function v2RunDraft(){const c=v2Career();if(L.stage==='draft'||L.stage==='udfa'){while(L.phase==='off'&&['draft','udfa'].includes(L.stage)){const old=L.stage;nextStage();if(L.phase==='off'&&L.stage===old)break;}}
 if(L.phase==='pre'){for(const t of L.teams)v2FillTeam(t.id);c.trainKey='';c.sessions=0;c.event=null;c.contractNeeded=false;c.jobNeeded=false;c.balance=0;c.featureYear=0;L.inbox=[];if(L.mode==='coach'){v2ApplyCoach();v2Featured();}else v2ProtectQB();v2Note('A new season begins in '+tname(me())+'.');}
 save();render();}
function v2AcceptContract(i){const c=L.career,p=v2QB(),o=c.offers?.[i];if(!c.contractNeeded||!o)return;const old=me();p.lastTid=old;L.me=o.t;signTo(p,o.t,o.sal,o.yrs);p.career=true;p.res=false;c.contracts.unshift({y:L.year+1,t:o.t,sal:o.sal,yrs:o.yrs});c.contractNeeded=false;c.offers=[];tidyTeam(o.t);v2ProtectQB();if(old!==o.t){tidyTeam(old);fillHoles(old,3);}v2Note('Signed '+o.yrs+' years with '+tname(o.t)+' at '+money(o.sal)+' per year.');news(c.name+' signs with '+tname(o.t)+'.',{p:p.id,big:1});closeModal();save();render();}
function v2AcceptJob(i){const c=L.coachCareer,o=c.jobOffers?.[i];if(!o||!c.jobNeeded)return;const old=T(me()),prior=c.role;if(old.coach.player){c.hcStats={tot:[...(old.coach.tot||[])],hs:[...(old.coach.hs||[])]};old.coach.player=false;old.coach.yrs=2;}L.me=o.t;c.role=o.role;c.contractYears=o.yrs;c.jobNeeded=false;c.jobOffers=[];if(prior!==o.role)c.grade=clamp(c.grade*.55+30,43,88);v2ApplyCoach();v2Note(o.label+': '+V2ROLES[o.role]+' in '+tname(o.t)+'.');news(c.name+' accepts a role as '+V2ROLES[o.role].toLowerCase()+' with '+tname(o.t)+'.',{big:1});closeModal();save();render();}
// Role-specific screens. No franchise office, trades, free-agent bidding or roster edits are exposed in career modes.
function v2Rows(rows){return '<div class="v2rows">'+rows.join('')+'</div>';}
function v2PlayerRows(ps){return v2Rows(ps.map(p=>'<button class="v2playerrow" data-a="v2profile|'+p.id+'"><b>'+spotOf(p)+'</b><span>'+esc(full(p))+'<small>'+p.age+' yrs · '+(p.res?'Reserve':'Starter')+(p.career?' · You':'')+(p.st?.gp?' · '+esc(seasonLine(p)):'')+'</small></span><strong>'+ovrNow(p)+'</strong></button>'));}
function v2ScheduleRows(limit=18){if(L.phase==='off')return '<p class="v2muted">Season complete.</p>';const c=L.coachCareer;if(c)v2Featured();const games=[];for(let w=1;w<=18;w++){const g=L.sched?.[w]?.find(g=>g.h===me()||g.a===me());if(!g){games.push({w,html:'<div class="v2schedulegame"><b>WK '+w+'</b><span>Bye week</span><small>REST</small></div>'});continue;}const o=T(g.h===me()?g.a:g.h),us=g.h===me()?g.hs:g.as,them=g.h===me()?g.as:g.hs,featured=c&&!['oc','hc'].includes(c.role)&&c.featured.includes(w),status=g.hs!==undefined?(us>them?'W':us<them?'L':'T')+' '+us+'–'+them:featured?'FEATURED':'UPCOMING';games.push({w,html:'<div class="v2schedulegame '+(L.phase==='reg'&&L.week===w?'current':'')+'"><b>WK '+w+'</b>'+helmet(o,30)+'<span>'+(g.h===me()?'vs ':'at ')+esc(tname(o))+'</span><small class="'+(featured?'v2yellow':'')+'">'+status+'</small></div>'});}
 const selected=limit===18?games:games.filter(x=>x.w>=Math.max(1,L.week-1)).slice(0,limit);return v2Rows(selected.map(x=>x.html));}
function v2Home(){
 if(v2Career().done)return endPage();
 const c=v2Career(),t=T(me()),p=v2QB(),g=myGame(),on=L.phase==='reg'||L.phase==='post',featured=on&&v2CanPlay(),opp=g&&T(g.h===me()?g.a:g.h),role=L.mode==='player'?'Quarterback':V2ROLES[c.role];let hero,task,stats;
 if(p){hero='<div class="v2hero"><div class="v2heronum">'+v2Overall(p.att)+'<small>OVERALL</small>'+(L.career.done||isTest(p)?'':'<small class="cxpot">'+reachBar(p)+'</small>')+'</div><div class="v2heroname"><small>QB · #'+p.num+' · '+p.age+' YEARS OLD</small><h2>'+esc(c.name)+'</h2><p>'+esc(tname(me()))+' · '+t.w+'-'+t.l+' · '+(p.inj&&!p.inj.play?esc(p.inj.n||'Injured'):c.bench?'Benched':p.res?'Backup':'Available')+'</p></div>'+helmet(t,80)+'</div>';
 stats=ciSeasonPanel(p)+ciTeamPanel();
 }else{hero='<div class="v2hero"><div class="v2heronum">'+Math.round(c.grade)+'<small>REPUTATION</small>'+v2Meter(c.grade)+'</div><div class="v2heroname"><small>'+esc(V2SHORT[c.role].toUpperCase())+' · AGE '+c.age+'</small><h2>'+esc(c.name)+'</h2><p>'+esc(tname(me()))+' · '+recStr(t)+'</p></div>'+helmet(t,80)+'</div>';
 stats=ciTeamPanel()+'<div class="v2statgrid">'+v2Stat('Staff trust',Math.round(c.trust))+v2Stat('Last game',c.ex?gradeW(c.ex.n):'—')+v2Stat('Games you called',c.played||0)+v2Stat('Experience',c.history.length+' yrs')+'</div>';}
 if(L.phase==='pre'){task='<div class="v2match"><div>'+helmet(t,64)+'</div><div><small>PRESEASON · '+L.year+'</small><h2>Season kickoff</h2><p>'+(p?'Your rookie deal and weekly preparation start here.':'Prepare your unit before opening day.')+'</p></div>'+v2Button('v2advance','Start season','v2primary')+'</div>';}
 else if(L.phase==='off'){let name='Season review',desc='Review the year. Your AI front office takes care of the roster.',action='v2review',label='Review season';
  if(c.contractNeeded){name='Free agency';desc='Choose your own next professional contract.';action='v2contracts';label='View offers';}
  else if(c.jobNeeded){name='Coaching carousel';desc='Decide your next role. The GM still runs personnel.';action='v2jobs';label='View jobs';}
  else if(['resign','fa1','fa2','fa3'].includes(L.stage)){name='League free agency';desc='AI management handles signings and negotiations while you prepare for the season.';action='v2market';label='Advance league';}
  else if(['draft','udfa'].includes(L.stage)){name='Draft & training camp';desc='Your AI front office selects prospects. Review the next season after the draft.';action='v2draft';label='Run draft & camp';}
  task='<div class="v2match"><div class="v2calendaricon">'+L.year+'</div><div><small>OFFSEASON</small><h2>'+name+'</h2><p>'+desc+'</p></div>'+v2Button(action,label,'v2primary')+'</div>';
 }else if(g){task='<div class="v2match"><div>'+helmet(opp,80)+'</div><div><small>'+esc(weekLabel().toUpperCase())+(L.mode==='coach'&&!['oc','hc'].includes(c.role)&&featured?' · FEATURED ASSIGNMENT':'')+'</small><h2>'+(g.h===me()?'vs ':'at ')+esc(tname(opp))+'</h2><p>'+recStr(opp)+' · '+(L.mode==='player'&&!featured?(c.bench?'Benched — coach decides the starting lineup':p?.inj&&!p.inj.play?'Injured — medical staff decides availability':p?.res?'Backup — coach decides the starting lineup':'Inactive — not available for this game'):featured?'You can take the field.':'Your assignment is simulated by the coaching staff.')+'</p>'+wxLine(g)+'</div><div class="v2row">'+v2Button('v2advance','Sim')+(featured?v2Button('v2play','Play game','v2primary'):'')+'</div></div>';}
 else task='<div class="v2match"><span class="v2calendaricon">BYE</span><div><small>'+esc(weekLabel())+'</small><h2>'+ (L.phase==='post'?'League playoffs':'Rest week')+'</h2><p>No scheduled game for your team.</p></div>'+v2Button('v2advance','Advance','v2primary')+'</div>';
 const rec=(c.notes||[]).slice(0,1).map(n=>'<div class="v2newsrow"><small>'+esc(n.w||'')+' · '+n.y+'</small><p>'+esc(n.s)+'</p></div>').join('');
 return task+hero+stats+careerHome()+'<div class="cxtwo">'+ciStandings()+ciLeaders()+'</div><div class="v2dashboardgrid">'+ciNext(4)+(rec?v2Panel('Career update',rec):'')+'</div>';
}

function v2TrainingPage(){
 const c=v2Career();v2Preparation();if(c.done)return endPage();
 if(L.mode==='coach'&&opt('dev'))return devPage();
 if(L.mode==='player'){const p=v2QB(),key=v2Clock(),done=c.lastTrain===key,cost=6,phase=L.phase!=='off';
 const prep=v2Panel('Weekly preparation','<p>Train once per calendar week. Games and personal decisions also earn XP. Upgrades change your actual attributes in the simulation.</p><div class="v2row">'+v2Button('v2practice|film','Film session · +4 XP',done||!phase?'disabled':'')+v2Button('v2practice|field','Field drill · +5 XP',done||!phase?'disabled':'')+v2Button('v2practice|rest','Recovery · +12 condition',done||!phase?'disabled':'')+'</div><p class="v2muted">'+(done?'This week’s preparation is complete.':'Choose one session this week.')+'</p>');
 if(isTest(p))return testPage();
 if(opt('dev'))return qbTraining(prep);
 return '<div class="v2statgrid">'+v2Stat('XP available',c.xp)+v2Stat('Condition',Math.round(p.cond)+'%')+v2Stat('Overall',polOverall(p))+v2Stat('Potential',potOvr(p))+'</div>'+prep+v2Panel('Upgrade attributes','<div class="v2attributes">'+V2ATTR.map(k=>'<div class="v2attribute"><span>'+ATTR[k]+'</span>'+v2Meter(p.att[k],10)+'<strong>'+p.att[k].toFixed(1)+'</strong><button data-a="v2upgrade|'+k+'" '+(c.xp<v2UpgradeCost(k)||p.att[k]>=qbCap(k)-.001?'disabled':'')+'>+ '+v2UpgradeStep(k)+' / '+v2UpgradeCost(k)+' XP</button></div>').join('')+'</div>');
 }
 if(c.role==='hc')return v2Panel('Head coach evaluation','<div class="v2statgrid">'+v2Stat('Job security',Math.round(jobSafety()))+v2Stat('Trust',Math.round(c.trust))+v2Stat('Last group grade',(c.lastGroupGrade||0).toFixed(1))+v2Stat('Role',V2SHORT[c.role])+'</div><p>Position coaches and coordinators manage individual development. You set schemes, lead games and give opinions to the front office.</p>'+v2Button('v2tab|schemes','Review schemes','v2primary'));
 const max=c.role==='oc'?2:4,left=Math.max(0,max-c.sessions),players=v2Group();
 return '<div class="v2statgrid">'+v2Stat('Sessions left',left+' / '+max)+v2Stat('Group',V2SHORT[c.role])+v2Stat('Review',Math.round(c.grade))+v2Stat('Trust',Math.round(c.trust))+'</div>'+v2Panel('Your position group','<p>Train players individually. A session improves a selected attribute and costs some condition. Each player can receive one individual drill per week.</p><div class="v2row">'+v2Button('v2unit|tech','Group technique')+v2Button('v2unit|rest','Group recovery')+'</div><div class="v2trainlist">'+players.map(p=>'<div class="v2trainrow"><div><small>'+spotOf(p)+(p.res?' · Reserve':'')+'</small><b>'+esc(full(p))+'</b><small>'+Math.round(p.cond)+'% condition · '+ovrT(p)+'</small></div>'+v2Button('v2drill|'+p.id,(c.trained||[]).includes(p.id)?'Trained':'Individual drill','v2subtle')+'</div>').join('')+'</div>')+(c.role==='rb'?v2Panel('Carry distribution','<p>Starting back gets the chosen share of ordinary carries; special down-and-distance roles still apply.</p><div class="v2row">'+[50,55,60,65,70,75,80].map(n=>v2Button('v2split|'+n,n+'/'+(100-n),T(me()).rb.split===n?'selected':'')).join('')+'</div>'):'');
}
function v2SchemesPage(){const c=L.coachCareer,t=T(me());if(!c)return '';const group=['qb','rb','wr'].includes(c.role);
 const section=(n,k,obj,sel)=>v2Panel(n,'<p>'+ (group?'Recommend a scheme. The head coach decides whether to adopt it.':'Your selection immediately changes the team’s strategy.')+'</p><div class="v2schemegrid">'+Object.keys(obj).map(s=>'<button class="v2role '+(s===sel?'selected':'')+'" data-a="v2scheme|'+k+'|'+s+'"><h2>'+esc(s)+'</h2><small>'+(s===sel?'Current scheme':group?'Recommend':'Select scheme')+'</small></button>').join('')+'</div>');
 return section(group?'Offensive scheme recommendation':'Offensive scheme','o',O_SCHEME,t.coach.os)+(c.role==='hc'?section('Defensive scheme','d',D_SCHEME,t.coach.ds):'')+v2Panel('Staff relationships',v2Stat('Trust',Math.round(c.trust))+v2Stat('Coaching reputation',Math.round(c.grade))+'<p class="v2muted">Your decisions and game balance shape future promotions, extensions and demotions.</p>');
}
function v2ContractsPage(){const c=L.career,p=v2QB();if(!p)return '<p>Career completed.</p>';return v2Panel('Your current contract','<div class="v2statgrid">'+v2Stat('Club',esc(tname(me())))+v2Stat('Annual salary',money(p.con?.sal||0))+v2Stat('Years remaining',p.con?.yrs||0)+v2Stat('Career earnings',money(c.cash||0))+'</div><p>'+(p.con?.yrs>0?'You are under contract. When the deal expires, your agent will bring offers from interested clubs.':'Your agent is negotiating your next deal.')+'</p>')+(c.contractNeeded?v2Panel('Contract offers',c.offers.map((o,i)=>'<div class="v2offer">'+helmet(T(o.t),48)+'<div><b>'+esc(tname(o.t))+'</b><small>'+o.record+' · '+o.yrs+' years</small></div><strong>'+money(o.sal)+'/yr</strong>'+v2Button('v2sign|'+i,'Sign','v2primary')+'</div>').join('')):'')+v2Panel('Contract history',(c.contracts||[]).map(o=>'<div class="v2offer">'+helmet(T(o.t),40)+'<div><b>'+o.y+' · '+esc(tname(o.t))+'</b><small>'+o.yrs+' years</small></div><strong>'+money(o.sal)+'/yr</strong></div>').join('')||'<p class="v2muted">Sign your rookie deal to begin.</p>');}
function v2JobsPage(){const c=L.coachCareer;if(!c.jobNeeded||c.mkt)return jobsPage();return v2Panel('Your coaching job','<div class="v2statgrid">'+v2Stat('Role',V2SHORT[c.role])+v2Stat('Age',c.age)+v2Stat('Contract',c.contractYears+' years')+v2Stat('Review',Math.round(c.grade))+'</div><p>There are no front-office responsibilities. Your career is evaluated by group performance, team success, balanced play calling, and leadership.</p>')+(c.jobNeeded?v2Panel('Available jobs',c.jobOffers.map((o,i)=>'<div class="v2offer">'+helmet(T(o.t),48)+'<div><b>'+esc(tname(o.t))+' · '+esc(V2ROLES[o.role])+'</b><small>'+esc(o.label)+' · '+o.yrs+' years</small></div>'+v2Button('v2job|'+i,'Accept','v2primary')+'</div>').join('')):'<p class="v2muted">Coaching openings and promotions are evaluated each offseason.</p>');}
function v2HistoryPage(){return opt('legacy')?legacyPage(v2HistoryBase()):v2HistoryBase();}
function v2HistoryBase(){const c=v2Career(),p=v2QB();
 const rows=c.history.map(h=>'<div class="v2historyrow"><b>'+h.y+'</b>'+helmet(T(h.team),38)+'<div><b>'+esc(tname(h.team))+'</b><small>'+esc(h.rec)+' · Age '+h.age+(h.role?' · '+V2ROLES[h.role]:'')+'</small></div><strong>'+(h.s?v2Num(h.s.py)+' YDS · '+v2Num(h.s.ptd)+' TD':Math.round(h.grade)+' REVIEW')+'</strong>'+(h.champ||h.rings?'<span class="v2yellow">CHAMPION</span>':'')+'</div>');
 const career=p?addSt([...(p.car||[]).map(x=>x.s),p.st||{}]):null;
 return (p?'<div class="v2statgrid">'+v2Stat('Career passing yards',v2Num(career.py))+v2Stat('Career TD',v2Num(career.ptd))+v2Stat('Pro Bowls',p.as||0)+v2Stat('Rings',p.rg||0)+'</div>':'<div class="v2statgrid">'+v2Stat('Seasons coached',c.history.length)+v2Stat('Championships',c.history.filter(x=>x.champ).length)+v2Stat('Current position',V2SHORT[c.role])+v2Stat('Age',c.age)+'</div>')+v2Panel('Season history',rows.join('')||'<p class="v2muted">Your history begins at the end of your first season.</p>')+(p?v2Panel('Honors',(p.aw||[]).map(a=>'<p class="v2yellow">'+esc(a)+'</p>').join('')||'<p>No awards yet.</p>'):'')+v2Panel('Career diary',(c.notes||[]).map(n=>'<div class="v2newsrow"><small>'+n.y+' · '+esc(n.w)+'</small><p>'+esc(n.s)+'</p></div>').join('')||'<p>No entries yet.</p>');
}
function v2LeaguePage(){const all=Object.values(L.pl).filter(p=>p.tid>=0&&p.st?.gp),key=UI.v2metric||'py',metrics={py:'Passing yards',ptd:'Pass TD',ry:'Rushing yards',rtd:'Rush TD',rcy:'Receiving yards',rctd:'Rec TD',sk:'Sacks',int:'Interceptions'};return '<div class="v2dashboardgrid">'+v2Panel('Standings',v2Rows([...L.teams].sort((a,b)=>winPct(b)-winPct(a)||b.pf-a.pf).map((t,i)=>'<div class="v2schedulegame '+(t.id===me()?'current':'')+'"><b>'+ (i+1)+'</b>'+helmet(t,27)+'<span>'+esc(tname(t))+'</span><strong>'+recStr(t)+'</strong></div>')))+v2Panel('Stat leaders','<div class="v2row">'+Object.entries(metrics).map(([k,n])=>v2Button('v2metric|'+k,n,k===key?'selected':'')).join('')+'</div>'+v2Rows(all.sort((a,b)=>(b.st[key]||0)-(a.st[key]||0)).slice(0,15).map((p,i)=>'<button class="v2playerrow" data-a="v2profile|'+p.id+'"><b>'+ (i+1)+'</b><span>'+esc(full(p))+'<small>'+T(p.tid).ab+' · '+spotOf(p)+'</small></span><strong>'+v2Num(p.st[key])+'</strong></button>')))+'</div>';}
function v2SettingsPage(){return '<div class="cxsetup">'+systemsHtml(L.mode)+'</div>'+v2Panel('Game options','<div class="v2setting"><div><b>Quarter length</b><small>Time per quarter for live games.</small></div><div class="v2row">'+[120,180,240,300].map(n=>v2Button('v2quarter|'+n,n/60+' min',L.set.q===n?'selected':'')).join('')+'</div></div><div class="v2setting"><div><b>Sound</b></div><div class="v2row">'+v2Button('v2sound|1','On',L.set.sound?'selected':'')+v2Button('v2sound|0','Off',!L.set.sound?'selected':'')+'</div></div><div class="v2row">'+v2Button('backup','Export backup')+v2Button('newgame','Save & exit','v2primary')+'</div>');}
function v2CareerPage(){const c=v2Career();if(L.mode==='player'&&!c?.done)qbReady();if(!c)return v2Shell('Career unavailable','','<p>Load a valid career save.</p>',v2Button('newgame','Main menu'));const player=L.mode==='player',tab=UI.v2tab||'home',titles={home:player?'My Career':'Coach Career',training:player?isTest(v2QB())?'Ratings':'Training':'Development',schemes:'Schemes',contracts:'Contracts',jobs:'Coaching career',history:'Career history',league:'League',roster:'Team roster',schedule:'Schedule',settings:'Settings',...careerTitles};
 const funcs={home:v2Home,training:v2TrainingPage,schemes:v2SchemesPage,contracts:v2ContractsPage,jobs:v2JobsPage,history:v2HistoryPage,league:v2LeaguePage,roster:()=>v2Panel('Players',v2PlayerRows(roster(me()).sort((a,b)=>POS.indexOf(a.pos)-POS.indexOf(b.pos)||a.res-b.res||raw(b)-raw(a)))),schedule:()=>v2Panel('Season schedule',v2ScheduleRows()),settings:v2SettingsPage,...careerTabs};
 const nav=careerNav();
 const content=(funcs[tab]||v2Home)();const at=nav.find(n=>n[0]===tab||n[2]?.some(x=>x[0]===tab)),subs=at?.[2]?'<div class="cxsub" role="group">'+at[2].map(([k,n])=>v2Button('v2tab|'+k,n,tab===k?'selected':'')).join('')+'</div>':'';
 return v2Shell(titles[tab]||titles.home,L.year+' · '+esc(weekLabel())+' · '+esc(v2Name())+' · '+(player?'QB':V2ROLES[c.role]),subs+content,nav.map(n=>v2Button('v2tab|'+n[0],n[1],n===(at||nav[0])?'selected':'')).join(''),player?'MY CAREER':'COACH CAREER').replace('class="v2foot"','class="v2foot cxnav" style="--n:'+(nav.length<6?nav.length:Math.ceil(nav.length/2))+'"');}
const v2BaseRender=render;
render=()=>{if(!L||v2Franchise())return v2BaseRender();theme();UI.view='home';$('#app').innerHTML=v2CareerPage();scheduleMoment();};
function v2ChangeTab(k){if(v2Franchise())return;const allow=['home','training','history','league','roster','schedule','settings',L.mode==='player'?'contracts':'schemes',...(L.mode==='coach'?['jobs']:[])];if(!allow.includes(k))return;UI.v2tab=k;closeModal();render();}
function v2IsReady(){const m=pendingMoment();if(m){showMoment(m);return false;}return true;}
// A career has no roster screen, so no GM leaves a position empty: with no cap room left there is still somebody who plays for the minimum.
function v2FillTeam(tid=me()){tidyTeam(tid);fillHoles(tid,9);for(const pos of POS)while(activeN(tid,pos)<LIMIT[pos]){let b=faPool().filter(p=>p.pos===pos&&healthy(p)).sort((x,y)=>raw(x)-raw(y)).find(p=>raw(p)>1.2);if(!b){b=makePlayer(pos,1.5,ri(24,29));L.pl[b.id]=b;}signTo(b,tid,1,1);b.res=false;}tidyTeam(tid);}
function v2PrepRoster(){if(v2Franchise())return;v2FillTeam();stopGap(me());if(L.mode==='player')v2ProtectQB();}
function v2Advance(){if(!v2IsReady())return;UI.v2tab='home';if(L.phase==='pre'){v2PrepRoster();kickoffSeason();if(L.mode==='coach')v2Featured();save();render();return;}
 if(L.phase==='off')return v2BeforeMarket();const g=myGame();if(!g){finishWeek();save();render();return;}v2PrepRoster();wrapUp(g,simOut(newGame(g.h,g.a,{po:L.phase==='post'})));}
function v2Play(){if(!v2IsReady()||!v2CanPlay())return;v2PrepRoster();UI.v2tab='home';Game.start(myGame());}
Object.assign(ACT,{
 v2tab:v2ChangeTab,v2advance:v2Advance,v2play:v2Play,
 v2rookiesign(){const c=L.career,p=v2QB();if(!c||c.rookieSigned)return;c.rookieSigned=true;c.contracts.unshift({y:L.year,t:me(),sal:p.con.sal,yrs:p.con.yrs});v2Note('Signed your first professional contract.');closeModal();save();render();},
 v2answer(i){const c=v2Career(),e=c?.event,o=e?.o[+i];if(!o)return;for(let n=2;n<o.length;n+=2)v2Effect(o[n],o[n+1]);v2Note(e.t+': '+o[0]);c.event=null;closeModal();save();render();},
 v2offlife(){const c=v2Career();c.life=false;c.event=null;closeModal();save();render();},
 v2lifeset(n){const c=v2Career();c.life=!!+n;if(!c.life&&c.event?.personal)c.event=null;save();render();},
 v2review(){if(v2IsReady())v2BeforeMarket();},v2market(){if(v2IsReady())v2RunMarket();},v2draft(){if(v2IsReady())v2RunDraft();},
 v2contracts(){v2ChangeTab('contracts');},v2jobs(){v2ChangeTab('jobs');},
 v2sign(i){if(L.mode!=='player')return;v2AcceptContract(+i);UI.v2tab='home';render();},
 v2job(i){if(L.mode!=='coach')return;v2AcceptJob(+i);UI.v2tab='home';render();},
 v2practice(k){const c=L.career,p=v2QB();if(!c||!p||L.phase==='off'||c.lastTrain===v2Clock())return nope('Preparation already completed or unavailable.');c.lastTrain=v2Clock();if(k==='film'){c.xp+=4;p.cond=clamp(p.cond-1,0,100);}if(k==='field'){c.xp+=5;p.cond=clamp(p.cond-5,0,100);}if(k==='rest')p.cond=clamp(p.cond+12,0,100);v2Note('Weekly preparation: '+k);save();render();},
 v2upgrade(k){const c=L.career,p=v2QB();if(!c||!V2ATTR.includes(k)||c.xp<v2UpgradeCost(k)||p.att[k]>=qbCap(k)-.001)return;c.xp-=v2UpgradeCost(k);trainRating(p,k,v2UpgradeStep(k));save();render();toast(ATTR[k]+' improved.');},
 v2drill(id){const c=L.coachCareer,p=P(+id);if(!c||!p||!v2Group().includes(p)||L.phase==='off')return;v2Preparation();if(c.sessions>=(c.role==='oc'?2:4)||(c.trained||[]).includes(p.id))return nope('No individual drill available for this player this week.');modal('<h2>Train '+esc(full(p))+'</h2><p>Select an attribute. The extra work improves skill but costs condition.</p><div class="v2row">'+Object.keys(WEIGHT[p.pos]).map(k=>v2Button('v2train|'+p.id+'|'+k,ATTR[k]+' '+p.att[k].toFixed(1))).join('')+'</div><div class="row end">'+v2Button('close','Cancel')+'</div>');},
 v2train(id,k){const c=L.coachCareer,p=P(+id);if(!c||!p||!v2Group().includes(p)||!WEIGHT[p.pos][k]||L.phase==='off')return;v2Preparation();if(c.sessions>=(c.role==='oc'?2:4)||c.trained.includes(p.id))return;c.sessions++;c.trained.push(p.id);trainRating(p,k,(c.role==='oc'?.22:.34)*(p.age>29?.55:1)*(ABS_ATTR[k]?.2:1));p.cond=clamp(p.cond-4,0,100);c.grade=clamp(c.grade+.4,0,100);v2Note('Training: '+full(p)+' worked on '+ATTR[k]+'.');closeModal();save();render();},
 v2unit(k){const c=L.coachCareer;if(!c||c.role==='hc'||L.phase==='off')return;v2Preparation();if(c.sessions>=(c.role==='oc'?2:4))return nope('All sessions used this week.');c.sessions++;for(const p of v2Group()){if(k==='rest')p.cond=clamp(p.cond+5,0,100);else{const a=Object.keys(WEIGHT[p.pos]).sort((x,y)=>WEIGHT[p.pos][y]-WEIGHT[p.pos][x])[0];trainRating(p,a,(c.role==='oc'?.06:.10)*(p.age>29?.55:1)*(ABS_ATTR[a]?.2:1));p.cond=clamp(p.cond-2,0,100);}}c.trust=clamp(c.trust+.4,0,100);save();render();toast(k==='rest'?'Recovery session complete.':'Group technique improved.');},
 v2split(n){if(L.mode!=='coach'||L.coachCareer.role!=='rb')return;T(me()).rb.split=clamp(+n,50,80);save();render();},
 v2scheme(k,n){const c=L.coachCareer;if(!c||k==='d'&&c.role!=='hc'||!(k==='o'?O_SCHEME:D_SCHEME)[n]||!$('#game').hidden)return;const coach=T(me()).coach;if(['qb','rb','wr'].includes(c.role)){if(c.schemeKey===v2Clock())return nope('You already made a scheme recommendation this week.');c.schemeKey=v2Clock();const ok=chance(clamp(.3+c.trust/150,.3,.9));if(ok){coach.os=n;c.trust=clamp(c.trust+2,0,100);}v2Note('Scheme recommendation: '+n+' — '+(ok?'accepted by head coach.':'head coach kept current system.'));toast(ok?'Head coach accepted your recommendation.':'The head coach kept the current scheme.');}else coach[k==='o'?'os':'ds']=n;save();render();},
 v2metric(k){UI.v2metric=k;render();},v2difficulty(i){L.diff=+i;save();render();},v2quarter(n){L.set.q=+n;save();render();},v2sound(n){L.set.sound=+n;save();render();},
 v2last(){if(L.last)boxCard(L.last);},
 v2profile(id){const p=P(+id);if(!p)return;modal('<h2>'+esc(full(p))+' · '+spotOf(p)+'</h2><p>'+esc(p.tid>=0?tname(p.tid):'Free agent')+' · '+p.age+' years old</p>'+line('Drafted',esc(draftLabel(p)))+line('Now',ovrHP(p))+(p.age<=growAge(p)?line('Potential',ovrH(Math.max(p.pot||0,raw(p)))):'')+line('Season',esc(seasonLine(p)))+(p.att.spd!==undefined?line('40-yard dash (est.)',fortyFromSpeed(p.att.spd).toFixed(2)+'s'):'')+'<p class="v2muted">Skill ratings compare players at their own position. Speed, agility and strength use a shared scale.</p><div class="v2rows">'+Object.keys(WEIGHT[p.pos]).map(k=>line(ATTR[k],p.att[k].toFixed(1))).join('')+'</div><h3>Biography</h3>'+bioHtml(p)+'<div class="row end">'+v2Button('close','Back')+'</div>');}
});
// All three modes use the existing save manager. The old views/actions remain available only in Franchise.
const v2OldView=ACT.view,v2OldP=ACT.p,v2OldNew=ACT.newgame,v2OldLoad=ACT.load,v2OldStep=ACT.step;
ACT.view=function(k,s){if(L&&!v2Franchise()){const map={home:'home',roster:'roster',league:'league',more:'settings',coach:'schemes'};return v2ChangeTab(map[k]||'home');}return v2OldView(k,s);};
ACT.p=function(id){return L&&!v2Franchise()?ACT.v2profile(id):v2OldP(id);};
ACT.newgame=function(){UI.modePick=null;UI.v2=null;UI.v2tab='home';v2OldNew();};
ACT.load=function(k){UI.v2tab='home';v2OldLoad(k);};
ACT.step=function(s){if(!L&&s==='team')UI.modePick='franchise';return v2OldStep(s);};
const v2Restricted=['res','swap','doswap','cut','docut','neg','offer','senddeal','sendoffer','pulloffer','final','nofinal','hire','extcoach','job','jobx','promo','edteam','edsave','autoDraft','confirmAutoDraft','stage','skipahead','startSeason','simGame','play','bye','tag','sign','trade','dtrade','offertrade','forceTrade','backs'];
for(const k of v2Restricted){if(typeof ACT[k]!=='function')continue;const old=ACT[k];ACT[k]=function(...a){if(!L||v2Franchise())return old(...a);if(k==='backs'&&L.mode==='coach'&&L.coachCareer.role==='rb')return old(...a);return nope('This decision belongs to the AI front office or coaching staff.');};}
// On-field role permissions: QB and assistant coaches control the offense;
// head coaches also call defensive tactics while the original defense engine simulates the snaps.
const v2HeadOnField=()=>L?.mode==='coach'&&L.coachCareer?.role==='hc';
const v2OnlyOffense=()=>L&&!v2Franchise()&&!v2HeadOnField();
const v2OldFourth=Game.fourth,v2OldPat=Game.pat,v2OldKickChoice=Game.kickChoice,v2OldToss=Game.toss,v2OldOppDraw=Game.oppDraw,v2OldMenu=Game.act.menu,v2OldTimeout=Game.act.timeout,v2OldFG=Game.act.fg;
Game.fourth=function(){if(!v2OnlyOffense())return v2OldFourth.call(this);const G=this.G;this.clock();this.paid=1;if(G.over)return this.next();const c=fourthAdvice(G);if(c==='go4')return this.line();if(c==='fg'&&this.clutch())return this.sendKick();if(c==='fg'){const d=fgDist(G);doFg(G,chance(fgProb(G.tm[G.poss],d,G)),d);}else doPunt(G);G.running=false;this.next();};
Game.pat=function(){if(!v2OnlyOffense())return v2OldPat.call(this);const G=this.G;if(twoAdvice(G)==='two')return this.line(true);const k=G.tm[G.poss].lu.K[0],ok=chance(clamp(.90+G.tm[G.poss].e(k,'kac')*.009,0,.99));rec(G,k,'xpa');if(ok)rec(G,k,'xpm');doPat(G,ok);return this.next();};
Game.kickChoice=function(){if(!v2OnlyOffense())return v2OldKickChoice.call(this);this.G.on=0;this.next();};
Game.toss=function(){if(!v2OnlyOffense())return v2OldToss.call(this);this.G.toss=0;this.next();};
Game.act.timeout=function(){if(v2OnlyOffense()&&Game.G.poss!==Game.mine)return nope('The head coach manages defensive timeouts.');return v2OldTimeout();};
// Late kicks when you only run the offense. The Kick button is there when the coach would allow it, on any down: you choose, the kicker kicks.
// With time for no more than one play the coach sends him out himself, whatever the down. Seconds are those on the game clock.
// handsOff: a career where the player never kicks. That is every one but head coach, and My Career in college, where he still makes the calls.
const handsOff=()=>!!L&&!Tut.on&&!R23.ex&&(v2OnlyOffense()||!!(L.college&&L.collegeCareer));
Object.assign(Game,{
  lead(){const G=this.G;return G.sc[this.mine]-G.sc[1-this.mine];},
  kickOdds(){const G=this.G;return fgProb(G.tm[this.mine],fgDist(G),G);},
  kickOk(){const G=this.G;return (G.q===2||G.q>3&&this.lead()>=-3)&&this.kickOdds()>=.15;},
  // A kick that wins or ties the game at the end is shown on the field.
  clutch(){const G=this.G,d=this.lead();return d<=0&&d>=-3&&(G.q===4&&G.t<60||G.q>4);},
  // Down three, or with a hard kick, a timeout buys another play. He keeps it when the kick wins the game: then the clock may run.
  saveTime(){const G=this.G;if(!(G.ro>0&&G.t+G.ro>=9&&G.to[this.mine]>0&&(G.q===2||this.lead()===-3||this.kickOdds()<.6)))return false;G.to[this.mine]--;tick(G,-G.ro);G.ro=0;this.rollEnd();SND.play('timeout');toast(`The coach uses a timeout. ${G.to[this.mine]||'None'} left.`);return true;},
  lastKick(){const G=this.G,d=this.lead();return G.phase==='play'&&G.poss===this.mine&&G.dn<4&&G.t<=7&&(G.q===2||(G.q===4||G.q>4&&!G.po)&&d<=0&&d>=-3)&&this.kickOdds()>=.2;},
  sendKick(){const G=this.G,d=this.lead();this.hud();this.show(10+G.yl);F.setup(F.autoPlay());F.st='idle';F.carrier=null;this.pre();if(d<=0&&G.q>3)toast(d<-2?'The coach sends out the kicker to tie it.':'The coach sends out the kicker for the lead.');v2OldFG();},
});
Game.act.fg=function(){if(v2OnlyOffense()&&!Game.kickOk())return nope('A field goal does not help enough here.');return v2OldFG();};
{const old=Game.hud;Game.hud=function(){old.call(this);if(!Tut.on&&this.G&&v2OnlyOffense()&&!this.kickOk())for(const b of document.querySelectorAll('#sb [data-a="fg"]'))b.remove();};}
{const old=Game.line;Game.line=function(two){const G=this.G;if(two||Tut.on||!handsOff()||G.dn>3)return old.call(this,two);this.clock();this.paid=1;if(!this.lastKick()||this.saveTime())return old.call(this,two);if(G.q>3)return this.sendKick();const d=fgDist(G),ok=chance(this.kickOdds());doFg(G,ok,d);toast(ok?`Field goal good from ${d}`:`Field goal missed from ${d}`);SND.play(ok?'good':'miss');G.running=false;this.next();};}
// The kick plays out by itself, with the same odds as a simulated one.
{const old=F.kick;F.kick=function(kind){old.call(this,kind);const K=this.K,o=this.G.tm[this.G.poss];if(kind!=='punt'&&handsOff())K.auto={good:chance(kind==='xp'?clamp((L.college?.93:.9)+o.e(K.k,'kac')*.009,0,.99):fgProb(o,K.d,this.G))};};}
{const old=F.kickTap;F.kickTap=function(){if(!this.K.auto)return old.call(this);};}
{const old=F.kickUpdate;F.kickUpdate=function(dt){const K=this.K;if(K.auto&&K.ph===0&&K.t>.9){K.ph=2;K.t=0;this.toKicker();K.good=K.auto.good;K.short=!K.good&&K.d>K.rng;K.off=K.good?rnd(-.6,.6)*POST:(chance(.5)?1:-1)*(POST+rnd(.3,2.5));K.dur=.75+K.d*.017;K.end=K.short?120-Math.min(8,K.d-K.rng)-1:122;}return old.call(this,dt);};}
{const old=Game.act.punt;Game.act.punt=function(){if(!handsOff())return old();const G=Game.G;if(F.st!=='idle')return;SND.play('kick');toast(doPunt(G));G.running=false;Game.next();};}
// Kick and Sim kick would be the same button.
{const old=Game.choices;Game.choices=function(a,...x){if(!handsOff())return old.call(this,a,...x);const xp=a.some(c=>c[0]==='simxp'&&c[3]);return old.call(this,a.filter(c=>c[0]!=='simfg'&&c[0]!=='simxp').map(c=>c[0]==='xp'&&xp?[c[0],c[1],c[2],true]:c),...x);};}
Game.act.menu=function(){if(v2Franchise())return v2OldMenu();if(Game.G.poss!==Game.mine&&!Game.G.over&&F.st==='idle') {Game.paused=true;clearTimeout(Game.tm);Game.oppDraw();}modal('<h2>Game menu</h2><div class="gmn">'+btn('close','Back to game','go')+btn('livebox','Box score')+(L.mode==='coach'&&L.coachCareer.role==='rb'?btn('backs','Running backs'):'')+btn('howto','How to play')+btn('mute',L.set.sound?'Sound off':'Sound on')+btn('simrest','Sim rest of game')+btn('quitgame','Save and leave')+'</div>');};
function v2DefenseScheme(n){if(!v2HeadOnField()||!D_SCHEME[n]||Game.G.poss===Game.mine||Game.G.over)return;const G=Game.G,o=G.tm[Game.mine],t=T(me()),prior=t.coach.ds;t.coach.ds=n;const s=side(me(),G.ex[Game.mine]);t.coach.ds=prior;Object.assign(s.tr,o.tr);s.adv=o.adv;G.tm[Game.mine]=s;G.v2Def=n;Game.keep();Game.oppDraw();}
ACT.v2def=v2DefenseScheme;
Game.oppDraw=function(){v2OldOppDraw.call(this);if(v2OnlyOffense()){for(const a of document.querySelectorAll('#panel [data-a="timeout"]'))a.hidden=true;}
 if(v2HeadOnField()&&!this.G.over&&this.G.poss!==this.mine){const panel=$('#panel .drive.full');if(panel)panel.insertAdjacentHTML('beforeend','<div class="v2defcalls"><small>DEFENSIVE CALL</small>'+Object.keys(D_SCHEME).map(n=>btn('v2def|'+n,n,'sm '+((this.G.v2Def||T(me()).coach.ds)===n?'go':''))).join('')+'</div>');}
};
// Never show unrelated franchise actions in the career-specific settings navigation.
const v2Back=Menus.back;
Menus.back=function(){if(L&&!v2Franchise()&&$('#game').hidden){if(requiredOpen())return true;if(!$('#modal').hidden){closeModal();return true;}if(UI.v2tab!=='home'){v2ChangeTab('home');return true;}return false;}if(!L&&UI.step==='v2setup'){v2CaptureName();UI.step='';titleScreen();return true;}if(!L&&UI.modePick&&UI.step===''){ACT.v2hub();return true;}return v2Back.call(Menus);};
render();
