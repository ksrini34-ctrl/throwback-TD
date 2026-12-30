require('./load.cjs')(`
Menus.fitHome=()=>{};const expectedA='BUF DEN JAX CIN KC PIT NE CLE NYJ LV HOU BAL IND LAC TEN MIA',expectedN='SF CHI NYG CAR DET MIN SEA LAR GB WAS TB NO DAL ATL ARI PHI';
const start=(tid,today)=>{R23.seedReal=true;UI.nw={today};createLeague(tid,1,1);R23.seedReal=false};
start(0,false);
check(L.realCount===928&&NFL2026.bios.filter(Boolean).length===928+NFL305_BACKUPS.length+NFL_OUT.length&&NFL250.players.filter(Boolean).length===928+NFL305_BACKUPS.length+NFL_OUT.length,'928 retained players');
check(!L.nflDepth,'no supplemental pool');
check(Object.values(L.pl).filter(p=>(!p.ir||p.nflRef<2700)&&p.ttNFLContract?.cap!=null).length===925,'verified contract count');
check(Object.values(L.pl).filter(p=>p.ttNFLContract?.source==='Unverified estimate').length===3,'explicit estimates');
for(const p of Object.values(L.pl).filter(p=>p.ttNFLContract?.cap!=null)){check(p.con.yrs===Math.max(1,p.ttNFLContract.expires-2025),'contract expiry '+full(p));check(p.con.sal<=p.ttNFLContract.cap*185/301.2/1e6+.011,'scaled cap hit '+full(p))}
for(const t of L.teams){
 const r=roster(t.id).filter(p=>!p.ir);check(r.length===29&&r.filter(p=>p.res).length===5,'24+5 '+t.ab);
 check(r.every(p=>p.con&&!p.nflExtra&&(Number.isInteger(p.nflRef)||irN(t.id))&&myAssets(t.id).includes(p.id)),'all players trade assets '+t.ab);
 check(new Set(r.map(p=>p.nflRef??'x'+p.id)).size===29,'unique ref '+t.ab);
 check(capUsed(t.id)<=CAP+.001,'healthy cap '+t.ab);
 check(POS.every(pos=>lineup(t.id)[pos].every(p=>!p.rand)),'real playable lineup '+t.ab);
 check(r.every(p=>healthy(p)),'fully healthy start '+t.ab);
}
for(const name of TT303_RETURNS){const p=Object.values(L.pl).find(p=>full(p)===name);check(p?.con&&irYear(p)&&!lineup(p.tid)[p.pos].some(x=>x.id===p.id),'out for 2026 '+name)}
let a=roster(0).find(p=>p.res&&p.pos==='QB'),b=roster(1).find(p=>p.res&&p.pos==='QB');check(a&&b,'QB backups');check(badAssets(1,[a.id],[b.id])==='','reserve trade eligible');const ac=JSON.stringify(a.con),bc=JSON.stringify(b.con);doTrade(1,[a.id],[b.id]);check(P(a.id).tid===1&&P(b.id).tid===0,'actual trade changes ownership');check(JSON.stringify(P(a.id).con)===ac&&JSON.stringify(P(b.id).con)===bc,'trade preserves contracts');check(!nflSnapshotScreen().includes('Practice squad'),'no supplemental directory');
start(0,true);
const verify=()=>{
 check(L.ttToday.count===239&&L.week===16&&L.phase==='reg','through Sunday start');
 check(standings(0).seeds.map(t=>t.ab).join(' ')===expectedA,'complete AFC seed order');
 check(standings(1).seeds.map(t=>t.ab).join(' ')===expectedN,'complete NFC seed order');
 check(L.sched.slice(1,16).flat().every(g=>g.ttReal&&g.hs!==undefined),'past scores locked');
 check(L.sched[16].filter(g=>g.hs===undefined).length===1,'one MNF game pending');
 for(const t of L.teams){
 const g=L.sched.flat().filter(g=>g.hs!==undefined&&(g.h===t.id||g.a===t.id));let w=0,l=0,ti=0,pf=0,pa=0;
 for(const m of g){const h=m.h===t.id,f=h?m.hs:m.as,o=h?m.as:m.hs;pf+=f;pa+=o;if(f>o)w++;else if(f<o)l++;else ti++}
 check(t.w===w&&t.l===l&&t.t===ti&&t.pf===pf&&t.pa===pa,'score-derived record '+t.ab);check(t.ts.n===g.length,'team stat GP '+t.ab);check(capUsed(t.id)<=CAP+.001,'live cap '+t.ab);
 }
 check(L.ttToday.injuries>=68,'current injury snapshot count');
 for(const name of ['Puka Nacua','Jalen Hurts','Terry McLaurin','Laremy Tunsil','Michael Wilson','Drake Maye','Bijan Robinson','Drake London']){
 let p=Object.values(L.pl).find(p=>full(p)===name);check(p&&p.inj&&!healthy(p),'injured '+name);check(!lineup(p.tid)[p.pos].some(x=>x.id===p.id),'not in active lineup '+name);check(myAssets(p.tid).includes(p.id),'injured still trade asset '+name);
 }
 const totals={'Dak Prescott':['py',4001],'Patrick Mahomes':['py',3746],'Trevor Lawrence':['py',3308],'Joe Burrow':['py',4133],'Josh Allen':['py',3668],'Jordan Love':['py',4147],'Chuba Hubbard':['ry',1478],'Chris Olave':['rcy',1333],'CeeDee Lamb':['rcy',1434],'Jaxon Smith-Njigba':['rcy',1734]};
 for(const [name,[k,v]] of Object.entries(totals)){const p=Object.values(L.pl).find(p=>full(p)===name);check(p&&p.st[k]===v,'verified '+name+' '+k+' '+p?.st?.[k]+' expected '+v)}
 check(sum(L.teams,t=>t.ts.p)===sum(L.teams,t=>t.ts.op),'pass team totals balance');check(sum(L.teams,t=>t.ts.r)===sum(L.teams,t=>t.ts.or),'rush team totals balance');check(sum(L.teams,t=>t.ts.tk)===sum(L.teams,t=>t.ts.to),'turnovers balance');
}
verify();const initial=JSON.stringify({L,NEXT_ID}),orig=JSON.stringify(L.sched.flat().filter(g=>g.ttReal).map(g=>[g.hs,g.as]));
for(let tid=0;tid<32;tid++){
 const base=JSON.parse(initial);L=base.L;NEXT_ID=base.NEXT_ID;L.me=tid;check(!!myGame()===['NYG','DET'].includes(T(tid).ab),'MNF access '+T(tid).ab);UI.nflTeam=T(tid).ab;UI.nflFilter='all';check(nflSnapshotScreen().includes(roster(tid).length+' contracted players'),'roster UI '+T(tid).ab);
}
console.log('PASS all 32 snapshot selections; 928 tradeable players; real injuries; 11 verified stat totals; team totals');
for(const [hs,as] of [[27,20],[20,27],[24,24]]){
 const base=JSON.parse(initial);L=base.L;NEXT_ID=base.NEXT_ID;L.me=0;
 const g=L.sched[16].find(g=>g.hs===undefined),G=simOut(newGame(g.h,g.a,{}));G.sc=[hs,as];bookResult(g,G);
 finishWeek();check(L.week===17&&L.sched[16].every(g=>g.hs!==undefined),'MNF outcome advances '+hs+':'+as);
 check(JSON.stringify(L.sched.flat().filter(g=>g.ttReal).map(g=>[g.hs,g.as]))===orig,'completed games unchanged');
 check(standings(0).seeds.map(t=>t.ab).join(' ')===expectedA,'AFC unchanged by NFC matchup');
}
const base=JSON.parse(initial);L=base.L;NEXT_ID=base.NEXT_ID;L.me=0;
while(L.phase==='reg'){
 const g=myGame();if(g&&g.hs===undefined)bookResult(g,simOut(newGame(g.h,g.a,{})));
 finishWeek();
}
check(L.phase==='post'&&L.week===19&&L.teams.every(t=>t.w+t.l+t.t===17),'all 272 games complete');
check(L.seeds.flat().length===14&&new Set(L.seeds.flat()).size===14,'14 unique playoff seeds');
for(let c=0;c<2;c++){check(JSON.stringify(L.seeds[c])===JSON.stringify(standings(c).seeds.slice(0,7).map(t=>t.id)),'actual playoff seeds agree');check(!L.bracket.some(g=>g.h===L.seeds[c][0]||g.a===L.seeds[c][0]),'top seed bye')}
check(save(),'save postseason');const rawSave=ttSaveRead(slot);console.log('compressed live career',localStorage.getItem(slot).length,'raw',rawSave.length);loadSave();check(L.phase==='post'&&L.ttToday.version===304&&!L.nflDepth,'reload live franchise');
console.log('PASS MNF win/loss/tie, full Weeks 17–18 simulations, playoff bracket, save/reload');
`);
