// Development curves (KS, 2027-01-01: "I need better curves and some players who grow faster than others").
// Every player has one of five types, fixed by his id, so it needs no dice and no saved field. L.dc marks a league that uses them:
// new leagues from the start, single-player saves when they open (their ratings do not move until the next offseason).
// Online leagues under way keep the old curves, so their earlier moves replay the same.
// rate: how fast he closes the gap to his potential at ages 21 and under, 22, 23 ... the last number holds from there. stop: last age of growth.
const DEV_CURVES = {
  rapid: { share: .08, name: 'Fast riser', say: 'He picks things up much faster than most.', stop: 26, rate: [2.1, 2, 1.8, 1.5, 1.1, .8, .5] },
  early: { share: .18, name: 'Early bloomer', say: 'Big steps in his first years, then he levels off early.', stop: 25, rate: [1.6, 1.6, 1.35, .9, .55, .35] },
  steady: { share: .45, name: 'Steady', say: 'A little better every year.', stop: 26, rate: [1.1, 1.1, 1.05, .95, .8, .65, .45] },
  late: { share: .17, name: 'Late bloomer', say: 'Slow at first. His best jumps come at 24 to 27.', stop: 28, rate: [.45, .5, .7, 1.25, 1.5, 1.35, 1.05, .75] },
  slow: { share: .12, name: 'Slow developer', say: 'It takes him a long time, and he may never get all the way.', stop: 26, rate: [.55, .55, .6, .6, .55, .45, .35] },
};
function devCurve(p) {
  let h = compHash('curve ' + p.id);
  for (const c of Object.values(DEV_CURVES)) if ((h -= c.share) < 0) return c;
  return DEV_CURVES.steady;
}
const curveOn = p => !!L?.dc && !p.career;
function curveRate(p) { const r = devCurve(p).rate; return r[clamp(p.age - 21, 0, r.length - 1)]; }
{ const old = createLeague; createLeague = function (...a) { const r = old.apply(this, a); L.dc = 1; return r; }; }
{ const old = collegeCreate; collegeCreate = function (...a) { const r = old.apply(this, a); L.dc = 1; return r; }; }
{ const old = updateLeague; updateLeague = function (...a) { const r = old.apply(this, a); if (!L.online) L.dc = 1; return r; }; }
{ const old = plRatings; plRatings = function (p) { const h = old(p), c = curveOn(p) && p.age <= devCurve(p).stop && devCurve(p); return c ? h + foNote(`Development: ${c.name}. ${c.say}`) : h; }; }
