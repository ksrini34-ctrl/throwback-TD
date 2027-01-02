// League creation, schedule, weekly updates, development and playoffs.
const news = (x, o = {}) => { L.news.unshift({ y: L.year, w: weekLabel(), x, ...o }); if (L.news.length > 90) L.news.length = 90; };
const inMe = p => p.tid === me();
const activeN = (tid, pos) => roster(tid).filter(p => !p.res && p.pos === pos).length;
const openSpots = tid => { const r = roster(tid).filter(p => !p.res && healthy(p) && !(p.con && p.con.yrs === 0 && L.phase === 'off')); return sum(POS, pos => Math.max(0, LIMIT[pos] - r.filter(p => p.pos === pos).length)); };
const capUsed = tid => sum(roster(tid).filter(p => p.con && !(p.con.yrs === 0 && L.phase === 'off')), p => p.con.sal) + openSpots(tid) * RANDOM_COST + ttDeadCap(tid);
const capRoom = tid => CAP - capUsed(tid);
function weekLabel() { return !L ? '' : L.phase === 'pre' ? 'Preseason' : L.phase === 'reg' ? 'Week ' + L.week : L.phase === 'post' ? ROUND[L.round] : 'Offseason'; }
const ROUND = ['Wild card', 'Divisional round', 'Conference title', TITLE_GAME];
const winPct = t => { const n = t.w + t.l + t.t; return n ? (t.w + t.t / 2) / n : .5; };
const recStr = t => t.w + '-' + t.l + (t.t ? '-' + t.t : '');

// diff: on the field, gd: as a general manager, start: index into STARTS (left out = whatever the dice give).
function createLeague(myTid, diff, gd = diff, start, year = 2026) {
  NEXT_ID = 1;
  L = { v: 1, gv: 2, ratingScale: 2, year, me: myTid, diff, gd, names: TEAM_SET, phase: 'pre', week: 1, round: 0, teams: [], pl: {}, picks: [], news: [], inbox: [], promises: [], hist: [], rep: 50, legacy: [], offers: {}, rel: {}, set: { q: 180, assist: 1, sound: 1, crowd: 1, tempo: 1, kr: 0, rep: 1, pu: 0 }, kr0: 1, pu0: 1, recs: {}, links: [], tree: [], eid: 1 };
  TEAM_DATA.forEach((d, i) => { L.teams.push({ id: i, city: d[0], name: d[1], ab: d[2], c1: d[3], c2: d[4], conf: i >> 4, div: (i >> 2) & 3, w: 0, l: 0, t: 0, pf: 0, pa: 0, dw: 0, dl: 0, last: ri(0, 31), coach: makeCoach(), oc: makeCoord('oc'), dc: makeCoord('dc'), rb: { split: 65 } }); L.rel[i] = 0; });
  permanentCoach();
  for (const t of L.teams) genRoster(t.id);
  const st = start?.rank ? start : STARTS[start]; if (st) { // deal your roster again until it is as strong as you asked for
    const others = L.teams.filter(t => t.id !== myTid).map(t => teamRate(t.id)); let best = null, gap = 99;
    for (let i = 0; i < 80 && gap; i++) {
      for (const p of roster(myTid)) delete L.pl[p.id]; genRoster(myTid, st); const n = others.filter(x => x > teamRate(myTid)).length, g = Math.max(0, st.rank[0] - n, n - st.rank[1]);
      if (g < gap) { gap = g; best = roster(myTid); }
    }
    for (const p of roster(myTid)) delete L.pl[p.id]; for (const p of best) L.pl[p.id] = p;
  }
  for (let i = 0; i < 46; i++) { const pos = wpick(POS, p => LIMIT[p] + .5), p = makePlayer(pos, clamp(gauss(1.9, .55), .7, 3.3), ri(24, 33)); L.pl[p.id] = p; }
  stockPool(3); for (const y of [L.year + 1, L.year + 2]) addPicks(y);
  L.scs = scoutStaff(); makeSchedule(); makeClass();
  for (const t of L.teams) linkFriends(t.id);
  pastCareers(L.year); staffSetup(); L.wr3 = L.curve = 1; markStart(); coordMarket();
  news(`The ${L.year} season is here. ${tname(me())} ${does(me(), 'hand')} the keys to you, the new head coach and general manager.`);
  return L;
}
function genRoster(tid, st = { up: 0, age: 0, fill: 152 }) {
  const mk = (pos, s, age, nat) => {
    const p = makePlayer(pos, s, age, undefined, nat); p.tid = tid;
    if (p.exp < 4 && chance(.62)) { const r = s > 3.3 ? 1 : s > 2.7 ? 2 : s > 2 ? 3 : 4; p.con = { sal: ROOKIE_PAY[r], yrs: 4 - p.exp, rk: 1 }; p.dr = { y: L.year - p.exp, r }; }
    else p.con = { sal: Math.round(clamp(market(p) * rnd(.85, 1.15), 1.5, MAX_SAL[pos]) * 10) / 10, yrs: ri(1, 4) };
    L.pl[p.id] = p; return p;
  };
  for (const pos of POS) for (let i = 0; i < LIMIT[pos]; i++) { const wq = pos === 'QB' && isWash(tid), p = mk(pos, wq ? rnd(3.9, 4.4) : clamp(gauss((pos === 'QB' ? 3.2 : 3) + st.up, .8), 1.2, 5), wq ? ri(26, 29) : clamp(Math.round(gauss(27 + st.age, 3.2)), 22, pos === 'QB' || pos === 'K' ? 37 : 33), NAT[pos]?.[i % NAT[pos].length]); if (wq) sachin(p); } // Washington's quarterback is always the same man, and a good one
  for (let i = ri(1, 3); i > 0; i--) { const p = mk(wpick(POS, x => LIMIT[x]), clamp(gauss(2, .5), 1, 3), ri(22, 24)); p.res = true; p.pot = clamp(raw(p) + rnd(.3, 2), 1, 5); }
  for (let i = 0; i < 80 && capUsed(tid) < st.fill; i++) { const p = pick(roster(tid).filter(x => !x.con.rk && raw(x) < 3.7)); if (p) { grow(p, .22); p.pot = Math.max(p.pot, raw(p)); p.con.sal = Math.round(clamp(market(p) * rnd(.9, 1.1), 1.5, MAX_SAL[p.pos]) * 10) / 10; } }
  let n = 0; while (capUsed(tid) > 181 && n++ < 200) { const p = roster(tid).filter(x => !x.con.rk).sort((a, b) => b.con.sal - a.con.sal)[ri(0, 5)]; if (p) p.con.sal = Math.max(1.5, Math.round(p.con.sal * 9) / 10); }
}
function linkFriends(tid) { const r = roster(tid).filter(p => p.pos !== 'K'); for (let i = 0; i < 2 && r.length > 4; i++) { const [a, b] = shuffle([...r]); if (!L.links.some(l => l.a === a.id || l.b === a.id)) L.links.push({ a: a.id, b: b.id, k: 'friend' }); } }
const friendOf = id => { const l = L.links.find(l => l.k === 'friend' && (l.a === id || l.b === id)); return l && P(l.a === id ? l.b : l.a); };
function addPicks(y) { for (let r = 1; r <= 3; r++) for (const t of L.teams) L.picks.push({ id: 'k' + (L.eid++), y, r, o: t.id, own: t.id }); }

// ---- 18 weeks, 17 games, the usual matchup formula ----
function makeSchedule() {
  const n = L.year % 3, X = L.year % 4, div = (c, d) => [0, 1, 2, 3].map(i => c * 16 + d * 4 + i);
  const rank = {}; for (let c = 0; c < 2; c++) for (let d = 0; d < 4; d++) div(c, d).sort((a, b) => (L.teams[b].lp ?? Math.random()) - (L.teams[a].lp ?? Math.random())).forEach((t, i) => rank[t] = i);
  const at = (c, d, r) => div(c, d).find(t => rank[t] === r);
  const pairings = [[[0, 1], [2, 3]], [[0, 2], [1, 3]], [[0, 3], [1, 2]]], E = [], key = (a, b) => a < b ? a + '-' + b : b + '-' + a, seen = new Set();
  const add = (a, b) => { const k = key(a, b); if (!seen.has(k)) { seen.add(k); E.push([a, b]); } };
  for (let c = 0; c < 2; c++) {
    for (const [x, y] of pairings[n]) for (const a of div(c, x)) for (const b of div(c, y)) add(a, b);
    for (const m of [1, 2]) for (const [x, y] of pairings[(n + m) % 3]) for (let r = 0; r < 4; r++) add(at(c, x, r), at(c, y, r));
  }
  for (let d = 0; d < 4; d++) { for (const a of div(0, d)) for (const b of div(1, (d + X) % 4)) add(a, b); for (let r = 0; r < 4; r++) add(at(0, d, r), at(1, (d + X + 2) % 4, r)); }
  const weeks = colorEdges(E, 32, 12).sort((a, b) => b.length - a.length); // 11 non-division games over 12 weeks leaves each team exactly one bye
  fullWeeks(weeks, 4);
  const divW = [[[0, 1], [2, 3]], [[0, 2], [1, 3]], [[0, 3], [1, 2]]], D = [];
  for (let leg = 0; leg < 2; leg++) for (const m of divW) { const g = []; for (let c = 0; c < 2; c++) for (let d = 0; d < 4; d++) for (const [i, j] of m) { const a = c * 16 + d * 4 + i, b = c * 16 + d * 4 + j; g.push(leg ? [b, a] : [a, b]); } D.push(g); }
  const slots = Array(19).fill(null); [2, 4, 9, 13, 16, 18].forEach((w, i) => slots[w] = D[i]);
  const early = [1, 3, 17, 15], byes = [5, 6, 7, 8, 10, 11, 12, 14]; // fullest weeks go to the ends of the season
  early.forEach(w => slots[w] = weeks.shift()); shuffle(byes).forEach(w => slots[w] = weeks.shift());
  const home = Array(32).fill(0), open = [];
  L.sched = []; for (let w = 1; w <= 18; w++) { L.sched[w] = slots[w].map(([a, b]) => { let h = a, v = b; if (![2, 4, 9, 13, 16, 18].includes(w)) { if (home[a] > home[b] || (home[a] === home[b] && chance(.5))) { h = b; v = a; } home[h]++; home[v]--; const g = { h, a: v }; open.push(g); return g; } return { h, a: v }; }); }
  evenHomes(open);
}
// Fill the first k weeks completely: trade a chain of games with a later week so that two teams on a bye there get a game.
function fullWeeks(weeks, k) {
  const at = (w, t) => weeks[w].find(g => g[0] === t || g[1] === t);
  for (let w = 0; w < k; w++) for (let n = 0; n < 400 && weeks[w].length < 16; n++) {
    const off = [...Array(32).keys()].filter(t => !at(w, t)), o = ri(k, weeks.length - 1), mine = [], theirs = []; let x = pick(off), g, turn = 0;
    while (g = at(turn ? w : o, x)) { (turn ? mine : theirs).push(g); x = g[0] === x ? g[1] : g[0]; turn = 1 - turn; }
    weeks[w] = weeks[w].filter(g => !mine.includes(g)).concat(theirs); weeks[o] = weeks[o].filter(g => !theirs.includes(g)).concat(mine);
  }
}
// Three division games are at home already, so five or six of the other eleven make 8 or 9. Turn around a chain of games from a team with too many.
function evenHomes(open) {
  const n = Array(32).fill(0); open.forEach(g => n[g.h]++);
  for (let k = 0; k < 99; k++) {
    const hi = n.findIndex(x => x > 6), lo = n.findIndex(x => x < 5); if (hi < 0 && lo < 0) return;
    const from = hi >= 0 ? hi : lo, up = hi >= 0, via = { [from]: null }, q = [from]; let end = -1;
    while (q.length && end < 0) { const t = q.shift(); for (const g of open) { if ((up ? g.h : g.a) !== t) continue; const v = up ? g.a : g.h; if (v in via) continue; via[v] = g; if (up ? n[v] < 6 : n[v] > 5) { end = v; break; } q.push(v); } }
    if (end < 0) return;
    n[from] += up ? -1 : 1; n[end] += up ? 1 : -1;
    for (let t = end; via[t];) { const g = via[t]; t = up ? g.h : g.a; [g.h, g.a] = [g.a, g.h]; }
  }
}
// Misra-Gries edge colouring: every simple graph can be split into (max degree + 1) weeks.
function colorEdges(E, n, k) {
  shuffle(E); const M = Array.from({ length: n }, () => Array(k).fill(-1)), col = {}; const K = (a, b) => a < b ? a * 64 + b : b * 64 + a;
  const free = u => M[u].indexOf(-1), isFree = (u, c) => M[u][c] === -1;
  const set = (u, v, c) => { col[K(u, v)] = c; M[u][c] = v; M[v][c] = u; }, unset = (u, v) => { const c = col[K(u, v)]; if (c === undefined) return; M[u][c] = -1; M[v][c] = -1; delete col[K(u, v)]; };
  for (const [u, v0] of E) {
    const fan = [v0], inFan = new Set([v0]); let grew = true;
    while (grew) { grew = false; const last = fan.at(-1); for (let c = 0; c < k; c++) { const w = M[u][c]; if (w >= 0 && !inFan.has(w) && isFree(last, c)) { fan.push(w); inFan.add(w); grew = true; break; } } }
    const c = free(u), d = free(fan.at(-1));
    if (c !== d) { // flip the c/d path from u
      const path = []; let x = u, want = d; while (M[x][want] >= 0) { const y = M[x][want]; path.push([x, y, want]); x = y; want = want === d ? c : d; }
      path.forEach(([a, b]) => unset(a, b)); path.forEach(([a, b, q]) => set(a, b, q === d ? c : d));
    }
    let w = 0; for (; w < fan.length; w++) { if (!isFree(fan[w], d)) continue; let ok = true; for (let i = 0; i < w; i++) { const cc = col[K(u, fan[i + 1])]; if (cc === undefined || !isFree(fan[i], cc)) { ok = false; break; } } if (ok) break; }
    if (w >= fan.length) w = fan.length - 1;
    const cs = []; for (let i = 1; i <= w; i++) cs.push(col[K(u, fan[i])]); for (let i = 1; i <= w; i++) unset(u, fan[i]); for (let i = 0; i < w; i++) set(u, fan[i], cs[i]); set(u, fan[w], d);
  }
  const out = Array.from({ length: k }, () => []); for (const [a, b] of E) out[col[K(a, b)]].push([a, b]); return out;
}
const myGame = () => L.phase === 'reg' ? (L.sched[L.week] || []).find(g => (g.h === me() || g.a === me()) && !(L.ttToday && L.week===16 && g.ttReal)) : L.phase === 'post' ? (L.bracket || []).find(g => g.h === me() || g.a === me()) : null;

// ---- results and standings ----
function bookResult(g, G) {
  g.hs = G.sc[0]; g.as = G.sc[1]; g.ot = G.q > 4;
  const h = T(g.h), a = T(g.a);
  if (!G.po) {
    [h, a].forEach((t, i) => { const m = G.tot[i], o = G.tot[1 - i], s = t.ts || (t.ts = {}); for (const [k, v] of Object.entries({ n: 1, p: m.p, r: m.r, op: o.p, or: o.r, sk: o.sk, tk: o.to, to: m.to })) s[k] = (s[k] || 0) + v; });
    h.pf += g.hs; h.pa += g.as; a.pf += g.as; a.pa += g.hs; const dv = h.conf === a.conf && h.div === a.div, tie = g.hs === g.as;
    if (tie) { h.t++; a.t++; h.strk = 0; a.strk = 0; } else { const [w, l] = g.hs > g.as ? [h, a] : [a, h]; w.w++; l.l++; w.coach.w++; l.coach.l++; w.strk = Math.max(0, w.strk || 0) + 1; l.strk = Math.min(0, l.strk || 0) - 1; if (dv) { w.dw++; l.dl++; } }
  }
  bankStats(G); if(!G.po) v21DynGame(g,G); if (typeof logGame === 'function') logGame(g, G); gameRecords(g, G); const best = Object.keys(G.box).map(id => [P(id), impact(P(id), G.box[id])]).sort((x, y) => y[1] - x[1])[0]; if (best) g.star = best[0].id;
  wear(G);
}
// Teams with the same record: games against each other first, then the division (inside a division), the conference, and points.
function headToHead() {
  const v = {}, cf = L.teams.map(() => [0, 0]); // v['3-7']: what team 3 got out of its games against team 7, and how many there were
  for (const w of L.sched || []) for (const g of w || []) if (g.hs !== undefined) for (const [a, b, d] of [[g.h, g.a, g.hs - g.as], [g.a, g.h, g.as - g.hs]]) { const x = v[a + '-' + b] || (v[a + '-' + b] = [0, 0]), p = d > 0 ? 1 : d < 0 ? 0 : .5; x[0] += p; x[1]++; if (T(a).conf === T(b).conf) { cf[a][0] += p; cf[a][1]++; } }
  return { v, cf };
}
function rankTied(ts, h, div) {
  const pct = (a, b) => b ? a / b : .5, beat = (t, g) => { let a = 0, b = 0; for (const o of g) { const x = o !== t && h.v[t.id + '-' + o.id]; if (x) { a += x[0]; b += x[1]; } } return pct(a, b); };
  const met = g => div || g.every(a => g.every(b => a === b || h.v[a.id + '-' + b.id])), steps = [g => t => met(g) ? beat(t, g) : 0, () => t => div ? pct(t.dw, t.dw + t.dl) : 0, () => t => pct(...h.cf[t.id]), () => t => t.pf - t.pa, () => t => -t.id];
  const left = [...ts].sort((a, b) => winPct(b) - winPct(a) || a.id - b.id), out = [];
  while (left.length) {
    let g = left.filter(t => Math.abs(winPct(t) - winPct(left[0])) < 1e-9); if (!div && g.length > 1) { const first = ts.filter(t => g.includes(t)); g = first.filter((t, i) => !first.slice(0, i).some(x => x.div === t.div)); } // ts comes in division order, so nobody passes a team that finished ahead of him there
    for (const f of steps) { if (g.length < 2) break; const s = f(g), v = g.map(s), m = Math.max(...v); g = g.filter((_, i) => v[i] > m - 1e-9); }
    out.push(g[0]); left.splice(left.indexOf(g[0]), 1);
  }
  return out;
}
function standings(conf) {
  const ts = L.teams.filter(t => t.conf === conf), h = headToHead(), divs = [0, 1, 2, 3].map(d => rankTied(ts.filter(t => t.div === d), h, 1));
  const win = rankTied(divs.map(d => d[0]), h), rest = rankTied(divs.flatMap(d => d.slice(1)), h);
  return { divs, seeds: [...win, ...rest] };
}
// The power rankings. A number for every team: how good the roster is, then results. Records and points count for little after a game or two
// and for most of it by midseason; who a team played, its last four games and playoff wins count too. upto: as it stood after that week.
function powerVals(upto = 99, rate = L.teams.map(t => teamRate(t.id))) {
  const m = avg(rate, x => x), S = L.teams.map(() => ({ w: 0, n: 0, d: 0, o: 0, last: [], po: 0 }));
  (L.sched || []).forEach((wk, i) => { if (i <= upto) for (const g of wk || []) if (g.hs !== undefined) for (const [a, b, d] of [[g.h, g.a, g.hs - g.as], [g.a, g.h, g.as - g.hs]]) { const s = S[a]; if (!s) continue; s.w += d > 0 ? 1 : d < 0 ? 0 : .5; s.n++; s.d += d; s.o += rate[b] - m; s.last.push(clamp(d, -21, 21)); } });
  if (upto > 18 && L.phase !== 'pre') { (L.po || []).forEach((r, i) => { for (const g of r) if (g.hs !== undefined) { const s = S[g.hs > g.as ? g.h : g.a]; if (s) s.po += .25 + i * .15; } }); if (L.phase === 'off' && S[L.champ]) S[L.champ].po += 9; }
  return L.teams.map((t, i) => { const s = S[i]; if (upto > 18) { s.n = t.w + t.l + t.t; s.w = t.w + t.t / 2; s.d = t.pf - t.pa; } const n = s.n, f = s.last.slice(-4); if (!n) return rate[i] * 1.4 + 2.3; return rate[i] * 1.4 + (s.w + 4) / (n + 8) * 4.6 + s.d / (n + 3) * .08 + s.o / Math.max(1, s.last.length) * n / (n + 4) * .8 + avg(f, x => x) * f.length * .003 + s.po; });
}
const power = (upto, rate) => { const v = powerVals(upto, rate); return [...L.teams].sort((a, b) => v[b.id] - v[a.id]); };

// ---- development ----
function grow(p, amt) { for (const k of Object.keys(WEIGHT[p.pos])) trainRating(p,k,amt * (ABS_ATTR[k] ? (amt<0?1.7:.24) : 1.3/.73) * rnd(.6,1.4)); }
function weeklyDev(p) {
  const s = raw(p); if (p.age > (curveOn(p) ? 29 : 27) || s >= p.pot - .03 || curveOn(p) && p.age > growAge(p)) return; const c = T(p.tid)?.coach;
  let r = Math.min(.62, .12 + (p.pot - s) * .36) * (c ? .75 + c.dev * .05 : .7) * (knows(staffOf(p.pos), T(p.tid)?.[staffOf(p.pos)], p.pos) ? 1.15 : 1); if (p.res && p.exp < 4) r *= 1.25; else if (p.res) r *= .8; r *= growRate(p) * drillGrow(p); if (p.inj) r *= .3; if (curveOn(p)) r *= curveRate(p); else if (p.age > 25) r *= .6;
  devGrow(p, Math.min(r / 18 * v21DevRate(p), Math.max(.002,(p.pot-s)*.25)));
}
function offseasonAge(p) {
  if (p.irg !== undefined) { delete p.irg; delete p.ir; }
  mentorYear(p); ceilingYear(p); p.age++; p.exp++; ageYear(p); if (p.foc && !canGrow(p)) p.foc = '';
  p.pot = Math.max(p.pot, raw(p)); p.cond = 100; p.boost = 0; p.ment = 0; delete p.susp; delete p.rest;
  delete p.sore; if (p.inj) { p.inj.w -= 24; if (p.inj.w <= 0) comeBack(p); }
}
// ---- AI roster upkeep: best healthy players active, prospects and backups on reserve ----
const ROSTER_KEEP = new Set(); // teams that nobody cuts players from right now: their manager has until the next game
function tidyTeam(tid) {
  const r = roster(tid).filter(p => !onIR(p)), val = p => raw(p) - (healthy(p) ? 0 : 20) + (p.career && healthy(p) ? L.career?.bench ? -15 : 25 : 0), extra = [];
  for (const pos of POS) { const a = r.filter(p => p.pos === pos).sort((x, y) => val(y) - val(x)); a.forEach((p, i) => { p.res = i >= LIMIT[pos]; if (p.res) extra.push(p); }); } pairBacks(tid, 1);
  const keep = p => (p.pot - 1) * (p.age < 26 ? 1 : .3) + raw(p) * .7 - (p.con ? p.con.sal / 9 : 0) + (healthy(p) ? 0 : raw(p) * .6);
  if (!ROSTER_KEEP.has(tid)) extra.sort((a, b) => (b.career?1000:0)-(a.career?1000:0) || keep(b) - keep(a)).slice(MAX_RESERVE).filter(p=>!p.career).forEach(release);
  let n = 0; while (capRoom(tid) < 0 && n++ < 20) { const c = capCut(tid); if (!c) break; release(c); }
}
function release(p) { delete p.rest; delete p.bend; p.tid = -1; p.res = false; p.con = null; p.blk = false; delete p.susp; p.neg = null; p.role = null; }
function fillHoles(tid, max = 9) {
  const fa = Object.values(L.pl).filter(p => p.tid === -1 && healthy(p)); let n = 0;
  for (const pos of POS) while (activeN(tid, pos) < LIMIT[pos] && n++ < max) {
    const room = capRoom(tid), b = fa.filter(p => p.tid === -1 && p.pos === pos && askFor(p, tid).sal - 1.5 <= room).sort((x, y) => raw(y) - raw(x))[0]; if (!b || raw(b) < poolLow() - .1) break;
    signTo(b, tid, askFor(b, tid).sal, 1);
  }
}
// Someone is out for a while and nobody is behind him: another team brings in a free agent for the rest of the year. With a full reserve
// that only happens for a quarterback or a kicker, and a man at the end of the bench makes room.
function stopGap(tid) {
  const bench = roster(tid).filter(p => p.res && !onIR(p)), full = bench.length >= MAX_RESERVE;
  for (const pos of POS) {
    if (activeUp(tid, pos) >= LIMIT[pos] || !roster(tid).some(p => p.pos === pos && p.inj && !p.inj.play && p.inj.w >= (LIMIT[pos] < 3 ? 1 : 2))) continue;
    const out = full ? bench.filter(p => healthy(p) && p.pot < 3.4 && raw(p) < 3).sort((a, b) => raw(a) + a.pot - raw(b) - b.pot)[0] : null; if (full && (!out || (pos !== 'QB' && pos !== 'K'))) continue;
    const room = capRoom(tid) + RANDOM_COST, b = faPool().find(p => p.pos === pos && healthy(p) && raw(p) > poolLow() && (askFor(p, tid).sal <= room || (raw(p) < 2.4 && room >= 1.5))); if (!b) continue; if (out) release(out);
    signTo(b, tid, Math.min(askFor(b, tid).sal, Math.floor(room * 10) / 10), 1); return tidyTeam(tid); // in the middle of a season a journeyman takes what is left
  }
}
// There is always somebody out there waiting for a call: at least n healthy free agents at every position, none of them special.
function stockPool(n) { for (const pos of POS) for (let k = pos === 'RB' || pos === 'QB' ? n * 2 : n, i = faPool().filter(p => p.pos === pos && healthy(p) && raw(p) > poolLow()).length; i < k; i++) { const p = makePlayer(pos, clamp(gauss(1.9, .3), 1.35, 2.5), ri(24, 30)); L.pl[p.id] = p; if (L.past) addPast(p, L.year); } }
// Season lines take the most room in a save, so older ones are added together: after 3 seasons for good players, 1 for the rest, 12 for anyone who has played for you.
function trimCar(p) { const a = p.car, keep = p.um || inMe(p) ? 12 : raw(p) >= 3 ? 3 : 1; if (p.tid > -2) for (const k of ['fog', 'bias', 'cb', 'fav', 'sc', 'vis']) delete p[k]; while (a.length > keep) { const [x, y] = a, n = y.t === me() && !y.e ? 1 : 0, o = x.t === me() && x.y && !x.e ? 1 : 0; a.splice(0, 2, { y: 0, t: -1, s: addSt([x.s, y.s]), my: (x.my || 0) + n + o }); } }
// Moves a save to the set of team names in TEAM_SET. A team whose city, name or colours were changed by hand keeps them.
function useNames() {
  const from = TEAM_SETS[L.names || 'original'] || TEAM_SETS.city, was = L.names || 'original', old = CONF_SETS[was] || CONFS; if (was === TEAM_SET) return; const words = [];
  for (const t of L.teams) {
    const a = from[t.id], b = TEAM_DATA[t.id]; if (t.c1 === a[3] && t.c2 === a[4]) { t.c1 = b[3]; t.c2 = b[4]; }
    if (t.city === a[0] && t.name === a[1]) { t.city = b[0]; t.name = b[1]; t.ab = b[2]; const c = b[0] === b[1]; words.push([a[0] + ' ' + a[1], c ? b[0] : b[0] + ' ' + b[1], c], [a[1], b[1], c]); }
  }
  const fix = s => words.reduce((x, [a, b, c]) => x.replace(new RegExp(`${c ? '(?:\\b[Tt]he )?' : ''}\\b${a}\\b`, 'g'), b), s).replace(old[0] + ' Conf', CONFS[0] + ' Conf').replace(old[1] + ' Conf', CONFS[1] + ' Conf'); // old headlines and records use the new names too
  for (const n of L.news) n.x = fix(n.x); for (const h of L.hist) if (h.champ) h.champ = fix(h.champ); if (L.last?.x) L.last.x = fix(L.last.x); const deep = o => { for (const k in o) if (typeof o[k] === 'string') o[k] = fix(o[k]); else if (o[k] && typeof o[k] === 'object') deep(o[k]); }; deep(L.inbox); for (const g of L.legacy) g.t = fix(g.t);
  const ab = {}; from.forEach((d, i) => { ab[d[2]] = L.teams[i].ab; }); const re = o => { if (o && typeof o === 'object') for (const k in o) if (k === 't' && ab[o[k]]) o[k] = ab[o[k]]; else re(o[k]); }; re(L.aw); re(L.recs); L.hist.forEach(h => re(h.aw)); L.names = TEAM_SET;
}
// Brings an older save up to date: the newer attributes, and a third receiver for every team. Runs once per save.
function updateLeague() {
  permanentCoach();
  L.gd ??= L.diff; if (L.teams.some(t => !STG[t.stg])) setStages(1); useNames(); for (const p of Object.values(L.pl)) if (!p.ht) body(p);
  if (!L.coords) { for (const t of L.teams) for (const k of ['oc', 'dc']) t[k] = t.id === me() ? null : makeCoord(k); coordMarket(); news('Teams now have an offensive and a defensive coordinator. You can hire yours under Front office, Staff & schemes.', { big: 1 }); }
  for (const p of Object.values(L.pl)) if (!L.curve) { fillAtts(p); for (const k in PHYS) if (p.att[k]) p.att[k] = low(p.att[k]); p.pot = Math.max(p.pot, raw(p)); } L.curve = 1; for (const p of Object.values(L.pl)) fillHands(p); if(L.ratingScale!==2){for(const p of Object.values(L.pl)){migrateRatings(p);p.pot=Math.max(p.pot||1,raw(p));}L.ratingScale=2;delete L.needM;}
  if (!L.kr0) { L.kr0 = 1; L.set.kr = 0; } /* returns are off unless asked for */ L.set.rep ??= 1; L.set.crowd ??= 1; if (!L.pu0) { L.pu0 = 1; L.set.pu = 0; } /* punts are automatic unless asked for */ L.scs ??= scoutStaff(); if (L.scout > 18) L.scout = VISITS; for (const p of Object.values(L.pl)) trimCar(p);
  splitBacks(); if (!L.past) pastForOld(); staffSetup(); stampSeason(); if (L.wr3) return; L.wr3 = 1;
  for (const t of L.teams) {
    if (activeN(t.id, 'WR') >= LIMIT.WR) continue; const mine = t.id === me(), up = roster(t.id).filter(p => p.pos === 'WR' && p.res && healthy(p)).sort((a, b) => raw(b) - raw(a))[0];
    if (up) { up.res = false; if (mine) { keepPromise(up.id, 'start'); news(`Teams now start three receivers. ${full(up)} moves up from your reserve.`, { p: up.id }); } continue; }
    const p = makePlayer('WR', clamp(gauss(2.2, .4), 1.5, 3), ri(23, 29)), room = capRoom(t.id) + RANDOM_COST; p.tid = t.id; p.con = { sal: Math.max(.5, Math.round(Math.min(mine ? 1.5 : market(p), room) * 10) / 10), yrs: 1 }; L.pl[p.id] = p;
    if (mine) news(`Teams now start three receivers. ${full(p)} joins yours for ${money(p.con.sal)}.`, { p: p.id });
  }
}
const thisYear = () => L.phase === 'off' ? L.year + 1 : L.year; // the season a move counts for
function signTo(p, tid, sal, yrs, rk) { p.sy = tid === me() ? thisYear() : 0; p.nt = tid === me() && !rk ? holdUntil() : 0; p.sg = p.nt ? 1 : 0; p.tid = tid; p.con = { sal: Math.round(sal * 10) / 10, yrs, ...(rk ? { rk: 1 } : {}) }; p.res = activeN(tid, p.pos) > LIMIT[p.pos]; p.neg = null; p.blk = false; p.morale = Math.max(p.morale, 66); p.lastTid = tid; return p; }

// ---- advancing the calendar ----
function playOthers(list, po) { for (const g of list) if (g.hs === undefined && g !== myGame()) bookResult(g, simOut(newGame(g.h, g.a, { po }))); }
// Your roster must be legal before games: 29 players, 5 on reserve, under the cap (injury fill-ins never count against you).
function rosterProblem() {
  const r = roster(me()), res = benchN(me()), base = sum(r, p => p.con ? p.con.sal : 0) + sum(POS, pos => Math.max(0, LIMIT[pos] - activeN(me(), pos) - r.filter(p => p.pos === pos && p.irg !== undefined && onIR(p)).length)) * RANDOM_COST + ttDeadCap(me());
  if (res > MAX_RESERVE) return `You have ${res} players on reserve and the limit is ${MAX_RESERVE}. Cut or trade ${res - MAX_RESERVE} before your next game.`; if (base > CAP + .01) return `You are ${money(base - CAP)} over the cap. Cut, trade or rework a deal.`; return '';
}
function finishWeek() { // called once your own game is done (or you had a bye)
  if (L.phase === 'reg') {
    playOthers(L.sched[L.week]); weekly(); 
    if (++L.week > 18) startPlayoffs();
  } else if (L.phase === 'post') {
    playOthers(L.bracket, true); weekly(); nextRound();
  }
}
function weekly() {
  const mine = myGame(); irWeek(); if (L.phase === 'reg') awardsWeek();
  for (const p of Object.values(L.pl)) {
    if (p.tid < -1) continue; healWeek(p); if (p.ment) mentorWeek(p);
    if (p.susp && --p.susp <= 0) delete p.susp;
    p.cond = Math.min(100, p.cond + (p.res || p.rest || p.tid < 0 ? 25 : 6.5 + ((p.att.sta ?? 5) - 5) * .35 + drillLoad(p))); if (p.rest) delete p.rest; if (p.boost) { p.boost *= .75; if (Math.abs(p.boost) < .05) p.boost = 0; }
    if (p.tid >= 0) weeklyDev(p);
  }
  if (L.phase !== 'off') stockPool(1); irTeams(); for (const t of L.teams) if (!isMine(t.id) && L.phase === 'post' && L.alive?.flat().includes(t.id)) { tidyTeam(t.id); stopGap(t.id); } else if (!isMine(t.id) && L.phase === 'reg') { const g = L.sched[L.week].find(g => g.h === t.id || g.a === t.id); if (!g) roster(t.id).forEach(p => p.cond = Math.min(100, p.cond + 20)); tidyTeam(t.id); fillHoles(t.id, 1); stopGap(t.id); }
  if (!mine && L.phase === 'reg') roster(me()).forEach(p => p.cond = Math.min(100, p.cond + 20));
  if (L.phase === 'reg') scoutWeek(); myMorale(mine); if (typeof weeklyStories === 'function') weeklyStories(mine); if (L.phase === 'reg') { statChase(); weekStages(); aiTrades(); v21MediaWeek(); }
  for (const t of L.teams) if (!isMine(t.id) && roster(t.id).some(p => p.res && healthy(p) && activeUp(t.id, p.pos) < LIMIT[p.pos])) tidyTeam(t.id); // a story or a trade may have opened a spot
}
const activeUp = (tid, pos) => roster(tid).filter(p => p.pos === pos && !p.res && healthy(p)).length;
const isRival = g => !!g && g.h !== undefined && T(g.h).conf === T(g.a).conf && T(g.h).div === T(g.a).div || !!g && typeof rvGrudge === 'function' && rvGrudge(g.h, g.a), rivalOf = g => T(g.h === me() ? g.a : g.h);
const seriesT = r => runsTeam() ? `You are ${r[0]}-${r[1]} against them since you took over.` : `Your team is ${r[0]}-${r[1]} against them since you arrived.`;
function myMorale(g) {
  const t = T(me()), c = t.coach; let d = 0; if (g && g.hs !== undefined) { const s = g.h === me() ? g.hs - g.as : g.as - g.hs; d = s > 0 ? 1.8 : s < 0 ? -1.6 : 0; }
  // Rivalry weeks: a game inside the division moves morale and your reputation twice as much, and the series is remembered.
  const rv = d && L.phase === 'reg' && isRival(g) ? rivalOf(g) : null; if (rv) { d *= 2; const r = (L.riv || (L.riv = {}))[rv.id] || (L.riv[rv.id] = [0, 0]); r[d > 0 ? 0 : 1]++; r[2] = d > 0 ? Math.max(0, r[2] || 0) + 1 : Math.min(0, r[2] || 0) - 1; news(d > 0 ? `Rivalry win over ${theT(rv)}. The locker room is loud. ${seriesT(r)}` : `Losing to ${theT(rv)} stings more than most. ${seriesT(r)}`, { bad: d < 0 }); }
  for (const p of roster(me())) {
    let x = d + (62 - p.morale) * .035;
    if (p.res && healthy(p)) { const s = raw(p); let r = p.exp < 2 ? .4 : p.exp < 4 ? 1.2 : p.age >= DECLINE[p.pos] ? (winPct(t) > .6 ? .5 : 1.7) : 2.2 + s * .9; if (p.ment) r *= .4; if (promiseFor(p.id, 'start')) r *= .25; x -= r; }
    p.morale = clamp(p.morale + x, 0, 100);
  }
  if (g && g.hs !== undefined) { L.rep = clamp(L.rep + (d > 0 ? .7 : d < 0 ? -.5 : 0) * (rv ? 2.5 : 1), 0, 100);  }
}
function statChase() {
  if (L.week < 10 || !chance(.35)) return; const cat = pick([['py', 'passing yards', 4800], ['ry', 'rushing yards', 1700], ['rcy', 'receiving yards', 1600], ['rtd', 'rushing touchdowns', 17], ['rctd', 'touchdown catches', 13], ['sk', 'sacks', 17], ['int', 'interceptions', 8], ['ptd', 'touchdown passes', 42]]);
  const b = Object.values(L.pl).filter(p => p.st[cat[0]]).sort((a, c) => c.st[cat[0]] - a.st[cat[0]])[0]; if (!b) return; const r = Math.max(L.recs[cat[0]]?.v || 0, REC0[cat[0]] || cat[2]), pace = b.st[cat[0]] / Math.max(1, b.st.gp) * Math.min(17, b.st.gp + 18 - L.week); if (pace > r * .92) news(`Stat chase: ${full(b)} (${T(b.tid)?.ab || 'FA'}) is on pace for ${Math.round(pace)} ${cat[1]}. The record is ${r}.`, { p: b.id });
}
// ---- playoffs: 7 per conference, top seed rests ----
function startPlayoffs() {
  awards(); seasonRecords(); L.phase = 'post'; L.round = 0; L.seeds = [0, 1].map(c => standings(c).seeds.slice(0, 7).map(t => t.id)); L.alive = L.seeds.map(s => [...s]);
  L.bracket = [0, 1].flatMap(c => [[1, 6], [2, 5], [3, 4]].map(([a, b]) => ({ h: L.seeds[c][a], a: L.seeds[c][b] }))); L.po = [L.bracket];
  const i = L.seeds.flat().includes(me()); news(i ? `${tname(me())} ${does(me(), 'are')} in the playoffs.` : `${tname(me())} ${does(me(), 'miss')} the playoffs.`); if (i) L.rep = clamp(L.rep + 4, 0, 100); lifePlayoffs();
}
function nextRound() {
  const out = L.bracket.map(g => g.hs > g.as ? g.a : g.h); L.alive = L.alive.map(s => s.filter(t => !out.includes(t)));
  if (L.round === 3) { const g = L.bracket[0], w = g.hs > g.as ? g.h : g.a; L.champ = w; for (const p of roster(w)) p.rg = (p.rg || 0) + 1; if (L.stars && !L.stars.done) { buildStars(); starDone(simOut(newGame(32, 33, {})), 1); } news(`${tname(w)} ${does(w, 'win')} the ${TITLE_GAME}, ${Math.max(g.hs, g.as)}-${Math.min(g.hs, g.as)}!`, { big: 1 }); if (w === me()) L.rep = clamp(L.rep + 15, 0, 100); startOffseason(); return; }
  L.round++;
  if (L.round === 3) { L.bracket = [{ h: L.alive[0][0], a: L.alive[1][0] }]; lifeTitleGame(); } else L.bracket = [0, 1].flatMap(c => { const s = [...L.alive[c]], g = []; while (s.length > 1) g.push({ h: s.shift(), a: s.pop() }); return g; });
  L.po.push(L.bracket);
}
