// Saves, checkpoints and highlight storage. Run: node tests/reliability.cjs   (the browser half is reliability-browser.cjs)
require('./load.cjs')(`
(async()=>{
 // Packed saves decode to exactly what went in, including text the dictionary resets on.
 for(const s of ['{}','{"a":"aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa"}',JSON.stringify({n:'Ünï 😀 日本'.repeat(900)}),JSON.stringify(Array.from({length:160000},(_,i)=>[i,(i*7919)%104729,'p'+i%97]))])check(ttSaveDecode(ttSaveEncode(s))===s,'packed round trip '+s.length);
 createLeague(5,1,1);L.mode='franchise';slot=SAVE_KEY;
 // Count checkpoints without a real database.
 const kept=[];r23Checkpoint=async(k,packed)=>kept.push(packed);
 check(save(),'first save');const first=localStorage.getItem(slot);kickoffSeason();check(save(),'second save');
 check(kept.at(-1)===first,'the checkpoint is the copy the save replaced');
 // A damaged copy in the slot never stops the game from saving again, and is never kept as the checkpoint.
 const n=kept.length;localStorage.setItem(slot,first.slice(0,first.length>>1));ttSaveCache.clear();L.week=2;check(save(),'saves over a damaged copy');r23Validate(localStorage.getItem(slot));check(!kept.slice(n).some(x=>x.length<first.length*.6),'damaged copy is not a checkpoint');
 // Backups that are not backups say so in plain words.
 const why=s=>{try{r23Validate(s);return ''}catch(e){return e.message}},raw=ttSaveRead(slot);check(/not a Throwback TD backup/.test(why('hello')),'not a backup');check(/incomplete or damaged/.test(why(raw.slice(0,raw.length>>1))),'half a backup');check(why(raw)==='','a good one is accepted');
 // Twenty long plays fit, are stored packed, and clips saved by earlier versions still open.
 const clip=i=>({id:'c'+i,title:'Touchdown',match:'A vs B',player:'X Y',year:2026,week:'Week 1',q:1,t:9,td:true,kind:'pass',y:60,colors:['#112233','#445566'],abbr:['A','B'],los:300,togo:100,w:533,players:Array.from({length:22},(_,j)=>[+(j>10),j,'Player '+j]),frames:Array.from({length:101},(_,f)=>[f*70,3,-999,-999,...Array.from({length:22},(_,j)=>[300+f*4+(f*j*31)%90,(j*24+(f*17*j)%60)]).flat()])});
 localStorage.setItem(V3.clipKey,JSON.stringify([clip(0)]));check(v3Clips().length===1,'older clips open');for(let i=1;i<20;i++)check(v3StoreClip(clip(i))==='Highlight saved.','clip '+i);
 check(v3Clips().length===20&&/slots are used/.test(v3StoreClip(clip(20))),'twenty, then full');check(localStorage.getItem(V3.clipKey).length<JSON.stringify(v3Clips()).length*.5,'clips are packed');ACT.v3removeClip('c3');check(v3Clips().length===19&&!v3Clips().some(c=>c.id==='c3'),'delete one');
 console.log('PASS packed saves, checkpoints, damaged copies, backup messages, highlight storage');
})().catch(e=>{console.error(e.stack);process.exit(1)})
`);
