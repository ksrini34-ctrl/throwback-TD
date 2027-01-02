// 3.0.4 — Shared, tabbed settings. Career options, presentation and accessibility
// are separate; no transaction, contract or playbook code is changed.
const S231={
  game:{q:180,assist:1,sound:1,crowd:1,rep:1,kr:0,pu:0},
  presets:{
    simple:{n:'Simple',detail:'Quick plays, plain stadiums, no nameplates or automatic replays.',names:0,stadium:0,cinema:0,replay:'off'},
    medium:{n:'Medium',detail:'Nameplates, stadium detail and significant-play replays.',names:1,stadium:1,cinema:0,replay:'big'},
    everything:{n:'Everything',detail:'Full stadiums, broadcast overlays, celebrations and frequent replays.',names:1,stadium:1,cinema:1,replay:'frequent'}
  },
  themes:[
    ['dark','Dark','#101e23','#182a30','#e7bd71'],['light','Light','#e9ede9','#f7f9f7','#805000'],
    ['retro','Classic retro','#214941','#1c3e38','#f0d287'],['midnight','Midnight','#080e1b','#142139','#85aaff'],
    ['stadium','Stadium','#132a1c','#203d2b','#dfc466'],['ocean','Ocean','#092931','#164550','#73ddda'],
    ['crimson','Crimson','#2d111b','#492031','#ffa7ac'],['slate','Slate','#272c35','#363c48','#c0d3ee'],
    ['contrast','High contrast','#050505','#171717','#ffdf35'],['paper','Newsprint','#e8dfcc','#fff6e3','#8d4325']
  ],
  about:{career:'Difficulty and story',gameplay:'Rules and game length',presentation:'Themes, sound and replays',accessibility:'Text, motion and controls',data:'Backup, uniforms and exit',god:'Change anything'},
  tabs:[['career','Career'],['gameplay','Gameplay'],['presentation','Presentation'],['accessibility','Accessibility'],['data','Save & data'],['god','God mode']]
};
function s231Draft(){return UI.s231Game||(UI.s231Game={...S231.game,...(R23.opts.gameDefaults||{}),rep:+(R23.opts.replay!=='off')})}
function s231Game(k){return L?L.set[k]:s231Draft()[k]}
function s231Mode(){return L?(L.mode||'franchise'):UI.step==='custom'?UI.modePick:null}
function s231Tabs(mode){return S231.tabs.filter(([k])=>k==='career'?!!mode:k==='presentation'?!(mode&&!L&&UI.step==='custom'):k==='god'?mode==='franchise'&&UI.s231Tab==='god':k==='data'?!!L:k==='accessibility'?!(mode&&!L&&UI.step==='custom'): true)}
function s231Active(mode){const tabs=s231Tabs(mode),tab=['theme','audio'].includes(UI.s231Tab)?'presentation':UI.s231Tab==='profile'?'accessibility':UI.s231Tab;return tabs.some(([k])=>k===tab)?tab:mode?'career':'gameplay'}
function s231Choices(action,options,cur){return '<div class="v2row s231-choices">'+options.map(([v,n])=>'<button class="v2btn '+(v===cur?'selected':'')+'" data-a="'+action+'|'+v+'" aria-pressed="'+(v===cur)+'">'+esc(n)+'</button>').join('')+'</div>'}
function s231Toggle(action,cur){return s231Choices(action,[[0,'Off'],[1,'On']],+!!cur).replace('s231-choices','s231-choices s231-onoff')}
function s231Row(n,d,ctl){return '<div class="v2setting"><div><b>'+n+'</b>'+(d?'<small>'+d+'</small>':'')+'</div>'+ctl+'</div>'}
function s231Level(k,label,list,mode){let v=+optGet(k);if(!list[v])v=1;return s231Row(label,optText(list[v][1],mode),s231Choices('cxlev|'+k,list.map((a,i)=>[i,a[0]]),v))}
function s231Preset(){const p=POL.prefs;return Object.keys(S231.presets).find(k=>['names','stadium','cinema'].every(a=>p[a]===S231.presets[k][a]))||'everything'}
function s231Advanced(title,body){return '<details class="s231-advanced" data-advanced="'+esc(title)+'" '+(UI.s231Open?.[title]?'open':'')+'><summary>'+title+'</summary>'+body+'</details>'}
function s231Present(){const active=s231Preset();return polPanel('Presentation',s231Row('Detail level',S231.presets[active].detail,s231Choices('s231preset',Object.entries(S231.presets).map(([k,p])=>[k,p.n]),active))+s231Row('Sound','',s231Toggle('r23set|sound',s231Game('sound')))+s231Row('Crowd noise','',s231Toggle('r23set|crowd',s231Game('crowd'))))+s231Themes()+s231Advanced('More presentation options',s231Audio()+polPanel('Playback',s231Row('Animation speed','',s231Choices('r23pref|speed',[[.75,'0.75×'],[1,'1×'],[1.4,'1.4×']],R23.opts.speed))+s231Row('Replay frequency','',s231Choices('s231replay',[['off','Off'],['manual','Manual'],['big','Big plays'],['frequent','Frequent']],R23.opts.replay))))}
// Auto difficulty: your choice, off by default, in every mode's settings and setup. The rules are in data.js. Before a save exists the choice waits in UI.adapt.
function s231Auto(d){const on=L?!!L.adapt?.on:!!UI.adapt;return L?.online?'':s231Row('Auto difficulty',on?'Starts at '+DIFF[d].n+'. Gets harder when you keep winning by '+AUTO_BIG+' or more, easier when you keep losing.':'Off. Games stay on '+DIFF[d].n+'.',s231Toggle('autodiff',on))+(on&&L?polRow('Level right now',autoText()):'')}
ACT.autodiff=s231Position(v=>{const on=+v===1;if(L){if(L.online)return;if(on!==!!L.adapt?.on){if(on)L.adapt=autoNew();else delete L.adapt}save()}else{if(UI.c260setup)c271Capture();UI.adapt=on}s231Refresh()});
const s231AutoStart=()=>{if(UI.adapt&&!R23.ex)L.adapt=autoNew()};
function s231Career(mode){if(mode==='college')return polPanel('Difficulty',s231Row('Games you play','',s231Choices('c260difficulty',DIFF.map((a,i)=>[i,a.n]),L.diff))+s231Auto(L.diff));const d=L?L.diff:mode==='franchise'?(UI.nw?.diff??1):(UI.cxDiff??1);let html='';

 html+=polPanel('Difficulty',s231Row('Games you play',DIFF[d].d,s231Choices('cxdiff',DIFF.map((a,i)=>[i,a.n]),d))+s231Auto(d)+
  (mode==='franchise'?s231Row('GM difficulty',DIFF[L?L.gd:UI.nw?.gd??1].g,s231Choices(L?'gd':'nw|gd',DIFF.map((a,i)=>[i,a.n]),L?L.gd:UI.nw?.gd??1)):s231Level('car','Keeping your job',CAR_LV,mode))+
  (mode==='player'?s231Level('real','Player growth',REAL_LV,mode):''));
 html+=s231Advanced('Advanced career options',polPanel('Career experience','<div class="cxsws">'+optList(mode).map(([k,n,d])=>cxSwitch(k,optText(n,mode),optText(d,mode))).join('')+'</div>')+(mode==='franchise'?'<div class="s231-godlink">'+polBtn('s231tab|god','God mode settings')+'</div>':''));
 return html}
function s231Gameplay(){return polPanel('Gameplay',s231Row('Game style','',s231Choices('g250style',g250Styles,s231Game('style')||'realistic'))+s231Row('Quarter length','',s231Choices('r23set|q',[[120,'2 min'],[180,'3 min'],[240,'4 min'],[300,'5 min']],s231Game('q')))+s231Row('Throw assistance','',s231Toggle('r23set|assist',s231Game('assist'))))+s231Advanced('Advanced gameplay',polPanel('Gameplay options',s231Row('Advanced movement','',s231Toggle('polset|advanced',POL.prefs.advanced))+s231Row('Kick returns','',s231Toggle('r23set|kr',s231Game('kr')))+s231Row('Aim punts','',s231Toggle('r23set|pu',s231Game('pu')))))+(L?'<div class="v2row">'+polBtn('tutorial','Practice')+polBtn('howto','Controls')+'</div>':'')}
function s231Audio(){const vol=k=>s231Choices('polset|'+k,[[0,'Off'],[35,'Low'],[70,'Medium'],[100,'High']],POL.prefs[k]);return polPanel('Audio levels',s231Row('Crowd volume','Stadium ambience.',vol('crowd'))+s231Row('Gameplay effects','Throw, tackle and scoring sounds.',vol('effects'))+s231Row('Menu effects','Navigation and confirmations.',vol('menu')))}
function s231Access(){return polPanel('Accessibility',s231Row('Text size','Applies to every mode.',s231Choices('r23pref|text',[['normal','Normal'],['large','Large'],['xl','Extra large']],R23.opts.text))+s231Row('Motion','Reduced motion disables camera shake and automatic replay.',s231Choices('polset|motion',[[0,'Reduced'],[1,'Full']],POL.prefs.motion))+s231Row('Mobile action buttons','',s231Choices('r23pref|hand',[['left','Left'],['right','Right']],R23.opts.hand))+s231Row('Keyboard','Customize keyboard action bindings.',polBtn('r23keys','Remap keyboard')))+s231Advanced('Profile preferences',s231Profile())}
function s231Themes(){return polPanel('Menu theme','<div class="s231-themes">'+S231.themes.map(([k,n,bg,panel,accent])=>'<button class="s231-theme '+(POL.prefs.theme===k?'selected':'')+'" data-a="polset|theme|'+k+'" aria-pressed="'+(POL.prefs.theme===k)+'" style="--preview-bg:'+bg+';--preview-panel:'+panel+';--preview-accent:'+accent+'"><span class="s231-swatch"><i></i><i></i><i></i></span><b>'+n+'</b><small>'+(POL.prefs.theme===k?'Selected':'Select')+'</small></button>').join('')+'</div>')}
function s231Profile(){return polPanel('Profile',s231Row('Favorite NFL team','Default Exhibition team.','<select id="r23-favorite"><option value="-1" '+(R23.opts.favorite<0?'selected':'')+'>No favorite</option>'+TEAM_SETS.nfl.map((d,i)=>'<option value="'+i+'" '+(R23.opts.favorite===i?'selected':'')+'>'+esc(d[0]+' '+d[1])+'</option>').join('')+'</select>')+s231Row('Profile icon','',s231Choices('r23pref|avatar',[['helmet','Helmet'],['star','Star'],['trophy','Trophy']],R23.opts.avatar)))}
function s231Data(mode){return polPanel('Career save',polRow('Game version',GAME_VERSION.replace('Version ',''))+'<div class="v2row">'+polBtn('backup','Export backup')+(SLOTS.includes(slot)?polBtn('polrename|'+slot+'|set','Rename this save'):'')+polBtn('r23uniforms','Uniforms')+(mode==='franchise'?polBtn('edteam','Rename teams')+polBtn('sub|set|auto','Automation'):'')+'</div>'+polBtn(L.college?'c260exit':'newgame','Save & exit','v2primary'))+s231Advanced('Troubleshooting',polBtn('r23diagnostic','Diagnostics'))}
function s231RosterPanel(s=UI.nw){const real=!!s?.real;return polPanel('Starting rosters', '<div class="c302-rosters" role="group" aria-label="Starting rosters">'+[ ['real','Real NFL players','Included NFL roster snapshot'],['fiction','Fictional players','Generated players on NFL teams'] ].map(([k,n,d])=>'<button class="c302-roster '+((k==='real')===real?'selected':'')+'" data-a="r23roster|'+k+'" aria-pressed="'+((k==='real')===real)+'"><strong>'+n+'</strong><small>'+d+'</small></button>').join('')+'</div>')}
function s231Settings(mode){const cur=s231Active(mode),tabs=s231Tabs(mode);const body={career:()=>s231Career(mode),presentation:s231Present,gameplay:s231Gameplay,audio:s231Audio,accessibility:s231Access,theme:s231Themes,profile:s231Profile,data:()=>s231Data(mode),god:godHtml};return (!L&&mode==='franchise'?s231RosterPanel():'')+'<div class="s231-settings"><nav class="s231-tabbar" aria-label="Settings sections">'+tabs.map(([k,n])=>'<button class="v2btn '+(k===cur?'selected':'')+'" data-a="s231tab|'+k+'" aria-pressed="'+(k===cur)+'"><b>'+n+'</b><small>'+S231.about[k]+'</small></button>').join('')+'</nav><div class="s231-content" data-settings-tab="'+cur+'">'+body[cur]()+'</div></div>'}
systemsHtml=mode=>s231Settings(mode);
polSettings=()=>s231Settings(s231Mode());
v2SettingsPage=()=>s231Settings(L.mode);
ACT.polsettings=()=>{UI.s231Tab=L?'career':'gameplay';screen(()=>v2Shell('Settings','Game, appearance and accessibility',s231Settings(L?(L.mode||'franchise'):null),polBtn('close','Back')))};
{const old=V.more;V.more=function(){if(UI.sub.set==='auto')return old();if(UI.sub.set==='god'||UI.sub.set==='sys'){UI.s231Tab=UI.sub.set==='god'?'god':'career';UI.sub.set=''}return v2Shell('Settings','Changes are saved automatically.',s231Settings('franchise'),polBtn('view|home','Home'),'FRANCHISE')}}
function s231Refresh(){if(!$('#modal').hidden&&UI.scr)return screen(UI.scr);if(L)return render();titleScreen()}
ACT.s231tab=k=>{if(k==='theme'||k==='audio')k='presentation';if(k==='profile')k='accessibility';if(!S231.tabs.some(a=>a[0]===k))return;UI.s231Tab=k;s231Refresh()};
ACT.s231preset=k=>{const p=S231.presets[k];if(!p)return;for(const a of ['names','stadium','cinema'])polSet(a,p[a]);R23.opts.replay=p.replay;r23Prefs();if(L){L.set.rep=+(p.replay!=='off');save()}else s231Draft().rep=+(p.replay!=='off');s231Refresh()};
ACT.s231replay=k=>{if(!['off','manual','big','frequent'].includes(k))return;R23.opts.replay=k;r23Prefs();if(L){L.set.rep=+(k!=='off');save()}else s231Draft().rep=+(k!=='off');s231Refresh()};
ACT.r23set=(k,v)=>{if(!Object.hasOwn(S231.game,k))return;v=+v;if(k==='q'?![120,180,240,300].includes(v):![0,1].includes(v))return;if(L){L.set[k]=v;save()}else {s231Draft()[k]=v;if(UI.step!=='custom'){(R23.opts.gameDefaults||={})[k]=v;r23Prefs()}}s231Refresh()};
ACT.r23roster=k=>{if(L||!['fiction','real'].includes(k))return;UI.nw||={tid:5,diff:1,gd:1,start:1};UI.nw.real=k==='real';if(UI.nw.real){UI.nw.when=0;UI.nw.chal=0;}s231Refresh()};
{const old=ACT.cxlev;ACT.cxlev=(k,v)=>{if(k==='real'&&(L?.mode||UI.modePick)!=='player')return;return old(k,v)}}
{const old=ACT.v2mode;ACT.v2mode=k=>{UI.s231Tab='career';UI.s231Game=null;UI.adapt=false;if(k==='franchise'){UI.nw={tid:5,diff:1,gd:1,start:1,when:0,chal:0,real:false}}return old(k)}}
{const old=ACT.cu;ACT.cu=k=>{if(UI.modePick!==k||!UI.s231Game){UI.s231Tab='career';UI.s231Game={...S231.game,...(R23.opts.gameDefaults||{}),rep:+(R23.opts.replay!=='off')}}if(k!=='player')setupOpt().real=1;if(k==='franchise')UI.nw||={tid:5,diff:1,gd:1,start:1};return old(k)}}
{const old=createLeague;createLeague=function(...a){const out=old(...a);if(!R23.ex&&UI.modePick==='franchise'&&UI.step==='setup'){Object.assign(L.set,s231Draft());L.opt.real=1;s231AutoStart()}return out}}
{const old=v2Begin;v2Begin=function(s){const was=L?.adapt?.on,out=old(s);if(UI.modePick===s.mode&&UI.s231Game){Object.assign(L.set,UI.s231Game);s231AutoStart()}else if(was)L.adapt=autoNew();if(s.mode!=='player')L.opt.real=1;return out}}
{const old=updateLeague;updateLeague=function(...a){const out=old(...a);if(L.mode!=='player')L.opt.real=1;return out}}
// Keep the same scroll position for actions that redraw the current settings screen.
// Tabs retain their own scroll positions and use a separate navigation action.
const S231_SCROLL=['#app .s231-tabbar','#sheet .s231-tabbar','#app .v2body','#sheet .v2body','#app .pg main','#sheet .pg main','#sheet','#app .scr[data-s="sys"]','#app .scr[data-s="god"]'];
function s231Capture(){UI.s231Open||={};for(const e of document.querySelectorAll('details[data-advanced]'))UI.s231Open[e.dataset.advanced]=e.open;return S231_SCROLL.map(sel=>{const e=$(sel);return [sel,e?.scrollTop||0,e?.scrollLeft||0]})}
function s231Restore(pos){for(const [sel,y,x] of pos){const e=$(sel);if(e){e.scrollTop=y;e.scrollLeft=x}}}
function s231Position(fn){return function(...a){const pos=s231Capture(),tab=UI.s231Tab,step=UI.step;const out=fn.apply(this,a);if(tab===UI.s231Tab&&step===UI.step)s231Restore(pos);return out}}
for(const k of ['cxopt','cxlev','cxdiff','gd']){const f=ACT[k];ACT[k]=function(...a){const scr=UI.scr,modal=!$('#modal').hidden&&!!$('#sheet .s231-settings');const out=f.apply(this,a);if(modal&&scr&&UI.scr===scr)screen(scr);return out}}
for(const k of ['cxopt','cxlev','cxdiff','godset','polset','r23pref','r23set','r23roster','r23text','s231preset','s231replay','nw','gd','v2attr','v2pot','v2balanced','v2reset','v2team','v2role'])if(typeof ACT[k]==='function')ACT[k]=s231Position(ACT[k]);
{const old=ACT.s231tab;ACT.s231tab=k=>{const before=s231Active(s231Mode()),key=(s231Mode()||'menu')+':'+before;UI.s231Scroll||={};const previous=s231Capture();UI.s231Scroll[key]=previous;old(k);const pos=UI.s231Scroll[(s231Mode()||'menu')+':'+k];if(pos)s231Restore(pos);else s231Restore(previous.map(([sel,y,x])=>[sel,0,sel.includes('tabbar')?x:0]));for(const sel of ['#app .s231-tabbar','#sheet .s231-tabbar']){const nav=$(sel),active=nav?.querySelector?.('.selected');if(active?.getBoundingClientRect&&nav?.getBoundingClientRect){const a=active.getBoundingClientRect(),n=nav.getBoundingClientRect();if(a.left<n.left)nav.scrollLeft-=n.left-a.left;else if(a.right>n.right)nav.scrollLeft+=a.right-n.right}}}}
ACT.s231rosterback=()=>{UI.s231Tab='career';ACT.cu('franchise')};

// A button or dropdown change should not replay the entry animation on the whole page.
document.documentElement.setAttribute('data-settings-build','260');
R23.version='4.10.11';render();
