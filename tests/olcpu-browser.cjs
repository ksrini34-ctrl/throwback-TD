// Handing your team to the computer in a game between two people (js/olcpu.js). Run like tests/live-browser.cjs.
const assert=require('assert'),ok=n=>console.log('ok  '+n);let bye=async()=>{};const nap=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{
const {call,refused,person,shot,errs,uid,bye:end}=await require('./online-service.cjs')('olcpu');bye=end;
const idle=p=>p.waitForFunction(()=>OL.open()&&!OL.busy),check=async p=>{await p.evaluate(()=>OL.check());await idle(p)},has=(p,a)=>p.evaluate(a=>!!document.querySelector(`[data-a="${a}"]`),a);
const A=await person('Ann'),B=await person('Bo'),C=await person('Cy');
await A.click('[data-a="olgo|new"]');await A.fill('#ol-name','Computer league');await A.click('[data-a="olpick|5"]');await A.click('[data-a=tpok]');await A.click('[data-a=olmake]');await idle(A);const code=(await A.textContent('.ol-code')).trim(),bo=await A.evaluate(()=>{const g=L.sched[1].find(g=>g.h===5||g.a===5);return g.h===5?g.a:g.h}),cy=[20,21,22].find(t=>t!==bo);
for(const [p,t] of [[B,bo],[C,cy]]){await p.click('[data-a="olgo|join"]');await p.fill('#ol-code',code);await p.click('[data-a=olfind]');await p.waitForSelector('[data-a^="olpick|"]');await p.click(`[data-a="olpick|${t}"]`);await p.click('[data-a=tpok]');await idle(p)}for(const p of [A,B,C])await check(p);
const set=async(p,t,on)=>{await p.click(`[data-a="cuset|${t}|${on}"]`);await nap(200);await idle(p)};
// Bo hands his team over, takes it back, hands it over again
assert.equal(await has(C,`cuset|${cy}|1`),false);await shot(B,'cpu-before');await set(B,bo,1);assert.ok(await has(B,`cuset|${bo}|0`));assert.equal(await has(B,'lvplay'),false);await shot(B,'cpu-mine');await set(B,bo,0);assert.ok(await has(B,'lvplay'));ok('a manager hands the team over and takes it back');
// somebody else may not, the commissioner may, and it is in the log
const args=await C.evaluate(t=>({p_id:OL.id,p_slot:olSlot(olWeek().find(g=>g.h===t||g.a===t)),p_tid:t,p_on:true,p_rev:OL.info.rev,p_move:OL.last}),bo);await refused(call(uid('Cy'),'league_cpu_side',args),/commish_only/);
await check(A);await A.evaluate(()=>{ACT.oltab('boss');ACT.cmgo('cpu')});await shot(A,'cpu-boss');await set(A,bo,1);assert.match(await A.evaluate(()=>L.clog[0].x),/The computer runs/);await shot(A,'cpu-boss-on');await check(B);assert.ok(await has(B,`cuset|${bo}|0`));ok('the commissioner does it for somebody else, with a line in the log');
// Ann waits for Bo first, then Bo hands over while she waits: her game starts against the computer
await set(A,bo,0);await A.evaluate(()=>ACT.oltab('home'));await A.click('[data-a=lvplay]');await A.waitForSelector('.lv-dot');await nap(800);assert.equal(await A.evaluate(()=>LV.on),false);await check(B);await set(B,bo,1);
await A.waitForFunction(()=>LV.on&&LV.seq>0,null,{timeout:20000});assert.equal(await A.evaluate(()=>LV.live||LV.watching),false);await shot(A,'cpu-game');ok('the one who was waiting plays against the computer');
await refused(call(uid('Bo'),'league_cpu_side',{...args,p_on:false,...await B.evaluate(()=>({p_rev:OL.info.rev,p_move:OL.last}))}),/cpu_late/);
// played to the end, the result counts for both
await A.evaluate(()=>{const up=F.update;F.update=function(dt){for(let i=0;i<8&&LV.on&&F.on;i++)up.call(this,dt)};const G=Game.G;G.q=4;G.t=20;G.sc=[21,10];Game.act.simrest()});await nap(500);await A.evaluate(()=>{if(!LV.ended&&!LV.over&&Game.G.over)Game.end()});await A.waitForFunction(()=>LV.ended,null,{timeout:60000});await A.evaluate(()=>closeModal());await idle(A);await check(A);await check(B);
for(const p of [A,B])assert.equal(await p.evaluate(()=>Object.keys(L.olres||{}).length),1);await A.evaluate(()=>OL.sim('week'));await idle(A);await check(B);assert.equal(await B.evaluate(()=>!OL.info.meta.cpu&&L.teams[OL.tid].w+L.teams[OL.tid].l+(L.teams[OL.tid].t||0)),1);ok('the result is in the standings for both, and the week after everybody has their team back');
assert.deepEqual(errs||[],[]);
})().then(()=>bye(),async e=>{console.error(e);await bye();process.exit(1)});
