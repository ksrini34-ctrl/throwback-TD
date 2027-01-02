// Career Mode Update: the league underneath all three modes. Which optional systems are on, how players develop and age,
// what every coaching job in the league is worth each week, and the coaching market. Screens are in careers-ui.js.
// L.opt holds the choices from the setup screen. Everything here reads them through opt(), so switching a system off
// in Settings takes effect right away and older saves without L.opt get the standard set.
const OPTS = [ // what can be switched off: key, name, what you get, modes. Text can differ per mode.
  ['stories', 'Storylines', { franchise: 'Players fight for a starting job, chase records and come back to face their old team.', player: 'Rivals want your job, records come within reach and old teams show up on your schedule.', coach: 'Players fight for jobs, coaches get fired and your former assistants line up against you.' }, ['franchise', 'player', 'coach']],
  ['life', 'Off the field', { franchise: 'Handle locker room fights, reporters, podcasts and late nights.', player: 'Make choices about family, charity and endorsement deals.', coach: 'Make choices about family and how you spend the offseason.' }, ['franchise', 'player', 'coach']],
];
// The football itself is the same for everyone and is always on, in every mode and in every save.
const ALWAYS = ['dev', 'weekly', 'rel', 'legacy'];
const CORE = {
  franchise: [['Player growth', 'Every player improves, peaks and slows down at his own age.'], ['Aging and injuries', 'Age and long injuries take speed away. Skill and football IQ last longer.'], ['Goals', 'Three goals every week, and one from the owner every year.'], ['League history', 'All-time records and the greatest quarterbacks.']],
  player: [['Growth and aging', 'You improve, peak and slow down. Every rating has a limit.'], ['Weekly goals', 'Goals before each game and a grade afterward.'], ['Teammates and coaches', 'Your bond with them changes how you play together.'], ['Career legacy', 'Your place among the best quarterbacks ever.']],
  coach: [['Player development', 'Run training plans. Players improve, peak and slow down at their own age.'], ['Weekly game plan', 'Scout the opponent, pick a plan and get a grade.'], ['GM and owner', 'Keep their trust, or argue for what you want.'], ['Career legacy', 'Your record in every job and your Hall of Fame case.']],
};
const OPT_BASE = { stories: 1, life: 1, car: 1, real: 1 };
const CAR_LV = [ // keeping your job, and how games you skip are played
  ['Easy', { player: 'Once the job is yours, you never get benched. In games you skip, your team gets a boost.', coach: 'You never get fired. In games you skip, your team gets a boost.' }],
  ['Normal', { player: 'Play badly for a few weeks and you can be benched, but you get a warning first. In games you skip, your team gets a small boost.', coach: 'Fall well short of what your team should win and you can be fired. In games you skip, your team gets a small boost.' }],
  ['Hard', { player: 'You can be benched sooner and for longer. In games you skip, your team gets no help.', coach: 'You can be fired sooner, and good jobs are harder to get. In games you skip, your team gets no help.' }]];
const REAL_LV = [
  ['Easy', { franchise: 'Players improve faster and age more slowly.', player: 'You improve faster and age more slowly.', coach: 'Players improve faster and age more slowly. New jobs are a little easier to get.' }],
  ['Normal', { franchise: 'Most players improve, peak and slow down.', player: 'You improve at a normal pace and slow down in your thirties.', coach: 'Most players improve, peak and slow down.' }],
  ['Hard', { franchise: 'Players improve slowly, some stop early and age hits harder.', player: 'You improve slowly and age hits harder.', coach: 'Players improve slowly, some stop early and age hits harder. New jobs are a little harder to get.' }]];
const opt = k => ALWAYS.includes(k) || (k === 'real' && L?.mode !== 'player') ? 1 : k === 'life' && L?.mode && L.mode !== 'franchise' && v2Career() ? +!!v2Career().life : L?.opt?.[k] ?? OPT_BASE[k];
const optText = (x, mode) => typeof x === 'string' ? x : x[mode];
const r2 = v => Math.round(v * 100) / 100, zed = (a, f) => { const v = a.map(f), m = avg(v, x => x), sd = Math.sqrt(avg(v, x => (x - m) ** 2)) || 1; return v.map(x => (x - m) / sd); };

// ---- My Career: what a rookie can do on day one depends on his round ----
// The best 32 of a class average about 84 overall, the next 32 about 80, the next 32 about 78, and the rest fall away from there. What he can become
// is a separate number. The other modes keep their own draft classes.
const ROOKIE_MAX = 6, ROOKIE_RAW = [3.46, 2.92, 2.69], LEAP = [.55, .7, .85, 1];
const rookieRaw = i => { const r = Math.floor(i / 32), spread = [.023, .011, .009][r]; return r < 3 ? ROOKIE_RAW[r] + (15.5 - i % 32) * spread : Math.max(1.15, 2.54 - (i - 96) * .023); };
function setSkill(p, want) { // moves his football skills, never his speed or strength
  const ks = Object.keys(WEIGHT[p.pos]).filter(k => !ABS_ATTR[k]), up = raw(p) < want;
  for (let i = 0; i < 120 && (up ? raw(p) < want - .01 : raw(p) > want + .01); i++) for (const k of ks) p.att[k] = clamp(p.att[k] + (up ? .08 : -.08), 1, p.tcap?.[k] ?? 10);
}
function setRookies(list) {
  [...list].sort((a, b) => lgVal(b) - lgVal(a)).forEach((p, i) => { const was = raw(p); setSkill(p, rookieRaw(i) - (realPool() ? .45 + Math.min(.35, i / 300) : 0)); /* real leagues are weaker below the stars */ p.pot = clamp(Math.max(p.pot, was + .2, raw(p) + .25), raw(p), 5); if (!p.rk0) p.iq = r2(clamp(iqStart(p) - .8, 1, 6)); p.rk0 = 1; });
}
// A career started with weaker rookies: this year's rookies, the coming class and a young quarterback of yours catch up once.
function liftRookies() {
  if (L.rk2 === 2) return; L.rk2 = 2; if (L.mode !== 'player') return;
  const young = Object.values(L.pl).filter(p => p.exp === 0 && !p.career && p.rk0); setRookies(young.filter(p => p.tid === -2)); setRookies(young.filter(p => p.tid >= 0));
  const q = v2QB(), want = ROOKIE_RAW[(L.career.round || 1) - 1]; if (!L.career.collegeOrigin && q?.pk !== undefined && q.exp < 2 && !isTest(q) && !L.career.done && raw(q) < want - .25) { setSkill(q, want); q.pot = clamp(q.pot, raw(q), 5); v2Note('Extra work paid off. You are further along than people thought.'); }
}
const rookiesNow = () => { setRookies(Object.values(L.pl).filter(p => p.exp === 0 && !p.career && p.tid >= 0)); setRookies(prospects()); markStart(); };
// Those better rookies would lift the whole league by half a star in ten years, and your own rating would mean less every season.
// Once a year the veterans of a league that has climbed past its usual level give a little back, never more than an overall point and a half each.
const LEVEL = 3.08;
function levelLeague() {
  if (realPool()) return; // js/nflout.js does it there
  const a = Object.values(L.pl).filter(p => p.tid >= 0 && !p.career), up = avg(a, raw) - LEVEL; if (oneStep()) { L.lvUp = Math.max(0, up); return; } if (up <= 0) return;
  for (const p of a) if (p.exp > 0) { const cut = Math.min(.12, up * .6); setSkill(p, raw(p) - cut); p.pot = clamp(p.pot - cut, raw(p), 5); }
}
{ const plain = makeClass; makeClass = function () { plain(); if (L.mode === 'player' || L.qbPast) { if (L.phase === 'pre' && L.hist.length) levelLeague(); setRookies(prospects()); } }; }

// ---- development: body, technique and football IQ ----
const DEV_RATE = [{ up: 1.2, down: .7, iq: 1.2 }, { up: 1, down: 1, iq: 1 }, { up: .86, down: 1.2, iq: .9 }], devRate = () => DEV_RATE[opt('real')];
// The quarterback you play can go on until 45. From 38 on he falls off faster every year. Computer players are not touched by this.
const OLD_QB = 38, LAST_QB = 45;
const IQ_MID = 6.2, isTech = k => !ABS_ATTR[k];
// Where he starts out: some men see the game early, and everyone learns it by playing.
const iqStart = p => r2(clamp(2.9 + compHash('iq' + p.id) * 3 + 3.6 * (1 - Math.exp(-(p.exp || 0) / 4)), 1, 9.6));
const iqOf = p => p.rand ? 4 : p.iq ?? (p.iq = iqStart(p));
const iqWord = v => v >= 8.5 ? 'Elite' : v >= 7 ? 'Sharp' : v >= 5.3 ? 'Solid' : v >= 3.8 ? 'Learning' : 'Raw';
// Everyone peaks at his own time: about one in five is done growing early, one in six blooms late.
const bloomOf = p => { const h = compHash('bloom' + p.id); return h < .2 ? -2 : h < .45 ? -1 : h < .84 ? 0 : h < .95 ? 2 : 3; };
const growAge = p => curveOn(p) ? devCurve(p).stop + (p.pos === 'QB' ? 1 : 0) : opt('dev') ? 26 + bloomOf(p) + (p.pos === 'QB' ? 2 : 0) : 27;
const bodyPeak = p => declineAt(p) - 2, craftPeak = p => declineAt(p) + 1;
// Some years nothing moves, whatever he does. It is the same all season, so a plateau can be seen and waited out.
const stuck = p => compHash('flat' + p.id + ':' + L.year) < [.06, .12, .17][opt('real')];
const steady = p => .75 + compHash('steady' + p.id) * .5;
// The man who teaches him: a position coach for passers, backs and receivers, a coordinator for the rest.
const PC_OF = { QB: 'qb', RB: 'rb', WR: 'wr', TE: 'wr' };
const teacherOf = (t, pos) => PC_OF[pos] && t?.pc?.[PC_OF[pos]] || t?.[staffOf(pos)] || null;
const teachLift = (t, pos) => { const c = teacherOf(t, pos); return .8 + (c ? c.sk : 4.5) * .035; };
const formLift = p => p.fm === undefined ? 1 : clamp(1 + (p.fm - 5.2) * .08, .72, 1.3);
// The better he already is at something, the less each hour adds.
const lessAndLess = v => clamp(1.3 - Math.max(0, v - 4) * .115, .42, 1.3);
{
  const plainGrow = grow; grow = function (p, amt) {
    if (!opt('dev') || amt <= 0) return plainGrow(p, amt);
    for (const k of Object.keys(WEIGHT[p.pos])) trainRating(p, k, amt * (ABS_ATTR[k] ? p.age <= 24 ? .24 : .06 : 1.3 / .73 * lessAndLess(p.att[k])) * rnd(.6, 1.4));
  };
  // The quarterback you play has a personal limit for each skill. Big seasons can move it.
  const plainTrain = trainRating; trainRating = function (p, k, amount) {
    if (k === 'iq') { p.iq = r2(clamp(iqOf(p) + amount, 1, 10)); return; }
    if (amount > 0 && (opt('dev') || p.pk !== undefined) && p.tcap?.[k] !== undefined && p.att[k] + amount > p.tcap[k]) amount = Math.max(0, p.tcap[k] - p.att[k]); plainTrain(p, k, amount);
  };
  const plainWeek = weeklyDev; weeklyDev = function (p) {
    if (!opt('dev')) return plainWeek(p);
    const t = T(p.tid), R = devRate(), iq = iqOf(p), used = p.res ? .45 : 1; if (!p.inj) p.iq = r2(iq + (chance(.5) ? 1 : 0) * .03 * used * R.iq * teachLift(t, p.pos) * clamp((9.7 - iq) / 4.5, .03, 1.2));
    if (p.fm !== undefined && p.fm < 3.7 && !p.res && p.morale < 50) { const k = pick(Object.keys(WEIGHT[p.pos]).filter(isTech)); trainRating(p, k, -.02 * R.down); return; } // a man in a slump picks up bad habits
    const s = raw(p); if (p.age > growAge(p) || s >= p.pot - .03) return; const c = t?.coach;
    let r = Math.min(.66, .13 + (p.pot - s) * .37) * (c ? .75 + c.dev * .05 : .7) * teachLift(t, p.pos) * growRate(p) * drillGrow(p) * formLift(p) * steady(p) * R.up * (p.rk0 ? LEAP[p.exp] || 1 : p.pk !== undefined ? .45 : 1);
    if (p.res) r *= p.exp < 4 ? 1.1 : .75; if (p.inj) r *= .25; if (curveOn(p)) r *= curveRate(p); else if (p.age > 25) r *= .7; if (stuck(p)) r *= .12; if (p.proj === L.year) r *= 1.2;
    devGrow(p, Math.min(r / 18 * v21DevRate(p), Math.max(.002, (p.pot - s) * .25)));
  };
  const plainAge = ageYear; ageYear = function (p) {
    if (!opt('dev')) return plainAge(p); const R = devRate(), body = p.age - bodyPeak(p), craft = p.age - craftPeak(p), worn = 1 + Math.min(.6, p.wr || 0);
    for (const k in WEIGHT[p.pos]) {
      if (ABS_ATTR[k] || k === 'sta') { if (body <= 0) continue; const v = (.1 + Math.min(body, 9) * .062) * rnd(.4, 1.6) * worn * R.down * (k === 'str' ? .6 : 1) * (p.pos === 'QB' || p.pos === 'K' ? .8 : 1.15) * (p.keep === L.year ? .65 : 1); p.att[k] = clamp(p.att[k] - v, 1, 10); if (p.athCap?.[k]) p.athCap[k] = Math.max(p.att[k], p.athCap[k] - v * .8); }
      else { const late = k === 'poi' ? craft - 2 : craft; if (late > 0) { const v = (.16 + Math.min(late, 7) * .13) * rnd(.4, 1.6) * R.down; p.att[k] = clamp(p.att[k] - v, 1, 10); if (p.tcap?.[k]) p.tcap[k] = r2(Math.max(p.att[k], p.tcap[k] - v)); } }
    }
    const cliff = p.career && p.age >= OLD_QB ? (.15 + (p.age - OLD_QB) * .15) * R.down : 0; if (cliff) for (const k in WEIGHT[p.pos]) { const v = cliff * rnd(.7, 1.3); p.att[k] = clamp(p.att[k] - v, 1, 10); for (const c of [p.tcap, p.athCap]) if (c?.[k]) c[k] = r2(Math.max(p.att[k], c[k] - v)); }
    p.iq = r2(clamp(iqOf(p) + (p.age > 37 ? 0 : rnd(0, .3) * R.iq * clamp((9.7 - iqOf(p)) / 3, .03, 1)), 1, 10));
  };
  // Playing well or badly moves what he can become, on top of what growth.js already counts.
  const plainPush = pushes; pushes = function (p, g, of) { const out = plainPush(p, g, of); if (opt('dev') && p.fm !== undefined && g > 5) { const v = clamp((p.fm - 5.3) * .07, -.14, .14); if (Math.abs(v) >= .03) out.push([v > 0 ? 'he keeps playing well' : 'he had a poor season', v]); } return out; };
  const plainBack = comeBack; comeBack = function (p) {
    const out = p.inj?.t || 1, fix = p.inj?.fix; plainBack(p); if (!opt('dev') || fix || out < 5) return; p.wr = r2(Math.min(1, (p.wr || 0) + out / 60));
    if (chance((out > 11 ? .45 : .16) + Math.max(0, p.age - 28) * .03)) { const k = pick(['spd', 'agi'].filter(k => p.att[k])); if (k) { const v = rnd(.15, out > 11 ? .6 : .3); if (oneStep()) (p.gx ||= {})[k] = (p.gx[k] || 0) + v; /* in the offseason step */ else p.att[k] = clamp(p.att[k] - v, 1, 10); if (p.athCap?.[k]) p.athCap[k] = Math.max(p.att[k], p.athCap[k] - v * .6); if (inMe(p)) news(`${full(p)} has lost some ${ATTR[k].toLowerCase()} after his injury.`, { p: p.id, bad: 1 }); } }
  };
}
const phaseOf = p => isTest(p) ? 'Set by you' : !opt('dev') ? outlook(p)[0] : p.age > craftPeak(p) ? 'Declining' : p.age > bodyPeak(p) ? iqOf(p) >= 7 ? 'Veteran: mind over body' : 'Losing a step' : p.age <= growAge(p) && raw(p) < p.pot - .1 ? stuck(p) ? 'On a plateau' : 'Developing' : 'In his prime';
// Two young players per team get extra attention each year, on every team.
function pickProjects() { if (!opt('dev')) return; for (const t of L.teams) roster(t.id).filter(p => !p.career && p.age <= growAge(p) && p.pot - raw(p) > .4).sort((a, b) => b.pot - raw(b) + compHash('pj' + b.id + L.year) - a.pot + raw(a) - compHash('pj' + a.id + L.year)).slice(0, 2).forEach(p => p.proj = L.year); }

// ---- how well a job was done, given who was there to do it ----
// Each number is measured against what the lineup should produce against that defense, then put on a scale where 70 is what was
// expected and 82 is a good day. The weights were fitted to 1,100 simulated games. Rates only, so a run-heavy team is no handicap.
const onScale = (x, want, sd, n, full) => clamp(70 + (x - want) / sd * 12 * clamp(n / full, 0, 1), 5, 100);
const rawAvg = a => avg(a, p => p.rand ? 1.5 : raw(p));
// Gameplay difficulty tilts your own games, so what is expected of you tilts with it. A hard setting does not cost you your job.
const EASE = { gap: [22, 3, -14, -22, -33], pts: [10, 1.5, -4.4, -7.3, -11], thr: [.7, .4, 0, -.7, -1.1], win: [.33, .12, -.18, -.28, -.36] };
const easeOf = (k, G, i) => !L.mode || L.mode === 'franchise' ? 0 : (G.tm[i].tid === me() ? 1 : G.tm[1 - i].tid === me() ? -1 : 0) * (G.played ? dAt(EASE[k]) * .4 : EASE[k][1] * CAR_SIM[opt('car')] / .3);
const wantPct = () => clamp((T(me()).exp0 ?? .5) + (L.mode === 'player' || L.mode === 'coach' ? EASE.win[1] * CAR_SIM[opt('car')] / .3 : dAt(EASE.win)), .1, .9);
function gameEval(G, i) {
  const o = G.tm[i], d = G.tm[1 - i], b = G.box, q = o.lu.QB[0], s = b[q.id] || {}, v = k => s[k] || 0, cat = [...o.lu.WR, o.lu.TE[0]], Q = q.rand ? 1.5 : raw(q), R = rawAvg(cat), O = rawAvg(o.ol), C = d.cov - 6, U = d.rush - 6, F = d.runD - 6, drop = v('pa') + v('psk');
  const anya = drop ? (v('py') + 20 * v('ptd') - 45 * v('pin') - 6 * v('psk')) / drop : 0, wantA = .84 + .77 * Q + .56 * R + .39 * O - .66 * C - .24 * U + easeOf('thr', G, i);
  let rn = 0, ry = 0, tg = 0, yy = 0; for (const p of o.lu.RB) { const x = b[p.id] || {}; rn += x.ra || 0; ry += (x.ry || 0) + (x.rcy || 0) * .5 + 20 * (x.rtd || 0); } for (const p of cat) { const x = b[p.id] || {}; tg += x.tg || 0; yy += (x.rcy || 0) + 15 * (x.rctd || 0) - 5 * (x.drp || 0); }
  const pts = G.sc[i], wantP = 16.7 + 8.1 * offRate(o.tid) - 6.9 * defRate(d.tid) + easeOf('pts', G, i), gap = G.sc[i] - G.sc[1 - i], wantM = 16.8 * (teamRate(o.tid) - teamRate(d.tid)) + (i ? -2.9 : 2.9) + easeOf('gap', G, i), t = G.tot[i], third = t.t3 ? (t.c3 || 0) / t.t3 : .4;
  const qb = onScale(anya, wantA, 1.95, drop, 22), rb = onScale(rn ? ry / rn : 0, 3.14 + .51 * rawAvg(o.lu.RB) + .62 * O - .8 * F, 1.55, rn, 14), wr = onScale(tg ? yy / tg : 0, 4.75 + .45 * R + .56 * Q - .06 * O - .45 * C + easeOf('thr', G, i), 1.76, tg, 16), of = onScale(pts, wantP, 8.7, 1, 1), tm = onScale(gap, wantM, 13, 1, 1);
  return { qb, rb, wr, oc: of * .55 + qb * .2 + rb * .15 + clamp(70 + (third - .4) * 70, 30, 100) * .1, hc: tm * .8 + of * .2, drop, anya, wantA, third, pts, wantP, gap, wantM, out: o.lu.QB[0].rand };
}
const gradeW = n => n >= 93 ? 'A+' : n >= 86 ? 'A' : n >= 80 ? 'B+' : n >= 74 ? 'B' : n >= 67 ? 'C+' : n >= 60 ? 'C' : n >= 50 ? 'D' : 'F';
const JOBS = ['qb', 'rb', 'wr', 'oc', 'hc'];
{
  const book = bookResult; bookResult = function (g, G) {
    const real = g.h < 32 && !g.star; // the all-star game does not count. The original puts the best player's id in g.star afterwards
    if (real) {
      for (const i of [0, 1]) { const e = gameEval(G, i), t = T(G.tm[i].tid), ev = t.ev?.y === L.year ? t.ev : t.ev = { y: L.year, n: 0, qb: 0, rb: 0, wr: 0, oc: 0, hc: 0 }; ev.n++; for (const k of JOBS) ev[k] = Math.round((ev[k] + e[k]) * 10) / 10; }
      for (const id in G.box) { const p = P(id); if (p) p.fm = r2((p.fm ?? 5.2) * .82 + gameScore(p.pos, G.box[id]) * .18); }
    }
    book(g, G); if (typeof storyGame === 'function' && real) storyGame(g, G);
  };
}
const seasonEval = (t, k) => t.ev?.n ? t.ev[k] / t.ev.n : 70;

// ---- coaches are people: they keep an identity, a history and a reputation from job to job ----
const JOB_NAME = { qb: 'quarterbacks coach', rb: 'running backs coach', wr: 'receivers coach', oc: 'offensive coordinator', dc: 'defensive coordinator', hc: 'head coach' }, PCS = ['qb', 'rb', 'wr'];
const makePC = (k, q = rnd(3.5, 7.5)) => ({ fn: pick(FN), ln: pick(LN), age: ri(29, 58), sk: Math.round(clamp(q + gauss(0, .8), 2, 10) * 2) / 2, yrs: ri(1, 3) });
function known(c) { if (!c) return c; if (!c.cid) { L.cid = (L.cid || 0) + 1; c.cid = L.cid; } c.hx ||= []; c.rp ??= Math.round(clamp(38 + ((c.sk ?? (c.off + c.def) / 2) - 5) * 6 + gauss(0, 5), 15, 80)); return c; }
const seatOf = (t, k) => k === 'hc' ? t.coach : k === 'oc' || k === 'dc' ? t[k] : t.pc?.[k];
function sit(t, k, c) { if (k === 'hc') t.coach = c; else if (k === 'oc' || k === 'dc') t[k] = c; else (t.pc ||= {})[k] = c; }
const isYou = c => !!c && !!(c.you || c.player);
const cname = c => c.fn + ' ' + c.ln;
// The same man in a new job. What he was good at decides what he is good at now.
function asRole(c, k) {
  const q = c.sk ?? clamp((c.off + c.def + c.dev) / 3, 2, 10), keep = { fn: c.fn, ln: c.ln, age: c.age, cid: c.cid, hx: c.hx, rp: c.rp, mt: c.mt, yrs: 3 };
  if (k === 'hc') { const h = c.off !== undefined && c.os ? { off: c.off, def: c.def, dev: c.dev, mot: c.mot, os: c.os, ds: c.ds, tot: c.tot, hs: c.hs } : { ...makeCoach(q - .6), ...(O_SCHEME[c.sc] ? { os: c.sc } : D_SCHEME[c.sc] ? { ds: c.sc } : {}), tot: [0, 0, 0, 0], hs: [] }; return { ...h, ...keep, yrs: 4, trust: 60, w: 0, l: 0 }; }
  if (k === 'oc' || k === 'dc') return { ...makeCoord(k, q), ...(c.sc && (k === 'oc' ? O_SCHEME : D_SCHEME)[c.sc] ? { sc: c.sc } : {}), ...(k === 'oc' && c.os ? { sc: c.os } : {}), ...keep, sk: clamp(Math.round((q - (c.role && PCS.includes(c.role) ? .4 : 0)) * 2) / 2, 2, 10) };
  return { ...keep, sk: Math.round(q * 2) / 2 };
}
function staffPeople() { L.cfree ||= []; for (const t of L.teams) { t.pc ||= {}; for (const k of PCS) if (!t.pc[k]) t.pc[k] = makePC(k); for (const k of ['hc', 'oc', 'dc', ...PCS]) known(seatOf(t, k)); } while (L.cfree.length < 10) L.cfree.push(known({ ...makePC('qb', rnd(4, 7.5)), role: pick(['qb', 'rb', 'wr', 'oc', 'dc']) })); }
// End of a season: everyone gets a line in his history, and results against expectations move his name around the league.
function coachBooks() {
  const inPo = (L.seeds || []).flat();
  for (const t of L.teams) for (const k of ['hc', 'oc', 'dc', ...PCS]) {
    const c = seatOf(t, k); if (!c || isYou(c)) continue; known(c); if (c.hx[0]?.[0] === L.year) continue;
    const ev = k === 'dc' ? clamp(70 + (defRank(t.id) - 16) * -.6, 40, 92) : seasonEval(t, k), po = L.champ === t.id ? 2 : inPo.includes(t.id) ? 1 : 0;
    c.hx = [[L.year, t.id, k, t.w, t.l, po, Math.round(ev)], ...c.hx].slice(0, 9); c.rp = Math.round(clamp(c.rp * .74 + (ev - 71) * 1.1 + 7 + winPct(t) * 12 + po * 4, 5, 99));
    if (k !== 'hc') { c.sk = clamp(c.sk + (ev > 74 && chance(.35) ? .5 : ev < 66 && chance(.25) ? -.5 : 0), 2, 9.5); }
  }
}
const defRank = id => L.teams.filter(x => x.pa < T(id).pa).length + 1, offRank = id => L.teams.filter(x => x.pf > T(id).pf).length + 1;
// What the owner had a right to expect: from the roster, not from the standings.
const expectPct = id => { const r = L.teams.map(t => teamRate(t.id)), m = avg(r, x => x); return clamp(.5 + (r[id] - m) * .5, .18, .82); };
const OWNERS = [['Patient', 'Gives people time'], ['Steady', 'Judges on results against the roster'], ['Impatient', 'Wants to win this year']], ownerType = id => [1, 0, 2, 1, 1, 2, 0][Math.floor(compHash('owner' + id) * 7)];
// ---- the market: first the jobs come open, then they are filled by real people, whose old jobs come open in turn ----
function openJobs() {
  coachBooks(); L.vac = []; const keepsHead = t => t.id === me() && ((!L.mode || L.mode === 'franchise') || isYou(t.coach)), out = (t, k, why) => { const c = seatOf(t, k); if (isYou(c)) return; if (c && why !== 'retired' && c.age < 67) L.cfree.push({ ...c, role: k, yrs: 0 }); sit(t, k, null); L.vac.push({ t: t.id, k, why, was: c ? cname(c) : '' }); };
  for (const t of L.teams) {
    for (const k of ['hc', 'oc', 'dc', ...PCS]) { const c = seatOf(t, k); if (c && !isYou(c)) { c.age++; c.yrs = (c.yrs ?? 2) - 1; } }
    if (!keepsHead(t) && t.coach) {
      const c = t.coach, w = winPct(t), over = w - (t.exp0 ?? .5), odds = w >= .52 ? 0 : clamp((.48 - w) * 1.5 - over * 1.2 + (ownerType(t.id) - 1) * .12 + (t.hot ? .2 : 0) + (c.yrs <= 0 ? .2 : 0) - ((c.hx || []).filter(x => x[1] === t.id && x[2] === 'hc').length < 2 ? .22 : 0), 0, .92);
      if (c.age > 68 || (c.age > 63 && chance(.12))) { out(t, 'hc', 'retired'); news(`${cname(c)} retires as head coach of ${theT(t)} at ${c.age}.`); } else if (chance(odds)) { out(t, 'hc', 'fired'); news(`${tname(t)} ${does(t.id, 'fire')} head coach ${cname(c)} after a ${recStr(t)} season.`, { bad: t.id === me() }); } else if (c.yrs <= 0) c.yrs = 3;
    }
    delete t.hot;
    for (const k of ['oc', 'dc', ...PCS]) { const c = seatOf(t, k); if (!c) { if (!L.vac.some(v => v.t === t.id && v.k === k)) L.vac.push({ t: t.id, k, why: 'open', was: '' }); continue; } if (isYou(c)) continue; const ev = k === 'dc' ? clamp(70 - (defRank(t.id) - 16) * .6, 40, 92) : seasonEval(t, k), clean = !t.coach && chance(PCS.includes(k) ? .3 : .5); if (c.age > 67) out(t, k, 'retired'); else if (clean || chance(clamp((67 - ev) * .05 + (c.yrs <= 0 ? .2 : 0), 0, .7))) out(t, k, 'let go'); else if (c.yrs <= 0) c.yrs = 2; }
  }
}
const wantJob = (c, k) => { const from = c.role, lad = { qb: 1, rb: 1, wr: 1, oc: 2, dc: 2, hc: 3 }; return k === 'hc' ? from === 'oc' || from === 'dc' || from === 'hc' : k === 'oc' ? ['qb', 'rb', 'wr', 'oc'].includes(from) || from === 'hc' && c.off >= c.def : k === 'dc' ? from === 'dc' || from === 'hc' && c.def > c.off : lad[from] === 1 || from === 'oc' && (c.sk || 5) < 5.5; };
// Every sitting coach who would be moving up, and everyone out of work.
function candidates(k, tid) {
  const a = []; for (const t of L.teams) for (const from of k === 'hc' ? ['oc', 'dc'] : k === 'oc' ? PCS : []) { const c = seatOf(t, from); if (c && !isYou(c)) a.push({ c: { ...c, role: from }, t, from }); }
  for (const c of L.cfree) if (wantJob(c, k)) a.push({ c, t: null, from: c.role }); return a.map(x => ({ ...x, v: (x.c.sk ?? (x.c.off + x.c.def) / 2) * 5 + x.c.rp * .55 + (x.t?.id === tid ? 5 : 0) - (k === 'hc' && x.from !== 'hc' && x.c.age < 34 ? 8 : 0) + gauss(0, 7) })).sort((p, q) => q.v - p.v);
}
function fillJobs() {
  const order = { hc: 0, oc: 1, dc: 1, qb: 2, rb: 2, wr: 2 }; let n = 0; const big = [];
  while (L.vac?.length && n++ < 400) {
    L.vac.sort((a, b) => order[a.k] - order[b.k]); const v = L.vac.shift(), t = T(v.t), cur = seatOf(t, v.k); if (cur) continue;
    if (v.t === me() && ['oc', 'dc'].includes(v.k) && (!L.mode || L.mode === 'franchise')) continue; // in Franchise you hire your own coordinators
    const x = candidates(v.k, v.t)[0], old = x?.t ? seatOf(x.t, x.from) : null; let c;
    if (x && (v.k === 'hc' || x.v > 48 || chance(.5))) {
      const boss = x.t?.coach; if (boss && (x.from === 'oc' || x.from === 'dc' || PCS.includes(x.from)) && v.k === 'hc') x.c.mt = isYou(boss) || boss.player ? 'you' : boss.cid;
      c = asRole(x.c, v.k); if (x.t) { sit(x.t, x.from, null); L.vac.push({ t: x.t.id, k: x.from, why: 'promoted', was: cname(old) }); if (x.t.id === me()) lostAide(old, x.from, t, v.k); } else L.cfree.splice(L.cfree.indexOf(x.c), 1);
    } else c = v.k === 'hc' ? { ...makeCoach(rnd(4.5, 7)), tot: [0, 0, 0, 0] } : ['oc', 'dc'].includes(v.k) ? makeCoord(v.k, rnd(4.5, 7.5)) : makePC(v.k);
    sit(t, v.k, known(c)); if (v.k === 'hc') { fitCoach(t); big.push(`${T(v.t).ab}: ${cname(c)}`); news(`${tname(v.t)} ${does(v.t, 'hire')} ${cname(c)}${x ? `, ${x.t ? 'the former ' + JOB_NAME[x.from] + ' of ' + theT(x.t) : 'previously a ' + JOB_NAME[x.from]},` : ''} as head coach.`, { big: v.t === me() }); }
  }
  L.vac = []; L.cfree = L.cfree.filter(c => c.age < 67).sort((a, b) => b.rp - a.rp).slice(0, 26); for (const c of L.cfree) c.age++; staffPeople();
}
// One of your assistants got a bigger job. It counts for your coaching tree in Franchise and Coach Career.
function lostAide(c, from, to, k) {
  if (!c) return; const yours = !L.mode || L.mode === 'franchise' || L.coachCareer?.role === 'hc'; news(`${cname(c)} leaves ${theT(T(me()))} to become ${JOB_NAME[k]} of ${theT(to)}.`, { big: 1 });
  if (yours) { if (k === 'hc') L.tree.push({ n: cname(c), tid: to.id, y: L.year, cid: c.cid }); (L.aides ||= []).push({ n: cname(c), cid: c.cid, from, k, t: to.id, y: L.year }); if (L.aides.length > 30) L.aides.shift(); }
}
const findCoach = cid => { for (const t of L.teams) for (const k of ['hc', 'oc', 'dc', ...PCS]) { const c = seatOf(t, k); if (c && c.cid === cid) return { c, t, k }; } const c = (L.cfree || []).find(x => x.cid === cid); return c ? { c, t: null, k: c.role } : null; };
{
  carousel = function () { coachYear(); L.coaches = []; staffPeople(); openJobs(); if (L.mode !== 'coach') fillJobs(); permanentCoach(); };
  coordCarousel = function () {
    if (L.mode && L.mode !== 'franchise') return; coordMarket(); const t = T(me());
    for (const k of ['oc', 'dc']) { L.coords[k].forEach(known); const free = L.cfree.filter(c => c.role === k).slice(0, 3).map(c => ({ ...asRole(c, k), cid: c.cid })); L.coords[k] = [...free, ...L.coords[k]].slice(0, 6).sort((a, b) => b.sk - a.sk); if (!t[k]) news(`You need a new ${COORD[k].n.toLowerCase()}.`, { bad: 1 }); }
  };
  const hire = hireCoord; hireCoord = function (k, i) { const c = L.coords[k]?.[i], e = hire(k, i); if (!e && c) { known(T(me())[k]); L.cfree = (L.cfree || []).filter(x => x.cid !== c.cid); } return e; };
}

// ---- small things every mode reads: what a lineup gets on top of its ratings ----
// Called by side() in sim.js for every team before every game, played or simulated.
function lineupEdge(tid, lu) {
  const out = { lift: {}, lean: 0, deep: 1 }; if (allStarTeam(tid)) return out;
  if (opt('dev')) for (const pos of POS) for (const p of lu[pos]) if (!p.rand) out.lift[p.id] = clamp((iqOf(p) - IQ_MID) * .055, -.24, .22) * (pos === 'QB' || pos === 'LB' ? 1.3 : 1);
  if (L.mode === 'player' && tid === me() && typeof qbEdge === 'function') qbEdge(out, lu); if (L.mode === 'coach' && typeof planEdge === 'function') planEdge(out, tid, lu); return out;
}
// ---- records over a whole career, and the best quarterbacks there have been ----
// The league had a history before you came. Its legends are made up, once per league, and marked old.
const CREC = [['py', 'passing yards', ['QB']], ['ptd', 'touchdown passes', ['QB']], ['ry', 'rushing yards', ['RB', 'QB', 'WR']], ['rcy', 'receiving yards', ['WR', 'TE', 'RB']], ['sk', 'sacks', DEF_POS], ['int', 'interceptions', DEF_POS]], CREC0 = { py: 61200, ptd: 468, ry: 15900, rcy: 17400, sk: 178, int: 64 };
const careerOf = p => addSt([...(p.car || []).map(c => c.s), p.st || {}]);
const qbScore = (s, w) => Math.round((w + (s.py || 0) / 3200 + (s.ptd || 0) / 32 - (s.pin || 0) / 90) * 10) / 10;
function oldLegends() {
  const h = k => compHash('legend' + k + ':' + (L.seed0 ||= ri(1, 1e6))), rows = []; for (let i = 0; i < 12; i++) { const yrs = 10 + Math.floor(h('y' + i) * 8), lvl = 1 - i / 14, s = { py: Math.round(yrs * (2500 + lvl * 1250 + h('p' + i) * 350)), ptd: Math.round(yrs * (15 + lvl * 13 + h('t' + i) * 4)), pin: Math.round(yrs * (13 - lvl * 3)) }, end = 2025 - Math.floor(h('e' + i) * 30), rg = Math.floor(lvl * 3.2 * h('r' + i) + .3), mvp = Math.floor(lvl * 3.4 * h('m' + i)), as = Math.round(yrs * lvl * .7); rows.push({ n: `${FN[Math.floor(h('f' + i) * FN.length)]} ${LN[Math.floor(h('l' + i) * LN.length)]}`, y0: end - yrs + 1, y1: end, s, rg, mvp, as, ap: Math.floor(as / 3), sc: qbScore(s, mvp * 9 + Math.floor(as / 3) * 3 + as * 1.3 + rg * 2 + yrs * .5), old: 1, hall: i < 9 ? 1 : 0 }); } return rows;
}
const qbRow = p => { const s = careerOf(p); return { id: p.id, n: full(p), y0: p.dr?.y ?? L.year - p.exp, y1: L.year, s: { py: s.py || 0, ptd: s.ptd || 0, pin: s.pin || 0 }, rg: p.rg || 0, mvp: countAw(p, 'MVP'), as: p.as || 0, ap: p.ap || 0, sc: qbScore(s, hofScore(p)), on: 1, t: p.tid, you: p.career ? 1 : 0 }; };
const allQBs = () => [...(L.qbs || []), ...Object.values(L.pl).filter(p => p.pos === 'QB' && p.tid >= -1 && !p.gone && ((p.car || []).length > 1 || p.career)).map(qbRow)].sort((a, b) => b.sc - a.sc);
function recordBook() { if (L.mark) return; L.qbs = oldLegends(); L.mark = {}; for (const [k, , who] of CREC) { const top = k === 'py' || k === 'ptd' ? [...L.qbs].sort((a, b) => b.s[k] - a.s[k])[0] : null; let best = { v: top ? Math.max(top.s[k], CREC0[k] * .8 | 0) : CREC0[k], n: top ? top.n : `${pick(FN)} ${pick(LN)}`, id: 0 }; if (top) top.s[k] = best.v; for (const p of Object.values(L.pl)) if (who.includes(p.pos)) { const v = careerOf(p)[k] || 0; if (v > best.v) best = { v, n: full(p), id: p.id }; } L.mark[k] = best; } }
{ const plain = retireTo; retireTo = function (p) { if (p.pos === 'QB' && L.qbs && (p.car || []).length) { L.qbs.push({ ...qbRow(p), on: 0, t: p.tid }); L.qbs.sort((a, b) => b.sc - a.sc); if (L.qbs.length > 40) L.qbs.length = 40; } plain(p); }; }

// ---- a short biography for everyone ----
// Worked out from his id, so it never changes and takes no room in a save.
const TOWNS = 'Tupelo, MS|Valdosta, GA|Odessa, TX|Massillon, OH|Belle Glade, FL|Compton, CA|Aliquippa, PA|Mobile, AL|Gary, IN|Beaumont, TX|Rocky Mount, NC|Saginaw, MI|Shreveport, LA|Tacoma, WA|Kahuku, HI|Omaha, NE|Newark, NJ|Boise, ID|Chattanooga, TN|Tulsa, OK|Fresno, CA|Waterloo, IA|Norfolk, VA|Las Cruces, NM|Rockford, IL|Sumter, SC|Lowell, MA|Pine Bluff, AR|Erie, PA|Pueblo, CO'.split('|');
const RAISED = ['the youngest of five', 'an only child', 'raised by his grandparents', 'one of three brothers who all played', 'the son of two teachers', 'the son of a truck driver', 'the son of a high school coach', 'raised by his mother, a nurse', 'the first in his family to finish college', 'the son of a Navy mechanic', 'raised on a farm', 'the son of a barber'];
const BEFORE = ['He also ran track.', 'He pitched in high school.', 'He was a state wrestling champion.', 'He did not play football until he was 14.', 'He played three positions in high school.', 'He was a point guard first.', 'He walked on before earning a scholarship.', 'He was team captain two years running.', 'He missed a full year with an injury and came back.', 'He was overlooked by the big recruiting lists.'];
const MAJOR = ['business', 'education', 'kinesiology', 'communications', 'criminal justice', 'engineering', 'history', 'agriculture', 'sociology', 'art'], AWAY = ['Collects old arcade machines.', 'Fishes every Monday.', 'Cooks for the offensive line.', 'Plays the piano.', 'Restores trucks.', 'Reads two books a month.', 'Coaches a youth team in spring.', 'Never misses a chess puzzle.', 'Raises two rescue dogs.', 'Paints between seasons.'];
const bioBit = (p, k, a) => a[Math.floor(compHash(k + p.id) * a.length)];
function draftLabel(p) {
  if (p.realKey && p.tid !== -2) { const r = realDb()[p.realKey]; if (r?.draft) return r.draft.replace(/, pick (\d+),/, ', pick #$1 overall,'); }
  const d = p.dr;
  if (!d) return 'Exact pick not recorded';
  if (d.r > 3 && !Number.isFinite(d.n)) return 'Undrafted, ' + d.y;
  return 'Round ' + d.r + (Number.isFinite(d.n) && d.n > 0 ? ', pick #' + d.n + ' overall' : ' (exact pick not recorded)') + ', ' + d.y;
}
function bioOf(p) {
  const c = college(p), s = careerOf(p), yrs = (p.car || []).filter(x => x.y), path = []; for (const x of [...yrs.map(x => [x.y, x.t]), ...(p.tid >= 0 && p.st?.gp ? [[L.year, p.tid]] : [])]) { const l = path.at(-1); if (l && l[2] === x[1]) l[1] = x[0]; else path.push([x[0], x[0], x[1]]); }
  const text = `${full(p)} is from ${p.town || bioBit(p, 'town', TOWNS)}, ${bioBit(p, 'fam', RAISED)}. ${bioBit(p, 'was', BEFORE)} He studied ${bioBit(p, 'maj', MAJOR)} at ${c.n}.`;
  return { text, away: bioBit(p, 'away', AWAY), college: c.n, draft: draftLabel(p), path: path.filter(x => x[2] >= 0), s, hurt: (p.hi || []).filter(x => INJ[x[1]] && x[2] >= 5).map(x => `${x[0]}: ${INJ[x[1]][0]}, ${x[2]} weeks`) };
}
function bioHtml(p, row = line) {
  const b = bioOf(p), pros = p.tid === -2, hon = [countAw(p, 'MVP') && plural(countAw(p, 'MVP'), 'MVP award'), p.ap && `${p.ap} All-Pro`, p.as && plural(p.as, 'Pro Bowl'), p.rg && plural(p.rg, 'ring')].filter(Boolean);
  return `<p>${esc(b.text)}</p><p class="dim v2muted">${esc(b.away)}</p>` + row('College', esc(b.college)) + (pros ? '' : row('Draft', b.draft) + row('Stage', phaseOf(p)) + (opt('dev') ? row('Football IQ', `${iqWord(iqOf(p))} (${iqOf(p).toFixed(1)})`) : '') + row('Career', esc(seasonLine(p, b.s))) + row('Honors', hon.join(', ') || 'None yet')) + (b.path.length ? row('Teams', b.path.slice(-6).map(x => `${esc(T(x[2]).ab)} ${x[0] === x[1] ? x[0] : x[0] + '–' + String(x[1]).slice(2)}`).join(', ')) : '') + (b.hurt.length ? row('Long injuries', b.hurt.slice(0, 3).join('; ')) : '');
}

// ---- set up once per league, and once for every older save ----
function universe() {
  L.opt ||= { ...OPT_BASE }; const was = ALWAYS.filter(k => L.opt[k] === 0); for (const k of ALWAYS) delete L.opt[k];
  if (was.length) { L.fresh2 = 1; if (was.includes('dev')) { for (const p of Object.values(L.pl)) delete p.iq; L.lateDev = 1; } } // a save that had some of this switched off
  staffPeople(); recordBook(); L.st ||= []; for (const p of Object.values(L.pl)) if (p.tid >= -2) iqOf(p);
  liftRookies(); for (const t of L.teams) t.exp0 ??= r2(expectPct(t.id)); L.u2 = 1; if (L.lateDev) { delete L.lateDev; pickProjects(); const c = v2Career(); if (c) L.mode === 'coach' ? coachReady() : qbReady(); }
}
{
  const make = createLeague; createLeague = function (...a) { const r = make(...a); L.opt = { ...OPT_BASE, ...(UI.opt || {}) }; universe(); pickProjects(); return r; };
  const old = updateLeague; updateLeague = function (...a) { old(...a); const first = !L.u2; universe(); if (first) { L.fresh2 = 1; if (typeof careerSetup === 'function') careerSetup(1); } };
  const kick = kickoffSeason; kickoffSeason = function (...a) { kick(...a); staffPeople(); for (const t of L.teams) t.exp0 = r2(expectPct(t.id)); pickProjects(); if (typeof careerKick === 'function') careerKick(); };
}
