// What players are worth in a trade: overall, age, position, and online leagues that have not moved to these prices yet.
require('./load.cjs')(`
olMake(true);check(L.tv===2&&newPrices(),'a new league has the new prices');
const all=Object.values(L.pl).filter(p=>p.tid>=0&&p.con),v=(pos,o,age,nat)=>{const p=JSON.parse(JSON.stringify(all.find(p=>p.pos===pos&&(!nat||p.nat===nat)&&!(p.inj?.w>6))));p.age=age;p.pot=0;p.con={yrs:3,sal:0};const r=rawAt(o),was=raw;for(let i=0;i<200;i++){const d=r-raw(p);if(Math.abs(d)<.01)break;for(const k in p.att)p.att[k]=clamp(p.att[k]+d*.6,.1,10)}p.con.sal=market(p);return playerValue(p)};
const third=Math.max(...L.picks.filter(k=>k.r===3).map(pickValue)),first=avg(L.picks.filter(k=>k.r===1&&k.y===L.year+1),pickValue);
for(const p of all)if(p.pos==='K')check(playerValue(p)<third,'a kicker is worth less than a good third: '+full(p)+' '+playerValue(p));
check(v('QB',95,27)>v('WR',95,26)&&v('WR',95,26)>v('RB',95,25)&&v('RB',95,25)>v('K',95,27)*8,'positions');
check(v('RB',92,24)>v('RB',92,27)*1.5&&v('RB',92,27)>v('RB',92,30)*1.5,'runners fade first');check(v('QB',92,30)>v('QB',92,34)*1.4,'passers fade late');
check(v('WR',95,26)>v('WR',90,26)*1.25&&v('WR',90,26)>v('WR',85,26)*1.4,'every point of overall counts');
const was=L.tv;delete L.tv;const k=all.filter(p=>p.pos==='K').sort((a,b)=>raw(b)-raw(a))[0],old=playerValue(k);L.tv=was;check(old>playerValue(k)*2,'a league from before keeps the old prices');
console.log('average first',first.toFixed(0),'· 95 at each spot:',['QB','WR','OT','DL','DB','LB','TE','IOL','RB','K'].map(x=>x+' '+v(x,95,26).toFixed(0)).join(', '));
console.log('PASS trade values');
`);
