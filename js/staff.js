// Coaching staff, schemes, who lines up where, practice, rest and calls from the staff. No screens here, those are in staff-ui.js.
// ---- how well a player suits a scheme or a spot ----
// The ratings each scheme leans on. A player who is better at those than at the rest of his game fits, whatever his level.
const FIT = {
  'Power Run': { QB: ['poi', 'pow'], RB: ['pow', 'sta'], TE: ['blk'], WR: ['ctc'], OT: ['rbk', 'str'], IOL: ['rbk', 'str'] },
  'West Coast': { QB: ['acc', 'poi'], RB: ['hnd', 'agi'], TE: ['rte', 'hnd'], WR: ['rte', 'hnd'], OT: ['pbk', 'agi'], IOL: ['pbk', 'agi'] },
  'Vertical': { QB: ['arm', 'acc'], RB: ['hnd', 'spd'], TE: ['ctc', 'spd'], WR: ['spd', 'ctc'], OT: ['pbk'], IOL: ['pbk'] },
  'Track Meet': { QB: ['agi', 'acc'], RB: ['spd', 'agi'], TE: ['spd', 'rte'], WR: ['spd', 'agi'], OT: ['agi', 'rbk'], IOL: ['agi', 'rbk'] },
  'Pro Style': {}, // asks nothing special of anybody
  'Pressure Front': { DL: ['prs', 'spd'], LB: ['run', 'prs'], DB: ['cov', 'tkl'] }, 'Zone Shell': { DL: ['run', 'sta'], LB: ['cov', 'spd'], DB: ['agi', 'cov'] }, 'Blitz Happy': { DL: ['run', 'tkl'], LB: ['prs', 'spd'], DB: ['spd', 'cov'] },
};
// Spots a player can be given inside his position, and the ratings each one asks for.
const SEATS = { WR: ['Outside 1', 'Outside 2', 'Slot'], LB: ['Outside 1', 'Middle', 'Outside 2'], DB: ['Corner 1', 'Corner 2', 'Nickel', 'Safety'] }; // the third back is a nickel corner or a second safety, whichever you play there
const SEAT_ASK = { WR: [['spd', 'ctc'], ['spd', 'ctc'], ['agi', 'rte']], LB: [['cov', 'prs', 'spd'], ['run', 'tkl'], ['cov', 'prs', 'spd']], DB: [['cov', 'spd'], ['cov', 'spd'], ['agi', 'tkl'], ['tkl', 'spd']] };
const SEAT_LOAD = { WR: [1.2, 1, .8], LB: [1, 1, 1], DB: [1.1, 1.1, .9, .9] }; // the better man where the ball goes most
const lean = (p, ks) => { const a = ks.filter(k => p.att[k] !== undefined); return a.length ? avg(a,k=>positionLevel(p,k)) - avgAtt(p) : 0; };
const schemeFit = (p, s) => { const v = FIT[s]?.[p.pos] ? clamp(lean(p, FIT[s][p.pos]) * .22, -.35, .35) : 0; return p.bend === s ? Math.max(.05, v) : v; };
const seatAsk = (pos, i, p) => pos === 'DB' && i === 2 && p?.spot === 'S' ? ['tkl', 'cov'] : SEAT_ASK[pos][i];
const seatWant = (pos, i) => pos !== 'DB' || i === 2 ? '' : i < 2 ? 'CB' : 'S'; // what a spot is meant for
const seatFit = (p, i) => SEATS[p.pos] ? clamp(lean(p, seatAsk(p.pos, i, p)) * .2, -.3, .3) - (seatWant(p.pos, i) && p.spot !== seatWant(p.pos, i) ? .4 : 0) : 0;
// The same for the screens, as if he had just been given the spot.
const seatSay = (p, i) => { const w = seatWant(p.pos, i); return !SEATS[p.pos] ? 0 : clamp(lean(p, seatAsk(p.pos, i, p)) * .2, -.3, .3) - (w && p.nat !== w || !w && p.pos === 'DB' && p.spot !== p.nat ? .35 : 0); };
// ---- corners and safeties ----
// Four backs need two corners and a safety at least; the fourth can be either. When one kind is missing, the man it suits best moves over.
function pairBacks(tid, fresh) {
  const a = roster(tid).filter(p => p.pos === 'DB' && !p.res), n = k => a.filter(p => p.spot === k).length; if (fresh) for (const p of roster(tid)) if (p.pos === 'DB') p.spot = p.nat; if (a.length < 4) return;
  for (const [k, o, min] of [['S', 'CB', 1], ['CB', 'S', 2]]) while (n(k) < min) { const m = a.filter(p => p.spot === o).sort((x, y) => (y.nat === k) - (x.nat === k) || backLean(y, k) - backLean(x, k))[0]; if (!m) break; m.spot = k; }
}
const backLean = (p, k) => (lean(p, ['tkl']) - lean(p, ['cov', 'agi'])) * (k === 'S' ? 1 : -1);
// Moves one of your backs. Your own order of the spots starts over, since the spots changed.
function moveBack(p) { p.spot = p.spot === 'CB' ? 'S' : 'CB'; if (T(p.tid)?.ord) delete T(p.tid).ord.DB; }
// Older saves only had defensive backs: whoever plays corner now is a corner, and the rest go by their ratings.
function splitBacks() {
  const old = Object.values(L.pl).filter(p => p.pos === 'DB' && !p.nat); if (!old.length) return;
  for (const t of L.teams) seated(t.id, lineup(t.id)).DB.forEach((p, i) => { if (!p.rand && !p.nat) p.nat = p.spot = i < 2 ? 'CB' : 'S'; }); for (const p of old) p.nat ||= p.spot = backLean(p, 'S') > 0 ? 'S' : 'CB';
}
const fitW = v => v > .15 ? ['Great', 'good'] : v > .04 ? ['Good', 'good'] : v > -.1 ? ['Fair', ''] : ['Poor', 'badc'];
const schemeOf = (c, pos) => !c ? '' : OFF_POS.includes(pos) ? c.os : DEF_POS.includes(pos) ? c.ds : '';
// ---- seasons in the same system ----
const sysYears = (t, off) => { const s = t.sys, now = off ? t.coach?.os : t.coach?.ds; return s && (off ? s.o : s.d) === now ? (off ? s.oy : s.dy) + (L.phase === 'off' ? 1 : 0) : 1; };
const sysLift = y => y <= 1 ? -.1 : y === 2 ? 0 : .08;
function sysTurn() { for (const t of L.teams) { const c = t.coach, s = t.sys || {}; if (c) t.sys = { o: c.os, oy: s.o === c.os ? Math.min(9, s.oy + 1) : 1, d: c.ds, dy: s.d === c.ds ? Math.min(9, s.dy + 1) : 1 }; } }
// A coordinator who runs the head coach's scheme anyway gets a little more out of everyone.
const inStep = () => false, STEP = 0;
const coordScheme = k => pick(Object.keys(k === 'oc' ? O_SCHEME : D_SCHEME));
// Everything about the staff and his job that moves one player's ratings in a game, on top of the scheme's own list.
function staffLift(t, p, i) {
  const c = t.coach, s = schemeOf(c, p.pos); if (!s) return 0; const off = OFF_POS.includes(p.pos), k = off ? 'oc' : 'dc';
  return schemeFit(p, s) + (SEATS[p.pos] ? seatFit(p, i) : 0) + (t.sys ? sysLift(off && s === 'Pro Style' ? Math.max(2, sysYears(t, off)) : sysYears(t, off)) : 0);
}
const nextUp = c => c && !c.player ? clamp((c.mot - 5.5) * .05, -.2, .2) : 0; // a coach who motivates gets more out of the men off the bench
// What a scheme would do for the starters on that side: the scheme's list plus how they fit it.
function schemeWorth(tid, s) { const off = !!O_SCHEME[s], lu = lineup(tid), a = (off ? OFF_POS : DEF_POS).flatMap(k => lu[k]).filter(p => !p.rand), b = off ? O_SCHEME[s] : D_SCHEME[s]; return { v: a.length ? avg(a, p => (b[p.pos] || 0) + schemeFit(p, s) + (off ? needLift(s, lu, p.pos) : 0)) : 0, fit: a.filter(p => schemeFit(p, s) > .04).length, n: a.length }; }
// ---- who lines up where ----
const ORDERS = n => n === 3 ? [[0, 1, 2], [0, 2, 1], [1, 0, 2], [1, 2, 0], [2, 0, 1], [2, 1, 0]] : [0, 1, 2, 3].flatMap(a => ORDERS(3).map(o => [a, ...o.map(x => x >= a ? x + 1 : x)])), ORD3 = ORDERS(3), ORD4 = ORDERS(4);
function seated(tid, lu) {
  for (const pos in SEATS) {
    const a = lu[pos], n = a.length, val = a.map(p => SEATS[pos].map((_, i) => p.rand ? seatWant(pos, i) && p.spot !== seatWant(pos, i) ? -200 : 0 : (raw(p) - 1) * SEAT_LOAD[pos][i] * .7 + seatFit(p, i) - (seatWant(pos, i) && p.spot !== seatWant(pos, i) ? 200 : 0))), set = isMine(tid) && T(tid).ord?.[pos]; let best = null, top = -1e9;
    // a spot you gave to someone stays his; the rest are filled as well as they can be
    for (const o of n === 3 ? ORD3 : ORD4) { let v = 0; for (let i = 0; i < n; i++) v += val[o[i]][i] + (set && set[i] === a[o[i]].id ? 50 : 0); if (v > top + 1e-9) { top = v; best = o; } }
    lu[pos] = best.map(i => a[i]);
  }
  return lu;
}
const lineLabel = (pos, i, p, lu) => (pos === 'DB' && i > 1 && lu.DB[2].spot === 'S' ? 'Safety ' + (i - 1) : SEATS[pos]?.[i]) || (pos === 'RB' ? ['Main back', 'Back 2'][i] : pos === 'OT' || pos === 'IOL' ? NAT[pos][i] : pos === 'DL' ? p.spot || 'DL' : pos);
// The depth chart: every spot on the field, who has it, who he fills in for and who is next.
function depthChart() {
  const lu = seated(me(), lineup(me())), r = roster(me()), rb = rbRoles(me(), lu), out = {};
  if (lu.RB[0] !== rb.main) lu.RB.reverse(); lu.DL.sort((a, b) => (b.spot === 'EDGE') - (a.spot === 'EDGE'));
  for (const pos of POS) { const off = r.filter(p => p.pos === pos && !p.res && !healthy(p)), bench = r.filter(p => p.pos === pos && p.res && healthy(p)).sort((a, b) => raw(b) - raw(a)); out[pos] = lu[pos].map((p, i) => ({ pos, i, p, lab: lineLabel(pos, i, p, lu), forWho: p.rand ? off.shift() : null, next: bench[0] })); }
  return out;
}
// Gives a spot to a player. A reserve trades places with the man who had it.
function takeSpot(pos, i, id) {
  const row = depthChart()[pos], cur = row[i].p, p = P(id), t = T(me()); if (!p || p === cur) return ''; if (!healthy(p)) return `${nm(p)} cannot play right now.`; const seats = row.map(x => x.p.rand ? 0 : x.p.id);
  if (p.res) {
    const go = cur.rand ? row[i].forWho || roster(me()).find(x => x.pos === pos && !x.res && !healthy(x)) : cur;
    if (go && activeN(me(), pos) >= LIMIT[pos]) swapPlayers(go, p); else { const e = toggleReserve(p); if (e) return e; }
    if (NAT[pos] && pos !== 'DL' && pos !== 'DB' && cur.rand) p.spot = NAT[pos][i]; const w = pos === 'RB' && i === 0; if (w) t.rb.main = p.id;
  } else if (pos === 'OT' || pos === 'IOL') { if (!cur.rand) cur.spot = p.spot; p.spot = NAT[pos][i]; }
  else if (pos === 'RB') t.rb.main = i === 0 ? p.id : (row.find(x => x.p !== p && !x.p.rand) || row[1 - i]).p.id;
  if (SEATS[pos]) { const j = seats.indexOf(p.id); if (j >= 0) seats[j] = cur.rand ? 0 : cur.id; seats[i] = p.id; (t.ord ||= {})[pos] = seats; if (pos === 'DB') row.forEach((_, k) => { const x = P(seats[k]); if (x && (x === p || x === cur)) x.spot = seatWant(pos, k) || x.nat; }); if (pos === 'DB' && cur.res) cur.spot = cur.nat; }
  return '';
}
// Healthy reserves who should be playing: someone is out, or they are clearly better than the starter.
// byOvr: rank and margin by the overall shown on the depth chart (1 point) instead of trade value. Other callers keep the old rule.
function callUps(byOvr) {
  const r = roster(me()), out = [], used = [], v = p => byOvr ? ovrNow(p) : raw(p); if (L.phase === 'off') return out;
  for (const pos of POS) for (const b of r.filter(p => p.pos === pos && p.res && healthy(p)).sort((a, b) => v(b) - v(a))) {
    const act = r.filter(p => p.pos === pos && !p.res && !used.includes(p)), hurt = act.find(p => !healthy(p) && !p.rest), low = act.filter(healthy).sort((x, y) => v(x) - v(y))[0], same = act.find(p => pos === 'DB' && !healthy(p) && !p.rest && p.spot === b.nat), better = low && (byOvr ? v(b) > v(low) + 1 : v(b) > v(low) + (pos === 'DB' && b.nat !== low.spot ? .5 : .25)), go = same || hurt || (better ? low : null); if (go) { used.push(go); out.push({ in: b, out: go, hurt: !!hurt }); }
  }
  return out;
}
function bestLineup(only) { // the strongest healthy eleven on both sides, by overall only (no spot-fit shuffle). only: auto coach and what-if, which also put each man in his natural spot and leave reserves alone
  let n = 0; if (!only) for (const c of callUps(true)) { swapPlayers(c.out, c.in); n++; }
  if (!only) for (const pos of POS) for (const p of roster(me()).filter(p => p.pos === pos && p.res && healthy(p)).sort((a, b) => ovrNow(b) - ovrNow(a))) if (activeN(me(), pos) < LIMIT[pos] && !toggleReserve(p)) n++;
  const t = T(me()), had = Object.keys(t.ord || {}).length; t.ord = null; if (only) for (const p of roster(me())) if (!p.res && p.nat && p.spot !== p.nat) { const o = roster(me()).find(x => x !== p && !x.res && x.pos === p.pos && x.spot === p.nat && x.nat !== x.spot); if (o || p.pos === 'DL' || p.pos === 'DB') { if (o) o.spot = p.spot; p.spot = p.nat; n++; } } pairBacks(me()); return n + (had ? 1 : 0);
}
// ---- the week: how hard you practice, and who rests ----
const PRAC = [['Light', 'Players get more energy back and grow a quarter slower.'], ['Normal', 'The usual week.'], ['Hard', 'Players grow a quarter faster. They get tired, and tired players get hurt.']];
// In an online league every manager sets it for their own team.
const pracOf = p => L.online ? T(p.tid)?.prac ?? 1 : inMe(p) && !L.auto ? L.prac ?? 1 : 1, drillLoad = p => L.phase === 'reg' || L.phase === 'post' ? [3, 0, -3][pracOf(p)] : 0, drillGrow = p => p.res ? 1 : [.75, 1, 1.25][pracOf(p)];
const canRest = p => inMe(p) && !p.res && !p.inj && !p.susp && ['reg', 'post'].includes(L.phase);
// ---- coaches over the years ----
const CO_KEYS = { off: 'offense', def: 'defense', dev: 'development', mot: 'motivation' };
function coachYear() { // called once a year, before anyone is hired or fired
  const inPo = (L.seeds || []).flat(); for (const t of L.teams) {
    const c = t.coach; if (!c) continue; const w = winPct(t), r = L.champ === t.id ? 2 : inPo.includes(t.id) ? 1 : 0; c.hs = [[L.year, t.id, t.w, t.l, r], ...(c.hs || [])].slice(0, 8); const m = c.tot || (c.tot = [0, 0, 0, 0]); m[0] += t.w; m[1] += t.l; m[2] += r > 0; m[3] += r === 2;
    if (c.player) continue;
    // winners learn, old ones and losers slip
    const d = w >= .6 && chance(.35) ? 1 : (c.age > 63 && chance(.3)) || (w < .3 && chance(.25)) ? -1 : 0, ks = d ? Object.keys(CO_KEYS).filter(k => d > 0 ? c[k] < 9 : c[k] > 3) : []; if (!ks.length) continue; const k = pick(ks); c[k] += d;
    if (isMine(t.id)) news(`Coach ${c.ln} ${d > 0 ? 'has grown' : 'has slipped'} in ${CO_KEYS[k]} this year.`, { bad: d < 0 });
  }
}
const canPromote = () => false;
function promote() { return 'You are the head coach.'; }
const switchKey = () => L.phase === 'off' ? L.year + 1 : L.year;
const canSwitch = () => !L.live && (L.phase === 'pre' || L.phase === 'reg' || L.phase === 'off');
const canOffense = canSwitch;
function switchScheme(s) {
  const t = T(me()), c = t.coach, off = !!O_SCHEME[s], f = off ? 'os' : 'ds';
  if (!off && !D_SCHEME[s]) return 'Unknown scheme.';
  if (!canSwitch()) return 'Change schemes between games, not during a game.';
  if (off) L.schPick = 1;
  if (c[f] === s) return '';
  c[f] = s;
  if (t.sys) Object.assign(t.sys, off ? { o: s, oy: 1 } : { d: s, dy: 1 });
  news(`You selected the ${s} ${off ? 'offense' : 'defense'}.`, { big: 1 });
  return '';
}
const extendNo = c => c.trust < 30 ? `Coach ${c.ln} does not want to sign again while things are this bad between you.` : '';
// ---- needs: every position against the other 31 teams, worst first ----
function needsBoard() {
  const by = L.teams.map(t => { const l = lineup(t.id); return Object.fromEntries(POS.map(k => [k, avg(l[k], raw)])); }), mine = roster(me()), last = L.phase === 'off' && !['review', 'coach'].includes(L.stage) ? 0 : 1;
  return POS.map(pos => { const v = by[me()][pos], a = mine.filter(p => p.pos === pos && !p.res); return { pos, v, rank: by.filter(x => x[pos] > v + 1e-9).length + 1, age: a.length ? avg(a, p => p.age) : 0, up: a.filter(p => p.con && p.con.yrs <= last).length, open: LIMIT[pos] - a.length, out: a.filter(p => !healthy(p)).length }; }).sort((a, b) => b.rank * (.6 + POSW[b.pos] * .4) - a.rank * (.6 + POSW[a.pos] * .4));
}
// ---- calls from the staff ----
const trustMe = d => { const c = coach(); if (c) c.trust = clamp(c.trust + d, 0, 100); };
Object.assign(S, {
  surgery: {
    w: 3, find: () => { const p = some(p => p.inj && !p.inj.play && !p.inj.fix && p.inj.t >= 5 && p.inj.w >= 4); return p && { p: p.id }; }, t: d => `Surgery for ${full(P(d.p))}?`, b: d => { const p = P(d.p); return `The team doctor has looked at his ${p.inj?.n || 'injury'} again. ${p.inj ? `He is out ${wks(p.inj.w)} as it stands.` : ''} An operation takes longer and fixes it for good.`; },
    o: [['Operate', '3 more weeks, then he comes back fresh and sturdy', d => { const j = P(d.p).inj; if (!j) return 'He is already back. No need.'; j.w += 3; j.t += 3; j.fix = 1; return 'It went well. He starts rehab on Monday.'; }], ['Stay with rehab', 'Nothing changes', d => { if (P(d.p).inj) P(d.p).inj.fix = 0; return 'The plan stays as it is.'; }], ['Get a second opinion', 'Could save 2 weeks or cost 1', d => { const j = P(d.p).inj; if (!j) return 'He is already back.'; if (chance(.5)) { j.w = Math.max(1, j.w - 2); return 'Good news. It is not as bad as they thought.'; } j.w++; j.t = Math.max(j.t, j.w); return 'The specialist wants him to wait another week.'; }]],
  },
  misfit: {
    w: 1.8, find: () => { const c = coach(), p = c && some(p => !p.res && healthy(p) && raw(p) >= 3 && schemeFit(p, schemeOf(c, p.pos)) < -.1); return p && { p: p.id }; }, t: d => `${full(P(d.p))} does not fit the system`, b: d => `"I can play. Just not like this." The ${schemeOf(coach(), P(d.p).pos)} asks him to do the things he does worst.`,
    o: [['Adjust the playbook for him', 'The scheme suits him from now on', d => { const p = P(d.p); p.bend = schemeOf(coach(), p.pos); mor(p, 10); trustMe(-8); return `You draw up a few things just for him.`; }], ['Tell him to adapt', 'He might adapt with extra work', d => { const p = P(d.p); if (chance(.2 + coach().dev * .06)) { p.bend = schemeOf(coach(), p.pos); return 'It takes extra hours, but it starts to make sense to him.'; } mor(p, -9); return 'He tries. It still looks wrong.'; }]],
  },
  clash: {
    w: 1.8, find: () => { const t = T(me()), k = ['oc', 'dc'].find(k => t[k] && t.coach && !inStep(k, t[k], t.coach)); return k ? { k, n: t[k].ln } : null; }, t: d => `Coach ${coach().ln} and ${d.n} disagree`, b: d => { const x = T(me())[d.k]; return `${d.n} wants to run ${x ? 'more ' + x.sc : 'his own plays'}. The head coach runs ${d.k === 'oc' ? coach().os : coach().ds} and wants to keep it that way.`; },
    o: [['Back the head coach', 'Trust goes up, your coordinator sulks', d => { const x = T(me())[d.k]; trustMe(8); if (x && x.ln === d.n) x.sk = clamp(x.sk - .5, 2, 10); return 'One voice from now on. The coordinator is quiet in meetings.'; }], ['Give the coordinator more say', 'He gets better, and trust goes down', d => { const x = T(me())[d.k]; trustMe(-11); if (x && x.ln === d.n) x.sk = clamp(x.sk + .5, 2, 10); return 'He calls more of the plays. The head coach folds his arms.'; }], ['Make them build one playbook', 'They may end up running the same thing', d => { const x = T(me())[d.k]; if (x && x.ln === d.n && chance(.35 + coach().mot * .03)) { x.sc = d.k === 'oc' ? coach().os : coach().ds; return `It works. ${x.ln} now teaches the head coach's system.`; } trustMe(-3); return 'Three meetings later, nothing has changed.'; }]],
  },
  pushing: {
    w: 2.4, find: () => { const r = roster(me()), q = some(p => p.res && healthy(p) && p.exp < 6 && r.some(x => x.pos === p.pos && !x.res && healthy(x) && raw(x) < raw(p) + .3)), p = q && r.filter(x => x.pos === q.pos && !x.res && healthy(x)).sort((a, b) => raw(a) - raw(b))[0]; return p ? { p: q.id, q: p.id } : null; }, t: d => `${full(P(d.p))} is pushing for a start`, b: d => `He has been the best man in practice for two weeks. ${full(P(d.q))} has the job now.`,
    o: [['Give him the job', 'They swap places', d => { const a = P(d.p), b = P(d.q); if (!a.res || b.res) return 'That already happened.'; swapPlayers(b, a); mor(a, 12); mor(b, -12); return `${nm(a)} starts. ${nm(b)} moves to reserve.`; }], ['Let them compete', 'Both work harder for a while', d => { P(d.q).boost = .3; grow(P(d.p), .08); return 'Every rep counts this week.'; }], ['Keep the order', 'The young one has to wait', d => { mor(P(d.p), -7); mor(P(d.q), 4); return 'He nods. He does not look happy.'; }]],
  },
});
// ---- older saves and new leagues ----
// The seasons a coach had somewhere else before you ever saw him: wins, losses, playoff trips, titles.
function coachPast(c) { const n = ri(0, Math.max(0, Math.floor((c.age - 36) / 4))), a = [0, 0, 0, 0]; for (let i = 0; i < n; i++) { const w = clamp(Math.round(gauss(8.5 + (c.off + c.def - 12) * .45, 3)), 1, 16), po = w > 9 || (w === 9 && chance(.4)); a[0] += w; a[1] += 17 - w; a[2] += +po; a[3] += +(po && chance(.09)); } c.tot = a; }
function staffSetup() {
  for (const c of [...L.teams.map(t => t.coach), ...(L.coaches || [])]) if (c && !c.tot) coachPast(c);
  L.prac ??= 1; for (const t of L.teams) { for (const k of ['oc', 'dc']) if (t[k] && !t[k].sc) t[k].sc = coordScheme(k); if (!t.sys && t.coach) t.sys = { o: t.coach.os, oy: ri(1, 4), d: t.coach.ds, dy: ri(1, 4) }; }
  for (const k in L.coords || {}) for (const c of L.coords[k]) c.sc ??= coordScheme(k); schemeSetup();
}
