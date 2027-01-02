// Real players KS asked for in later draft classes (2027-01-01): Malachi Toney and Caleb Hawkins in 2028, Jesse Legree in 2029.
// Loads after js/prospects27.js. One made-up prospect at his position hands over his place and his number; ratings go by the
// board place given here, the same way as the 2027 class. Facts as of December 2026, ratings and speeds are our estimates.
// Legree had announced he was leaving Oregon State and had not picked a new school: refresh `c` when he does.
const FUTURE = [ // p.fp is the place in this list, counted from 1: add new men at the end
  { y: 2028, fn: 'Malachi', ln: 'Toney', pos: 'WR', i: 2, c: 'Miami', ht: 71, wt: 188, age: 21, spd: 8.8, espn: 5159175, line: '2026 season: 89 catches, 1,179 yards, 13 TD in his first 9 games' },
  { y: 2028, fn: 'Caleb', ln: 'Hawkins', pos: 'RB', i: 14, c: 'Oklahoma State', ht: 72, wt: 219, age: 21, spd: 8.5, espn: 5258016, line: '2025 at North Texas: 1,434 rushing yards and 25 rushing TD' },
  { y: 2029, fn: 'Jesse', ln: 'Legree', pos: 'WR', i: 6, c: 'Oregon State', ht: 70, wt: 172, age: 21, spd: 9, espn: 5289510, line: '2026 season as a freshman: 88 catches, 1,541 yards, 16 TD' },
];
const fpOf = p => p?.fp ? FUTURE[p.fp - 1] : null;
function futureClass() {
  if (!L || L.college || L.draft || !L.cls?.length || L.phase === 'off' && STAGES.indexOf(L.stage) >= STAGES.indexOf('draft')) return false;
  const y = L.clv?.y; if (L.fpy === y || !FUTURE.some(x => x.y === y)) return false; L.fpy = y;
  FUTURE.forEach((d, n) => {
    if (d.y !== y) return;
    const free = prospects().filter(p => !p.career && !p.fp && !p.p27 && !p.p28).sort((a, b) => lgVal(b) - lgVal(a)), old = free.find(p => p.pos === d.pos) || free[0]; if (!old) return;
    const id = NEXT_ID, p = makePlayer(d.pos, clamp((p27Line(d.i) - 60) / 10 + 1, .8, 4), d.age, 5); NEXT_ID = id;
    p.id = old.id; p.fn = d.fn; p.ln = d.ln; p.ht = d.ht; p.wt = d.wt;
    const was = p.att.spd; p.att.spd = d.spd; p.att.agi = clamp(p.att.agi + (d.spd - was) * .6, 1, physLimit(p, 'agi')); delete p.build; if (d.spd >= 8.8) p.build = 'Deep threat'; setAthleticCeilings(p);
    p27Rate(p, { i: d.i });
    for (const f of ['tid', 'exp', 'fog', 'sc', 'vis', 'cb', 'rk0']) if (old[f] !== undefined) p[f] = old[f]; if (old.rk0) p.iq = old.iq;
    p.fp = n + 1; L.pl[old.id] = p;
  });
  L.reps = []; NEED.key = ''; return true;
}
// The rest of the 2028 class (KS, 2027-01-02): as in 2027, every made-up prospect left hands his place to a real one. Data in prospects28-data.js.
const p28Of = p => p?.p28 ? PROS28[p.p28 - 2] : null;
const P28_YR = { FR: 'Redshirt sophomore', SO: 'Junior', JR: 'Senior', SR: 'Senior' };
function real28() {
  if (!L || L.college || L.p28 || L.year !== 2027 || L.clv?.y !== 2028 || !L.cls?.length || L.draft || L.phase === 'off' && STAGES.indexOf(L.stage) >= STAGES.indexOf('draft')) return false;
  const was = prospects().filter(p => !p.career && !p.fp && !p.p27).sort((a, b) => lgVal(b) - lgVal(a)); if (!was.length) return false;
  was.slice(0, PROS28.length).forEach((old, k) => { const d = PROS28[k], p = p27Player({ ...d, yr: 'JR', spd: PROS28_SPD[d.fn + ' ' + d.ln] || 0 }, old); delete p.p27; p.p28 = d.i; L.pl[old.id] = p; });
  const n = {}; for (const p of prospects()) n[p.pos] = (n[p.pos] || 0) + 1;
  const deep = POS.filter(p => p !== 'K').sort((a, b) => (n[b] || 0) / (CLASS_MIX[b] || LIMIT[b]) - (n[a] || 0) / (CLASS_MIX[a] || LIMIT[a])); L.clv = { ...L.clv, up: deep.slice(0, 2), dn: deep.slice(-2) };
  L.reps = []; L.p28 = 1; NEED.key = ''; return true;
}
const p28All = () => { futureClass(); real28(); };
// An online league rolls the same dice on every device that opens the same save.
const futureDice = () => { if (L?.online) olDice((Number(L.cls?.[0]) || 0) + 28, p28All); else p28All(); };
{ const old = makeClass; makeClass = function (...a) { delete L.fpy; delete L.p28; const r = old.apply(this, a); p28All(); return r; }; }
{ const old = updateLeague; updateLeague = function (...a) { const r = old.apply(this, a); futureDice(); return r; }; }
{ const old = olSim; olSim = async function (...a) { futureDice(); return old(...a); }; }
{ const old = college; college = function (p) { const r = old(p), d = fpOf(p), e = p28Of(p); return d ? { ...r, n: d.c, small: false, line: d.line } : e ? { ...r, n: e.c, small: false, line: P28_YR[e.ex] || '' } : r; }; }
{ const old = faceURL; faceURL = function (p) { const d = fpOf(p) || p28Of(p); return d?.espn ? `https://a.espncdn.com/combiner/i?img=/i/headshots/college-football/players/full/${d.espn}.png&w=350&h=254` : old(p); }; }
