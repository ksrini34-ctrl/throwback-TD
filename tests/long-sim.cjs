const fs=require('fs'), vm=require('vm'), path=require('path'), assert=require('assert');
const base=path.resolve(__dirname,'..'), js=[...fs.readFileSync(base+'/index.html','utf8').matchAll(/<script src="([^"]+)"/g)].map(x=>x[1]);
const elem={toDataURL(){return "data:image/png;base64,"},hidden:true,style:{setProperty(){}},dataset:{},classList:{add(){},remove(){},toggle(){}},addEventListener(){},removeEventListener(){},getContext(){return new Proxy({},{get:()=>()=>({data:[]})})},appendChild(){},querySelector(){return elem},querySelectorAll(){return []},setAttribute(){},getBoundingClientRect(){return {width:600,height:600}},clientWidth:600,clientHeight:600};
const store=new Map();
const document={querySelector:()=>elem,getElementById:()=>elem,querySelectorAll:()=>[],createElement:()=>({...elem}),addEventListener(){},body:elem,documentElement:elem};
const ctx=vm.createContext({console,document,getComputedStyle(){return {fontSize:"10px"}},addEventListener(){},removeEventListener(){},localStorage:{getItem:k=>store.get(k)||null,setItem:(k,v)=>store.set(k,v),removeItem:k=>store.delete(k)},window:{addEventListener(){}},navigator:{},location:{protocol:'file:'},setTimeout(){},clearTimeout(){},setInterval(){},clearInterval(){},requestAnimationFrame(){},cancelAnimationFrame(){},matchMedia(){return {matches:false,addEventListener(){}}},performance:{now:()=>Date.now()},innerWidth:600,innerHeight:600,devicePixelRatio:1,confirm:()=>true,alert(){},structuredClone});

const allJS=js.filter(f=>!['js/safety.js','js/web.js'].includes(f)).map(f=>fs.readFileSync(base+'/'+f,'utf8')).join('\n;\n');
const source=`
const check=(ok,msg)=>{if(!ok)throw Error(msg);};
createLeague(5,1,1); L.auto=1;L.qa=1; L.mode='franchise';
const versions=process.argv[2] ? +process.argv[2] : 50;
let maxCap=0,maxReserve=0,maxActive=0,peakBytes=0,gameCount=0,championships=0,avgPts=0,stats=[];
for(let season=0;season<versions;season++){
  const start=Date.now();
  kickoffSeason();let n=0, pts=0, games=0;
  while(L.phase!=='off'&&n++<30){
   const g=myGame();if(g){const G=simOut(newGame(g.h,g.a,{po:L.phase==='post'}));check(G.over&&G.sc.every(Number.isFinite),'game result');bookResult(g,G);}
   finishWeek();
   if(L.phase==='post'&&L.round===0){check(['OT','IOL'].includes(L.aw.Blocker.pos),'Protector wrong position');check(L.night.list.every(x=>x.nom.length>0),'award nominees absent');}
  }
  check(L.phase==='off'&&me()===5&&T(me()).coach.player,'franchise continuity');
  check(L.stars?.done,'Pro Bowl incomplete');
  check(L.legacy.length===season+1,'legacy count');
  const rr=L.sched.flat().filter(g=>g&&g.hs!==undefined);pts=sum(rr,g=>g.hs+g.as);games=rr.length;gameCount+=games;avgPts+=pts;
  const seen=[];let m=0;
  while(L.phase==='off'&&m++<25){const old=L.stage;seen.push(old);if(old==='coach'){for(const c of ['oc','dc'])if(!T(me())[c])T(me())[c]={...L.coords[c][0],yrs:3};}L.final=[];const warn=nextStage();if(warn&&!/^fa/.test(old))throw Error(old+': '+warn);}
  check(L.phase==='pre'&&L.year===2027+season,'calendar did not finish');check(STAGES.every(s=>seen.includes(s)),'missing offseason phase '+seen);
  const players=Object.values(L.pl).filter(p=>p.tid>=0);check(players.every(p=>Number.isFinite(raw(p))&&raw(p)<=5.01&&raw(p)>=0),'bad ratings');
  for(const t of L.teams){const r=roster(t.id),res=benchN(t.id),active=r.filter(p=>!p.res).length;maxReserve=Math.max(maxReserve,res);maxActive=Math.max(maxActive,active);maxCap=Math.max(maxCap,capUsed(t.id));check(res<=MAX_RESERVE&&active<=ACTIVE,'illegal roster '+t.id+' '+res+'/'+active);check(capRoom(t.id)>=-.11,'cap '+t.id+' '+capRoom(t.id));}
  const bytes=Buffer.byteLength(JSON.stringify(L));peakBytes=Math.max(peakBytes,bytes);const a=avg(players,raw),top=players.filter(p=>raw(p)>=4.5).length;
  stats.push({year:L.year-1,avg:a,top,bytes,points:pts/games});
  console.log('YEAR',L.year-1,'avg',a.toFixed(3),'4.5+',top,'score', (pts/games).toFixed(1),'saveKB',Math.round(bytes/1024),'dyn',Object.keys(L.dyn.players).length,'draft',L.dcl?.length,'ms',Date.now()-start);
  if(season===0){L.auto=0;const dims=[[1100,680],[390,844]];for(const [width,height] of dims){elem.getBoundingClientRect=()=>({width,height});for(const tab of ['overview','seasons','legends','records','drafts']){UI.sub.dyn=tab;check(V.dynasty().includes('Franchise dynasty'),'dynasty render '+tab);}UI.view='office';check(V.office().includes('Dynasty'),'office');}L.auto=1;}
}
console.log('FINAL',JSON.stringify({seasons:versions,games:gameCount,maxCap,maxReserve,maxActive,peakBytes,avgPts:avgPts/gameCount,first:stats[0],last:stats.at(-1),titles:v21Totals().titles.length,score:v21Totals().r,classes:v21DraftClasses().length}));
`;
const args=Object.keys(ctx);try{new Function(...args,'elem',allJS+'\n'+source)(...args.map(k=>ctx[k]),elem)}catch(e){console.error(e.stack);process.exit(1)}
