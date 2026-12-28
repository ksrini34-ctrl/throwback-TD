const run=require('./load.cjs'); run(`
createLeague(18,1,1); L.mode='franchise'; save(); const original=localStorage.getItem(slot);check(r23Validate(original).L.me===18,'valid save');let bad=false;try{r23Validate('{"L":{"teams":[]}}')}catch{bad=true}check(bad,'reject malformed');
check(r23Usage().n>0,'usage');
check(v2ModePage().includes('Exhibition'),'fourth mode');
check(r23Common().includes('Throw assistance'),'shared options');
UI.r23ex={src:'nfl',mine:18,opp:14,home:1,q:120,kit:'alt',diff:1};
R23.ex={L,id:NEXT_ID,slot};const g=r23ExBuild(UI.r23ex);check(g.h===18&&g.a===14,'matchup');check(L.realCount>500,'NFL named starters');check(roster(18).some(p=>p.realKey),'Dallas roster');check(tname(18)==='Dallas Cowboys','NFL team name');check(kits(18,14)[0].j===T(18).c2,'alternate color');save();check(localStorage.getItem(slot)===original,'exhibition save isolation');
let G=simOut(newGame(g.h,g.a,{Q:120,spp:11}));check(G.over,'NFL game simulation');
L=R23.ex.L;NEXT_ID=R23.ex.id;R23.ex=null;
const x=r23ExBuild({...UI.r23ex,src:slot});check(x.h===18,'saved franchise exhibition');check(L!==JSON.parse(ttSaveDecode(original)).L,'copy loaded');
check(r23Directory().includes('Player directory'),'directory');
for(const f of require('fs').readdirSync('tests/saves')){const raw=require('zlib').gunzipSync(require('fs').readFileSync('tests/saves/'+f)).toString();const d=r23Validate(raw);loadSave(JSON.stringify(d));check(L.teams.length===32,'legacy fixture '+f);}
console.log('PASS reliability, NFL roster, exhibition isolation, game simulation, uniform and directory');
`);
