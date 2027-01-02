// 3.0.4: compact recoverable saves, healthy real-roster starts, live-date franchise,
// personnel and on-field refinements. No changes to input controls or contract offers.
function ttSaveEncode(raw){
 if(typeof raw!=='string'||raw.length>30000000)throw Error('Save too large');
 // The dictionary is an open-addressed table (prefix * 256 + byte -> code): the same output as a Map, several times quicker.
 const a=new TextEncoder().encode(raw),mask=262143,keys=new Int32Array(mask+1).fill(-1),vals=new Uint16Array(mask+1),chunk=new Uint16Array(8192),parts=[];let next=257,p=-1,hash=2166136261,m=0;
 const put=n=>{chunk[m++]=n+32;if(m===8192){parts.push(String.fromCharCode.apply(null,chunk));m=0}};
 for(let i=0;i<a.length;i++){const b=a[i];hash=Math.imul(hash^b,16777619)>>>0;if(p<0){p=b;continue}
  const k=p*256+b;let h=(Math.imul(k,0x9E3779B1)>>>14)&mask;while(keys[h]!==k&&keys[h]!==-1)h=(h+1)&mask;if(keys[h]===k){p=vals[h];continue}
  put(p);if(next<55000){keys[h]=k;vals[h]=next++}else{put(256);keys.fill(-1);next=257}p=b}
 if(p>=0)put(p);if(m)parts.push(String.fromCharCode.apply(null,chunk.subarray(0,m)));const packed='TTZ2:'+hash.toString(16).padStart(8,'0')+':'+parts.join('');return packed.length<raw.length?packed:raw;
}
function ttSaveDecode(s){
 if(typeof s!=='string'||!/^TTZ[12]:/.test(s))return s;const checked=s.startsWith('TTZ2:'),start=checked?14:5,hashText=checked?s.slice(5,13):null;if(checked&&(!/^[0-9a-f]{8}$/.test(hashText)||s[13]!==':'))throw Error('Invalid save checksum header');
 const pre=new Uint16Array(55000),end=new Uint8Array(55000),stack=new Uint8Array(55001);
 let next=257,prev=-1,n=0,first=0,hash=2166136261,out=new Uint8Array(Math.min(30000000,Math.max(1024,s.length*4)));
 function push(b){if(n>=30000000)throw Error('Save exceeds decoded size limit');if(n===out.length){const q=new Uint8Array(Math.min(30000000,out.length*2));q.set(out);out=q}out[n++]=b;if(checked)hash=Math.imul(hash^b,16777619)>>>0}
 for(let i=start;i<s.length;i++){let code=s.charCodeAt(i)-32;if(code===256){next=257;prev=-1;continue}
  if(code<0||code>=55000||code>next||code===next&&prev<0)throw Error('Invalid compressed save');
  let c=code,j=0;if(c===next){stack[j++]=first;c=prev}while(c>=257){if(c>=next||j>=55000)throw Error('Invalid save dictionary');stack[j++]=end[c];c=pre[c]}if(c<0||c>255)throw Error('Invalid save token');first=c;stack[j++]=c;while(j)push(stack[--j]);if(prev>=0&&next<55000){pre[next]=prev;end[next]=first;next++}prev=code
 }
 if(checked&&hash.toString(16).padStart(8,'0')!==hashText)throw Error('Save checksum mismatch');return new TextDecoder('utf-8',{fatal:true}).decode(out.subarray(0,n));
}
// The stored copy this save replaces, still packed. A copy that no longer reads is not kept as a checkpoint and never stops a new save.
function ttSavePrior(k){const s=localStorage.getItem(k);if(!s)return null;try{ttSaveRead(k);return s}catch{return null}}
var ttSaveCache;
function ttSaveRead(k){const s=localStorage.getItem(k);if(!s)return s;ttSaveCache||=new Map();const hit=ttSaveCache.get(k);if(hit?.packed===s)return hit.raw;const raw=ttSaveDecode(s);ttSaveCache.set(k,{packed:s,raw});return raw}
// How many characters fit. Safari, and every browser on an iPhone, counts two bytes for each and stops at 5 MB: half of what Chrome, Edge and Firefox-style
// browsers on computers and Android give. Safari 16 could empty ALL storage when a page went over (WebKit bug 245479), so there the game stops short of it by itself.
const ttApple=()=>typeof navigator!=='undefined'&&/AppleWebKit/.test(navigator.userAgent||'')&&!/Chrome\/|Chromium\/|Android/.test(navigator.userAgent),ttLimit=()=>ttApple()?2560000:5200000;
function ttStored(){let n=0;for(let i=0;i<localStorage.length;i++){const k=localStorage.key(i);n+=k.length+(localStorage.getItem(k)||'').length}return n}
function ttStore(k,v){if(ttApple()&&ttStored()-(localStorage.getItem(k)||'').length+v.length>ttLimit())throw Error('Storage is full');localStorage.setItem(k,v)}
// A save that did not fit goes to the roomier store that holds the checkpoints, so nothing played is lost while room is made.
function ttKeepAside(k,raw){try{if(typeof r23Checkpoint==='function')r23Checkpoint(k,ttSaveEncode(raw))}catch(e){}}
function ttSaveWrite(k,raw){const packed=ttSaveEncode(raw);ttStore(k,packed);ttSaveCache||=new Map();ttSaveCache.set(k,{packed,raw});}
function ttCompressLegacy(){for(const k of SLOTS)try{const raw=localStorage.getItem(k);if(raw&&!/^TTZ[12]:/.test(raw)){r23Validate(raw);ttSaveWrite(k,raw)}}catch(e){console.warn('Legacy save left intact',k,e.message)}}
function ttUsage(){let n=0,raw=0,slots=0;for(const k of SLOTS)try{const x=localStorage.getItem(k);if(x){n+=x.length;raw+=ttSaveRead(k).length;slots++}}catch{}return{n,raw,slots}}
ACT.polmanage=()=>screen(()=>{const u=ttUsage(),pct=u.raw?Math.round(100*(1-u.n/u.raw)):0;return v2Shell('Manage saves','Local-first · compressed careers',polPanel('Storage',polRow('Stored characters',u.n.toLocaleString())+polRow('Uncompressed characters',u.raw.toLocaleString())+polRow('Space saved',pct+'%')+bar(u.n,ttLimit()*.9)+(u.n>ttLimit()*.7?'<p class="r23-alert">Browser storage may be near its limit. Export backups.</p>':'')+polBtn('r23diagnostic','Diagnostics'))+polSaveCards(saves(),true)+polPanel('Backups and recovery',saves().map(s=>polRow(esc(s.custom||savedName(s)),polBtn('r23export|'+s.k,'Export JSON')+polBtn('r23recover|'+s.k,'Restore checkpoint'))).join('')||'<p>No careers.</p>'),polBtn('close','Back'))});
ACT.tt303exit=()=>{if(!L||F.on||POL.batch)return nope('Finish or leave the game before exiting.');if(save()){ACT.newgame();UI.c271League=null;render()}else nope('Save failed. Export a backup before leaving.')};
{const old=Game.act.quitgame;Game.act.quitgame=function(){if(R23.ex)return r23ExExit();if(!L)return;closeModal();Game.leaving(1);clearTimeout(Game.tm);if(!L.live)return;if(!save())return nope('Unable to save the game. Export a backup before leaving.');F.stop();$('#game').hidden=true;document.body.style.overflow='';ACT.newgame()}}
const TT303_PICKS=[[2027,1,'IND','NYJ'],[2027,1,'DAL','NYJ'],[2027,1,'GB','DAL'],[2027,1,'LAR','CLE'],[2027,1,'JAX','PHI'],[2027,1,'CHI','TEN'],[2027,2,'HOU','ARI'],[2027,2,'BUF','TEN'],[2027,2,'JAX','ATL'],[2027,3,'PHI','MIN'],[2027,3,'DAL','PIT'],[2027,3,'LAR','KC'],[2027,3,'SEA','IND'],[2027,3,'MIN','LV'],[2028,1,'CHI','TEN'],[2028,1,'NE','PHI'],[2028,2,'DAL','PIT'],[2028,2,'LAR','CLE'],[2028,2,'BAL','PHI']];
function ttSeedPicks(){const id=Object.fromEntries(L.teams.map(t=>[t.ab,t.id]));for(const [y,r,o,own] of TT303_PICKS){const p=L.picks.find(p=>p.y===y&&p.r===r&&p.o===id[o]);if(p)p.own=id[own]}L.ttPickSnapshot=1;L.ttConditional2027=1}
{const old=startDraft;startDraft=function(){if(L.ttConditional2027&&L.year===2026&&L.draftOrder){const a=L.picks.find(p=>p.y===2027&&p.r===1&&TEAM_SETS.nfl[p.o][2]==='DAL'),b=L.picks.find(p=>p.y===2027&&p.r===1&&TEAM_SETS.nfl[p.o][2]==='GB');if(a&&b&&L.draftOrder.indexOf(b.o)<L.draftOrder.indexOf(a.o)){[a.own,b.own]=[b.own,a.own];news('Conditional first-round picks settled: the earlier Dallas/Green Bay selection goes to the holder of the better-pick rights.')}delete L.ttConditional2027}return old()}}
{const old=addPicks;addPicks=function(y){old(y);if(y===2029&&L.realRoster&&L.ttPickSnapshot){for(const [r,o,d] of [[2,'JAX','PHI'],[3,'LAR','CLE']]){const k=L.picks.find(p=>p.y===y&&p.r===r&&TEAM_SETS.nfl[p.o][2]===o);if(k)k.own=TEAM_SETS.nfl.findIndex(t=>t[2]===d)}}}}
function ttDeadEligible(p){return !!(L&&!L.college&&(!L.mode||L.mode==='franchise')&&!R23.ex&&p?.tid===me()&&p.con&&p.con.sal>0&&!(L.phase==='off'&&p.con.yrs===0))}
function ttDeadCap(tid){if(!L||L.college||L.mode&&L.mode!=='franchise')return 0;return L.ttDead?.[thisYear()]?.[tid]||0}
function ttRecordDead(p){const all=L.ttDead||={},y=thisYear(),row=all[y]||={};row[p.tid]=Math.round(((row[p.tid]||0)+p.con.sal*.5)*100)/100;for(const k of Object.keys(all))if(+k<y-1)delete all[k]}
function ttRosterPlayers(){return [...Object.values(L.pl),...Object.values(L.nflDepth||{})]}
function ttImportedInjury(p){return /^(NFL reserve list|Imported injured reserve)/.test(p.inj?.n||'')}
function ttHealth(reset){
 if(!L.realRoster)return;
 for(const p of ttRosterPlayers())if(reset||ttImportedInjury(p)){p.inj=null;delete p.nflIRSeed;if(reset)p.cond=100}
 L.ttHealthy=1;
}
const TT303_RETURNS=new Set(['Puka Nacua','Jalen Hurts','Laremy Tunsil','Michael Wilson','Terry McLaurin']);
function ttUsageScore(p,key){const b=nflBioFor(p),row=b&&nfl250Season(b),real=row?nfl250Stat(row,key):0;if(key==='carries'&&L.realRoster){const played=p.st?.gp||0;if(L.year>2026)return (p.st?.ra||0)+Math.max(0,1-played/8)*Math.min(real,100)*.22;if(L.ttToday)return Math.max(real,p.st?.ra||0);return real+Math.min(100,p.st?.ra||0)*.6}return real}
// Fullbacks are listed as running backs here, but they block. They only carry the ball when nobody else is left.
const tt305Fullback=p=>p?.pos==='RB'&&(p.nflLane==='FB'||/FB/.test(nflBioFor(p)?.pos||''));
function ttPrior(p){return TT303_RETURNS.has(full(p))?100:raw(p)*4+Math.min(6,ttUsageScore(p,'games')*.4)+Math.min(9,(ttUsageScore(p,'targets')+ttUsageScore(p,'carries')+ttUsageScore(p,'attempts')*.3)*.045)+Math.min(6,ttUsageScore(p,'def_tackles_solo')*.08)}
// Retain existing compact salary slots, but replace a lower-ranked roster identity with a returned major starter.
// Supplemental players remain available for lineup overrides, not tradeable without a contract.
function ttReturnStarters(){
 for(const p of Object.values(L.pl))if(TT303_RETURNS.has(full(p))){p.nflRank=1;p.ttReturn=1}
}
{const old=r23RealRoster;r23RealRoster=function(){const n=old();ttHealth(true);ttReturnStarters();ttSeedPicks();for(const t of L.teams)ttBackDefaults(t.id);L.realSnapshot='December 26, 2026 roster · all players healthy at start';if(UI.nw?.today&&R23.seedReal&&!R23.ex)ttStartToday();return n}}
{const old=updateLeague;updateLeague=function(...a){const x=old(...a);if(L.realRoster&&!L.ttHealthy){ttHealth(false);if(L.year===2026&&L.week===1&&!L.live&&!L.sched?.flat().some(g=>g.hs!==undefined)){ttReturnStarters();if(!L.ttPickSnapshot)ttSeedPicks();for(const t of L.teams)ttBackDefaults(t.id)}}return x}}
{const old=nfl250Fit;nfl250Fit=function(p,pos,lane){return old(p,pos,lane)+(p?.ttReturn?16:0)}}
function ttBackDefaults(tid){const lu=lineup(tid),a=lu.RB.filter(p=>!p.rand);if(a.length<2)return;const [x,y]=a.sort((p,q)=>ttUsageScore(q,'carries')-ttUsageScore(p,'carries')||raw(q)-raw(p));const n=ttUsageScore(x,'carries'),m=ttUsageScore(y,'carries'),t=T(tid);t.rb={...t.rb,main:x.id,split:n+m>=10?clamp(Math.round(100*n/(n+m)),50,88):clamp(Math.round(62+(raw(x)-raw(y))*11),50,83),power:x.att.pow>=y.att.pow?x.id:y.id,third:x.att.hnd>=y.att.hnd?x.id:y.id,goal:x.att.pow>=y.att.pow?x.id:y.id,fresh:1};}
{const old=rbRoles;rbRoles=function(tid,lu){const r=old(tid,lu);if(allStarTeam(tid))return r;if(!L.realRoster){if(!isMine(tid)){const [a,b]=lu.RB.slice().sort((x,y)=>raw(y)-raw(x));r.main=a;r.other=b;r.split=clamp(62+(raw(a)-raw(b))*13-((b.cond??100)-(a.cond??100))*.35,45,84)}return r}if(!isMine(tid)&&L.year>2026){
 // Later seasons have no real carries to go by: the better back leads, by a margin that follows the gap between them.
 const v=p=>raw(p)-(tt305Fullback(p)?3:0),[a,b]=lu.RB.slice().sort((x,y)=>v(y)-v(x));r.main=a;r.other=b;r.split=clamp(63+(v(a)-v(b))*12-((b.cond??100)-(a.cond??100))*.38,35,85);
 r.power=r.goal=a.att.pow>=b.att.pow?a:b;r.third=a.att.hnd>=b.att.hnd?a:b;
 }else if(!isMine(tid)){
 const a=lu.RB.slice().sort((x,y)=>(ttUsageScore(y,'carries')*.045+raw(y)*2.2)-(ttUsageScore(x,'carries')*.045+raw(x)*2.2));r.main=a[0];r.other=a[1];const x=ttUsageScore(a[0],'carries'),y=ttUsageScore(a[1],'carries');r.split=x+y>=10?clamp(100*x/(x+y),50,88):clamp(62+(raw(a[0])-raw(a[1]))*10,50,85);r.split=clamp(r.split-((r.other.cond??100)-(r.main.cond??100))*.38,35,88);
 r.power=r.goal=a[0].att.pow>=a[1].att.pow?a[0]:a[1];r.third=a[0].att.hnd>=a[1].att.hnd?a[0]:a[1]
 }return r}}
{const old=playerValue;playerValue=function(p){const v=old(p);if(!L.realRoster||L.college||!p.nflRef&&p.nflRef!==0||v<=0)return v;const prod=ttPrior(p),star=clamp((raw(p)-3.1)/1.6,0,1),age=clamp((29-p.age)*.027,-.20,.22),premium=p.pos==='QB'?1.28:['WR','OT','DL','DB'].includes(p.pos)?1.12:1;return v*(1+age+star*.30)*premium+Math.min(9,Math.max(0,prod-raw(p)*4)*.48)}}
{const old=fitOf;fitOf=function(p,tid,giving,ctx=NOCTX){if(!L.realRoster||L.college||!p?.pos)return old(p,tid,giving,ctx);const lu=ctx===NOCTX?lineup(tid):(ctx.ttLineup||=lineup(tid)),depth=ctx===NOCTX?[...roster(tid),...nfl250Extra(tid)]:(ctx.ttDepth||=[...roster(tid),...nfl250Extra(tid)]),seen=new Set(),pool=[...(lu[p.pos]||[]),...depth.filter(q=>q.pos===p.pos&&healthy(q)&&!q.nflPractice),...ctx.inn.filter(q=>q.pos===p.pos)].filter(q=>q.id!==p.id&&!ctx.out.includes(q)&&!seen.has(q.id)&&seen.add(q.id)),n=LIMIT[p.pos],next=pool.sort((a,b)=>raw(b)-raw(a))[n-1],gap=raw(p)-(next?raw(next):1.3),prime=p.age<=DECLINE[p.pos]-2;
 if(giving)return p.res&&!lu[p.pos]?.includes(p)?old(p,tid,giving,ctx):clamp(1+Math.max(0,gap)*.16+(p.pos==='QB'&&prime&&raw(p)>3.5?.22:0),.92,1.48);
 return gap>.2?clamp(1+gap*.10,1,1.27):prime&&p.pot>raw(p)+.3?.82:n===1?.45:.68;
}}
{const old=tradeEval;tradeEval=function(tid,mine,theirs){const v=old(tid,mine,theirs);if(!L.realRoster||L.college||!mine.length||!theirs.length)return v;const big=Math.max(0,...theirs.map(asset).filter(Boolean).map(p=>isPick(p)?pickValue(p):playerValue(p))),best=Math.max(0,...mine.map(asset).filter(Boolean).map(p=>isPick(p)?pickValue(p):playerValue(p)));if(big>35&&best<big*.55){v.ratio*=.64+.36*best/(big*.55);v.get*=.85}return v}}
function ttSeedTodayStats(one){
 const map={games:'gp',completions:'pc',attempts:'pa',passing_yards:'py',passing_tds:'ptd',passing_interceptions:'pin',carries:'ra',rushing_yards:'ry',rushing_tds:'rtd',receptions:'rc',targets:'tg',receiving_yards:'rcy',receiving_tds:'rctd',def_tackles_for_loss:'tfl',def_sacks:'sk',def_interceptions:'int',def_pass_defended:'pbu',def_fumbles_forced:'ff',fg_made:'fgm',fg_att:'fga',fg_long:'fgl',pat_made:'xpm',pat_att:'xpa',pt_att:'pn',pt_yards:'pny',kickoff_returns:'kr',kickoff_return_yards:'kry'};
 for(const p of one?[one]:ttRosterPlayers()){const b=nflBioFor(p),r=b&&nfl250Season(b);if(!r)continue;const st=p.st||={};for(const [k,v] of Object.entries(map)){const n=nfl250Stat(r,k);if(n)st[v]=n}const tk=nfl250Stat(r,'def_tackles_solo')+nfl250Stat(r,'def_tackle_assists');if(tk)st.tk=tk}
}
{const old=preseasonStories;preseasonStories=function(){if(L.ttToday){setGoals();return}return old()}}
function ttStartToday(){
 const id=Object.fromEntries(L.teams.map(t=>[t.ab,t.id]));let count=0;
 for(const t of L.teams){Object.assign(t,{w:0,l:0,t:0,pf:0,pa:0,dw:0,dl:0,strk:0});}
 for(let w=1;w<=16;w++){const rows=TT303_SCORES[w];for(const [aa,as,bb,bs] of rows){const a=id[nflTeam(aa)],b=id[nflTeam(bb)],g=L.sched[w].find(g=>g.h===a&&g.a===b||g.h===b&&g.a===a);if(!g||g.hs!==undefined)throw Error('Score schedule mismatch: '+w+' '+aa+' '+bb);g.hs=g.h===a?as:bs;g.as=g.a===a?as:bs;g.ttReal=1;count++;
 const h=T(g.h),away=T(g.a);h.pf+=g.hs;h.pa+=g.as;away.pf+=g.as;away.pa+=g.hs;const dv=h.conf===away.conf&&h.div===away.div;if(as===bs){h.t++;away.t++;h.strk=away.strk=0}else{const [win,loss]=g.hs>g.as?[h,away]:[away,h];win.w++;loss.l++;win.strk=Math.max(0,win.strk)+1;loss.strk=Math.min(0,loss.strk)-1;if(dv){win.dw++;loss.dl++}}
 }}
 if(count!==239||L.sched.slice(1,16).flat().some(g=>g.hs===undefined)||L.sched[16].filter(g=>g.hs===undefined).length!==1)throw Error('Incomplete live-start results: '+count);
 L.phase='reg';L.week=16;L.ttToday={date:'2026-12-28',count};ttSeedTodayStats();news('Jump into today: actual results through Sunday of Week 16; Giants at Lions is pending.');
}
{const old=v2ModePage;v2ModePage=function(){const h=old();return UI.c271League==='nfl'?h.replace('</main>','<div class="v2row">'+polBtn('tt303today','Jump into today · Week 16','v2primary')+'</div></main>'):h}}
ACT.tt303today=()=>{if(!freeSlot())return nope('No free career slots.');ACT.v2mode('franchise');ACT.cu('franchise');UI.nw.real=true;UI.nw.today=true;UI.nw.when=0;UI.nw.chal=0;titleScreen()};
{const old=s231RosterPanel;s231RosterPanel=function(s=UI.nw){return old(s)+(s?.real?polPanel('Start date',s231Choices('tt303start',[[0,'Start of season'],[1,'Jump into today · Week 16']],+!!s.today)+(s.today?'<p>Actual results through Dec 27. Giants–Lions is the pending Monday game. Verified season stats through Sunday, real injury statuses, and an up-to-date playoff picture. The remaining games are yours to play or simulate.</p>':'')):'')}}
ACT.tt303start=s231Position(v=>{if(L||!UI.nw?.real)return;UI.nw.today=+v===1;UI.nw.when=0;UI.nw.chal=0;s231Refresh()});
{const old=ACT.r23roster;ACT.r23roster=k=>{if(k==='fiction'&&UI.nw)UI.nw.today=false;return old(k)}}
{const old=ACT.begin;ACT.begin=()=>{try{return old()}catch(e){console.error(e);if(L&&!L.live){L=null;UI.step='setup';titleScreen()}nope('Could not create the career: '+e.message)}}}
{const old=advance;advance=function(){const a=old();if(L.ttToday&&L.year===2026&&L.week===16&&L.phase==='reg'&&!myGame())return a.map(x=>x.includes('data-a="bye"')?btn('bye','Finish Week 16','go'):x);return a}}
{const old=F.dead;F.dead=function(...a){const out=old.apply(this,a);if(this.st==='dead'&&!Tut.on&&!this.two&&!this.ret&&!this.res.oob&&['run','pass','sack'].includes(this.res.k)&&!this.res.td&&this.G.to[this.ui.mine]>0){$('#pre').innerHTML=this.ui.toBtn(true)}return out}}
{const old=Game.act.timeout;Game.act.timeout=function(){if(F.st==='dead'&&F.on&&!Tut.on&&F.G===Game.G&&!F.ttTimeout&&!F.two&&!F.ret&&!F.res.oob&&['run','pass','sack'].includes(F.res.k)&&!F.res.td&&Game.G.to[Game.mine]>0){F.ttTimeout=true;$('#pre').innerHTML='<button disabled>Timeout requested</button>';return}return old.call(this)}}
ttCompressLegacy();
R23.version='4.10.10';render();
