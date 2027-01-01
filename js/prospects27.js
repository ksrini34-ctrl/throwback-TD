// The 2027 draft class is the real one (KS, 2026-12-31), in new and existing NFL leagues. Data in prospects27-data.js.
// The class is first made the usual way and then every made-up prospect hands his place to a real one: the best place on the league's board to the best
// real prospect, and so on. So the class is as strong as any other, the real order holds roughly, and how good each man turns out still differs by league.
// He keeps the place's id and what your scouts know, so visits, scouts on the road and online knowledge stay valid. Ratings are made up, the photos are real.
const P27_POS = { EDGE: 'DL', IDL: 'DL', CB: 'DB', S: 'DB', G: 'IOL', C: 'IOL' }, P27_AGE = { RSO: 21, JR: 21, RJR: 22, SR: 22, RSR: 23 }, P27_YR = { RSO: 'Redshirt sophomore', JR: 'Junior', RJR: 'Redshirt junior', SR: 'Senior', RSR: 'Redshirt senior' };
const p27Of = p => p?.p27 ? PROS27[p.p27 - 1] : null;
const p27Open = () => !!L && !L.college && L.year === 2026 && L.clv?.y === 2027 && !L.p27 && !!L.cls?.length && !L.draft && (L.phase !== 'off' || STAGES.indexOf(L.stage) < STAGES.indexOf('draft'));
function p27Player(d, old, v) { // v: what the league's board says about the place he takes
  const pos = P27_POS[d.s] || d.s, nat = d.s === 'G' ? pick(['LG', 'RG']) : NAT[pos]?.includes(d.s) ? d.s : undefined, k = .75 + posW({ pos }) * .25, x = (v + (pos === 'K' ? 1 : 0)) / k, top = d.i <= 12;
  const gap = d.yr === 'RSR' ? rnd(.3, .7) : d.yr === 'SR' || d.yr === 'RJR' ? rnd(.4, .9) : rnd(.6, 1.1), bias = top ? rnd(-.5, .35) : rnd(-1, 1), want = clamp(x - gap * .6, .6, 3.7), id = NEXT_ID, p = makePlayer(pos, want, P27_AGE[d.yr], 5, nat); NEXT_ID = id;
  p.id = old.id; p.fn = d.fn; p.ln = d.ln; if (d.ht) { p.ht = d.ht; p.wt = d.wt; }
  const spd = PROS27_SPD[d.i] || (pos === 'WR' && d.wt > 210 && p.att.spd > 8.2 ? 8.2 : 0); if (spd) { const was = p.att.spd; p.att.spd = spd; p.att.agi = clamp(p.att.agi + (spd - was) * .6, 1, physLimit(p, 'agi')); p.build = pos === 'QB' ? spd >= 6 ? 'Dual-threat passer' : undefined : spd >= 8.8 ? 'Deep threat' : undefined; if (!p.build) delete p.build; setAthleticCeilings(p); }
  setSkill(p, want); p.bias = bias; p.pot = clamp(x + gap * .4 - bias * .55, raw(p) + .05, 4.95);
  for (const f of ['tid', 'exp', 'fog', 'sc', 'vis', 'cb', 'rk0']) if (old[f] !== undefined) p[f] = old[f]; if (old.rk0) p.iq = old.iq;
  p.p27 = d.i; return p;
}
function real27() {
  if (!p27Open()) return false; const was = prospects().filter(p => !p.career).sort((a, b) => lgVal(b) - lgVal(a)), v = was.map(lgVal); if (!was.length) return false;
  was.slice(0, PROS27.length).forEach((old, i) => { L.pl[old.id] = p27Player(PROS27[i], old, v[i]); });
  const n = {}; for (const p of prospects()) n[p.pos] = (n[p.pos] || 0) + 1;
  const deep = POS.filter(p => p !== 'K').sort((a, b) => (n[b] || 0) / (CLASS_MIX[b] || LIMIT[b]) - (n[a] || 0) / (CLASS_MIX[a] || LIMIT[a])); L.clv = { ...L.clv, up: deep.slice(0, 2), dn: deep.slice(-2) };
  L.reps = []; L.p27 = 1; NEED.key = ''; return true; // old reports are about the men who were there before
}
{ const old = makeClass; makeClass = function (...a) { delete L.p27; const r = old.apply(this, a); real27(); return r; }; }
// Existing leagues get it when opened. An online one rolls dice that depend only on its own class, so every device that opens the same save
// sees the same men before anybody has simmed it; the next sim stores them.
{ const old = updateLeague; updateLeague = function (...a) { const r = old.apply(this, a); if (L.online) olDice(Number(L.cls?.[0]) || 0, real27); else real27(); return r; }; }
{ const old = olSim; olSim = async function (...a) { olDice(Number(L.cls?.[0]) || 0, real27); return old(...a); }; }
// Where he really played, and what he did there when we know it.
{ const old = college; college = function (p) { const r = old(p), d = p27Of(p); return d ? { ...r, n: d.c, small: false, line: `${P27_YR[d.yr]}${d.st ? `. 2026 season: ${d.st[0].toLowerCase() + d.st.slice(1)}` : ''}` } : r; }; }
// His real photo, as NFL players have theirs. If it does not load, face() shows the drawn one.
{ const old = faceURL; faceURL = function (p) { const d = p27Of(p); return d ? `https://a.espncdn.com/combiner/i?img=/i/headshots/college-football/players/full/${PROS27_ESPN[d.i - 1]}.png&w=350&h=254` : old(p); }; }
