// Real browser: reload in the middle of a game, full storage, a damaged save, two tabs, and opening offline.
// Run: node tests/reliability-browser.cjs   (needs playwright; CHROMIUM_PATH picks the browser)
const {chromium}=require('playwright'),http=require('http'),fs=require('fs'),path=require('path'),assert=require('assert'),root=path.resolve(__dirname,'..');
const TYPES={html:'text/html',js:'text/javascript',css:'text/css',png:'image/png',woff2:'font/woff2',webmanifest:'application/json'};
(async()=>{
const srv=http.createServer((q,r)=>{let p=path.normalize(q.url.split('?')[0]);if(p==='/')p='/index.html';fs.readFile(path.join(root,p),(e,b)=>{r.writeHead(e?404:200,{'content-type':TYPES[p.split('.').pop()]||'text/plain'});r.end(e?'':b)})});await new Promise(k=>srv.listen(0,'127.0.0.1',k));
const url='http://localhost:'+srv.address().port+'/',browser=await chromium.launch({...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{}),args:['--no-sandbox']}),ctx=await browser.newContext({viewport:{width:1200,height:800}}),errs=[];
const open=async()=>{const p=await ctx.newPage();p.setDefaultTimeout(10000);p.on('pageerror',e=>errs.push(String(e)));await p.goto(url);return p},page=await open();
// a game left halfway comes back at the same play
await page.evaluate(()=>{slot=freeSlot();createLeague(5,1,1);L.mode='franchise';preseasonStories();kickoffSeason();L.seen=20;save();const g=myGame();Game.start(g);UI.onClose=null;clearTimeout(Game.tm);F.stop();closeModal();const G=Game.G;for(let i=0;i<40;i++)simStep(G);Game.start(g,G);Game.keep()});
const at=()=>page.evaluate(()=>JSON.stringify([L.live.q,Math.round(L.live.t),L.live.sc,L.live.plays])),before=await at();await page.reload();await page.locator('[data-a^="load|"]').first().click();await page.locator('[data-a=simrest]').waitFor();assert.equal(await at(),before,'game position after reload');
await page.click('[data-a=simrest]');await page.waitForFunction(()=>L.week===2&&!L.live);
// storage full: the game says so, the last good save stays, and saving works again once there is room
const full=await page.evaluate(()=>{UI.onClose=null;closeModal();save();const good=localStorage.getItem(slot);let n=0;for(const size of [100000,1000])try{for(;;)localStorage.setItem('fill'+n++,'x'.repeat(size))}catch{}L.news.push(...Array.from({length:500},()=>({x:Math.random().toString(36).repeat(4)})));const ok=save(),kept=localStorage.getItem(slot)===good,warned=!$('#warn').hidden;for(const k of Object.keys(localStorage))if(k.startsWith('fill'))localStorage.removeItem(k);return {ok,kept,warned,again:save(),clear:$('#warn').hidden}});
assert.deepEqual(full,{ok:false,kept:true,warned:true,again:true,clear:true});
// a damaged save offers the checkpoint and repairs itself in the same slot
await page.waitForTimeout(400);await page.evaluate(()=>{localStorage.setItem(slot,localStorage.getItem(slot).slice(0,40000));Safe.left()});await page.reload();await page.locator('[data-a^="load|"]').first().click();await page.locator('[data-a^="r23repair|"]').click();await page.waitForFunction(()=>L);
assert.deepEqual(await page.evaluate(()=>{r23Validate(localStorage.getItem(slot));return [slot,saves().length]}),['rb2-save',1],'repaired in place');
// two tabs: the one touched last plays, the other waits
const two=await open();await two.evaluate(()=>{ACT.load(SAVE_KEY);UI.onClose=null;closeModal()});await two.mouse.click(4,4);await page.locator('[data-a=playhere]').waitFor();await two.evaluate(()=>{L.set.crowd=0;save()});await page.click('[data-a=playhere]');await page.waitForFunction(()=>L.set.crowd===0&&!Web.off);await two.close();
// without a connection
await page.evaluate(async()=>{await navigator.serviceWorker.register('sw.js');await navigator.serviceWorker.ready});await page.waitForFunction(async()=>(await caches.keys()).length&&(await (await caches.open((await caches.keys())[0])).keys()).length>80);await page.reload();await ctx.setOffline(true);await page.reload();assert.equal(await page.evaluate(()=>saves().length),1,'opens offline with its saves');
assert.deepEqual(errs,[]);console.log('PASS reload mid-game, full storage, damaged save repair, two tabs, offline');await browser.close();srv.close();
})().catch(e=>{console.error(e);process.exit(1)});
