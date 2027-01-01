// An online league from before 4.6.0 gets the one-step ratings change, set 313 and the two-way player at its next sim. About 20 s.
require('./load.cjs')(`
OL.rest=()=>Promise.resolve();OL.info={people:[{tid:3,name:'A'},{tid:9,name:'B'}]};
(async()=>{
 olMake(true);const by=r=>Object.values(L.pl).find(p=>p.nflRef===r);
 // back to what a league from before looked like
 delete L.gv;L.rt=312;delete L.osw;for(const p of Object.values(L.pl)){if(p.nflSkillVersion===313){const b=nflBioFor(p);if(b){p.nflSkillVersion=312;p.att=nfl252Attributes(b,p.pos,p.spot,312)}}delete p.two}
 kickoffSeason();L.week=1;
 const h=by(819),w=by(126);console.log('before',ovrOf(raw(w)),oneStep(),h.two);check(ovrOf(raw(w))<70&&!oneStep(),'old league');
 L=JSON.parse(JSON.stringify(L));await olSim('four');const W=by(126),H=by(819);
 console.log('after',ovrOf(raw(W)),'Hunter',H.two,H.att.sta,ovrOf(raw(H)),L.gv,L.rt,JSON.stringify(L.osw),L.phase,L.week);
 check(oneStep()&&L.rt===313&&ovrOf(raw(W))===70&&H.two==='WR'&&H.att.sta===10,'new rules and ratings');
 const at={};for(const p of Object.values(L.pl))at[p.id]=raw(p);await olSim('title');
 check(L.phase==='off'&&Object.values(L.pl).every(p=>at[p.id]===undefined||p.ry===L.year||Math.abs(raw(p)-at[p.id])<1e-9),'nobody changes in season');
 // a league that had 9 weeks of growth already
 L.phase='reg';L.week=10;check(osHad().w===9,'weeks had');
 console.log('PASS older online league');
})().catch(e=>{console.error(e);process.exit(1)});
`);
