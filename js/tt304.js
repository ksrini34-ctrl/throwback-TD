// 3.0.4: one compact real roster, pre-MNF Week 16 snapshot and NFL tiebreaking.
// Every retained real player has a normal L.pl contract; no supplemental pool.
function tt304NewRoster(){
 for(const t of L.teams){
  [t.city,t.name,t.ab,t.c1,t.c2]=TEAM_SETS.nfl[t.id];
  const refs=TT304_ROSTERS[t.ab],old=roster(t.id),act=old.filter(p=>!p.res),bench=old.filter(p=>p.res),used=new Set();
  let j=0;
  for(const pos of POS)for(let i=0;i<LIMIT[pos];i++){
   const b=NFL2026.bios[refs.start[j++]],p=act.find(p=>p.pos===pos&&!used.has(p.id));if(!b||!p)throw Error('Invalid main roster '+t.ab+' '+pos);
   used.add(p.id);nflApply(p,b,nfl250Chart(b));p.nflStatus=nflStatus(b);p.res=false;
  }
  for(const ref of refs.res){
   const b=NFL2026.bios[ref],[pos,nat]=nfl250Role(b),slot=bench.find(p=>p.pos===pos&&!used.has(p.id))||bench.find(p=>!used.has(p.id));
   let p=slot;
   if(!p||p.pos!==pos){
    p=makePlayer(pos,nfl250Grade(b),b.age,undefined,nat);p.tid=t.id;
    if(slot){delete L.pl[slot.id];p.id=slot.id;p.con=slot.con;}
    else p.con={sal:Math.max(1.5,Math.round(Math.min(market(p)*rnd(.85,1.15),MAX_SAL[pos],Math.max(1.5,capRoom(t.id)-1.5*(refs.res.length-used.size+ACTIVE-1)))*10)/10),yrs:ri(1,4)};
    L.pl[p.id]=p;
   }
   used.add(p.id);nflApply(p,b,nfl250Chart(b));p.nflStatus=nflStatus(b);p.res=true;
  }
  // The normal generated contract slots are retained. Any unused old generated slot is removed.
  for(const p of old)if(!used.has(p.id))delete L.pl[p.id];
  for(const p of roster(t.id)){
   const row=TT304_CONTRACTS[p.nflRef];
   if(row&&row[0]!==null){
    p.ttNFLContract={cap:row[0],expires:row[1]||2026,source:row[2]};
    p.con={sal:Math.max(.01,Math.round(row[0]*185/301.2/10000)/100),yrs:Math.max(1,(row[1]||2026)-2025)};
    if(p.dr?.r<=7&&p.dr.y>=2023&&p.dr.y<=2026&&row[1]===p.dr.y+3&&!row[2].includes('extension'))p.con.rk=1;
   }else {p.ttNFLContract={source:'Unverified estimate'};if(row?.[1])p.con.yrs=Math.max(1,row[1]-2025);}
  }
  pairBacks(t.id,1);
 }
 L.names='nfl';L.realRoster=true;L.realCount=Object.values(L.pl).filter(p=>p.tid>=0&&Number.isInteger(p.nflRef)).length;
 L.realSnapshot='December 28, 2026 · compact tradeable NFL rosters';
 L.ttSingleRoster=1;delete L.nflDepth;L.nflOverrides={};L.nflDepthYear=L.year;
 if(L.year===2026)nflSchedule2026();
 ttHealth(true);ttReturnStarters();ttSeedPicks();
 for(const t of L.teams)ttBackDefaults(t.id);
 if(UI.nw?.today&&R23.seedReal&&!R23.ex)ttStartToday();
 // Use the original roster-generation cap balancing at creation only. Existing career contracts are never rewritten.
 for(const t of L.teams){const used=capUsed(t.id);if(used>CAP){const ps=roster(t.id).filter(p=>p.con),total=sum(ps,p=>p.con.sal),f=(total-(used-CAP)-.1)/total;for(const p of ps)p.con.sal=Math.max(.01,Math.floor(p.con.sal*f*100)/100);}}
 return L.realCount;
}
r23RealRoster=tt304NewRoster;
function tt304Migrate(){
 if(!L?.realRoster||L.live)return;
 if(L.nflDepth){delete L.nflDepth;for(const row of Object.values(L.nflOverrides||{}))for(const k of Object.keys(row))if(!L.pl[row[k]])delete row[k];for(const t of L.teams)if(t.rb)for(const k of ['main','power','third','goal'])if(t.rb[k]&&!L.pl[t.rb[k]])delete t.rb[k]}
 L.ttSingleRoster=1;
}
{const old=updateLeague;updateLeague=function(...a){
 // Remove obsolete supplementary IDs first, preventing load code from attempting to recreate them.
 if(L?.realRoster&&!L.live){L.nflOverrides||={};tt304Migrate()}
 const r=old(...a);if(L?.realRoster&&!L.live)tt304Migrate();return r
}}
{const old=finishWeek;finishWeek=function(...a){const r=old(...a);if(L?.realRoster&&!L.live)tt304Migrate();return r}}
// Injuries can leave a team without a healthy man at a spot. Real teams have somebody there, so the best healthy player on the real roster
// takes the place of the least valuable reserve instead of an unnamed fill-in.
function tt305RealBackups(){
 for(const {bio:b,con} of NFL305_BACKUPS){
  const t=L.teams.find(t=>t.ab===b.team),[pos,spot]=nfl250Role(b),fit=p=>p.pos===pos&&healthy(p)&&!(pos==='RB'&&tt305Fullback(p));
  if(Object.values(L.pl).some(p=>p.nflRef===b.i)||roster(t.id).filter(fit).length>=LIMIT[pos])continue;
  const keep=p=>raw(p)+(p.nflRank===1||p.pos==='QB'?1:0),spare=p=>p.res&&keep(p)<4&&(!healthy(p)||roster(t.id).filter(q=>q.pos===p.pos&&healthy(q)).length>LIMIT[p.pos]),old=roster(t.id).filter(spare).sort((x,y)=>keep(x)-keep(y))[0];if(!old)continue;
  const p=makePlayer(pos,nfl250Grade(b),b.age,undefined,spot);p.id=old.id;p.tid=t.id;p.con={sal:con?Math.max(.01,Math.round(con[0]*185/301.2/10000)/100):.7,yrs:con?Math.max(1,con[1]-2025):1};
  L.pl[p.id]=p;nflApply(p,b,nfl250Chart(b));p.nflStatus=nflStatus(b);p.ttNFLContract=con?{cap:con[0],expires:con[1],source:'Average salary, Over The Cap via nflverse'}:{source:'Unverified estimate'};
  const out=roster(t.id).find(q=>q.pos===pos&&!q.res&&!healthy(q));p.res=!out;if(out)out.res=true;ttSeedTodayStats(p);
 }
}
function tt304Injuries(){
 for(const p of Object.values(L.pl)){
  const b=nflBioFor(p);if(!b)continue;
  const x=TT304_INJ[b.i],reserve=b.section==='Reserves'&&/IR|PUP|NFI|Reserve list/.test(nflStatus(b));
  if(!x&&!reserve)continue;
  // A fixed simulated recovery is intentionally not an actual medical prognosis.
  const weeks=reserve?4:2,reason=x?.[1]||'injured reserve';p.inj={n:'Week 16: '+reason+(reserve?' (IR)':''),w:weeks,t:weeks,r:1,fresh:1};p.nflIRSeed=reserve?1:undefined;
 }
 // If a real backup can cover an injured starter, make the backup active for regular roster UI as well.
 for(const t of L.teams)for(const pos of POS){
  const r=roster(t.id).filter(p=>p.pos===pos),out=r.filter(p=>!p.res&&!healthy(p)),inn=r.filter(p=>p.res&&healthy(p)).sort((a,b)=>raw(b)-raw(a));
  for(let i=0;i<Math.min(out.length,inn.length);i++){out[i].res=true;inn[i].res=false}
 }
 tt305RealBackups();L.ttToday.injuries=Object.values(L.pl).filter(p=>p.tid>=0&&p.inj).length;
 for(const t of L.teams)ttBackDefaults(t.id);
}
{const old=ttStartToday;ttStartToday=function(){
 old();for(const t of L.teams){t.ts={...TT304_TEAM_STATS[t.ab]};t.coach.w=t.w;t.coach.l=t.l;}
 tt304Injuries();L.ttToday.stats='Dec 27, 2026 · before Monday Night Football';L.ttToday.version=304;
 // Seed the original Week 16 verified box-score coverage, not fake prior weekly logs.
 L.realSnapshot='Week 16 · real results & injury snapshot through Dec 27';
}}
// NFL tiebreak rules, calculated from the completed schedule rather than the division W-L counters (which exclude ties).
function tt304Standings(conf){
 const all=L.teams,ts=all.filter(t=>t.conf===conf),games=all.map(()=>[]);
 for(const g of (L.sched||[]).flat().filter(g=>g&&g.hs!==undefined)){
  games[g.h].push({opp:T(g.a),f:g.hs,a:g.as});games[g.a].push({opp:T(g.h),f:g.as,a:g.hs});
 }
 const pct=g=>g.length?sum(g,x=>x.f>x.a?1:x.f===x.a?.5:0)/g.length:.5,
 net=g=>sum(g,x=>x.f-x.a),
 oppPct=g=>{let w=0,n=0;for(const x of g){w+=x.opp.w+x.opp.t*.5;n+=x.opp.w+x.opp.l+x.opp.t}return n?w/n:.5},
 cf=t=>games[t.id].filter(x=>x.opp.conf===t.conf),dv=t=>cf(t).filter(x=>x.opp.div===t.div),
 combined=(t,group)=>-(2+group.filter(x=>x.pf>t.pf).length+group.filter(x=>x.pa<t.pa).length);
 function winner(group,division){
  if(group.length===1)return group[0];
  const common=new Set(games[group[0].id].map(x=>x.opp.id));for(const t of group.slice(1))for(const id of [...common])if(!games[t.id].some(x=>x.opp.id===id))common.delete(id);
  const cg=t=>games[t.id].filter(x=>common.has(x.opp.id)),cm=division||group.every(t=>cg(t).length>=4),
  hh=t=>games[t.id].filter(x=>group.some(o=>o.id===x.opp.id));
  const steps=[];
  if(division||group.length===2){if(group.every(t=>hh(t).length))steps.push(t=>pct(hh(t)))}
  else {
   const allBeat=(t,win)=>group.filter(o=>o!==t).every(o=>hh(t).some(x=>x.opp===o&&(win?x.f>x.a:x.f<x.a))&&!hh(t).some(x=>x.opp===o&&(win?x.f<x.a:x.f>x.a)));
   if(group.some(t=>allBeat(t,true)))return group.find(t=>allBeat(t,true));
   if(group.some(t=>allBeat(t,false))){const survivors=group.filter(t=>!allBeat(t,false));if(survivors.length&&survivors.length<group.length)return winner(survivors,false)}
  }
  if(division)steps.push(t=>pct(dv(t)));
  if(division&&cm)steps.push(t=>pct(cg(t)));
  steps.push(t=>pct(cf(t)));
  if(!division&&cm)steps.push(t=>pct(cg(t)));
  steps.push(t=>oppPct(games[t.id].filter(x=>x.f>x.a)),t=>oppPct(games[t.id]),t=>combined(t,ts),t=>combined(t,all));
  if(division)steps.push(t=>net(cg(t)));else steps.push(t=>net(cf(t)));
  steps.push(t=>t.pf-t.pa,t=>-t.id);
  for(const f of steps){const m=Math.max(...group.map(f)),next=group.filter(t=>f(t)>m-1e-9);if(next.length===1)return next[0];if(next.length<group.length)return winner(next,division)}
  return group[0]
 }
 function order(input,div,divOrder){
  let left=[...input],out=[];while(left.length){
   const best=Math.max(...left.map(winPct));let g=left.filter(t=>Math.abs(winPct(t)-best)<1e-9);
   if(!div&&divOrder){g=g.filter(t=>!g.some(o=>o.div===t.div&&divOrder.indexOf(o)<divOrder.indexOf(t)))}
   const t=winner(g,div);out.push(t);left=left.filter(x=>x!==t);
  }return out;
 }
 const divs=[0,1,2,3].map(d=>order(ts.filter(t=>t.div===d),true)),winners=order(divs.map(d=>d[0]),false),rest=divs.flatMap(d=>d.slice(1));
 return {divs,seeds:[...winners,...order(rest,false,divs.flat())]}
}
{const old=standings;standings=function(c){return L?.realRoster&&!L.college?tt304Standings(c):old(c)}}
const TT304_CLINCHED={BUF:'Division clinched',JAX:'Division clinched',CAR:'Division clinched',SF:'Division clinched',DEN:'Playoff berth',CHI:'Playoff berth',DET:'Playoff berth'};
const TT304_OUT=new Set(['NYJ','LV','HOU','BAL','IND','LAC','TEN','MIA','DAL','PHI','ATL','NO','ARI','TB']);
function tt304PlayoffLabel(t){if(L.ttToday?.version!==304||L.year!==2026)return '';return TT304_CLINCHED[t.ab]||(TT304_OUT.has(t.ab)?'Eliminated':L.week===16&&L.sched[16].some(g=>g.hs===undefined)?'In contention':'')}
{const old=polLeagueBody;polLeagueBody=function(){
 if(!L?.ttToday)return old();
 const tab=UI.polLeague||'stand';
 if(tab==='stand')return polTabs(polLeagueTabs,tab,'polleague')+[0,1].map(c=>{
  const st=standings(c);return polPanel(CONFS[c],'<h3>Division standings</h3>'+st.divs.map((d,i)=>'<h3>'+DIVS[i]+'</h3>'+d.map(t=>polRow(helmet(t,23)+' '+esc(tname(t)),recStr(t)+' · '+(t.pf-t.pa>0?'+':'')+(t.pf-t.pa))).join('')).join('')+'<h3>Playoff picture</h3>'+st.seeds.map((t,i)=>polRow((i+1)+'. '+esc(tname(t)),recStr(t)+(i===0?' · Bye':i<4?' · Division leader':i<7?' · Wild card':' · Outside top 7')+(tt304PlayoffLabel(t)?' · '+tt304PlayoffLabel(t):''))).join(''))
 }).join('');
 if(tab==='stats')return '<p class="dim">Real season totals through Sunday of Week 16 plus simulated games. Weekly box scores do not provide every historical stat category.</p>'+old();
 return old()
}}
// Show evolving tradeable rosters, not the old historical supplemental directory.
function tt304RosterDirectory(){
 const team=L.teams.find(t=>t.ab===nfl252TeamCode())||T(me()),tid=team.id,ps=roster(tid),filter=UI.nflFilter==='ir'?'ir':'all',show=ps.filter(p=>filter==='all'||!healthy(p));
 const row=p=>'<div class="nfl250-player"><button class="v2playerrow" data-a="p|'+p.id+'">'+face(p)+'<span>'+esc(full(p))+'<small>'+esc('#'+p.num+' · '+p.pos+' · '+(p.res?'Reserve':'Active'))+'</small></span><strong>'+polOverall(p)+(p.inj?'<small>'+esc(p.inj.n)+'</small>':'')+'</strong></button>'+nfl250Actions(p)+'</div>';
 return v2Shell('NFL roster & depth chart',esc(tname(team))+' · '+ps.length+' contracted players','<div class="v2row"><select id="nfl240Team" aria-label="NFL team">'+L.teams.map(t=>'<option value="'+t.ab+'" '+(t.id===tid?'selected':'')+'>'+esc(tname(t))+'</option>').join('')+'</select>'+polTabs([['all','Roster'],['ir','Unavailable']],filter,'nflfilter')+'</div>'+polPanel('Game-day lineup',nfl250Slots(tid)+(tid===me()&&nfl250DepthOn()?polBtn('g250reset','Reset lineup'):''))+polPanel(filter==='ir'?'Unavailable players':'Tradeable roster',show.sort((a,b)=>POS.indexOf(a.pos)-POS.indexOf(b.pos)||Number(a.res)-Number(b.res)||raw(b)-raw(a)).map(row).join('')||'<p>None.</p>'),polBtn('close','Back'))
}
{const old=nflSnapshotScreen;nflSnapshotScreen=function(){return L?.realRoster&&!L.college?tt304RosterDirectory():old()}}
nfl252Shortcut=function(){return '<div class="v2row nfl252-shortcut">'+polBtn('nflsnapshot|own','NFL depth chart','v2primary')+polBtn('nflsnapshot|ir','Unavailable players ('+roster(me()).filter(p=>!healthy(p)).length+')')+'</div>'}
R23.version='3.0.0';render();
