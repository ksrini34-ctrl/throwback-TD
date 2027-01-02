// Version 2.1.0 — franchise continuity, draft reporting, contextual rivals and calendar.
const v21Franchise=()=>!L.mode||L.mode==='franchise';
const v21TagOpen=()=>L.phase==='off'&&(L.stage==='tag'||(L.stage==='resign'&&!L.tagDeadline));
const GM21=['Win-now','Draft-focused','Aggressive','Cap-conscious','Conservative','Rebuilding'];
function v21GmName(id){const t=T(id);return id===me()&&v21Franchise()?'Your franchise':GM21[t.gmp??(t.gmp=(id*5+Math.floor(id/6))%6)];}
const v21GmId=id=>{v21GmName(id);return T(id).gmp??0;};
const v21CoreQB=p=>!!p&&!isPick(p)&&p.pos==='QB'&&p.tid>=0&&raw(p)>=3.65&&p.age<=36;
function v21GmKeep(p,id){const k=v21GmId(id),young=p.age<=25,old=p.age>=DECLINE[p.pos]-1,lean=leanOf(id);return [1+(lean>0&&!young?.14:0),young?1.3:old?.76:1,raw(p)>=3.6?1.12:.93,market(p)>capRoom(id)*.33?.72:1.08,1.28,lean<0?(young?1.25:old?.6:.95):1.08][k];}
function v21GmBid(p,id){const k=v21GmId(id),l=leanOf(id),young=p.age<=25,old=p.age>=DECLINE[p.pos]-1;return [l>0?1.25:young?1.08:.88,young?1.2:old?.66:.95,1.32,capRoom(id)>45?1:.78,.83,l<0?(young?1.25:old?.55:.87):1.15][k];}
const v21GmPrice=id=>[1.015,.98,1.045,.955,.985,.98][v21GmId(id)];
function v21GmTrade(a,id){const l=leanOf(id),k=v21GmId(id),n=nowOf(a);return n*[l>0?.22:-.04,-.25,l>0?.13:-.1,-.12,0,l<0?-.25:.08][k];}
function v21SpendPick(id,k){if(k.r!==1)return true;const n=L.picks.filter(x=>x.own===id&&x.r===1&&!usedPick(x)).length;return n>1||([0,2].includes(v21GmId(id))&&leanOf(id)>0&&n>0&&k.y<=L.year+1);}
function v21FairSwap(a,b,A,B){const worth=(q,id,out)=>sum(q,x=>Math.max(1,valueTo(x,id,out)));return worth(B,a.id,false)>=worth(A,a.id,true)*.82&&worth(A,b.id,false)>=worth(B,b.id,true)*.82&&[...A,...B].every(x=>!isPick(x)||v21SpendPick(x.own,x));}
const v21DraftLean=id=>[.02,.12,.02,.06,.03,leanOf(id)<0?.13:.025][v21GmId(id)];
const v21DraftNeed=id=>[1.32,.85,1.05,1.18,1.12,leanOf(id)<0?.82:1.2][v21GmId(id)];
// Development remains a ceiling-based system. The immutable player hash adds modest
// individual variation, not an extra visible rating or a guaranteed superstar label.
function v21DevRate(p){if(curveOn(p))return 1;const h=compHash('development21:'+p.id);return h<.025?1.28:h<.15?1.13:h>.87?.85:.98;}
function v21DraftGrade(p,k){
 const rank=L.draft.rank[p.id]||150,n=L.draft.i+1,range=gradeRange(p),need=needAt(k.own,p.pos);
 const score=Math.round(clamp(76+clamp((n-rank)*.67,-24,17)+clamp(need*10,-12,8)+((range[0]+range[1])/2-3)*3+(stars(p)-2.5)*2+(compHash('grade'+p.id+L.year)-.5)*7,42,98));
 const grade=v21Letter(score),why=[n-rank>=10?'Steal':rank-n>=14?'Reach':'Board value',need>=.35?'Fills need':need<-.3?'Crowded position':'Roster fit',p.fog>.65?'Limited scouting':'Scouted'].join(' · ');
 return {rank,score,grade,why};
}
const v21Letter=n=>n>=92?'A+':n>=87?'A':n>=82?'A−':n>=77?'B+':n>=72?'B':n>=67?'B−':n>=62?'C+':n>=57?'C':n>=52?'D':'F';
function v21Picked(p,k,e){const n=L.draft.i+1;if(k.own===me()){const row=L.dcl?.find(d=>d.id===p.id);if(row)Object.assign(row,{grade:e.grade,gs:e.score,why:e.why});}
 if(n>5&&((n-e.rank>=12&&e.rank<=64)||(e.rank-n>=20&&n<=48)))news('Draft '+(n>e.rank?'steal':'surprise')+': '+tname(k.own)+' selects '+full(p)+' at No. '+n+' (pre-draft rank '+e.rank+').',{p:p.id});
}
function v21DraftOffer(at){if(!L.draft)return null;if(L.draft.offerAt!==at){L.draft.offerAt=at;L.draft.offer=chance(.37)?tradeDownOffer():null;}return v21OfferValid(L.draft.offer)?L.draft.offer:null;}
function v21OfferValid(o){return !!o&&onClock()?.own===me()&&onClock().id===o.give&&o.get.length===2&&new Set([o.give,...o.get]).size===3&&o.get.every(id=>{const k=L.picks.find(x=>x.id===id);return k&&k.own===o.tid&&!usedPick(k);});}
function v21DraftSummary(rows){rows=[...rows].sort((a,b)=>a.n-b.n);const scored=rows.filter(x=>Number.isFinite(x.score));return '<div class="v21grade"><b>'+ (scored.length?v21Letter(avg(scored,x=>x.score)):'—')+'</b><span>Initial class grade<br><small>Scouting, needs and draft value</small></span></div>'+rows.map(x=>line('No. '+x.n+' · '+(x.grade||'—'),esc(x.nm||(P(x.p)?full(P(x.p)):'Selected player'))+' · '+(x.pos||P(x.p)?.pos||'')+'<br><small class="dim">'+esc(x.why||'Pre-update selection')+'</small>')).join('');}
function v21BestAvailable(n=5){const r=L.draft?.rank||ranking();return prospects().sort((a,b)=>(r[a.id]||999)-(r[b.id]||999)).slice(0,n);}
function v21DraftStrip(){const x=L.draft.log[0],p=v21BestAvailable(1)[0];return '<div class="v21draftstrip"><span><small>LAST PICK</small><b>'+ (x?('#'+x.n+' '+esc(T(x.t).ab)+' · '+esc(x.nm||nm(P(x.p)))):'Draft begins')+'</b></span><span><small>TOP AVAILABLE</small><b>'+ (p?esc(nm(p))+' · '+p.pos+' #'+L.draft.rank[p.id]:'None')+'</b></span></div>';}
ACT.drafttracker=()=>{if(!L.draft)return;const recent=L.draft.log.slice(0,10),best=v21BestAvailable(8);modal('<h2>Live draft tracker</h2><div class="v21tracker">'+pn('Recent selections',recent.length?recent.map(x=>line('#'+x.n+' '+T(x.t).ab,esc(x.nm||nm(P(x.p)))+' '+(x.pos||P(x.p)?.pos||'')+(x.rk&&x.n-x.rk>=10?' <i class="good">Steal</i>':x.rk&&x.rk-x.n>=14?' <i class="flag">Reach</i>':''))).join(''):'<p>No selections yet.</p>')+pn('Best available',best.map(p=>{const r=L.draft.rank[p.id];return '<button class="tl" data-a="p|'+p.id+'"><em>#'+r+'</em><span>'+esc(full(p))+' · '+p.pos+'</span><em class="'+(L.draft.i-r>=10?'good':'dim')+'">'+(L.draft.i-r>=10?'Falling':'Rd '+Math.ceil(r/32))+'</em></button>';}).join(''))+'</div><div class="row end">'+btn('close','Back to draft')+'</div>');};
// The existing yearly results, Hall of Fame and single-game/season records are
// authoritative. Only exact club-specific career totals are new, because a traded
// player’s league career totals cannot reliably identify his former team.
const v21Metrics=[...RECK,['pan','Pancake blocks'],['fgm','Field goals']];
const v21Keys=['gp',...v21Metrics.map(r=>r[0])];
function v21StatAdd(a,b){for(const k of v21Keys)if(b[k])a[k]=(a[k]||0)+b[k];}
function v21DynPlayer(d,p,y=L.year){return d.players[p.id]||(d.players[p.id]={id:p.id,n:full(p),pos:p.pos,s:{},first:y,last:y});}
function v21DynEnsure(migrate=false){if(!v21Franchise())return null;if(L.dyn?.team===me())return L.dyn;
 const d=L.dyn={team:me(),start:L.year,players:{},season:{},best:[],partial:!!migrate,archived:0};if(!migrate)return d;
 const completed=new Set((L.legacy||[]).filter(x=>x.id===me()).map(x=>x.y));
 for(const p of Object.values(L.pl)){if(p.tid<-1)continue;for(const c of p.car||[])if(c.y&&c.t===me()&&!c.e&&completed.has(c.y)){const q=v21DynPlayer(d,p,c.y);q.first=Math.min(q.first,c.y);q.last=Math.max(q.last,c.y);v21StatAdd(q.s,c.s);for(const [k] of v21Metrics)if(c.s[k]>0&&!recSkip(p,k))d.best.push({id:p.id,n:q.n,pos:q.pos,y:c.y,k,v:c.s[k]});}
  if(p.tid===me()&&p.st?.gp&&(!['off','pre'].includes(L.phase)||['review','retire','coach','scout'].includes(L.stage)&&L.phase==='off')){const q=v21DynPlayer(d,p);v21StatAdd(q.s,p.st);d.season[p.id]={...p.st};}}
 d.best=v21Metrics.flatMap(([k])=>d.best.filter(x=>x.k===k).sort((a,b)=>b.v-a.v).slice(0,3));if(L.phase==='off'&&['review','retire','coach','scout'].includes(L.stage))v21DynArchive();return d;
}
function v21DynGame(g,G){if(!v21Franchise()||L.auto&&!L.qa||g.h!==me()&&g.a!==me())return;const d=v21DynEnsure();for(const [id,s] of Object.entries(G.box)){const p=P(id);if(!p||p.tid!==me())continue;const q=v21DynPlayer(d,p);q.last=L.year;v21StatAdd(q.s,s);v21StatAdd(d.season[id]||(d.season[id]={}),s);}}
function v21DynArchive(){const d=L.dyn;if(!d||d.archived===L.year)return;d.archived=L.year;
 for(const [id,s] of Object.entries(d.season)){const q=d.players[id];if(!q||!s.gp)continue;for(const [k] of v21Metrics)if(s[k]>0)d.best.push({id:q.id,n:q.n,pos:q.pos,y:L.year,k,v:s[k]});}
 d.best=v21Metrics.flatMap(([k])=>d.best.filter(x=>x.k===k&&!(k==='int'&&!DEF_POS.includes(x.pos))).sort((a,b)=>b.v-a.v).slice(0,3));d.season={};
 const keep=new Set([['gp'],...v21Metrics].flatMap(([k])=>Object.values(d.players).sort((a,b)=>(b.s[k]||0)-(a.s[k]||0)).slice(0,12).map(q=>q.id)));for(const q of Object.values(d.players))if(!P(q.id)&&!keep.has(q.id)&&q.last<L.year-3)delete d.players[q.id];
}
function v21History(){return (L.legacy||[]).filter(x=>x.id===me()||x.id===undefined&&x.t===tname(me()));}
function v21Totals(){const rows=v21History(),t=T(me()),r=[0,0,0];for(const x of rows){const n=x.r.split('-').map(Number);for(let i=0;i<3;i++)r[i]+=n[i]||0;}if(L.phase!=='off'&&!rows.some(x=>x.y===L.year)){r[0]+=t.w;r[1]+=t.l;r[2]+=t.t;}
 return {r,win:r.reduce((a,b)=>a+b,0)?((r[0]+r[2]/2)/r.reduce((a,b)=>a+b,0)*100).toFixed(1)+'%':'—',titles:rows.filter(x=>x.f==='Champions'),conf:rows.filter(x=>x.f==='Champions'||x.f==='Lost in '+ROUND[3].toLowerCase()).length,div:rows.filter(x=>x.sd>=0&&x.sd<4).length,po:rows.filter(x=>x.f!=='Missed playoffs').length,rows};}
function v21DraftClasses(){const m={};for(const d of L.dcl||[]){if(d.r>3)continue;(m[d.y]||(m[d.y]=[])).push(d);}return Object.entries(m).map(([y,ds])=>{const gs=ds.filter(d=>Number.isFinite(d.gs)),age=thisYear()-Number(y),score=avg(ds,d=>d.pk-[0,3.4,2.8,2.5][d.r]);return {y:Number(y),ds,initial:gs.length?v21Letter(avg(gs,d=>d.gs)):'—',age,score,ret:age<3?'Too early':v21Letter(clamp(74+score*20,42,98))};}).sort((a,b)=>b.y-a.y);}
function v21ClassView(y){const c=v21DraftClasses().find(x=>x.y===+y);if(!c)return;modal('<h2>'+c.y+' draft class</h2>'+line('Initial grade',c.initial)+line('Retrospective',c.ret)+c.ds.map(d=>line('R'+d.r+' · '+esc(d.nm), (d.grade||'—')+' / '+verdict(d)[0]+'<br><small class="dim">'+esc(d.why||'Historical pick')+'</small>')).join('')+'<div class="row end">'+btn('close','Back')+'</div>');}
ACT.dynclass=v21ClassView;
{ const old=ACT.drlog; ACT.drlog=()=>{if(L.stage==='draft'&&L.phase==='off'){const a=L.draft?.log.filter(x=>x.t===me())||[],future=L.picks.filter(k=>k.own===me()&&!usedPick(k));return modal('<h2>Your draft picks</h2><p>'+esc(future.map(pickName).join(', ')||'No remaining picks')+'</p>'+(a.length?v21DraftSummary(a):'<p class="dim">No selections yet.</p>')+'<div class="row end">'+btn('close','Close')+'</div>');}return old();}; }
function v21DynRecords(d){const book=myBook();return v21Metrics.map(([k,name])=>{const a=Object.values(d.players).filter(p=>p.s[k]>0&&!(k==='int'&&!DEF_POS.includes(p.pos))).sort((a,b)=>b.s[k]-a.s[k]).slice(0,3),b=book.s[k],g=book.g[k],best=d.best.filter(x=>x.k===k);return pn(name,a.length?a.map((q,i)=>line((i+1)+'. '+esc(q.n),(q.s[k]||0).toLocaleString())).join(''):'<p class="dim">No club totals yet.</p>')+pn('Best seasons & games', (b?line('Season · '+esc(b.n),b.v.toLocaleString()+' ('+b.y+')'):'')+(g?line('Game · '+esc(g.n),g.v.toLocaleString()):'')+best.filter(x=>!b||x.y!==b.y||x.n!==b.n).slice(0,2).map(x=>line(esc(x.n)+' · '+x.y,x.v.toLocaleString())).join(''));}).join('');}
V.dynasty=()=>{const d=v21DynEnsure(true),z=v21Totals(),tab=UI.sub.dyn||'overview',t=T(me()),classes=v21DraftClasses();let body='';
 if(tab==='overview'){const banners=z.titles.map(x=>'<div class="v21banner" style="--club:'+t.c1+'"><span>★</span><strong>'+x.y+'</strong><small>CHAMPIONS</small></div>').join('');body='<div class="v21hero"><div>'+helmet(t,70)+'</div><div><small>ALL-TIME HEAD COACH</small><h2>'+z.r.slice(0,z.r[2]?3:2).join('-')+'</h2><b>'+z.win+' WIN RATE</b></div></div><div class="v21numbers">'+[['Championships',z.titles.length],['Conference titles',z.conf],['Division titles',z.div],['Playoff trips',z.po]].map(x=>'<div><strong>'+x[1]+'</strong><small>'+x[0]+'</small></div>').join('')+'</div>'+pn('Championship banners',banners?'<div class="v21banners">'+banners+'</div>':'<p class="dim">Your first title will hang here.</p>')+pn('Milestones',line('Completed seasons',z.rows.length)+line('Best record',esc([...z.rows].sort((a,b)=>parseInt(b.r)-parseInt(a.r))[0]?.r||'—'))+line('Highest mature draft grade',classes.filter(x=>x.age>=3).sort((a,b)=>b.score-a.score)[0]?.ret||'—')); }
 if(tab==='seasons')body=z.rows.length?[...z.rows].reverse().map(x=>pn(''+x.y,line(esc(x.r),esc(x.f))+(x.sd>=0?line('Playoff seed',x.sd+1+(x.sd<4?' · Division champs':'')):'')+(x.g?line('Title game',x.g[0]+'–'+x.g[1]+' vs '+T(x.g[2]).ab):''))).join(''):'<p class="none">Finish a season to begin your legacy.</p>';
 if(tab==='legends'){const h=(L.hof||[]).filter(q=>q.tid===me()||q.t===t.ab||q.t===me()||q.my),leaders=Object.values(d.players).sort((a,b)=>(b.s.gp||0)-(a.s.gp||0)).slice(0,12);body=pn('Hall of Fame',h.length?h.slice(0,24).map(q=>hofRow(q, q.my+' club seasons', inHall(q)?'Hall of Fame':'Club legend')).join(''):'<p class="dim">Retired club Hall of Famers will appear here.</p>')+pn('Club veterans',leaders.length?leaders.map(q=>line(esc(q.n)+' · '+q.pos,(q.s.gp||0)+' games'+(P(q.id)?.tid===me()?' · Active':' · Former'))).join(''):'<p class="dim">No club appearances recorded yet.</p>');}
 if(tab==='records')body=(d.partial?'<p class="dim">Club career totals include recoverable historical seasons and exact totals from this update onward.</p>':'')+'<div class="v21recordgrid">'+v21DynRecords(d)+'</div>';
 if(tab==='drafts'){const best=classes.filter(x=>x.age>=3).sort((a,b)=>b.score-a.score)[0];body=(best?pn('Best evaluated class',line(best.y,best.ret+' · '+best.ds.length+' selections')):'')+(classes.length?classes.map(c=>'<button class="v21class" data-a="dynclass|'+c.y+'"><b>'+c.y+' · '+c.ds.length+' picks</b><span>Initial '+c.initial+' / Later '+c.ret+'</span></button>').join(''):'<p class="none">Your draft classes will appear here.</p>');}
 return page({t:'Franchise dynasty',sub:esc(tname(me())),l:capChip(),r:dateChip(),foot:[officeB(),btn('sub|lgx|1','Career archive')],body:(w,h,port)=>tabs('dyn',[['overview','Overview'],['seasons','Seasons'],['legends','Legends'],['records','Records'],['drafts','Drafts']],tab)+scroller('v21dyn',h-tabH(port,port?2:1),body)});
};
// News is generated from completed games, real records and live schedule. Never interrupts.
function v21MediaWeek(){if(!v21Franchise()||L.auto&&!L.qa)return;const wk=L.week,mem=L.media21?.y===L.year?L.media21:(L.media21={y:L.year,keys:[]}),emit=(key,txt,o={})=>{if(mem.keys.includes(key))return;mem.keys.push(key);news(txt,o);};
 const streak=L.teams.filter(t=>[4,6,8,10,12,14,16].includes(Math.abs(t.strk||0))).sort((a,b)=>Math.abs(b.strk)-Math.abs(a.strk))[0];if(streak)emit('streak'+streak.id+streak.strk,tname(streak.id)+' '+(streak.strk>0?'have won ':'have lost ')+Math.abs(streak.strk)+' straight games.');
 const next=L.sched[wk+1]||[];if(wk>=3&&wk%3===0&&next.length){const g=[...next].sort((a,b)=>winPct(T(b.h))+winPct(T(b.a))-winPct(T(a.h))-winPct(T(a.a)))[0];emit('gotw'+wk,'Game of the week: '+tname(g.a)+' ('+recStr(T(g.a))+') at '+tname(g.h)+' ('+recStr(T(g.h))+').');}
 if(wk>=11){const t=T(me()),s=standings(t.conf),pos=s.seeds.indexOf(t)+1,remaining=17-t.w-t.l-t.t,others=s.seeds.filter(q=>q!==t&&q.w+q.t/2+Math.max(0,17-q.w-q.l-q.t)>=t.w+t.t/2),div=others.filter(q=>q.div===t.div);if(!div.length)emit('div','Clinched: '+tname(t.id)+' have secured their division title.',{big:1});else if(others.length<=3)emit('po','Clinched: '+tname(t.id)+' have secured a playoff berth.');else if([11,14,17].includes(wk))emit('race'+wk,'Playoff picture: '+tname(t.id)+' currently sit '+pos+' in the conference with '+Math.max(0,remaining)+' games remaining.');}
 if(wk===7||wk===11){const p=Object.values(L.pl).filter(p=>p.tid>=0&&p.exp<=2&&p.st.gp>=5&&gainOf(p)>.12).sort((a,b)=>impact(b,b.st)-impact(a,a.st))[0];if(p)emit('break'+p.id,'Breakout watch: '+full(p)+' ('+T(p.tid).ab+') is making a jump early in his career.',{p:p.id});}
 if(wk===9||wk===11){const p=Object.values(L.pl).filter(p=>p.tid>=0&&!v21CoreQB(p)&&raw(p)>=3.5&&leanOf(p.tid)<0&&(p.blk||p.age>=DECLINE[p.pos]-2)).sort((a,b)=>raw(b)-raw(a))[0];if(p){const buyer=L.teams.find(t=>t.id!==p.tid&&leanOf(t.id)>0&&capRoom(t.id)>p.con.sal&&needsOf(t.id).includes(p.pos));if(buyer)emit('rumor'+p.id,'Trade watch: '+tname(buyer.id)+' need help at '+p.pos+'; veteran '+full(p)+' could be available from '+tname(p.tid)+'.',{p:p.id});}}
 if(wk%4===0){const p=Object.values(L.pl).find(p=>p.tid>=0&&raw(p)>=3&&p.car?.some(c=>c.y===L.year-1&&c.t>=0&&c.t!==p.tid&&next.some(g=>[g.h,g.a].includes(c.t)&&[g.h,g.a].includes(p.tid))));if(p){const c=p.car.find(c=>c.y===L.year-1&&c.t>=0&&c.t!==p.tid&&next.some(g=>[g.h,g.a].includes(c.t)&&[g.h,g.a].includes(p.tid)));emit('old'+p.id,full(p)+' faces his former team, '+tname(c.t)+', next week.',{p:p.id});}}
}
// Franchise only: career modes retain their existing calendar and automation.
Object.assign(stageView,{retire:'calendar',scout:'draft',tag:'home',camp:'calendar',roster:'roster'});
Object.assign(stageIntro,{
 retire:['Retirement announcements','Veterans consider their futures. Review any retirement decisions before continuing.','Review retirements'],
 scout:['Scouting & combine','The combine is complete. Review projections, scouting reports and prospects before the tag deadline.','Open scouting'],
 tag:['Franchise tag deadline','Tag one eligible expiring player for one season, or save your cap space. The tag closes when you continue.','Review tags'],
 camp:['Training camp','Rookies and veterans have reported. Review development and your depth chart before the final roster deadline.','Review camp'],
 roster:['Final roster deadline','Set active players and reserves, and get under the salary cap. You can delegate cuts or make your own.','Review roster']
});
stageIntro.udfa[1]='Sign remaining rookies if you wish. Training camp and final cuts follow.';
function v21Offseason(s){
 if(s==='review'){L.jobs=[];if(L.rety!==L.year)retireTalks();L.stage='retire';return '';}
 if(s==='retire'){carousel();coordCarousel();staffSetup();L.stage='coach';return '';}
 if(s==='coach'){if(!T(me()).oc||!T(me()).dc)return 'Fill your coordinator vacancies first.';combine();L.scm=null;L.stage='scout';const board=ranking(),p=prospects().filter(p=>p.cb&&board[p.id]>40&&p.att.spd>=7.5).sort((a,b)=>b.att.spd-a.att.spd)[0];if(p)news('Combine sleeper: '+full(p)+' ('+p.pos+', ranked '+board[p.id]+') runs a '+drill(p).forty.toFixed(2)+'-second 40.',{p:p.id});return '';}
 if(s==='scout'){endContracts();rumors();L.stage='tag';L.heat=marketHeat();if(typeof offseasonStories==='function')offseasonStories();return '';}
 if(s==='tag'){aiTags();L.tagDeadline=true;L.stage='resign';return '';}
 if(s==='udfa'){finishUdfa();const before=Object.fromEntries(roster(me()).map(p=>[p.id,oneStep()&&p.ry===L.year?p.r0:raw(p)]));camp();L.campReport=roster(me()).map(p=>({id:p.id,n:full(p),pos:p.pos,delta:raw(p)-before[p.id]})).filter(p=>p.delta>.015).sort((a,b)=>b.delta-a.delta);L.campDone=true;L.stage='camp';return '';}
 if(s==='camp'){L.stage='roster';return '';}
 if(s==='roster'){if(rosterProblem()&&!L.auto)return rosterProblem();newSeason();return '';}
 return null;
}
V.calendar=()=>{const idx=STAGES.indexOf(L.stage),need=needsOf(me()),action={review:'home',retire:'home',coach:'coach',scout:'draft',tag:'home',resign:'home',fa1:'fa',fa2:'fa',fa3:'fa',draft:'draft',udfa:'draft',camp:'roster',roster:'roster'}[L.stage]||'home';return page({t:'Offseason calendar',sub:L.year+' → '+(L.year+1),l:capChip(),r:dateChip(),foot:[officeB(),L.stage!=='retire'?btn('view|'+action,'Open '+(L.stage==='camp'?'roster':'current stage')):'',...advOff()],body:(w,h)=>scroller('v21calendar',h,pn('Current priorities',line('Cap space',money(capRoom(me())))+line('Roster',roster(me()).length+' / '+ROSTER)+line('Needs',need.slice(0,5).join(', ')||'No major needs')+line('Next deadline',STAGE_NAME[STAGES[idx+1]]||'Regular season'))+ (L.stage==='camp'?pn('Camp development',(L.campReport||[]).map(p=>line(esc(p.n)+' · '+p.pos,'+'+p.delta.toFixed(2)+' overall')).join('')||'<p class="dim">No major ratings changes this camp.</p>'):'')+'<div class="v21timeline">'+STAGES.map((s,i)=>'<div class="'+(i===idx?'v21now':i<idx?'v21done':'')+'"><b>'+ (i<idx?'✓':i===idx?'●':'○')+'</b><span>'+STAGE_NAME[s]+'</span><small>'+(i===idx?'NOW':i<idx?'DONE':'')+'</small></div>').join('')+'</div>')});};
{
 const prev=V.home;V.home=()=>v21Franchise()&&L.phase==='off'&&['retire','camp'].includes(L.stage)?V.calendar():prev();
 const open=createLeague;createLeague=function(...a){const result=open(...a);v21DynEnsure();for(const t of L.teams)v21GmName(t.id);return result;};
 const migrate=updateLeague;updateLeague=function(...a){migrate(...a);if(v21Franchise())v21DynEnsure(true);for(const t of L.teams)v21GmName(t.id);};
 const end=startOffseason;startOffseason=function(...a){end(...a);if(v21Franchise()){v21DynArchive();const z=v21Totals();if(L.champ===me())news(tname(me())+' celebrate championship No. '+z.titles.length+' under your leadership.',{big:1});}};
 const early=startEarly;startEarly=function(...a){early(...a);if(v21Franchise()){delete L.dyn;v21DynEnsure();}};
}
