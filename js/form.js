// Dynamic ratings: after every game a player's overall can move a little, by how he has been playing. hotPts() in data.js reads it.
// A game counts by how far his game score is from what a player of his level usually gets at his position (FORM: average raw rating, average score,
// score per point of raw rating, usual spread), so a star has to play like a star to stay level. Old games fade: each new one keeps 78% of what was there.
// At most 3 points either way. What is left at the end of the season becomes part of his rating in the offseason (js/offseason.js), then it starts from zero. Kept as p.dy = [year, points]. Test: node tests/form.cjs
const FORM = { QB: [2.7, 5.3, .77, 1.9], RB: [2.3, 5.8, .73, 1.3], TE: [2.8, 5.25, .38, 1.1], WR: [2.5, 5.5, .42, 1.25], OT: [2.6, 5.25, .47, 1.85], IOL: [2.3, 5, .46, 1.9], DL: [2.7, 6, .36, 1.35], LB: [2.2, 6.3, .38, 1.1], DB: [2.8, 6.1, .44, 1.3], K: [2.65, 6.1, .13, 1.4] };
const FORM_KEEP = .78, FORM_STEP = .7;
function formGame(G) {
  for (const id in G.box) {
    const p = P(id), f = p && !p.rand && FORM[p.pos]; if (!f) continue;
    const d = clamp((gameScore(p.pos, G.box[id]) - f[1] - f[2] * (raw(p) - f[0])) / f[3], -2.5, 2.5);
    p.dy = [L.year, Math.round(clamp((p.dy?.[0] === L.year ? p.dy[1] : 0) * FORM_KEEP + d * FORM_STEP, -3.4, 3.4) * 100) / 100];
  }
}
{ const old = bookResult; bookResult = function (g, G) { const r = old(g, G); if (!allStarTeam(g.h) && !allStarTeam(g.a)) formGame(G); return r; }; }
{ const old = collegeBook; collegeBook = function (g, G) { const r = old(g, G); formGame(G); return r; }; }
