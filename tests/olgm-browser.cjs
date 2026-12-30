// Your own offseason in an online league: two people in one league, one on a phone. New contracts, secret offers, a draft with a clock.
// Run it like tests/online-browser.cjs.
const assert=require('assert'),ok=n=>console.log('ok  '+n);let bye=async()=>{};
(async()=>{
const {pool,call,refused,shot,person,errs,uid,bye:end}=await require('./online-service.cjs')('olgm');bye=end;
const idle=p=>p.waitForFunction(()=>OL.open()&&!OL.busy,null,{timeout:120000}),check=async p=>{await p.evaluate(()=>OL.check());await idle(p)},ev=(p,f,x)=>p.evaluate(f,x);
const same=async(...ps)=>{const a=await Promise.all(ps.map(p=>ev(p,()=>olPack())));for(const x of a.slice(1))assert.ok(x===a[0],'devices see different leagues')},fits=async p=>assert.ok(await ev(p,()=>document.documentElement.scrollWidth<=innerWidth),'too wide');
const sim=async k=>{await ev(A,async k=>{await OL.sim(k)},k);await idle(A);await check(B)},stage=()=>ev(A,()=>L.stage),tap=async(p,a)=>{await p.click(`[data-a="${a}"]`);await idle(p)};
const A=await person('Ann'),B=await person('Bo',{width:390,height:844}),ub=uid('Bo');
await A.click('[data-a="olgo|new"]');await A.fill('#ol-name','Draft League');await A.click('[data-a="olpick|5"]');await A.click('[data-a=tpok]');await A.click('[data-a=olmake]');await idle(A);const code=(await A.textContent('.ol-code')).trim(),id=await ev(A,()=>OL.id);
await call(ub,'league_join',{p_code:code,p_tid:9,p_who:'Bo'});await ev(B,id=>OL.enter(id),id);await idle(B);
await sim('playoffs');await sim('title');assert.equal(await stage(),'review');for(let n=0;n<9&&await stage()!=='resign';n++)await sim('stage');assert.equal(await stage(),'resign');
// 1. taking over and a new contract
await ev(A,()=>ACT.oltab('home'));await tap(A,'oghand|1');await ev(A,()=>ACT.oltab('gm'));await check(B);await ev(B,()=>ACT.oltab('gm'));await tap(B,'oghand|1');await check(A);assert.equal(await ev(A,()=>olHands().join()),'5,9');
const k=await ev(B,()=>{const p=olExpiring(9).filter(p=>!olCan.keep(p,9,2)).at(-1);return p&&{id:p.id,sal:olPrice(p,9,2)}});assert.ok(k,'somebody to re-sign');await shot(B,'gm-resign');await fits(B);await B.click(`[data-a="ogkeep|${k.id}"]`);await shot(B,'gm-keep');await tap(B,`ogkeepgo|${k.id}|2`);
const cut=await ev(B,k=>roster(9).filter(p=>p.con.yrs>0&&p.id!==k).sort((a,b)=>b.res-a.res||raw(a)-raw(b))[0].id,k.id);await B.click(`[data-a="ogcut|${cut}"]`);await tap(B,'ogcutgo|'+cut);
assert.deepEqual(await ev(B,k=>[P(k.id).tid,P(k.id).con.sal,P(k.id).con.yrs],k),[9,k.sal,2]);assert.equal(await ev(B,c=>P(c).tid,cut),-1);
const loose=await ev(A,k=>[5,9].flatMap(t=>olExpiring(t)).filter(p=>p.id!==k).map(p=>p.id),k.id);await check(A);await same(A,B);await sim('stage');assert.equal(await stage(),'fa1');assert.equal(await ev(A,a=>a.filter(id=>P(id)&&[5,9].includes(P(id).tid)).length,loose),0);assert.equal(await ev(A,k=>P(k).tid,k.id),9);ok('take over, re-sign, release; the computer re-signs nobody for them');
// 2. offers: secret, the better one wins, an offer sent during the sim is not lost
const star=await ev(A,()=>{const a=faPool().filter(p=>waveOf(p)===1&&healthy(p)&&!olCan.bid(p,5,{sal:olPrice(p,5,3)*1.02,yrs:3})&&!olCan.bid(p,9,{sal:olPrice(p,9,3),yrs:3}));return a.length?a[0].id:0});
const w=star?1:await (async()=>{await sim('stage');return 2})(),target=star||await ev(A,()=>faPool().filter(p=>waveOf(p)<=2&&healthy(p)&&!olCan.bid(p,5,{sal:olPrice(p,5,3)*1.02,yrs:3})&&!olCan.bid(p,9,{sal:olPrice(p,9,3),yrs:3}))[0].id);
await ev(A,()=>ACT.oltab('gm'));await ev(B,()=>ACT.oltab('gm'));await shot(A,'gm-market');await shot(B,'gm-market-phone');await fits(B);
const bid=async(p,over)=>{await ev(p,id=>ACT.ogoffer(id),target);await ev(p,over=>{ACT.ogyrs(3);const d=ogUI().deal;d.sal=Math.round(Math.min(MAX_SAL[P(d.id).pos],olRoomFor(P(d.id),OL.tid),d.sal*over)*10)/10;ogOffer()},over);await shot(p,'gm-offer');await tap(p,'ogsend')};
await bid(B,1);assert.equal(await ev(B,()=>OL.info.bids.length),1);await check(A);assert.equal(await ev(A,()=>OL.info.bids.length),0);await refused(call(ub,'league_market',{p_id:id}),/commish_only/);
await ev(A,()=>{const old=OL.rpc;OL.rpc=async function(f,b){if(f==='league_save'&&!window.hold){window.hold=1;await new Promise(r=>{window.go=r})}return old.call(this,f,b)};OL.sim('stage')});await A.waitForFunction(()=>!!window.go,null,{timeout:60000});await bid(B,1.25);await ev(A,()=>window.go());await idle(A);await check(B);
const res=await ev(B,()=>L.olfa.r[9]);assert.equal(res.length,1,'the offer sent during the sim was seen');const got=await ev(B,id=>P(id)?.tid,target);assert.equal(!!res[0][2],got===9);assert.equal(+(await pool.query('select count(*) from league_bids')).rows[0].count,0);await same(A,B);console.log('    ',res[0].join(' | '));await shot(B,'gm-results');
// two people after the same player: the offer he likes better wins
const duel=await ev(A,()=>{const p=faPool().find(p=>waveOf(p)<=+L.stage[2]&&p.pos!=='K'&&healthy(p)&&!olAs(5,()=>canAdd(p))!==true&&olAs(9,()=>canAdd(p))&&olRoomFor(p,5)>olPrice(p,5,1)*1.35&&olRoomFor(p,9)>olPrice(p,9,1)*1.35);const was=JSON.stringify({L,NEXT_ID}),r=[];for(const s of [[9,1.3,5,1],[5,1.3,9,1]]){const x=JSON.parse(was);L=x.L;const q=P(p.id);q.bids=[];OL.bids=[{tid:s[0],p:q.id,yrs:1,sal:olPrice(q,s[0],1)*s[1]},{tid:s[2],p:q.id,yrs:1,sal:olPrice(q,s[2],1)*s[3]}];olAs(L.nobody,()=>olWave(3));r.push(P(q.id).tid)}const x=JSON.parse(was);L=x.L;NEXT_ID=x.NEXT_ID;L.me=5;return r});assert.deepEqual(duel,[9,5]);ok('offers are secret, the better one wins, one sent during the sim counts');
// 3. the draft
while(await stage()!=='draft')await sim('stage');assert.equal(await ev(A,()=>L.draft.i),0,'waits for the start');await ev(A,()=>ACT.oltab('gm'));await ev(B,()=>ACT.oltab('gm'));await shot(A,'gm-draft-wait');await refused(call(ub,'league_gm',{p_id:id,p_do:{t:'start'},p_rev:1,p_move:0}),/commish_only/);
await tap(A,'ogstart');await check(B);const who=await ev(A,()=>onClock().own);assert.ok([5,9].includes(who));let [on,off]=who===5?[A,B]:[B,A];await same(A,B);await shot(on,'gm-draft-up');await shot(off,'gm-draft-other');await fits(B);
assert.equal(await off.$('[data-a^="ogpick|"]'),null);const pid=await ev(on,()=>+document.querySelector('[data-a^="ogpick|"]').dataset.a.split('|')[1]);await tap(on,'ogpick|'+pid);await check(off);assert.equal(await ev(off,id=>P(id).tid,pid),who);await same(A,B);
// the clock runs out: the other device lets the computer pick
const at=await ev(A,()=>[L.draft.i,onClock().own]);if(at[1]!==undefined){assert.equal((await call(ub,'league_gm',{p_id:id,p_do:{t:'skip'},p_rev:await ev(B,()=>OL.info.rev),p_move:await ev(B,()=>OL.last)})).early,true);await pool.query("update league_moves set at=at-interval '70 seconds'");await A.waitForFunction(i=>L.draft.i>i&&!OL.busy,at[0],{timeout:20000});await B.waitForFunction(i=>L.draft.i>i&&!OL.busy,at[0],{timeout:20000})}
await check(A);await check(B);await same(A,B);await shot(B,'gm-draft-phone');ok('the draft waits for the start, stops at people, a pick shows up for everybody, the clock lets the computer pick');
// 4. to the next season
await sim('year');assert.equal(await ev(A,()=>L.year+L.phase),'2027pre');await same(A,B);await ev(A,id=>{for(const t of L.teams){const r=roster(t.id),res=benchN(t.id);if(res>MAX_RESERVE||r.filter(p=>!p.res).length>ACTIVE||capRoom(t.id)<-.11)throw Error('roster '+t.ab+' '+res+' '+capRoom(t.id))}if(P(id)&&P(id).tid<0)console.log('rookie released');if(olHands().length)throw Error('still taken over')},pid);ok('the next season starts with legal rosters');
assert.deepEqual(errs,[]);console.log('PASS your own offseason');await bye();
})().catch(async e=>{console.error(e);await bye().catch(()=>{});process.exit(1)});
