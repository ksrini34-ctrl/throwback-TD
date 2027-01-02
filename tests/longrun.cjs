// Long-run balance: what drifts over many simulated seasons. node tests/longrun.cjs [seasons] [json file]
// Prints a line per season: league level, gap between teams, leaders, 1,000-yard receivers, award winners by position.
require('./load.cjs')(`{
const N=+process.argv[2]||12,out=process.argv[3],sd=a=>{const m=avg(a,x=>x);return Math.sqrt(avg(a,x=>(x-m)**2))},R=[];let box={g:0,pts:0,py:0,pc:0,pa:0,ptd:0,pin:0,sk:0,ry:0,ra:0,rtd:0,hi:0,fav:0};
UI.nw={tid:5,diff:1,gd:1,start:1,real:!process.env.MADE};R23.seedReal=!process.env.MADE;createLeague(5,1,1);R23.seedReal=false;L.auto=1;L.qa=1;L.mode='franchise';
let mv=null;const oa=awards;awards=function(){const F=Object.values(voteRoom().F).filter(f=>f.ok);mv={};for(const k in MVP_POS){const a=F.filter(f=>f.p.pos===k).sort((a,b)=>b.v-a.v)[0];mv[k]=[+a.v.toFixed(3),+CASE.MVP(a).w.toFixed(3),+CASE.MVP(a).s.toFixed(3),a.lean];}return oa();};
const oldOut=simOut;simOut=function(G){const r=oldOut(G);box.g++;box.pts+=G.sc[0]+G.sc[1];if(G.sc[0]+G.sc[1]>=60)box.hi++;const t=teamRate(G.h)-teamRate(G.a);if(t*(G.sc[0]-G.sc[1])>0)box.fav++;for(const id in G.box)for(const k of ['py','pc','pa','ptd','pin','psk','ry','ra','rtd'])box[k]=(box[k]||0)+(G.box[id][k]||0);return r;};
for(let s=0;s<N;s++){
 for(const k in box)box[k]=0;kickoffSeason();
 const on=Object.values(L.pl).filter(p=>p.tid>=0),ov=p=>ovrNow(p),tr=L.teams.map(t=>teamRate(t.id)),lv={};
 for(const pos of POS)lv[pos]=+avg(L.teams.map(t=>lineup(t.id)[pos]).flat().filter(p=>!p.rand),ov).toFixed(1);
 const all=on.map(ov),line={s:s+1,lvl:+avg(all,x=>x).toFixed(2),start:+avg(Object.values(lv),x=>x).toFixed(2),n90:all.filter(x=>x>=90).length,n95:all.filter(x=>x>=95).length,age:+avg(on,p=>p.age).toFixed(2),n:on.length,rate:+avg(tr,x=>x).toFixed(2),gap:+sd(tr).toFixed(3),lv,qb:on.filter(p=>p.pos==='QB').map(ov).sort((a,b)=>b-a).slice(0,32)};
 const sd32=L.teams.map(t=>side(t.id)),un=f=>+avg(sd32,f).toFixed(2);line.un={acc:un(s=>s.e(s.lu.QB[0],'acc')),poi:un(s=>s.e(s.lu.QB[0],'poi')),arm:un(s=>s.e(s.lu.QB[0],'arm')),pb:un(s=>s.pb),rbk:un(s=>s.rbk),rush:un(s=>s.rush),runD:un(s=>s.runD),cov:un(s=>s.cov),chase:un(s=>s.chase),hawk:un(s=>avg(s.lu.DB,p=>s.e(p,'hnd'))),rte:un(s=>avg(s.lu.WR,p=>s.e(p,'rte'))),hnd:un(s=>avg(s.lu.WR,p=>s.e(p,'hnd'))),wspd:un(s=>avg(s.lu.WR,p=>s.e(p,'spd'))),cO:un(s=>s.c.off),cD:un(s=>s.c.def),oc:+avg(L.teams,t=>t.oc?.sk||4).toFixed(2),dc:+avg(L.teams,t=>t.dc?.sk||4).toFixed(2),okey:+avg(L.teams,t=>avg(OFF_POS,p=>staffBoost(t,p))).toFixed(2),dkey:+avg(L.teams,t=>avg(DEF_POS,p=>staffBoost(t,p))).toFixed(2)};
 let n=0,done=0;while(L.phase!=='off'&&n++<30){const g=myGame();if(g)bookResult(g,simOut(newGame(g.h,g.a,{po:L.phase==='post'})));finishWeek();
  if(L.phase!=='reg'&&!done){done=1;const ps=Object.values(L.pl).filter(p=>p.st),top=(k,c=5)=>ps.map(p=>p.st[k]||0).sort((a,b)=>b-a).slice(0,c),ov2=(k,v)=>ps.filter(p=>(p.st[k]||0)>=v).length;
   line.top={};for(const k of ['py','ptd','pin','ry','rtd','rcy','rc','ctd','tk','sk','int'])line.top[k]=top(k);
   line.p4000=ov2('py',4000);line.p5000=ov2('py',5000);line.td40=ov2('ptd',40);line.td50=ov2('ptd',50);line.r1000=ov2('ry',1000);line.w1000=ov2('rcy',1000);line.w1500=ov2('rcy',1500);line.sk10=ov2('sk',10);
   const w=L.teams.map(t=>t.w+t.t/2);line.wins=[Math.min(...w),Math.max(...w)];line.w13=w.filter(x=>x>=13).length;line.w4=w.filter(x=>x<=4).length;
   const g=box.g*2;line.tg={pts:+(box.pts/g).toFixed(1),py:+(box.py/g).toFixed(0),pa:+(box.pa/g).toFixed(1),comp:+(box.pc/box.pa*100).toFixed(1),ptd:+(box.ptd/g).toFixed(2),pin:+(box.pin/g).toFixed(2),psk:+(box.psk/g).toFixed(2),ry:+(box.ry/g).toFixed(0),ypc:+(box.ry/box.ra).toFixed(2),rtd:+(box.rtd/g).toFixed(2),hi:+(box.hi/box.g*100).toFixed(0),fav:+(box.fav/box.g*100).toFixed(0)};}}
 line.mv=mv;line.champ=tname(L.champ);line.aw=Object.fromEntries(Object.entries(L.aw||{}).filter(([k,v])=>v&&v.id&&L.pl[v.id]).map(([k,v])=>[k,L.pl[v.id].pos+' '+L.pl[v.id].age+' '+ov(L.pl[v.id])+' #'+v.id]));
 R.push(line);const {lv:l,qb,top:tp,aw,tg,...x}=line;console.log(JSON.stringify(x));console.log('  pos',JSON.stringify(l),'qb',qb.slice(0,6).join(),'..',qb[15],qb[31]);console.log('  tg',JSON.stringify(tg));console.log('  top',JSON.stringify(tp));console.log('  un',JSON.stringify(line.un));console.log('  lvp',JSON.stringify(L.lvp));console.log('  aw',JSON.stringify(aw));
 if(out)require('fs').writeFileSync(out,JSON.stringify(R));
 let m=0;while(L.phase==='off'&&m++<25){const old=L.stage;if(old==='coach')for(const c of ['oc','dc'])if(!T(me())[c])T(me())[c]={...L.coords[c][0],yrs:3};L.final=[];const e=nextStage();if(e&&!/^fa/.test(old))throw Error(old+': '+e);}
}}`);
