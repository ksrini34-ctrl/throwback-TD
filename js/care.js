// Looking after players: injuries and rehab, mentors, and your scouts. No screens here, those are in care-ui.js.
// ---- injuries ----
// name, body part, shortest and longest weeks out, how common, whether he can choose to play with it
const INJ = [['ankle sprain', 'leg', 1, 3, 14, 1], ['high ankle sprain', 'leg', 3, 6, 6, 1], ['hamstring strain', 'leg', 1, 4, 13, 1], ['groin strain', 'leg', 1, 3, 8, 1], ['bruised ribs', 'body', 1, 2, 9, 1], ['back spasms', 'body', 1, 2, 7, 1], ['concussion', 'head', 1, 2, 9, 0], ['shoulder sprain', 'arm', 1, 4, 9, 1], ['broken finger', 'arm', 1, 3, 6, 1], ['broken hand', 'arm', 3, 6, 5, 0], ['knee sprain', 'knee', 2, 6, 9, 1], ['torn meniscus', 'knee', 5, 9, 4, 0], ['broken leg', 'leg', 10, 15, 1.4, 0], ['torn ACL', 'knee', 16, 24, 2, 0], ['torn Achilles', 'leg', 16, 26, 1.2, 0]];
const REHAB = [['Careful', 'Slower, but he comes back fully fresh'], ['Normal', 'The usual plan'], ['Push', 'Faster, with more risk of getting hurt again']];
const injOf = p => p.inj && INJ.find(x => x[0] === p.inj.n);
// Some bodies hold up better than others. It never changes, but every injury in the last seasons adds a little risk.
const durab = p => .7 + compHash('body' + p.id) * .65 + Math.min(3, (p.hi || []).length) * .1;
const durW = p => { const d = durab(p); return d < .85 ? 'Iron man' : d < 1.1 ? 'Sturdy' : d < 1.35 ? 'Average' : 'Fragile'; };
const injRisk = p => (L?.olset?.inj === 0 ? 0 : 1) * (p.pos === 'K' ? .15 : 1) * durab(p) * (p.sore ? 1.6 : 1) * (p.inj?.play ? 2.5 : 1) * (1 + (100 - p.cond) * .02); // 1 is an average, rested player
// Keep the durability/risk label meaningful; scale the actual probability instead.
const injuryRate = () => L?.online && (L.tv || 0) < 15 ? 1 : .40;
const injuryOdds = (p, base) => clamp(base * injRisk(p) * injuryRate(), 0, 1);
const injuryWeight = j => injuryRate() === 1 || j[2] < 10 ? j[4] : j[4] * .5;
const riskW = p => { const r = injRisk(p); return r < .95 ? 'Low' : r < 1.6 ? 'Medium' : r < 2.4 ? 'High' : 'Very high'; };
// What an injury takes off his ratings: while he plays with one, and for a while after a long one.
function hurtCost(p, a) { let v = 0; if (p.inj?.play) v += .4 + .7 * Math.min(1, p.inj.w / Math.max(1, p.inj.t || p.inj.w)); if (p.lag > 0 && PHYS[a]) v += .55; return v; }
const wks = n => `${n} week${n > 1 ? 's' : ''}`;
function injure(p, live) {
  const old = p.inj, last = (p.hi || [])[0], part = last && L.year - last[0] <= 1 ? INJ[last[1]]?.[1] : '';
  if (old) { old.w += ri(1, 3); old.t = Math.max(old.t || 0, old.w); old.play = 0; old.fresh = 1; if (inMe(p)) news(`${full(p)} made his ${old.n} worse by playing on it. He is out ${wks(old.w)}.`, { p: p.id, bad: 1 }); return; }
  const j = wpick(INJ, x => injuryWeight(x) * (x[1] === part ? 2 : 1)), w = ri(j[2], j[3]); p.inj = { n: j[0], w, t: w, r: 1, fresh: 1 }; p.sore = 0;
  p.hi = [[L.year, INJ.indexOf(j), w], ...(p.hi || [])].slice(0, 4);
  if (inMe(p)) news(`${full(p)} ${live ? 'left the game and' : ''} is out ${wks(w)} with ${/(ribs|spasms)$/.test(j[0]) ? '' : /^[aeiou]/i.test(j[0]) ? 'an ' : 'a '}${j[0]}.`.replace('  ', ' '), { p: p.id, bad: 1 }); else if (stars(p) >= 4.5) news(`${T(p.tid)?.name || 'Free agent'} star ${full(p)} is out ${wks(w)} (${j[0]}).`, { p: p.id });
}
// During a game anyone in on the play can go down. A random from the bench finishes the game for him.
function hurtPlay(G, r) {
  if (allStarTeam(G.h) || G.tut) return; const q = r.k === 'sack' ? G.tm[G.poss].lu.QB[0] : null, c = r.car || (r.k === 'pass' && r.tgt), o = G.tm[G.poss], D = G.tm[1 - G.poss];
  for (const [p, x, i] of [[q, .0035, G.poss], [r.td ? null : c, .0026, G.poss], [r.tack, .001, 1 - G.poss], [pick(o.ol), .0009, G.poss], [pick([...D.lu.DL, ...D.lu.LB, ...D.lu.DB]), .0009, 1 - G.poss]]) {
    if (!p || p.rand || p.inj && !p.inj.play || !chance(injuryOdds(p, x))) continue; injure(p, 1); (G.out || (G.out = [])).push(p.id); subOut(G, i);
    if (G.played) (G.told || (G.told = [])).push(`${nm(p)} is hurt: ${p.inj.n}, ${wks(p.inj.w)}`);
  }
}
function subOut(G, i) { const s = G.tm[i], n = side(s.tid, G.ex[i]); Object.assign(n.tr, s.tr); n.adv = s.adv; G.tm[i] = n; }
// After a game: everyone is more tired, and some only notice the next morning that something is wrong.
function wear(G) {
  for (const sd of G.tm) for (const pos of POS) for (const p of sd.lu[pos]) {
    if (p.rand) continue; const b = G.box[p.id] || {}, touches = (b.ra || 0) + (b.rc || 0);
    p.cond = clamp(p.cond - (p.pos === 'K' ? 1 : p.pos === 'RB' ? 4 + touches * .55 * (1.5 - p.att.sta * .08) : rnd(5, 10) * (1.4 - (p.att.sta ?? 5) * .07)), 30, 100);
    if (chance(injuryOdds(p, .0065))) injure(p);
  }
}
// One week of rest. The week he was hurt does not count.
function healWeek(p) {
  if (p.sore) p.sore--; if (p.lag) p.lag--; const j = p.inj; if (!j) return; if (j.fresh) { delete j.fresh; return; }
  const r = j.r ?? 1; j.w -= j.play ? +chance(.5) : 1; if (r === 2 && chance(.35)) j.w--; if (r === 0 && chance(.2) && !j.play) j.w++;
  if (j.w <= 0) comeBack(p);
}
function comeBack(p) {
  const j = p.inj, r = j.r ?? 1, big = (j.t || 1) >= 12; p.inj = null; if (j.fix) { p.hi = (p.hi || []).slice(1); if (!p.hi.length) delete p.hi; if (inMe(p) && L.phase !== 'off') news(`${full(p)} is back after surgery and feels as good as new.`, { p: p.id }); return; } p.sore = [0, 2, 5][r]; if (!p.sore) delete p.sore;
  if (big) { p.lag = [4, 7, 9][r]; if (chance([.12, .28, .45][r])) { if (oneStep()) p.gi = (p.gi || 0) + 1; /* it shows in the offseason step */ else for (const k in PHYS) if (p.att[k]) p.att[k] = clamp(p.att[k] - .5, 1, 10); } }
  if (inMe(p) && L.phase !== 'off') news(big ? `${full(p)} is back from a ${j.n}. He will need ${wks(p.lag)} to find his legs again.` : `${full(p)} is healthy again.`, { p: p.id });
}
// ---- mentors: 30 or older, teaching a rookie or a reserve under 25 ----
const canTeach = p => p.age >= 30 && !p.rand, canLearn = p => p.exp === 0 || (p.res && p.age < 25), sideOf = p => p.pos === 'K' ? 'K' : OFF_POS.includes(p.pos) ? 'O' : 'D';
const mentorOf = p => { const m = p.ment > 1 ? P(p.ment) : null; return m && m.tid === p.tid && canTeach(m) ? m : null; }, pupilOf = m => roster(m.tid).find(p => p.ment === m.id);
const pairs = (m, p) => m !== p && canTeach(m) && canLearn(p) && m.tid === p.tid && sideOf(m) === sideOf(p);
// How much faster the young player grows: up to a third for a star at his own position, about half of that from another one.
const teachRate = (m, p) => (.12 + clamp(raw(m) - 1, 0, 4) * .055) * (m.pos === p.pos ? 1 : .5);
const topSkill = m => Object.keys(WEIGHT[m.pos]).filter(k => !ABS_ATTR[k] && k !== 'sta').sort((a, b) => m.att[b] - m.att[a])[0];
const growRate = p => { const m = mentorOf(p); return m ? 1 + teachRate(m, p) : p.ment === 1 ? 1.2 : 1; };
function setMentor(m, p) { if (!pairs(m, p)) return 'That pair does not work.'; const o = pupilOf(m); if (o) o.ment = 0; p.ment = m.id; mor(p, 6); mor(m, 2); return ''; }
function mentorWeek(p) { // he also picks up what the older player does best
  if (p.ment > 1 && (!mentorOf(p) || !canLearn(p))) { const m = P(p.ment); p.ment = 0; if (inMe(p)) news(`${full(p)} no longer has a mentor${m && m.tid !== p.tid ? ` now that ${full(m)} is gone` : ''}.`, { p: p.id }); return; }
  const m = mentorOf(p); if (!m) return; const k = topSkill(m); if (p.att[k] !== undefined && p.att[k] < m.att[k]) p.att[k] = Math.min(10, p.att[k] + .018 * (m.pos === p.pos ? 1 : .5));
}
function mentorYear(p) { const m = mentorOf(p); if (m && (inMe(p) || L.online) && p.pot < 5 && chance(m.pos === p.pos ? .35 : .15)) { p.pot = Math.min(5, p.pot + rnd(.1, .35)); news(`A year with ${full(m)} paid off. Coaches now think more of ${full(p)} than before.`, { p: p.id }); } }
// ---- scouts ----
const SCOUT_SP = { 'Skill players': ['QB', 'RB', 'WR', 'TE', 'K'], 'Linemen': ['OT', 'IOL', 'DL'], 'Defenders': ['DL', 'LB', 'DB'] }, VISITS = 8;
const makeScout = sk => ({ fn: pick(FN), ln: pick(LN), sk: sk ?? clamp(Math.round(gauss(5.5, 1.8)), 2, 10), sp: pick(Object.keys(SCOUT_SP)), at: 'Best' });
function scoutStaff() { const k = Object.keys(SCOUT_SP); return k.map((x, i) => ({ ...makeScout(ri(4, 7)), sp: x, at: i === 2 ? 'Late' : 'Best' })); }
// A report shows two skills: the best one still unknown, and the worst one.
function scoutOrder(p) { const a = Object.keys(WEIGHT[p.pos]).filter(x => x !== 'pnt' && !(p.cb && PHYS[x])).sort((x, y) => positionLevel(p, y) - positionLevel(p, x)), o = []; while (a.length) { o.push(a.shift()); if (a.length) o.push(a.pop()); } return o; }
const knowsAtt = (p, k) => p.tid !== -2 || p.fog < .15 || !!(p.cb && PHYS[k]) || !!(L.online && olKnows(p, k)) || (k !== 'pnt' && scoutOrder(p).slice(0, (p.sc || 0) * 2).includes(k));
// A scout can be sent to one prospect ("#" and his id). He stays until there is nothing left to learn.
const scoutOn = s => { if (String(s.at)[0] !== '#') return null; const p = P(+s.at.slice(1)); return p && p.tid === -2 && p.fog >= .15 ? p : null; };
const readW = p => p.fog < .15 ? 'Sure' : p.fog < .35 ? 'Good' : p.fog < .75 ? 'Rough' : 'A guess';
// Looking for hidden talent: somebody the league has in round 3 or later. A better scout has a better nose for it.
function scoutLate(s, seen) { const r = ranking(), nose = p => p.pot + (compHash('nose' + s.ln + p.id) - .5) * 3 * (1 - s.sk / 14); return prospects().filter(p => r[p.id] > 64 && p.pos !== 'K' && p.fog >= .3 && !seen.includes(p)).sort((a, b) => nose(b) - nose(a))[0]; }
function scoutWeek() { // each scout files one report a week
  const seen = [], band = p => gradeShown(p).map(v => ovrOf(v)); for (const s of L.scs) {
    const on = scoutOn(s); if (!on && String(s.at)[0] === '#') s.at = 'Best';
    const p = on || (s.at === 'Late' ? scoutLate(s, seen) : 0) || prospects().filter(p => p.fog >= .15 && !seen.includes(p) && (s.at === 'Best' || s.at === 'Late' ? 1 : s.at === 'Starred' ? p.fav : p.pos === s.at)).sort((x, y) => (y.fav ? 1 : 0) - (x.fav ? 1 : 0) || boardVal(y) + y.fog * .5 - boardVal(x) - x.fog * .5)[0]; if (!p) continue; seen.push(p);
    const a = band(p), had = Object.keys(WEIGHT[p.pos]).filter(k => knowsAtt(p, k)), f = s.f === 'pro' && !p.cb || s.f === 'med' && !p.med ? s.f : '', rate = .24 + s.sk * .032 + (SCOUT_SP[s.sp].includes(p.pos) ? .12 : 0); p.fog *= 1 - (f === 'pro' ? Math.min(.8, rate + .12) : f === 'med' ? rate * .5 : rate); if (f === 'pro') p.cb = 1; else if (f === 'med') p.med = 1; else p.sc = (p.sc || 0) + 1; if (p.sc && p.cb && p.med) p.fog = Math.min(p.fog, .12); // film, workout and medical make a full file
    L.reps = [{ w: L.week, p: p.id, s: s.ln, f, k: (f === 'pro' ? Object.keys(WEIGHT[p.pos]).filter(k => knowsAtt(p, k)) : f ? [] : scoutOrder(p).slice(0, p.sc * 2)).filter(k => !had.includes(k)), a, b: band(p) }, ...(L.reps || [])].slice(0, 30); if (on && p.fog < .15) s.at = 'Best';
  }
}
function combine() { // the best 100 run, jump and lift in front of everyone
  const a = prospects().sort((x, y) => lgVal(y) - lgVal(x)).slice(0, 100); for (const p of a) { p.cb = 1; p.fog *= .85; }
  const f = a.filter(p => drill(p).forty).sort((x, y) => drill(x).forty - drill(y).forty)[0]; if (f) news(`Combine: ${full(f)} (${spotOf(f)}) runs the fastest 40, ${drill(f).forty.toFixed(2)} seconds. Results are on every prospect's page.`, { p: f.id, big: 1 });
}
function drill(p) { // the same numbers every time, worked out from his ratings
  const n = k => compHash(k + p.id) - .5, a = p.att, o = {}, idl = p.pos === 'DL' && p.nat === 'IDL';
  if(a.spd!==undefined)o.forty=fortyFromSpeed(a.spd);
  if(a.agi!==undefined)o.shuttle=4.99-(a.agi-1)*.115+n('sh')*.04;
  if (a.str !== undefined) o.bench = Math.round(12 + (a.str - 1) * 3.0 + n('be') * 4); if (p.pos === 'K') o.kick = Math.round(50 + (skillPerformance(a.leg) - 4) * 2.2 + n('le') * 3); return o;
}
// A private visit shows you everything, medical report included.
function scoutPlayer(p) { if (L.scout <= 0 || p.fog < .15) return false; L.scout--; p.fog = .1; p.vis = 1; p.sc = (p.sc || 0) + 1; return true; }
