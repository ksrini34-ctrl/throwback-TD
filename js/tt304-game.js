// Live offensive possessions: distinct fronts and coverage assignments, not rating boosts.
const TT304_PLAYBOOK={
 man:[['robber',5],['lurk',3],['spy',2],['bracket',3],['bear',2]],
 c2:[['hard flats',4],['tampa',5]],
 c3:[['sky',5],['buzz',4],['cloud',3]],
 c4:[['quarters',5],['cover six',5],['prevent',1]],
 '2man':[['two man',5],['bracket',4]],
 blitz:[['cover zero',4],['double a gap',4],['edge overload',4],['bear',2]],
 zblitz:[['fire zone',5],['creeper',4]]
};
{const base=defensiveCall;defensiveCall=function(G,O,D,opts={}){
 const c=base(G,O,D,opts);if(!opts.live||G.tut||Tut.on)return c;
 const y=G.yl,h=defTendencies(G),short=G.dn>=2&&G.tg<=2.5,
 eligible=[...O.lu.WR,...O.lu.TE],hot=Math.max(0,...eligible.map(p=>(G.box[p.id]?.rcy||0)+(G.box[p.id]?.tg||0)*5)),scheme=D.c.ds;
 let choices=TT304_PLAYBOOK[c.type].map(([name,w])=>{
  if(name==='bracket')w*=1+Math.min(3,hot/55)+h.deep*1.5;
  if(name==='spy')w*=1+legs(O,O.lu.QB[0])*2.5+h.qb*4;
  if(name==='bear')w*=short||y>=92?4:.25;
  if(name==='prevent')w*=c.prevent?30:.12;
  if(name==='hard flats'||name==='buzz')w*=1+h.short*2;
  if(name==='cover six'||name==='quarters')w*=1+h.deep*2;
  if(scheme==='Blitz Happy'&&['double a gap','edge overload','cover zero'].includes(name))w*=1.5;
  if(scheme==='Zone Shell'&&['tampa','sky','quarters','cover six'].includes(name))w*=1.35;
  return [name,w]
 });
 let book=c.prevent&&chance(.6)?'prevent':wpick(choices,x=>x[1])[0];
 if(!c.prevent&&!c.goal&&hot>=65&&chance(clamp((hot-50)/220,.08,.45)))book='bracket';
 if(!c.prevent&&!c.goal&&!short&&c.spy&&chance(.42))book='spy';
 return {...c,book,name:book.replace(/\b\w/g,x=>x.toUpperCase()),spy:book==='spy',prevent:book==='prevent'||c.prevent};
}}
function tt304DefAlign(F,c,lb,a,b,s,f,side,str=side){ // side: the back's side. str: the slot man's, the other one in trips
 const L0=F.los,z=W/28,mid=MID,weak=side<0?lb[0]:lb[2],strong=side<0?lb[2]:lb[0],m=lb[1],dl=F.ents.filter(e=>e.sd&&e.r==='DL'),all=[...lb,a,b,s,f];
 const home=(e,d,y)=>{e.x=e.hx=Math.min(114.5,L0+d);e.y=e.hy=clamp(mid+y*z,1,W-1)};
 const zone=(e,d,y,r,depth=d)=>{e.rush=0;e.man=null;e.zone={x:Math.min(117,L0+d),y:clamp(mid+y*z,1,W-1),r:r*z};home(e,Math.min(depth,Math.max(1,113-L0)),y)};
 const man=(e,o,d=3.1)=>{e.rush=0;e.zone=null;e.man=o;home(e,d,(o.y-mid)/z)};
 const rush=(e,y=(e.hy-mid)/z,d=2.2)=>{e.rush=1;e.zone=null;e.man=null;home(e,d,y)};
 const reset=()=>{for(const e of [...all,...dl]){e.man=null;e.zone=null;e.spy=0;if(e.r==='DL'){e.rush=1}else e.rush=0}};
 const wide=()=>{man(a,F.wa);man(b,F.wb)};
 const match=()=>{wide();man(strong,F.te,4.5);man(weak,F.rb,4.8);man(m,F.ws,4.3)};
 const twoDeep=()=>{zone(s,19,-7,9,13);zone(f,19,7,9,13)};
 const threeDeep=()=>{zone(a,18,-10,8,8);zone(b,18,10,8,8);zone(f,20,0,9,14)};
 const hooks=()=>{zone(lb[0],7,-6,6,4.8);zone(m,9,0,6,4.8);zone(lb[2],7,6,6,4.8)};
 const star=[F.wa,F.wb,F.ws,F.te].sort((u,v)=>(raw(v.p)+((F.G.box[v.p.id]?.rcy||0)+(F.G.box[v.p.id]?.tg||0)*5)/35)-(raw(u.p)+((F.G.box[u.p.id]?.rcy||0)+(F.G.box[u.p.id]?.tg||0)*5)/35))[0];
 // These assignments use pre-snap tendencies and personnel only.
 reset();
 switch(c.book){
  case 'robber':wide();man(strong,F.te);man(weak,F.rb,4);man(m,F.ws,4);zone(s,8,0,8,5);zone(f,19,0,13,14);break;
  case 'lurk':wide();man(strong,F.te);man(weak,F.rb,4);man(s,F.ws,4);zone(m,7,0,7,4);zone(f,20,0,13,14);break;
  case 'spy':wide();man(strong,F.te,4);man(weak,F.rb,4);man(s,F.ws,5);zone(m,4,0,4.5,4);m.spy=1;zone(f,19,0,13,13);break;
  case 'bracket':match();zone(s,15,(star.y-mid)/z,8.5,9);s.bracket=star;zone(f,21,clamp((mid-star.y)/z*.7,-7,7),9,15);break;
  case 'bear':wide();man(s,F.ws,2.5);man(strong,F.te,2.5);man(weak,F.rb,2.7);rush(m,0,1.5);zone(f,7,0,11,5);break;
  case 'hard flats':zone(a,4,-11,5.5,3.3);zone(b,4,11,5.5,3.3);hooks();twoDeep();break;
  case 'tampa':zone(a,6,-10.5,6,4);zone(b,6,10.5,6,4);zone(lb[0],8,-5,6,5);zone(lb[2],8,5,6,5);zone(m,16,0,7,6);twoDeep();break;
  case 'sky':threeDeep();hooks();zone(s,6,str*9,6,5);break;
  case 'buzz':threeDeep();zone(s,10,0,7,7);zone(lb[0],5,-9,6,4);zone(lb[2],5,9,6,4);zone(m,6,str*3,5,4);break;
  case 'cloud':zone(a,5,-11,6,3);zone(b,17,10,8,8);zone(s,17,-10,8,11);zone(f,20,0,9,13);hooks();break;
  case 'quarters':zone(a,17,-10.5,6,8);zone(s,17,-3.6,6,10);zone(f,17,3.6,6,10);zone(b,17,10.5,6,8);hooks();break;
  case 'cover six':if(str<0){zone(a,18,-10.5,6,8);zone(s,18,-3.6,6,11);zone(f,20,7,9,12);zone(b,5,11,6,4)}else{zone(b,18,10.5,6,8);zone(f,18,3.6,6,11);zone(s,20,-7,9,12);zone(a,5,-11,6,4)}hooks();break;
  case 'prevent':zone(a,25,-11,8,12);zone(b,25,11,8,12);zone(s,27,-4,8,16);zone(f,27,4,8,16);hooks();break;
  case 'two man':match();twoDeep();break;
  case 'cover zero':wide();man(s,F.ws,2.4);man(strong,F.te,2.8);man(weak,F.rb,3);rush(m,-1.5,1.7);rush(f,1.5,2.3);break;
  case 'double a gap':wide();man(s,F.ws,3);man(strong,F.te,3.5);rush(m,-1.5,1.6);rush(weak,1.5,1.6);zone(f,15,0,11,10);break;
  case 'edge overload':wide();man(s,F.ws,3);man(weak,F.rb,4);rush(strong,side*7,1.8);rush(m,side*2.7,2.3);zone(f,17,0,12,11);break;
  case 'fire zone':{threeDeep();const drop=dl.slice().sort((u,v)=>u.y-v.y)[str>0?0:3];zone(drop,5,-str*8,6,1);zone(s,6,str*9,6,4);zone(strong,8,0,7,4);rush(weak,-side*4,2.3);rush(m,0,2);break}
  case 'creeper':{threeDeep();const drop=dl.slice().sort((u,v)=>u.y-v.y)[str>0?0:3];zone(drop,5,-str*8,6,1);zone(s,7,str*9,6,5);zone(weak,8,-side*3,6,5);zone(m,9,0,6,5);rush(strong,side*5,2.1);break}
 }
 F.light=['hard flats','tampa','quarters','cover six','two man','prevent','bracket'].includes(c.book)?1:0;
}
// An over-the-top bracket follows its assigned receiver instead of abandoning him
// for an unrelated deep route; a doubled receiver leaves less help elsewhere.
{const old=F.cover;F.cover=function(e,dt){if(e.bracket&&this.passing){const m=e.bracket,[rx,ry]=this.read(e,m);return this.go(e,Math.min(117.5,Math.max(this.los+6,rx+3.1)),clamp(ry+Math.sign(MID-ry)*1.2,1,W-1),dt,e.spd,16+(e.cv||5)*.6)}return old.call(this,e,dt)}}
// No punts from the opponent's 25 or closer, including CPU decisions. Manual field goals remain available.
{const old=fourthAdvice;fourthAdvice=function(G){const r=old(G);return G.yl>=75&&r==='punt'?'fg':r}}
{const old=fourthCall;fourthCall=function(G,...a){const r=old(G,...a);return G.yl>=75&&r==='punt'?'fg':r}}
{const old=Game.act.punt;Game.act.punt=function(...a){if(!Tut.on&&Game.G?.yl>=75)return nope('Inside the opponent’s 25: go for it or kick a field goal.');return old.apply(this,a)}}
// Nicknames are display-only; real names, IDs, search and contract identity remain untouched.
function tt304NickAllowed(p){return !!p&&!!L&&!R23.ex&&(p.tid===me()||p.career)}
function tt304ProfileDetails(p){const c=p.ttNFLContract,contract=c?(c.cap!=null?polRow('2026 NFL cap hit', '$'+(c.cap/1e6).toFixed(2)+'M')+polRow('Real deal through',c.expires)+polRow('Source',esc(c.source))+'<p class="dim">Imported at 185 / 301.2 of the real cap. Your game contract can change.</p>':polRow('NFL contract','Unverified estimate')):'';return '<div class="tt304-profile">'+(p.nick?polRow('Nickname',esc(p.nick)):'')+(tt304NickAllowed(p)?polBtn('tt304nick|'+p.id,p.nick?'Edit nickname':'Set nickname'):'')+contract+'</div>'}
ACT.tt304nick=id=>{const p=P(+id)||P(id);if(!tt304NickAllowed(p))return;modal('<h2>Nickname</h2><p>'+esc(full(p))+'</p><label>Display nickname<input id="tt304nickname" type="text" maxlength="24" value="'+esc(p.nick||'')+'" placeholder="Leave blank to remove"></label><div class="row end">'+polBtn('p|'+p.id,'Cancel')+polBtn('tt304nickSave|'+p.id,'Save nickname','v2primary')+'</div>')};
ACT.tt304nickSave=id=>{const p=P(+id)||P(id);if(!tt304NickAllowed(p))return;const n=String($('#tt304nickname')?.value||'').replace(/[\u0000-\u001f\u007f]/g,'').trim().slice(0,24);if(n)p.nick=n;else delete p.nick;save();ACT.p(p.id);toast(n?'Nickname saved':'Nickname removed')};
{const old=infoTab;infoTab=function(p,...a){return old(p,...a)+tt304ProfileDetails(p)}}
{const old=ACT.v2profile;ACT.v2profile=function(id){old(id);const p=P(+id)||P(id);if(p)$('#sheet .dlg')?.insertAdjacentHTML?.('beforeend',tt304ProfileDetails(p))}}
{const old=collegePlayerPage;collegePlayerPage=function(p){return old(p).replace('</main>',tt304ProfileDetails(p)+'</main>')}}
 // A saved clip is a local tactical replay, not a video file. Save at the whistle, view from Highlights.
{const old=v3RememberClip;v3RememberClip=function(F){const previous=V3.bestClip;V3.lastClip=null;old(F);const score=c=>c?(c.td?35:0)+(c.kind==='int'?25:0)+Math.max(0,c.y):0;if(previous&&score(previous)>score(V3.bestClip))V3.bestClip=previous}}
{const old=F.dead;F.dead=function(...a){const before=this.st,out=old.apply(this,a);if(before!=='dead'&&this.st==='dead'&&!Tut.on&&v3ValidClip(V3.lastClip))$('#pre')?.insertAdjacentHTML?.('beforeend','<button class="tt304-highlight" data-a="v3saveClip|last">Save highlight</button>');return out}}
ACT.v3saveClip=k=>{const c=k==='best'?V3.bestClip:V3.lastClip,r=v3StoreClip(c);toast(r==='Highlight saved.'?'Highlight saved · open Highlights to watch.':r);if(r==='Highlight saved.'||r==='Already saved.')for(const b of document.querySelectorAll('#pre [data-a="v3saveClip|last"]')){b.textContent='Saved ✓';b.disabled=true}};
{const old=v3ClipScreen;v3ClipScreen=function(){return old().replace('<footer>','<footer>').replace('Local device ·','Tactical replays ·').replace(/<p class="v2muted">After a live play[^<]*<\/p>/,'<p class="v2muted">After the whistle, tap Save highlight. Your recorded play appears here. Select Watch to replay it.</p>')}}
{const old=ACT.v3watch;ACT.v3watch=function(id){old(id);ACT.v3clipPlay()}}
{const old=Game.act.menu;Game.act.menu=function(){old.call(this);if(!Tut.on)$('#sheet .gmn')?.insertAdjacentHTML?.('beforeend',polBtn('v3clips','Saved highlights'))}}
{const old=boxCard;boxCard=function(B,...a){const result=old(B,...a);if(!B.live){const header=$('#sheet .bxh')?.parentElement,saveButton=header?.querySelector?.('[data-a^=v3saveClip]');if(saveButton&&saveButton.remove){const saved=saveButton.outerHTML;saveButton.remove();header.insertAdjacentHTML('afterend','<div class="tt304-box-actions">'+saved+polBtn('v3clips','Saved highlights')+'</div>')}else header?.insertAdjacentHTML?.('afterend','<div class="tt304-box-actions">'+polBtn('v3clips','Saved highlights')+'</div>')}return result}}
