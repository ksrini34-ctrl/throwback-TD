// 3.22 — actionable profiles, consolidated free agency, and private friends messaging.
{ const old = plActs; plActs = function(p) {
  const out = old(p), mode = plMode();
  if (['gm','ol'].includes(mode) && p.tid >= 0 && !plMine(p) && !p.nflExtra && !tradeClosed() && !noTrade(p)) {
    const human = mode === 'ol' && OL.who(p.tid);
    if (!human) { out.main = out.main.map(b => b.replace('class="go"', 'class=""')); out.main.unshift(btn('target321|' + p.id, 'Find trade packages', 'go')); }
  }
  return out;
}; }

const FA322 = { q:'', sort:'overall', filter:'all', max:'any', min:'any', owner:null };
function faState322() { if (FA322.owner !== L) Object.assign(FA322,{owner:L,q:'',sort:'overall',filter:'all',max:'any',min:'any'}); return FA322; }
function faData322(online) {
  const s=faState322(), tid=online?OL.tid:me(), pos=online?ogUI().pos:UI.sub.fa||'All', beats=foBeats(), room=capRoom(tid), wave=online?oeWave():L.phase==='off'&&/^fa/.test(L.stage)?+L.stage[2]:0;
  const all=(online?ofPool():faPool()).map(p=>{const offer=online?(wave&&ogBid(p.id)):L.offers?.[p.id], ask=online?ofAsk(p):askFor(p,tid), upgrade=beats(p), ovr=polOverall(p);return {p,offer,ask,upgrade,ovr};});
  const committed=online?(wave?sum(ogBids(),b=>b.sal):0):wave?offersTotal():0, available=room-committed;
  const q=s.q.trim().toLowerCase();
  const items=all.filter(({p,offer,ask,upgrade,ovr})=>(pos==='All'||p.pos===pos)&&(!q||full(p).toLowerCase().includes(q))&&(s.min==='any'||ovr>=+s.min)&&(s.max==='any'||ask.sal<=+s.max)&&(s.filter==='all'||s.filter==='upgrade'&&upgrade||s.filter==='affordable'&&ask.sal<=available+(offer?.sal||0)||s.filter==='offers'&&offer));
  items.sort((a,b)=>s.sort==='price'?a.ask.sal-b.ask.sal||b.ovr-a.ovr:s.sort==='age'?a.p.age-b.p.age||b.ovr-a.ovr:s.sort==='value'?b.ovr/Math.max(1,b.ask.sal)-a.ovr/Math.max(1,a.ask.sal):b.ovr-a.ovr||a.ask.sal-b.ask.sal);
  return {all,items,room,available,committed,wave,tid};
}
function faSelect322(key,label,options,value){return '<label><span>'+label+'</span><select data-c="fa322'+key+'">'+options.map(([k,n])=>'<option value="'+k+'" '+(String(value)===String(k)?'selected':'')+'>'+n+'</option>').join('')+'</select></label>';}
function faTools322(online){
  const s=faState322(), pos=online?ogUI().pos:UI.sub.fa||'All'; 
  return '<div class="fa322tools"><div class="fa322tabs">'+[['all','All players'],['upgrade','Starter upgrades'],['affordable','Within budget'],['offers','My offers']].map(([k,n])=>foBtn('fa322filter|'+k,n,s.filter===k?'foon':'')).join('')+'</div><div class="fa322filters"><label><span>Search</span><input id="fa322q" type="search" placeholder="Player name" value="'+esc(s.q)+'"></label>'+faSelect322('pos','Position',[['All','All positions'],...POS.map(p=>[p,p])],pos)+faSelect322('sort','Sort',[['overall','Overall'],['price','Lowest salary'],['age','Youngest'],['value','Overall per $M']],s.sort)+faSelect322('min','Minimum OVR',[['any','Any'],[70,'70+'],[80,'80+'],[85,'85+'],[90,'90+']],s.min)+faSelect322('max','Maximum annual ask',[['any','Any'],[2,'$2M'],[5,'$5M'],[10,'$10M'],[15,'$15M'],[25,'$25M']],s.max)+foBtn('fa322reset','Reset')+'</div></div>';
}
function faRows322(online, data=faData322(online)) {
  const {items,available,wave}=data;
  if (!items.length) return foNone('No players match. Try widening your filters.');
  return '<div class="fa322count">'+items.length+' matching free agents · '+Math.min(items.length,150)+' shown</div>'+foList(items.slice(0,150).map(({p,ask,offer,upgrade})=>{
    const late=wave&&waveOf(p)>wave, fits=ask.sal<=available+(offer?.sal||0);
    return foRow(p,{a:(online?'olcard|':'p|')+p.id,note:'Age '+p.age+(upgrade?' · '+upgrade:''),tag:offer?'Your offer':late?'Later wave':!fits?'Over budget':upgrade?'Upgrade':'',tagc:!fits&&!offer?'fored':'foquiet',val:money(offer?.sal??ask.sal),sub:foYears(offer?.yrs??ask.yrs)+' · annual'});
  }),1);
}
function faPage322(online,home=false){
  const d=faData322(online), wave=d.wave, pre=!online&&L.phase==='off'&&['review','retire','coach','scout','tag','resign'].includes(L.stage);
  const body=foFacts([['Cap room',money(d.room),'Before offers'],['Left after offers',money(d.available),d.available<0?'Over budget':'Available', '',d.available<0?'badc':'good'],['Available players',d.all.length,d.all.filter(x=>x.upgrade).length+' starter upgrades'],['Your offers',d.all.filter(x=>x.offer).length,money(d.committed)+' committed'],!online&&wave?['Visits remaining',L.hosts||0,'Scout competing offers']:null])+'<div id="fa322list">'+faRows322(online,d)+'</div>';
  if(online) return ofPage(home?'home':'agents','Free agency',{tools:faTools322(true),body:oeWarn(OL.tid)+(wave?ofHand():'')+body+(L.olfa?.y===L.year&&L.olfa.r?.[OL.tid]?.length?foBox('Round results',L.olfa.r[OL.tid].map(([n,pos,ok,x])=>'<div class="fonews">'+foChip(pos)+' <b>'+esc(n)+'</b>. '+esc(x)+'</div>').join('')):''),foot:[btn('ofgo|prices','Market prices'),btn('ofgo|signed','Signings')]});
  return foPage({tab:'f',sec:home?'home':'fa',key:'fa322',t:'Free agency',sub:pre?'Signing opens after re-signing':wave?L.waveDone?'This wave is over':'Wave '+wave+' of 3 · offers answered at the end':'Browse players and open a profile to negotiate',tools:faTools322(false),body,foot:[L.final?.length?btn('wave','Final offers ('+L.final.length+')','on'):wave&&L.waveDone?btn('wave','Results'):'',...advOff()]});
}
V.agency=()=>faPage322(false,true); V.fa=()=>faPage322(false);
OF.home=()=>olAs(OL.tid,()=>faPage322(true,true)); OF.agents=()=>olAs(OL.tid,()=>faPage322(true));
function faRedraw322(){if(OL.open())olDraw();else redraw();}
ACT.fa322filter=k=>{faState322().filter=k;faRedraw322();};
ACT.fa322reset=()=>{Object.assign(faState322(),{q:'',sort:'overall',filter:'all',max:'any',min:'any'});if(OL.open())ogUI().pos='All';else UI.sub.fa='All';faRedraw322();};
for(const key of ['sort','min','max','pos'])CHG['fa322'+key]=v=>{if(key==='pos'){if(OL.open())ogUI().pos=v;else UI.sub.fa=v;}else faState322()[key]=v;faRedraw322();};
document.addEventListener('input',e=>{if(e.target.id==='fa322q'){faState322().q=e.target.value;const el=$('#fa322list');if(el)el.innerHTML=OL.open()?olAs(OL.tid,()=>faRows322(true)):faRows322(false);}});

// Private messaging: a separate, non-modal panel so the rest of the game remains usable.
const FC322={who:'',open:false,unread:{},messages:[],err:'',at:0,busy:false,seen:new Set(),user:'',sending:false,older:false,gen:0};
function fcHost322(id,cl){let e=document.getElementById(id);if(!e){e=document.createElement('div');e.id=id;e.className=cl;document.body.appendChild(e);}return e;}
function fcUnread322(){return Object.values(FC322.unread).reduce((a,b)=>a+Number(b||0),0);}
function fcHide322(){for(const id of ['fc322dock','fc322panel','fc322invite']){const e=document.getElementById(id);if(e)e.hidden=true;}}
function fcReset322(){Object.assign(FC322,{who:'',open:false,unread:{},messages:[],err:'',at:0,busy:false,seen:new Set(),user:'',sending:false,older:false,gen:FC322.gen+1});fcHide322();}
function fcActive322(){return FR.on()&&!document.hidden&&$('#game').hidden;}
function fcMessages322(){return FC322.messages.map(m=>'<div class="fc322message '+(m.sender===FC322.user?'mine':'')+'"><div>'+esc(m.body)+'</div><small>'+esc(new Date(m.sent_at).toLocaleString([], {month:'short',day:'numeric',hour:'numeric',minute:'2-digit'}))+'</small></div>').join('')||'<p class="fc322muted">No messages yet. Say hello!</p>';}
function fcDraw322(){
  if(!fcActive322()){fcHide322();return;}
  const d=fcHost322('fc322dock','fc322dock'), p=fcHost322('fc322panel','fc322panel'), u=fcUnread322();d.hidden=false;const dock='<button data-a="fc322open" aria-label="Friends chat">Friends chat'+(u?' <b>'+u+'</b>':'')+'</button>';if(d.dataset.content!==dock){d.dataset.content=dock;d.innerHTML=dock;}
  p.hidden=!FC322.open;
  if(!p.hidden){
    if(FC322.who&&!FR.who(FC322.who)){FC322.who='';FC322.messages=[];}const f=FR.who(FC322.who), old=p.querySelector('#fc322body'), input=p.querySelector('#fc322text'), msg=p.querySelector('#fc322messages'), same=p.dataset.who===FC322.who;
    if(!same||!old){
      p.dataset.who=FC322.who;
      p.innerHTML='<header><b>'+(f?esc(f.name):'Friends chat')+'</b><div>'+(f?'<button data-a="fc322back">All chats</button>':'')+'<button data-a="fc322close" aria-label="Close chat">✕</button></div></header><div id="fc322body">'+(f?'<button id="fc322older" data-a="fc322older">Load older messages</button><div id="fc322messages" aria-live="polite"></div><p id="fc322error" role="status"></p><form id="fc322form"><input id="fc322text" maxlength="500" placeholder="Message '+esc(f.name)+'" aria-label="Message" autocomplete="off"><button type="submit">Send</button></form>':'<div id="fc322friends"></div><p id="fc322error" role="status"></p>')+'</div>';
    }
    if(f){const e=p.querySelector('#fc322messages'),h=fcMessages322();if(e&&e.dataset.content!==h){e.dataset.content=h;const atBottom=!msg||msg.scrollHeight-msg.scrollTop-msg.clientHeight<80;e.innerHTML=h;if(atBottom||!same)e.scrollTop=e.scrollHeight;}const older=p.querySelector('#fc322older');if(older)older.hidden=!FC322.older;}
    else {const e=p.querySelector('#fc322friends');if(e){const html=FR.friends.map(x=>'<button data-a="fc322to|'+esc(x.id)+'">'+frFace(x)+'<span>'+esc(x.name)+'</span>'+(FC322.unread[x.id]?'<b>'+FC322.unread[x.id]+'</b>':'')+'</button>').join('')||'<p class="fc322muted">Add a friend to start a private chat.</p>';if(e.dataset.content!==html){e.dataset.content=html;e.innerHTML=html;}}}
    const err=p.querySelector('#fc322error');if(err)err.textContent=FC322.err;
  }
  const i=FR.invites.find(x=>!FC322.seen.has(x.id)), b=fcHost322('fc322invite','fc322invite');b.hidden=!i;
  if(i){const locked=!!(L||LV.id);const h='<div><small>NEW '+(i.kind==='game'?'GAME':i.kind==='tour'?'TOURNAMENT':'LEAGUE')+' INVITE</small><strong>'+esc(i.from)+'</strong><p>'+esc(frSay(i))+'</p>'+(locked?'<p>Return to the title screen to accept.</p>':'')+'</div><div class="fc322inviteactions">'+(!locked?'<button class="primary" data-a="frjoin|'+esc(i.id)+'">'+(i.kind==='game'?'Play now':'Review invite')+'</button>':'')+'<button data-a="fc322dismiss|'+esc(i.id)+'">Dismiss</button></div>';if(b.dataset.content!==h){b.dataset.content=h;b.innerHTML=h;}}
}
async function fcLoad322(older=false){
  if(!fcActive322()||FC322.busy)return;
  const user=Cloud.who()?.id;if(!user)return;
  if(FC322.user!==user){fcReset322();FC322.user=user;}
  const gen=FC322.gen, who=FC322.open?FC322.who:'';
  FC322.busy=true;FC322.at=Date.now();
  try{
    const results=await Promise.all([OL.rpc('fr_chat_list'),who&&FR.who(who)?OL.rpc('fr_chat_get',{p_who:who,p_before:older?FC322.messages[0]?.id||null:null,p_limit:50}):null]);
    if(gen!==FC322.gen||Cloud.who()?.id!==user)return;
    FC322.unread=Object.fromEntries((results[0]||[]).map(r=>[r.id,r.unread]));
    if(FC322.open&&FC322.who===who&&results[1]){const d=results[1];const old=FC322.messages, first=old[0]?.id;FC322.messages=[...new Map([...old,...d.messages].map(m=>[m.id,m])).values()].sort((a,b)=>a.id-b.id);FC322.older=older||!first?d.more:FC322.older;FC322.unread[who]=0;}FC322.err='';
  }catch(e){if(gen===FC322.gen){FC322.err=/schema cache|Could not find|does not exist/i.test(e.message)?'Friends chat is not enabled on the server yet.':olWhy(e);}}
  finally{if(gen===FC322.gen){FC322.busy=false;fcDraw322();}}
}
Object.assign(ACT,{
 fc322open(){if(!FR.on())return;if(FC322.user!==Cloud.who()?.id){fcReset322();FC322.user=Cloud.who()?.id;}FC322.open=!FC322.open;FC322.who='';FC322.messages=[];FC322.err='';fcDraw322();if(FC322.open){FR.load();fcLoad322();}},
 fc322to(id){if(!FR.who(id))return;if(FC322.user!==Cloud.who()?.id){fcReset322();FC322.user=Cloud.who()?.id;}FC322.open=true;FC322.who=id;FC322.messages=[];FC322.older=false;FC322.err='';fcDraw322();fcLoad322();},
 fc322back(){FC322.who='';FC322.messages=[];FC322.err='';fcDraw322();fcLoad322();},
 fc322close(){FC322.open=false;fcDraw322();},
 fc322older(){if(FC322.older)fcLoad322(true);},
 fc322dismiss(id){FC322.seen.add(id);fcDraw322();},
 async fc322send(){const el=document.getElementById('fc322text'), body=el?.value?.trim(), who=FC322.who,user=Cloud.who()?.id;if(!body||body.length>500||!FR.who(who)||FC322.sending)return;FC322.sending=true;try{await OL.rpc('fr_chat_send',{p_who:who,p_body:body});if(Cloud.who()?.id===user&&FC322.who===who&&el.value.trim()===body)el.value='';}catch(e){FC322.err=olWhy(e);fcDraw322();return;}finally{FC322.sending=false;}await fcLoad322();}
});
document.addEventListener('submit',e=>{if(e.target.id==='fc322form'){e.preventDefault();ACT.fc322send();}});
{const old=FR.clear;FR.clear=function(){old.call(this);fcReset322();};}
{const old=FR.draw;FR.draw=function(){old.call(this);fcDraw322();};}
{const old=frPage;frPage=function(){return old().replace(/(<button[^>]*data-a="frplay\|([^"]+)"[^>]*>Play a game<\/button>)/g,(_,b,id)=>polBtn('fc322to|'+id,'Chat')+b);};}
if(OL.on())setInterval(()=>{if(!FR.on()){fcHide322();return;}if(!fcActive322()){fcHide322();return;}fcDraw322();if(Date.now()-FC322.at>(FC322.open?3500:18000))fcLoad322();if(!FR.busy&&Date.now()-FR.tried>10000)FR.load();},1000);
