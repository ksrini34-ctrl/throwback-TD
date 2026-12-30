// Renaming teams, online leagues and saves, with two people in one league. Run it like tests/online-browser.cjs (SHOTS=dir saves pictures).
const assert=require('assert'),ok=n=>console.log('ok  '+n);let bye=async()=>{};
(async()=>{
const {refused,call,shot,person,errs,uid,bye:end}=await require('./online-service.cjs')('rename');bye=end;
const idle=p=>p.waitForFunction(()=>OL.open()&&!OL.busy,null,{timeout:120000}),ev=(p,f,x)=>p.evaluate(f,x),check=async p=>{await ev(p,()=>OL.check());await idle(p)},same=async()=>{await check(A);await check(B);assert.ok(await ev(A,()=>olPack())===await ev(B,()=>olPack()),'devices see different leagues')};
const A=await person('Ann',{width:1280,height:800}),B=await person('Bo',{width:844,height:390});
await A.click('[data-a="olgo|new"]');await A.fill('#ol-name','Sunday League');await A.click('[data-a="olpick|5"]');await A.click('[data-a=tpok]');await A.click('[data-a=olmake]');await idle(A);const code=(await ev(A,()=>OL.info.code)).trim(),id=await ev(A,()=>OL.id);
await ev(B,()=>ACT.olgo('join'));await B.fill('#ol-code',code);await B.click('[data-a=olfind]');await B.waitForSelector('[data-a="olpick|9"]');await ev(B,()=>ACT.olpick(9));await B.click('[data-a=tpok]');await idle(B);await check(A);
// a manager renames their own team, nobody else's
const rename=async(p,c,m,b)=>{await ev(p,()=>ACT.oltab('home'));await p.click('header [data-a=rnteam]');await p.fill('#edc',c);await p.fill('#edn',m);await p.fill('#eda',b);await p.click('[data-a=rnteamgo]')};
await shot(B,'rn-phone-home');await ev(B,()=>ACT.rnteam());await shot(B,'rn-phone-card');await ev(B,()=>closeModal());
const taken=await ev(A,()=>[T(5).city,T(5).name,T(5).ab]);await rename(B,...taken);assert.match(await B.textContent('#toast'),/Another team has that name/);await ev(B,()=>closeModal());
const cold=await ev(A,()=>L.teams.map(t=>wxCold(t,15)).join());
await rename(B,'Rio <b>& "Sol','Night Owls','rio');await idle(B);await same();
for(const p of [A,B])assert.deepEqual(await ev(p,()=>[tname(9),T(9).ab,L.news[0].x.includes('Rio bSol')||L.news[0].x]),['Rio b Sol Night Owls','RIO',await ev(p,()=>L.news[0].x)]);assert.equal(await ev(A,()=>L.teams.map(t=>wxCold(t,15)).join()),cold);ok('a manager renames their own team, everybody has it at once: '+await ev(A,()=>L.news[0].x));
// the commissioner renames another team and the league
await ev(A,()=>{ACT.cmteam(12)});await A.fill('#cm-city','Omaha');await A.fill('#cm-name','Plows');await A.fill('#cm-ab','omx');await A.click('[data-a=cmteamok]');await A.click('[data-a=cmyes]');await idle(A);await same();assert.deepEqual(await ev(B,()=>[tname(12),T(12).ab]),['Omaha Plows','OMX']);
await ev(A,()=>ACT.oltab('home'));await A.click('[data-a=rnleague]');await A.fill('#rn-league','Monday Night');await shot(A,'rn-league');await A.click('[data-a=rnleaguego]');await idle(A);await check(B);for(const p of [A,B])assert.equal(await ev(p,()=>OL.info.name),'Monday Night');assert.equal(await B.locator('[data-a=rnleague]').count(),0);await refused(call(uid('Bo'),'league_rename',{p_id:id,p_name:'x'}),/commish_only/);ok('the commissioner renames a team and the league');
await shot(A,'rn-home');await ev(A,()=>ACT.oltab('league'));await shot(A,'rn-standings');
// the list of leagues and somebody new see the names before the next sim
await ev(B,()=>ACT.olexit());await B.waitForSelector('.ohleague');await B.waitForFunction(()=>/Night Owls/.test($('.ohleague').textContent)&&/Monday Night/.test($('.ohleague').textContent));
const C=await person('Cy',{width:1200,height:850});await ev(C,()=>ACT.olgo('join'));await C.fill('#ol-code',code);await C.click('[data-a=olfind]');await C.waitForFunction(()=>/Night Owls/.test(document.querySelector('[data-a="olpick|9"]')?.textContent));await shot(C,'rn-join');ok('league lists and the join page have the new names');
await B.click('.ohleague');await idle(B);await ev(A,()=>{OL.sim('week')});await idle(A);await same();assert.equal(await ev(B,()=>tname(9)),'Rio b Sol Night Owls');ok('kept after a sim, both see the same league');
// single-player: a franchise team and a save
const S=C;await ev(S,()=>{UI.step='';UI.ol=null;UI.nw={tid:3,diff:1,gd:1,start:1,real:true};titleScreen();ACT.begin()});await S.waitForFunction(()=>L&&!L.online);await ev(S,()=>{L.inbox=[];UI.scr=null;closeModal();UI.view='club';render()});await shot(S,'rn-club');await S.click('[data-a=rnteam]');await S.fill('#edc','Texas');await S.fill('#edn','Outlaws');await S.fill('#eda','TXO');await shot(S,'rn-single');await S.click('[data-a=edsave]');assert.deepEqual(await ev(S,()=>[tname(me()),T(me()).ab]),['Texas Outlaws','TXO']);
const k=await ev(S,()=>slot);await ev(S,()=>{UI.view='home';render()});await shot(S,'rn-single-home');await ev(S,k=>ACT.polrename(k,'set'),k);await S.fill('#pol-save-name','My big run');await S.click(`[data-a="polname|${k}|set"]`);await ev(S,()=>ACT.newgame());await S.waitForFunction(()=>!L);await S.waitForTimeout(300);await ev(S,()=>{closeModal();ACT.v2mode('franchise');ACT.lvsingle?.()});await S.waitForSelector('.hssave .rnsave');assert.match(await S.textContent('.hssave'),/My big run/);await shot(S,'rn-saves');
await S.click('.hssave .rnsave');await S.fill('#pol-save-name','Dynasty two');await S.click('.row.end [data-a^=polname]');assert.match(await S.textContent('.hssave'),/Dynasty two/);await ev(S,k=>ACT.load(k),k);assert.deepEqual(await ev(S,()=>[tname(me()),T(me()).ab]),['Texas Outlaws','TXO']);ok('single-player: a team and a save renamed, kept after opening it again');
assert.deepEqual(errs,[]);ok('no page errors');
})().catch(e=>{console.error(e);process.exitCode=1}).finally(()=>bye());
