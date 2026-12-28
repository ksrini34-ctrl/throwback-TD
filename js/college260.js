// College dynasty is a separate league lifecycle. No NFL free agency, cap, or contract functions.
const C260_STAGES={regular:'Regular season',conference:'Conference championships',bowl:'Bowl season',round1:'Playoff first round',quarter:'Playoff quarterfinals',semi:'Playoff semifinals',title:'National championship',complete:'Offseason'};
const C260_BACKUPS={QB:1,RB:1,WR:1,TE:1,LB:1,DB:1};
const collegeClass=p=>['','FR','SO','JR','SR'][p.cy]||'FR';
function collegePlayer(t,pos,cy=ri(1,4),reserve=false,nat=undefined){
 const s=clamp(1.25+t.tier*.45+(cy-1)*.15+(reserve?-.35:0)+gauss(0,.48),1,4.9);
 const p=makePlayer(pos,s,17+cy,clamp(s+rnd(.35,1.25),s,5),nat);p.tid=t.id;p.cy=cy;p.exp=cy-1;p.college=t.city;p.con=null;p.res=false;
 return p;
}
function collegeAdd(t,p){L.pl[p.id]=p;t.ids.push(p.id)}
function collegeCreate(tid,diff=1,only=null){
 NEXT_ID=1;L={v:1,ratingScale:2,year:2026,me:tid,diff,gd:1,mode:'college',college:{stage:'regular',post:[],cc:[],seeds:[],history:[]},phase:'reg',week:1,round:0,teams:[],pl:{},picks:[],news:[],inbox:[],promises:[],hist:[],legacy:[],rep:50,offers:{},rel:{},set:{q:180,assist:1,sound:1,crowd:1,tempo:1,kr:0,rep:1,pu:0,style:'realistic',...R23.opts.gameDefaults,...UI.s231Game},kr0:1,pu0:1,recs:{},links:[],tree:[],eid:1,opt:{real:1},created:Date.now(),wr3:1,curve:1};
 L.teams=C260_TEAMS.map(t=>({...t,ids:[],w:0,l:0,t:0,pf:0,pa:0,dw:0,dl:0,coach:makeCoach(4+t.tier*.55),oc:makeCoord('oc'),dc:makeCoord('dc'),rb:{split:65},last:0}));
 for(const t of L.teams){L.rel[t.id]=0;if(only&&!only.includes(t.id))continue;for(const pos of POS)for(let i=0;i<LIMIT[pos]+(C260_BACKUPS[pos]||0);i++)collegeAdd(t,collegePlayer(t,pos,ri(1,4),i>=LIMIT[pos],NAT[pos]?.[i%NAT[pos].length]));}
 if(!only)collegeSchedule();else L.sched=[[],[]];return L;
}
function collegeSchedule(){
 const used=new Set(),home=L.teams.map(()=>0),key=(a,b)=>Math.min(a,b)+':'+Math.max(a,b), groups=C260_CONF.slice(0,-1).map((_,c)=>shuffle(L.teams.filter(t=>t.conf===c).map(t=>t.id)));
 for(const a of groups)if(a.length%2)a.push(-1);
 L.sched=[[]];
 function pair(left,prefer){for(let n=0;n<500;n++){const a=shuffle([...left]),out=[];while(a.length){const x=a.pop(),available=a.filter(y=>!used.has(key(x,y))),cross=available.filter(y=>T(y).conf!==T(x).conf),y=pick(prefer&&cross.length?cross:available);if(y===undefined)break;a.splice(a.indexOf(y),1);out.push([x,y])}if(out.length*2===left.length)return out}return null}
 for(let w=1;w<=12;w++){
  const games=[],paired=new Set();
  if(w<=8){
   for(const a of groups){if(w>a.length-1)continue;for(let i=0;i<a.length/2;i++){const x=a[i],y=a[a.length-1-i];if(x>=0&&y>=0&&!used.has(key(x,y))){games.push([x,y]);paired.add(x);paired.add(y)}}a.splice(1,0,a.pop())}
  }
  const left=L.teams.map(t=>t.id).filter(t=>!paired.has(t));let extra=pair(left,true);
  // Very small odd-conference pools may repeat; release this round's pairings and match everyone instead.
  if(!extra){games.length=0;extra=pair(L.teams.map(t=>t.id),true)}
  if(!extra)throw Error('College schedule could not be generated');
  games.push(...extra);L.sched[w]=games.map(([a,b])=>{used.add(key(a,b));if(home[a]>home[b]||home[a]===home[b]&&chance(.5))[a,b]=[b,a];home[a]++;home[b]--;return {h:a,a:b}});
 }
}
function collegeRank(teams=L.teams){
 // An opponent is worth his record and the level of his program, so an 11-1 season in a small conference does not outrank 10-2 in a big one.
 const scores=L.teams.map(t=>({n:0,sos:0,good:0})),worth=L.teams.map(t=>winPct(t)*.45+((t.prestige??t.tier)-1)/4*.55);
 for(const wk of L.sched||[])for(const g of wk||[])if(g.hs!==undefined)for(const [a,b,win] of [[g.h,g.a,g.hs>g.as],[g.a,g.h,g.as>g.hs]]){const v=scores[a];v.n++;v.sos+=worth[b];if(win)v.good+=worth[b]}
 const value=t=>{const v=scores[t.id],n=v.n;if(!n)return t.prestige??t.tier;return winPct(t)*100+v.sos/n*60+v.good/n*30+clamp((t.pf-t.pa)/n,-35,35)*.18+(t.prestige??t.tier)*.3+(L.college.cc.includes(t.id)?2:0)};
 return [...teams].sort((a,b)=>value(b)-value(a)||a.id-b.id)
}
function collegeConfRank(c){return collegeRank(L.teams.filter(t=>t.conf===c)).sort((a,b)=>b.dw/Math.max(1,b.dw+b.dl)-a.dw/Math.max(1,a.dw+a.dl))}
const collegeWinner=g=>g.hs>g.as?g.h:g.a;
// Preserve regular-season stat attribution if a college game needs extra overtime.
function collegeResolveTie(G){
 if(G.sc[0]!==G.sc[1])return;
 const was=G.po;try{if(v3Overtime(G))return;}finally{G.po=was;}
 // Last-resort tiebreak: both kickers take an actual attempt, with stats credited.
 // Normally the existing overtime simulation has already produced a winner.
 G.q=Math.max(5,G.q);G.t=0;G.phase='play';G.over=true;
 while(G.sc[0]===G.sc[1])for(let s=0;s<2;s++){
  const sd=G.tm[s],k=sd.lu.K[0],d=42;rec(G,k,'fga');
  if(chance(fgProb(sd,d))){rec(G,k,'fgm');rec(G,k,'fgl',d);addScore(G,s,3);G.sum.at(-1).x=nm(k)+' overtime field goal';say(G,nm(k)+' hits an overtime field goal',1);}
 }
}
function collegeBook(g,G){
 collegeResolveTie(G);g.hs=G.sc[0];g.as=G.sc[1];g.ot=G.q>4;
 const h=T(g.h),a=T(g.a);
 if(L.college.stage==='regular'){
  h.pf+=g.hs;h.pa+=g.as;a.pf+=g.as;a.pa+=g.hs;
  const w=T(collegeWinner(g)),l=w===h?a:h;w.w++;l.l++;
  if(h.conf===a.conf&&h.conf!==10){w.dw++;l.dl++}
 }
 bankStats(G);wear(G);
 if(g.h===me()||g.a===me())L.last={h:g.h,a:g.a,sc:[...G.sc],line:G.line,x:'Final · '+weekLabel(),...boxLines(G)};
}
function collegeStage(stage,games){L.college.stage=stage;L.phase='post';L.bracket=games;L.college.post.push({stage,games});L.round=stage==='title'?3:0}
function collegeNextStage(){
 const c=L.college,s=c.stage,win=(L.bracket||[]).map(collegeWinner),mk=(h,a)=>({h,a});
 if(s==='regular'){if(L.week<12){L.week++;return}collegeStage('conference',C260_CONF.slice(0,-1).map((_,i)=>{const [a,b]=collegeConfRank(i);return mk(a.id,b.id)}));return}
 if(s==='conference'){
  c.cc=win;const ranked=collegeRank(),power=[1,2,3,8],group=[0,4,5,6,7,9];
  const auto=win.map(T).filter(t=>power.includes(t.conf));auto.push(ranked.find(t=>group.includes(t.conf)));
  const nd=ranked.slice(0,12).find(t=>t.ab==='ND'),must=[...auto,...(nd?[nd]:[])],pool=[...must,...ranked.filter(t=>!must.includes(t)).slice(0,12-must.length)];
  c.seeds=collegeRank(pool).map(t=>t.id);
  const bowl=ranked.filter(t=>t.w>=6&&!c.seeds.includes(t.id));const games=[];while(bowl.length>=2){const a=bowl.shift(),i=bowl.findIndex(t=>t.conf!==a.conf),b=bowl.splice(i<0?0:i,1)[0];games.push(mk(a.id,b.id))}
  collegeStage('bowl',games);return
 }
 if(s==='bowl'){const z=c.seeds;collegeStage('round1',[mk(z[4],z[11]),mk(z[5],z[10]),mk(z[6],z[9]),mk(z[7],z[8])]);return}
 if(s==='round1'){const z=c.seeds;collegeStage('quarter',[mk(z[0],win[3]),mk(z[3],win[0]),mk(z[1],win[2]),mk(z[2],win[1])]);return}
 if(s==='quarter'){collegeStage('semi',[mk(win[0],win[1]),mk(win[2],win[3])]);return}
 if(s==='semi'){collegeStage('title',[mk(win[0],win[1])]);return}
 if(s==='title'){
  c.champion=win[0];c.stage='complete';L.phase='off';L.bracket=[];const t=T(me());
  const awards=Object.values(L.pl).filter(p=>['QB','RB','WR','TE','DL','LB','DB'].includes(p.pos)).sort((a,b)=>impact(b,b.st)-impact(a,a.st));const m=awards[0];
  c.history.unshift({year:L.year,champion:c.champion,record:recStr(t),conference:c.cc.includes(me()),playoff:c.seeds.includes(me()),rank:c.seeds.indexOf(me())+1,bowl:c.post.find(x=>x.stage==='bowl')?.games.some(g=>collegeWinner(g)===me()),award:m?{name:full(m),team:m.tid,pos:m.pos}:null});
  L.legacy.unshift({y:L.year,w:t.w,l:t.l,f:c.champion===me()?'Champions':c.seeds.includes(me())?'Playoff':'Regular season',champ:c.champion===me()});
  c.recruits=collegeRecruitPool();return
 }
}
function collegeRecruitPool(){
 const t=T(me()),out=[];
 for(const pos of POS){const n=roster(me()).filter(p=>p.pos===pos&&c270Depart(p)).length;for(let i=0;i<Math.max(2,n*2);i++){const p=collegePlayer(t,pos,1,false);out.push(p)}}return out
}
function collegeRecruit(p){const c=L.college,r=c.recruits.find(x=>x.id===p);if(!r||r.commit)return;const vacant=roster(me()).filter(x=>x.pos===r.pos&&c270Depart(x)).length,used=c.recruits.filter(x=>x.pos===r.pos&&x.commit).length;if(used>=vacant)return nope('No remaining spots at this position.');r.commit=true;save();render()}
function collegeNewYear(){
 const c=L.college;for(const t of L.teams){for(const p of roster(t.id)){if(c270Depart(p)){delete L.pl[p.id];t.ids=t.ids.filter(id=>id!==p.id);continue}p.car.unshift({y:L.year,t:t.id,s:p.st});p.st={};delete p.po;p.cy++;p.age++;p.exp++;p.cond=100;p.inj=null;c270Develop(p,true)}
  for(const pos of POS){const need=LIMIT[pos]+(C260_BACKUPS[pos]||0)-roster(t.id).filter(p=>p.pos===pos).length;const commits=t.id===me()?(c.recruits||[]).filter(p=>p.pos===pos&&p.commit):[];for(let i=0;i<need;i++){const p=commits[i]||collegePlayer(t,pos,1);delete p.commit;collegeAdd(t,p)}}
  Object.assign(t,{w:0,l:0,t:0,pf:0,pa:0,dw:0,dl:0});delete t.cDepth;
 }L.year++;L.week=1;L.phase='reg';L.round=0;L.last=null;L.news=[];L.live=null;L.bracket=[];Object.assign(c,{stage:'regular',post:[],cc:[],seeds:[],recruits:[],champion:null});collegeSchedule();save();UI.c260tab='home';render()
}
let collegeBusy=false;
function collegeGames(){return L.college.stage==='regular'?L.sched[L.week]:L.bracket||[]}
async function collegeAdvance(){
 if(collegeBusy||L.college.stage==='complete')return;collegeBusy=true;
 try{
  const games=collegeGames(),left=games.filter(g=>g.hs===undefined);for(let i=0;i<left.length;i++){const g=left[i];if(i%5===0){toast('Simulating '+(i+1)+' / '+left.length+' games');await new Promise(r=>setTimeout(r,0))}collegeBook(g,simOut(newGame(g.h,g.a,{po:L.phase==='post'})))}
  for(const p of Object.values(L.pl)){healWeek(p);p.cond=Math.min(100,p.cond+18);c270Develop(p,false)}
  collegeNextStage();save();render();$('#toast')?.classList.remove('show');return true
 }catch(e){console.error(e);nope('Could not finish the week. Progress retained.');return false}finally{collegeBusy=false}
}
function collegeSimMine(){if(collegeBusy||L.live)return;const g=myGame();if(!g||g.hs!==undefined)return;collegeBook(g,simOut(newGame(g.h,g.a,{po:L.phase==='post'})));save();render();boxCard(L.last,2);UI.onClose=()=>{UI.onClose=null;collegeAdvance()}}
function collegePlay(){if(collegeBusy||L.live)return;const g=myGame();if(!g||g.hs!==undefined)return collegeAdvance();if(L.collegeCareer&&!healthy(P(L.collegeCareer.pid)))return collegeSimMine();SND.init();Game.start(g)}
const collegeRow=(t,i)=>'<tr><td>'+i+'</td><td>'+helmet(t,22)+' '+esc(t.city)+'</td><td>'+recStr(t)+'</td><td>'+t.dw+'-'+t.dl+'</td><td>'+t.pf+'</td><td>'+t.pa+'</td></tr>';
function collegeStandings(){const conf=UI.c260conf??T(me()).conf,teams=conf===-1?collegeRank():collegeConfRank(conf);return polPanel(conf===-1?'National rankings':esc(C260_CONF[conf]),'<select id="c260conf"><option value="-1" '+(conf===-1?'selected':'')+'>All FBS rankings</option>'+C260_CONF.map((x,i)=>'<option value="'+i+'" '+(i===conf?'selected':'')+'>'+esc(x)+'</option>').join('')+'</select><div style="overflow:auto"><table class="qs"><thead><tr><th>#</th><th>School</th><th>W-L</th><th>Conf.</th><th>PF</th><th>PA</th></tr></thead><tbody>'+teams.map((t,i)=>collegeRow(t,i+1)).join('')+'</tbody></table></div>')}
const collegeGameRow=g=>'<div class="v2row" style="justify-content:space-between"><span>'+helmet(T(g.a),20)+' '+esc(T(g.a).ab)+' @ '+helmet(T(g.h),20)+' '+esc(T(g.h).ab)+'</span><b>'+(g.hs===undefined?'Upcoming':g.as+' – '+g.hs+(g.ot?' OT':''))+'</b></div>';
function collegeSchedulePage(){return polPanel('Your schedule',L.sched.slice(1).map((week,i)=>'<div class="v2row" style="justify-content:space-between"><small>Week '+(i+1)+'</small>'+collegeGameRow(week.find(g=>g.h===me()||g.a===me()))+'</div>').join(''))+L.college.post.map(x=>polPanel(C260_STAGES[x.stage],x.games.map(collegeGameRow).join(''))).join('')}
function collegeRosterPage(){const lu=lineup(me());return polPanel('Depth chart','<p class="dim">Choose a player to see attributes and prioritize him in the starting group.</p>'+polBtn('c260resetdepth','Auto-select starters'))+POS.map(pos=>polPanel(pos,roster(me()).filter(p=>p.pos===pos).sort((a,b)=>+lu[pos].includes(b)-+lu[pos].includes(a)||raw(b)-raw(a)).map(p=>'<div class="v2row" style="justify-content:space-between"><button class="v2btn" data-a="c260player|'+p.id+'">'+face(p)+' #'+p.num+' '+esc(full(p))+'</button><span>'+collegeClass(p)+' · '+(healthy(p)?lu[pos].includes(p)?'Starter':'Depth':'Injured')+' · '+raw(p).toFixed(1)+'</span></div>').join(''))).join('')}

function collegePlayerPage(p){return v2Shell(esc(full(p)),esc(T(p.tid).city)+' · '+p.pos+' · '+collegeClass(p),polPanel('Player profile',face(p)+(p.tid===me()&&healthy(p)&&!L.live?polBtn('c260priority|'+p.id,'Prioritize starter'):'')+polRow('Age',p.age)+polRow('Size',sizeOf(p))+polRow('Jersey',p.num)+polRow('Overall',raw(p).toFixed(1))+polRow('Potential',p.pot.toFixed(1))+polRow('Health',healthy(p)?'Available':'Injured'))+polPanel('Attributes',Object.entries(p.att).map(([k,v])=>polRow(esc(k.toUpperCase()),v.toFixed(1))).join(''))+polPanel('Season statistics',esc(dayLine(p.pos,p.st))+p.car.map(x=>polRow(x.y,esc(dayLine(p.pos,x.s)))).join('')),polBtn('close','Back'))}
function collegeStats(){const keys=[['py','Passing yards'],['ptd','Passing touchdowns'],['ry','Rushing yards'],['rtd','Rushing touchdowns'],['rcy','Receiving yards'],['rctd','Receiving touchdowns'],['rc','Receptions'],['tk','Tackles'],['sk','Sacks'],['int','Interceptions']],k=UI.c260stat||'py',ps=(UI.c260statScope==='team'?roster(me()):Object.values(L.pl)).filter(p=>p.st[k]>0).sort((a,b)=>b.st[k]-a.st[k]).slice(0,50);return polPanel('Season leaders','<div class="v2row"><select id="c260stat">'+keys.map(([a,b])=>'<option value="'+a+'" '+(a===k?'selected':'')+'>'+b+'</option>').join('')+'</select>'+polBtn('c260scope|all','FBS',UI.c260statScope!=='team'?'selected':'')+polBtn('c260scope|team','My team',UI.c260statScope==='team'?'selected':'')+'</div>'+ps.map((p,i)=>polRow((i+1)+'. '+esc(full(p))+' · '+T(p.tid).ab,p.st[k])).join(''))}
function collegeRecruitPage(){return polPanel('Recruiting class','<p>Graduating seniors open roster spots. Commit freshmen now, or let the staff fill the remaining spots.</p>'+POS.map(pos=>{const vacant=roster(me()).filter(p=>p.pos===pos&&c270Depart(p)).length,list=(L.college.recruits||[]).filter(x=>x.pos===pos),commits=list.filter(x=>x.commit).length;return vacant?'<h3>'+pos+' · '+commits+'/'+vacant+' committed</h3>'+list.map(p=>'<div class="v2row">'+esc(full(p))+' · '+raw(p).toFixed(1)+' OVR · '+p.pot.toFixed(1)+' POT '+(p.commit?'COMMITTED':commits<vacant?polBtn('c260recruit|'+p.id,'Commit'):'')+'</div>').join(''):''}).join('')+polBtn('c260newyear','Start next season','v2primary'))}
function collegeStrategy(){const t=T(me());return polPanel('Coaching strategy','<label>Offensive scheme <select id="c260offense">'+Object.keys(O_SCHEME).map(x=>'<option '+(t.coach.os===x?'selected':'')+'>'+esc(x)+'</option>').join('')+'</select></label><label>Defensive scheme <select id="c260defense">'+Object.keys(D_SCHEME).map(x=>'<option '+(t.coach.ds===x?'selected':'')+'>'+esc(x)+'</option>').join('')+'</select></label>'+polRow('Offensive coordinator',esc(t.oc.fn+' '+t.oc.ln))+polRow('Defensive coordinator',esc(t.dc.fn+' '+t.dc.ln))+polBtn('backs','Running back roles')+polBtn('r23uniforms','Uniforms'))}
function collegeHistory(){return polPanel('Dynasty history',L.college.history.map(x=>polRow(x.year+' · '+x.record,esc(T(x.champion).city)+' national champion'+(x.champion===me()?' ★':'')+(x.bowl?' · Bowl win':'')+(x.award?' · Player of year: '+esc(x.award.name)+' ('+T(x.award.team).ab+')':''))).join('')||'<p>No completed seasons yet.</p>')+polPanel('National titles',polRow('Your school',L.college.history.filter(x=>x.champion===me()).length))}
function collegeHome(){const t=T(me()),g=myGame(),c=L.college,r=collegeRank().findIndex(x=>x.id===me())+1;return polPanel(esc(t.city+' '+t.name),'<div class="v2row">'+v2Stat('Record',recStr(t))+v2Stat('FBS rank','#'+r)+v2Stat('Conference',t.dw+'-'+t.dl)+'</div><p>'+esc(C260_CONF[t.conf])+' · '+L.year+'</p>')+polPanel(C260_STAGES[c.stage],c.stage==='complete'?collegeRecruitPage():((g?collegeGameRow(g):'<p>Your team has no game in this round.</p>')+'<div class="v2row">'+(g&&g.hs===undefined?polBtn('c260play','Play game','v2primary')+polBtn('c260simmine','Sim game'):'')+polBtn('c260sim',g?'Sim week':'Sim round',g?'':'v2primary')+'</div>'))+(L.last?polPanel('Last game',polRow(T(L.last.a).ab+' @ '+T(L.last.h).ab,L.last.sc[1]+' – '+L.last.sc[0])+polBtn('c260box','Box score')):'')}
function collegeHub(){const tab=UI.c260tab||'home',tabs=[['home','Home'],['roster','Roster'],['strategy','Strategy'],['schedule','Schedule'],['standings','Standings'],['stats','Stats'],['history','History'],['settings','Settings']];if(L.college.stage==='complete')tabs.splice(5,0,['recruit','Recruiting']);const f={home:collegeHome,roster:collegeRosterPage,strategy:collegeStrategy,schedule:collegeSchedulePage,standings:collegeStandings,stats:collegeStats,history:collegeHistory,settings:()=>s231Settings('college'),recruit:collegeRecruitPage};return v2Shell('College dynasty',esc(T(me()).city)+' · '+L.year+' · '+weekLabel(),'<nav class="s231-tabbar">'+tabs.map(([k,n])=>polBtn('c260tab|'+k,n,k===tab?'selected':'')).join('')+'</nav>'+(f[tab]||f.home)(),polBtn('c260exit','Save & exit'),'COLLEGE FOOTBALL')}
function collegeMenu(){return v2Shell('College dynasty','Build a program. Chase a national championship.',polSaveCards(saves().filter(s=>s.mode==='college'),false),polBtn('v2hub','All modes')+polBtn('polmanage','Manage saves')+polBtn('c260setup','New dynasty','v2primary'))}
function collegeSetup(){const x=UI.c260setup,t=C260_TEAMS[x.tid];return v2Shell('New college dynasty','138 FBS schools · fictional college players',polPanel('Choose a school','<select id="c260school">'+C260_CONF.map((n,c)=>'<optgroup label="'+esc(n)+'">'+C260_TEAMS.filter(t=>t.conf===c).map(t=>'<option value="'+t.id+'" '+(t.id===x.tid?'selected':'')+'>'+esc(t.city+' '+t.name)+'</option>').join('')+'</optgroup>').join('')+'</select><div class="v2row">'+helmet(t,65)+'<div><h2>'+esc(t.city)+'</h2><p>'+esc(C260_CONF[t.conf])+' · Program tier '+t.tier+'/5</p></div></div>')+polPanel('Difficulty',s231Choices('c260diff',DIFF.map((d,i)=>[i,d.n]),x.diff))+g250StylePanel(x.style,'c260style'),polBtn('close','Back')+polBtn('c260start','Start dynasty','v2primary'))}
ACT.c260setup=()=>{UI.c260setup={tid:0,diff:1,style:'realistic'};screen(collegeSetup)};
ACT.c260diff=v=>{UI.c260setup.diff=+v;screen(collegeSetup)};
ACT.c260style=v=>{UI.c260setup.style=v;screen(collegeSetup)};
ACT.c260start=()=>{const dest=freeSlot();if(!dest)return nope('No free save slots.');const x=UI.c260setup;collegeCreate(x.tid,x.diff);L.set.style=x.style;slot=dest;UI.c260tab='home';UI.s231Tab='gameplay';if(!save()){L=null;return nope('Not enough browser storage for this dynasty. Free a save slot or space first.')}openGame()};
ACT.c260tab=k=>{if(collegeBusy)return;UI.c260tab=k;render()};
ACT.c260scope=k=>{UI.c260statScope=k;render()};
ACT.c260player=id=>{const p=P(+id);if(p)screen(()=>collegePlayerPage(p))};
ACT.c260recruit=id=>collegeRecruit(+id);
ACT.c260priority=id=>{const p=P(+id);if(!p||p.tid!==me()||!healthy(p)||L.live)return;const t=T(me());t.cDepth||={};t.cDepth[p.pos]=[p.id,...(t.cDepth[p.pos]||[]).filter(i=>i!==p.id)].slice(0,LIMIT[p.pos]);save();closeModal();render()};
ACT.c260resetdepth=()=>{if(L.live)return;delete T(me()).cDepth;save();render()};
{const old=ACT.p;ACT.p=id=>L?.college&&!R23.ex?ACT.c260player(id):old(id)}

ACT.c260newyear=()=>{if(!collegeBusy&&L.college.stage==='complete')collegeNewYear()};
ACT.c260play=collegePlay;ACT.c260simmine=collegeSimMine;
ACT.c260sim=collegeAdvance;
ACT.c260box=()=>{if(L.last)boxCard(L.last,2)};
ACT.c260exit=()=>{if(collegeBusy)return;if(!save())return nope('Save failed. Export a backup before leaving.');L=null;UI.modePick=null;UI.step='';closeModal();render()};
document.addEventListener('change',e=>{if(e.target.id==='c260school'){UI.c260setup.tid=+e.target.value;screen(collegeSetup)}if(e.target.id==='c260conf'){UI.c260conf=+e.target.value;render()}if(e.target.id==='c260stat'){UI.c260stat=e.target.value;render()}if(L?.college&&!L.live){if(e.target.id==='c260offense'&&Object.hasOwn(O_SCHEME,e.target.value)){T(me()).coach.os=e.target.value;save();render()}if(e.target.id==='c260defense'&&Object.hasOwn(D_SCHEME,e.target.value)){T(me()).coach.ds=e.target.value;save();render()}}});
{const old=render;render=function(){if(!L?.college||R23.ex)return old();theme();$('#app').innerHTML=collegeHub();placeScroll()}}
{const old=weekLabel;weekLabel=function(){return L?.college?(L.college.stage==='regular'?'Week '+L.week:C260_STAGES[L.college.stage]):old()}}
{const old=updateLeague;updateLeague=function(...a){if(!L?.college)return old(...a);L.opt||={real:1};L.set.style||='realistic';for(const t of L.teams)t.ids||=Object.values(L.pl).filter(p=>p.tid===t.id).map(p=>p.id);UI.c260tab='home'}}
V2MODES.push({id:'college',title:'College dynasty',subtitle:'FBS FOOTBALL',desc:'Recruit, develop and lead any of 138 schools to a national title.',color:'#8f6d38'});
{const old=v2ModeArt;v2ModeArt=m=>m.id==='college'?'<div class="v2art" style="--art:#755b31;--art2:#f0d49b"><div class="v2field"></div><div class="v2icon">'+helmet({c1:'#755b31',c2:'#f0d49b'},125)+'</div><span class="v2artword">COLLEGE</span></div>':old(m)}
V2MODES.find(m=>m.id==='exhibition').desc='NFL, college or saved teams. One game, no career changes.';
ACT.c260difficulty=s231Position(v=>{if(!L?.college)return;L.diff=+v;save();s231Refresh()});

{const old=v2SavePage;v2SavePage=mode=>mode==='college'?collegeMenu():old(mode)}
ACT.c260ex=()=>{ACT.v2mode('exhibition');UI.r23ex.src='college';UI.r23ex.mine=0;UI.r23ex.opp=1;ACT.r23ex()};
{const old=ACT.cu;ACT.cu=k=>k==='college'?ACT.c260setup():old(k)}
{const old=Menus.back;Menus.back=function(){if(L?.college&&!R23.ex&&$('#game').hidden){if(!$('#modal').hidden){closeModal();return true}if(UI.c260tab!=='home'){ACT.c260tab('home');return true}return false}return old.call(this)}}
{const old=ACT.newgame;ACT.newgame=function(){return L?.college&&!R23.ex?ACT.c260exit():old()}}
{const old=Game.end;Game.end=function(){
 if(!R23.ex&&!L?.college)return old.call(this);
 clearTimeout(this.tm);F.stop();$('#game').hidden=true;document.body.style.overflow='';const G=this.G;
 if(R23.ex){if(L.college)collegeResolveTie(G);boxCard({h:G.h,a:G.a,sc:G.sc,line:G.line,x:'Exhibition final',exhibition:true,...boxLines(G)},2);UI.onClose=r23ExExit;return}
 L.live=null;collegeBook(this.g,G);const result=L.last;save();render();boxCard(result,2);UI.onClose=()=>{UI.onClose=null;collegeAdvance()}
}}
R23.version='3.1.0';render();
