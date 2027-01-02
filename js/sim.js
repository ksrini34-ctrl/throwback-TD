// Lineups, the play-by-play engine and stat keeping. AI games, your defense and "sim" all use this.
let L = null; // the whole league save
const STAR_TEAM = [], allStarTeam = id => !L?.college && id > 31, T = id => allStarTeam(id) ? STAR_TEAM[id - 32] : L.teams[id]; // 32 and 33 are the two All-Star teams
const P = id => L.pl[id] || L.nflDepth?.[id];
const ONLINE_HOLD = new Set(); // teams that belong to people in an online league, only filled while the computer looks for trades (online.js)
// In My Career you are only the quarterback and in Coach Career only a coach: the team has its own general manager.
const runsTeam = () => (!L.mode || L.mode === 'franchise' || !!L.college) && !L.collegeCareer, qbOnly = () => L.mode === 'player' || !!L.collegeCareer;
const me = () => L.me, isMine = id => ONLINE_HOLD.has(id) || id === L.me && !L.auto && (!L.mode || L.mode === "franchise" || L.college); // L.auto: the computer runs your team too, for the season before you arrive
const tm0 = t => typeof t === 'number' ? T(t) : t, solo = t => tm0(t).city === tm0(t).name; // solo: known by the city alone
const tname = t => solo(t) ? tm0(t).city : tm0(t).city + ' ' + tm0(t).name, theT = t => (solo(t) ? '' : 'the ') + tm0(t).name;
// The verb that fits: "Buffalo hires", but "the Clippers hire".
const does = (t, v) => !solo(t) ? v : { are: 'is', have: 'has', miss: 'misses', try: 'tries' }[v] || v + 's';
// The letters a team started with. Real players, the cold cities and the real 2026 season are looked up by them, whatever the team is called now.
const realAb = t => t.ab0 || t.ab;
let tradeRosterMemo = null; // read-only snapshot during a synchronous trade search
const roster = tid => tradeRosterMemo ? (tradeRosterMemo.get(tid) || []).slice() : L.college ? (L.teams[tid]?.ids || []).map(P).filter(Boolean) : Object.values(L.pl).filter(p => p.tid === tid);
const healthy = p => (!p.inj || p.inj.play) && !p.susp && !p.rest && (p.irg === undefined || !onIR(p)); // onIR: js/nflout.js, js/ir.js
const RAND_CACHE = {};
function randomGuy(pos, i) {
  const k = pos + i;
  if(!RAND_CACHE[k]){const att={};for(const a in WEIGHT[pos])if(!ABS_ATTR[a])att[a]=2;const spot=NAT[pos]&&NAT[pos][i%NAT[pos].length];const p={id:'r'+k,rand:true,pos,att,morale:60,cond:100,num:40+i,sk:i%4,spot,nat:spot};athleteRatings(p,1,false);RAND_CACHE[k]=p;}
  return RAND_CACHE[k];
}
function lineup(tid) {
  if (allStarTeam(tid)) return Object.fromEntries(POS.map(k => [k, [...T(tid).lu[k]]]));
  if (typeof nfl250Lineup==="function" && nfl250DepthOn()) return nfl250Lineup(tid);
  const lu = {}, r = roster(tid).filter(p => !p.res && healthy(p));
  for (const pos of POS) {
    const preferred=L.college?(T(tid).cDepth?.[pos]||[]):[];const order=p=>preferred.includes(p.id)?preferred.indexOf(p.id):999;const a = r.filter(p => p.pos === pos).sort((x, y) => order(x)-order(y)||raw(y) - raw(x)).slice(0, LIMIT[pos]);
    while (a.length < LIMIT[pos]) { let i = a.length; if (LIMIT[pos] === 4) { const n = k => a.filter(p => p.spot === NAT[pos][k]).length; i = [0, 1, 2, 3].filter(x => !a.includes(randomGuy(pos, x))).sort((x, y) => n(x % 2) - n(y % 2))[0]; } a.push(randomGuy(pos, i)); } // a fill-in takes the kind of spot that is missing
    lu[pos] = a;
  }
  // offensive line spots: keep everyone's chosen spot, then fill the gaps
  for (const pos of ['OT', 'IOL']) { const out = [], left = []; for (const p of lu[pos]) { const i = NAT[pos].indexOf(p.spot); if (out[i]) left.push(p); else out[i] = p; } for (let i = 0; i < LIMIT[pos]; i++) if (!out[i]) out[i] = left.shift(); lu[pos] = out; }
  return lu;
}
function rbRoles(tid, lu) {
  const [a, b] = lu.RB, t = T(tid), ok = id => lu.RB.find(p => p.id === id);
  const main = ok(t.rb?.main) || a, other = main === a ? b : a;
  return { main, power: ok(t.rb?.power) || (a.att.pow >= b.att.pow ? a : b), third: ok(t.rb?.third) || (a.att.hnd >= b.att.hnd ? a : b), other, goal: ok(t.rb?.goal) || ok(t.rb?.power) || (a.att.pow >= b.att.pow ? a : b), split: isMine(tid) || (tid===me() && L.mode==="coach" && L.coachCareer?.role==="rb") || allStarTeam(tid) ? t.rb?.split ?? 65 : clamp(65 - ((other.cond ?? 100) - (main.cond ?? 100)) * .35, 50, 65), fresh: isMine(tid) ? t.rb?.fresh : 1 };
}
// Which job the down and distance call for: [role, always]. to is the distance to the end zone. The first rule that fits wins, and one that says
// always comes before one that says most of the time. On 4th and goal from the 1 the goal line back gets first call.
const shortYds = (dn, tg) => dn > 1 && tg <= (dn === 4 ? 2 : 3);
function backJob(dn, tg, to) {
  if (dn < 4 && to <= 2) return ['goal', 1]; if (dn === 4 && to <= 1) return ['goal', 0];
  if (tg <= 1) return ['power', 1]; if (tg >= [0, 99, 15, 10, 7][dn]) return ['third', 1];
  if (to <= [0, 4, 3, 2, 1][dn]) return ['goal', 0]; if (shortYds(dn, tg)) return ['power', 0]; if (tg >= [0, 99, 9, 4, 4][dn]) return ['third', 0];
  return null;
}
// The back for that job plays every such snap, or 70% of them with the other back in for the rest. All other snaps follow the split.
function pickBack(sd, dn, tg, yl) {
  const r = sd.rb, to = 100 - yl, job = backJob(dn, tg, to);
  if (allStarTeam(sd.tid)) return r.main; // Pro Bowl rotation deliberately gives each selected back snaps.
  if (job) { const b = r[job[0]]; if (job[1] || chance(.7)) return b; return dn === 4 && to <= 1 ? r.power : b === r.main ? r.other : r.main; }
  const worn = r.fresh ? clamp(((sd.tr[r.main.id] || 0) - (sd.tr[r.other.id] || 0) - .35) * .6, 0, .3) : 0; // a tired main back takes a breather if you allow it
  return chance(r.split / 100 - worn) ? r.main : r.other;
}
// What a 5-star player at his spot brings on a good day. Opponents are pulled toward it by DIFF.star in games you play; ratings on their cards do not change.
const STAR_DAY = 8.8, starBody = (p, a) => physMid(p, a) + (physLimit(p, a) - physMid(p, a)) * .7;
// How much the lines decide. trenchEdge: how far a lineman is from an average starter (about -3 to 3, 0 for anybody else), from his own rating, so the
// difficulty lift on opponents does not count twice. TRENCH: how many times over that counts on top of the rating itself, p and r for passes and runs on
// the field, sp and sr in simulated games. free and go: how long nobody picks up a rusher who beat his man, and how fast he gets home, by how much better
// he is (mid takes the usual winner's edge off). lift and up (for lifted opponents) keep two average lines where they were. Measure: tests/lines.cjs.
const TRENCH = { p: 1.25, r: 1.75, sp: 1.3, sr: .65, free: .16, go: .06, mid: 1.6, lift: .6, up: 1.3, iol: +(globalThis.IOLW ?? 1.6) }, trenchMid = dl => L?.college ? 6.05 : dl ? 7.2 : 7;
// Interior linemen (guards and center) count more than tackles: their deviation from the average is scaled by TRENCH.iol.
// A weak spot (below average) counts WEAK times over, on the lines and in coverage: it gets found.
const WEAK = 1.35;
const trenchEdge = (s, p, a) => { if (p.pos !== 'DL' && p.pos !== 'OT' && p.pos !== 'IOL') return 0; const x = (s.own(p, a) - trenchMid(p.pos === 'DL')) * (p.pos === 'IOL' ? TRENCH.iol : 1); return x < 0 ? x * WEAK : x; };
// What the units on a side add up to. Worked out again when a halftime change moves somebody's ratings (halftime.js).
function sideUnits(s) {
  const { lu, e } = s;
  s.pb = avg(s.ol, p => e(p, 'pbk')); s.rbk = avg(s.ol, p => e(p, 'rbk') * .8 + e(p, 'str') * .2) * .85 + e(lu.TE[0], 'blk') * .15;
  s.pb += avg(s.ol, p => trenchEdge(s, p, 'pbk')) * TRENCH.sp; s.rbk += avg(s.ol, p => trenchEdge(s, p, 'rbk')) * TRENCH.sr;
  const wt = (p, a, b) => p.spot === 'EDGE' ? a : b;
  s.rush = sum(lu.DL, p => e(p, 'prs') * wt(p, 1.15, .85)) / 4 * .82 + avg(lu.LB, p => e(p, 'prs')) * .18;
  s.runD = sum(lu.DL, p => (e(p,'run')*.85+e(p,'str')*.15) * wt(p, .85, 1.15)) / 4 * .48 + avg(lu.LB, p => e(p, 'run')*.75 + e(p,'tkl')*.25) * .52 + (lu.DB.filter(p => p.spot === 'S').length - 2) * .12; // a third safety helps against the run, a third corner against the pass
  s.rush += avg(lu.DL, p => trenchEdge(s, p, 'prs')) * TRENCH.sp; s.runD += avg(lu.DL, p => trenchEdge(s, p, 'run')) * TRENCH.sr;
  s.cov = avg(lu.DB, p => e(p, 'cov') * (p.spot === 'S' ? .95 : 1.05)) * .67 + avg(lu.LB, p => e(p, 'cov')) * .33;
}
function side(tid, extra = 0, star = 0) {
  const lu = allStarTeam(tid) ? lineup(tid) : seated(tid, lineup(tid)), c = T(tid).coach, o = O_SCHEME[c.os], d = D_SCHEME[c.ds], need = allStarTeam(tid) ? 0 : schemeNeed(c.os, lu), edge = lineupEdge(tid, lu);
  const staff = {}; for (const pos of POS) staff[pos] = staffBoost(T(tid), pos);
  const lift = {}, bench = allStarTeam(tid) ? 0 : nextUp(c); if (!allStarTeam(tid)) for (const pos of POS) lu[pos].forEach((p, i) => { if (!p.rand) lift[p.id] = staffLift(T(tid), p, i) + (PLAYBOOK[c.os].key.includes(pos) ? need * NEED_LIFT : 0); });
  const tr = {}; // how tired each player is in this game: 0 is fresh, about 1 is worn out
  const e = (p, a) => { let v = own(p, a); if (p.pos === 'QB' && (a === 'spd' || a === 'agi' || a === 'arm' || a === 'acc') && p.att[a] !== undefined) v = clamp(v + qbMove(p, a) - p.att[a] - (a === 'acc' && qbMove(p, a) !== p.att[a] ? .8 : 0), 1, 10.5); /* the hand accuracies read higher than the stored ones did: .8 keeps scoring where it was */ if (!star || a === 'arm' && p.att.arm === undefined) return v; const top = ABS_ATTR[a] ? starBody(p, a) : STAR_DAY; return v < top ? v + (top - v) * star : v; };
  const own = (p, a) => {
    // The arm is a body, not a skill: the rating on the card is what he throws with. A man without one counts as NO_ARM.
    if (a === 'arm') return p.att.arm === undefined ? NO_ARM : clamp(p.att.arm - (tr[p.id] || 0) * .3 - (p.inj || p.lag ? hurtCost(p, a) : 0), NO_ARM, 10);
    // College rating numbers are relative to the college pool. Only match ability takes a tier down.
    const debt=p.nflScaleDebt?.[a]||0, fade=clamp((2.5-(p.att[a]??1))/1.5,0,1), collegeSkill=L?.college ? .85 : ABS_ATTR[a]?0:debt*fade, collegePhysical=L?.college ? 1.15 : ABS_ATTR[a]?debt*fade:0;
    // Untrained, out-of-position skills should not be mistaken for strong attributes.
    if(p.att[a]===undefined) return ABS_ATTR[a]?Math.max(.5,physMid(p,a)-(L?.college||p.nflScaleDebt?1.15:0)):4-((L?.college||p.nflScaleDebt) ? .85 : 0);
    let v=p.att[a], fatigue=a==='sta'?0:(tr[p.id]||0)*(1.3-(p.att.sta??5)*.09);
    if(ABS_ATTR[a]){
      // Same sprint/quickness/strength for everyone. Schemes, morale and coaches cannot magically add mph.
      return clamp(v-fatigue*.65-Math.max(0,90-p.cond)/65-(p.inj||p.lag?hurtCost(p,a)*.6:0)-collegePhysical,(L?.college||collegePhysical>0) ? .5 : 1,10);
    }
    v=skillPerformance(v)-fatigue;
    if(p.rand)return clamp(v+extra+bench-collegeSkill,3.5-collegeSkill,10.5);
    v+=(p.morale-60)/80+(p.cond-90)/45+(o[p.pos]||d[p.pos]||0)+((DEF_POS.includes(p.pos)?c.def:c.off)-6)*.07+staff[p.pos]+(lift[p.id]||0)+(edge.lift[p.id]||0)+(p.boost||0)+hotPts(p)*.12+extra;
    if(p.inj||p.lag)v-=hurtCost(p,a);if(p.nat&&p.spot!==p.nat)v-=p.pos==='DL'?.5:.35;
    if(p.con&&p.con.yrs===1&&p.exp>3)v+=.15;
    return clamp(v-collegeSkill,3.5-collegeSkill,10.5);
  };
  const s = { own, star, tid, lu, c, need, lean: edge.lean, deep: edge.deep, e, tr, rb: rbRoles(tid, lu), ol: [lu.OT[0], ...lu.IOL, lu.OT[1]] };
  sideUnits(s);
  s.chase = avg([...lu.LB, ...lu.DB], p => e(p, 'spd') * .6 + e(p, 'agi') * .4) - 6.1; s.gasO = avg(s.ol, p => e(p, 'sta')); s.gasD = avg([...lu.DL, ...lu.LB], p => e(p, 'sta')); return s;
}
// Stamina: every snap costs a little, carrying the ball costs a lot, and a rest on the sideline brings most of it back.
function tireOut(G, d) {
  const o = G.tm[G.poss], D = G.tm[1 - G.poss], c = d.car || (d.k === 'pass' && d.tgt); for (const sd of [o, D]) for (const id in sd.tr) sd.tr[id] *= .95;
  for (const pos of OFF_POS) for (const p of o.lu[pos]) o.tr[p.id] = Math.min(1.8, (o.tr[p.id] || 0) + .045); for (const pos of DEF_POS) for (const p of D.lu[pos]) D.tr[p.id] = Math.min(1.8, (D.tr[p.id] || 0) + .045);
  const dump = d.k === 'pass' && d.tgt?.pos === 'RB' && (d.air ?? (d.y || 0) - (d.yac || 0)) < 7; // a checkdown takes much more out of a back
  if (c && o.tr[c.id] !== undefined) o.tr[c.id] = Math.min(1.8, o.tr[c.id] + (dump ? .55 : .24));
}
const rest = G => { for (const sd of G.tm) for (const id in sd.tr) sd.tr[id] *= .45; };
const late = G => G.q >= 3 ? (G.tm[G.poss].gasO - G.tm[1 - G.poss].gasD) * .12 : 0; // the fresher line wins the second half
// Team ratings. Positions count by how much they decide games, and the better man at a spot counts more than the next one, so a star corner or edge
// rusher moves the number and a third linebacker hardly does. Online leagues from before 4.6.0 keep the older mix until their next sim, because trades there read it.
const TEAM_WT = { QB: [.34], WR: [.1, .065, .035], OT: [.09, .07], IOL: [.045, .04, .035], RB: [.075, .015], TE: [.09], EDGE: [.17, .12], IDL: [.11, .07], LB: [.09, .06, .03], CB: [.12, .09], S: [.08, .06] };
const unitRate = list => { let v = 0, w = 0; for (const [k, ps] of list) [...ps].sort((a, b) => raw(b) - raw(a)).forEach((p, i) => { const x = TEAM_WT[k][Math.min(i, TEAM_WT[k].length - 1)]; v += raw(p) * x; w += x; }); return v / w; };
const offRate = tid => { const l = lineup(tid); return oneStep() ? unitRate(OFF_POS.map(k => [k, l[k]])) : (raw(l.QB[0]) * 3 + sum(l.RB, raw) * .7 + raw(l.TE[0]) + sum(l.WR, raw) * .85 + sum(l.OT, raw) + sum(l.IOL, raw) * .8) / 12.35; };
const defRate = tid => { const l = lineup(tid), at = (a, k) => a.filter(p => (p.spot === k)), no = (a, k) => a.filter(p => p.spot !== k); return oneStep() ? unitRate([['EDGE', at(l.DL, 'EDGE')], ['IDL', no(l.DL, 'EDGE')], ['LB', l.LB], ['S', at(l.DB, 'S')], ['CB', no(l.DB, 'S')]]) : (sum(l.DL, raw) * 1.1 + sum(l.LB, raw) * .9 + sum(l.DB, raw)) / 11.1; };
const teamRate = tid => offRate(tid) * (oneStep() ? .54 : .5) + defRate(tid) * (oneStep() ? .46 : .5);

// ---- game state ----
// Simulated games use the gameplay difficulty too. SIM_LV: what each level, Rookie to GOAT, gives your side of a simulated game (below 0 it helps theirs).
// SIM_REST: what your offense gets when you sim the rest of a game you started, where their side already has opp and atk from DIFF. Both are set so that a
// game simmed from the kickoff on is won about as often as one skipped altogether (76, 45, 26, 13 and 6%). If the play on the field or the sim changes, tune them again.
// Not used in an All-Star game you skip, or in the season before you arrive. G.lv marks a game simulated at your level.
// In a career, games you do not play follow the "Keeping your job" difficulty instead: Easy, Normal, Hard.
const CAR_SIM = [.3, .12, 0], simLv = () => !L.mode || L.mode === 'franchise' ? dAt(SIM_LV) : CAR_SIM[opt('car')];
const SIM_LV = [1.05, .05, -.7, -1.25, -1.9], SIM_REST = [4.8, 3.6, 5, 4.7, 4.5], PLAY_EDGE = [3.6, 2.6, 1.6, .9, .6]; // PLAY_EDGE: what the 4th down advice in a played game counts your offense as
// How often a pass goes to a running back in a normal passing play, as a share of the normal weight. Lower = fewer checkdowns.
const BACK_SHARE = .4;
// A checkdown to a running back is a safe short gain, not a big one: how much of a normal receiver's yards after the catch he gets, and how often he breaks one for a long way.
const BACK_YAC = .4, BACK_BREAK = .24;
// The secondary are sure tacklers. In played games a defensive back tackles `tk` points above his card (so he bites less on fakes and gives up less falling
// forward), wraps up from a little further (`reach`, yards) and has his tackle broken `arm` as often. In simulated games catches gain `yac` as much after the
// catch, long breakaways come `brk` as often and the breakaway part of a run is `run` as long. No rating changes.
const DB_WRAP = { tk: 3.5, reach: 1.2, arm: .35, yac: .85, brk: .5, run: .7 };
// Feeding one receiver: 0 while the ball is spread around, up to 1 when one man has most of the catches. The defense rolls coverage to him.
const HEAT = [.5, .75, .9, 1, 1.1]; // how hard it reacts, by difficulty
function heatOf(G, p) {
  const s = G.box?.[p.id]; if (G.tut || !s || (s.rc || 0) < 3) return 0;
  const att = sum(G.tm[G.poss].lu.QB, q => G.box[q.id]?.pa || 0), vol = clamp((s.rc - 3) / 5 + Math.max(0, (s.rcy || 0) - 60) / 120, 0, 1);
  return clamp(vol * clamp(((s.tg || 0) / Math.max(8, att) - .2) / .18, 0, 1) * dAt(HEAT), 0, 1);
}
// Open-field stopping: how much of the yards after contact or the catch a defense gives up. Better defenses give up less.
const YAC_KEEP = .9, RUN_STOP = .15;
const stopYac = D => YAC_KEEP * clamp(1 - (D.cov - (L.college ? 6.1 : 7.2)) * .06, .85, 1.1);
// Games the computer plays by itself, in the NFL, are tuned toward real 2025 numbers. Played games (the opponent's drives too) and college are not touched.
// pc, int, sack: completions, picks and sacks. yac, run: yards after the catch and per run. clock: seconds a play uses. fg: field goal odds.
// form: how much a team's level swings from one game to the next, so the better team can lose. rush, share, spread: how much one man can pile up sacks or catches.
// even: takes back part of the gap between two rosters. ease: the team behind plays a little better and the one ahead a little worse. elite: trims the very best arms. spell: extra snaps off for the main back.
// day: how good both offenses are today (shootout or slugfest). pace and mix: how fast the game moves and how much each side throws.
// Online leagues use it too: a sim's results are saved and sent to everyone, not played again on each device.
const SIM_REAL = { pc: .037, int: .88, sack: .93, yac: 1.36, run: .34, clock: 1.04, fg: .11, form: .7, rush: .35, share: .27, spread: .8, ease: .55, even: .42, elite: .03, spell: .14, day: .6, pace: .05, mix: .06 };
// Long-run tuning (2027-01-02), for leagues marked L.lp (balance.js). bench and bench2: how often a throw meant for a receiver or the tight end goes to
// the man behind him on the depth chart, as real teams rotate. rz: completions lost close to the goal line, so more drives end in a field goal.
const SIM_LONG = { ...SIM_REAL, pc: .03, elite: .04, sack: .79, bench: .27, bench2: .22, rz: .09 };
const simBench = sd => sd.bench2nd ||= (r => ({ WR: r('WR', 2), TE: r('TE', 1) }))((pos, n) => { const on = new Set(sd.lu[pos].map(p => p.id)); return roster(sd.tid).filter(p => p.pos === pos && !on.has(p.id) && !onIR(p) && healthy(p)).sort((a, b) => raw(b) - raw(a)).slice(0, n); });
function newGame(h, a, o = {}) {
  const my = allStarTeam(h) ? 32 + T(me()).conf : me(), mine = h === my || a === my, ex = mine && o.play ? dRow().opp : 0, star = ex ? dRow().star : 0;
  const G = { h, a, tm: [side(h, h === my ? 0 : ex, h === my ? 0 : star), side(a, a === my ? 0 : ex, a === my ? 0 : star)], played: !!o.play, sc: [0, 0], line: [[0, 0, 0, 0], [0, 0, 0, 0]], q: 1, Q: o.Q || 900, spp: o.spp || (L.college ? 30.8 : 33.2), poss: ri(0, 1), yl: 25, dn: 1, tg: 10, tot: [0, 1].map(() => ({ n: 0, p: 0, r: 0, sk: 0, to: 0 })), box: {}, log: [], to: [3, 3], phase: 'play', over: false, po: !!o.po, otp: 0, plays: 0, drive: { n: 0, y: 25, kr: 1 } };
  G.lv = mine && !o.play && !allStarTeam(h) && !L.auto ? 1 : 0; G.ex = [h === my ? 0 : ex, a === my ? 0 : ex]; G.st5 = [h === my ? 0 : star, a === my ? 0 : star]; G.my = mine ? h === my ? 0 : 1 : -1; G.t = G.Q; { const f = wxOf(h, a); G.wx = f.k; G.wind = f.w; } G.first = G.poss; G.tm[0].adv = allStarTeam(h) || (o.po && L.round === 3) || (!o.po && L.nflSchedule2026 && L.sched?.[L.week]?.some(g=>g.h===h&&g.a===a&&g.neutral)) ? 0 : .12; G.tm[1].adv = 0;
  G.sv = !L.college && !o.play && !allStarTeam(h) ? L.lp ? SIM_LONG : SIM_REAL : null; if (G.sv) { const gap = (teamRate(h) - teamRate(a)) * G.sv.even; G.tm[0].adv += gauss(0, G.sv.form) - gap; G.tm[1].adv += gauss(0, G.sv.form) + gap; G.day = gauss(0, G.sv.day); G.pace = clamp(gauss(1, G.sv.pace), .88, 1.12); G.mix = [gauss(0, G.sv.mix), gauss(0, G.sv.mix)]; }
  return G;
}
// How well he wins a ball with a defender on him. Backs have no rating of their own for it, so their hands stand in.
const grab = (sd, p) => p.att.ctc !== undefined ? sd.e(p, 'ctc') : sd.e(p, 'hnd') * .75;
// How well a defender catches. Linebackers have no rating of their own for it, so part of their coverage stands in.
const hawkOf = (sd, p) => p.att.hnd !== undefined ? sd.e(p, 'hnd') : sd.e(p, 'cov') * .7;
const rec = (G, p, k, n = 1) => { if (!p||p.rand) return; const b = G.box[p.id] || (G.box[p.id] = {}); if (k.endsWith('lg') || k === 'fgl') b[k] = Math.max(b[k] || 0, n); else b[k] = (b[k] || 0) + n; };
const say = (G, t, big) => { G.log.push({ q: G.q, t: Math.max(0, Math.ceil(G.t)), s: G.poss, x: t, big, sc: [...G.sc] }); return t; };
const spot = y => y === 50 ? 'midfield' : y < 50 ? 'own ' + Math.max(1, Math.round(y)) : 'opp ' + Math.max(1, Math.round(100 - y));
const clockStr = G => `${Math.floor(Math.max(0, G.t) / 60)}:${String(Math.floor(Math.max(0, G.t) % 60)).padStart(2, '0')}`;
// G.sum lists every score for the box score. The point after is added to the touchdown it belongs to.
function addScore(G, s, n) { const S = G.sum || (G.sum = []); G.sc[s] += n; if (G.phase === 'pat' && n < 3 && S.length) { S.at(-1).pat = n; S.at(-1).sc = [...G.sc]; } else S.push({ q: G.q, t: Math.max(0, Math.ceil(G.t)), s, n, sc: [...G.sc], x: n === 6 ? G.log.at(-1)?.x || '' : n === 2 ? 'Safety' : '' }); const q = Math.min(G.q, 5) - 1; G.line[s][q] = (G.line[s][q] || 0) + n; }
function simKickReturn(G){
 if(!G.drive?.kr||G.drive.n||G.phase!=='play')return false;G.drive.kr=0;
 const o=G.tm[G.poss],D=G.tm[1-G.poss];
 if(!chance(L.college?.39:.66)){G.yl=L.college?25:35;G.tg=Math.min(10,100-G.yl);G.drive.y=G.yl;return false;}
 const men=[...o.lu.WR,...o.lu.RB].filter(p=>!p.rand),p=men.sort((a,b)=>(o.e(b,'spd')+o.e(b,'agi')-(b===o.rb.main?1.5:0))-(o.e(a,'spd')+o.e(a,'agi')-(a===o.rb.main?1.5:0)))[0]||o.lu.RB[1],at=L.college?ri(0,5):ri(0,8);
 const base=gauss((L.college?20:25)+(o.e(p,'spd')-6)*.65-D.chase*.5,5.8),big=chance(.032+o.e(p,'agi')*.002)?expo(20):0,y=clamp(Math.round(base+big),4,100-at);
 rec(G,p,'kr');rec(G,p,'kry',y);rec(G,p,'krlg',y);tick(G,Math.min(Math.max(0,G.t),Math.max(2,Math.round(5*(G.spp/28)))));if(at+y>=100){rec(G,p,'krt');say(G,nm(p)+' returns the kickoff for a touchdown',1);addScore(G,G.poss,6);G.phase='pat';G.sum.at(-1).x=nm(p)+' kickoff return touchdown';return true;}
 G.yl=clamp(at+y,1,99);G.tg=Math.min(10,100-G.yl);G.drive.y=G.yl;say(G,nm(p)+' returns the kick to the '+spot(G.yl));checkClock(G);return true;
}
function kickoff(G, to) {
  const k = to === undefined ? G.poss : 1 - to, down = G.sc[1 - k] - G.sc[k], late = G.q === 4 && G.t > 0 && down > 0 && down < 17 && G.t < 200 * G.spp / 28, you = G.played && k === G.my;
  if (late && !you && G.t < 110 * G.spp / 28) return onside(G, k); flip(G, clamp(Math.round(gauss(27, 4)), 12, 48), to); G.drive.kr = 1; if (late && you) G.on = 1; // your own choice comes before their first play
}
// A short kick to get the ball right back. It works about one time in six, and a miss gives them a short field.
const onsideOdds = (G, k) => clamp(.09 + G.tm[k].e(G.tm[k].lu.K[0], 'kac') * .011, .1, .2);
function onside(G, k) { const got = chance(onsideOdds(G, k)); if (G.t > 3) tick(G, 2); flip(G, got ? ri(44, 50) : ri(52, 58), got ? k : 1 - k); say(G, got ? `Onside kick, and ${tname(G.tm[k].tid)} ${does(G.tm[k].tid, 'recover')} it` : `${tname(G.tm[k].tid)} ${does(G.tm[k].tid, 'try')} an onside kick. No good`, 1); return got; }
function flip(G, yl, to) {
  G.on = 0; G.pend = 0; rest(G); G.poss = to ?? 1 - G.poss; G.yl = Math.round(clamp(yl, 1, 99)); G.dn = 1; G.tg = Math.min(10, 100 - G.yl); G.phase = 'play'; G.drive = { n: 0, y: G.yl };
  if (G.q > 4) { G.otp++; if (G.otp >= 2 && G.sc[0] !== G.sc[1]) G.over = true; }
}
function tick(G, s) { G.t -= s; const o = G.tot[G.poss]; o.top = (o.top || 0) + s; }
function checkClock(G) {
  if (G.over || G.phase !== 'play' || G.t > 0) return;
  if (G.q >= 4 && G.sc[0] !== G.sc[1] && !(G.po && G.q > 4 && G.otp < 2)) { G.over = true; return; } // a playoff overtime never ends before both teams have had the ball
  if (G.q === 5 && !G.po) { G.over = true; return; }
  G.q++; G.t = G.Q; G.newQ = true; G.runoff = 0;
  if (G.q === 3) { flip(G, 26, 1 - G.first); G.drive.kr = 1; G.to = [3, 3]; }
  if (G.q === 5) { G.t = G.Q * .67; G.otp = -1; G.to = [2, 2]; const w = ri(0, 1), you = G.played && G.my >= 0; flip(G, 26, you && w !== G.my && chance(.6) ? G.my : w); G.drive.kr = 1; G.otp = 0; G.toss = !you ? 0 : w === G.my ? 1 : 2; } // toss: 1 you choose, 2 they chose
}
// Apply a finished play. r: {k: run|pass|inc|sack|int|fum, y: yards gained, oob, secs}
function applyPlay(G, r) {
  G.plays++; G.drive.n++; G.drive.s = (G.drive.s || 0) + r.secs; tireOut(G, r); hurtPlay(G, r);
  if (chaseTo(G, r)) { G.to[G.poss]--; r = { ...r, secs: Math.min(6, r.secs), stop: 1 }; }
  // At the end of a half, the clock after their play runs separately, so you get the chance to stop it.
  const play = Math.min(6, r.secs); if (G.played && G.my >= 0 && G.poss !== G.my && G.to[G.my] > 0 && (G.q === 2 || G.q > 3) && !r.oob && !r.stop && ['run', 'pass', 'sack'].includes(r.k) && G.t - r.secs <= 0 && G.t > play) { G.pend = r.secs - play; r = { ...r, secs: play }; }
  const o = G.tot[G.poss], add = k => o[k] = (o[k] || 0) + 1, third = G.dn === 3, made = !['int', 'fum'].includes(r.k) && r.y >= G.tg - .05; if (third) add('t3'); if (made) { add('fd'); if (third) add('c3'); }
  const at = G.yl + r.y; tick(G, r.secs); G.runoff = ['run', 'pass', 'sack'].includes(r.k) && !r.oob && !r.stop ? Math.max(0, Math.min(r.secs - 2, G.t + r.secs)) : 0; if (G.pend) G.runoff = 0; // what a timeout by the defense gives back
  if (r.k === 'int' || r.k === 'fum') {
    if (r.dtd) { G.poss = 1 - G.poss; addScore(G, G.poss, 6); G.phase = 'pat'; if (G.q > 4) G.over = true; return 'dtd'; }
    flip(G, at >= 100 ? 20 : 100 - clamp(at, 1, 99) + (r.ret || 0)); checkClock(G); return 'turnover';
  }
  if (at >= 100) { addScore(G, G.poss, 6); G.phase = 'pat'; if (G.q > 4 && G.otp >= 1 && G.sc[G.poss] > G.sc[1 - G.poss]) G.over = true; return 'td'; } // overtime: once both teams have had the ball, a touchdown for the lead ends it
  if (at <= 0) { addScore(G, 1 - G.poss, 2); if (G.q > 4) { G.over = true; return 'safety'; } flip(G, 35); checkClock(G); return 'safety'; }
  G.yl = at; G.tg -= r.y;
  let out = '';
  if (G.tg <= .05) { G.dn = 1; G.tg = Math.min(10, 100 - G.yl); out = 'first'; }
  else if (++G.dn > 4) { flip(G, 100 - G.yl); out = 'downs'; }
  if (r.stop && G.t > 0) say(G, `${tname(G.tm[G.poss].tid)} ${does(G.tm[G.poss].tid, 'use')} a timeout`); checkClock(G); return out;
}
// Timeouts for a computer offense: late in a half, on a play that would leave the clock running, when points still help.
function chaseTo(G, r) { const s = G.poss, d = G.sc[s] - G.sc[1 - s], k = G.spp / 28; return !(G.played && s === G.my) && G.to[s] > 0 && !r.oob && ['run', 'pass', 'sack'].includes(r.k) && r.secs > 6 && G.t > 6 && G.t < 90 * k && G.yl + r.y < 100 && G.dn + (r.y < G.tg ? 1 : 0) < 5 && (G.q === 2 ? G.yl > 40 : G.q > 3 && d <= 0 && d > -17); }
function doPat(G, good, two) { if (good) addScore(G, G.poss, two ? 2 : 1); else if (G.sum?.length) G.sum.at(-1).pat = 0; kickoff(G); checkClock(G); }
const fgDist = G => Math.round(100 - G.yl + 17);
const fgProb = (sd, d, G) => { const k = sd.lu.K[0], mx = 44 + sd.e(k, 'leg') * 2.1; return d > mx ? .02 : clamp(1.06 - Math.pow(Math.max(0, d - 18) / 62, 1.7) * 1.5 + (sd.e(k, 'kac') - 6) * .025 - (L.college?clamp((d-20)*.002,0,.08):0) + (G?.sv?.fg || 0) - wxFg(G, d), .05, .99); };
function doFg(G, good, d) {
  const k = G.tm[G.poss].lu.K[0]; rec(G, k, 'fga'); if (good) { rec(G, k, 'fgm'); rec(G, k, 'fgl', d); }
  tick(G, 5); if (good) { addScore(G, G.poss, 3); G.sum.at(-1).x = `${nm(k)} ${d} yard field goal`; say(G, `${nm(k)} hits a ${d} yard field goal`, 1); kickoff(G); } else { say(G, `${nm(k)} misses from ${d}`); flip(G, Math.max(20, 100 - G.yl + 7)); }
  checkClock(G);
}
function doPunt(G, u) {
  const sd = G.tm[G.poss], k = sd.lu.K[0]; if (u) return puntDone(G, k, u.net, u.opp, u.tb, u.x); const d = clamp(gauss(38 + sd.e(k, 'pnt') * 1.1, 6), 22, 66), net = Math.min(d, 99.5 - G.yl), land = G.yl + net;
  let opp = 100 - land, tb = 0; if (opp < 5 && chance(.6)) { opp = 20; tb = 1; } else opp = Math.min(60, opp + Math.max(0, Math.round(expo(4))));
  return puntDone(G, k, net, opp, tb);
}
function puntDone(G, k, net, opp, tb, x = tb ? ', touchback' : '') {
  rec(G, k, 'pn'); rec(G, k, 'pny', Math.round(net)); if (opp <= 20 && !tb) rec(G, k, 'p20');
  tick(G, 8); const t = say(G, `${nm(k)} punts ${Math.round(net)} yards${x}`); flip(G, opp); checkClock(G); return t;
}
// ---- stats shared by simulated plays and plays you control ----
function statPlay(G, d) {
  const o = G.tm[G.poss], q = d.thr || o.lu.QB[0], y = Math.round(d.y), tt = G.tot[G.poss]; tt.n++; if (d.k === 'pass' || d.k === 'sack') tt.p += y; if (d.k === 'run' || d.k === 'fum') tt.r += y; if (d.k === 'sack') tt.sk++; if (d.k === 'int' || d.k === 'fum') tt.to++;
  if (['pass', 'inc', 'int', 'sack'].includes(d.k) || d.strip) {
    for (const p of o.ol) rec(G, p, 'pbs');
    if (d.presBy) { rec(G, d.presBy, 'prs'); if (d.beat) rec(G, d.beat, 'pra'); }
  } else for (const p of o.ol) { rec(G, p, 'rbs'); if (d.y > 3 && chance(.05 + G.tm[G.poss].e(p, 'rbk') * .008)) rec(G, p, 'pan'); }
  if(d.loose){rec(G,d.car||d.tgt||q,'fum');rec(G,d.tack,'ff');}
  if (d.strip) { tt.r -= y; tt.p += y; tt.sk++; rec(G, q, 'fum'); rec(G, d.tack, 'ff'); }
  if (d.k === 'sack' || d.strip) { if(L.college){tt.p-=y;tt.r+=y;rec(G,q,'ra');rec(G,q,'ry',y);} rec(G, q, 'psk'); rec(G, d.tack, 'sk'); rec(G, d.tack, 'tk'); rec(G, d.tack, 'tfl'); if (d.beat) rec(G, d.beat, 'ska'); return; }
  if (d.k === 'pass' || d.k === 'inc' || d.k === 'int') {
    rec(G, q, 'pa'); if (d.tgt) rec(G, d.tgt, 'tg'); if (d.cov) { rec(G, d.cov, 'tga'); rec(G, d.cov, 'tda', 0); }
    if (d.k === 'inc') { if (d.drop && d.tgt) rec(G, d.tgt, 'drp'); if (d.pbu) rec(G, d.pbu, 'pbu'); return; }
    if (d.k === 'int') { rec(G, q, 'pin'); rec(G, d.by, 'int'); if (d.dtd) rec(G, d.by, 'dtd'); return; }
    rec(G, q, 'pc'); rec(G, q, 'py', y); rec(G, q, 'plg', y); rec(G, d.tgt, 'rc'); rec(G, d.tgt, 'rcy', y); rec(G, d.tgt, 'rclg', y); rec(G, d.tgt, 'yac', Math.round(d.yac || 0));
    if (y >= 20) { rec(G, q, 'p20s'); rec(G, d.tgt, 'r20s'); }
    if (d.cov) { rec(G, d.cov, 'cma'); rec(G, d.cov, 'yda', y); if (d.td) rec(G, d.cov, 'tda'); }
    if (d.td) { rec(G, q, 'ptd'); rec(G, d.tgt, 'rctd'); }
  }
  if (d.k === 'run' || d.k === 'fum') {
    rec(G, d.car, 'ra'); rec(G, d.car, 'ry', y); rec(G, d.car, 'rlg', y); if (y >= 10) rec(G, d.car, 'r10s'); if (d.yco) rec(G, d.car, 'ryc', Math.round(d.yco)); if (d.td) rec(G, d.car, 'rtd');
  }
  if (d.brk) { const c = d.car || d.tgt; rec(G, c, 'brk', d.brk); (d.miss || []).forEach(p => rec(G, p, 'mtk')); }
  if (d.k === 'fum') { rec(G, d.car, 'fum'); rec(G, d.tack, 'ff'); }
  if (d.tack && !d.td) { rec(G, d.tack, 'tk'); if (d.y < 0) rec(G, d.tack, 'tfl'); if(d.assist&&d.assist!==d.tack)rec(G,d.assist,'tk'); }
}
function tackler(D, y,kind='run',exclude=null) {
  const pass=kind==='pass',g=y<3?(pass?{DL:.22,LB:1.1,DB:1.1}:{DL:1.15,LB:1.55,DB:.26}):y<10?(pass?{DL:.08,LB:1.12,DB:1.45}:{DL:.34,LB:1.65,DB:.78}):{DL:.025,LB:.48,DB:1.65};
  return wpick([...D.lu.DL,...D.lu.LB,...D.lu.DB].filter(p=>p!==exclude),p=>g[p.pos]*Math.max(1,D.e(p,'tkl'))**1.25*(p.spot==='S'&&y>6?1.18:1));
}
// ---- one simulated play ----
// How much of a runner a quarterback is: 0 for a statue, about .7 for a speed of 8, 1 for the very fastest.
const legs = (o,q) => clamp((o.e(q,'spd')-4.8)/4.2,0,1);
// A relative propensity to call QB runs; actual movement still uses tier-reduced speed.
const qbRushTendency=(o,q)=>clamp((o.e(q,'spd')+(L.college?1.15:0)-3.8)/5.5,0,1);
// Some plays end at the sideline. In a computer game it only matters when the clock does; in yours it always stops the clock.
function sideline(G, d, hurry) {
  const k = G.spp / 28, crunch = (G.q === 2 || G.q > 3) && G.t < 120 * k; if (d.td || d.y < 2 || (d.k !== 'run' && d.k !== 'pass') || !(G.played || crunch) || !chance((d.k === 'run' ? .1 : .15) * (hurry && crunch ? 2.8 : 1))) return '';
  d.oob = 1; d.secs = Math.min(6, d.secs); return ', out of bounds';
}
// Comparable arm power for both live and simulated play, measured from release point.
// Rating 1 ≈ 42 yards; rating 10 ≈ 74 yards in favorable conditions.
// Arm strength, 0.1 to 10 as shown on the card. armDistance: the longest throw in yards, 15 at 0.1 and 65 at 10, evenly between.
// NO_ARM: anybody without the rating, such as a back or receiver who throws on a trick play.
// armEdge: -2.6 (no arm) to 1.7 (cannon) against an average starter. armDeep: how much of that counts at a distance, nothing under 10 yards and all of it from 26.
const NO_ARM = .1, armDistance = arm => 15 + (clamp(arm, NO_ARM, 10) - NO_ARM) * 50 / 9.9;
const armEdge = arm => clamp((clamp(arm, NO_ARM, 10) - (L?.college ? 5 : 6.6)) / 1.9, -2.6, 1.7);
const armDeep = (arm, d) => armEdge(arm) * clamp((d - 10) / 16, 0, 1);
const depthLoss = (yards,poise) => (Math.max(0,yards)*.008 + Math.max(0,yards-15)**1.35*.00225) * (1.22-.045*clamp(poise,1,10));
// The average starting defensive back's coverage, on this level of opponent. covEdge: how far a man is from that, about -1.5 (lost) to 1.4 (shutdown).
const covMid = sd => { const m = L?.college ? 6.1 : 7.3; return m + (9.1 - m) * (sd.star || 0); };
const covEdge = (sd, p) => { if (p.pos !== 'DB') return 0; const x = (sd.e(p, 'cov') - covMid(sd)) / 2; return clamp(x < 0 ? x * WEAK : x, -2, 1.4); };
const accMid = () => L?.college ? 6.1 : 7.4; // the average starter's accuracy
// How far off a quarterback is against an average NFL starter (1): about .45 for the best, 2 for a poor one, 3 for one who can't throw.
// Every accuracy effect on the field runs through this. College skill numbers sit lower, so they get their own average.
const aimMiss = acc => clamp(Math.exp((accMid() - clamp(acc,1,10)) * .31), .4, 3.4);
const throwSpread = (distance,acc,poi,pressure,wind=1) => {
 const d=Math.max(0,distance),a=clamp(acc,1,10),p=clamp(poi,1,10),deep=Math.max(0,d-10);
 return Math.max(.09,((.25+d*.029)+(.013*deep+.0009*deep*deep)*(1.25-.065*p)*.5)*aimMiss(a)*(pressure?1.85-.065*p:1)*wind);
};
// Game-level scouting is by possession, not by the current play or aim.
// Both simulation and the field engine use these calls. No changes to player ratings.
function defMemory(G){const a=G.defHab||(G.defHab=[null,null]);return a[G.poss]||(a[G.poss]={r:0,s:0,d:0,n:0,qb:0})}
function defNote(G,k,qb=false,wide=false){if(G.tut)return;const h=defMemory(G);for(const q of ['r','s','d','qb','o'])h[q]=(h[q]||0)*.87;h[k]+=.13;if(qb)h.qb+=.13;if(wide)h.o+=.13;h.runs??=Math.round(h.n*(h.r||0)/((h.r||0)+(h.s||0)+(h.d||0)||1));if(k==='r'&&!qb)h.runs++;h.n++}
function defTendencies(G){
 const h=G.defHab?.[G.poss]||(!G.defHab&&G.poss===G.my?G.hab:null),total=(h?.r||0)+(h?.s||0)+(h?.d||0)||1,strength=G.tut||!h||h.n<4?0:clamp(.45+(dLv()||0)*.15,0,1.05)*Math.min(1,h.n/7);
 return {run:(h?.r||0)/total,short:(h?.s||0)/total,deep:(h?.d||0)/total,qb:(h?.qb||0)/total,strength,box:clamp(((h?.r||0)/total-.45)*.95*strength,0,.35),tight:clamp(((h?.s||0)/total-.5)*3.5*strength,0,1.25)};
}
// Leaning on one thing backfires: 0 while you mix it up, up to 1 when nearly every call is a pass, a run, or the quarterback taking off.
function leanOn(G){const t=defTendencies(G),k=t.strength,at=(v,from,span)=>clamp((v-from)/span,0,1)*k;return {pass:clamp(at(t.short+t.deep,.66,.25),0,1),run:clamp(at(t.run,.56,.28),0,1),qb:clamp(at(t.qb,.18,.3),0,1)}}
// The same for a back who gets nearly all of the carries.
function runnerHeat(G,p){const s=G.box?.[p.id];if(G.tut||!s||(s.ra||0)<9||p.pos==='QB')return 0;const all=sum(Object.keys(G.box).filter(id=>G.tm[G.poss].lu.RB.some(b=>String(b.id)===id)||G.tm[G.poss].lu.QB.some(b=>String(b.id)===id)),id=>G.box[id].ra||0);return clamp((s.ra-8)/10,0,1)*clamp((s.ra/Math.max(1,all)-.6)/.3,0,1)*clamp(dAt(HEAT),0,1)}
// Run the ball like a real NFL team, about 4 calls in 10, or the defense gets much harder: 0 at 38% handoffs or better over the whole game,
// up to 1 at 18% or less. Your quarterback taking off does not count. Nobody is asked to run when trailing with under 4 minutes left.
// NORUN: levels added to a played game, and what it takes off your side of a simulated one.
const NORUN = { levels: 1.25, adv: 1.4, ok: .38, span: .2 };
function noRun(G){const h=G.tut?null:G.defHab?.[G.poss];if(!h||h.n<7)return 0;if(G.q>=4&&G.sc[G.poss]<G.sc[1-G.poss]&&G.t/(G.spp/28)<240)return 0;return clamp((NORUN.ok-(h.runs??h.n*(h.r||0)/((h.r||0)+(h.s||0)+(h.d||0)||1))/h.n)/NORUN.span,0,1)*Math.min(1,(h.n-6)/5)}
function defensiveCall(G,O,D,opts={}){
 const dn=opts.two?1:G.dn,tg=opts.two?2:G.tg,yl=opts.two?98:G.yl,scheme=D.c.ds,h=defTendencies(G),time=G.t/(G.spp/28),defLead=G.sc[1-G.poss]-G.sc[G.poss],short=tg<=2.5&&dn>=2,passing=dn>=3&&tg>=7,long=passing||dn===2&&tg>=11,goal=yl>=92,prevent=G.q>=4&&time<120&&defLead>=4&&yl<68;
 // Relative strengths inform risk-taking; this is not pre-snap knowledge of the play itself.
 const manSkill=avg(D.lu.DB,p=>D.e(p,'cov'))-avg(O.lu.WR,p=>O.e(p,'rte'));
 const rushEdge=D.rush-O.pb, runEdge=O.rbk-D.runD;
 const w={man:20,c2:15,c3:28,c4:8,'2man':10,blitz:12,zblitz:7};
 if(scheme==='Zone Shell'){w.c2+=12;w.c3+=13;w.c4+=7;w.blitz*=.55;w.man*=.7}
 if(scheme==='Blitz Happy'){w.blitz+=14;w.zblitz+=7;w.c4*=.6}
 if(scheme==='Pressure Front'){w.zblitz+=6;w.c3+=5;w.man+=4}
 if(short){w.man+=26;w.c3+=22;w.blitz+=12;w.c2*=.42;w.c4*=.2;w['2man']*=.45}
 if(long){w.c4+=22;w.c2+=13;w['2man']+=20;w.man*=.55;w.c3+=5;w.blitz*=.8}
 if(goal){w.man+=25;w.c3+=15;w.blitz+=7;w.c4*=.16;w.c2*=.72;w['2man']+=7}
 if(prevent){w.c4+=68;w.c2+=45;w['2man']+=13;w.blitz*=.12;w.zblitz*=.2;w.man*=.2}
 if(h.strength){w.man+=Math.max(0,h.run-.45)*22*h.strength;w.c3+=Math.max(0,h.short-.45)*30*h.strength;w.zblitz+=Math.max(0,h.short-.55)*19*h.strength;w.c4+=Math.max(0,h.deep-.26)*53*h.strength;w.c2+=Math.max(0,h.deep-.3)*35*h.strength;w.blitz*=1-Math.min(.35,h.qb*.7*h.strength)}
 const spam=G.tut?0:clamp((h.deep-.35)*2.2,0,1)*Math.min(1,(G.defHab?.[G.poss]?.n||0)/7);if(spam){w.c4+=60*spam;w.c2+=30*spam;w.man*=1-.6*spam;w.blitz*=1-.5*spam;w.zblitz*=1-.4*spam}
  const ln=leanOn(G);if(ln.pass){w.c2+=22*ln.pass;w.c4+=14*ln.pass;w['2man']+=20*ln.pass;w.zblitz+=12*ln.pass}
 w.man*=clamp(1+manSkill*.09,.73,1.27);w['2man']*=clamp(1+manSkill*.06,.8,1.2);w.zblitz*=clamp(1+rushEdge*.06,.8,1.2);
 const box=!opts.two&&!long&&!prevent&&yl<92&&chance(clamp((.08+(short?.44:0)+h.box)*(1-.6*leanOn(G).pass)+.35*leanOn(G).run+Math.max(0,runEdge)*.025,0,.77));
 if(box){w.man+=26;w.c3+=38;w.c2*=.16;w.c4*=.08;w['2man']*=.25}
 const type=wpick(Object.keys(w),k=>w[k]);const shell=['c2','c4','2man'].includes(type),blitz=['blitz','zblitz'].includes(type),spy=!(short||goal||prevent)&&!blitz&&chance(clamp(.065+legs(O,O.lu.QB[0])*(L.college?.45:.40)+h.qb*.43,0,.69));
 return {type,box,shell,blitz,spy,long,goal,prevent,tight:h.tight};
}
const PASS_MID = .566; // NFL is slightly pass-first; college has more called runs and mobile QBs.
function simExtraPoint(G) { const o=G.tm[G.poss],kk=o.lu.K[0],good=chance(clamp((L.college?.93:.9)+o.e(kk,'kac')*.009,0,.99)); rec(G,kk,'xpa'); if(good)rec(G,kk,'xpm'); else say(G,nm(kk)+' misses the extra point'); doPat(G,good); return good; }
function simStep(G) {
  if(G.drive?.kr&&G.phase==='play'&&(simKickReturn(G)||G.over))return;
  if (G.pend) { tick(G, G.pend); G.pend = 0; checkClock(G); if (G.over || G.phase !== 'play') return; if (G.poss === G.my) return; }
  const sv = G.sv, o = G.tm[G.poss], D = G.tm[1 - G.poss], lead = G.sc[G.poss] - G.sc[1 - G.poss], adv = o.adv - D.adv + (G.lv ? simLv() * (G.poss === G.my ? 1 : -1) : G.my >= 0 && G.played ? G.poss === G.my ? dAt(SIM_REST) : dRow().atk : 0) - (G.my >= 0 && G.poss === G.my ? NORUN.adv * Math.max(noRun(G), noPass(G)) : 0) - (sv?.ease || 0) * clamp(lead / 14, -1, 1) + (G.day || 0), k = G.spp / 28, left = G.q >= 4 ? G.t : 9999;
  if (G.phase === 'pat') {
    const kk = o.lu.K[0];
    if (G.q >= 4 && [-10, -5, -2, 1, 5, 12].includes(lead)) { const g = chance(.47); say(G, g ? 'Two-point try is good' : 'Two-point try fails'); doPat(G, g, true); }
    else simExtraPoint(G);
    return;
  }
  const last = G.q > 4 && G.otp === 1 && lead < 0, desperate = last || (left < 240 * k && lead < 0) || (G.q > 4 && !G.po && lead === 0 && G.t < 200 * k); // last: overtime, and this is their only chance to answer
  if (G.dn === 4) {
    const d = fgDist(G), pr = fgProb(o, d, G), c = fourthCall(G);
    if (c === 'fg') { doFg(G, chance(pr), d); return; } if (c === 'punt') { doPunt(G); return; }
  }
  if (((G.q === 2 && G.t < 12 * k) || (G.q >= 4 && G.t < 12 * k && lead <= 0 && lead >= -3)) && fgProb(o, fgDist(G), G) > .35) { const d = fgDist(G); doFg(G, chance(fgProb(o, d, G)), d); return; }
  // Ahead with the game in hand: take a knee. Against you only once your timeouts are gone.
  if (G.q === 4 && lead > 0 && G.yl > 3 && G.t <= Math.max(0,4-G.dn-(G.to[1-G.poss]||0))*G.spp && !(G.played && G.poss !== G.my && G.to[G.my] > 0)) { G.drive.n++; G.plays++; G.tot[G.poss].n++; G.tot[G.poss].r--; rec(G,o.lu.QB[0],'ra'); rec(G,o.lu.QB[0],'ry',-1); G.tg++; G.yl--; if (++G.dn > 4) G.dn = 4; tick(G, G.spp * 1.25); G.runoff = 0; say(G, `${nm(o.lu.QB[0])} takes a knee`); checkClock(G); return; }
  const call=defensiveCall(G,o,D), lean=leanOn(G);
  let pp = (L.college?.508:PASS_MID) + O_SCHEME[o.c.os].pass * (L.college?.9:.7) + clamp(o.lean||0,-.14,.14) - clamp(lead - 6, 0, 11) * .009;
  if (G.dn===1) pp-=G.tg>10?.0:.025; if (G.dn === 3 || G.dn===4) pp += G.tg > 5 ? .29 : G.tg <= 2 ? -.24 : .06; if (G.dn === 2 && G.tg > 8) pp += .12; if (desperate) pp += .25; if (left < 420 * k && lead > 0) pp -= .27; if (G.yl > 95) pp -= .15; if (G.wx !== 'clear') pp -= .03;
  const work = callLean(G); pp=clamp(pp+work.pass+(G.mix?.[G.poss]||0),.08,.92);
  const bs = bookOf(o.c.os).sim, ds = call.type, rz = clamp((G.yl - 80) / 12, 0, 1), T0 = G.tot[G.poss];
  const q = o.lu.QB[0], base = G.spp * (sv?.clock || 1) * (G.pace || 1) * (desperate || (G.q === 2 && G.t < 120 * k && lead <= 7) ? .55 : left < 420 * k && lead > 0 ? 1.3 : 1);
  const dn3 = G.dn === 3, d = { y: 0, secs: base * rnd(.85, 1.15) }, max = 100 - G.yl;
  let bk = pickBack(o, G.dn, G.tg, G.yl); if (sv && bk === o.rb.main && chance(sv.spell)) bk = o.rb.other; // the back who is in for this snap, run or pass
  let txt;
  if (chance(pp)) {
    const early = G.dn < 3 && G.tg > 1 && G.tg <= 10, act = early && !desperate && chance(clamp(.2 + (T0.r / Math.max(6, T0.n) - 1.9) * .06, .08, .34)), scr = !act && !rz && G.tg > 5 && chance((call.blitz ? .125 : .065) * bs.scr);
    const press = !scr && chance(clamp(.275 + (D.rush - o.pb - late(G)) * .06 + (call.blitz ? .105 : call.shell ? -.025 : .005) + (act ? .035 : 0) - adv * .045 + lean.pass * .07, .07, .68));
    if (press) { d.presBy = wpick([...D.lu.DL, ...D.lu.LB], p => Math.pow(D.e(p, 'prs'), sv ? 1.1 : 1.4) / (1 + (sv?.rush || 0) * (G.box[p.id]?.sk || 0)) * (p.pos === 'LB' ? (call.blitz?.7:.26) : p.spot === 'EDGE' ? 1.3 : .8)); d.beat = wpick(o.ol, p => (12 - o.e(p, 'pbk')) ** 2); }
    const lg = legs(o, q),mobile=qbRushTendency(o,q)*(L.college?clamp(1.3-(G.box[q.id]?.ra||0)*.06,.35,1):1), go = !press && !scr && chance((L.college?.13:.105) * mobile * (G.dn === 3 ? 1.4 : 1)*(call.spy?.6:1)); // go: nobody has him, but he sees grass
    if (press && chance(clamp(.25 - (o.e(q, 'poi') - 6) * .025 - (o.e(q, 'spd') - 5) * .008 - (o.e(q, 'agi') - 5) * .009, .08, .5) * (sv?.sack || 1))) { d.k = 'sack'; d.y = -ri(3, 10); d.tack = d.presBy; txt = `${nm(d.tack)} sacks ${nm(q)} for ${-d.y}`; if (G.yl + d.y > 1 && chance(clamp(.115 - o.e(q, 'poi') * .007, .03, .1) * .5)) { d.k = 'fum'; d.strip = 1; d.car = q; d.ret = 0; txt = `${nm(d.tack)} strips ${nm(q)} and the defense has it`; } }
    else if (go || (press && chance((L.college?.08:.045) + mobile * (L.college?.30:.22)))) { d.k = 'run'; d.car = q; d.y = clamp(Math.round(gauss(6.8 + lg * 3.6 - D.chase * .3 - rz-(call.spy?1.4:0) - lean.qb * 2.5, 3.6) + (chance(.11 + lg * .1) ? expo(11 * DB_WRAP.run) : 0)), -2, max); d.td = d.y >= max; d.tack = tackler(D, d.y); txt = `${nm(q)} scrambles for ${d.y}`; }
    else {
      const rec5 = [[o.lu.WR[0], .255], [o.lu.WR[1], .19], [o.lu.WR[2], .135], [o.lu.TE[0], .225], [bk, .195 * BACK_SHARE]];
      const sk = p => o.e(p, 'spd') * .27 + o.e(p, 'hnd') * .33 + (p.att.rte ? o.e(p, 'rte') : 4) * .27 + o.e(p, 'agi') * .13;
      const corners=D.lu.DB.filter(p=>p.spot==='CB'),safeties=D.lu.DB.filter(p=>p.spot==='S'),on=p=>p===o.lu.WR[0]?(corners[0]||D.lu.DB[0]):p===o.lu.WR[1]?(corners[1]||D.lu.DB[1]):p===o.lu.WR[2]?(safeties[0]||D.lu.DB[2]):p.pos==='TE'?(safeties[1]||D.lu.LB[1]):D.lu.LB[0]; // their best receiver draws the best corner, and they throw at the weak spot in your coverage
      let [tg] = wpick(rec5, x => (scr ? x[0].pos === 'RB' ? 1 : x[0].pos === 'WR' ? .15 : .05 : x[1]) * Math.pow(Math.max(.4,sk(x[0]) / 6), 1.25) * Math.pow(sv?.spread || .92,Math.max(0,(G.box[x[0].id]?.tg||0)-((G.box[q.id]?.pa||0)*(sv?.share || .30)+2))) * Math.exp(clamp(sk(x[0]) - D.e(on(x[0]), 'cov'), -4, 4) * .07 - covEdge(D, on(x[0])) * .2) * (1 - .4 * heatOf(G, x[0]))); const slot = tg, sub = sv?.bench && !scr && tg.pos !== 'RB' && chance(tg.pos === 'TE' ? sv.bench2 : sv.bench) ? pick(simBench(o)[tg.pos] || []) : null; if (sub) tg = sub; d.tgt = tg; const hot = heatOf(G, tg);
      const deep = Math.random(), arm = o.e(q, 'arm'), back = tg.pos === 'RB';
      const long = ((L.college?.065:.051) + .0639 + armEdge(arm) * .034 + (act ? .05 : 0) + adv * .012 + (L.college?.027:0)) * bs.deep * (o.deep || 1) * work.deep * (1 - Math.abs(wxPush(G)) * .012), reach=Math.max(8,Math.floor(armDistance(arm)-6)); const deepY = reach > 38 && chance(.09) ? ri(38,reach) : ri(Math.min(19,reach),Math.min(reach,32+Math.round(arm*.6))); const air = Math.min(max, reach, scr ? ri(-3, 0) : back ? ri(-2, 7) : tg.pos === 'TE' && deep < .52 ? ri(3, 13) : deep < long ? deepY : deep < .36 * bs.mid + (bs.deep - 1) * .1 ? ri(10, L.college?19:18) : ri(L.college?1:0,L.college?10:9));
      d.air=air;d.cov = back ? pick(D.lu.LB) : chance(.6) ? tg.pos === 'TE' && chance(.7) ? D.lu.LB[0] : on(slot) : wpick([...D.lu.DB, D.lu.LB[0]], p => p.pos === 'LB' ? (tg.pos === 'TE' ? 2 : .3) : 1);
      const pc = clamp((L.college?.735:.711) + (gameArcade()?.045:0) - depthLoss(air,o.e(q,'poi'))*(gameArcade()?.78:1) + (accMid() - 6.6) * .022 + (o.e(q, 'acc') - accMid()) * .022 + clamp((o.own(q, 'acc') - accMid()) * .02, -.07, .028) + (sk(tg) - 6) * .025 + (grab(o, tg) - 5.5) * .01 - (D.e(d.cov, 'cov') - 6) * .014 - covEdge(D, d.cov) * .06 + armDeep(arm, air + 6) * .085 - (hawkOf(D, d.cov) - 5.5) * .006 - (D.e(d.cov, 'agi') - 6) * .005 - (D.cov - 6) * .012 - (press ? .18 - o.e(q, 'poi') * .009 : 0) - (back && air < 7 ? .05 : 0) + adv * .045 + (scr ? .06 : 0) + (act ? .015 : 0) - rz * (.04 + (sv?.rz || 0)) - hot * .09 - lean.pass * .09 + (call.shell ? air > 15 ? -.047 : .02 : call.box ? air>12?.045:-.015 : call.blitz ? air>10?.025:0 : 0) - wxSim(G, air) + (sv?.pc || 0) - (sv?.elite || 0) * Math.max(0, o.e(q, 'acc') - accMid()), .12, .93);
      if (chance(pc)) {
        d.k = 'pass'; let yac = expo(2.25 + o.e(tg, 'spd') * .105 + o.e(tg, 'agi') * .105 + (L.college?.22:0)) * (scr ? 1.9 : back ? BACK_YAC : 1) * bs.yac * (1 + adv * .22) * (call.blitz ? 1.12 : call.shell ? .92 : 1) * clamp(1 - D.chase * .09, .7, 1.3) * stopYac(D) * (1 - .3 * hot) * DB_WRAP.yac * (sv?.yac || 1); if (chance((.011 + o.e(tg, 'spd') * .0026) * (back ? BACK_BREAK : 1) * DB_WRAP.brk)) yac += expo(16);
        d.y = Math.min(max, Math.round(air + yac*(gameArcade()?1.18:1))); d.yac = Math.max(0,d.y-air); if (chance(.12)) { d.brk = 1; d.miss = [tackler(D, d.y)]; }
        d.tack = tackler(D, d.y,'pass'); d.td = d.y >= max; txt = scr ? `Screen to ${nm(tg)} for ${d.y}` : act && d.y > 7 ? `Play action, ${nm(q)} to ${nm(tg)} for ${d.y}` : `${nm(q)} to ${nm(tg)} for ${d.y}`;
      } else {
        const r = Math.random(), ip = clamp(.049 + (D.cov - 6) * .007 + (hawkOf(D, d.cov) - 5.5) * .01 - (accMid() + o.e(q, 'poi') - 12) * .003 - (o.e(q, 'acc') - accMid()) * .003 - (o.own(q, 'acc') - accMid()) * .004 + covEdge(D, d.cov) * .022 - armDeep(arm, air + 6) * .02 + (press ? .02 : 0) + (desperate ? .028 : 0) + (air>20?.012:0) - adv * .008 + lean.pass * .025 + hot * .015, .015, .18) * (sv?.int || 1);
        if (r < ip) { d.k = 'int'; d.by = chance(.75) ? d.cov : wpick(D.lu.DB, p => hawkOf(D, p) ** 2); d.y = air; d.ret = Math.round(expo(9)); d.dtd = chance(.08); txt = `${nm(q)} is picked off by ${nm(d.by)}${d.dtd ? ', returned for a touchdown' : ''}`; }
        else { d.k = 'inc'; d.secs = 9 * k; if (r < .145 + wxRule(G).hands + (6 - o.e(tg, 'hnd')) * .018 && !press) { d.drop = 1; txt = `${nm(tg)} drops it`; } else if (r < .45 + covEdge(D, d.cov) * .12) { d.pbu = d.cov; txt = `${nm(d.cov)} breaks up the pass to ${nm(tg)}`; } else txt = `${nm(q)} ${air>15?'overthrows':chance(.5)?'misses':'throws behind'} ${nm(tg)}`; if (press && d.presBy) txt += `, hurried by ${nm(d.presBy)}`; }
      }
    }
  } else {
    const mobile=qbRushTendency(o,q)*(L.college?clamp(1.3-(G.box[q.id]?.ra||0)*.06,.35,1):1),snk = G.tg <= 1.2 && chance(.16 + mobile * .1), keep = !snk && chance((L.college?.06:.025) + mobile*(L.college?.28:.23)*(o.c.os==='Track Meet'?1.25:1)), jet=!snk&&!keep&&G.tg>2&&chance(o.c.os==='Track Meet'?.038:.018), c = snk || keep ? q : jet?wpick(o.lu.WR,p=>o.e(p,'spd')*o.e(p,'agi')):bk, jam = clamp((G.yl - 94) / 4, 0, 1), diff = o.rbk - D.runD + late(G), sp = o.e(c, 'spd'), pw = c === q ? 5.5 : o.e(c, 'pow'), ag = o.e(c, 'agi'); d.car = c;
    let y = gauss((L.college?3.75:3.05) + diff * .38 + (pw - 6) * .1 + (sp - 6) * .06 + (ag - 6) * .07 - D.chase * .15 + adv * .85 - rz * .3 - jam * (1.2 - diff * .2) - (c === q ? lean.qb : lean.run * 1.5 + runnerHeat(G, c) * 1.2) - RUN_STOP + (sv?.run || 0) - Math.max(0, D.runD - (L.college ? 6.1 : 7.2)) * .12 + (keep ? .5+mobile*.45 : jet?.3:0) + (call.box?-.48:call.shell?.28:call.blitz?-.13:0), 2.7 * bs.sd); if (chance(clamp(.09 + (L.college?.025:0) + (sp - 6) * .012 + diff * .012 - D.chase * .015 + (call.shell?.012:call.box?-.018:0), .02, .22) * bs.big)) y += expo((9 + sp * .6) * DB_WRAP.run);
    if (snk) y = gauss(1.5 + diff * .2 - jam * .3, 1.1); d.y = Math.min(max, Math.max(snk ? -1 : -5, Math.round(y*(gameArcade()&&y>0?1.18:1)))); d.k = 'run'; d.td = d.y >= max; d.yco = Math.max(0, Math.min(d.y, expo(1 + pw * .25))); if (chance(.03 + pw * .009 + ag * .008)) { d.brk = 1; d.miss = [tackler(D, d.y)]; }
    d.tack = tackler(D, d.y); if (!d.td && chance(clamp(.012 - pw*.00065 + (100-(c.cond||100))*.00005 + (D.e(d.tack,'tkl')-6)*.00035,.004,.018) * wxRule(G).simFum)) { d.k = 'fum'; d.ret = 0; }
    txt = d.k === 'fum' ? `${nm(c)} fumbles, ${nm(d.tack)} forced it` : snk ? `${nm(c)} sneaks for ${d.y}` : keep ? `${nm(c)} keeps it for ${d.y}` : `${nm(c)} runs for ${d.y}`;
  }
  if (d.td) txt += ', touchdown!'; else txt += sideline(G, d, desperate || lead <= 0);
  if(d.tack&&!d.td&&['run','pass','fum'].includes(d.k)&&!d.strip&&!d.oob&&chance(d.k==='run'?.29:.19)){d.assist=tackler(D,d.y,d.k,d.tack)}
  defNote(G,d.k==='run'||d.k==='fum'&&!d.strip?'r':(d.air??(d.k==='int'?d.y:0))>=15?'d':'s',d.car===q&&!d.strip);const near = G.yl >= 95; G.lp = { k: d.k, a: G.yl, b: G.yl + d.y }; statPlay(G, d); const s = say(G, txt, d.td || d.k === 'int' || d.k === 'fum'); const r = applyPlay(G, d); if (r === 'downs') say(G, near ? 'Goal line stand! Turnover on downs' : 'Turnover on downs', near); else if (dn3 && !r && G.dn === 4 && d.k !== 'sack') G.log.findLast(l => l.x === s).x += '. Third down stop'; if (r === 'safety') say(G, 'Safety. Two points for the defense', 1);
  G.log.at(-1).sc = [...G.sc]; return s;
}
function simOut(G) { let n = 0; while (!G.over && n++ < 900) simStep(G); G.over = true; return G; }
// Merge a finished game's box score into season (or playoff) totals.
function bankStats(G) {
  const appearance=new Set(Object.keys(G.box).map(String));for(const sd of G.tm)for(const pos of POS)for(const p of sd.lu[pos])if(!p.rand)appearance.add(String(p.id));for(const id of appearance){const p=P(id);if(p&&!p.rand)rec(G,p,'gp');}
  for (const id in G.box) { const p = P(id); if (!p) continue; const s = G.po ? (p.po || (p.po = {})) : p.st; for (const k in G.box[id]) { const v = G.box[id][k]; if (k.endsWith('lg') || k === 'fgl') s[k] = Math.max(s[k] || 0, v); else s[k] = (s[k] || 0) + v; } }
}
const passerRate = s => { if (!s.pa) return 0; const c = v => clamp(v, 0, 2.375); return (c((s.pc || 0) / s.pa * 5 - 1.5) + c((s.py || 0) / s.pa * .25 - .75) + c((s.ptd || 0) / s.pa * 20) + c(2.375 - (s.pin || 0) / s.pa * 25)) / 6 * 100; };
// Coverage. coverRate: the passer rating of quarterbacks who threw at him. coverSaved: yards he saved against an average defender on the same number of
// throws, a touchdown given up or prevented counting 20. COVER_AVG: yards and touchdowns a throw, for linebackers and defensive backs.
const coverRate = s => passerRate({ pa: s.tga, pc: s.cma, py: s.yda, ptd: s.tda, pin: Math.min(s.int || 0, s.tga || 0) });
const COVER_AVG = { LB: [5.6, .03], DB: [7.25, .055] };
const coverSaved = (pos, s) => { const [y, t] = COVER_AVG[pos === 'LB' ? 'LB' : 'DB']; return s.tga ? s.tga * y - (s.yda || 0) + 20 * (s.tga * t - (s.tda ?? s.tga * t)) : 0; };
// one number for "how good was this stat line", used for awards, game grades and contract talks
function impact(p, s) {
  const v = k => s[k] || 0;
  switch (p.pos) {
    case 'QB': return v('py') * .04 + v('ptd') * 4.5 - v('pin') * 4 + v('ry') * .08 + v('rtd') * 5 - v('psk') * .6;
    case 'RB': case 'WR': case 'TE': return (v('ry') + v('rcy')) * .1 + (v('rtd') + v('rctd')) * 6 + v('rc') * .3 - v('fum') * 3 - v('drp') * .7;
    case 'OT': case 'IOL': return v('pbs') * .12 - v('pra') * 1.1 - v('ska') * 2.5 + v('pan') * 1.6 + v('rbs') * .06;
    case 'K': return v('fgm') * 3 - (v('fga') - v('fgm')) * 3 + v('xpm') * .5 + v('p20') * .7;
    default: return v('tk') * .8 + v('tfl') * 1.5 + v('sk') * 4.5 + v('prs') * .8 + v('int') * 7 + v('pbu') * 1.6 + v('ff') * 3 + v('dtd') * 6 - v('mtk') * .5 - v('yda') * .012;
  }
}

// ---- game score ----
// A day's work as a number from 0 to 10, against what is normal for the position. About 5 is an ordinary day, 8 is a star's day,
// and 10 takes something like 250 yards and 4 touchdowns from a back. Each list pairs points earned with the score they are worth.
const SCORE = {
  QB: [[-6, 0], [1, 2.5], [7, 4.5], [13, 6], [20, 7.4], [28, 8.6], [36, 9.4], [45, 10]], RB: [[-4, 0], [0, 3.2], [4, 4.8], [9, 6], [16, 7.3], [26, 8.5], [37, 9.4], [49, 10]],
  WR: [[-3, 1], [0, 3.6], [4, 5], [9, 6.3], [16, 7.5], [25, 8.6], [36, 9.5], [47, 10]], OL: [[-6, 0], [-3, 2.5], [0, 5], [2, 6.5], [4, 7.8], [7, 9.2], [10, 10]],
  DEF: [[-2, 1.5], [0, 3.8], [2, 5.2], [4, 6.5], [7, 7.7], [11, 8.9], [15, 9.6], [19, 10]], K: [[-6, 0], [-2, 3], [0, 5], [3, 6.6], [6, 8], [10, 9.4], [14, 10]],
};
function gamePoints(pos, s) {
  const v = k => s[k] || 0, ball = (v('ry') + v('rcy')) * .1 + (v('rtd') + v('rctd')) * 6 - v('fum') * 3 - v('drp') * .7; if (pos === 'QB') return v('py') * .04 + v('ptd') * 4 - v('pin') * 2.5 - v('psk') * .6 + ball + (v('pa') > 5 ? (v('pc') / v('pa') - .64) * 10 : 0);
  if (pos === 'RB' || pos === 'WR' || pos === 'TE') return ball; if (pos === 'OT' || pos === 'IOL') return v('pan') * .8 + (v('pbs') + v('rbs')) * .025 - v('ska') * 2 - v('pra') * .8;
  if (pos === 'K') return v('fgm') * 1.6 - (v('fga') - v('fgm')) * 2 + (v('fgl') >= 50 ? 1 : 0) + v('xpm') * .2 - (v('xpa') - v('xpm')) * 1.5 + v('p20') * .4;
  return v('tk') * (pos === 'DL' ? .55 : .4) + v('tfl') * .6 + v('sk') * 2 + v('prs') * .3 + v('int') * 3.5 + v('pbu') * 1.1 + v('ff') * 2 + v('dtd') * 4 - v('mtk') * .4 + (pos === 'DL' ? 0 : clamp(coverSaved(pos, s), -160, 110) * .025);
}
function gameScore(pos, s) {
  const a = SCORE[SCORE[pos] ? pos : pos === 'TE' ? 'WR' : pos === 'OT' || pos === 'IOL' ? 'OL' : 'DEF'], x = gamePoints(pos, s); if (x <= a[0][0]) return a[0][1]; const i = a.findIndex(q => q[0] >= x); if (i < 0) return 10;
  const [p, y] = a[i - 1], [q, z] = a[i]; return Math.min(x < a.at(-1)[0] ? 9.9 : 10, Math.round((y + (z - y) * (x - p) / (q - p)) * 10) / 10);
}
