require('./load.cjs')(`
(async()=>{
 Menus.fitHome=()=>{};setTimeout=f=>{if(String(f).includes('[native code]'))f();return 0};
 // Independent DOM visibility for sim readiness; the standard test fixture uses one shared element.
 const game={...elem,hidden:true},mod={...elem,hidden:true},orig=document.querySelector;
 document.querySelector=s=>s==='#game'?game:s==='#modal'?mod:orig(s);
 const normal=[...V2TIERS];for(const t of normal){
  const a=Object.keys(C271_PROFILES).map(k=>c302NFLPreset(t,k));
  check(new Set(a.map(JSON.stringify)).size===4,'different presets for '+t.id);
  for(const b of a)check(v2Spend(b)===t.budget&&V2ATTR.every(k=>b[k]>=1&&b[k]<=(t.free?10:v2Max(k))),'budget and caps '+t.id);
  check(a[2].spd>=a[1].spd&&a[1].acc>=a[2].acc,'style matters');
 }
 L=null;UI.modePick='player';v2NewSetup('player');ACT.v2tier('great');
 const build=v2Setup();check(build.includes('c302nflpreset|dual')&&build.includes('c302nflpreset|strong')&&build.includes('c302face|nfl|0'),'NFL build presets visible with face editor');
 UI.v2.profile={face:5,ht:76,wt:225};ACT.c302nflpreset('dual');check(UI.v2.profile.face===5&&UI.v2.profile.wt===225&&UI.v2.preset==='dual','preset retains identity');
 ACT.v2attr('spd','-1');check(!UI.v2.preset,'manual adjustment clears preset selection');
 // NFL player actual four-week simulated jump.
 const x=UI.v2;x.name='Parity QB';x.team=18;v2Begin(x);L.career.rookieSigned=true;L.career.life=false;L.qa=1;v2PrepRoster();kickoffSeason();slot='parityQB';UI.v2tab='home';UI.view='home';check(v2Home().includes('data-a="polbatchmenu"'),'NFL QB shortcut visible');check(v2LeaguePage().includes('Player reference'),'grouped NFL league menu');ACT.polbatchmenu();check(elem.innerHTML.includes('data-a="polone"')&&elem.innerHTML.includes('4 weeks')&&elem.innerHTML.includes('To the playoffs'),'NFL batch options');
 const n=await ACT.polbatch('4');check(n===4&&L.week===5&&!POL.batch,'NFL QB actual four weeks');check((v2QB().st.gp||0)>0,'NFL QB actual stats');r23Validate(JSON.stringify({L,NEXT_ID}));
 // Required rookie deal must not be auto-signed.
 L.career.rookieSigned=false;const w=L.week;check(await ACT.polbatch('2')===0&&L.week===w&&!L.career.rookieSigned,'required contract checkpoint preserved');L.career.rookieSigned=true;
 // Franchise home groups team menus without hiding calendar.
 createLeague(5,1,1);L.mode='franchise';L.qa=1;kickoffSeason();slot='parityFranchise';UI.view='home';check(V.home().includes('data-a="c302team"')&&V.home().includes('data-a="polbatchmenu"'),'franchise team hub and calendar');check(c302TeamMenu().includes('view|roster')&&c302TeamMenu().includes('view|moves')&&c302TeamMenu().includes('view|agency')&&c302TeamMenu().includes('view|deals'),'team submenu');
 // NFL Coach career has the same calendar and reference.
 v2Begin({mode:'coach',role:'oc',name:'Test Coach',team:5,life:false,diff:1});L.qa=1;v2PrepRoster();kickoffSeason();slot='parityCoach';check(v2Home().includes('data-a="polbatchmenu"'),'coach calendar');check(await ACT.polbatch('2')===2&&L.week===3,'coach actual two weeks');
 // Full FBS week simulation, actual stats and box scores. Grouped navigation reachable.
 const p=c270StartCareer({tid:0,diff:1,style:'realistic',career:true,name:'Test College',talent:2,hs:{stars:3,archetype:'balanced',name:'Test College',school:'Local',hometown:'Dallas'}});slot='parityCollege';UI.c260tab='home';check(c270CollegeHome().includes('data-a="polbatchmenu"'),'college QB shortcut');check(c302CollegeGroups().length===6,'six college top-level groups, My stats among them');
 ACT.c260tab('team-menu');check(collegeHub().includes('Development')&&collegeHub().includes('Scouting report'),'college team menu');ACT.c260tab('league-menu');check(collegeHub().includes('Player reference')&&collegeHub().includes('Scores &#38; schedule'),'college league menu');
 UI.c260tab='home';check(await ACT.polbatch('4')===4&&L.week===5,'college actual four weeks');check(L.sched.slice(1,5).every(w=>w.every(g=>g.hs!==undefined)),'college all games actually resolved');check(c270Data().records.py?.v>0,'college actual record data');check(Object.keys(c270Data().collegeBoxes).length>0,'college scores have retained boxes');
 UI.c302CollegeLeague='scores';check(c302CollegeLeague().includes('c302collegeBox|w5'),'league scoreboard');for(const k of ['stand','stats','power','awards','news','history']){UI.c302CollegeLeague=k;check(c302CollegeLeague().length>200,'college league tab '+k)}
 // Dynasty has sortable depth, favorites, profiles, actual lineup priority and safe controls.
 delete L.collegeCareer;UI.c260tab='roster';const h=collegeHub();check(h.includes('c302rosSort|rating')&&h.includes('c302rosCompact')&&h.includes('data-c302-player'),'college roster tools');for(const q of roster(me()).filter(q=>q.pos==='QB')){q.inj=null;delete q.susp;}const a=roster(me()).filter(q=>q.pos==='QB'&&healthy(q));check(a.length>=2,'college depth');const starter=lineup(me()).QB[0];const backup=a.find(q=>q.id!==starter.id);check(c302CollegeReorder(backup.id,starter.id)&&lineup(me()).QB[0].id===backup.id,'real college lineup changes');ACT.c302collegeFavorite(backup.id);check(c270Data().favorites.includes(backup.id)&&polFavorites().includes(backup.id),'college favorite shared with roster');
 // To postseason cannot skip conference title or recruiting checkpoint.
 L.week=12;UI.c260tab='home';check(await ACT.polbatch('post')===1&&L.college.stage==='conference','college stops at postseason');
 const season=L.year;check((await ACT.polbatch('checkpoint'))>=1&&L.college.stage==='complete'&&L.year===season,'college jumps safely to offseason, not next season');r23Validate(JSON.stringify({L,NEXT_ID}));check(c302ProgramData().years.length===1&&c302ProgramData().bestStreak>=0,'actual program history');for(const k of ['titles','lineup','rival','classes'])check(c302LegacyPage(k).length>200,'program legacy '+k);
 console.log('PASS NFL presets across all tiers, real multiweek simulations in QB, Coach, College, required contract checkpoint, grouped menus, college box scores, lineup ordering, and season checkpoint');
})().catch(e=>{console.error(e.stack);process.exit(1)})
`);
