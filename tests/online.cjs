// Online leagues without the service: a new league, trades that come out the same on every device, and whole seasons.
// 'real' or 'fiction' runs one half, so both can run at the same time.
require('./load.cjs')(`
OL.rest=()=>Promise.resolve();const people=[3,9,20];OL.info={people:people.map((tid,i)=>({tid,name:'P'+i}))};
const legal=what=>{for(const t of L.teams){const r=roster(t.id),res=benchN(t.id);check((res<=MAX_RESERVE||L.phase==='pre'&&people.includes(t.id))&&r.filter(p=>!p.res).length<=ACTIVE,what+' roster '+t.ab);check(capRoom(t.id)>=-.11,what+' cap '+t.ab+' '+capRoom(t.id));check(r.every(p=>p.con&&p.con.sal>0),what+' contracts '+t.ab)}};
const load=s=>{const d=JSON.parse(s);L=d.L;NEXT_ID=d.NEXT_ID};const bodies=t=>roster(t).map(p=>p.id).sort((a,b)=>a-b).join();
const runs=async()=>{for(const real of process.argv[2]?[process.argv[2]==='real']:[true,false]){
  const slotWas=slot,had=localStorage.getItem(SAVE_KEY);olMake(real);check(L.online&&!!L.realRoster===real&&isMine(0)===false&&L.phase==='pre','new league');check(!L.teams[0].coach.player,'nobody is the head coach');check(save()&&slot===slotWas&&localStorage.getItem(SAVE_KEY)===had,'never touches careers on this device');legal('new');
  const s0=olPack();check(JSON.parse(s0).L.me===0,'packed as nobody');
  // Two people trade starters; a third trades with the computer. The same moves give the same league everywhere.
  const top=(t,pos)=>roster(t).filter(p=>p.pos===pos&&!p.res).sort((a,b)=>raw(b)-raw(a))[0];
  const near=(a,b)=>{for(const x of roster(a))for(const y of roster(b))if(x.pos===y.pos&&!olProblem(a,b,[x.id],[y.id]))return[[x.id],[y.id]]};
  const [g1,t1]=near(3,9),k=L.picks.find(k=>k.own===9&&k.r===2).id,moves=[{id:11,kind:'user',a:3,b:9,give:g1,get:[...t1,k]}];
  check(olApply(moves[0]),'people can trade anything that fits');check(P(g1[0]).tid===9&&P(t1[0]).tid===3&&asset(k).own===3,'both sides moved');check(!olApply(moves[0]),'the same move cannot happen twice');legal('after a trade');check(POS.every(p=>[3,9].every(t=>activeUp(t,p)===LIMIT[p])),'full lineups');
  // The computer: a robbery is refused on every device, a fair deal goes through.
  const star=L.teams.filter(t=>!people.includes(t.id)).flatMap(t=>roster(t.id)).filter(p=>p.pos==='WR').sort((a,b)=>playerValue(b)-playerValue(a))[0],scrub=roster(20).sort((a,b)=>playerValue(a)-playerValue(b))[0];check(!olApply({id:12,kind:'cpu',a:20,b:star.tid,give:[scrub.id],get:[star.id]})&&star.tid!==20,'a made-up steal is ignored');
  let deal=null;for(const t of L.teams){if(people.includes(t.id))continue;for(const p of roster(t.id)){if(playerValue(p)<4||playerValue(p)>25)continue;const w=olAs(20,()=>withPicksPriced(()=>askWhatWorks(t.id,[],[p.id])));if(w&&!olProblem(20,t.id,w,[p.id])){deal={id:13,kind:'cpu',a:20,b:t.id,give:w,get:[p.id]};break}}if(deal)break}check(deal,'a fair deal exists');moves.push({id:12,kind:'cpu',a:20,b:star.tid,give:[scrub.id],get:[star.id]},deal);check(olApply(deal),'fair deal');check(P(deal.get[0])?.tid===20||!P(deal.get[0]),'he moved');legal('after three');
  const end=olPack();load(s0);L.me=9;for(const m of moves)olApply(m);check(olPack()===end,'every device ends up with the same league');check(L.me===9,'the view stays on your own team');
  check(L.olog.length===2&&L.news[0].x.startsWith('Trade:'),'trade log');
  // Four seasons, stopping where the buttons stop. The computer leaves the people's teams out of its own trades.
  for(let y=0;y<(real?3:2);y++){
    await olSim('week');check(L.phase==='reg'&&L.week===2&&L.sched[1].every(g=>g.hs!==undefined),'one week, every game played');
    const owned=()=>L.picks.filter(k=>people.includes(k.own)||people.includes(k.o)).map(k=>k.id+':'+k.own).join(),before=owned();
    await olSim('four');check(L.week===6,'four weeks');await olSim('deadline');check(L.week===12&&!tradeClosed(),'last week with trades');await olSim('playoffs');check(L.phase==='post'&&tradeClosed(),'playoffs');check(L.teams.every(t=>t.w+t.l+t.t===17),'17 games each');
    for(const n of L.news)if(/^Trade:/.test(n.x))check(!people.some(t=>n.x.includes(tname(t))&&!L.olog.some(o=>o.a===t||o.b===t)),'the computer traded with a person: '+n.x);
    check(owned()===before,'picks of people stay put');
    await olSim('week');check(L.round===1,'one round');await olSim('title');check(L.phase==='off'&&L.champ>=0,'champion');check(L.teams.filter(t=>t.coach.player).length===0,'no stand-in coach');
    check(!L.news.some(n=>/\\byour?s?\\b/i.test(n.x)),'news is for everybody');const at=[];while(L.phase==='off'){at.push(L.stage);if(L.stage==='review')check(OL_RUNS.stage.n()&&!tradeClosed(),'trades reopen');await olSim('stage');}
    check(at.join()===STAGES.join(),'every stage once '+at);legal('new year');check(L.year===2027+y&&L.teams.every(t=>t.w===0),'next season');
    const s=olPack();check(s.length<6e6&&JSON.stringify(olMeta()).length<3000,'size '+s.length);console.log(real?'real':'fictional',L.year,'KB',Math.round(s.length/1024),'gz',Math.round(require('zlib').gzipSync(s).length/1024),'average',avg(Object.values(L.pl).filter(p=>p.tid>=0),raw).toFixed(2));load(s);
  }
}
L=null;createLeague(5,1,1);check(L.teams[5].coach.player&&isMine(5)&&!ONLINE_HOLD.size,'normal franchises are as before');
console.log('PASS online leagues: create, same trades everywhere, computer deals checked, people left alone, seasons and offseasons');};
runs().catch(e=>{console.error(e.stack.split('\\n').slice(0,9).join('\\n'));process.exit(1)});
`);
