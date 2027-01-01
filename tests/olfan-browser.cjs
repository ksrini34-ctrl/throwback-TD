// A fantasy draft in an online league: the commissioner on a computer, a friend on a phone, a third one who joins in the middle.
// Run it like tests/online-browser.cjs.
const assert=require('assert'),ok=n=>console.log('ok  '+n);let bye=async()=>{};
(async()=>{
const {pool,call,refused,shot,person,errs,uid,bye:end}=await require('./online-service.cjs')('olfan');bye=end;
const idle=p=>p.waitForFunction(()=>OL.open()&&!OL.busy,null,{timeout:60000}),ev=(p,f,x)=>p.evaluate(f,x),check=async p=>{await ev(p,()=>OL.check());await idle(p)},tap=async(p,a)=>{await p.click(`[data-a="${a}"]`);await idle(p)};
const same=async(...ps)=>{for(const p of ps)await check(p);const a=await Promise.all(ps.map(p=>ev(p,()=>olPack())));for(const x of a.slice(1))assert.ok(x===a[0],'devices see different leagues')},fits=async p=>assert.ok(await ev(p,()=>document.documentElement.scrollWidth<=innerWidth),'too wide');
const [A,B,C]=[await person('Ann'),await person('Bo',{width:844,height:390},{screen:{width:390,height:844},isMobile:true,hasTouch:true,deviceScaleFactor:1.5}),await person('Cy',{width:1200,height:850})],ub=uid('Bo');
// 1. the league is made with a fantasy draft, the code comes first
await A.click('[data-a="olgo|new"]');await A.fill('#ol-name','Draft Night');await A.click('[data-a="olfan|1"]');await shot(A,'fan-create');await A.click('[data-a="olpick|5"]');await A.click('[data-a=tpok]');await A.click('[data-a=olmake]');await idle(A);
const code=(await A.textContent('.ol-code')).trim(),id=await ev(A,()=>OL.id);assert.ok(code.length>5&&await ev(A,()=>olfOn()&&!olfLive()));assert.equal(await ev(A,()=>roster(5).length),0);
const join=async(p,t,shotAs)=>{await p.click('[data-a="olgo|join"]');await p.fill('#ol-code',code);await p.click('[data-a=olfind]');await p.waitForSelector(`[data-a="olpick|${t}"]`);await p.waitForFunction(()=>UI.ol.look!==undefined);await p.click(`[data-a="olpick|${t}"]`);if(shotAs)await shot(p,shotAs);await p.click('[data-a=tpok]');await idle(p)};
await join(B,9);await check(A);ok('code first, a friend picks a team');
// 2. the order: shuffled, then by hand
const was=await ev(A,()=>L.fd.order.join());await tap(A,'olfshuf');assert.notEqual(await ev(A,()=>L.fd.order.join()),was);await A.click('[data-a="olford|1"]');await A.selectOption('.olfat[data-t="9"]',{value:'0'});await A.selectOption('.olfat[data-t="5"]',{value:'1'});await A.click('[data-a="olfmv|5|1"]');await shot(A,'fan-order');await tap(A,'olfordok');
{const o=await ev(A,()=>L.fd.order.join());assert.ok(/^9,\d+,5,/.test(o),o)}await check(B);await shot(A,'fan-lobby');await shot(B,'fan-lobby-phone');await fits(A);await fits(B);assert.equal(await B.$('[data-a=olfstart]'),null);
const send=(u,d,p=B)=>ev(p,()=>[OL.info.rev,OL.last]).then(([r,m])=>call(u,'league_fan',{p_id:id,p_do:d,p_rev:r,p_move:m}));await refused(send(ub,{k:'start'}),/commish_only/);await refused(send(ub,{k:'auto',tid:5,on:1}),/commish_only/);await refused(send(ub,{k:'gone',tid:5}),/bad_gm/);
await ev(A,()=>OL.sim('week'));assert.equal(await ev(A,()=>L.phase),'pre');ok('shuffle, order by hand, only the commissioner starts');
// 3. the draft
await A.click('[data-a=olfstart]');await tap(A,'olfgo');await B.waitForFunction(()=>olfUp()&&!OL.busy,null,{timeout:15000});await shot(B,'fan-up-phone');await shot(A,'fan-wait');assert.equal(await A.$('#fdlist [data-a^="fdpick|"]'),null);
const pid=await ev(B,()=>+document.querySelector('#fdlist [data-a^="fdpick|"]').dataset.a.split('|')[1]);await tap(B,'fdpick|'+pid);await A.waitForFunction(()=>olfUp()&&!OL.busy,null,{timeout:15000});assert.equal(await ev(A,p=>P(p).tid,pid),9);await shot(A,'fan-up');await tap(A,'olfbest');await same(A,B);ok('picks show up for everybody, computer teams pick at once');
// the clock: the service time is moved back, so the other device sees that it ran out
const at=await ev(A,()=>[L.fd.i,fdTeam(L.fd.i)]);const late=at[1]===5?B:A;for(const p of [A,B])await ev(p,()=>{L.fd.at-=70000});await late.waitForFunction(i=>!L.fd||L.fd.i!==i||OLF.seen['skip'+OL.id+i],at[0],{timeout:20000});ok('a device asks for the pick when the time is up');
await pool.query('delete from league_moves where get->\'do\'->>\'k\'=\'skip\'');for(const p of [A,B])await ev(p,()=>OL.pull(OL.id,true).then(()=>olDraw()));await same(A,B);
await pool.query("update league_moves set get=jsonb_set(get,'{at}',to_jsonb((get->>'at')::bigint-90000))");for(const p of [A,B])await ev(p,()=>OL.pull(OL.id,true).then(()=>olDraw()));await late.waitForFunction(i=>L.fd.i>i&&!OL.busy,at[0],{timeout:20000});await same(A,B);assert.equal(await ev(A,t=>L.fd.miss[t],at[1]),1);ok('the computer picks for somebody who is late');
// 4. auto-draft, and somebody who joins in the middle
await tap(B,'olfauto|1');for(let n=0;n<8;n++){await A.waitForFunction(()=>olfUp()&&!OL.busy,null,{timeout:15000});await tap(A,'olfbest')}
const had=await ev(A,()=>roster(20).length);assert.ok(had>=7);await join(C,20,'fan-join-late');await C.waitForFunction(()=>L.fd.on[20]===1,null,{timeout:15000});await check(A);assert.ok(await ev(A,h=>roster(20).length>=h,had));
await tap(A,'olfauto|1');await C.waitForFunction(()=>olfUp()&&!OL.busy,null,{timeout:15000});await shot(C,'fan-late-up');await tap(C,'olfbest');assert.equal(await ev(C,()=>roster(20).length),had+1);await same(A,B,C);ok('auto-draft on, a late one takes over a team with its players and picks');
await tap(B,'olfauto|0');await check(A);await tap(A,'olfpause|1');await check(C);assert.equal(await ev(C,()=>olfUp()),false);await shot(A,'fan-paused');await tap(A,'olfpause|0');
// commissioner tools: choose a player, more time, swap, take a pick back, start over
await check(A);await tap(A,'olfauto|0');for(let n=0;n<6;n++){await same(A,B,C);if(await ev(A,()=>olfUp()))break;for(const p of [B,C])if(await ev(p,()=>olfUp()))await tap(p,'olfbest')}await A.click('[data-a=olfboss]');await shot(A,'fan-commish');
{const i=await ev(A,()=>L.fd.i),at=await ev(A,()=>L.fd.at);await tap(A,'olftime|60');assert.equal(await ev(A,()=>L.fd.at),at+60000);await tap(A,'olfchoose');const gp=await ev(A,()=>+document.querySelector('#fdlist [data-a^="fdpick|"]:last-of-type').dataset.a.split('|')[1]),t=await ev(A,()=>fdTeam(L.fd.i));await tap(A,'fdpick|'+gp);assert.equal(await ev(A,p=>P(p).tid,gp),t);assert.ok(await ev(A,i=>L.fd.i>i,i));await same(A,B,C)}
ok('more time, and a player chosen for somebody');
{await A.waitForFunction(()=>!OL.busy);const [a,b]=await ev(A,()=>{const a=L.fd.i+40;let b=a+1;while(fdTeam(b)===fdTeam(a))b++;return[a,b]}),was=await ev(A,([a,b])=>[fdTeam(a),fdTeam(b)],[a,b]);await A.selectOption('#fdswa',String(a));await A.selectOption('#fdswb',String(b));await tap(A,'olfswap');assert.deepEqual(await ev(A,([a,b])=>[fdTeam(a),fdTeam(b)],[a,b]),[was[1],was[0]]);await same(A,B,C)}
ok('two picks swapped');
{const i=await ev(A,()=>L.fd.i);await A.click('[data-a=olfundo]');await tap(A,'olfundogo');assert.ok(await ev(A,i=>L.fd.i<i&&L.fd.stop===1&&L.fd.on[fdTeam(L.fd.i)]>0,i));assert.equal(await ev(A,()=>L.fd.log.length===L.fd.i&&Object.values(L.pl).filter(p=>p.tid>=0).length===L.fd.i),true);await same(A,B,C)}
ok('a pick taken back, draft paused');
await A.click('[data-a=olfrestart]');await tap(A,'olfrestartgo');assert.ok(await ev(A,()=>!L.fd.st&&L.fd.i===0&&Object.values(L.pl).every(p=>p.tid<0)));await same(A,B,C);await refused(send(ub,{k:'undo'},B).then(()=>call(ub,'league_fan_boss',{p_id:id,p_do:{k:'undo'},p_rev:1,p_move:1})),/commish_only|bad_gm/);
await A.click('[data-a=olfstart]');await tap(A,'olfgo');await A.waitForFunction(()=>olfLive()&&!OL.busy,null,{timeout:20000});await same(A,B,C);ok('start over, and start again');
// queue and draft board
await check(B);await B.click('#fdlist .fd-star >> nth=1');await ev(B,()=>ACT.fdtab('grid'));await shot(B,'fan-grid-phone');await ev(B,()=>ACT.fdtab('rank'));await shot(B,'fan-rank-phone');await fits(B);await ev(B,()=>ACT.fdtab('players'));await shot(B,'fan-room-phone');await fits(B);
// 5. the end, a fresh save, the season
await A.click('[data-a=olfend]');await tap(A,'olfendgo');await A.waitForFunction(()=>!L.fd&&L.olfd?.sv&&!OL.busy,null,{timeout:20000});await same(A,B,C);assert.equal(+(await pool.query('select count(*) from league_moves')).rows[0].count,0);assert.equal((await pool.query("select meta ? 'fd' as x from leagues")).rows[0].x,false);await refused(send(ub,{k:'end'}),/bad_gm|commish_only/);
await shot(A,'fan-home-after');await A.click('[data-a="oltab|fan"]');await shot(A,'fan-results');await A.click('[data-a="fdtab|picks"]');await A.selectOption('#fdround','3');await ev(B,()=>ACT.oltab('fan'));await shot(B,'fan-results-phone');await fits(A);await fits(B);
await ev(A,async()=>{await OL.sim('week')});await idle(A);await same(A,B,C);assert.equal(await ev(B,()=>L.week),2);ok('the draft ends in one save for everybody and week 1 is played');
assert.deepEqual(errs,[]);console.log('PASS online fantasy draft');await bye();
})().catch(async e=>{console.error(e);await bye().catch(()=>{});process.exit(1)});
