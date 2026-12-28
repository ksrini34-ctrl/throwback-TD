const run=require('./load.cjs');
run(`
L=null;ACT.v2mode('franchise');check(UI.step==='custom','franchise setup open');check(s231Settings('franchise').includes('Real NFL players'),'NFL roster toggle in initial setup');check(!s231Settings('franchise').includes('Always on'),'no fixed-system list');
check(!s231Settings('franchise').includes('s231-fixed')&&!s231Settings('franchise').includes('Player growth'),'fixed normal growth omitted from settings');
check(!s231Settings('franchise').includes('cxlev|real'),'no franchise growth selector');ACT.cxlev('real','2');check(setupOpt().real===1,'franchise growth protected');
ACT.r23roster('real');check(UI.nw.real&&UI.nw.when===0&&UI.nw.chal===0,'real roster choice retained');
ACT.s231tab('gameplay');ACT.r23set('q','300');ACT.r23set('assist','0');check(s231Draft().q===300&&s231Draft().assist===0,'pregame values stored');
ACT.s231tab('presentation');ACT.s231preset('simple');check(!POL.prefs.names&&!POL.prefs.stadium&&!POL.prefs.cinema&&R23.opts.replay==='off','simple preset');const advanced=POL.prefs.advanced;ACT.s231preset('medium');check(POL.prefs.names&&POL.prefs.stadium&&!POL.prefs.cinema&&R23.opts.replay==='big','medium preset');ACT.s231preset('everything');check(POL.prefs.cinema&&R23.opts.replay==='frequent'&&POL.prefs.advanced===advanced,'everything preset does not change movement');
check(!s231Tabs('franchise').some(t=>t[0]==='presentation'),'presentation omitted from quick career setup');UI.step='';ACT.s231tab('theme');check(S231.themes.length===10&&s231Settings(null).includes('High contrast'),'themes accessible in full settings');ACT.polset('theme','ocean');check(POL.prefs.theme==='ocean','theme persists');UI.step='custom';
UI.s231Tab='career';elem.scrollTop=173;elem.scrollLeft=12;s231Position(()=>{elem.scrollTop=0;elem.scrollLeft=0})();check(elem.scrollTop===173&&elem.scrollLeft===12,'same page scroll preserved');
ACT.s231tab('god');check(s231Settings('franchise').includes('Edit contracts'),'god mode accessible');check(s231Tabs('franchise').at(-1)[0]==='god','god tab last');
UI.step='setup';R23.seedReal=true;createLeague(5,1,1);R23.seedReal=false;check(L.realRoster&&L.realCount>500,'selected NFL roster starts');check(L.set.q===300&&L.set.assist===0,'setup applied to franchise');L.opt.real=2;check(opt('real')===1,'normal franchise growth engine selection');
L=null;ACT.v2mode('coach');UI.s231Tab='career';check(!s231Settings('coach').includes('cxlev|real')&&!s231Settings('coach').includes('s231tab|god'),'coach growth and god gate');ACT.r23set('q','240');v2Begin({mode:'coach',tier:'great',role:'oc',name:'Coach Test',team:5,diff:1,life:true});check(L.set.q===240&&opt('real')===1,'coach setup settings');
L=null;ACT.v2mode('player');UI.s231Tab='career';check(s231Settings('player').includes('cxlev|real'),'My Career growth adjustable');ACT.cxlev('real','2');check(setupOpt().real===2,'player growth selection');ACT.r23set('q','120');v2Begin({mode:'player',tier:'great',atts:v2SeedBuild(V2TIERS[1]),name:'QB Test',team:5,diff:1,life:true});check(opt('real')===2&&L.set.q===120,'player selectable growth and settings applied');
for(const k of s231Tabs('player').map(t=>t[0])){UI.s231Tab=k;check(s231Settings('player').length>300,'player tab '+k)}
console.log('PASS 2.3.1 mode settings, roster choice, presets, scroll preservation, theme, and career gameplay settings');
`);
