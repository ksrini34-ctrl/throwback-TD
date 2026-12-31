// Dynamic trade model, injuries, version gating, and trade-screen markup.
require('./load.cjs')(String.raw`
olMake(true); check(L.tv===15 && formulaTrade(), 'new shared league uses formula');
const p0 = roster(5).find(p => p.pos==='WR');
const sample=(pos,o,age=25,yrs=3,salary=0,pot=null)=>{
  const p=structuredClone(Object.values(L.pl).find(p=>p.pos===pos && p.con));
  setSkill(p,rawAt(o)); p.age=age;p.pot=pot??raw(p);p.inj=null;
  p.con={yrs,sal:salary||market(p)};return p;
};
const worth=(...a)=>playerValue(sample(...a));
const base=sample('WR',88); const copy=structuredClone(base);
copy.id=999999;copy.nflRef=-999;copy.name='Different identity';copy.first='Different';copy.last='Name';copy.tradeValue=9999;
check(Math.abs(playerValue(base)-playerValue(copy))<1e-9,'identity and assigned trade value ignored');
for (let o=72;o<97;o++) check(worth('WR',o+1)>worth('WR',o),'smooth increasing skill '+o);
check(worth('QB',95)>worth('WR',95)&&worth('WR',95)>worth('RB',95)&&worth('RB',95)>worth('K',95),'position importance');
check(worth('WR',90,25)>worth('WR',90,32)&&worth('RB',90,25)>worth('RB',90,31),'age decline');
check(worth('WR',85,22,3,0,5)>worth('WR',85,22),'potential raises young value');
check(worth('WR',90,25,4,3)>worth('WR',90,25,1,3),'contract control matters');
check(worth('WR',90,25,4,3)>worth('WR',90,25,4,20),'expensive contract lowers value');
check(worth('WR',75,25,4,30)<0,'bad contracts can be negative');
const injured=structuredClone(base);injured.inj={w:10};check(playerValue(injured)<playerValue(base),'long injury decreases value');
const calc=formulaValue(base);check(Math.abs(calc.total-playerValue(base))<1e-9,'all consumers use same formula');
for(const p of Object.values(L.pl))check(Number.isFinite(playerValue(p)), 'finite value '+p.id);
check(worth('WR',90)>pickAt(2)(.5) && worth('WR',80)<pickAt(2)(.5),'pick scale');
L.tv=14;const legacy=playerValue(base);check(!formulaTrade() && legacy!==calc.total,'older online prices replay unchanged');
check(injuryRate()===1,'legacy injury probability unchanged');L.tv=15;
base.cond=100;L.olset={inj:1};check(Math.abs(injuryOdds(base,.0065)-injRisk(base)*.0065*.4)<1e-12,'60% lower injury chance');
check(injuryWeight(INJ.find(j=>j[0]==='torn ACL'))===1,'major injury weight halved');
L.olset.inj=0;check(injuryOdds(base,.5)===0,'injury off setting still works');L.olset.inj=1;
L.online=0;L.auto=0;L.me=5;L.mode='franchise';UI.sub.ts='';UI.tr={tid:6,mine:[],theirs:[]};
const mine=roster(5).find(p=>p.pos==='WR'&&healthy(p)),theirs=roster(6).find(p=>p.pos==='WR'&&healthy(p));
UI.tr.mine=[mine.id];UI.tr.theirs=[theirs.id];
const e=tradeEval(6,UI.tr.mine,UI.tr.theirs); check(Number.isFinite(e.ratio)&&Number.isFinite(e.get)&&Number.isFinite(e.give),'trade uses calculated totals');
const html=V.trade();check(html.includes('Base trade value')&&html.includes(' pts')&&html.includes('Make offer'),'trade table shows value and retains controls');
console.log('PASS formula valuation, version compatibility, injury tuning, trade UI');
`);
