// A league made and played in an older version: everything works as soon as somebody opens it in this one, without a sim, and all devices agree.
// Run: git worktree add /tmp/old <commit>; OLD=/tmp/old node tests/olup-browser.cjs   (needs what online-service.cjs needs)
const assert=require('assert'),path=require('path');
(async()=>{const S=await require('./online-service.cjs')('up'+(process.env.TAG||'')),{db,pool,errs,bye,person,uid,call,url}=S,ev=(p,f,a)=>p.evaluate(f,a);
try{
db.root=path.resolve(process.env.OLD);const A=await person('Ann'),B=await person('Bo');
await ev(A,async()=>{ACT.olgo('new')});await A.fill('#ol-name','Old League');await A.click('[data-a="olpick|5"]');if(await A.waitForSelector('.tplist',{timeout:2500}).catch(()=>0))await A.click('[data-a=tpok]');await A.click('[data-a=olmake]');await A.waitForFunction(()=>OL.open()&&!OL.busy,null,{timeout:60000});
const was=await ev(A,()=>({v:R23.version,id:OL.id,code:OL.info.code})),id=was.id;await call(uid('Bo'),'league_join',{p_code:was.code,p_tid:9,p_who:'Bo'}).catch(async e=>{console.log('join',e.message,(await pool.query("select pg_get_function_arguments(oid) a from pg_proc where proname='league_join'")).rows);throw e});
await ev(A,()=>OL.sim('week'));
// a trade with a computer team by the old rules, still waiting for the next sim
const old=await ev(A,async()=>{const men=roster(5).filter(p=>!p.res);for(let t=0;t<32;t++)if(t!==5&&t!==9)for(const q of roster(t))for(const p of men)if(p.pos===q.pos&&!olProblem(5,t,[p.id],[q.id])&&!olAsk(5,t,[p.id],[q.id])){await OL.rpc('league_cpu',{p_id:OL.id,p_to:t,p_give:[p.id],p_get:[q.id],p_rev:OL.info.rev,p_move:OL.last});await OL.pull();return{p:p.id,q:q.id,ok:P(q.id).tid===5,over:L.over,mg:L.olmg,cm:L.cm,tv:L.tv,wk:L.week}}});assert.ok(old?.ok,'old trade');console.log('    made in',was.v,JSON.stringify(old));
// the new version: Bo, who is not the commissioner, opens it first
db.root='';const open=async p=>{await p.goto(url);await ev(p,async id=>{await OL.enter(id)},id);await p.waitForFunction(()=>OL.open()&&!OL.busy)};
await open(B);assert.deepEqual(await ev(B,()=>[L.over,L.tv,L.olmg,L.cm,L.week]),[1,15,1,1,old.wk]);
// the new ratings are there at once, and nobody is still on an older set
assert.deepEqual(await ev(B,()=>[L.irl,L.rt,Object.values(L.pl).filter(p=>nflBioFor(p)&&p.nflSkillVersion!==313).length]),[1,313,0]);
// new potential (up move v 321), the same for every player
assert.equal(await ev(B,()=>L.pv),2);
// the league is marked with a build that knows the new commissioner moves, so tabs left on an older one are told to reload
const num=v=>v.split('.').reduce((n,x)=>n*1000+ +x,0),early=num(was.v)<num('4.10.0');assert.equal(early?'4.10.0':was.v,(await pool.query("select meta->>'build' b from public.leagues where id=$1",[id])).rows[0].b);
// the cap goes to 200M at once, and what was done before still counts by the old one
assert.deepEqual(await ev(B,()=>[L.scap,CAP]),[200,200]);
const words=await ev(B,()=>{const bad=[];for(const [t,xs] of [['run',['home','health','lineup','staff']],['fa',['home','men']],['rost',['home']]])try{ACT.oltab(t);if(/next sim. You|up to date|after the (commissioner|next)/i.test($('#app')?.innerText||document.body.innerText))bad.push(t)}catch(e){}return bad});assert.deepEqual(words,[]);
const cut=await ev(B,async()=>{const p=roster(9).filter(p=>!oeCan.drop(p,9)).sort((a,b)=>raw(a)-raw(b))[0];const r=await oeDo('x',()=>oeCan.drop(p,9),{t:'drop',p:p.id});return[!!r,P(p.id)?.tid]});assert.deepEqual(cut,[true,-1]);
assert.equal(await ev(B,()=>omDo('x',{t:'best'})),true);
// a device that still has the old version open is told to reload
db.root=path.resolve(process.env.OLD);const say=await ev(A,()=>OL.pull().then(()=>'open',e=>e.message));if(early)assert.match(say,/newer version/);else assert.equal(say,'open');db.root='';
await open(A);const boss=await ev(A,async s=>{const r=await OL.rpc('league_commish',{p_id:OL.id,p_do:{k:'move',p:s,to:9},p_rev:OL.info.rev,p_move:OL.last});await OL.pull();return[r.ok,P(s).tid,L.clog?.length]},old.q);assert.deepEqual(boss,[true,9,1]);
await ev(B,()=>OL.pull());const pack=()=>JSON.stringify(L,(k,v)=>['me','at'].includes(k)?undefined:v&&typeof v==='object'&&!Array.isArray(v)?Object.fromEntries(Object.entries(v).sort()):v),[a,b]=[await ev(A,pack),await ev(B,pack)];if(a!==b){let i=0;while(a[i]===b[i])i++;assert.fail('devices differ: '+a.slice(i-80,i+80)+' / '+b.slice(i-80,i+80))}
const C=(await pool.query("select count(*)::int n from public.league_moves where get->>'t'='up'")).rows[0].n;assert.equal(C,early?1:0);
await ev(A,()=>OL.sim('week'));await ev(B,()=>OL.pull());assert.equal(await ev(B,()=>L.week),old.wk+1);
// injured reserve: the manager's own move, through the service, the same on both devices, and he cannot be traded
const hurt=await ev(B,async()=>{const p=roster(9).find(p=>p.inj&&!onIR(p));if(p)return p.id;return 0}),man=hurt||await (async()=>{const id=await ev(B,()=>roster(9).find(p=>!p.res&&!p.inj&&p.pos!=='K').id);await ev(A,async id=>{L.pl[id].inj={n:'broken hand',w:5,t:5,r:1};await OL.sim('week')},id);await ev(B,()=>OL.pull());return id})();
const ir=await ev(B,async id=>{const ok=await omDo('x',{t:'ir',p:id,on:1});ACT.oltab('run');ACT.omgo('health');const text=document.body.innerText;ACT.oltab('team');return[ok,onIR(P(id)),P(id).irg,/more game/.test(text),/injured reserve/i.test(document.body.innerText),/cannot be traded/.test(olProblem(9,5,[id],[roster(5).find(p=>!p.inj).id]))]},man);assert.deepEqual(ir,[true,true,4,true,true,true]);
await ev(A,()=>OL.pull());assert.equal(await ev(A,id=>onIR(P(id)),man),true);
assert.deepEqual(errs,[]);console.log('PASS a league from '+was.v+' has everything at once, no sim needed');await bye();
}catch(e){console.error(e);await bye().catch(()=>{});process.exit(1)}})();
