// Career Mode Update: My Career, quarterbacks only. Weekly goals and a grade for how he played, the people around him,
// his own development limits, life away from football, the offseason, and how a career ends.
// Everything hangs off L.career (qc). Life events, activities and deals are shared with Coach Career where they fit.
const qc = () => L?.mode === 'player' ? L.career : null;
function qbReady() {
  const c = qc(), p = v2QB(); if (!c || !p) return null; c.tr ??= clamp(50 + (4 - (c.round || 1)) * 4 + Math.min(c.history.length, 4) * 4, 30, 80); c.rl ||= { oc: 52, ag: c.agent ?? 50, ld: 52 }; c.rc ||= {}; c.hl ||= []; c.since ??= L.year;
  if (isTest(p)) { testHold(p); c.xp = 0; return c; }
  if (!p.tcap) { const [lo, wide] = { unlimited: [.1, 1], great: [.3, 2], good: [1, 3], scraps: [1.6, 4] }[c.tier] || [.8, 2.6]; p.tcap = {}; for (const k of V2ATTR) if (isTech(k)) p.tcap[k] = r2(clamp(p.att[k] + lo + compHash('cap' + k + p.id + ':' + L.seed0) * wide + (c.history.length ? .4 : 0), p.att[k], 10)); }
  if (opt('dev') || p.pk !== undefined) p.pot = clamp(Math.max(raw(p), raw({ pos: 'QB', att: { ...p.att, ...p.tcap } })), 0, 5);
  return c;
}

// ---- how good he can become, picked on the setup screen apart from where he starts ----
const QB_POT = [['Backup', 3, 'You can grow into a solid backup. Starting will always be a fight.'], ['Starter', 3.7, 'You can become a good starter in this league.'], ['Star', 4.4, 'You can become one of the best, if you put in the years.'], ['No limit', 5, 'Every football skill can reach 10.']];
const potFrom = a => Math.max(0, QB_POT.findIndex((q, i) => i === 3 || q[1] > raw({ pos: 'QB', att: a }) + .1)); // a potential below what he already is makes no sense
const potOvr = potOf;
// The limit of each skill: uneven, the same every time for the same draw, and together exactly as good as the choice says.
function qbLimits(att, pk = 2, sd = 1) {
  const q = setAthleticCeilings({ pos: 'QB', att: { ...att } }), top = { ...att, ...q.athCap }, ks = V2ATTR.filter(isTech), at = x => { for (const k of ks) top[k] = pk === 3 ? 10 : r2(clamp(att[k] + x * (.75 + compHash('lim' + k + sd) * .5), att[k], 10)); return raw({ pos: 'QB', att: top }); };
  let a = 0, b = 9; for (let i = 0; i < 24; i++) at((a + b) / 2) < QB_POT[pk][1] ? a = (a + b) / 2 : b = (a + b) / 2; at(b); return top;
}
function startRookie(p, pk, sd) { const top = qbLimits(p.att, pk, sd); p.pk = pk; p.tcap = {}; for (const k of V2ATTR) if (isTech(k)) p.tcap[k] = top[k]; p.pot = clamp(raw({ pos: 'QB', att: top }), raw(p), 5); p.iq = r2(2.2 + compHash('iq0' + sd) * 1.6); }

// ---- growth: every point costs more than the last, and nobody gets to ten in everything ----
const qbCap = k => { const p = v2QB(); return k === 'iq' ? 10 : ABS_ATTR[k] ? athleticCeiling(p, k) : opt('dev') || p.pk !== undefined ? p.tcap?.[k] ?? 10 : 10; };
function qbCost(k) { const p = v2QB(), v = k === 'iq' ? iqOf(p) : p.att[k], age = k === 'iq' ? 1 : p.age > craftPeak(p) ? 1.6 : p.age > growAge(p) ? 1.25 : 1; return Math.round((ABS_ATTR[k] ? 9 : 5) * (1 + (Math.max(0, v - 4) / 2.6) ** 2 * .9) * age * (p.pk !== undefined ? 3.2 : 1) * [.8, 1, 1.25][opt('real')]); }

// Practice cannot be saved up for years. What is left over at the end of a season mostly fades.
const XP_KEEP = 40;

// ---- the people around him ----
const wide = () => { const l = lineup(me()); return [...l.WR, l.TE[0], l.RB[0]].filter(p => p && !p.rand); };
const chemOf = p => qc()?.rc?.[p.id] ?? Math.round(clamp(42 + compHash('chem' + p.id + qc().pid) * 14, 0, 100)), ease = (v, n) => r2(clamp(v + (n > 0 ? n * clamp((104 - v) / 50, .08, 1) : n), 0, 100)), setChem = (p, n) => { const c = qc(); if (c) c.rc[p.id] = ease(chemOf(p), n); };
const leaderOf = tid => roster(tid).filter(p => !p.career && !p.res).sort((a, b) => b.exp * .4 + raw(b) + compHash('lead' + b.id) - a.exp * .4 - raw(a) - compHash('lead' + a.id))[0];
const agentName = () => { const c = qc(); return c.an ||= `${pick(FN)} ${pick(LN)}`; };
const chemAll = () => { const a = wide(); return a.length ? avg(a, chemOf) : 50; };
const relWord = v => v >= 80 ? 'Trusts you completely' : v >= 65 ? 'Strong' : v >= 48 ? 'Fine' : v >= 32 ? 'Strained' : 'Broken';
// New faces start over. The league talks, so a good name helps.
function meetStaff() {
  const c = qbReady(); if (!c) return; const t = T(me()), hc = t.coach?.cid, oc = t.oc?.cid, ld = leaderOf(me())?.id, w = c.who, start = clamp(46 + (c.brand - 40) * .1 + (raw(v2QB()) + grace() - 3) * 5, 38, 64);
  if (w) { if (w.hc !== hc) { c.tr = r2(c.tr * .35 + start * .65); v2Note(`${cname(t.coach)} is your new head coach. You start fresh with him.`); } if (w.oc !== oc) { c.rl.oc = r2(start - 2); if (opt('rel')) v2Note(`${cname(t.oc)} takes over the offense. You will need time together.`); } if (w.ld !== ld) c.rl.ld = 50; }
  c.who = { hc, oc, ld }; const on = new Set(roster(me()).map(p => p.id)); for (const id in c.rc) if (!on.has(+id)) delete c.rc[id];
}
const FOCUS = { oc: ['Offensive coordinator', 'More say in the plan, sharper timing'], hc: ['Head coach', 'Trust, and a longer leash'], rec: ['Your receivers', 'Chemistry with everyone who catches for you'], ld: ['Locker-room leader', 'The team plays harder for you'], ag: ['Your agent', 'Better contract offers'] };
const FOCUS_N = 2;
function focusOn(k) {
  const c = qbReady(); if (!c || !opt('rel') || !['pre', 'reg', 'post'].includes(L.phase) || !FOCUS[k]) return ''; if (c.fx?.k !== v2Clock()) c.fx = { k: v2Clock(), a: [] }; if (c.fx.a.length >= FOCUS_N || c.fx.a.includes(k)) return 'You are out of time this week.'; c.fx.a.push(k);
  if (k === 'hc') c.tr = ease(c.tr, 3); else if (k === 'rec') wide().forEach(p => setChem(p, 2.4)); else { c.rl[k] = ease(c.rl[k], 5); if (k === 'ag') c.agent = c.rl.ag; } return '';
}
// Part of side() in sim.js: chemistry shows up in the ratings of the men involved, the coordinator in how the game is called.
function qbEdge(out, lu) {
  const c = qc(); if (!c || c.done || !c.rl || !c.rc) return; const add = (a, v) => { for (const p of a) if (p && !p.rand) out.lift[p.id] = (out.lift[p.id] || 0) + v; };
  if (c.edge?.w >= 0) add(lu.QB.filter(p => p.career), c.edge.v); if (!opt('rel') || !lu.QB[0].career) return; for (const p of [...lu.WR, ...lu.TE, ...lu.RB]) if (!p.rand) add([p], clamp((chemOf(p) - 50) / 50 * .2, -.16, .2));
  add([lu.QB[0]], (c.rl.oc - 50) / 50 * .09); out.lean += clamp((c.rl.oc - 50) / 50 * .035 + (c.tr - 50) / 50 * .02, -.05, .06); add(POS.flatMap(k => lu[k]), (c.rl.ld - 50) / 50 * .035);
}
function relWeek() { // people drift if you never see them
  const c = qbReady(); if (!c) return; const fx = c.fx && c.fx.k === c.lastWk ? c.fx.a : []; for (const k of ['oc', 'ld', 'ag']) if (!fx.includes(k)) c.rl[k] = r2(c.rl[k] - (c.rl[k] - 48) * .045); c.agent = c.rl.ag; if (!fx.includes('rec')) for (const p of wide()) if (chemOf(p) > 50) setChem(p, -(chemOf(p) - 50) * .05); c.chemistry = opt('rel') ? Math.round(chemAll()) : c.chemistry;
}

// ---- weekly goals: for this opponent, in this offense, at this point in a career ----
const isRunTeam = () => O_SCHEME[T(me()).coach.os].pass < 0;
function gameWant(foe) { const l = lineup(me()), d = lineup(foe), Q = raw(v2QB()), R = rawAvg([...l.WR, l.TE[0]]), O = rawAvg([...l.OT, ...l.IOL]), z = scoutAll()[foe], C = 1.21 + z.cov * .5, U = 1.17 + z.rush * .5; return { anya: .84 + .77 * Q + .56 * R + .39 * O - .66 * C - .24 * U, cmp: .558 + .032 * Q + .022 * R - .007 * O - .026 * C - .006 * U, z, d }; }
const GOAL_KIND = { // what: [kind, text, how it is checked, attempts needed]
  cmp: (n, G, s) => [s.pc / s.pa * 100 >= n, `${Math.round(s.pc / s.pa * 100)}%`, s.pa >= 12], anya: (n, G, s, d) => [anyaOf(s) >= n, anyaOf(s).toFixed(1), d >= 12], safe: (n, G, s, d) => [(s.pin || 0) <= n, plural(s.pin || 0, 'interception'), d >= 12], sack: (n, G, s, d) => [(s.psk || 0) <= n, plural(s.psk || 0, 'sack'), d >= 12],
  third: (n, G, s, d, i) => [(G.tot[i].c3 || 0) / G.tot[i].t3 * 100 >= n, `${G.tot[i].c3 || 0} of ${G.tot[i].t3}`, G.tot[i].t3 >= 6], big: (n, G, s, d) => [(s.plg || 0) >= n, `${s.plg || 0} yards`, d >= 12], td: (n, G, s) => [(s.ptd || 0) / s.pa * 100 >= n, `${s.ptd || 0} on ${s.pa} throws`, s.pa >= 15], feed: (n, G, s, d, i, x) => [(G.box[x]?.rc || 0) >= n, plural(G.box[x]?.rc || 0, 'catch', 'es').replace('catchs', 'catches'), d >= 15 && !!G.box[x]], drive: (n, G, s, d, i) => [G.sc[i] >= n, `${G.sc[i]} points`, d >= 12],
};
const anyaOf = s => { const d = (s.pa || 0) + (s.psk || 0); return d ? ((s.py || 0) + 20 * (s.ptd || 0) - 45 * (s.pin || 0) - 6 * (s.psk || 0)) / d : 0; };
function weekGoals() {
  const c = qbReady(), g = myGame(); if (!c || !g || !opt('weekly') || c.done) return null; if (c.wg?.k === v2Clock()) return c.wg; const foe = g.h === me() ? g.a : g.h, w = gameWant(foe), z = w.z, p = v2QB(), t = T(me()), o = T(foe), run = isRunTeam(), yrs = p.exp, a = [], add = (k, n, x, why, id) => { if (a.length < 3 && !a.some(q => q.k === k)) a.push({ k, n, x, why, ...(id ? { id } : {}) }); };
  const anya = Math.round((w.anya + .1) * 2) / 2, cmp = Math.round((w.cmp + .005) * 100), rec = wide().filter(p => p.pos !== 'RB'), good = teamRate(me()) - teamRate(foe), hot = compHash('goal' + v2Clock());
  if (z.rush > .5) add('sack', 2, 'Take no more than 2 sacks', `${tname(foe)} rush the passer well. Get rid of the ball.`); if (z.cov > .5) add('safe', 0, 'No interceptions', `${tname(foe)} are strong in coverage. Do not force it.`); if (z.cov < -.5) add('big', run ? 25 : 30, `Complete a pass of ${run ? 25 : 30} yards`, `${tname(foe)} give up big plays.`);
  if (yrs < 2) add('safe', 1, 'No more than 1 interception', 'You are young. The coaches want to see the ball protected.'); if (run) { add('cmp', cmp, `Complete ${cmp}% of your passes`, 'This is a running offense. Your throws are few, so they have to count.'); add('third', 40, 'Convert 40% of third downs', 'Keep the running game on the field.'); }
  const best1 = rec.sort((x, y) => chemOf(x) - chemOf(y))[0]; if (opt('rel') && best1 && hot > .62 && !run) add('feed', 4, `Get ${nm(best1)} 4 catches`, 'You two are not on the same page yet.', best1.id);
  if (wantPct() > .56 || good > .25) add('drive', Math.round(clamp(16.7 + 8.1 * offRate(me()) - 6.9 * defRate(foe) + 1, 14, 34)), '', 'This team is expected to win. The offense has to score.'); if (yrs >= 4) add('third', 42, 'Convert 42% of third downs', 'You are a veteran. Third down belongs to you.');
  for (const k of hot > .5 ? ['anya', 'td', 'cmp'] : ['anya', 'cmp', 'third']) k === 'anya' ? add('anya', anya, `Average ${anya.toFixed(1)} net yards a throw`, 'Touchdowns help, sacks and interceptions hurt.') : k === 'td' ? add('td', 5, 'A touchdown on 5% of your throws', `${OC_NAME()} wants points, not only yards.`) : k === 'cmp' ? add('cmp', cmp, `Complete ${cmp}% of your passes`, 'Stay on schedule.') : add('third', 40, 'Convert 40% of third downs', 'Keep drives alive.');
  for (const x of a) if (x.k === 'drive') x.x = `Lead the offense to ${x.n} points`; return c.wg = { k: v2Clock(), foe, a };
}
const OC_NAME = () => { const c = T(me()).oc; return c ? cname(c) : 'The coordinator'; };
function gradeGame(g, G) {
  const c = qbReady(), i = g.h === me() ? 0 : 1, p = v2QB(), s = G.box[p.id]; if (!s) return null; const d = (s.pa || 0) + (s.psk || 0), e = gameEval(G, i), foe = G.tm[1 - i], w = { cmp: .558 + .032 * raw(p) + .022 * rawAvg([...G.tm[i].lu.WR, G.tm[i].lu.TE[0]]) - .026 * (foe.cov - 6) - .006 * (foe.rush - 6) }, shrink = d / (d + 9), T3 = G.tot[i], S = v => 70 + (clamp(v, 25, 100) - 70) * clamp(shrink * 1.45, .2, 1);
  const cp = s.pa ? s.pc / s.pa : 0, exe = S(67 + (anyaOf(s) - e.wantA) / 1.95 * 11 * .65 + (cp - w.cmp) / .08 * 11 * .35), wantInt = d * .019, wantSk = d * .062, base = easeOf('thr', G, i) * 1.2, dec = S(70 - base + (wantInt - (s.pin || 0)) * 13 + (wantSk - (s.psk || 0)) * 3.2), close = Math.abs(G.sc[0] - G.sc[1]) <= 8, won = G.sc[i] > G.sc[1 - i], sit = S(68 + ((T3.t3 ? (T3.c3 || 0) / T3.t3 : .4) - .41) * 75 + (close ? won ? 9 : -4 : 0));
  const wg = c.wg?.k === v2Clock() ? c.wg.a : [], goals = wg.map(x => { const [ok, got, fair] = GOAL_KIND[x.k](x.n, G, s, d, i, x.id); return { x: x.x, ok: fair ? ok ? 1 : 0 : -1, got: fair ? got : 'Too few chances, not counted' }; }), met = goals.filter(x => x.ok === 1).length, miss = goals.filter(x => x.ok === 0).length, n = Math.round(clamp(exe * .5 + dec * .3 + sit * .2 + (met - miss) * 1.2, 20, 99));
  return { n, exe: Math.round(exe), dec: Math.round(dec), sit: Math.round(sit), goals, met, miss, won, d, foe: foe.tid, sc: [G.sc[i], G.sc[1 - i]], w: weekLabel(), y: L.year, line: dayLine('QB', s), few: d < 15 ? 1 : 0, run: isRunTeam() ? 1 : 0 };
}
{
  const plain = v2GameRecord; v2GameRecord = function (g, G) {
    const c = qbReady(); if (!c || g.star) return plain(g, G); if (c.done) return; const xp = c.xp, ch = c.chemistry; plain(g, G); const i = g.h === me() ? 0 : 1, p = v2QB(), s = G.box[p.id], won = G.sc[i] > G.sc[1 - i]; if (!s || !((s.pa || 0) + (s.psk || 0))) { c.gg = null; return; }
    const r = gradeGame(g, G); if (opt('weekly')) { const add = Math.max(1, Math.round((r.n - 46) / 9) + r.met + (won ? 1 : 0)); if (!isTest(p)) { c.xp = xp + add; r.xp = add; } c.gg = r; } else c.gg = null; c.sg = c.sg?.y === L.year ? c.sg : { y: L.year, n: 0, s: 0 }; c.sg.n++; c.sg.s += r.n;
    c.tr = ease(c.tr, clamp((r.n - 68) * .13 + (opt('weekly') ? (r.met - r.miss) * .5 : 0) + (won ? .5 : -.5), -5, 5) * (r.d < 15 ? .5 : 1) - (c.tr - 55) * .03); if (opt('rel')) { c.rl.oc = ease(c.rl.oc, clamp((r.n - 68) * .07, -2, 2)); c.rl.ld = ease(c.rl.ld, (won ? .7 : -.6) + (r.n > 80 ? .5 : 0)); for (const q of wide()) { const b = G.box[q.id]; if (b) setChem(q, clamp((b.rc || 0) * .28 + (b.rctd || 0) * 1.2 - ((b.tg || 0) < 2 && q.pos !== 'RB' ? .7 : 0), -1, 3)); } c.chemistry = Math.round(chemAll()); } else c.chemistry = ch + (c.chemistry - ch);
    learnIQ(r); if (opt('legacy')) bigGame(s, G, i, won, r);
  };
  const learnIQ = r => { const p = v2QB(); if (opt('dev') && !isTest(p)) { p.iq = r2(clamp(iqOf(p) + clamp((r.dec - 60) / 1800, 0, .025) * clamp((9.9 - iqOf(p)) / 3, .05, 1), 1, 10)); } };
  const ready = v2PrepRoster; v2PrepRoster = function () { ready(); if (qc() && !qc().done) { weekGoals(); benchWatch(1); } };
}

let careerKick;
// From 38 on the club brings in competition every summer. If he is clearly better, you start the season behind him.
function oldCamp() {
  const c = qc(), p = v2QB(); if (p.age < OLD_QB || isTest(p) || !opt('car')) return; let b = rivalQB(); const f = faPool().filter(q => q.pos === 'QB' && healthy(q)).sort((x, y) => raw(y) - raw(x))[0];
  if (f && raw(p) < 3.4 && raw(f) > (b ? raw(b) : 1) + .15) { signTo(f, me(), 1, 1); b = f; v2ProtectQB(); }
  if (b && raw(b) > raw(p) + .25) { c.bench = [0, 4, 6][opt('car')]; v2Note(`${full(b)} won the job in camp. You start the season on the bench.`); news(`${full(b)} beats out ${p.age}-year-old ${full(p)} in ${T(me()).city}.`, { p: p.id, big: 1 }); v2ProtectQB(); }
}
// ---- winning the job ----
// A first-round pick starts at once. A second-round pick competes in camp when storylines are on. A third-round pick always has to win the job.
const campNeeded = () => { const c = qc(); return c.undrafted || (c.collegeOrigin && c.round >= 3) || c.round === 3 || c.round === 2 && !!opt('stories'); };
const campWait = () => [3, 4, 5][opt('car')]; // weeks on the bench after losing in camp
const CAMP = [
  ['Passing drills', 'The whole team is watching you both throw.', ['Take the easy completions', 'acc'], ['Throw deep', 'arm']],
  ['Two-minute drill', 'One drive, no timeouts, and a real pass rush.', ['Stay calm and go through your reads', 'poi'], ['Run when it opens up', 'spd']],
  ['Preseason game', 'Real tackling against another team. The coaches decide after this one.', ['Run the offense as called', 'acc'], ['Go for the big play', 'arm']]];
function campRival() {
  const c = qc(), q = P(c.camp?.id); if (q && q.tid === me() && healthy(q)) return q; let b = rivalQB();
  if (!b) { b = faPool().filter(p => p.pos === 'QB' && healthy(p)).sort((x, y) => raw(y) - raw(x))[0]; if (!b) { b = makePlayer('QB', 2.7, ri(26, 31)); L.pl[b.id] = b; } signTo(b, me(), 1, 1); v2ProtectQB(); } return b;
}
const campOdds = (k, bold) => { const p = v2QB(), b = campRival(); return clamp(.5 + (p.att[k] - b.att[k]) * .05 + (raw(p) - raw(b)) * .12 - (bold ? .08 : 0), .2, .8); };
function campCard() {
  const c = qc(), m = c.camp, b = campRival(), [t, x, safe, bold] = CAMP[m.d], pct = (o, z) => `About ${Math.round(campOdds(o[1], z) * 100)}% to win the day.`; m.id = b.id;
  c.event = { t: `Day ${m.d + 1} of 3: ${t}`, tag: 'TRAINING CAMP', b: `${m.d ? `${m.say} The score is ${m.me} to ${m.him}.` : `You and ${full(b)} (${ovrOf(raw(b))} overall) want the same job. Whoever has more points after three days starts. He keeps the job if it is a tie.`} ${x}`, o: [[safe[0], `${pct(safe)} Worth 1 point`, 'do', ['camp', 0]], [bold[0], `${pct(bold, 1)} Worth 2 points`, 'do', ['camp', 1]]] };
}
function campDay(bold) {
  const c = qc(), m = c.camp; if (!m || m.d > 2) return ''; const won = chance(campOdds(CAMP[m.d][2 + +bold][1], +bold)); if (won) m.me += +bold ? 2 : 1; else m.him++; m.d++; m.say = won ? 'You won the day.' : `${campRival().ln} won the day.`; return '';
}
function campEnd() {
  const c = qc(), m = c.camp, b = campRival(), p = v2QB(), won = m.me > m.him; m.end = won ? 'won' : 'lost'; if (!won) { c.campB = 1; c.bench = campWait(); }
  news(won ? `${full(p)} beats ${full(b)} for the starting job in ${T(me()).city}.` : `${full(b)} holds off rookie ${full(p)} and will start for ${theT(T(me()))}.`, { p: p.id, big: 1 }); v2ProtectQB();
  c.event = { t: won ? 'You won the job' : 'You start on the bench', tag: 'TRAINING CAMP', b: `${m.say} Final score: ${m.me} to ${m.him}. ` + (won ? `You start in week 1, ahead of ${full(b)}.` : `${full(b)} starts the season. You get your chance after ${plural(campWait(), 'week')}, or sooner if he is hurt.`), o: [[won ? 'Get ready for week 1' : 'Keep working', won ? 'The job is yours' : 'Practice still counts while you wait']] };
}
{
  const sign = ACT.v2rookiesign; ACT.v2rookiesign = function () { const c = L.career, had = c?.rookieSigned; sign(); if (!c || had || !c.rookieSigned || c.camp) return; if (!campNeeded()) { v2Note(c.round === 1 ? 'A first-round pick starts right away. The job is yours.' : 'The coaches name you the starter.'); save(); return; } c.camp = { d: 0, me: 0, him: 0 }; campCard(); save(); render(); };
  const go = ACT.v2answer; ACT.v2answer = function (i) { go(i); const c = qc(), m = c?.camp; if (!m || m.end || c.event) return; m.d < 3 ? campCard() : campEnd(); save(); render(); };
}

// ---- keeping the job ----
// Trust is earned on the field. A better-looking backup and a long run of bad games can put anyone on the bench.
const rivalQB = () => roster(me()).filter(p => p.pos === 'QB' && !p.career && healthy(p)).sort((a, b) => raw(b) - raw(a))[0];
// Nobody expects a rookie to be finished. The first years are judged against what a young passer should be.
const grace = () => { const p = v2QB(); return p.pk === undefined ? 0 : ([.7, .4, .15][p.exp] || 0) * [1, 1, .8][opt('car')]; };
const qbSafety = () => { const c = qbReady(), b = rivalQB(), gap = b ? raw(v2QB()) + grace() - raw(b) : 2; return !opt('car') ? 100 : Math.round(clamp(c.tr + clamp(gap, -.6, 1.6) * 16 + (raw(v2QB()) + grace() - 3) * 6 + (v2QB().exp < 1 && c.round === 1 ? 8 : 0) - (opt('car') === 2 ? 8 : 0), 2, 99)); };
function benchWatch(quiet) {
  const c = qbReady(), p = v2QB(); if (!c || !p || c.done || !['reg', 'post'].includes(L.phase)) return; const b = rivalQB(), s = qbSafety(); if (!opt('car') && !c.campB || !b) { c.bench = 0; return; } if (quiet) return;
  if (c.bench) { c.tr = clamp(c.tr + 3.2, 0, 100); c.bench--; if (!c.bench || !healthy(b)) { c.bench = 0; c.tr = Math.max(c.tr, 46); c.warned = 0; v2Note(c.campB ? 'You get your first start this week. Make it count.' : 'You are the starter again. Make it count.'); news(c.campB ? `${full(p)} takes over as the starter in ${T(me()).city}.` : `${full(p)} gets his job back.`, { p: p.id, big: 1 }); c.campB = 0; v2ProtectQB(); } return; }
  const bar = [0, 26, 36][opt('car')], games = c.sg?.y === L.year ? c.sg.n : 0; if (s >= bar + 9) { c.warned = 0; return; } if (games < 3) return;
  if (!c.warned) { c.warned = L.week; v2Note(`${cname(T(me()).coach)} tells you that ${full(b)} is getting more practice time. Play better or lose the job.`); return; }
  if (s < bar && L.week > c.warned + 1) { c.bench = opt('car') === 2 ? 4 : 3; c.benched = (c.benched || 0) + 1; c.happiness = clamp(c.happiness - 12, 0, 100); v2Note(`You are benched. ${full(b)} starts for now.`); news(`${full(p)} is benched. ${full(b)} will start for ${theT(T(me()))}.`, { p: p.id, bad: 1, big: 1 }); v2ProtectQB(); }
}
{
  const plain = v2ProtectQB; v2ProtectQB = function () {
    const c = qc(), p = v2QB(); if (c?.done) return; const b = c?.bench && p?.tid >= 0 ? (L.me = p.tid, rivalQB()) : null; if (!b) return plain(); tidyTeam(p.tid); for (const q of roster(p.tid).filter(q => q.pos === 'QB')) q.res = q !== b;
  };
  const can = v2CanPlay; v2CanPlay = function () { const c = v2Career(); if (c?.done) return false; return can() && !(L.mode === 'player' && c.bench && rivalQB()); };
  const week = v2AfterWeek; v2AfterWeek = function (phase, w) {
    const c = qbReady(); if (c && !c.done && (phase === 'reg' || phase === 'post')) { if (opt('rel')) relWeek(); c.lastWk = v2Clock(); if (c.edge && --c.edge.w < 0) delete c.edge; if (phase === 'reg') { benchWatch(); const p = v2QB(); p.morale = clamp(p.morale + (c.happiness - 62) * .03, 0, 100); if (opt('life')) c.happiness = r2(c.happiness - (c.happiness - 60) * .05); c.brand = r2(c.brand - (c.brand - 42) * .03); if (opt('rel')) meetStaff(); } } week(phase, w); const x = v2Career(); if (x?.done) x.event = null;
  };
  const kickCareer = () => { if (qbReady() && !qc().done) { meetStaff(); qc().warned = 0; qc().bench = qc().campB ? campWait() : 0; oldCamp(); if (opt('dev') && qc().xp > XP_KEEP) qc().xp = XP_KEEP; } const c = v2Career(); if (c && !c.done) { dealYear(); if (cc() && opt('rel') && cc().role === 'hc') { const t = T(me()), w = Math.round(wantPct() * 17), o = teamOwner(me()); cc().event = { t: 'The owner sets a target', b: `${o.n} (${o.t[0].toLowerCase()}) has looked at the roster and expects about ${w} wins.`, tag: 'OWNER', o: [['Ask for patience', `Target ${clamp(w - 1, 2, 14)}. He is less happy about it`, 'do', ['goal', 0]], ['Accept it', `Target ${clamp(w + 1, 2, 14)}`, 'do', ['goal', 1]], ['Promise more', `Target ${clamp(w + 3, 2, 14)}. He loves it, and he will remember`, 'do', ['goal', 2]]] }; } } };
  careerKick = kickCareer;
}


// ---- contracts: your agent, your name and your job all count ----
{
  const plain = v2ContractOffers; v2ContractOffers = function () {
    const c = qbReady(), had = c?.contractNeeded; plain(); if (!c || !c.contractNeeded || had || !opt('rel')) return; const k = .93 + c.rl.ag / 100 * .11 + (c.brand - 40) * .0007 - (c.benched && c.sg && c.sg.s / c.sg.n < 66 ? .08 : 0);
    c.offers.forEach((o, i) => { const room = Math.max(1.5, capRoom(o.t) + (o.t === me() ? v2QB().con?.sal || 0 : 0) - 1); o.sal = Math.round(clamp(Math.min(o.sal * (i ? k : k + (c.tr - 55) * .0015), room), 1.5, MAX_SAL.QB) * 10) / 10; }); if (c.rl.ag < 35 && c.offers.length > 3) c.offers.length = 3;
    const p = v2QB(); if (p.age >= OLD_QB && !isTest(p)) { // clubs go year by year with a man this old, and most of them do not call
      c.offers = c.offers.filter((o, i) => { const q = qtBest(o.t); return !i || !q || raw(p) > raw(q) + .1; }); for (const o of c.offers) { o.yrs = 1; o.sal = Math.max(1.5, Math.round(o.sal * clamp(1.1 - (p.age - OLD_QB + 1) * .12, .3, 1) * 10) / 10); }
    }
  };
  const sign = v2AcceptContract; v2AcceptContract = function (i) { const c = qbReady(), was = me(), ok = c.contractNeeded && c.offers?.[i]; sign(i); if (ok) { if (me() !== was) { c.since = L.year + 1; c.tr = 54; c.rl.oc = 50; c.rl.ld = 48; c.rc = {}; c.who = null; c.left = { t: was, y: L.year + 1 }; } meetStaff(); } };
}

// ---- life away from football, and the offseason ----
// Three free blocks a year. Football choices are always there. The others only when personal life is on.
const OFF_N = 3, OFFS = {
  player: [['film', 'Study film', 'Football IQ up', 0], ['throw', 'Throw with your receivers', 'Chemistry +10 with everyone who stays', 0], ['body', 'Work with a trainer', 'The body ages more slowly this year, +8 XP', 0], ['heal', 'Rest and heal', 'Less wear from old injuries, happiness +6', 0], ['famtrip', 'Family time', 'Happiness +14', 1], ['give', 'Run a youth camp', 'Public image +8, happiness +5, costs $0.2M', 1], ['shoot', 'Media and sponsor days', 'Public image +11. Better endorsement offers', 1]],
  coach: [['clinic', 'Study another staff', 'Scheme up', 0], ['oneon', 'Work with young coaches', 'Teaching up', 0], ['lead', 'Leadership retreat', 'Leadership up', 0], ['net', 'Meet people around the league', 'Reputation +4. Helps with your next job', 0], ['famtrip', 'Family time', 'Happiness +14', 1], ['give', 'Support a local charity', 'Happiness +6, owner relationship +4, costs $0.05M', 1]],
};
const offYear = () => { const c = v2Career(); if (c.os?.y !== L.year) c.os = { y: L.year, a: [] }; return c.os; };
const offList = () => OFFS[L.mode].filter(x => (!x[3] || opt('life')) && (x[0] !== 'throw' || opt('rel')) && (!['film', 'body'].includes(x[0]) || !isTest(v2QB()))), offMax = () => Math.min(OFF_N, offList().length);
function offDo(k) {
  const c = v2Career(), x = offList().find(x => x[0] === k), o = L.phase === 'off' && offYear(), p = v2QB(); if (!x || !o || c.done || o.a.includes(k) || o.a.length >= offMax()) return; o.a.push(k); const up = (f, n, lo = 0) => c[f] = clamp((c[f] || 0) + n, lo, 100);
  if (k === 'film') trainRating(p, 'iq', .35); if (k === 'throw') wide().forEach(q => setChem(q, 10)); if (k === 'body') { p.keep = L.year; c.xp += 8; } if (k === 'heal') { p.wr = Math.max(0, (p.wr || 0) - .2); up('happiness', 6); } if (k === 'famtrip') up('happiness', 14); if (k === 'give') { up('happiness', 5); if (p) { up('brand', 8); c.cash = Math.max(0, c.cash - .2); c.gave = (c.gave || 0) + 1; } else { coachReady(); up('own', 4); c.cash = Math.max(0, c.cash - .05); } } if (k === 'shoot') up('brand', 11);
  if (k === 'clinic') learn('scheme', .35); if (k === 'oneon') learn('teach', .35); if (k === 'lead') learn('lead', .35); if (k === 'net') up('grade', 4); v2Note(`Offseason: ${x[1].toLowerCase()}.`); if (opt('life') && o.a.length === offMax() && !c.event) lifeCard();
}
const BRANDS = ['Ironside Boots', 'Blue Plate Diners', 'Harbor Watches', 'Summit Trucks', 'Bright Cola', 'Northline Phones', 'Redwood Bank', 'Old Mill Coffee'];
const QTALK = {
  camp(bold) { return campDay(bold); },
  deal(ok, n, v, y, need) { const c = v2Career(); if (!ok) return 'You pass. There will be others.'; (c.deals ||= []).push({ n, v, end: L.year + y, need }); c.happiness = clamp(c.happiness - 2, 0, 100); return `You sign with ${n} for ${money(v)} a year.`; },
  fam(st, n) { const c = v2Career(); c.fam = { ...(c.fam || {}), st, y: L.year }; if (st === 3) c.fam.kids = (c.fam.kids || 0) + 1; c.happiness = clamp(c.happiness + n, 0, 100); return ['', 'Someone new is in your life.', 'You are married.', 'You are a parent. Football looks different now, in a good way.'][st]; },
  wait(n) { const c = v2Career(); c.fam = { ...(c.fam || {}), y: L.year }; c.happiness = clamp(c.happiness + n, 0, 100); return 'Not this year.'; },
  fuel(how, old) { const c = qbReady(); if (how) { c.edge = { v: .14, w: 0 }; c.fuel = { t: old, k: v2Clock() }; return 'Everyone heard you. Now play like it.'; } c.tr = clamp(c.tr + 3, 0, 100); return 'Your coach likes the answer.'; },
  rival(how, id) { const c = qbReady(), b = P(id); if (how) { c.tr = clamp(c.tr + 4, 0, 100); if (b) { trainRating(b, 'iq', .4); b.pot = clamp(b.pot + .05, 0, 5); } c.rl.ld = clamp(c.rl.ld + 5, 0, 100); return `You help ${b ? nm(b) : 'him'} learn. The staff notices, and so does he.`; } c.edge = { v: .07, w: 3 }; c.rl.ld = clamp(c.rl.ld - 4, 0, 100); return 'You keep your distance and sharpen your own game.'; },
  end(go) { if (go) retireQB(); else { const c = qc(); c.asked = L.year; return 'One more year.'; } return ''; },
};
function lifeCard() { // one family or money matter an offseason, following on from the last one
  const c = v2Career(), h = compHash('life' + c.name + L.year + (c.pid || 0)), f = c.fam || {}, st = f.st || (cc() && !c.fam ? 2 : 0), deals = c.deals || [];
  if (st < 1 && h > .3) return c.event = { t: 'Someone you met', b: 'You have been seeing someone since the season ended. They do not care much about football, which is a relief.', personal: true, o: [['Make it serious', 'Happiness +8', 'do', ['fam', 1, 8]], ['Keep your mind on football', 'XP +5, happiness −2', 'xp', 5, 'happiness', -2]] };
  if (st === 1 && f.y < L.year && h > .35) return c.event = { t: 'A question to ask', b: 'You have known for a while. The offseason is the only time there is for a wedding.', personal: true, o: [['Get married', 'Happiness +12', 'do', ['fam', 2, 12]], ['Wait a year', 'Happiness −2', 'do', ['wait', -2]]] };
  if (st >= 2 && (f.kids || 0) < 3 && (f.y || 0) < L.year - 1 && h > .5) return c.event = { t: f.kids ? 'The family is growing' : 'Big news at home', b: f.kids ? 'Another child is on the way.' : 'You are going to be a parent.', personal: true, o: [['Take the time off', 'Happiness +15, less offseason work', 'do', ['fam', 3, 15]], ['Be there, and train at night', 'Happiness +8, +6 XP or reputation', 'do', ['fam', 3, 8], qc() ? 'xp' : 'grade', qc() ? 6 : 2]] };
  const need = c.brand > 75 ? 60 : c.brand > 50 ? 42 : 25; if (qc() && deals.length < 3 && c.brand >= 28) { const free = BRANDS.filter(b => !deals.some(d => d.n === b)), n = free[Math.floor(h * free.length)], v = r2(Math.max(.2, (c.brand - 18) * (raw(v2QB()) >= 4 ? .09 : .05))), y = 2 + (h > .5 ? 1 : 0); c.event = { t: `${n} calls`, b: `They offer ${money(v)} a year for ${y} years. The deal ends early if your public image falls below ${need} or you lose your job.`, personal: true, o: [['Sign it', `${money(v)} a year. A little less free time`, 'do', ['deal', 1, n, v, y, need]], ['Turn it down', 'Happiness +2', 'do', ['deal', 0], 'happiness', 2]] }; }
}
function dealYear() { const c = v2Career(); if (!c.deals?.length || !opt('life')) return; c.deals = c.deals.filter(d => { if (c.brand < d.need || c.bench) { v2Note(`${d.n} ended your deal. Your public image fell too far.`); return false; } c.cash = r2(c.cash + d.v); c.side = r2((c.side || 0) + d.v); return d.end > L.year; }); }

// ---- the end of a season, and the end of a career ----
function bigGame(s, G, i, won, r) {
  const c = qc(), t = T(G.tm[1 - i].tid), add = x => { c.hl.unshift({ y: L.year, w: weekLabel(), x }); if (c.hl.length > 40) c.hl.splice(c.hl.findLastIndex(h => !/champion|record|Hall/i.test(h.x)), 1); };
  if ((s.ptd || 0) >= 5) add(`${s.ptd} touchdown passes against ${theT(t)}`); else if ((s.py || 0) >= 400) add(`${s.py} passing yards against ${theT(t)}`); else if (r.n >= 95 && won) add(`A near-perfect game against ${theT(t)} (${s.pc} of ${s.pa}, ${s.py} yards)`); if (G.po && L.round === 3 && won) add(`Champion. ${G.sc[i]}-${G.sc[1 - i]} over ${theT(t)}`); if ((v2QB().st.gp || 0) === 0 && !c.history.length) add(`First professional start, ${won ? 'a win' : 'a loss'} against ${theT(t)}`);
}
const qbRank = () => { const a = allQBs(), i = a.findIndex(x => x.you); return { a, i: i + 1 }; };
function qbYear() { // once, right after the season
  const c = qbReady(), p = v2QB(); if (!c || c.yr === L.year) return; c.yr = L.year; const n = c.sg?.y === L.year && c.sg.n ? c.sg.s / c.sg.n : 0; if (opt('dev') && !isTest(p) && c.sg?.n >= 8) { if (n >= 77 && p.age <= craftPeak(p) - 3) { const k = V2ATTR.filter(isTech).sort((a, b) => p.tcap[a] - p.att[a] - p.tcap[b] + p.att[b])[0]; p.tcap[k] = r2(clamp(p.tcap[k] + .3, 0, 10)); v2Note(`A fine season raised your ceiling in ${ATTR[k].toLowerCase()}.`); } }
  if (c.history[0]?.y === L.year) { c.history[0].gr = Math.round(n); c.history[0].rank = opt('legacy') ? qbRank().i : 0; } for (const a of (p.aw || []).filter(a => a.startsWith(L.year + ' '))) if (opt('legacy') && !c.hl.some(h => h.x === a.slice(5) && h.y === L.year)) c.hl.unshift({ y: L.year, w: 'Awards', x: a.slice(5) });
  const old = p.age >= 34, worn = raw(p) < 2.2 && p.age >= 30, retire = ['Retire', 'You stop playing, look back, and can become a coach', 'do', ['end', 1]];
  if (c.last === L.year) c.event = { t: 'Your last season is over', b: 'You said before the end that this would be it. Is it?', tag: 'YOUR FUTURE', o: [retire, ...(p.age >= LAST_QB && !isTest(p) ? [] : [['Play another year', 'You changed your mind', 'do', ['end', 0]]])] };
  else if (p.age >= LAST_QB && !isTest(p)) c.event = { t: `You are ${p.age}`, b: 'Nobody plays quarterback in this league at 46. This was your last season.', tag: 'YOUR FUTURE', o: [retire] };
  else if ((old || worn) && !isTest(p) && c.asked !== L.year && !c.event) { const nx = nextMark(p); c.event = { t: `You are ${p.age}`, b: `${phaseOf(p)}. ${nx || 'You have to decide whether you want another season.'} ${p.age >= OLD_QB - 1 ? 'From here you lose more every year, and no training stops it.' : raw(p) < 2.6 ? 'The offers are getting smaller.' : 'There is still a job for you.'}`, tag: 'YOUR FUTURE', o: [['Play another year', p.age >= OLD_QB - 1 ? `A steep decline. You can play through the season you turn ${LAST_QB}` : 'Aging continues', 'do', ['end', 0]], retire] }; }
}
function nextMark(p) { const s = careerOf(p); for (const k of ['ptd', 'py']) { const m = L.mark?.[k]; if (m && m.id !== p.id && s[k] / m.v > .8) return `You are ${(m.v - s[k]).toLocaleString('en-US')} short of the all-time mark for ${CREC.find(x => x[0] === k)[1]}.`; } return ''; }
function retireQB() {
  if (qc() && !qc().done && L.phase === 'off' && !qc().history.some(h => h.y === L.year)) v2CareerYear(); // the last season counts too
  const c = qbReady(), p = v2QB(); if (!c || c.done) return; const age = c.history[0]?.y === L.year ? c.history[0].age : p.age; const s = careerOf(p), sc = Math.round(hofScore(p) * 10) / 10, yrs = {}; for (const h of c.history) yrs[h.team] = (yrs[h.team] || 0) + 1; const home = +(Object.entries(yrs).sort((a, b) => b[1] - a[1])[0]?.[0] ?? me()), long = yrs[home] || 0, rings = c.history.filter(h => h.team === home && h.rings).length, votes = Math.round(clamp(50 + (sc - HALL_BAR) * 4.5 + (c.brand - 50) * .06, 2, 100)), hall = votes >= 50 ? 1 : 0, jersey = long >= 5 && (sc >= 13 || rings >= 2) || rings >= 3 ? 1 : 0, r = qbRank();
  retireTo(p); const x = (L.hof || []).find(h => h.id === p.id); if (x) { x.tid = home; x.my = long; if (hall) Object.assign(x, { hall: 1, hy: L.year, bl: null }); if (jersey) x.rn = 1; }
  c.fin = { ...structuredClone(p), tid: home, gone: 1 }; c.done = { y: L.year, age, home, long, rings, sc, votes, hall, jersey, rank: r.i, of: r.a.length, s, earned: r2(c.cash), side: c.side || 0 }; c.event = null; c.contractNeeded = false; c.offers = []; delete L.pl[p.id]; tidyTeam(me()); fillHoles(me(), 3); if (hall) c.hl.unshift({ y: L.year, w: 'Honors', x: `Elected to the Hall of Fame with ${votes}% of the vote` }); if (jersey) c.hl.unshift({ y: L.year, w: 'Honors', x: `${tname(home)} retire number ${p.num}` });
  v2Note(`Retired at ${age}.`); news(`${c.name} retires after ${plural(c.history.length, 'season')}.`, { big: 1 });
}
{
  const year = v2CareerYear; v2CareerYear = function () { year(); if (qc()) qbYear(); };
  // Off the field, the generic cards give way to real situations.
  const make = v2MakeEvent; v2MakeEvent = function () { const c = v2Career(); if (!c || c.done) return; if (typeof storyCard === 'function' && !c.event && opt('stories')) storyCard(); make(); };
  const card = v2EventCard; v2EventCard = function () { card(); const e = v2Career()?.event, k = document.querySelector('.v2event .moment-kicker'); if (e?.tag && k) k.textContent = e.tag; };
  const adv = v2Advance; v2Advance = function () { if (v2Career()?.done) return; if (UI.v2tab !== 'home') UI.v2tab = 'home'; adv(); };
}
