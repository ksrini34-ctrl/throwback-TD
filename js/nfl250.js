// Original dual gameplay presets. Both use the same rules and career/contract systems.
function gameArcade(){return (L?.set?.style||'realistic')==='arcade'}
const g250Styles=[['realistic','Realistic'],['arcade','Arcade']];
S231.game.style='realistic';
if(R23.opts.keys?.shift){delete R23.opts.keys.shift;r23Prefs()}
function g250StylePanel(cur,action='g250style'){return polPanel('Game style',s231Choices(action,g250Styles,cur||'realistic'))}


ACT.g250style=s231Position(k=>{if(!g250Styles.some(x=>x[0]===k))return;if(L){if(L.live||F.on)return nope('Change game style between games.');L.set.style=k;save()}else{s231Draft().style=k;if(UI.step!=='custom'){(R23.opts.gameDefaults||={}).style=k;r23Prefs()}}s231Refresh()});
{const old=r23ExScreen;r23ExScreen=function(){const x=UI.r23ex;return old().replace('</main>',g250StylePanel(x.style||'realistic','g250exstyle')+(x.src==='nfl'?polPanel('NFL starting lineups',polBtn('g250exdepth|mine','Set your depth chart')+polBtn('g250exdepth|opp','Set opponent depth chart')):'')+'</main>')}}
ACT.g250exstyle=k=>{if(UI.r23ex&&g250Styles.some(a=>a[0]===k)){UI.r23ex.style=k;ACT.r23ex()}};
{const old=r23ExBuild;r23ExBuild=function(x){const out=old(x);L.set.style=x.style||'realistic';if(x.src==='nfl'&&x.depth){for(const side of ['mine','opp']){const tid=x[side],d=x.depth[side]||{};for(const [key,ref] of Object.entries(d)){const p=nfl250ByRef(+ref,tid);if(p&&healthy(p))((L.nflOverrides[tid]||={})[key]=p.id)}}}return out}}

// Supplemental NFL identity information is indexed by the unchanging source roster ref.
for(const x of [...NFL305_BACKUPS,...NFL_OUT])NFL250.players[x.bio.i]=x.meta;
function nfl250Meta(b){return NFL250.players[b?.i]||{}}
function nfl250Age(d){if(!/^\d{4}-\d\d-\d\d$/.test(d||''))return null;return 2026-+d.slice(0,4)-(d.slice(5)>'12-28'?1:0)}
// Two birth dates corrected against the December 28, 2026 nflverse roster file.
const NFL305_DOB={'00-0040677':'2003-10-03','00-0039070':'2000-10-05'};
for(const b of NFL2026.bios){if(!b)continue;const m=nfl250Meta(b);if(NFL305_DOB[m.id])m.dob=NFL305_DOB[m.id];const d=m.dob;if(d&&nfl250Age(d)!==null){b.dob=d.slice(5,7)+'/'+d.slice(8,10)+'/'+d.slice(0,4);b.age=nfl250Age(d)}}
function nfl250Name(b){return nfl250Meta(b).name||nflStatsFor(b)?.name||nflName(b.name)}
function nfl250Chart(b){return nflChartFor(b).filter(r=>r.status==='active').sort((x,y)=>x.rank-y.rank)[0]||null}
const NFL_SPOT={1217:'S',1528:'S'},NFL_SPOT_V={1528:311}; // safeties their teams list as nickel corners: Derwin James (KS), Nick Cross (every defensive snap at safety in 2025 and 2026). V: the set that moved him, 308 if not said
function nfl250Role(b){const chart=nfl250Chart(b),role=nflPos(chart?.pos||b.pos);if(role[0]==='DL'&&['LDE','RDE','DE'].includes(chart?.pos)&&NFL2026.rows.some(r=>nflTeam(r.team)===nflTeam(b.team)&&r.status==='active'&&['LOLB','ROLB','RUSH'].includes(r.pos)))role[1]='IDL';if(NFL_SPOT[b.i])role[1]=NFL_SPOT[b.i];return role}
function nfl250Stat(row,k){return row?.[NFL250.keys.indexOf(k)+2]||0}
function nfl250Season(b){return nfl250Meta(b).seasons?.find(r=>r[0]===2026)}
// Independent percentiles from recent nflverse seasons, with modest evidence
// weights for proxy measures. Athletic attributes use the same league-wide scale.
const NFL252Scout={
 'Laremy Tunsil':{pbk:9.2,rbk:6.9},'Brandon Coleman':{pbk:4.5},'Sam Cosmi':{pbk:7.6,rbk:7.0},'Josh Conerly Jr.':{pbk:6.8,rbk:6.2},'Cam Jurgens':{pbk:7.8},'Troy Fautanu':{rbk:7.9},'Trent Williams':{pbk:9.5,rbk:9.5},'Penei Sewell':{pbk:9,rbk:9.4},
 'Quenton Nelson':{pbk:8.8,rbk:9},'Zach Frazier':{pbk:8.4,rbk:8.7},
 'Quinn Meinerz':{pbk:8.6,rbk:9.1},'Darnell Wright':{pbk:8.8,rbk:8.6},
 'Damien Lewis':{pbk:7.9,rbk:8.1},'Cooper Beebe':{pbk:8,rbk:8.1},'Jonah Jackson':{pbk:7.9,rbk:8.1},'Amarius Mims':{pbk:8.2,rbk:7.9},
 'Denzel Ward':{cov:9.6},'Trent McDuffie':{cov:9.2},'Nohl Williams':{cov:8.8},'Mansoor Delane':{cov:8.2},'D.J. Reed':{cov:8.5},'Byron Murphy Jr.':{cov:8.4},
 'Fred Warner':{cov:9.2,tkl:8.9},'Blake Cashman':{cov:8.3,tkl:8.4},'Zack Baun':{cov:8.8,tkl:8.5},
 'Will Anderson Jr.':{prs:9.3},'Boye Mafe':{prs:8.8},'Dexter Lawrence':{run:9.3},'Jeffery Simmons':{run:9.1,prs:8.9}
};
function nfl252Attributes(b,pos,spot,old){
 const r=nflStatsFor(b),name=nfl250Name(b),rank=nfl250Chart(b)?.rank||(b.section==='Reserves'?3:5),exp=b.exp==='R'?0:(+b.exp||0),prior=clamp(4.2+(rank===1?1.2:rank===2?.45:rank===3?0:-.45)+Math.min(.6,exp*.065)-(b.section==='Practice Squad'?.45:0),2.8,6.7),p={pos,spot,nat:spot,att:{}},evidence=NFL252_SKILLS[b.i]||{},scout=NFL252Scout[name]||{};
 for(const k of Object.keys(WEIGHT[pos]||{})){
   let q=Number.isFinite(r?.att?.[k])?r.att[k]:ABS_ATTR[k]?physMid(p,k):prior;
   if(ABS_ATTR[k]){if(k==='spd'&&r?.forty&&speedFromForty(r.forty)!==null)q=speedFromForty(r.forty);p.att[k]=clamp(q,1,10);continue}
   if(k==='arm'){p.att[k]=NFL_ARM[name]??clamp(6+(q-5)*.45,5.1,8.4);continue}
   if(k==='sta'){p.att[k]=clamp(q,1,10);continue} // appearances are not stamina
   if(scout[k]!==undefined)q=Number.isFinite(r?.att?.[k])?q*.26+scout[k]*.74:scout[k]; // independently assigned scouting estimate, not PFF grade
   const ev=evidence[k];if(ev){const w=ev[1]*(scout[k]!==undefined?.45:1);q=q*(1-w)+(1+9*ev[0]/100)*w;}
   p.att[k]=Math.round(clamp(q,1,10)*10)/10;
 }
 const att=nfl305Anchor(b,p,r,scout);if(old===true)return att;if(!old||old>=310)Object.assign(p.att,NFL_BEST[b.i]);
 return nfl306Solve(p,old===306?NFL_OVR1[b.i]:old===307?NFL_OVR2[b.i]:NFL_WAS[old]?.[b.i]||NFL_OVR[b.i],old===306);
}
// The skills above give a player his shape. NFL_OVR says how good he is, so everything moves up or down together until his overall is that number.
// His arm stays as measured, and his body moves a little at first and further only when his skills alone cannot get there.
function nfl306Solve(p,goal,first){ // first: the way the first set was fitted
 if(!goal)return p.att;
 const start={...p.att},off=()=>ovrOf(raw(p),false)-goal,aim=rawAt(goal,false);
 for(const lim of first?[.6,1.5,3,9]:[.6,1.5,2.2]){for(let i=0;i<40&&off();i++){const d=(aim-raw(p))*1.4||-off()*.05;for(const k in WEIGHT[p.pos]){if(k==='arm')continue;p.att[k]=ABS_ATTR[k]?clamp(p.att[k]+d*.35,Math.max(1,start[k]-lim),Math.min(10,start[k]+lim)):k==='sta'&&!first?clamp(p.att[k]+d*.6,3,10):clamp(p.att[k]+d,1,10)}}if(!off())break}
 for(const k in p.att)if(k!=='arm')p.att[k]=Math.round(p.att[k]*100)/100;
 return p.att;
}

// The separate skill estimates can miss badly as a whole: most established backs, receivers and tight ends came out well below their overall
// evaluation, while players nobody has measured got an average athlete's speed and passed them. So the finished rating is pulled toward
// the overall evaluation, or toward recent production when there is none.
const nfl305Fullback=b=>!!b&&(/FB/.test(b.pos||'')||nfl250Chart(b)?.pos==='FB');
function nfl305Production(b){
 let v=0,w=0;for(const row of nfl250Meta(b).seasons||[]){const base={2026:.5,2025:.32,2024:.18}[row[0]],g=nfl250Stat(row,'games');if(!base||!g)continue;const x=base*Math.min(1,g/6);v+=x*(nfl250Stat(row,'rushing_yards')+nfl250Stat(row,'receiving_yards'))/g;w+=x}
 return clamp(1.9+(w?v/w:0)*.026,1.9,4.6);
}
function nfl305Anchor(b,p,r,scout){
 const skill=['RB','WR','TE'].includes(p.pos),fb=p.pos==='RB'&&nfl305Fullback(b),known=Number.isFinite(r?.now)&&Number.isFinite(r?.stars),was=raw(p);
 if(!skill&&(!known||Object.keys(scout).length))return p.att;
 const goal=fb?1.9:known?clamp(r.now*.72+r.stars*.28,.5,5):nfl305Production(b),target=fb?Math.min(was,goal):skill?was+(goal-was)*.65:clamp(was,goal-.6,goal+.6),start={...p.att},lim=fb?2.6:.6;
 for(let i=0;i<14&&Math.abs(target-raw(p))>.03;i++){const d=(target-raw(p))*1.4;for(const k in WEIGHT[p.pos]){if(k==='arm')continue;p.att[k]=ABS_ATTR[k]?clamp(p.att[k]+d*.35,Math.max(1,start[k]-lim),Math.min(10,start[k]+lim)):clamp(p.att[k]+d,1,10)}}
 for(const k in WEIGHT[p.pos])if(!ABS_ATTR[k])p.att[k]=Math.round(p.att[k]*10)/10;
 return p.att;
}
const NFL252RatingCache=new Map();
function nfl250Grade(b){if(NFL252RatingCache.has(b.i))return NFL252RatingCache.get(b.i);const [pos,spot]=nfl250Role(b);const grade=pos?raw({pos,spot,nat:spot,att:nfl252Attributes(b,pos,spot)}):2.5;NFL252RatingCache.set(b.i,grade);return grade}
{const old=nflApply;nflApply=function(p,b,chart){old(p,b,chart);const name=nfl250Name(b).split(' ');p.fn=name.shift();p.ln=name.join(' ');p.age=b.age;p.nflRank=chart?.rank||99;p.nflLane=chart?.pos||b.pos;const role=nfl250Role(b);if(role[1]&&NAT[p.pos]?.includes(role[1]))p.spot=p.nat=role[1];
 p.att=nfl252Attributes(b,p.pos,p.spot);p.nflSkillVersion=312;p.pot=clamp(raw(p)+(p.age<26?.4:0),.5,5);setAthleticCeilings(p);
}}
function nfl250DepthOn(){return !!(L?.realRoster&&L.nflOverrides&&L.year===L.nflDepthYear)}
function nfl250ByRef(ref,tid){const p=Object.values(L.pl).find(p=>p.nflRef===ref&&p.tid===tid)||L.nflDepth?.[1000000+ref];return p?.tid===tid?p:null}
function nfl250Extra(tid){return Object.values(L.nflDepth||{}).filter(p=>p.tid===tid)}
function nfl250SeedDepth(){
 L.nflOverrides||={};L.nflDepthYear=L.year;
 // Existing midgame saves may still refer to old players until that game ends.
 if(!L.live){delete L.nflDepth;for(const row of Object.values(L.nflOverrides))for(const k of Object.keys(row))if(!L.pl[row[k]])delete row[k]}
}
{const old=r23RealRoster;r23RealRoster=function(){const n=old();nfl250SeedDepth();L.realSnapshot='December 28, 2026 · compact NFL roster';return n}}
function nfl250Lane(pos,i){
 return ({QB:['QB'],RB:['RB','RB'],TE:['TE'],WR:['LWR','RWR','SWR'],OT:['LT','RT'],IOL:['LG','C','RG'],DL:['EDGE','EDGE','IDL','IDL'],LB:['WLB','MLB','SLB'],DB:['LCB','RCB','SS','FS'],K:['PK']})[pos]?.[i]||pos;
}
function nfl250Fit(p,pos,lane){if(!p||p.pos!==pos)return -1000;const actual=p.nflLane||'';return actual===lane?12:lane==='EDGE'&&p.spot==='EDGE'||lane==='IDL'&&p.spot==='IDL'?10:lane==='SS'||lane==='FS'?p.spot==='S'?5:-7:lane==='LCB'||lane==='RCB'?p.spot==='CB'?5:-7:lane==='SLB'&&['RLB','ROLB','LLB','LOLB'].includes(actual)?4:lane==='RB'&&actual==='FB'?-4:NAT[pos]?.includes(lane)&&p.spot===lane?8:0}
function nfl250Lineup(tid){
 const ro=roster(tid),extras=nfl250Extra(tid),main=ro.filter(p=>healthy(p)&&!p.res&&!p.nflExtra),all=[...main,...ro.filter(p=>healthy(p)&&p.res&&!p.nflPractice),...extras.filter(p=>healthy(p)&&!p.nflPractice)],used=new Set(),lu={},override=L.nflOverrides?.[tid]||{};
 for(const pos of POS){lu[pos]=[];for(let i=0;i<LIMIT[pos];i++){const lane=nfl250Lane(pos,i),key=pos+'|'+i,choose=all.filter(p=>p.pos===pos&&!used.has(p.id)),o=choose.find(p=>p.id===override[key]);const val=p=>nfl250Fit(p,pos,lane)+(pos==='RB'&&tt305Fullback(p)?0:p.nflRank===1?15:p.nflRank&&p.nflRank<10?10-p.nflRank*2:p.nflRef===undefined&&!p.res?12:0)+raw(p)*.7+(p.nflExtra?0:.1);choose.sort((a,b)=>val(b)-val(a));const reserved=new Set(Object.entries(override).filter(([k])=>k!==key).map(([,v])=>v));const p=o||choose.find(p=>!reserved.has(p.id))||choose[0]||randomGuy(pos,i);used.add(p.id);lu[pos].push(p);}}
 return lu;
}
{const old=seated;seated=function(tid,lu){return tid<32&&nfl250DepthOn()?lu:old(tid,lu)}}
{const old=weekly;weekly=function(...a){const r=old(...a);if(nfl250DepthOn())for(const p of Object.values(L.nflDepth||{})){healWeek(p);p.cond=Math.min(100,p.cond+18)}return r}}
// Careers that began on older ratings. Before the first game everybody simply gets the new ones. Once games have been played in 2026 a player moves
// by the difference between the old and the new rating, so what he has gained or lost since stays. The user's own player and later seasons are
// left alone. Version 306 were the first of these ratings (NFL_OVR1), 307 (NFL_OVR2) go by the 2026 season, 308 weigh in earlier seasons more and have fewer players near the top. An online league moves when its commissioner sims, because every device has to agree on the ratings.
function nfl306Rerate(){
 if(!L.realRoster||L.college||L.live||L.year!==2026&&!L.online)return; // KS, 2026-12-30: online leagues under way get these ratings in any season, this one time
 // Online KS decides for each set whether leagues under way get it, and L.rt says which one a league has: 307 until it is brought up to date
 // (js/olboss.js) or simmed, 308 from 3.8.0, 309 in leagues made in 3.8.1 (four players KS set by hand), 310 since 3.9.0 (Derrick Brown). KS had 310
 // go to all of them. 311 only makes Nick Cross a safety at the 84 KS set, for all of them with the 3.9.1 move. 312 is Justin Jefferson at 97 (KS: "apply to all"),
 // and he and Cross show exactly their number (NFL_EXACT). Until its "up" move a league goes by the set its moves were made with.
 const set=!L.online||L.rt>=312?312:L.rt>=308?L.rt:307,level=()=>avg(Object.values(L.pl).filter(p=>p.tid>=0&&!p.career),raw),lvl=L.lvl?level():0;
 const fresh=L.year===2026&&L.week===1&&['pre','reg'].includes(L.phase)&&!L.sched?.flat().some(g=>g.hs!==undefined);
 const byHand=p=>L.clog?.some(c=>c.k==='rate'&&c.x.includes(' '+full(p)+' ('));
 for(const p of [...Object.values(L.pl),...Object.values(L.nflDepth||{})]){
  const b=nflBioFor(p);if(!b||p.nflSkillVersion>=set||p.career||p.id===L.career?.pid)continue;
  // from 3.8.0 on only the players KS set by hand differ, and whoever the commissioner has changed himself stays as he is
  if(p.nflSkillVersion>=308&&(NFL_WAS[p.nflSkillVersion]?.[b.i]===undefined||byHand(p))){p.nflSkillVersion=set;continue}
  const ex=set>=312&&L.year===2026&&!byHand(p)&&NFL_EXACT[b.i],goal=NFL_OVR[b.i];if(ex===1&&p.nflSkillVersion>=308&&ovrOf(raw(p),false)>=goal){p.nflSkillVersion=set;continue}
  const at=p.spot;const sv=NFL_SPOT_V[b.i]||308;if(set>=sv&&!(p.nflSkillVersion>=sv)&&NFL_SPOT[b.i]&&NAT[p.pos]?.includes(NFL_SPOT[b.i]))p.spot=p.nat=NFL_SPOT[b.i];
  const now=nfl252Attributes(b,p.pos,p.spot,set===312?undefined:set);
  if(fresh&&!p.st?.gp&&!p.car?.length&&!(L.online&&p.nflSkillVersion>305)){p.att=now;p.pot=clamp(raw(p)+(p.age<26?.4:0),.5,5)}
  else{const was=nfl252Attributes(b,p.pos,at,p.nflSkillVersion>305?p.nflSkillVersion:true),had=raw(p);for(const k in now)if(Number.isFinite(p.att[k])&&k!=='arm')p.att[k]=clamp(p.att[k]+now[k]-(was[k]??now[k]),1,10);p.pot=clamp((p.pot||had)+raw(p)-had,raw(p),5)}
  if(ex===1||ex&&L.online){const had=raw(p);nfl306Solve(p,goal);p.pot=clamp((p.pot||had)+raw(p)-had,raw(p),5)}
  p.nflSkillVersion=set;setAthleticCeilings(p);
 }
 if(lvl)L.lvl=Math.round((L.lvl+level()-lvl)*1000)/1000;
 nflOutAdd();nflPoolDown();
}
{const old=updateLeague;updateLeague=function(...a){const r=old(...a);L.set.style||='realistic';if(L.realRoster&&!L.nflOverrides&&L.year===2026&&['pre','reg'].includes(L.phase)&&!L.live)nfl250SeedDepth();
 if(!L.online)nfl306Rerate();
 return r}}

// Profiles are based on factual season rows, independent of in-game career progress.
const NFL250Labels={games:'G',completions:'CMP',attempts:'ATT',passing_yards:'PASS YD',passing_tds:'PASS TD',passing_interceptions:'INT',carries:'CAR',rushing_yards:'RUSH YD',rushing_tds:'RUSH TD',receptions:'REC',targets:'TGT',receiving_yards:'REC YD',receiving_tds:'REC TD',def_tackles_solo:'SOLO',def_tackles_with_assist:'TKL (ASSISTED)',def_tackle_assists:'AST',def_tackles_for_loss:'TFL',def_sacks:'SACK',def_interceptions:'INT',def_pass_defended:'PD',def_fumbles_forced:'FF',fg_made:'FGM',fg_att:'FGA',fg_long:'LONG',pat_made:'XPM',pat_att:'XPA',pt_att:'PUNTS',pt_yards:'PUNT YD',penalties:'PEN',penalty_yards:'PEN YD',kickoff_returns:'KR',kickoff_return_yards:'KR YD',punt_returns:'PR',punt_return_yards:'PR YD'};
function nfl250Columns(b){const pos=nfl250Role(b)[0];return ['games',...(pos==='QB'?['completions','attempts','passing_yards','passing_tds','passing_interceptions','rushing_yards','rushing_tds']:pos==='RB'?['carries','rushing_yards','rushing_tds','receptions','receiving_yards','receiving_tds']:['WR','TE'].includes(pos)?['targets','receptions','receiving_yards','receiving_tds','rushing_yards','rushing_tds']:['DB','LB','DL'].includes(pos)?['def_tackles_solo','def_tackle_assists','def_tackles_for_loss','def_sacks','def_interceptions','def_pass_defended','def_fumbles_forced']:pos==='K'?['fg_made','fg_att','fg_long','pat_made','pat_att']:b.pos==='PT'?['pt_att','pt_yards']:['penalties','penalty_yards'])]}
function nfl250StatsTable(b){const m=nfl250Meta(b),rows=m.seasons||[],cols=nfl250Columns(b);if(!rows.length)return '<p class="dim">'+(m.noNFLGames?'No NFL regular-season appearance as of this snapshot.':'No regular-season statistical row in the source; not assumed to be zero.')+'</p>';const data=(r,k)=>nfl250Stat(r,k),tot=k=>k==='fg_long'?Math.max(...rows.map(r=>data(r,k))):sum(rows,r=>data(r,k));const row=(label,vals)=>'<tr><td>'+esc(label)+'</td>'+vals.map(n=>'<td>'+Number(n.toFixed(2)).toLocaleString()+'</td>').join('')+'</tr>';return '<div class="nfl250-scroll"><table class="nfl250-stats"><thead><tr><th>SEASON</th>'+cols.map(k=>'<th>'+NFL250Labels[k]+'</th>').join('')+'</tr></thead><tbody>'+[...rows].reverse().map(r=>row(r[0]+' '+r[1],cols.map(k=>data(r,k)))).join('')+row('CAREER',cols.map(tot))+'</tbody></table></div><p class="dim">Regular-season source statistics only. Games represent the source stat records; offensive line blocking grades are not supplied.</p>'}
function nfl250Head(b){const h=nfl250Meta(b).head;return h&&/^https:\/\//.test(h)?h:null}
function nfl250Portrait(b){const src=nfl250Head(b);return src?'<img class="nfl250-head" src="'+esc(src)+'" loading="lazy" alt="'+esc(nfl250Name(b))+'" onerror="this.hidden=true;this.nextElementSibling.hidden=false"><span class="nfl250-placeholder" hidden>#'+esc(b.num)+'</span>':'<span class="nfl250-placeholder">#'+esc(b.num)+'</span>'}
const oldFace250=faceURL;faceURL=function(p){const b=nflBioFor(p);return b&&nfl250Head(b)||oldFace250(p)};
function nfl252Ordinal(n){return n+([11,12,13].includes(n%100)?'th':({1:'st',2:'nd',3:'rd'}[n%10]||'th'))}
function nfl252Evidence(b){const ev=NFL252_SKILLS[b.i]||{},keys=Object.keys(ev);if(!keys.length)return '<p class="dim">Skill ratings are scouting estimates'+(NFL252Scout[nfl250Name(b)]?' informed by public scouting and performance reports':' based on available player context')+': no qualifying statistical sample for a skill proxy.</p>';return '<h3>Statistical skill evidence</h3><p class="dim">Percentile among qualified players at the same role. Production proxies are not film grades or physical testing.</p>'+keys.map(k=>polRow(ATTR[k]+' proxy',nfl252Ordinal(Math.round(ev[k][0]))+' percentile · '+ev[k][2])).join('')}
const oldRecord250=nflRecord;nflRecord=function(b,row=line){const m=nfl250Meta(b),x=nflExtras(b),r=nflStatsFor(b),f=(k,v)=>row(k,esc(v??'Not recorded')),rating=nfl250Grade(b);return '<div class="nfl250-bio">'+nfl250Portrait(b)+'<div><b>'+esc(nfl250Name(b))+'</b><div>'+esc(nflTeam(b.team)+' · '+b.pos+' · #'+b.num)+'</div><p>Overall '+ovrOf(rating,false)+'</p></div></div>'+f('NFL team',nflTeam(b.team))+f('Roster status',nflStatus(b))+f('Date of birth',b.dob)+f('Age at snapshot',b.age)+f('Height / weight',b.ht+' · '+b.wt+' lb')+f('College',b.college)+f('Hometown',x.town||'Not verified')+f('Draft',nflDraftText(b))+f('Experience',b.exp==='R'?'Rookie':b.exp+' seasons')+f('Original club',b.original)+f('Honors',r?.honors?.join(', ')||'Not recorded')+nfl252Evidence(b)+'<h3>Real-world statistics · regular season</h3>'+nfl250StatsTable(b)};
function nfl250Player(ref,tid){const p=nfl250ByRef(ref,tid);return p||Object.values(L.pl).find(p=>p.nflRef===ref)||L.nflDepth?.[1000000+ref]}
function nfl250Set(tid,pos,i,id){if(!nfl250DepthOn()||L.live||F.on||tid!==me()||!POS.includes(pos)||i<0||i>=LIMIT[pos])return false;const p=P(+id);if(!p||p.tid!==tid||p.pos!==pos||!healthy(p)||p.nflPractice)return false;const overrides=L.nflOverrides[tid]||={};for(const key in overrides)if(overrides[key]===p.id)delete overrides[key];overrides[pos+'|'+i]=p.id;return true}
ACT.g250depth=(pos,i,id)=>{if(nfl250Set(me(),pos,+i,+id)){save();ACT.nflsnapshot();toast('Gameday lineup updated')}else nope('Player is unavailable or cannot fill this position.')};
{const old=takeSpot;takeSpot=function(pos,i,id){if(!nfl250DepthOn())return old(pos,i,id);return nfl250Set(me(),pos,i,id)?'':'Player is unavailable for that game-day slot.'}}
{const old=seatCard;seatCard=function(pos,i){if(!nfl250DepthOn())return old(pos,i);const ps=[...roster(me()),...nfl250Extra(me())].filter(p=>p.pos===pos&&healthy(p)&&!p.nflPractice).sort((a,b)=>(a.nflRank||99)-(b.nflRank||99)||raw(b)-raw(a)),cur=lineup(me())[pos][i];modal('<h2>Choose '+esc(nfl250Lane(pos,i))+'</h2>'+ps.map(p=>'<button class="v2playerrow" data-a="seatin|'+pos+'|'+i+'|'+p.id+'">'+face(p)+'<span>'+esc(full(p))+'<small>'+esc(p.nflLane||p.pos)+(p.id===cur?.id?' · STARTING':'')+'</small></span><b>'+polOverall(p)+'</b></button>').join('')+polBtn('close','Back'))}}
ACT.g250reset=()=>{if(nfl250DepthOn()&&!L.live&&!F.on){delete L.nflOverrides[me()];save();ACT.nflsnapshot()}};
function nfl250Slots(tid){const lu=lineup(tid);return '<div class="nfl250-slots">'+POS.flatMap(pos=>lu[pos].map((p,i)=>'<div><small>'+esc(nfl250Lane(pos,i))+'</small><b>'+esc(full(p))+'</b></div>')).join('')+'</div>'}
function nfl250Actions(p){if(!p||!nfl250DepthOn()||p.tid!==me()||!healthy(p)||p.nflPractice||L.live||F.on)return '';return '<div class="v2row">'+Array.from({length:LIMIT[p.pos]},(_,i)=>polBtn('g250depth|'+p.pos+'|'+i+'|'+p.id,'Start '+nfl250Lane(p.pos,i))).join('')+'</div>'}
function nfl252TeamCode(){const team=nflTeam(UI.nflTeam||TEAM_SETS.nfl[me()]?.[2]);return TEAM_SETS.nfl.some(t=>t[2]===team)?team:TEAM_SETS.nfl[me()][2]}
function nfl252RosterRows(team){return NFL2026.bios.filter(b=>b&&nflTeam(b.team)===nflTeam(team))}
function nfl252Directory(team,filter){
 const tid=L.teams.find(t=>nflTeam(t.ab)===team)?.id,all=nfl252RosterRows(team),res=all.filter(b=>b.section==='Reserves'),act=all.filter(b=>b.section==='Active Players'),ps=all.filter(b=>b.section==='Practice Squad'),lookup=new Map();
 for(const p of [...Object.values(L.pl),...Object.values(L.nflDepth||{})])if(p.tid===tid&&Number.isInteger(p.nflRef))lookup.set(p.nflRef,p);
 const tabs=[['all','All ('+all.length+')'],['active','Active ('+act.length+')'],['ir','IR / reserves ('+res.length+')'],['ps','Practice squad ('+ps.length+')']];
 const groups=filter==='all'?[['Active NFL players',act],['Injured / reserve list',res],['Practice squad',ps]]:filter==='active'?[['Active NFL players',act]]:filter==='ir'?[['Injured / reserve list',res]]:[['Practice squad',ps]];
 const row=b=>{
   const p=lookup.get(b.i),x=nfl250Chart(b),status=b.section==='Active Players'?(x?x.pos+' '+x.rank:'Active'):nflStatus(b),live=p?.inj&&!p.inj.play?' · Unavailable in career':p?.nflPractice?' · Practice squad':p&&nfl250DepthOn()&&b.section==='Reserves'?' · Career recovery status: available':'';
   return '<div class="nfl250-player"><button class="v2playerrow" data-a="nflprofile|'+b.i+'">'+nfl250Portrait(b)+'<span>'+esc(nfl250Name(b))+'<small>'+esc('#'+b.num+' · '+b.pos+' · age '+b.age+' · '+b.college)+'</small></span><strong>'+esc(status+live)+'<small>'+ovrOf(nfl250Grade(b),false)+' OVR</small></strong></button>'+nfl250Actions(p)+'</div>';
 };
 const sort=(a,b)=>POS.indexOf(nfl250Role(a)[0])-POS.indexOf(nfl250Role(b)[0])||(nfl250Chart(a)?.rank||99)-(nfl250Chart(b)?.rank||99)||a.name.localeCompare(b.name);
 return '<div class="v2row"><select id="nfl240Team" aria-label="NFL team">'+TEAM_SETS.nfl.map(t=>'<option value="'+t[2]+'" '+(t[2]===team?'selected':'')+'>'+esc(t.slice(0,2).join(' '))+'</option>').join('')+'</select>'+polTabs(tabs,filter,'nflfilter')+'</div>'+
 (tid!==undefined&&nfl250DepthOn()&&['all','active'].includes(filter)?polPanel('Playable starters',nfl250Slots(tid)+(tid===me()?polBtn('g250reset','Reset lineup'):'')+'<p class="dim">Select eligible players below to set a starting slot. This is separate from your contracted roster.</p>'):'')+
 groups.map(([label,list])=>polPanel(label+' · '+list.length,list.length?[...list].sort(sort).map(row).join(''):'<p>No players in this category.</p>')).join('');
}
nflSnapshotScreen=function(){const team=nfl252TeamCode(),filter=['all','active','ir','ps'].includes(UI.nflFilter)?UI.nflFilter:'all';return v2Shell('NFL depth charts & reserve lists','December 26, 2026 snapshot · '+esc(team),nfl252Directory(team,filter),polBtn('close','Back'))};
ACT.nflsnapshot=(mode)=>{if(!L)return;if(mode==='own'||mode==='ir'||UI.nflDirectoryLeague!==L){UI.nflTeam=TEAM_SETS.nfl[me()][2];UI.nflFilter=mode==='ir'?'ir':'all';}UI.nflDirectoryLeague=L;screen(nflSnapshotScreen);$('#sheet').scrollTop=0;const body=$('#sheet').querySelector('.v2body');if(body)body.scrollTop=0};
ACT.nflfilter=k=>{UI.nflFilter=k;ACT.nflsnapshot()};
{const old=polRosterScreen;polRosterScreen=function(){const html=old();if(!L?.realRoster)return html;return html.replace('<main class="v2body">','<main class="v2body">'+nfl252Shortcut())}}
function nfl252Shortcut(){const team=TEAM_SETS.nfl[me()][2],r=nfl252RosterRows(team).filter(b=>b.section==='Reserves');return '<div class="v2row nfl252-shortcut">'+polBtn('nflsnapshot|own','NFL depth chart','v2primary')+polBtn('nflsnapshot|ir','NFL IR / reserves ('+r.length+')')+'</div>'}
{const old=V.roster;V.roster=function(){const html=old();return L?.realRoster?html.replace('<main>','<main>'+nfl252Shortcut()):html}}
ACT.nflprofile=i=>{const b=NFL2026.bios[+i];if(!b)return;const tid=L.teams.find(t=>realAb(t)===nflTeam(b.team))?.id,p=nfl250Player(b.i,tid);screen(()=>v2Shell(esc(nfl250Name(b)),esc(b.pos+' · '+nflTeam(b.team)),polPanel('Real NFL record',nflRecord(b,polRow))+ (p?polPanel('Game-day profile',polRow('In-game rating',polOverall(p))+'<p>'+esc(seasonLine(p,careerOf(p)))+'</p>'+nfl250Actions(p)):'') ,(p&&!p.nflExtra?polBtn('p|'+p.id,'Contracted player'):'')+polBtn('nflsnapshot','NFL roster')+polBtn('close','Close')))};
{const old=ACT.p;ACT.p=id=>{const p=P(+id);if(p?.nflExtra)return ACT.nflprofile(p.nflRef);return old(id)}}
ACT.g250exdepth=side=>{const x=UI.r23ex;if(!x||x.src!=='nfl'||!['mine','opp'].includes(side))return;const tid=x[side],team=TEAM_SETS.nfl[tid][2];x.depth||={};const choices=x.depth[side]||={};screen(()=>v2Shell('Exhibition depth chart',esc(TEAM_SETS.nfl[tid].slice(0,2).join(' ')),polPanel('Choose starting players',POS.flatMap(pos=>Array.from({length:LIMIT[pos]},(_,i)=>{const key=pos+'|'+i,bs=NFL2026.bios.filter(b=>b&&nflTeam(b.team)===team&&nfl250Role(b)[0]===pos).sort((a,b)=>(nfl250Chart(a)?.rank||99)-(nfl250Chart(b)?.rank||99));return '<label class="r23-key">'+esc(nfl250Lane(pos,i))+'<select data-g250-side="'+side+'" data-g250-slot="'+key+'"><option value="">Automatic NFL depth</option>'+bs.map(b=>'<option value="'+b.i+'" '+(choices[key]===b.i?'selected':'')+'>'+esc(nfl250Name(b)+' · '+(nfl250Chart(b)?.pos||b.pos))+'</option>').join('')+'</select></label>'})).join('')),polBtn('r23ex','Back to matchup')))};
document.addEventListener('change',e=>{const side=e.target.dataset?.g250Side,key=e.target.dataset?.g250Slot;if(!side||!key||!UI.r23ex)return;const d=UI.r23ex.depth[side];if(e.target.value==='')delete d[key];else {for(const k in d)if(d[k]===+e.target.value)delete d[k];d[key]=+e.target.value}ACT.g250exdepth(side)});
R23.version='2.6.0';render();
