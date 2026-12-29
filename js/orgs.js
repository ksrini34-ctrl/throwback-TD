// Some franchises are run better than others. Without this every team spends the same money equally well, and after about five
// simulated years all 32 are average. A well run team pays a little less for the same player, brings its young men along faster
// and is fooled less often on draft day. How well a team is run drifts from year to year, so good stretches end and bad ones do too.
const ORG = { keep: .8, price: .22, dev: .4, pot: .11, eye: .35 }; // keep: how much of it carries over to the next year
const orgRoll = () => clamp(gauss(0, Math.sqrt(1 - ORG.keep ** 2)), -1.5, 1.5);
// New leagues and older saves: a strong roster is a sign of a well run team, but no proof.
function orgStart() {
  const r = L.teams.map(t => teamRate(t.id)), m = avg(r, x => x), sd = Math.sqrt(avg(r, x => (x - m) ** 2)) || 1;
  for (const t of L.teams) t.org = r2(clamp((r[t.id] - m) / sd * .7 + gauss(0, .7), -2, 2));
}
function orgYear() { if (L.teams.some(t => t.org === undefined)) return orgStart(); for (const t of L.teams) t.org = r2(clamp(t.org * ORG.keep + orgRoll(), -2, 2)); }
// 0 is average, 1 clearly good, -2 a mess. A team run by a person gets nothing: how well it does is up to him. College has its own programs.
const orgOf = tid => !L || L.college || !(tid >= 0) || tid >= 32 || isMine(tid) ? 0 : T(tid).org || 0;
{
  const parts = askParts; askParts = function (p, tid) { const out = parts(p, tid), o = p.career ? 0 : orgOf(tid); if (o) out.push([o > 0 ? 'A well run team' : 'A badly run team', 1 - ORG.price * o]); return out; };
  const rate = v21DevRate; v21DevRate = function (p) { return rate(p) * (p.career ? 1 : 1 + ORG.dev * orgOf(p.tid)); };
  const push = pushes; pushes = function (p, g, of) { const out = push(p, g, of), v = p.career ? 0 : ORG.pot * orgOf(p.tid); if (Math.abs(v) >= .015) out.push([v > 0 ? 'the team brings players along well' : 'the team is poor at developing players', v]); return out; };
  const open = createLeague; createLeague = function (...a) { const r = open(...a); orgStart(); return r; };
  const load = updateLeague; updateLeague = function (...a) { load(...a); if (!L.college && L.teams.some(t => t.org === undefined)) orgStart(); };
  const end = startOffseason; startOffseason = function (...a) { end(...a); if (!L.college) orgYear(); };
}
