// Real browsers: the chat during a live game. Messages lie in the top right for everybody; whoever watches types through the bubble in the bottom right.
// Run like tests/watch-browser.cjs (PG, CHROMIUM_PATH, NODE_PATH; SHOTS=dir saves pictures).
const assert=require('assert'),nap=ms=>new Promise(r=>setTimeout(r,ms)),ok=n=>console.log('ok  '+n);let bye=async()=>{};
(async()=>{const {shot,person,errs,bye:end}=await require('./online-service.cjs')('gamechat');bye=end;
const idle=p=>p.waitForFunction(()=>OL.open()&&!OL.busy),check=async p=>{await p.evaluate(()=>OL.check());await idle(p)};
const A=await person('Ann'),B=await person('Bo'),C=await person('Cy',{width:844,height:390});
await A.click('[data-a="olgo|new"]');await A.fill('#ol-name','Watch league');await A.click('[data-a="olpick|5"]');await A.click('[data-a=tpok]');await A.click('[data-a=olmake]');await idle(A);const code=(await A.textContent('.ol-code')).trim(),bo=await A.evaluate(()=>{const g=L.sched[1].find(g=>g.h===5||g.a===5);return g.h===5?g.a:g.h}),cy=[20,21,22].find(t=>t!==bo);
for(const [p,t] of [[B,bo],[C,cy]]){await p.click('[data-a="olgo|join"]');await p.fill('#ol-code',code);await p.click('[data-a=olfind]');await p.waitForSelector('[data-a^="olpick|"]');await p.click(`[data-a="olpick|${t}"]`);await p.click('[data-a=tpok]');await idle(p)}await check(A);
await A.evaluate(()=>{ACT.oltab('set');ACT.ohset('league')});await A.click('[data-a="lvrule|q|120"]');await idle(A);await A.evaluate(()=>ACT.oltab('home'));for(const p of [B,C])await check(p);
await A.click('[data-a=lvplay]');await check(B);await B.click('[data-a=lvplay]');await Promise.all([A,B].map(p=>p.waitForFunction(()=>LV.on&&LV.seq>0&&LV.joined,null,{timeout:20000})));await C.waitForFunction(()=>OL.at&&!OL.busy);await check(C);
await C.click('[data-a^="lvwatch|"]');await C.waitForFunction(()=>LV.on&&LV.fan&&LV.joined,null,{timeout:20000});await nap(1500);
const W=await A.evaluate(()=>LV.watching)?A:B,P=W===A?B:A,sees=(p,t)=>p.waitForFunction(t=>document.querySelector('#icfeed')?.textContent.includes(t),t,{timeout:9000});
assert.equal(await P.locator('#icbox').isVisible(),false);for(const p of [W,C])assert.equal(await p.locator('#icbox .icopen').isVisible(),true);ok('only the people watching get the bubble');
const to=await P.evaluate(()=>Game.G.to.join());await C.click('#icbox .icopen');await C.keyboard.type('what a throw to the tight end');assert.equal(await C.inputValue('#icbox input'),'what a throw to the tight end');await C.keyboard.press('Enter');
await W.click('#icbox .icopen');await W.keyboard.type('we will stop you this time');await shot(W,'chat-typing');await W.keyboard.press('Enter');for(const p of [W,P,C])for(const t of ['what a throw to the tight end','we will stop you this time'])await sees(p,t);ok('spaces work, and everybody sees the messages');
assert.equal(await P.evaluate(()=>Game.G.to.join()),to);await C.keyboard.press('Escape');assert.equal(await C.locator('#icbox input').isVisible(),false);assert.equal(await C.evaluate(()=>$('#modal').hidden),true);ok('typing never reaches the game');
for(const p of [W,P,C])assert.equal(await p.evaluate(()=>{const r=$('#icfeed').getBoundingClientRect();return r.right>innerWidth*.9&&r.top<innerHeight*.35&&r.bottom<innerHeight*.75&&getComputedStyle($('#icfeed')).pointerEvents==='none'}),true);
await shot(P,'chat-player');await shot(W,'chat-defense');await shot(C,'chat-phone');
await P.evaluate(()=>LV.exit());await nap(1500);assert.equal(await P.evaluate(()=>!!document.querySelector('#icbox,#icfeed')),false);ok('gone after leaving the game');
assert.deepEqual(errs,[]);console.log('PASS game chat');await bye();process.exit(0)})().catch(async e=>{console.error(e);await bye().catch(()=>{});process.exit(1)});
