// College ratings are relative. Translate the exact 2.7.1 match penalty into the NFL rating scale.
function c272NFLAttributes(p){
 const att={},debt={};for(const [k,v] of Object.entries(p.att)){const physical=!!ABS_ATTR[k],penalty=physical?1.15:.85/.43,translated=v-penalty;att[k]=Math.max(1,translated);if(translated<1)debt[k]=physical?1-translated:(1-translated)*.43}return {att,debt};
}
function c272DraftPerformance(p){
 const years=[p.st||{},...(p.car||[]).slice(0,2).map(h=>h.s||{})];let value=0,games=0;
 for(let i=0;i<years.length;i++){const s=years[i],gp=s.gp||0,w=[1,.65,.35][i];if(!gp)continue;const g={};for(const [k,v] of Object.entries(s))if(typeof v==='number')g[k]=v/gp;value+=gameScore(p.pos,g)*gp*w;games+=gp*w}
 return {grade:games?value/games:0,experience:Math.min(1,games/12)};
}
// NFL teams pay for some positions more than others, and nobody spends an early pick on a kicker.
const C305_DRAFT={QB:2,OT:2,DL:0,DB:2,WR:2,LB:0,TE:0,RB:-1,IOL:-1,K:-22};
c270DraftScore=function(p){const r=raw({pos:p.pos,att:c272NFLAttributes(p).att}),f=c272DraftPerformance(p);return (C305_DRAFT[p.pos]||0)+r*18+Math.min(1.5,Math.max(0,p.pot-raw(p)))*3+f.grade*2.1*f.experience};
// The board still has seven rounds and 224 slots; a prospect outside it is genuinely undrafted.
c270CareerDraft=function(){const c=L.collegeCareer,p=P(c.pid),x=L.college.draft270?.find(x=>x.id===p.id),ready=L.phase==='off'&&p.cy>=3,f=c272DraftPerformance(p),conv=c272NFLAttributes(p);return polPanel('NFL draft',polRow('Eligibility',p.cy>=3?'Eligible to declare':'Eligible after junior year')+polRow('College overall',c270OVR(p))+polRow('NFL equivalent',v2Overall(conv.att))+polRow('College performance',f.experience?f.grade.toFixed(1)+' / 10':'No game tape')+(ready?polRow('Projection',x?'Round '+x.round+' · Pick '+x.pick:'Undrafted · free-agent opportunity')+polBtn('c270declare','Declare for the NFL draft','v2primary')+(p.cy===3?polBtn('c260newyear','Return for senior season'):''):'<p>Complete your junior season before declaring.</p>'+(L.phase==='off'&&p.cy<3?polBtn('c260newyear','Next season','v2primary'):'')))}
{const old=v2RookieCard;v2RookieCard=function(){const c=L.career,p=v2QB();if(!c.undrafted)return old();modal('<div class="moment v2event" data-required="v2rookie"><small class="moment-kicker">UNDRAFTED FREE AGENT</small><div class="v2draftreveal">'+helmet(T(me()),110)+'<h2>'+esc(c.name)+'</h2><p>No team selected you in the draft. '+esc(tname(me()))+' offers you a chance to compete in camp.</p></div><h3>Free-agent opportunity</h3>'+line('Annual salary',money(p.con.sal))+line('Length',p.con.yrs+' years')+line('Starting job','Compete in training camp')+'<div class="row end">'+v2Button('v2rookiesign','Accept opportunity','v2primary')+'</div></div>')}}
{const old=v2HistoryBase;v2HistoryBase=function(){const h=old(),o=L.career?.collegeOrigin;return h+(o?.nflAttributes?polPanel('College to NFL rating conversion',polRow('College overall',o.collegeOverall)+polRow('NFL rookie overall',o.nflOverall)+Object.keys(o.nflAttributes).map(k=>polRow(ATTR[k]||k,o.attributes[k].toFixed(1)+' → '+o.nflAttributes[k].toFixed(1))).join('')):'')}}
// Recruit stars set a finite build budget; the player chooses the six QB ratings on a second screen.
// Each preset lands near the overall its stars promise: 1 star about 65, 2 about 74, 3 about 80, 4 about 88, 5 stars 97 and up.
const C272_BUDGET=[9,13,17,22,27,33],C272_MAX=[4,5,6,7,8,10];
const C272_ORDERS={balanced:['acc','arm','poi','spd','agi','sta','acc','arm','poi','spd','agi','acc','poi'],pocket:['acc','poi','arm','sta','acc','poi','arm','spd','agi'],dual:['spd','acc','agi','poi','arm','spd','agi','acc','poi','sta'],strong:['arm','acc','poi','sta','spd','arm','agi','acc','arm','poi']};
const c272Spend=a=>sum(V2ATTR,k=>a[k]-1);
function c272Preset(hs,kind=hs.archetype||'balanced'){const a=Object.fromEntries(V2ATTR.map(k=>[k,1])),cap=C272_MAX[hs.stars],order=C272_ORDERS[kind]||C272_ORDERS.balanced;let left=C272_BUDGET[hs.stars];while(left>0){let did=false;for(const k of order)if(left&&a[k]<cap){a[k]++;left--;did=true}if(!did)break}return a}
function c272Build(){const hs=UI.c260setup.hs,a=hs.skills,cap=C272_MAX[hs.stars],budget=C272_BUDGET[hs.stars],remaining=budget-c272Spend(a);return v2Shell('Build your quarterback',c271Stars(hs.stars)+' · '+remaining+' points remaining',polPanel('Skill points',polRow('College overall',v2Overall(a,true))+polRow('Points remaining',remaining+' / '+budget)+v2Meter(c272Spend(a),budget)+'<div class="v2attributes">'+V2ATTR.map(k=>'<div class="v2attribute"><span>'+esc(ATTR[k])+'</span><div>'+v2Meter(a[k],10)+'</div><button data-a="c272skill|'+k+'|-1" '+(a[k]<=1?'disabled':'')+'>−</button><b>'+a[k]+'</b><button data-a="c272skill|'+k+'|1" '+(remaining<=0||a[k]>=cap?'disabled':'')+'>+</button></div>').join('')+'</div>')+polPanel('Skill presets',Object.entries(C271_PROFILES).map(([k,p])=>'<button class="c271-profile '+(hs.archetype===k?'selected':'')+'" data-a="c272preset|'+k+'"><b>'+esc(p.name)+'</b><span>'+esc(p.desc)+'</span></button>').join('')+polBtn('c272reset','Clear all points')),polBtn('c272profile','Back')+polBtn('c272offers','View offers',remaining===0?'v2primary':'disabled'))}
const c272OriginalOffers=ACT.c271schools;
ACT.c271schools=()=>{const x=UI.c260setup;c271Capture();if(!x?.career)return c272OriginalOffers();if(!x.hs.skills||x.hs.skillStars!==x.hs.stars){x.hs.skills=Object.fromEntries(V2ATTR.map(k=>[k,1]));x.hs.skillStars=x.hs.stars}screen(c272Build)};
ACT.c272profile=()=>screen(c271Setup);
ACT.c272skill=(k,d)=>{const hs=UI.c260setup.hs;if(!V2ATTR.includes(k))return;const next=hs.skills[k]+ +d;if(next<1||next>C272_MAX[hs.stars]||(+d>0&&c272Spend(hs.skills)>=C272_BUDGET[hs.stars]))return;hs.skills[k]=next;screen(c272Build)};
ACT.c272reset=()=>{const hs=UI.c260setup.hs;hs.skills=Object.fromEntries(V2ATTR.map(k=>[k,1]));screen(c272Build)};
ACT.c272preset=k=>{const hs=UI.c260setup.hs;if(!C272_ORDERS[k])return;hs.archetype=k;hs.skills=c272Preset(hs,k);screen(c272Build)};
ACT.c272offers=()=>{const hs=UI.c260setup?.hs;if(!hs?.skills||c272Spend(hs.skills)!==C272_BUDGET[hs.stars])return nope('Allocate your remaining skill points first.');return c272OriginalOffers()};
{const old=ACT.c271pickback;ACT.c271pickback=()=>{if(UI.c271Picker?.kind==='career'&&UI.c271Picker.conf===undefined&&UI.c260setup?.career&&UI.c260setup.hs.skills)return screen(c272Build);return old()}}
{const old=Menus.back;Menus.back=function(){if(!L&&!$('#modal').hidden&&UI.scr===c272Build){ACT.c272profile();return true}return old.call(this)}}
{const old=c270StartCareer;c270StartCareer=function(x){const p=old(x),a=x.hs?.skills;if(a){p.att={...a};setAthleticCeilings(p);p.pot=Math.max(raw(p),p.pot);p.c270Dev=[];c270DevLog(p);c271Depth()}return p}}
// True uniform, presentation-only zoom. Keep drag distance, throw physics and world-space targets unchanged.
function c272ZoomTarget(f){
 if(!f.VW||f.rp)return 1;
 let distance=0;
 if(f.st==='live'&&f.carrier===f.qb&&f.passing&&!f.scram&&f.aim?.on&&!f.aim.run)distance=Math.max(0,(f.aim.x??f.qb.x)-f.qb.x);
 else if(f.st==='air'&&f.ball)distance=Math.max(0,f.ball.tx-f.ball.sx);
 else return 1;
 if(distance<=18)return 1;
 const base=f.VW/PXX,desired=Math.min(120,distance+13),depth=clamp((distance-18)/32,0,1),needed=base/desired;
 return clamp(Math.min(1-depth*.17,needed),.43,1);
}
function c272ZoomActive(f){return ['live','air','dead'].includes(f.st)&&!f.rp}
{const old=F.wide;F.wide=function(){return old.call(this)/(this.c272Drawing||!c272ZoomActive(this)?1:this.c272Zoom||1)}}
{const old=F.pan;F.pan=function(dt){const target=c272ZoomTarget(this),z=this.c272Zoom||1;this.c272Zoom=!c272ZoomActive(this)?1:POL.prefs.motion?z+(target-z)*Math.min(1,dt*12):target;return old.call(this,dt)}}
{const old=F.start;F.start=function(...a){this.c272Zoom=1;return old.apply(this,a)}}
{const old=F.draw;F.draw=function(){const z=c272ZoomActive(this)?this.c272Zoom||1:1;if(z>.995||!this.VW)return old.call(this);const w=this.VW,g=this.g;g.save();g.fillStyle='#141a33';g.fillRect(0,0,w,VH);g.translate(0,(VH-VH*z)/2);g.scale(z,z);this.VW=w/z;this.c272Drawing=true;try{return old.call(this)}finally{this.VW=w;this.c272Drawing=false;g.restore()}}}
if(!L)render();
