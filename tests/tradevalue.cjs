// What players are worth in a trade: overall, age, position, and online leagues that have not moved to these prices yet.
require('./load.cjs')(`
olMake(true);check(L.tv===4&&anyPos()&&packages(),'a new league has the new prices');
const all=Object.values(L.pl).filter(p=>p.tid>=0&&p.con),v=(pos,o,age,nat)=>{const p=JSON.parse(JSON.stringify(all.find(p=>p.pos===pos&&(!nat||p.nat===nat)&&!(p.inj?.w>6))));p.age=age;p.pot=0;p.con={yrs:3,sal:0};const r=rawAt(o),was=raw;for(let i=0;i<200;i++){const d=r-raw(p);if(Math.abs(d)<.01)break;for(const k in p.att)p.att[k]=clamp(p.att[k]+d*.6,.1,10)}p.con.sal=market(p);return playerValue(p)};
const third=Math.max(...L.picks.filter(k=>k.r===3).map(pickValue)),first=avg(L.picks.filter(k=>k.r===1&&k.y===L.year+1),pickValue);
for(const p of all)if(p.pos==='K')check(playerValue(p)<third,'a kicker is worth less than a good third: '+full(p)+' '+playerValue(p));
check(v('QB',95,27)>v('WR',95,26)&&v('WR',95,26)>v('RB',95,25)&&v('RB',95,25)>v('K',95,27)*8,'positions');
check(v('RB',92,24)>v('RB',92,27)*1.5&&v('RB',92,27)>v('RB',92,30)*1.5,'runners fade first');check(v('QB',92,30)>v('QB',92,34)*1.4,'passers fade late');
check(v('WR',95,26)>v('WR',90,26)*1.25&&v('WR',90,26)>v('WR',85,26)*1.4,'every point of overall counts');
const was=L.tv;delete L.tv;const k=all.filter(p=>p.pos==='K').sort((a,b)=>raw(b)-raw(a))[0],old=playerValue(k);L.tv=was;check(old>playerValue(k)*2,'a league from before keeps the old prices');
console.log('average first',first.toFixed(0),'· 95 at each spot:',['QB','WR','OT','DL','DB','LB','TE','IOL','RB','K'].map(x=>x+' '+v(x,95,26).toFixed(0)).join(', '));
// Every team in turn, one team alone has too few such swaps. Any position for any position: fair one for one swaps are as likely a yes at two different spots as at the same one.
L.online=0;L.mode='franchise';L.auto=0;L.me=5;const yes=(same)=>{let n=0,k=0;for(const m of L.teams){L.me=m.id;for(const a of roster(m.id))for(const t of L.teams)if(t.id!==m.id)for(const b of roster(t.id)){if((a.pos===b.pos)!==same||'QB K'.includes(a.pos)||'QB K'.includes(b.pos))continue;const x=playerValue(a),y=playerValue(b);if(x<12||y<12||x/y<1.12||x/y>1.3)continue;n++;if(tradeEval(t.id,[a.id],[b.id]).ratio>=1)k++}}L.me=5;return k/n};
const tvWas=L.tv,share=()=>[true,false].map(yes);const now=share();L.online=1;L.tv=2;const before=share();L.online=0;L.tv=tvWas;const pc=a=>a.map(x=>Math.round(x*100)+'%').join(' and ');
console.log('fair swaps they accept, same spot and different spots: before',pc(before)+', now',pc(now));check(now[0]-now[1]<.12,'no push to the same spot');
const kinds=()=>{let same=0,n=0;for(const p of roster(5).filter(p=>!p.res&&p.pos!=='K'&&playerValue(p)>12).slice(0,8))for(const o of withPicksPriced(()=>findOffers([p.id])))for(const id of o.theirs){const a=asset(id);if(!isPick(a)){n++;if(a.pos===p.pos)same++}}return same/n};const kNow=kinds();L.online=1;L.tv=2;const kWas=kinds();L.online=0;L.tv=tvWas;
console.log('finder offers at the same spot: before',Math.round(kWas*100)+'%, now',Math.round(kNow*100)+'%');
// A real package lands a star, a pile of backups does not, and every offer is one they accept.
{const r=roster(5).filter(p=>p.pos!=='K'&&p.pos!=='QB').sort((a,b)=>playerValue(b)-playerValue(a)),ks=L.picks.filter(k=>k.own===5&&k.r===1).map(k=>k.id),pack=[r[1].id,r[2].id,...ks.slice(0,2)],o=withPicksPriced(()=>findOffers(pack)),pile=r.slice(-9).map(p=>p.id),best=a=>Math.max(0,...a.flatMap(x=>x.theirs).map(asset).map(x=>isPick(x)?pickValue(x):playerValue(x))),top=Math.max(...r.slice(1,3).map(playerValue));
check(o.some(x=>x.big)&&best(o)>top*1.8,'a star for a package '+best(o)+' '+top);check(o.every(x=>tradeEval(x.tid,x.mine,x.theirs).ratio>=1&&!tradeProblem(x.tid,x.mine,x.theirs)),'every offer is a yes');check(best(withPicksPriced(()=>findOffers(pile)))<15,'nine backups bring nothing big');}
// Trading the only passer away for something else goes through, and the computer team fills its own hole.
kickoffSeason();for(const p of Object.values(L.pl))if(!p.ir)p.inj=null;/* injured players cannot be traded */const tq=L.teams.find(t=>t.id!==5&&roster(t.id).filter(p=>p.pos==='TE').length===1)||L.teams[6],te=roster(tq.id).find(p=>p.pos==='TE'),wr=roster(5).filter(p=>p.pos==='WR').sort((a,b)=>playerValue(b)-playerValue(a))[0];for(const p of Object.values(L.pl))if(p.con)p.con.sal=Math.min(p.con.sal,2);
check(tradeProblem(tq.id,[wr.id],[te.id])==='','a receiver for a tight end: '+tradeProblem(tq.id,[wr.id],[te.id]));doTrade(tq.id,[wr.id],[te.id]);check(activeN(tq.id,'TE')>=1,'they sign a tight end');
const mine=roster(5).filter(p=>p.pos==='IOL'&&!p.inj).map(p=>p.id),k2=L.picks.find(k=>k.own===7).id;check(/short at/.test(holeSoon(5,mine,[k2])),'you hear about the hole');check(tradeProblem(7,mine,[k2])==='','and may still do it: '+tradeProblem(7,mine,[k2]));doTrade(7,mine,[k2]);check(rosterProblem()==='','and can still play: '+rosterProblem());
console.log('PASS trade values');
`);
