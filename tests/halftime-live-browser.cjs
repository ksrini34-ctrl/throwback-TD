// Real browsers: halftime in a live game between two people. Both choose, the changes of the side without the ball reach the other device, and it starts by itself.
// Run: PG=postgres://postgres@localhost:5432/postgres CHROMIUM_PATH=... NODE_PATH=<playwright, pg and ws> node tests/halftime-live-browser.cjs
const assert=require('assert');
(async()=>{const {shot,person,bye}=await require('./online-service.cjs')('half');
const D=await person('Di'),E=await person('Ed',{width:390,height:844}),menu=async p=>{await p.evaluate(()=>{ACT.v2hub?.();ACT.c271league('nfl')});await p.click('[data-a="v2mode|exhibition"]')};
await menu(D);await D.click('[data-a=lvonline]');await D.click('[data-a="lvgo|exnew"]');await D.click('[data-a="lvset|q|120"]');await D.click('[data-a="olpick|3"]');await D.click('[data-a=lvhost]');await D.waitForSelector('.ol-code');const xc=(await D.textContent('.ol-code')).trim();
await menu(E);await E.click('[data-a=lvonline]');await E.click('[data-a="lvgo|excode"]');await E.fill('#ol-code',xc);await E.click('[data-a=lvfind]');await E.waitForSelector('[data-a=lvjoin]');await E.click('[data-a="olpick|8"]');await E.click('[data-a=lvjoin]');
await Promise.all([D,E].map(p=>p.waitForFunction(()=>LV.on&&LV.seq>0&&LV.joined,null,{timeout:20000})));
const first=await D.evaluate(()=>LV.watching)?E:D;await first.evaluate(()=>{clearTimeout(Game.tm);F.st='idle';F.ents=[];const G=Game.G;while(G.q<3)simStep(G);Game.next()});
await Promise.all([D,E].map(p=>p.waitForSelector('#panel .hta')));const watch=await D.evaluate(()=>LV.watching),[P,W]=watch?[E,D]:[D,E];assert.equal(await W.evaluate(()=>LV.watching),true);assert.equal(await W.locator('#panel [data-a=half]').count(),0);
await W.click('#panel [data-a="htset|def|rush"]');await W.click('#panel [data-a="htset|atk|deep"]');await P.click('#panel [data-a="htset|prot|max"]');await new Promise(r=>setTimeout(r,800));await shot(P,'half-p');await shot(W,'half-w');
const a=await P.evaluate(()=>Game.G.adj);console.log(JSON.stringify(a));const w=await W.evaluate(()=>LV.seat);assert.equal(a[w].def,'rush');assert.equal(a[w].atk,'deep');assert.equal(a[1-w].prot,'max');
console.log(await P.textContent('#panel [data-a=half] small'));await P.waitForFunction(()=>!Game.G.ht,null,{timeout:45000});// nobody presses it
await W.waitForFunction(()=>!Game.G.ht&&Game.G.adj,null,{timeout:15000});assert.deepEqual(await W.evaluate(()=>Game.G.adj),a);await W.waitForFunction(()=>!document.querySelector('#panel .hta')&&F.ents.length>10,null,{timeout:20000});console.log('PASS live halftime');await bye();process.exit(0)})().catch(e=>{console.error(e);process.exit(1)});
