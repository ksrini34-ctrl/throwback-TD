// A played game of this week is taken back by the commissioner: both devices show it unplayed and the log has no line. Run like olboss-browser.
const assert=require('assert');let bye=async()=>{};
(async()=>{
const {call,refused,person,errs,uid,bye:end}=await require('./online-service.cjs')('redo');bye=end;
const idle=p=>p.waitForFunction(()=>OL.open()&&!OL.busy,null,{timeout:120000}),ev=(p,f,x)=>p.evaluate(f,x),check=async p=>{await ev(p,()=>OL.check());await idle(p)};
const A=await person('Ann',{width:1440,height:860}),B=await person('Bo',{width:390,height:844}),ub=uid('Bo');
await A.click('[data-a="olgo|new"]');await A.fill('#ol-name','Sunday League');await A.click('[data-a="olpick|5"]');await A.waitForSelector('.tplist');await A.click('[data-a=tpok]');await A.click('[data-a=olmake]');await idle(A);
const code=(await ev(A,()=>OL.info.code)).trim(),id=await ev(A,()=>OL.id);
await call(ub,'league_join',{p_code:code,p_tid:9,p_who:'Bo'});await ev(B,id=>OL.enter(id),id);await idle(B);await ev(A,async()=>{await OL.sim('week')});await idle(A);await check(B);
// Bo plays this week's game
const [h,a,slot]=await ev(B,()=>{const g=olMine();return[g.h,g.a,olSlot(g)]}),game='11111111-1111-4111-8111-111111111111';
await call(ub,'live_open',{p_id:game,p_league:id,p_rev:await ev(B,()=>OL.info.rev),p_slot:slot,p_home:h,p_away:a});
const tot={n:1,p:100,r:50,sk:0,to:0};await call(ub,'live_put',{p_id:game,p_seq:1,p_turn:h===9?0:1,p_state:'eHg=',p_brief:{},p_setup:'eHg=',p_result:{sc:[21,7],q:4,line:[[7,7,7,0],[7,0,0,0]],tot:[tot,tot],box:{},hurt:[]}});
await check(A);await check(B);assert.ok(await ev(B,s=>!!L.olres?.[s],slot),'the game was not counted');
await refused(call(ub,'league_redo',{p_id:id,p_slot:slot,p_rev:await ev(B,()=>OL.info.rev),p_move:await ev(B,()=>OL.last)}),/commish_only/);
await ev(A,()=>ACT.oltab('home'));await A.click('[data-a="oltab|boss"]');await A.click('[data-a="cmgo|games"]');await A.click(`[data-a="cmredo|${slot}"]`);await A.click('[data-a=cmredook]');await A.waitForFunction(s=>!OL.busy&&!L.olres?.[s],slot);
await check(B);for(const p of [A,B])assert.deepEqual(await ev(p,s=>[!!L.olres?.[s],(L.clog||[]).length,OL.info.games.length],slot),[false,0,0]);
assert.ok(await ev(A,()=>olPack())===await ev(B,()=>olPack()),'devices see different leagues');
assert.equal((await call(ub,'live_open',{p_id:'22222222-2222-4222-8222-222222222222',p_league:id,p_rev:await ev(B,()=>OL.info.rev),p_slot:slot,p_home:h,p_away:a})).ok,true);
assert.deepEqual(errs,[]);console.log('PASS redo a game');await bye();
})().catch(async e=>{console.error(e);await bye().catch(()=>{});process.exit(1)});
