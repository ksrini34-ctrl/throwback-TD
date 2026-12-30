// Career Mode Update: Coach Career. What each job is allowed to do, long-term player plans, the weekly game plan, reviews
// that know what roster you had, the GM and the owner, the job market, and a coach's legacy.
// Everything hangs off L.coachCareer (cc). The league side of the market is in universe.js.
const cc = () => L?.mode === 'coach' ? L.coachCareer : null, isPosCoach = r => ['qb', 'rb', 'wr'].includes(r);
const SK = { teach: 'Teaching', scheme: 'Scheme', lead: 'Leadership' }, MAIN_SK = { qb: 'teach', rb: 'teach', wr: 'teach', oc: 'scheme', hc: 'lead' };
function coachReady() {
  const c = cc(); if (!c) return null; if (!c.sk) { const old = c.history.length * .25; c.sk = { teach: clamp(4.5 + old, 3, 8), scheme: clamp(4 + old, 3, 8), lead: clamp(3.6 + old, 3, 8) }; const m = MAIN_SK[c.role]; c.sk[m] = r2(Math.max(c.sk[m] + 1, 5.5)); }
  c.gm ??= 55; c.own ??= 55; c.plans ||= []; c.log ||= []; c.since ??= L.year; return c;
}
const learn = (k, n) => { const c = coachReady(); if (c) c.sk[k] = r2(clamp(c.sk[k] + n * clamp((10.5 - c.sk[k]) / 5, .1, 1.2), 1, 10)); };
{ // you hold a real seat on the staff, so nobody else can be hired into it
  const plain = v2ApplyCoach; v2ApplyCoach = function () {
    const c = coachReady(); if (!c) return plain(); const t = T(me()), had = seatOf(t, c.role); if (had && !isYou(had) && had.fn && L.cfree) L.cfree.push({ ...known({ ...had }), role: c.role, yrs: 0 }); plain();
    const who = { ...v2Identity(c.name), age: c.age, yrs: 9, you: 1, cid: c.cid ||= (L.cid = (L.cid || 0) + 1), hx: [], rp: Math.round(c.grade) };
    if (c.role === 'hc') Object.assign(t.coach, { cid: c.cid, hx: [], rp: Math.round(c.grade), off: clamp(Math.round(c.sk.scheme), 3, 9), def: clamp(Math.round((c.sk.scheme + c.sk.lead) / 2), 3, 9), dev: clamp(Math.round(c.sk.teach), 3, 9), mot: clamp(Math.round(c.sk.lead), 3, 9) });
    else if (c.role === 'oc') Object.assign(t.oc, who, { sk: clamp(Math.round(c.sk.scheme * 2) / 2, 2, 10) }); else (t.pc ||= {})[c.role] = { ...who, sk: clamp(Math.round(c.sk.teach * 2) / 2, 2, 10) };
  };
}

// ---- long-term plans: weeks of work on one thing, with a real chance that it does not take ----
const PLAN_SLOTS = { qb: 4, rb: 4, wr: 4, oc: 3, hc: 2 }, PLAN_WEEKS = 8;
const PLAN_KIND = { tech: ['Technique', 'His best route to a higher rating.'], iq: ['Film and football IQ', 'Lasts longest. Helps at any age.'], body: ['Body', 'Young players gain a little. Veterans fade more slowly.'], mind: ['Confidence', 'For a player in a slump or a low mood.'] };
const planPlayers = () => { const c = cc(); return roster(me()).filter(p => p.pos !== 'K' && (c.role === 'hc' || V2GROUPS[c.role].includes(p.pos))); };
const planAttr = p => Object.keys(WEIGHT[p.pos]).filter(k => !ABS_ATTR[k] && k !== 'sta' && p.att[k] < 9.6).sort((a, b) => WEIGHT[p.pos][b] * (11 - p.att[b]) - WEIGHT[p.pos][a] * (11 - p.att[a]))[0];
// A head coach works through his assistants, so their teaching counts as much as his leadership.
const teachQ = p => { const c = coachReady(); return .55 + (c.role === 'hc' ? (c.sk.lead + (teacherOf(T(me()), p.pos)?.sk ?? 5)) / 2 : c.role === 'oc' ? c.sk.teach * .9 : c.sk.teach) * .085; };
function planPace(p, f) { // what a week of this plan is worth for him, before luck
  const over = p.age - growAge(p), room = clamp((p.pot - raw(p)) * .9 + .25, .12, 1.3), age = f === 'iq' ? p.exp > 9 ? .6 : 1 : f === 'mind' ? 1 : over <= 0 ? 1 : over < 4 ? .6 : .32;
  return teachQ(p) * (f === 'iq' ? clamp((9.9 - iqOf(p)) / 4.5, .1, 1.1) : f === 'mind' ? .8 : f === 'body' ? p.age <= 25 ? 1 : .8 : room) * age * formLift(p) * steady(p) * (stuck(p) && f !== 'mind' ? .35 : 1) * (p.res ? p.exp < 3 ? .9 : .7 : 1);
}
const paceWord = v => v >= .95 ? ['Very good', 'good'] : v >= .6 ? ['Good', 'good'] : v >= .36 ? ['Slow', ''] : ['Unlikely to pay off', 'badc'];
// One plan per player. A quarterbacks coach has one or two men in the room, so each of them can work on two things at once.
const planRoom = (id, f) => { const a = cc().plans.filter(x => x.p === id); return a.length < (cc().role === 'qb' ? 2 : 1) && !a.some(x => x.f === f); };
function startPlan(id, f) {
  const c = coachReady(), p = P(id); if (!c || !p || !opt('dev') || !PLAN_KIND[f] || !planPlayers().includes(p) || !planRoom(id, f)) return 'He already has a plan like that.'; if (c.plans.length >= PLAN_SLOTS[c.role]) return `You can run ${PLAN_SLOTS[c.role]} plans at a time.`;
  c.plans.push({ p: id, f, k: f === 'tech' ? planAttr(p) : '', w: 0, s: 0, r0: r2(raw(p)), i0: iqOf(p) }); if (f === 'body' && p.age > growAge(p)) p.keep = L.year; return '';
}
function planWeek() {
  const c = coachReady(); if (!c || !opt('dev')) return; const done = [];
  for (const x of [...c.plans]) {
    const p = P(x.p); if (!p || p.tid !== me()) { c.plans.splice(c.plans.indexOf(x), 1); v2Note(`A development plan ended because ${p ? full(p) : 'the player'} left the team.`); continue; }
    if (p.inj && !p.inj.play) { x.out = 1; continue; } x.w++; const v = planPace(p, x.f) * rnd(.6, 1.4); x.s += v;
    if (x.f === 'tech') trainRating(p, x.k, v * .14); else if (x.f === 'iq') trainRating(p, 'iq', v * .1); else if (x.f === 'body') { if (p.age <= 25) for (const k of ['spd', 'agi', 'str']) if (p.att[k]) trainRating(p, k, v * .02); trainRating(p, 'sta', v * .08); p.cond = clamp(p.cond - 1.5, 0, 100); } else { p.morale = clamp(p.morale + v * 1.6, 0, 100); if (p.fm !== undefined && p.fm < 5.6) p.fm = r2(p.fm + v * .07); }
    if (x.w >= PLAN_WEEKS) done.push(x);
  }
  for (const x of done) endPlan(x);
}
function endPlan(x) {
  const c = cc(), p = P(x.p), avgS = x.s / PLAN_WEEKS, late = c.plans.indexOf(x); if (late >= 0) c.plans.splice(late, 1);
  const out = avgS >= .98 ? 3 : avgS >= .5 ? 2 : avgS < .3 && (p.age > craftPeak(p) || (p.fm ?? 5) < 4.2) ? 0 : 1, name = ['Went backwards', 'Leveled off', 'On track', 'Breakthrough'][out], low = x.r0 < 2.7 && out === 3;
  if (out === 3) { p.pot = clamp(p.pot + (low ? .22 : .12), 0, 5); p.morale = clamp(p.morale + 8, 0, 100); if (x.k) trainRating(p, x.k, .25); } if (out === 0) { if (x.k) trainRating(p, x.k, -.15); p.morale = clamp(p.morale - 6, 0, 100); }
  c.log.unshift({ p: p.id, n: full(p), pos: p.pos, f: x.f, y: L.year, o: out, r0: x.r0, r1: r2(raw(p)), t: me(), low: low ? 1 : 0 }); c.log = c.log.slice(0, 60); c.devN = (c.devN || 0) + (out === 3 ? low ? 3 : 2 : out === 2 ? 1 : out === 0 ? -1 : 0); c.devAll = (c.devAll || 0) + (out === 3 ? low ? 3 : 2 : out === 2 ? 1 : 0);
  learn('teach', out === 3 ? .22 : out === 2 ? .12 : .04); if (out === 3) c.trust = clamp(c.trust + 2, 0, 100); v2Note(`${full(p)}, ${PLAN_KIND[x.f][0].toLowerCase()} plan: ${name.toLowerCase()}.` + (out === 1 ? ' It may take a different approach or more time.' : ''));
}

// ---- the weekly game plan: scouting report, a recommendation, and choices that fit the job ----
// Strengths compared with the rest of the league. The report is a little off when your scheme skill is low.
const SCOUT = { pass: 'Passing game', run: 'Running game', prot: 'Pass protection', cov: 'Pass coverage', rund: 'Run defense', rush: 'Pass rush' };
function scoutAll() {
  const key = v2Clock(); if (UI.scout?.k === key && UI.scout.l === L.seed0) return UI.scout.v; const s = L.teams.map(t => { const u = lineup(t.id), q = a => rawAvg(a); return { pass: q(u.QB) * .55 + q([...u.WR, ...u.TE]) * .45, run: q(u.RB) * .5 + q([...u.OT, ...u.IOL]) * .5, prot: q(u.OT) * .55 + q(u.IOL) * .45, cov: q(u.DB) * .75 + q(u.LB) * .25, rund: q(u.DL) * .55 + q(u.LB) * .45, rush: q(u.DL) * .75 + q(u.LB) * .25 }; }), v = s.map(() => ({}));
  for (const k in SCOUT) zed(s, x => x[k]).forEach((z, i) => v[i][k] = z); UI.scout = { k: key, l: L.seed0, v }; return v;
}
const scoutTrue = id => scoutAll()[id], scoutSeen = (id, k) => scoutTrue(id)[k] + (compHash(k + id + v2Clock()) - .5) * 2.2 * (1 - (cc() ? coachReady().sk.scheme : 5) / 10);
const rankWord = z => z > 1 ? ['Elite', 'badc'] : z > .35 ? ['Strong', 'badc'] : z > -.35 ? ['Average', ''] : z > -1 ? ['Weak', 'good'] : ['Poor', 'good'];
const GP_ATK = { bal: ['Balanced', 'Nothing to prepare for, nothing given away.'], air: ['Attack deep', 'Best against weak coverage and a weak rush.'], quick: ['Quick passing', 'Best against a strong rush.'], run: ['Run at them', 'Best against a weak run defense.'] };
const GP_PERS = { std: ['Standard', 'Your normal mix.'], wide: ['Spread', 'More throws, and receivers in space.'], big: ['Heavy', 'Extra help for the line and the tight end.'] };
const GP_PROT = { std: ['Normal', 'Five block, five run routes.'], max: ['Max protect', 'The line gets help. Receivers get less room.'], free: ['Everybody out', 'More open receivers, less protection.'] };
const GP_DEF = { std: ['Play it straight', 'No special emphasis.'], run: ['Stop the run', 'Best against a strong running game.'], cov: ['Take away the pass', 'Best against a strong passing game.'], rush: ['Get to the quarterback', 'Best against a weak line.'] };
const GP_PRAC = { std: ['Normal week', ''], hard: ['Hard week', 'Sharper on Sunday, and tired legs.'], light: ['Light week', 'Fresh legs, a little less sharp.'] };
const GP_UNIT = { qb: { std: ['Fundamentals', 'A small, sure lift.'], pick: ['Attack their coverage', 'A big lift against weak coverage. It backfires against a strong one.'], rest: ['Rest the arm', 'Condition up, a little less sharp.'] }, rb: { std: ['Fundamentals', 'A small, sure lift.'], pick: ['Attack their front', 'A big lift against a weak run defense. It backfires against a strong one.'], rest: ['Rest the legs', 'Condition up, a little less sharp.'] }, wr: { std: ['Fundamentals', 'A small, sure lift.'], pick: ['Attack their corners', 'A big lift against weak coverage. It backfires against a strong one.'], rest: ['Rest the legs', 'Condition up, a little less sharp.'] } };
const gpFoe = () => { const g = myGame(); return g ? g.h === me() ? g.a : g.h : -1; };
function gamePlan() { // this week's plan, fresh every week. What you did last week is remembered, because opponents watch film too
  const c = coachReady(); if (!c) return null; if (c.gp?.key !== v2Clock()) { const last = c.gp; c.gp = { key: v2Clock(), atk: 'bal', pers: 'std', prot: 'std', feat: 0, def: 'std', prac: 'std', unit: 'std', ask: 0, own: last?.own ?? 0, seen: [last?.used || 'bal', ...(last?.seen || [])].slice(0, 3), feats: [last?.feat || 0, ...(last?.feats || [])].slice(0, 3) }; } return c.gp;
}
const atkWorth = (z, a) => a === 'air' ? -z.cov * .6 - z.rush * .4 : a === 'quick' ? -z.cov * .3 + z.rush * .5 : a === 'run' ? -z.rund * .9 : .12;
const defWorth = (z, d) => d === 'run' ? z.run * .7 : d === 'cov' ? z.pass * .7 : d === 'rush' ? -z.prot * .8 : .08;
const best = (o, f) => Object.keys(o).sort((a, b) => f(b) - f(a))[0];
function gpAdvice() {
  const id = gpFoe(); if (id < 0) return null; const z = Object.fromEntries(Object.keys(SCOUT).map(k => [k, scoutSeen(id, k)])), c = cc(), gp = gamePlan(), stale = a => gp.seen.filter(x => x === a).length >= 2 && a !== 'bal' ? .5 : 0, atk = best(GP_ATK, a => atkWorth(z, a) - stale(a)), def = best(GP_DEF, d => defWorth(z, d)), star = roster(id).filter(p => DEF_POS.includes(p.pos) && !p.res && healthy(p)).sort((a, b) => raw(b) - raw(a))[0];
  const u = lineup(me()), can = [u.RB[0], ...u.WR, u.TE[0]].filter(p => !p.rand), feat = can.sort((a, b) => raw(b) + ((b.fm ?? 5) - 5) * .12 + (b.pos === 'RB') * (atk === 'run' ? .4 : -.4) - raw(a) - ((a.fm ?? 5) - 5) * .12 - (a.pos === 'RB') * (atk === 'run' ? .4 : -.4))[0];
  return { z, atk, def, prot: z.rush > .7 ? 'max' : z.rush < -.7 ? 'free' : 'std', pers: atk === 'run' ? 'big' : atk === 'air' ? 'wide' : 'std', feat: feat?.id || 0, star, unit: (c.role === 'rb' ? -z.rund : -z.cov) > .5 ? 'pick' : 'std' };
}
// Called by side() in sim.js through lineupEdge(), for the team you coach and for the team it plays.
function planEdge(out, tid, lu) {
  const c = L.coachCareer; if (!c || c.done || !['reg', 'post'].includes(L.phase)) return; const mine = tid === me(), add = (a, v) => { for (const p of a) if (!p.rand) out.lift[p.id] = clamp((out.lift[p.id] || 0) + v, -.6, .6); }, all = POS.flatMap(k => lu[k]);
  if (mine && c.edge?.w >= 0) add(all, c.edge.v); if (!opt('weekly') || !mine) return; const gp = c.gp?.key === v2Clock() ? c.gp : null, foe = gpFoe(); if (!gp || foe < 0) return; const z = scoutTrue(foe);
  const rec = [...lu.WR, ...lu.TE], line = [...lu.OT, ...lu.IOL];
  if (isPosCoach(c.role)) { const g = c.role === 'qb' ? lu.QB : c.role === 'rb' ? lu.RB : rec, v = c.role === 'rb' ? -z.rund : -z.cov; add(g, gp.unit === 'std' ? .06 + c.sk.teach * .006 : gp.unit === 'pick' ? clamp(v * .13, -.18, .26) : -.05); if (gp.ask === 1) out.lean += c.role === 'rb' ? -.06 : .05; return; }
  // An assistant who calls the offense uses the same choices, picked by him. See hcCalls().
  const a = gp.atk, tired = gp.seen.filter(x => x === a).length >= 2 && a !== 'bal' ? .09 : 0, know = ((c.role === 'hc' && !gp.own ? T(tid).oc?.sk ?? 5 : c.sk.scheme) - 5) * .012, v = clamp(atkWorth(z, a) * .1, -.16, .2) - tired + know;
  if (a === 'air') { add([...lu.QB, ...lu.WR], v); out.lean += .05; out.deep *= 1.4; } else if (a === 'quick') { add([...lu.QB, ...rec], v); out.lean += .04; out.deep *= .62; } else if (a === 'run') { add([...lu.RB, ...line], v); out.lean -= .11; } else add([...lu.QB, ...lu.RB, ...rec], .02 + know);
  if (gp.pers === 'wide') { add(lu.WR, .07); add([...lu.TE, ...line], -.06); out.lean += .03; } if (gp.pers === 'big') { add([...lu.TE, ...line], .07); add(lu.WR, -.07); out.lean -= .04; }
  if (gp.prot === 'max') { add(line, .14); add(rec, -.08); } if (gp.prot === 'free') { add(line, -.12); add(rec, .09); }
  if (gp.feat) { const many = gp.feats.filter(x => x === gp.feat).length; for (const p of [...rec, ...lu.RB]) add([p], p.id === gp.feat ? .2 - many * .09 : -.03); }
  if (c.role === 'hc') { const d = gp.def, w = clamp(defWorth(z, d) * .13, -.14, .22); if (d === 'run') { add([...lu.DL, ...lu.LB], w); add(lu.DB, -.05); } if (d === 'cov') { add(lu.DB, w); add(lu.DL, -.05); } if (d === 'rush') { add(lu.DL, w); add(lu.DB, -.04); } add(all, (gp.prac === 'hard' ? .07 : gp.prac === 'light' ? -.04 : 0) + (c.sk.lead - 5) * .012 + (gp.own ? -.015 : 0)); }
}
// Just before kickoff: the staff fills in what you left to it, and practice takes its toll. Once per game.
function lockPlan() {
  const c = coachReady(); if (!c || !opt('weekly') || !myGame()) return; const gp = gamePlan(), a = gpAdvice(); if (gp.locked) return; gp.locked = 1;
  if (c.role === 'hc' && !gp.own) { const q = (T(me()).oc?.sk ?? 5) / 10; gp.atk = chance(.35 + q * .6) ? a.atk : pick(Object.keys(GP_ATK)); gp.pers = chance(q) ? a.pers : 'std'; gp.prot = chance(q) ? a.prot : 'std'; gp.feat = chance(q) ? a.feat : 0; }
  gp.used = gp.atk; const u = isPosCoach(c.role) ? v2Group() : roster(me()); if (gp.unit === 'rest') u.forEach(p => p.cond = clamp(p.cond + 7, 0, 100)); if (gp.prac === 'hard') u.forEach(p => p.cond = clamp(p.cond - 6, 0, 100)); if (gp.prac === 'light') u.forEach(p => p.cond = clamp(p.cond + 7, 0, 100));
}
function askForWork() { // a position coach can only ask
  const c = coachReady(), gp = gamePlan(); if (!isPosCoach(c.role) || gp.ask || gp.locked) return; const yes = chance(clamp(.2 + c.trust / 160 + ((avg(v2Group().filter(p => !p.res), p => p.fm ?? 5) || 5) - 5) * .1, .1, .9)); gp.ask = yes ? 1 : -1; return yes;
}

// ---- after a game: how the job was done, not only who won ----
const JOB_MARK = { qb: 'passing', rb: 'running', wr: 'receiving', oc: 'the offense', hc: 'the team' };
{
  const plain = v2GameRecord; v2GameRecord = function (g, G) {
    const c = coachReady(); if (!c || g.star) return plain(g, G); if (c.done) return; const keep = { grade: c.grade, trust: c.trust, bal: c.balance }; plain(g, G); if (!opt('weekly')) return;
    const i = g.h === me() ? 0 : 1, e = gameEval(G, i), won = G.sc[i] > G.sc[1 - i], foe = T(G.tm[1 - i].tid), big = G.po || isRival(g) || winPct(foe) >= .65, spread = (c.balance || 0) - (keep.bal || 0), r = c.role, n = e[r], gp = c.gp?.key === v2Clock() ? c.gp : null, z = scoutTrue(foe.id), why = [];
    const f1 = x => x.toFixed(1); if (r === 'qb' || r === 'oc') why.push([`${f1(e.anya)} net yards a throw, ${f1(e.wantA)} expected`, e.qb]); if (r === 'rb' || r === 'oc') why.push(['Yards per run for these backs against this front', e.rb]); if (r === 'wr') why.push(['Yards per target against this coverage', e.wr]);
    if (r === 'oc' || r === 'hc') why.push([`${e.pts} points, about ${Math.round(e.wantP)} expected`, clamp(70 + (e.pts - e.wantP) * 1.4, 20, 99)]); if (r === 'hc') why.push([`${e.gap > 0 ? 'Won by ' + e.gap : e.gap ? 'Lost by ' + -e.gap : 'Tied'}, ${Math.abs(e.wantM) < 1 ? 'an even matchup' : (e.wantM > 0 ? 'favored by ' : 'underdog by ') + Math.round(Math.abs(e.wantM))}`, clamp(70 + (e.gap - e.wantM) * .95, 20, 99)]);
    if (gp && !isPosCoach(r)) { const w = atkWorth(z, gp.used || gp.atk); why.push([`Plan: ${GP_ATK[gp.used || gp.atk][0].toLowerCase()}`, clamp(70 + w * 16, 40, 95)]); learn('scheme', w > .4 ? .05 : .015); } if (spread) why.push(['Play calling leaned on too few players', 40]); if (e.out) why.push(['Your quarterback was a fill-in, and that was counted', 70]);
    const move = clamp((n - 71) * .13 * (big ? 1.4 : 1) - spread, -7, 6); c.grade = clamp(keep.grade + move - (keep.grade - 62) * .035, 0, 100); c.trust = clamp(keep.trust + (won ? .8 : -.7) + (n - 70) * .05 - spread * .5, 0, 100); if (opt('rel')) c.own = clamp(c.own + (won ? .5 : -.5) * (r === 'hc' ? 1.6 : .6) + (n - 70) * .02, 0, 100);
    if (r === 'hc') learn('lead', won ? .05 : .02); c.lastEval = `${gradeW(n)} for ${JOB_MARK[r]}${big ? ' in a big game' : ''}`; c.ex = { w: weekLabel(), y: L.year, n: Math.round(n), won, sc: [G.sc[i], G.sc[1 - i]], foe: foe.id, why, big: big ? 1 : 0 }; c.bigN = (c.bigN || 0) + (big ? 1 : 0); c.bigW = (c.bigW || 0) + (big && won ? 1 : 0);
  };
  const go = v2PrepRoster; v2PrepRoster = function () { go(); if (cc()) lockPlan(); };
  const week = v2AfterWeek; v2AfterWeek = function (phase, w) { const c = coachReady(); if (c && !c.done && (phase === 'reg' || phase === 'post')) { if (phase === 'reg') planWeek(); if (c.edge && --c.edge.w < 0) delete c.edge; } week(phase, w); };
}

// ---- the review at the end of a season ----
const unitRaw = () => { const c = cc(); return c.role === 'hc' ? teamRate(me()) : avg(v2Group().filter(p => !p.res), raw); };
function seasonVerdict() {
  const c = coachReady(), t = T(me()), y = L.year; if (c.verdict?.y === y) return c.verdict; const n = Math.round(seasonEval(t, c.role)), last = c.history.find(h => h.y === y - 1 && h.team === t.id && h.role === c.role), up = last?.ev ? n - last.ev : 0, want = Math.round(wantPct() * 17), gap = t.w - want, dev = c.devN || 0, po = (L.seeds || []).flat().includes(t.id), missed = sum(planPlayers(), p => p.inj ? 1 : 0), txt = [];
  let s = 60 + (n - 71) * (isPosCoach(c.role) ? 2.6 : c.role === 'oc' ? 2.4 : 1.7) + gap * (c.role === 'hc' ? 3.4 : c.role === 'oc' ? 1 : .5) + clamp(up, -10, 10) * .5 + clamp(dev, -4, 8) * (isPosCoach(c.role) ? 2 : 1.1) + (L.champ === t.id ? 14 : po && gap > 0 ? 4 : 0);
  txt.push(`${n >= 74 ? 'Better than' : n >= 68 ? 'About what' : 'Worse than'} this roster should do (${n}, 70 is expected).`, `${t.w} wins. The roster looked like ${want}.`); if (last?.ev) txt.push(up > 2 ? `Up ${up} on last season.` : up < -2 ? `Down ${-up} on last season.` : 'Level with last season.'); if (opt('dev')) txt.push(dev > 3 ? 'Your players developed well.' : dev < 0 ? 'Some of your players went backwards.' : 'Player development was steady.'); if (missed > 3) { s += 3; txt.push('Injuries were taken into account.'); }
  if (opt('rel')) { s += (c.gm - 50) * .08 + (c.own - 50) * (c.role === 'hc' ? .2 : .06); if (c.goal?.y === y) { const met = t.w >= c.goal.w; s += met ? 6 * c.goal.x : -8 * c.goal.x; c.own = clamp(c.own + (met ? 10 : -10) * c.goal.x, 0, 100); txt.push(`${met ? 'You met' : 'You missed'} the owner's target of ${c.goal.w} wins.`); } }
  if (c.since === y && c.role === 'hc' && want < 7) { s += 4; txt.push('The owner knows you took over a weak roster.'); } return c.verdict = { y, n, s: Math.round(clamp(s, 5, 99)), want, w: t.w, dev, txt };
}
function jobSafety() { // 0 to 100, shown all season
  const c = coachReady(), t = T(me()), k = c.role, ev = seasonEval(t, k), played = t.w + t.l + t.t, gap = played ? (winPct(t) - wantPct()) * 17 : 0; if (!opt('car')) return 100;
  return Math.round(clamp(62 + ((ev - 71) * (isPosCoach(k) ? 2.6 : k === 'oc' ? 2.4 : 1.7) + gap * (k === 'hc' ? 3 : .7)) * clamp(played / 8, .2, 1) + (c.trust - 55) * .2 + (opt('rel') ? (c.own - 50) * .15 + (c.gm - 50) * .06 : 0) - (opt('car') === 2 ? 8 : 0) - (c.warn ? 6 : 0), 2, 98));
}
const safeWord = v => v >= 75 ? ['Safe', 'good'] : v >= 52 ? ['Steady', ''] : v >= 36 ? ['Under pressure', 'flag'] : ['Hot seat', 'badc'];

// ---- GM and owner: people with their own plans ----
const gmOf = id => { const h = k => compHash(k + id); return { n: `${FN[Math.floor(h('gmf') * FN.length)]} ${LN[Math.floor(h('gml') * LN.length)]}`, k: v21GmId(id), style: v21GmName(id) }; }, teamOwner = id => ({ n: `${FN[Math.floor(compHash('ofn' + id) * FN.length)]} ${LN[Math.floor(compHash('oln' + id) * LN.length)]}`, t: OWNERS[ownerType(id)] });
const sway = (x = 0) => { const c = coachReady(); return clamp({ qb: .12, rb: .12, wr: .12, oc: .24, hc: .36 }[c.role] + (c.gm - 50) * .005 + (c.trust - 50) * .003 + (c.grade - 60) * .003 + x, .05, .85); };
const ask3 = (yes, fight, up, h, ...a) => [[yes, 'Relationship with the GM improves', 'do', [h, 0, ...a]], [fight, `About ${Math.round(sway() * 100)}% to change his mind`, 'do', [h, 1, ...a]], ...(cc().role === 'hc' || cc().role === 'oc' ? [[up, 'Better odds. The GM will remember it', 'do', [h, 2, ...a]]] : [])];
// Each looks for a real situation on the roster and returns a card, or nothing.
const GM_TALK = [
  () => { const p = planPlayers().filter(p => !p.career && p.con?.yrs === 1 && L.phase === 'reg' && raw(p) >= 2.9 && !p.gmx && !p.res).sort((a, b) => raw(b) - raw(a))[0]; if (!p || L.week < 6) return; const old = p.age >= DECLINE[p.pos] - 2; p.gmx = L.year; return { t: `${full(p)} is in the last year of his deal`, b: `${gmOf(me()).n} would let him go after the season: ${old ? 'he does not pay for age' : `${money(market(p))} a year is more than he wants to spend on a ${p.pos}`}. You coach him every day.`, o: ask3('Agree with the GM', 'Argue for a new deal', 'Take it to the owner', 'keep', p.id) }; },
  () => { const y = planPlayers().filter(p => p.exp <= 2 && p.res && healthy(p) && p.pot - raw(p) > .7).sort((a, b) => b.pot - a.pot)[0], v = y && planPlayers().filter(p => p.pos === y.pos && !p.res && !p.career && p.age >= 28 && raw(p) > raw(y)).sort((a, b) => raw(a) - raw(b))[0]; if (!v || L.week < 4 || L.week > 13) return; return { t: `The GM wants to see ${nm(y)}`, b: `${gmOf(me()).n} thinks ${full(y)} should be on the field ahead of ${full(v)}, who is ${v.age} and still the better player today.`, o: ask3(`Play ${nm(y)} more`, `Stay with ${nm(v)}`, 'Ask the owner to back you', 'young', y.id, v.id) }; },
  () => { if (L.week < 12 || cc().want?.y === L.year) return; const need = needsBoard2(), mine = need[0], his = need.slice(1, 5)[v21GmId(me()) % Math.max(1, Math.min(4, need.length - 1))]; if (!mine || !his || mine === his) return; return { t: 'The first draft board of the winter', b: `${gmOf(me()).n} is leaning toward a ${his} early in the draft. Your film says ${mine} is the weakest spot on the team.`, o: ask3(`Support a ${his}`, `Make the case for a ${mine}`, 'Bring the owner your film', 'draft', his, mine) }; },
  () => { if (L.week < 5 || L.week > 11 || !['oc', 'hc'].includes(cc().role) || leanOf(me()) > 0) return; const p = planPlayers().filter(p => p.age >= 28 && !p.res && healthy(p) && raw(p) >= 3.1 && p.pos !== 'QB').sort((a, b) => b.con.sal - a.con.sal)[0], to = p && L.teams.filter(t => t.id !== me() && winPct(t) > .5 && capRoom(t.id) > p.con.sal + 1).sort((a, b) => needAt(b.id, p.pos) - needAt(a.id, p.pos))[0], k = to && L.picks.find(k => k.own === to.id && k.y === L.year + 1 && k.r === (raw(p) >= 3.8 ? 2 : 3)); if (!k) return; return { t: `An offer for ${full(p)}`, b: `${tname(to.id)} would send a round ${k.r} pick for him. ${gmOf(me()).n} wants to take it. You would lose a starter for the rest of the season.`, o: ask3('Let the trade happen', 'Ask to keep him', 'Take it to the owner', 'trade', p.id, to.id, k.id) }; },
];
const needsBoard2 = () => POS.filter(p => p !== 'K').map(pos => { const a = roster(me()).filter(p => p.pos === pos).sort((a, b) => raw(b) - raw(a)).slice(0, LIMIT[pos]); return [pos, avg(a, raw) - (avg(a, p => p.age) > 29 ? .3 : 0)]; }).sort((a, b) => a[1] - b[1]).map(x => x[0]);
const TALK = { // every answer: k 0 agree with the GM, 1 argue, 2 go over his head
  won(k) { const c = coachReady(); if (!k) { c.gm = clamp(c.gm + 6, 0, 100); return 0; } const ok = chance(sway(k === 2 ? .1 + (c.own - 50) * .006 : 0)); c.gm = clamp(c.gm - (k === 2 ? 11 : ok ? 2 : 4), 0, 100); if (k === 2) c.own = clamp(c.own + (ok ? 2 : -5), 0, 100); if (ok) learn('lead', .1); return ok ? 1 : 0; },
  keep(k, id) { const p = P(id), ok = TALK.won(k); if (!p) return ''; if (ok && capRoom(me()) >= market(p) - p.con.sal) { p.con.yrs += 2; p.con.sal = Math.round(Math.max(p.con.sal, market(p)) * 10) / 10; p.morale = clamp(p.morale + 12, 0, 100); return `${full(p)} signs a two-year extension. He knows who fought for him.`; } p.morale = clamp(p.morale - (k ? 3 : 8), 0, 100); return ok ? 'The GM agreed, but there is no cap room for it.' : k ? 'The GM heard you out and kept his plan.' : `${nm(p)} finds out there will be no new deal.`; },
  young(k, y, v) { const a = P(y), b = P(v), stay = TALK.won(k); if (!a || !b) return ''; if (stay) { b.morale = clamp(b.morale + 6, 0, 100); return `${nm(b)} keeps his job. You own the result.`; } for (const x of Object.keys(WEIGHT[a.pos])) trainRating(a, x, ABS_ATTR[x] ? 0 : .12); trainRating(a, 'iq', .3); a.morale = clamp(a.morale + 10, 0, 100); b.morale = clamp(b.morale - 10, 0, 100); coachReady().edge = { v: -.05, w: 3 }; return `${nm(a)} plays more and learns fast. The team is a little less sharp for three weeks.`; },
  draft(k, his, mine) { const c = coachReady(), ok = TALK.won(k); c.want = { y: L.year, pos: ok ? mine : his }; return ok ? `The GM moves ${mine} to the top of the list.` : `The GM will look at ${his} first.`; },
  trade(k, id, to, pk) { const p = P(id), stay = TALK.won(k); if (!p || p.tid !== me() || !stay && noTrade(p)) return 'The offer is gone.'; if (stay) { p.morale = clamp(p.morale + 5, 0, 100); return `${nm(p)} stays.`; } const was = L.auto; L.auto = 1; doTrade(to, [id], [pk]); L.auto = was; tidyTeam(me()); fillHoles(me(), 5); return `${full(p)} is traded to ${theT(T(to))}.`; },
  goal(x) { const c = coachReady(), t = T(me()), w = Math.round(wantPct() * 17); c.goal = { y: L.year, w: clamp(w + [-1, 1, 3][x], 2, 14), x: [.7, 1, 1.5][x] }; c.own = clamp(c.own + [-7, 2, 8][x], 0, 100); return `The target is ${c.goal.w} wins.`; },
};
{
  const plain = v2Effect; v2Effect = function (k, n) { if (k !== 'do') return plain(k, n); const [f, ...a] = n, say = (TALK[f] || QTALK[f])?.(...a); if (say) { UI.say = say; v2Note(say); } };
  const make = v2MakeEvent; v2MakeEvent = function () {
    const c = coachReady(); if (!c || !opt('rel') || c.done) return make(); if (c.event || L.phase !== 'reg' || c.gmKey === v2Clock()) return; const every = { qb: 7, rb: 7, wr: 7, oc: 5, hc: 4 }[c.role];
    if (L.week > 3 && L.week % every === 0) { c.gmKey = v2Clock(); const from = (c.gmN || 0) % GM_TALK.length; for (let i = 0; i < GM_TALK.length; i++) { const e = GM_TALK[(from + i) % GM_TALK.length](); if (e) { c.gmN = from + i + 1; c.event = { ...e, tag: 'GENERAL MANAGER' }; return; } } } make();
  };
  const need = needAt; needAt = function (tid, pos) { const w = L.coachCareer?.want; return need(tid, pos) + (L.mode === 'coach' && w && tid === me() && w.y === L.year && w.pos === pos ? .8 : 0); };
}

// ---- the market, from your side of the table ----
const ROLE_LV = { qb: 1, rb: 1, wr: 1, oc: 2, hc: 3 }, INTERVIEWS = [4, 3, 2];
// A season on the job teaches you something by itself, more when it went well. Plans, game plans and the offseason come on top.
const YEAR_SK = { pos: { teach: .3, scheme: .22, lead: .16 }, oc: { scheme: .32, lead: .34, teach: .1 }, hc: { lead: .2, scheme: .16, teach: .1 } };
function coachYearSkills(v) { const c = coachReady(), q = clamp((v.s - 35) / 35, .3, 1.5); for (const [k, n] of Object.entries(YEAR_SK[isPosCoach(c.role) ? 'pos' : c.role])) learn(k, n * q); }
// Teams that promote look at the last three reviews: good years in a row open the next door.
function trackRecord() { const c = cc(), a = c.history.slice(0, 3).filter(h => h.s !== undefined && ROLE_LV[h.role] >= ROLE_LV[c.role]); return a.length < 2 ? 0 : clamp((avg(a, h => h.s) - 58) * .8, 0, 16) * a.length / 3; }
function myCase(k) { // what you bring to this job, on the same scale as the men you are up against
  const c = coachReady(), v = c.verdict, s = k === 'hc' ? c.sk.lead * .6 + c.sk.scheme * .4 : k === 'oc' ? c.sk.scheme * .7 + c.sk.teach * .3 : c.sk.teach, now = ROLE_LV[c.role], step = ROLE_LV[k] - now, yrs = c.history.length;
  return s * 5 + c.grade * .55 + ((v?.s ?? 60) - 60) * .35 + Math.min(yrs, 12) * .5 - (step > 1 ? 34 : step > 0 ? 7 : 0) - (step > 0 ? Math.max(0, (k === 'hc' ? 6 : 3) - yrs) * (k === 'hc' ? 3.2 : 3) : 0) + (step < 0 ? 9 : 0) + (k === 'hc' && c.history.some(h => h.role === 'hc') ? 5 : 0) - (c.fired ? 9 : 0) + (step === 1 ? trackRecord() : 0) + [5, 0, -3][opt('car')] + [2, 0, -2][opt('real')];
}
function openMarket() {
  const c = coachReady(), v = seasonVerdict(), t = T(me()), car = opt('car'), first = c.history.filter(h => h.team === me() && h.role === c.role).length < 2, bar = [0, 44, 50][car] - (first ? 7 : 0) + (ownerType(me()) - 1) * (c.role === 'hc' ? 4 : 0), newBoss = c.role !== 'hc' && !t.coach; let gone = '';
  if (car && v.s < bar && (c.warn || v.s < bar - 14)) gone = c.role === 'hc' ? `${teamOwner(me()).n} makes a change after ${t.w} wins.` : 'The team will not bring you back.'; else if (car && newBoss && chance(clamp((car === 2 ? .5 : .32) - (v.s - 60) * .012, .03, .8))) gone = 'The head coach is out, and the next one will bring his own staff.'; c.warn = !gone && v.s < bar + 5 && car ? 1 : 0; c.fired = gone ? 1 : 0; if (gone) { c.grade = clamp(c.grade - (c.role === 'hc' ? 9 : 5), 0, 100); (c.firings ||= []).push({ y: L.year, t: me(), role: c.role }); }
  const out = c.contractYears <= 0, keep = !gone && (!out || v.s >= [0, 48, 54][car]);
  const jobs = L.vac.filter(x => V2ROLES[x.k] && !(x.t === me() && x.k === c.role)).map(x => { const top = candidates(x.k, x.t)[0]?.v ?? 45, d = myCase(x.k) + (x.t === me() ? 6 : 0) - top; return { t: x.t, k: x.k, why: x.why, p: r2(clamp(1 / (1 + Math.exp(-(d + 1) / 7)), .01, .95)) }; }).filter(x => ROLE_LV[x.k] >= ROLE_LV[c.role] - 1 || gone).sort((a, b) => ROLE_LV[b.k] - ROLE_LV[a.k] || b.p - a.p);
  c.mkt = { y: L.year, gone, keep: keep ? 1 : 0, out: out ? 1 : 0, left: INTERVIEWS[car], jobs, offers: [] };
  // The best fits call you first. That does not use up an interview.
  for (const j of jobs.filter(j => j.p > .72).slice(0, 2)) if (chance(.6)) { j.st = 1; c.mkt.offers.push({ t: j.t, role: j.k, yrs: j.k === 'hc' ? 4 : 3, label: 'They called you' }); }
  if (keep) c.mkt.offers.unshift({ t: me(), role: c.role, yrs: out ? 3 : c.contractYears, label: out ? 'New contract with your team' : `Stay, ${yrsT(c.contractYears)} left` }); if (!keep) floorJob(); c.jobNeeded = true; c.jobOffers = c.mkt.offers; v2Note(gone || (c.warn ? 'You were told that next season has to be better.' : `Season review: ${v.s} of 100.`)); if (gone) news(`${c.name} is out as ${V2ROLES[c.role].toLowerCase()} of ${theT(t)}.`, { bad: 1, big: 1 });
}
// There is always somebody who needs a coach. It may be a step down and only a one-year deal.
function floorJob() {
  const c = cc(), low = c.role === 'hc' ? 'oc' : c.role === 'oc' ? pick(PCS) : c.role, has = L.vac.filter(x => x.t !== me() && (x.k === low || PCS.includes(x.k) && V2ROLES[x.k])).sort((a, b) => (b.k === low) - (a.k === low) || winPct(T(a.t)) - winPct(T(b.t)))[0]; let j = has;
  if (!j) { const t = [...L.teams].filter(t => t.id !== me()).sort((a, b) => winPct(a) - winPct(b))[0], k = PCS.includes(low) ? low : 'qb', was = seatOf(t, k); if (was) L.cfree.push({ ...was, role: k, yrs: 0 }); sit(t, k, null); L.vac.push(j = { t: t.id, k, why: 'let go', was: was ? cname(was) : '' }); }
  c.mkt.offers.push({ t: j.t, role: j.k, yrs: 1, label: 'One year to prove yourself' });
}
// One question per interview, about what this team cares about. Reading the team well is worth more than ambition.
const PITCH = [['Develop the young players', 0], ['Win with what is here', 2], ['Build a system and stick to it', 1]];
const wantsPitch = id => { const t = T(id), young = avg(roster(id), p => p.age) < 26.2, r = teamRate(id) - avg(L.teams, x => teamRate(x.id)); return r > .15 ? 2 : young || r < -.15 ? 0 : 1; };
function interview(i, a) {
  const c = coachReady(), m = c.mkt, j = m?.jobs[i]; if (!j || j.st || m.left < 1) return ''; m.left--; const fit = PITCH[a][1] === wantsPitch(j.t), p = clamp(j.p + (fit ? .16 : -.1), .02, .96); j.st = chance(p) ? 1 : -1; learn('lead', .05);
  if (j.st > 0) m.offers.push({ t: j.t, role: j.k, yrs: j.k === 'hc' ? 4 : 3, label: ROLE_LV[j.k] > ROLE_LV[c.role] ? 'Promotion' : 'New team' }); return j.st > 0 ? `${tname(j.t)} offer you the job.` : `${tname(j.t)} go another way${fit ? '. The answer landed, but someone else had more behind him' : '. They wanted to hear something else'}.`;
}
function takeJob(i) {
  const c = coachReady(), o = c.mkt?.offers[i]; if (!o || !c.jobNeeded) return; const was = me(), role = c.role, t = T(was), same = o.t === was && o.role === role;
  if (role === 'hc' && t.coach?.player) c.hcStats = { tot: [...(t.coach.tot || [0, 0, 0, 0])], hs: [...(t.coach.hs || [])] }; if (!same) { if (isYou(seatOf(t, role))) sit(t, role, null); if (!L.vac.some(v => v.t === was && v.k === role)) L.vac.push({ t: was, k: role, why: c.mkt.gone ? 'fired' : 'left', was: c.name }); }
  L.vac = L.vac.filter(v => !(v.t === o.t && v.k === o.role)); L.me = o.t; c.role = o.role; c.contractYears = o.yrs; c.jobNeeded = false; c.jobOffers = []; if (!same) { c.since = L.year + 1; c.trust = 58; if (o.t !== was) { c.gm = 52; c.own = 54; c.plans = []; } c.plans = c.plans.filter(x => planPlayers().some(p => p.id === x.p)); if (role !== o.role) c.grade = clamp(c.grade * .7 + 20, 35, 90); }
  if (c.role === 'hc' && !T(me()).coach) T(me()).coach = { ...makeCoach(5), tot: [0, 0, 0, 0] }; v2ApplyCoach(); if (!same) news(`${tname(o.t)} ${does(o.t, 'hire')} ${c.name} as ${V2ROLES[o.role].toLowerCase()}.`, { big: 1 }); v2Note(`${o.label}: ${V2ROLES[o.role]}, ${tname(o.t)}, ${yrsT(o.yrs)}.`); c.fired = 0; c.devN = 0; delete c.mkt;
  if (c.role === 'hc' && !L.auto && L.vac.some(v => v.t === me())) { c.staff = 1; staffPool(); } else fillJobs();
}
// A head coach picks his own coordinators and position coaches.
function staffPool() { const c = cc(); c.pool = {}; for (const v of L.vac.filter(v => v.t === me())) { const a = candidates(v.k, me()).filter(x => v.k === 'oc' || v.k === 'dc' || !x.t).slice(0, 3); c.pool[v.k] = a.map(x => ({ cid: x.c.cid, n: cname(x.c), age: x.c.age, sk: x.c.sk ?? Math.round((x.c.off + x.c.def) / 2), rp: x.c.rp, from: x.t ? `${JOB_NAME[x.from]}, ${x.t.ab}` : `Last a ${JOB_NAME[x.from] || 'coach'}` })); } }
function hireStaff(k, i) {
  const c = cc(), x = c.pool?.[k]?.[i], f = x && findCoach(x.cid); if (!f) return; const n = asRole({ ...f.c, role: f.k }, k); if (f.t) { if (f.t.id === me() || !isYou(seatOf(f.t, f.k))) { sit(f.t, f.k, null); L.vac.push({ t: f.t.id, k: f.k, why: 'promoted', was: x.n }); } } else L.cfree.splice(L.cfree.indexOf(f.c), 1);
  sit(T(me()), k, known(n)); L.vac = L.vac.filter(v => !(v.t === me() && v.k === k)); delete c.pool[k]; v2Note(`You hired ${x.n} as ${JOB_NAME[k]}.`); if (f.t?.id === me()) staffPool(); if (!L.vac.some(v => v.t === me())) staffDone();
}
function staffDone() { const c = cc(); delete c.staff; delete c.pool; fillJobs(); }
function fireAide(k) { const t = T(me()), c = seatOf(t, k), x = cc(); if (x.role !== 'hc' || !c || isYou(c) || !L.vac || L.stage !== 'resign' || L.phase !== 'off') return; L.cfree.push({ ...c, role: k, yrs: 0 }); sit(t, k, null); L.vac.push({ t: me(), k, why: 'let go', was: cname(c) }); x.staff = 1; staffPool(); }
{
  const offers = v2CoachOffers; v2CoachOffers = function () { if (!L.vac || !L.cfree) return offers(); openMarket(); if (L.auto) autoJob(); };
  const accept = v2AcceptJob; v2AcceptJob = function (i) { if (!cc()?.mkt) return accept(i); takeJob(i); closeModal(); save(); render(); };
  const year = v2CareerYear; v2CareerYear = function () { const c = coachReady(); if (!c) return year(); const v = seasonVerdict(), had = c.history.length; year(); if (c.history.length > had) Object.assign(c.history[0], { ev: v.n, s: v.s, w: T(me()).w, l: T(me()).l, po: (L.seeds || []).flat().includes(me()) ? 1 : 0, coy: c.role === 'hc' && L.aw?.x?.coach?.tid === me() ? 1 : 0 }), coachYearSkills(v); coachHall(); };
  const market = v2RunMarket; v2RunMarket = function () { const c = cc(); if (c?.staff) staffDone(); market(); };
}
{ // a save made when an expired contract could leave you with no offer at all gets one now
  const up = updateLeague; updateLeague = function () { up.apply(this, arguments); const c = cc(); if (c?.jobNeeded && c.mkt && !c.mkt.offers.length && L.vac) { floorJob(); c.jobOffers = c.mkt.offers; } };
}
function autoJob() { const c = cc(), a = c.mkt.offers; let b = 0; a.forEach((o, i) => { if (ROLE_LV[o.role] > ROLE_LV[a[b].role]) b = i; }); takeJob(b); }

// ---- a coach's place in history ----
// A career spent teaching one position can get there too: development counts on its own.
function coachBook() {
  const c = coachReady(), h = c.history, by = {}; for (const x of h) { const b = by[x.role] ||= { y: 0, w: 0, l: 0, ti: 0, po: 0, ev: 0 }; b.y++; const [w, l] = x.rec.split('-').map(Number); b.w += w; b.l += l; b.ti += x.champ ? 1 : 0; b.po += x.po ? 1 : 0; b.ev += x.ev ?? 70; }
  const ti = h.filter(x => x.champ).length, coy = h.filter(x => x.coy).length, hw = by.hc?.w || 0, great = c.log.filter(x => x.o === 3).length, found = c.log.filter(x => x.low).length, tree = (L.aides || []).filter(x => x.k === 'hc').length, well = sum(h, x => Math.max(0, (x.ev ?? 70) - 71) * (isPosCoach(x.role) ? 1.1 : .9)), sc = Math.round(sum(h, x => ({ hc: 1.6, oc: 1.2 }[x.role] || 1)) + (by.hc?.ti || 0) * 14 + (ti - (by.hc?.ti || 0)) * 7 + hw * .16 + coy * 6 + (c.devAll || 0) * .5 + well + tree * 4);
  return { by, ti, coy, great, found, tree, sc, bar: 170 };
}
function coachHall() { const c = cc(), b = coachBook(); if (b.sc >= b.bar && !c.elig) { c.elig = L.year; v2Note('Your body of work is now Hall of Fame caliber.'); } return b; }
const canRetire = () => { const c = cc(); return c && !c.done && L.phase === 'off' && (c.age >= 50 || c.history.length >= 12); };
function retireCoach() {
  const c = coachReady(), t = T(me()), b = coachBook(); if (c.done) return; if (isYou(seatOf(t, c.role))) { sit(t, c.role, null); (L.vac ||= []).push({ t: me(), k: c.role, why: 'retired', was: c.name }); } if (L.phase === 'off') fillJobs(); c.jobNeeded = false; delete c.mkt; c.event = null;
  c.done = { y: L.year, age: c.age, role: c.role, t: me(), hall: b.sc >= b.bar ? 1 : 0, sc: b.sc }; v2Note(`Retired at ${c.age}${c.done.hall ? ' and was elected to the Hall of Fame' : ''}.`); news(`${c.name} retires from coaching after ${plural(c.history.length, 'season')}.`, { big: 1 });
}
