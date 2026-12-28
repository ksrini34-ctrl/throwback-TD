require('./load.cjs')(`
const rndSeed=(seed)=>()=>{seed|=0;seed=seed+0x6D2B79F5|0;let t=Math.imul(seed^seed>>>15,1|seed);t=t+Math.imul(t^t>>>7,61|t)^t;return ((t^t>>>14)>>>0)/4294967296};
Math.random=rndSeed(86753);
const n=+(process.argv[2]||180);
function sample(college,real=false){
 if(college)collegeCreate(0,1);else {createLeague(5,1,1);if(real)r23RealRoster();}
 L.auto=1;L.set.style='realistic';let sum={},pos={},teams=[],by={},rows=[],leads={};
 for(let i=0;i<n;i++){const h=i%L.teams.length,a=(h+1+Math.floor(i/L.teams.length)*13+i%17)%L.teams.length;if(a===h)continue;const G=simOut(newGame(h,a));check(G.over&&G.sc.every(Number.isFinite),'finite score'); G.tm.forEach((sd,j)=>{const s={pts:G.sc[j],n:G.tot[j].n};for(const k of POS){for(const p of Object.keys(G.box).map(P).filter(p=>p&&p.tid===sd.tid&&p.pos===k)){const b=G.box[p.id]||{};check(Object.values(b).every(Number.isFinite),'finite box');pos[k]||={}; for(const [key,val] of Object.entries(b)){if(key.endsWith('lg')||key==='fgl')continue;pos[k][key]=(pos[k][key]||0)+val;s[key]=(s[key]||0)+val;}const z=leads[p.id]||=( {pos:k,spot:p.spot,stat:{},games:0});z.games++;for(const [key,val] of Object.entries(b))z.stat[key]=(z.stat[key]||0)+val;}} for(const [k,v] of Object.entries(s))sum[k]=(sum[k]||0)+v;rows.push(s); const m=by[sd.c.os]||={n:0,pa:0,ra:0};m.n++;m.pa+=s.pa||0;m.ra+=s.ra||0;});
 for(const p of [...Object.values(L.pl),...Object.values(L.nflDepth||{})]){delete p.inj;p.cond=100;}
 }
 const N=rows.length, round=x=>Math.round(x*100)/100, a=Object.fromEntries(Object.entries(sum).map(([k,v])=>[k,round(v/N)]));
 const shares=Object.fromEntries(Object.entries(pos).map(([k,s])=>[k,Object.fromEntries(Object.entries(s).map(([k,v])=>[k,round(v/N)]))]));
 console.log(college?'FBS':real?'NFL REAL':'NFL FICTION',N,JSON.stringify(a));console.log('BY POSITION', JSON.stringify(shares));console.log('SCHEMES',JSON.stringify(Object.fromEntries(Object.entries(by).map(([k,s])=>[k,[s.n,round(s.pa/s.n),round(s.ra/s.n)]]))));
 console.log('50+ pass team games',round(rows.filter(s=>s.pa>=50).length/N*100),'YPA',round(sum.py/sum.pa),'YPC',round(sum.ry/sum.ra),'completion',round(sum.pc/sum.pa),'FG%',round(sum.fgm/sum.fga));return {a,shares,N,rows};
}
sample(false);sample(true);if(process.argv.includes('real'))sample(false,true);
`);
