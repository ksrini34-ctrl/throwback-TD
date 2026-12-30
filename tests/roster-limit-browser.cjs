// Over the roster limit in a real browser: a franchise of your own, then an online league with two people and the real database functions.
// Run like tests/online-browser.cjs.
const assert=require('assert'),ok=n=>console.log('ok  '+n);let bye=async()=>{};
(async()=>{
const {shot,person,errs,browser,url,bye:end}=await require('./online-service.cjs')('roster');bye=end;
const idle=p=>p.waitForFunction(()=>OL.open()&&!OL.busy),check=async p=>{await p.evaluate(()=>OL.check());await idle(p)},toast=p=>p.textContent('#toast');
// 1. alone
{const c=await browser.newContext({viewport:{width:1200,height:850},serviceWorkers:'block'}),p=await c.newPage();p.on('pageerror',e=>errs.push(''+e));await p.goto(url);
 await p.evaluate(()=>{slot=freeSlot();createLeague(5,1,1);L.mode='franchise';for(const x of Object.values(L.pl))if(x.con)x.con.sal=1;save();openGame();closeModal();const a=roster(5).filter(p=>p.pos!=='QB').sort((a,b)=>playerValue(b)-playerValue(a))[0].id;
  for(const x of L.teams){if(x.id===5)continue;const all=roster(x.id).filter(p=>!['QB','K'].includes(p.pos)).sort((a,b)=>playerValue(a)-playerValue(b)).map(p=>p.id);
   for(let n=3;n<10;n++){const b=all.slice(0,n);if(tradeEval(x.id,[a],b).ratio>=1&&!tradeProblem(x.id,[a],b)&&overSoon(5,[a],b)){UI.tr={tid:x.id,mine:[a],theirs:b};break}}if(UI.tr?.theirs.length)break}
  UI.sub.ts='';ACT.view('trade')});
 assert.match(await p.textContent('#app'),/You would be \d over the roster limit/);await shot(p,'limit-1-table');await p.evaluate(()=>ACT.trgo());assert.match(await toast(p),/over the roster limit/);await p.evaluate(()=>{closeModal();ACT.view('home')});await shot(p,'limit-2-home');
 await p.evaluate(()=>ACT.startSeason());assert.equal(await p.evaluate(()=>L.phase),'pre');assert.match(await toast(p),/limit is 5\. Cut or trade/);await p.evaluate(()=>ACT.ros('Reserve'));await shot(p,'limit-3-roster');
 await p.evaluate(()=>{while(overBy(5))ACT.docut(roster(5).filter(p=>p.res)[0].id);ACT.startSeason()});assert.equal(await p.evaluate(()=>L.phase),'reg');ok('alone: trade over the limit, no game until the cuts are made');await c.close()}
// 2. online
const A=await person('Ann'),B=await person('Bo');await A.click('[data-a="olgo|new"]');await A.fill('#ol-name','Sunday');await A.click('[data-a="olpick|5"]');await A.click('[data-a=tpok]');await A.click('[data-a=olmake]');await idle(A);const code=(await A.textContent('.ol-code')).trim();
await B.click('[data-a="olgo|join"]');await B.fill('#ol-code',code);await B.keyboard.press('Enter');await B.waitForSelector('[data-a^="olpick|"]');await B.click('[data-a="olpick|9"]');await B.click('[data-a=tpok]');await idle(B);await check(A);
// Bo gets the cheapest five of Ann's bench players for picks and one player
await B.evaluate(()=>{const cheap=t=>roster(t).filter(p=>!['QB','K'].includes(p.pos)).sort((a,b)=>a.con.sal-b.con.sal),get=[],give=cheap(9).filter(p=>p.res).slice(0,1).map(p=>p.id);for(const p of cheap(5))if(get.length<6&&!olProblem(9,5,give,[...get,p.id]))get.push(p.id);olUI().tr={tid:5,give,get,side:'get',pos:'All',q:''};ACT.oltab('trades')});
await shot(B,'limit-4-online-table');assert.match(await B.textContent('#app'),/over the roster limit/);await B.click('[data-a=olsend]');await B.waitForFunction(()=>/Offer sent/.test($('#toast').textContent));await idle(B);await check(A);await A.evaluate(()=>ACT.oltab('trades'));await A.click('[data-a^="olyes|"]');await A.waitForFunction(()=>!OL.busy&&L.olog.length===1);
await check(B);const n=await B.evaluate(()=>overBy(9));assert.ok(n>=2,'over by '+n);await B.evaluate(()=>ACT.oltab('home'));await shot(B,'limit-5-online-home');await A.evaluate(()=>ACT.oltab('home'));assert.match(await A.textContent('#app'),/Bo is over the roster limit/);await shot(A,'limit-6-commissioner');
await B.click('[data-a=lvplay]');assert.match(await toast(B),/over the roster limit/);assert.equal(await B.evaluate(()=>LV.id+olUI().page),'team');await shot(B,'limit-7-online-roster');
assert.equal(await A.evaluate(()=>olPack()),await B.evaluate(()=>olPack()));ok('online: over the limit by a trade, own game blocked, both devices agree');
await A.evaluate(()=>ACT.olsim('week'));await A.waitForFunction(()=>L?.week===2&&!OL.busy,null,{timeout:60000});await check(B);assert.equal(await B.evaluate(()=>overBy(9)),0);assert.ok(await B.evaluate(()=>L.news.some(n=>/so the computer releases/.test(n.x))));ok('the commissioner sims anyway and the computer cuts the rest');
assert.deepEqual(errs,[]);console.log('PASS roster limit in the browser');await bye();
})().catch(async e=>{console.error(e);await bye().catch(()=>{});process.exit(1)});
