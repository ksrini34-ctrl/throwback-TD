// The five offenses. A scheme decides three things: which plays your team lines up in (field.js), how computer games are called (sim.js),
// and what it asks of the roster. A roster that has what the scheme needs plays above its ratings, one that does not plays below them.
// O_SCHEME: what the scheme does for a position whoever plays there. pass moves the share of passes in computer games.
const O_SCHEME = {
  'Track Meet': { WR: .15, RB: .25, OT: .05, TE: -.1, pass: 0 },
  'Vertical': { QB: .1, WR: .15, OT: .1, RB: -.2, pass: .07 },
  'Power Run': { RB: .35, OT: .3, IOL: .35, TE: .15, WR: -.15, pass: -.1 },
  'West Coast': { QB: .25, TE: .35, WR: .2, IOL: .1, RB: -.05, pass: .04 },
  'Pro Style': { QB: .12, RB: .12, WR: .12, TE: .12, OT: .12, IOL: .12, pass: 0 },
};
// t: what it looks like. need: what it asks for. key: the positions its roster test lifts or drops.
// plays: how often each play in PLAYS comes up. runs: how often each path in RUNS does. gun: how often the quarterback stands back.
// sim, for computer games: deep and mid are how often they throw there, yac what they add after a catch, scr the screens, big the long runs, sd how uneven the runs are.
const PLAYBOOK = {
  'Track Meet': { t: 'Outside runs, quick crossing routes and long gains after the catch.', need: 'fast receivers and backs', key: ['WR', 'RB'], gun: .9,
    plays: { jets: 1.5, shallows: 1.5, speedouts: 1.2, drive: 1.1, crosses: 1, mesh: .9, flood: .5, slants: .5, verticals: .5, fly: 1.4, rub: 1.2, slantflat: 1, levels: .9, ycross: .8, sail: .7, yankee: .7, tristick: .6, leak: .4 }, runs: { stretch: 6, sweep: 2.5, tackle: 1, inside: .5, counter: .9, cutback: .4 }, sim: { deep: .9, mid: .85, yac: 1.1, scr: 1.6, big: 1.3, sd: 1.12 } },
  'Vertical': { t: 'Everybody runs deep. Bigger gains, more misses.', need: 'a strong arm and fast receivers who win jump balls', key: ['QB', 'WR'], gun: .9,
    plays: { fourgo: 1.3, shot: 1.3, postwheel: 1.2, verticals: 1.1, dagger: 1.1, steps: .9, digs: .7, highlow: .6, outs: .5, slants: .3, tripverts: 1.2, pinch: 1.1, divide: 1.1, outgo: 1, scissors: 1, yankee: .8, backside: .7, stairs: .7, spotdig: .6, sail: .6, texas: .5, tristick: .4, slantflat: .3 }, runs: { inside: 3, tackle: 3, sweep: 1.5, cutback: 1, counter: .8, dive: .5 }, sim: { deep: 1.45, mid: 1.1, yac: .97, scr: .7, big: 1.05, sd: 1 } },
  'Power Run': { t: 'Straight ahead behind the big men, then a pass off the same look.', need: 'linemen who move people and a strong back', key: ['OT', 'IOL', 'RB'], gun: .2,
    plays: { boot: 1.5, popseam: 1.4, digs: .9, highlow: .8, slants: .8, smash: .6, steps: .5, shot: .4, waggle: 1.4, leak: .9, curtain: .9, rub: .8, quickouts: .7, stairs: .7, yankee: .6, texas: .6, ycross: .5, levels: .5 }, runs: { inside: 3.5, tackle: 3.5, dive: 2, counter: 2, cutback: 1.2, sweep: .6 }, sim: { deep: 1.15, mid: 1.05, yac: 1.03, scr: .7, big: 1, sd: .95 } },
  'West Coast': { t: 'Short, quick throws to everybody, one after another.', need: 'an accurate quarterback and good hands and routes', key: ['QB', 'WR', 'TE'], gun: .65,
    plays: { stick: 1.5, spacing: 1.3, ladder: 1.4, slants: 1.3, mesh: 1, drive: .8, smash: .8, outs: .7, highlow: .5, tristick: 1.4, snag: 1.4, texas: 1.2, slantflat: 1.2, quickouts: 1.1, levels: 1.1, rub: .8, sail: .8, spotdig: .7, curtain: .6, ycross: .6, scissors: .3 }, runs: { inside: 3, tackle: 3.5, sweep: 2.5, cutback: 1, counter: .8, dive: .5 }, sim: { deep: .7, mid: .92, yac: 1.12, scr: 1.3, big: 1, sd: 1 } },
  'Pro Style': { t: 'A bit of everything, so the defense never knows.', need: 'nothing special, and players learn it at once', key: [], gun: .65,
    plays: { slants: 1, digs: 1, verticals: .9, mesh: 1, steps: .9, highlow: 1, flood: 1, outs: 1, crosses: 1, smash: 1, drive: 1, dagger: .9, boot: .5, stick: .5, slantflat: .8, levels: .9, texas: .7, ycross: .9, stairs: .8, pinch: .7, divide: .7, leak: .5, snag: .9, tristick: .8, sail: .9, spotdig: .8, backside: .8, tripverts: .7, scissors: .6, rub: .7, quickouts: .7, curtain: .8, waggle: .7, yankee: .6, outgo: .5 }, runs: { inside: 2.5, tackle: 2.5, sweep: 3, stretch: 1, cutback: 1, counter: 1, dive: .7 }, sim: { deep: 1, mid: 1, yac: 1, scr: 1, big: 1, sd: 1 } },
};
const bookOf = s => PLAYBOOK[s] || PLAYBOOK['Pro Style'];
// How well a roster has what a scheme needs, from -1 to 1 with 0 for an ordinary team. NEED_MID is the usual level of those ratings in the league.
const NEED_MID = { 'Track Meet': 6.6, 'Vertical': 6.8, 'Power Run': 6.95, 'West Coast': 6.8 }, NEED_LIFT = .35;
function needRaw(s, lu) {
  const a = (p, k) => p.rand ? (ABS_ATTR[k]?p.att[k]??physMid(p,k):4) : level(k,p.att[k]??4), of = (ps, w) => avg(ps, p => sum(Object.keys(w), k => a(p, k) * w[k])); let v = 0;
  if (s === 'Track Meet') v = of(lu.WR, { spd: 1 }) * .6 + of(lu.RB, { spd: 1 }) * .4;
  else if (s === 'Vertical') v = a(lu.QB[0], 'arm') * .4 + of(lu.WR, { spd: .6, ctc: .4 }) * .6;
  else if (s === 'Power Run') v = of([...lu.OT, ...lu.IOL], { rbk: .7, str: .3 }) * .6 + Math.max(...lu.RB.map(p => a(p, 'pow'))) * .4;
  else v = a(lu.QB[0], 'acc') * .45 + of([...lu.WR, ...lu.TE], { rte: .5, hnd: .5 }) * .55;
  return v;
}
// The usual level this season, taken once a year when the rosters are full. NEED_MID stands in until then.
function needMid(s) {
  if (L.phase !== 'off' && L.needM?.y !== L.year) { const lus = L.teams.map(t => lineup(t.id)); L.needM = { y: L.year }; for (const k in NEED_MID) L.needM[k] = Math.round(avg(lus, lu => needRaw(k, lu)) * 100) / 100; }
  return L.needM?.[s] ?? NEED_MID[s];
}
const schemeNeed = (s, lu) => NEED_MID[s] ? clamp((needRaw(s, lu) - needMid(s)) / 1.3, -1, 1) : 0;
const needLift = (s, lu, pos) => PLAYBOOK[s]?.key.includes(pos) ? schemeNeed(s, lu) * NEED_LIFT : 0;
const needW = v => v > .5 ? ['Perfect', 'good'] : v > .12 ? ['Good', 'good'] : v > -.25 ? ['Average', ''] : v > -.6 ? ['Poor', 'badc'] : ['Bad', 'badc'];
// What suits a roster: how much of the need it has. Pro Style wins when it is not good at any of them.
const suits = (tid, s, lu = lineup(tid)) => NEED_MID[s] ? schemeNeed(s, lu) : .12;
const bestScheme = tid => { const lu = lineup(tid); return Object.keys(O_SCHEME).map(s => [s, suits(tid, s, lu)]).sort((a, b) => b[1] - a[1])[0][0]; };
// Computer teams: a new coach often brings what suits his players, and a coach whose offense suits nobody may change it after a season.
function fitCoach(t, k = .6) { const c = t.coach; if (!c || t.id === me() || !chance(k)) return; const s = bestScheme(t.id); if (suits(t.id, s) > suits(t.id, c.os) + .15) c.os = s; }
// Leagues from before there were five offenses. The old names move over, and some computer teams take the new one.
const OLD_SCHEME = { 'Air Raid': 'Vertical', 'Spread': 'Track Meet' }, newName = s => OLD_SCHEME[s] || s;
function schemeSetup() {
  if (L.sch5) return; L.sch5 = 1; L.schFree = L.phase === 'off' ? L.year + 1 : L.year; // you may try them all until the end of this season
  const cs = [...L.teams.map(t => t.coach), ...(L.coaches || [])]; for (const c of cs) if (c) c.os = newName(c.os);
  for (const t of L.teams) { if (t.sys) t.sys.o = newName(t.sys.o); for (const k of ['oc', 'dc']) if (t[k]?.sc) t[k].sc = newName(t[k].sc); } for (const k in L.coords || {}) for (const c of L.coords[k]) if (c.sc) c.sc = newName(c.sc); for (const p of Object.values(L.pl)) if (p.bend) p.bend = newName(p.bend);
  for (const t of L.teams) { const was = t.coach?.os; fitCoach(t, .5); if (t.coach && t.coach.os !== was && t.sys) t.sys.o = t.coach.os; }
}
const freeScheme = () => L.schFree >= L.year && !L.live, pickedScheme = () => L.schPick || L.year > L.schFree;
