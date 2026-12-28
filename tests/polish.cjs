const run=require('./load.cjs');
run(`
createLeague(5,1,1);L.mode='franchise';L.qa=1;L.auto=0;kickoffSeason();save();
check(L.created>0,'new creation timestamp');check(saves()[0].seasons===0,'save metadata');check(polRosterScreen().includes('Depth chart'),'depth screen');
let p=roster(me())[0];check(polRosterScreen().includes(esc(full(p))),'player in depth chart');
polFavorites().push(p.id);UI.polRos='favorites';check(polRosterScreen().includes(esc(full(p))),'favorite view');UI.polRos='all';
let g=myGame();if(!g)finishWeek();g=myGame();bookResult(g,simOut(newGame(g.h,g.a,{})));
check(Object.keys(polData().boxes).length>0,'recorded play-by-play box');
check(Object.keys(polData().vs).length>0,'actual head to head');for(const [k,n] of polLeagueTabs){UI.polLeague=k;check(polLeagueBody().length>60,'league '+k);}
for(const k of ['timeline','rosters','best','rival','pairs']){UI.polDyn=k;check(polDynBody().length>60,'dynasty '+k);}
UI.s231Tab='theme';check(polSettings().includes('Classic retro'),'presentation preferences');UI.s231Tab='career';
let c=roster(me()).find(x=>x.res&&roster(me()).some(y=>!y.res&&x.pos===y.pos));if(c){let d=roster(me()).find(y=>!y.res&&c.pos===y.pos);polSwap(d.id,c.id);check(c.res===false&&d.res===true,'same-position depth swap');}
for(const mode of ['player','coach']){v2Begin({mode,tier:'great',atts:v2SeedBuild(V2TIERS[1]),role:'oc',name:'Test Career',team:5,life:false,diff:1,college:'Texas',background:'Walk-on'});if(mode==='player'){check(L.career.college==='Texas','college saved');L.career.rookieSigned=true;check(polGraph().includes('<svg'),'career development chart');}v2PrepRoster();kickoffSeason();UI.v2tab='home';check(v2CareerPage().length>100,'mode dashboard '+mode);if(mode==='coach'){check(polUnit().includes('Unit comparison'),'coach scouting / unit comparison');check(polCoachProfile().includes('Specialty'),'coach specialty');}if(mode==='player'){const h=v2HistoryPage();check(h.includes('Career development'),'history chart');}}
console.log('PASS polish UI, creation metadata, favorites, league, history, swap, college, chart and coaching views');
`);
