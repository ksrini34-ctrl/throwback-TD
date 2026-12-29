// Ratings (KS, 2026-12-29): the scale itself is ovrOf() and avgAtt() in data.js. Overalls that older versions wrote down (season histories,
// yearbooks, development charts, draft boards) were on the old scale, 35 + 13 * raw. They are moved to the new one once, when a save opens,
// so an old season and a new one can be compared. L.ovr2 marks a league that is already on the new scale.
function moveOveralls() {
  if (L.ovr2) return; L.ovr2 = 1;
  const pro = o => Number.isFinite(o) ? ovrOf((o - 35) / 13, false) : o, col = o => Number.isFinite(o) ? ovrOf((o - 35) / 13, true) : o, here = L.college ? col : pro, each = (a, f) => { for (const x of a || []) if (x) x.ovr = f(x.ovr); };
  each(L.career?.history, pro); each(L.collegeCareer?.history, col);
  for (const o of [L.career?.collegeOrigin]) if (o) { each(o.history, col); o.collegeOverall = col(o.collegeOverall); o.nflOverall = pro(o.nflOverall); }
  for (const p of Object.values(L.pl)) for (const x of p.c270Dev || []) x[2] = here(x[2]);
  for (const x of L.preview270?.snap || []) for (const rows of Object.values(x.rows || {})) for (const r of rows) { r[5] = here(r[5]); r[6] = here(r[6]); }
  for (const y of L.preview270?.program302?.years || []) each(y.roster, col);
  for (const x of L.college?.draft270 || []) { x.ovr = col(x.ovr); if (x.nflOvr) x.nflOvr = pro(x.nflOvr); }
  const d = L.polish; if (d) { each(d.qb, pro); for (const y of d.years || []) each(y.roster, pro); for (const k in d.ratingBase || {}) d.ratingBase[k] = P(+k) ? here(d.ratingBase[k]) : d.ratingBase[k]; }
}
{ const old = updateLeague; updateLeague = function (...a) { const r = old.apply(this, a); moveOveralls(); return r; }; }
{ const old = createLeague; createLeague = function (...a) { const r = old.apply(this, a); L.ovr2 = 1; return r; }; }
{ const old = collegeCreate; collegeCreate = function (...a) { const r = old.apply(this, a); L.ovr2 = 1; return r; }; }
