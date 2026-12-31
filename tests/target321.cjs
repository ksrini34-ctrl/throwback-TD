require('./load.cjs')(String.raw`
olMake(true);L.online=0;L.me=5;L.auto=0;L.mode='franchise';
const eligible=roster(me()).filter(p=>healthy(p)&&!p.nflExtra&&!justSigned(p)&&p.pos!=='QB').sort((a,b)=>playerValue(b)-playerValue(a));
const a=eligible.slice(0,2).map(p=>p.id);let t=Date.now();const offers=findOffers(a);console.log('Finder two-player search:',Date.now()-t,'ms',offers.length,'offers');
check(offers.length>0&&offers.every(o=>tradeEval(o.tid,o.mine,o.theirs).ratio>=1&&!tradeProblem(o.tid,o.mine,o.theirs)),'finder returned legal accepted deals');
check(tradeRosterMemo===null&&tradeRawMemo===null&&tradeWorthMemo===null,'cache cleared');
const ps=Object.values(L.pl).filter(p=>p.tid>=0&&p.tid!==me()&&healthy(p)&&!p.nflExtra&&p.pos==='WR'&&playerValue(p)>15&&playerValue(p)<45).sort((a,b)=>playerValue(a)-playerValue(b));
let p,r;for(const x of ps.slice(0,12)){const k=targetPackages(x.tid,[x.id]);if(k.offers.length>=3){p=x;r=k;break;}}
check(p&&r.offers.length>=3,'multiple packages for one target');
console.log('Target',full(p),r.checked,'packages checked',r.offers.length,'solutions');
for(const o of r.offers){check(o.theirs.length===1&&o.theirs[0]===p.id,'target preserved');check(tradeEval(p.tid,o.mine,o.theirs).ratio>=1&&!tradeProblem(p.tid,o.mine,o.theirs),'real evaluator accepts');}
const one=r.offers[0].mine[0], protect=targetPackages(p.tid,[p.id],[],'all',[one]);check(protect.offers.every(o=>!o.mine.includes(one)),'protected asset excluded');
for(const mode of ['picks','players']){const z=targetPackages(p.tid,[p.id],[],mode);check(z.offers.every(o=>o.mine.every(id=>mode==='picks'?isPick(asset(id)):!isPick(asset(id)))),'asset-type filter '+mode);}
const lock=targetPackages(p.tid,[p.id],[one]);check(lock.offers.every(o=>o.mine.includes(one)),'current offer kept');
TP321.q=full(p);TP321.pos='All';TP321.team='All';check(targetRows321().includes('target321|'+p.id),'name search');
UI.tr={tid:p.tid,mine:[],theirs:[p.id]};UI.sub.ts='';check(V.trade().includes('Find packages'),'trade table button');
const snapshot=JSON.stringify(L.pl);resetTarget321();packageModal321();check(TP321.state.offers.length>0,'package modal populated');const renderBefore=render;render=()=>{};ACT.target321apply('0');render=renderBefore;check(UI.tr.mine.length>0&&JSON.stringify(L.pl)===snapshot,'application only edits offer, no trade executed');
L.online=1;OL.id='test';OL.tid=5;OL.info={people:[]};const online=targetPackages(p.tid,[p.id]);check(online.offers.every(o=>!olProblem(5,o.tid,o.mine,o.theirs)),'online cap and ownership checks');OL.id=null;L.online=0;L.week=15;L.phase='reg';check(!targetPackages(p.tid,[p.id]).offers.length,'deadline respected');
console.log('PASS finder speed, target search, package validity, exclusions, filters, locks, preview only, deadline');
`);
