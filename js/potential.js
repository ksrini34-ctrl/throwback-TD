// Real quarterbacks' arms and accuracy, and a fresh potential for every player (KS, 2027-01-01).
// L.pv 2 marks a league that has them. Single-player saves get it when they open; new leagues have it from the start.
// Online leagues under way get it from the "up" move at the end of this file.

// [arm, accuracy], 1 to 10 among pro quarterbacks, set by hand. Like QB_MOVE, the stored number is not changed, so overalls and trades stay as they were.
const QB_THROW = Object.fromEntries(('Josh Allen 10 8.4|Patrick Mahomes 9.8 9|Justin Herbert 9.8 8.6|Matthew Stafford 9.4 8.8|Joe Burrow 8.4 9.8|Lamar Jackson 8.8 8.4|Drake Maye 9.2 9|Caleb Williams 9.4 7|Jordan Love 9.2 7.4|Trevor Lawrence 9.1 7|Dak Prescott 8.3 8.6|Jared Goff 7.8 9.2|Brock Purdy 7.2 9.2|Jayden Daniels 8.2 8|Jalen Hurts 8.2 7.4|C.J. Stroud 8.4 7.8|Sam Darnold 8.8 7.6|Baker Mayfield 8.4 7.4|Bo Nix 7.8 7.2|Bryce Young 6.8 6.8|Kyler Murray 8.8 7.2|Anthony Richardson 9.9 2.2|Jaxson Dart 8 6.4|Fernando Mendoza 8.2 6.8|Cam Ward 8.8 5.8|Tyler Shough 8.6 6.2|Kirk Cousins 7 7.8|Geno Smith 8.4 7.4|Aaron Rodgers 8.6 7.8|Daniel Jones 7.6 7|Malik Willis 9 6.2|Mac Jones 6.2 7.4|Michael Penix Jr. 9.4 5.8|J.J. McCarthy 8.4 4.6|Justin Fields 8.6 4.8|Shedeur Sanders 6.8 5.8|Deshaun Watson 7.2 4.6|Jacoby Brissett 7.6 5.8|Tua Tagovailoa 6.4 8|Russell Wilson 7.8 6.4|Joe Flacco 8.8 4.8|Andy Dalton 6.4 6.2|Jameis Winston 8.6 4.4|Gardner Minshew 6.2 6|Jimmy Garoppolo 6.4 6.8|Marcus Mariota 7.2 6.2|Tyrod Taylor 7.4 5.4|Drew Lock 8.6 4.4|Tyler Huntley 6.6 5.8|Joshua Dobbs 7 4.6|Mason Rudolph 7.4 5.2|Davis Mills 8 4.8|Spencer Rattler 8.2 5|Kenny Pickett 6.6 5|Will Levis 9.4 3.4|Jarrett Stidham 7.6 4.8|Mitchell Trubisky 7.4 5|Sam Howell 8.2 4.4|Aidan O\'Connell 7.4 5.2|Tanner McKee 8.2 5.6|Tyson Bagent 6.4 5.2|Quinn Ewers 7 5.4|Will Howard 7.2 5|Riley Leonard 7.2 4.6|Michael Pratt 6.6 4.4|Carson Beck 7.8 5.6|Cade Klubnik 7.2 5.2|Kyle Allen 6.8 4.4|Kyle McCord 7.2 4.4|Jalen Milroe 8.8 2.8|DJ Uiagalelei 8.6 2.8|Kedon Slovis 5.8 4|Stetson Bennett 6 4.2|Tommy DeVito 6.2 4.6|Jalon Daniels 6.2 3.8').split('|').map(r => { const w = r.split(' '), c = +(+w.pop() - .5).toFixed(1), a = +w.pop(); return [w.join(' '), [a, c]]; }));
const potNewRules = () => !L?.online || L.pv >= 2;
const byCommissioner = p => L?.clog?.some(c => c.k === 'rate' && c.x.includes(' ' + full(p) + ' ('));
const qbStart = new Map(); // what the game first gave a real quarterback: what he has gained or lost since counts on top of the hand number
function qbThrow(p, k) {
  const v = p.att?.[k], real = v !== undefined && p.pos === 'QB' && !p.career && p.nflRef !== undefined && potNewRules() && QB_THROW[full(p)];
  if (!real || byCommissioner(p)) return v;
  if (!qbStart.has(p.nflRef)) qbStart.set(p.nflRef, nfl252Attributes(NFL2026.bios[p.nflRef], p.pos, p.spot));
  return clamp(real[k === 'arm' ? 0 : 1] + v - qbStart.get(p.nflRef)[k], 1, 10);
}
{ const old = qbMove; qbMove = (p, k) => k === 'arm' || k === 'acc' ? qbThrow(p, k) : old(p, k); }

// ---- potential ----
// How many overall points a player can still add: mostly age, then where he was drafted, then something of his own. From 28 he is what he is.
const POT_ROOM = { 21: 13, 22: 11, 23: 9, 24: 7, 25: 5, 26: 3, 27: 2 };
// Young players whose ceilings are set by hand, as an overall.
const POT_SET = { 'Drake Maye': 99, 'Caleb Williams': 96, 'Jayden Daniels': 95, 'C.J. Stroud': 92, 'Bryce Young': 88, 'Bo Nix': 87, 'Jaxson Dart': 89, 'Cam Ward': 88, 'Fernando Mendoza': 90, 'J.J. McCarthy': 82, 'Michael Penix Jr.': 85, 'Anthony Richardson': 83, 'Shedeur Sanders': 80, 'Tyler Shough': 83, 'Malik Nabers': 97, 'Marvin Harrison Jr.': 93, 'Rome Odunze': 93, 'Brock Bowers': 99, 'Bijan Robinson': 99, 'Jahmyr Gibbs': 99, 'Ashton Jeanty': 97, 'Jeremiyah Love': 94, 'Travis Hunter': 94, 'Abdul Carter': 96, 'Mason Graham': 94, 'Jalen Carter': 98, 'Will Anderson Jr.': 99, 'Carnell Tate': 93, 'Arvell Reese': 96, 'Tetairoa McMillan': 95, 'Colston Loveland': 93, 'Tyler Warren': 93, 'Joe Alt': 98, 'Quinyon Mitchell': 96, 'Cooper DeJean': 94 };
function potRoll(p) {
  const s = raw(p), college = !!L.college, now = ovrOf(s, college); if (p.age > 27) return s;
  const b = p.nflRef !== undefined ? NFL2026.bios[p.nflRef] : null, d = b && nflDraft(b), id = b ? 'ref' + p.nflRef : p.id + p.fn + p.ln;
  const pedigree = d?.n ? d.n <= 10 ? 1.3 : d.n <= 32 ? 1.15 : d.n <= 105 ? 1 : .8 : d ? .65 : p.dr ? [1, 1.2, 1.05, .95, .75][p.dr.r] || 1 : .9;
  let room = (POT_ROOM[Math.max(21, p.age)] + Math.max(0, 21 - p.age) * 1.5) * pedigree * (.15 + compHash('pot2 ' + id) * 1.3);
  if (compHash('boom2 ' + id) > .94 && p.age <= 25) room += 7; // now and then somebody has far more in him
  if (now > 85) room *= .6;
  const goal = Math.max(now, Math.round(b && POT_SET[nfl250Name(b)] || Math.min(99, now + room)));
  return goal <= now ? s : clamp(rawAt(goal, college), s, 5);
}
function potRedo() {
  if (L.pv >= 2) return; L.pv = 2;
  for (const p of [...Object.values(L.pl), ...Object.values(L.nflDepth || {})]) if (!p.career && p.tid >= -1 && p.id !== L.career?.pid && p.pk === undefined) p.pot = potRoll(p);
}
{ const old = createLeague; createLeague = function (...a) { const r = old.apply(this, a); delete L.pv; potRedo(); return r; }; }
{ const old = collegeCreate; collegeCreate = function (...a) { const r = old.apply(this, a); potRedo(); return r; }; }
{ const old = updateLeague; updateLeague = function (...a) { const r = old.apply(this, a); if (!L.online) potRedo(); return r; }; }

// Online leagues under way get both through an "up" move, v 321 (KS, 2027-01-01). Every device replays it at the same place, and potRoll uses no dice.
{ const old = olGm; olGm = m => { const r = old(m); if (m.get?.t !== 'up' || !(m.get.v >= 321) || L.pv >= 2) return r; potRedo(); NEED.key = ''; return true; }; }
