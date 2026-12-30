require('./load.cjs')(`
const t='Hello 😀日本語! '+JSON.stringify({x:Array.from({length:30000},(_,i)=>({id:i,name:'Football player',team:i%32,attrs:[1,4,7,4,5,6]}))});
const compressed=ttSaveEncode(t);check(compressed.length<t.length/2,'compression ratio');check(ttSaveDecode(compressed)===t,'Unicode + dictionary reset roundtrip');
R23.seedReal=true;UI.nw={today:true};createLeague(0,1,1);R23.seedReal=false;
console.log('snapshot',L.ttToday,L.week, L.sched[16].filter(g=>g.hs===undefined).map(g=>[T(g.a).ab,T(g.h).ab]));
check(L.week===16&&L.ttToday.count===239,'actual snapshot');
check(L.teams.every(t=>t.w+t.l+t.t=== (['NYG','DET'].includes(t.ab)?14:15)),'records');
check(ttRosterPlayers().filter(p=>p.inj).length===L.ttToday.injuries&&L.ttToday.injuries>=65,'live snapshot injuries');
for(const name of TT303_RETURNS){const p=ttRosterPlayers().find(p=>full(p)===name);check(p,'exists '+name);check(!p.nflExtra,'tradeable '+name);check(p.inj&&!lineup(p.tid)[p.pos].some(x=>x.id===p.id),'unavailable starter '+name)}
const q=L.picks.find(p=>p.y===2027&&p.r===1&&T(p.o).ab==='IND');check(T(q.own).ab==='NYJ','pick transfer');
const p=roster(me()).find(p=>p.con);const charge=p.con.sal*.5;cutPlayer(p);check(Math.abs(ttDeadCap(me())-charge)<.01,'dead cap');
check(save(),'compressed save succeeds');const rawSave303=ttSaveRead(slot);check(JSON.parse(rawSave303).L.ttToday.count===239,'decoded save');check(localStorage.getItem(slot).length<rawSave303.length*.6,'large real roster compression');console.log('save chars',rawSave303.length,localStorage.getItem(slot).length);
loadSave();check(L.ttToday.count===239,'load save');check(Math.abs(ttDeadCap(me())-charge)<.01,'dead cap persists');console.log('303 passed')
`);
require('./load.cjs')(`
{
const big='football 🏈 '+JSON.stringify(Array.from({length:45000},(_,i)=>({id:i,pos:'QB',name:'Example',rating:i%10})));
const compact=ttSaveEncode(big);let corrupt=false;try{ttSaveDecode(compact.slice(0,-1))}catch{corrupt=true}check(corrupt,'checksum detects truncation');
Menus.fitHome=()=>{};UI.c271League='nfl';check(v2ModePage().includes('tt303today'),'live start menu visible');
ACT.tt303today();check(UI.nw.real&&UI.nw.today&&UI.step==='custom','shortcut opens real start setup');
ACT.cxgo();ACT.nt(0);ACT.tpok();ACT.begin();check(L.ttToday&&L.week===16,'actual UI starts live snapshot');
check(!myGame(),'completed week16 not replayable');const results=L.sched[16].filter(g=>g.ttReal).map(g=>[g.hs,g.as]);finishWeek();check(L.week===17&&L.sched[16].every(g=>g.hs!==undefined),'pending MNF resolves and week17 starts');check(JSON.stringify(results)===JSON.stringify(L.sched[16].filter(g=>g.ttReal).map(g=>[g.hs,g.as])),'real scores unchanged');
const snapshot=ttSaveRead(slot);for(const k of SLOTS)ttSaveWrite(k,snapshot);check(ttUsage().slots===6&&ttUsage().n<1400000,'six large careers fit in less than 1.4 million characters');
console.log('PASS checksum, live menu, calendar, six saves',ttUsage());
}
`);
