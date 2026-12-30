require('./load.cjs')(`
{
 Menus.fitHome=()=>{};
 L=null;UI.c271League=null;const home=v2ModePage();check(home.includes('c271league|nfl')&&home.includes('c271league|college')&&(home.match(/class="v2art"/g)||[]).length===2,'illustrated league menu');
 ACT.c271league('nfl');check((v2ModePage().match(/class="v2art(?: |")/g)||[]).length===4,'all four NFL mode cards illustrated');
 ACT.c271league('college');check((v2ModePage().match(/class="v2art(?: |")/g)||[]).length===3,'all three college modes illustrated');
 ACT.c271league('nfl');ACT.v2mode('franchise');UI.s231Tab='gameplay';
 const js=s231Settings('franchise');check(js.includes('r23roster|real')&&js.includes('r23roster|fiction')&&js.indexOf('r23roster|real')<js.indexOf('s231-tabbar'),'rosters visible above quick setup tabs');check(!js.includes('s231tab|presentation'),'presentation not in quick setup');
 ACT.r23roster('real');check(UI.nw.real,'real NFL selected');ACT.cxgo();ACT.nt(18);ACT.tpok();check(!setupPage(UI.nw).includes('r23roster|')&&setupPage(UI.nw).includes('Real NFL players'),'final setup sums up the roster choice instead of asking twice');ACT.r23roster('fiction');check(!UI.nw.real,'fiction toggles on final setup');ACT.r23roster('real');check(UI.nw.real,'real toggles on final setup');
 UI.step='';UI.modePick=null;UI.s231Tab='presentation';check(s231Settings(null).includes('Detail level'),'presentation retained in full settings');
 // Original event handler opens Exhibition; both choices stay visible and changing players preserves the matchup.
 ACT.c271league('nfl');ACT.v2mode('exhibition');UI.r23ex.mine=18;UI.r23ex.opp=14;
 check(r23ExScreen().includes('c302exSource|nfl')&&r23ExScreen().includes('c302exSource|fiction'),'exhibition buttons visible');
 ACT.c302exSource('fiction');check(UI.r23ex.src==='fiction'&&UI.r23ex.mine===18&&UI.r23ex.opp===14,'fiction selection and matchup preserved');ACT.c302exSource('nfl');check(UI.r23ex.src==='nfl','real source restored');
 ACT.c271league('college');ACT.v2mode('exhibition');check(!r23ExScreen().includes('c302exSource|nfl')&&r23ExScreen().includes('c271exschool|mine'),'college remains college');
 // Start an NFL career through the regular creation flow; size and face must persist across changes.
 ACT.c271league('nfl');ACT.v2mode('player');ACT.cxgo();ACT.v2tier('great');check(v2Setup().includes('c302-height')&&v2Setup().includes('c302-weight')&&v2Setup().split('data-a="c302face|nfl|').length-1===12,'NFL create screen has 12 selectable faces and measurements');
 UI.v2.name='Created QB';const d=c302Profile(UI.v2,'nfl');d.ht=78;d.wt=245;ACT.c302face('nfl','6');check(UI.v2.profile.ht===78&&UI.v2.profile.wt===245&&UI.v2.profile.face===6,'draft preserved when selecting portrait');
 ACT.v2step('team');ACT.v2team('5');const s=UI.v2,ratings=JSON.stringify(s.atts);v2Begin(s);const p=v2QB();
 check(p.ht===78&&p.wt===245&&p.sk===3&&p.v3Look.hair===15,'NFL measurements and appearance written');check(JSON.stringify(p.att)===ratings,'NFL ratings unchanged by appearance');check(v3CustomizeScreen().includes('Height & weight'),'existing player customization displays size');slot=freeSlot();save();const stored=JSON.parse(ttSaveRead(slot)).L.pl[p.id];check(stored.ht===78&&stored.wt===245&&stored.v3Look.hair===15,'NFL identity stored in save');
 // Unrestricted test-player build must use the same appearance panel.
 L=null;UI.modePick='player';v2NewSetup('player');ACT.v2tier('unlimited');check(v2Setup().includes('c302-height')&&v2Setup().includes('c302face|nfl|11'),'unlimited build editor');
 // College recruit selects face and measurements before skill allocation; carry them to NFL.
 L=null;ACT.c271league('college');ACT.v2mode('collegePlayer');check(c271Setup().includes('c302face|college|11'),'college create screen with faces');
 const x=UI.c260setup;Object.assign(x.profile,{ht:73,wt:199});ACT.c302face('college','9');ACT.c271stars('5');ACT.c271schools();ACT.c272preset('dual');check(x.profile.face===9&&x.profile.ht===73&&x.profile.wt===199,'college draft persists through recruiting and skills');
 ACT.c272offers();const id=c271Offers(x.hs)[0];ACT.c271conf(String(C260_TEAMS[id].conf));ACT.c271school(String(id));const q=P(L.collegeCareer.pid);check(q.ht===73&&q.wt===199&&q.sk===3&&q.v3Look.hair===4,'college identity written');check(q.att.spd===x.hs.skills.spd&&q.att.acc===x.hs.skills.acc,'college skill build unaffected');
 check(collegePlayerPage(q).includes('199 lb'),'college profile shows size');
 q.cy=3;q.age=20;q.st={gp:12,py:4000,ptd:40};for(const k in q.att)q.att[k]=10;L.phase='off';L.college.stage='complete';L.college.champion=me();L.college.history=[{year:L.year,champion:me()}];c270Awards();c270Draft();c270Transition();const nfl=v2QB();check(nfl.ht===73&&nfl.wt===199&&nfl.sk===3&&nfl.v3Look.hair===4&&nfl.v3Look.nose===1&&nfl.v3Look.smile===1,'college-to-NFL identity preserved');
 const malformed={profile:{face:999,ht:-100,wt:'bad'}};c302Profile(malformed,'nfl');check(malformed.profile.face===11&&malformed.profile.ht===68&&malformed.profile.wt===220,'invalid measurements normalized');
 // Existing appearance editor preserves the face's features.
 ACT.v3look('hair',6);check(nfl.v3Look.hair===6&&nfl.v3Look.nose===1&&nfl.v3Look.smile===1,'customize hair preserves face details');
 console.log('PASS v3.0.2 illustrated modes, roster buttons, NFL and college creation, measurement and portrait carryover');
}
`);
