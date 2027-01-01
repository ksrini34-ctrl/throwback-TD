// 4.4.0 online leagues: 4 weeks of box scores, games open from the home page, league history, the new commissioner tools, same league on
// both devices. Run it like tests/online-browser.cjs.
const assert=require('assert'),ok=n=>console.log('ok  '+n);let bye=async()=>{};
(async()=>{
const {call,shot,person,errs,uid,bye:end}=await require('./online-service.cjs')('olhist');bye=end;
const idle=p=>p.waitForFunction(()=>OL.open()&&!OL.busy,null,{timeout:180000}),ev=(p,f,x)=>p.evaluate(f,x),check=async p=>{await ev(p,()=>OL.check());await idle(p)};
const A=await person('Ann',{width:1440,height:860}),B=await person('Bo',{width:390,height:844}),ub=uid('Bo');
const same=async()=>{await check(A);await check(B);assert.ok(await ev(A,()=>olPack())===await ev(B,()=>olPack()),'devices see different leagues')};
await A.click('[data-a="olgo|new"]');await A.fill('#ol-name','Sunday League');await A.click('[data-a="olpick|5"]');await A.waitForSelector('.tplist');await A.click('[data-a=tpok]');await A.click('[data-a=olmake]');await idle(A);const code=(await ev(A,()=>OL.info.code)).trim(),id=await ev(A,()=>OL.id);
await call(ub,'league_join',{p_code:code,p_tid:9,p_who:'Bo'});await ev(B,id=>OL.enter(id),id);await idle(B);
const sim=async k=>{await ev(A,k=>OL.sim(k),k);await idle(A)};
for(let i=0;i<6;i++)await sim('week');await same();
const weeks=await ev(B,()=>[...new Set(Object.keys(L.polish.boxes).map(k=>+k.split(':')[0]))].sort((a,b)=>a-b));assert.deepEqual(weeks,[3,4,5,6]);assert.equal(await ev(B,()=>Object.keys(L.polish.lines).length),await ev(B,()=>Object.keys(L.polish.boxes).length)+0);ok('box scores of the last 4 weeks only');
// last week's games open their box score from the home page
for(const p of [A,B]){await ev(p,()=>ACT.oltab('home'));await shot(p,'h-home'+(p===B?'-phone':''));await p.click('[data-a^="ohscore|w6:"]');await p.waitForSelector('.lpcol');await shot(p,'h-box'+(p===B?'-phone':''))}ok('a box score from the home page');
// a game of this week that somebody has played, before the sim
await ev(A,()=>ACT.oltab('home'));await ev(A,()=>{const g=olWeek().find(g=>g.h===OL.tid||g.a===OL.tid),G=simOut(newGame(g.h,g.a,{po:false}));return OL.rpc('league_commish',{p_id:OL.id,p_do:{k:'score',slot:olSlot(g),sc:[24,10]},p_rev:OL.info.rev,p_move:OL.last})});await check(A);
await ev(A,()=>ACT.oltab('home'));await A.click('[data-a^="ohscore|w7:"]');await A.waitForSelector('.lphero');assert.ok(await ev(A,()=>/final/i.test($('.lphero').textContent)&&!!document.querySelector('.lpqs')),'played, not simmed');ok('a played game of this week shows as final');
// the new commissioner tools
const yes=async()=>{await A.waitForSelector('.cmsay');const say=await A.textContent('.cmsay');await A.click('[data-a=cmyes]');await A.waitForFunction(x=>L.clog?.[0]?.x.replace(/\u2060/g,'')===x.replace(/\u2060/g,''),say);await idle(A);await same();console.log('    '+say)};
const man=await ev(A,()=>roster(9).find(p=>!p.inj&&!p.rand).id),go=async k=>{await ev(A,()=>ACT.oltab('boss'));await ev(A,k=>ACT.cmgo(k),k)};
await go('home');await shot(A,'h-boss');await ev(A,i=>ACT.cmhurt(i),man);await shot(A,'h-hurt');await A.click('[data-a="cmhurtok|sus"]');await yes();assert.equal(await ev(B,i=>P(i).inj.w,man),2);
await go('home');await A.click('[data-a="cmhealall|-1"]');await yes();assert.ok(!await ev(B,i=>P(i).inj,man));
await ev(A,i=>ACT.cmedit(i),man);await A.fill('#cm-fn','Test');await A.fill('#cm-num','7');await A.click('[data-a=cmeditok]');await yes();assert.deepEqual(await ev(B,i=>[P(i).fn,P(i).num],man),['Test',7]);
await go('note');await A.fill('#cm-note','Trades are frozen until Friday');await A.click('[data-a=cmnoteok]');await yes();await go('market');await shot(A,'h-market');await A.click('[data-a="cmtrmk|1"]');await yes();await go('market');await A.click('[data-a="cmsgmk|1"]');await yes();
assert.ok(await ev(B,()=>/frozen/.test(olProblem(9,5,[roster(9)[0].id],[]))&&/frozen/.test(oeCan.sign(Object.values(L.pl).find(p=>p.tid===-1),9,1))));
await go('market');await A.click('[data-a="cmtrmk|2"]');await yes();await ev(B,()=>ACT.oltab('home'));assert.ok(await ev(B,()=>document.body.innerText.includes('Trades are frozen until Friday')));ok('suspend, heal everybody, edit, announce, freeze');
// the season to its end, then the history
await sim('week');await sim('playoffs');await sim('title');await same();
const h=await ev(B,()=>L.olh);assert.equal(h.ch.length,1);assert.ok(h.g.py&&h.s.py&&h.mt.Ann&&h.mt.Bo);assert.ok(await ev(B,()=>L.polish&&Object.keys(L.polish.boxes).every(k=>k[0]==='p')),'after the title game only the four playoff rounds are left');
for(const k of ['ch','h2h','rec']){await ev(B,k=>{ACT.oltab('hist');ACT.olhtab(k)},k);await shot(B,'h-hist-'+k);assert.ok(await ev(B,()=>document.documentElement.scrollWidth<=innerWidth),k+' too wide')}
assert.ok(await ev(B,()=>/best season/i.test(document.body.innerText)));ok('champions, head-to-head and records');
assert.deepEqual(errs,[]);console.log('PASS online league history and commissioner');await bye();
})().catch(async e=>{console.error(e);await bye().catch(()=>{});process.exit(1)});
