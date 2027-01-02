// Who wins what. Fifty voters fill in ranked ballots, the way the real awards are decided, and the points add up to a winner.
// Every man is measured against the other starters at his position that year, so a great season has to be great for its time.
// Then the voters weigh the rest: categories he led, records he broke, games missed, who won last year and, a little, his team's record.
const VOTERS = 50, BALLOT = { MVP: [10, 5, 3, 2, 1] }, BALLOT3 = [5, 3, 1];
const AWARDS = [ // k: the key kept in L.aw, n: the name on screen, art: its trophy. In the order the show hands them out.
  { k: 'Blocker', n: 'Protector of the Year', art: 'block', s: 'Protector' }, { k: 'Comeback player', n: 'Comeback player of the year', art: 'back', s: 'Comeback' },
  { k: 'Defensive rookie', n: 'Defensive rookie of the year', art: 'rookd', s: 'Rookie, def.' }, { k: 'Offensive rookie', n: 'Offensive rookie of the year', art: 'rook', s: 'Rookie, off.' },
  { k: 'General manager', n: 'General manager of the year', art: 'phone', s: 'Best GM' }, { k: 'Coach', n: 'Coach of the year', art: 'headset', s: 'Coach' }, { k: 'Defensive player', n: 'Defensive player of the year', art: 'def', s: 'Best defense' },
  { k: 'Offensive player', n: 'Offensive player of the year', art: 'off', s: 'Best offense' }, { k: 'MVP', n: 'Most valuable player', art: 'mvp', s: 'MVP' }];
const awardOf = k => AWARDS.find(a => a.k === k || a.n === k || (a.k === 'Blocker' && /^(blocker|protector) of the year$/i.test(k))) || { k, n: k, art: 'mvp', s: k };
const played = t => t.w + t.l + t.t;

// ---- what a season was worth ----
// Not the same as impact(): voters care about sacks, picks and touchdowns more than about a pile of tackles.
function seasonWorth(p, s = p.st) {
  const v = k => s[k] || 0;
  switch (p.pos) {
    case 'QB': return impact(p, s) + (passerRate(s) - 90) * .09 * Math.min(17, v('gp'));
    case 'RB': case 'WR': case 'TE': return (v('ry') + v('rcy')) * .1 + (v('rtd') + v('rctd')) * 6 + v('rc') * .25 - v('fum') * 3 - v('drp') * .7;
    case 'DL': return v('sk') * 6 + v('tfl') * 1.5 + v('prs') * .5 + v('tk') * .35 + v('ff') * 4 + v('int') * 8 + v('pbu') * 2 + v('dtd') * 8;
    case 'LB': return v('tk') * .55 + v('sk') * 6 + v('tfl') * 1.5 + v('prs') * .5 + v('int') * 8 + v('pbu') * 1.8 + v('ff') * 4 + v('dtd') * 8 - v('mtk') * .4 + coverSaved('LB', s) * .06;
    case 'DB': return v('int') * 7 + v('pbu') * 2 + v('tk') * .3 + v('ff') * 4 + v('sk') * 5 + v('dtd') * 8 - v('mtk') * .4 + coverSaved('DB', s) * .08;
    default: return impact(p, s);
  }
}
// Context: passing numbers piled up by a team that hardly ran count for less. passLean: 0 for a team that throws about as often as the league does,
// up to 1 for one that throws far more. It takes up to MVP_LEAN off the MVP case of its quarterback and receivers (tight ends are graded with receivers).
const MVP_LEAN = .25;
function passLeans() {
  const t = {}; for (const p of Object.values(L.pl)) { const s = p.st; if (!s || p.tid === undefined) continue; const x = t[p.tid] || (t[p.tid] = { pa: 0, ra: 0 }); if (p.pos === 'QB') x.pa += s.pa || 0; else if (p.pos === 'RB') x.ra += s.ra || 0; }
  const all = Object.values(t), mid = sum(all, x => x.pa) / Math.max(1, sum(all, x => x.pa + x.ra));
  return Object.fromEntries(Object.entries(t).map(([id, x]) => [id, x.pa + x.ra < 100 ? 0 : clamp((x.pa / (x.pa + x.ra) - mid - .02) / .1, 0, 1)]));
}
// How far above the average starter the best man at each position usually is. Dividing by it puts every position on one scale: 1 is a normal league leader.
const BEST = { QB: 2.15, RB: 2.7, TE: 2.5, WR: 2.75, OT: 2.35, IOL: 2.45, DL: 3.3, LB: 2.85, DB: 3.05, K: 2 };
const LEADS = [['py', 'passing yards', ['QB']], ['ptd', 'touchdown passes', ['QB']], ['ry', 'rushing yards', ['RB', 'QB', 'WR']], ['rtd', 'rushing touchdowns', ['RB', 'QB', 'WR']], ['rcy', 'receiving yards', ['WR', 'TE', 'RB']], ['rctd', 'touchdown catches', ['WR', 'TE', 'RB']], ['sk', 'sacks', DEF_POS], ['int', 'interceptions', DEF_POS], ['tk', 'tackles', DEF_POS]];
// The season leaders shown on the awards pages, kept with every finished season.
const LEADERS = [['py', 'Passing yards'], ['ptd', 'Passing TD'], ['ry', 'Rushing yards'], ['rtd', 'Rushing TD'], ['rcy', 'Receiving yards'], ['rctd', 'Receiving TD'], ['rc', 'Catches'], ['sk', 'Sacks'], ['int', 'Interceptions'], ['tk', 'Tackles']];
const leadersOf = (k, n = 3) => Object.values(L.pl).filter(p => p.tid >= -1 && p.st?.[k] > 0 && !recSkip(p, k)).sort((a, b) => b.st[k] - a.st[k]).slice(0, n);
const REC0 = { py: 5200, ptd: 40, ry: 1900, rtd: 20, rcy: 1900, rctd: 15, sk: 25, int: 10, tk: 195 }; // a first-season record has to beat these to count for anything
const andList = a => a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' and ' + a.at(-1);
const plural = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`;

// The facts everyone votes on. Works at any point of the season, so the race page and the show use the same numbers.
function voteRoom() {
  const all = Object.values(L.pl).filter(p => p.tid >= 0 && p.st.gp > 0), F = {}, need = p => played(T(p.tid)) * .55, reg = all.filter(p => p.st.gp >= need(p)), norm = {};
  for (const pos of POS) { const a = reg.filter(p => p.pos === pos).map(p => seasonWorth(p)), m = avg(a, x => x), sd = Math.sqrt(avg(a, x => (x - m) ** 2)) || 1; norm[pos] = [m, sd]; }
  const seeds = [0, 1].map(c => standings(c).seeds), lead = {}; for (const [k, , who] of LEADS) { const m = Math.max(1, ...all.filter(p => who.includes(p.pos)).map(p => p.st[k] || 0)); lead[k] = m; }
  const rater = reg.filter(p => p.pos === 'QB').sort((a, b) => passerRate(b.st) - passerRate(a.st))[0], late = L.week > 17 || L.phase !== 'reg', lean = passLeans();
  for (const p of all) {
    const t = T(p.tid), [m, sd] = norm[p.pos], sd1 = seeds[t.conf].indexOf(t), miss = Math.max(0, played(t) - p.st.gp), won = (p.aw || []).filter(a => +a.slice(0, 4) === L.year - 1);
    const led = LEADS.filter(([k, , who]) => who.includes(p.pos) && p.st[k] === lead[k]), rec = late ? LEADS.filter(([k, , who]) => who.includes(p.pos) && (p.st[k] || 0) > Math.max(REC0[k], L.recs[k]?.v || 0) && p.st[k] === lead[k]) : [];
    F[p.id] = { p, t, z: (seasonWorth(p) - m) / sd, d: (seasonWorth(p) - m) / sd / BEST[p.pos], win: (winPct(t) - .5) * 2, seed: sd1, miss, led, rec, rate: p === rater, lean: ['QB', 'WR', 'TE'].includes(p.pos) ? lean[p.tid] || 0 : 0, won, ok: p.st.gp >= need(p) }; F[p.id].v = mvpWorth(F[p.id], norm);
  }
  for (const pos of POS) Object.values(F).filter(f => f.p.pos === pos && f.ok).sort((a, b) => b.d - a.d).forEach((f, i) => f.rank = i + 1); return { F, seeds };
}
const seedTalk = s => s === 0 ? 'the top seed' : s < 4 ? 'a division title' : s < 7 ? 'a playoff spot' : '';
// How many games he lost to injury the season before. Seasons from before this was counted are read from his games played.
function lastYearOut(p) {
  if (p.lo?.y === L.year - 1) return p.lo.n; if (p.exp < 2 || L.mg < L.year) return 0; const a = p.car.filter(c => c.y), l = a.at(-1), full2 = c => c && c.s.gp >= 12;
  return !l ? 0 : l.y === L.year - 1 ? full2(a.at(-2)) && l.s.gp <= 9 ? 17 - l.s.gp : 0 : l.y === L.year - 2 && full2(l) ? 17 : 0;
}
// MVP. What he did is measured against a normal best season at his position (MVP_TOP), then positions are weighed: quarterbacks first,
// then running backs, then defensive linemen, then everybody else alike. Only a season well above the usual best makes up for that.
// The team's record is a tiebreaker: 13-4 against 9-8 is worth less than a tenth of a great season. Check: node tests/mvp.cjs
const MVP_TOP = { QB: .98, RB: 1, DL: .9, WR: 1.08, DB: 1.05, LB: .97, TE: 1.08 }, MVP_POS = { QB: 0, RB: .09, DL: .22, WR: .31, DB: .31, LB: .31, TE: .31 };
// The same for real-player leagues with the long-run balance (balance.js), measured over 60 seasons there: backs pile up more, passers a little less.
const MVP_LONG = { QB: .95, RB: 1.28, DL: .94, WR: 1.08, DB: 1.05, LB: 1.05, TE: 1.08 }, mvpTop = pos => (L?.lp && L.realRoster && !L.college ? MVP_LONG : MVP_TOP)[pos];
// A tight end is measured against the receivers, on the same scale: fewer catches, yards and touchdowns can't beat more just because few tight ends get that many.
const mvpWorth = (f, n) => f.p.pos === 'TE' ? (seasonWorth(f.p) - n.WR[0]) / n.WR[1] / BEST.WR : f.d;
// Each award: who can win it, and his case in three parts. d: what he did, w: what his team did, s: the story around him.
const CASE = {
  MVP: f => f.p.pos in MVP_POS && { d: f.v / mvpTop(f.p.pos) * 1.2 - MVP_POS[f.p.pos] - MVP_LEAN * f.lean, w: f.win * .2 + (f.win < 0 ? -.1 : 0) + (f.seed === 0 ? .03 : 0), s: f.led.length * .05 + (f.rate ? .05 : 0) + f.rec.length * .1 - f.miss * .03 - (f.won.some(a => a.endsWith('MVP')) ? .05 : 0) },
  'Offensive player': (f, A) => ['QB', 'RB', 'WR', 'TE'].includes(f.p.pos) && { d: f.v * 1.15 * (f.p.pos === 'RB' ? MVP_TOP.RB / mvpTop('RB') * 1.08 : 1) - (f.p.pos === 'QB' ? .3 : 0), w: f.win * .1, s: f.led.length * .08 + f.rec.length * .15 - f.miss * .03 - (A.MVP === f.p.id && f.p.pos === 'QB' ? .22 : 0) },
  'Defensive player': (f, A) => DEF_POS.includes(f.p.pos) && { d: f.d * 1.15 + (f.p.pos === 'DL' ? .04 : -.03), w: f.win * .14, s: f.led.filter(l => l[0] !== 'tk').length * .09 + f.rec.length * .15 - f.miss * .03 - (f.won.some(a => a.includes('Defensive player')) ? .05 : 0) + (A.MVP === f.p.id ? .5 : 0) },
  'Offensive rookie': f => f.p.exp === 0 && ['QB', 'RB', 'WR', 'TE'].includes(f.p.pos) && { d: f.v + (f.p.pos === 'QB' ? .32 : 0), w: f.win * .1, s: f.led.length * .1 - f.miss * .025 },
  'Defensive rookie': f => f.p.exp === 0 && DEF_POS.includes(f.p.pos) && { d: f.d * 1.1, w: f.win * .08, s: f.led.length * .1 - f.miss * .025 },
  'Comeback player': f => { const n = f.out ?? (f.out = lastYearOut(f.p)); return n >= 6 && f.p.pos !== 'K' && f.d > .12 && { d: f.d * .9 + (f.p.pos === 'QB' ? .22 : ['OT', 'IOL'].includes(f.p.pos) ? -.1 : 0), w: f.win * .12, s: Math.min(17, n) * .02 + Math.min(4, stars(f.p)) * .03 - f.miss * .03 }; },
  Blocker: f => ['OT', 'IOL'].includes(f.p.pos) && f.p.st.pbs >= Math.max(80, 15 * played(f.t)) && { d: f.d * .55 + (1 - (f.p.st.pra || 0) / f.p.st.pbs) * 2.0 - (f.p.st.ska || 0) / f.p.st.pbs * 18 + (f.p.st.pan || 0) / Math.max(1, f.p.st.rbs || 0) * 1.5, w: f.win * .10, s: -f.miss * .06 },
};
// Fifty people, each with his own taste. The same voter always leans the same way: some follow the numbers, some follow the standings.
const hash01 = (a, b, c = 0) => { let x = Math.imul((a + 1) * 2654435761 ^ (b + 7) * 40503, 1597334677) ^ Math.imul(c + 11, 374761393); x ^= x >>> 15; x = Math.imul(x, 2246822519); x ^= x >>> 13; return (x >>> 0) / 4294967296; };
const LEAN = Array.from({ length: VOTERS }, (_, i) => ({ d: .8 + .4 * hash01(i, 1), w: .55 + .9 * hash01(i, 2), s: .4 + 1.2 * hash01(i, 3), conf: i % 2 }));
// c: the candidates, each { id, conf, d, w, s }. salt changes how voters feel on the day. Returns them by points, with first-place votes.
function vote(k, c, salt) {
  const pts = BALLOT[k] || BALLOT3, a = c.sort((x, y) => y.d + y.w + y.s - (x.d + x.w + x.s)).slice(0, 12).map(x => ({ ...x, pts: 0, fv: 0 })), bell = (i, x) => hash01(i, x.id, salt) + hash01(i, x.id, salt + 1) + hash01(i, x.id, salt + 2) - 1.5;
  for (const x of a) x.buzz = bell(999, x) * .07; // what everyone was talking about in the last week
  LEAN.forEach((v, i) => { const b = a.map(x => [x.d * v.d + x.w * v.w + x.s * v.s + x.buzz + (x.conf === v.conf ? .02 : 0) + bell(i, x) * .28, x]).sort((x, y) => y[0] - x[0]); pts.forEach((n, j) => { if (b[j]) { b[j][1].pts += n; if (!j) b[j][1].fv++; } }); });
  return a.sort((x, y) => y.pts - x.pts || y.fv - x.fv || y.d + y.w + y.s - (x.d + x.w + x.s));
}
// The best coaching job: more wins than the roster should give, a better year than the last one, and a winning team in the end.
function coachCases(R) {
  const rate = L.teams.map(t => teamRate(t.id)), m = avg(rate, x => x);
  return L.teams.filter(t => t.coach && winPct(t) > .5).map(t => { const n = played(t), exp = clamp(.5 + (rate[t.id] - m) * .45, .15, .85), over = winPct(t) - exp, up = winPct(t) - clamp(t.lp ?? .5, 0, 1), sd = R.seeds[t.conf].indexOf(t); return { id: 5000 + t.id, tid: t.id, conf: t.conf, over: Math.round(over * n), up: t.lp === undefined ? 0 : Math.round(up * n), d: over * 1.7, w: (winPct(t) - .5) * 1.5 + (sd === 0 ? .14 : sd < 4 ? .07 : sd > 6 ? -.35 : 0), s: t.lp === undefined ? 0 : clamp(up, -.2, .5) * .7 }; });
}
// Every award, voted on. The same voters all year (salt), so the race moves only when somebody plays and the final vote follows from the ladder.
function runVotes(salt = L.year, R = voteRoom()) {
  const out = {}, A = {};
  for (const k of ['MVP', 'Offensive player', 'Defensive player', 'Offensive rookie', 'Defensive rookie', 'Comeback player', 'Blocker']) {
    const c = []; for (const id in R.F) { const f = R.F[id], x = (f.ok || k.endsWith('rookie') && f.p.st.gp >= played(f.t) * .4) && CASE[k](f, A); if (x) c.push({ id: f.p.id, conf: f.t.conf, ...x }); }
    out[k] = vote(k, c, salt); if (out[k][0]) A[k] = out[k][0].id;
  }
  out.Coach = vote('Coach', coachCases(R), salt); if (typeof gmCases === 'function') out['General manager'] = vote('General manager', gmCases(R), salt); return { out, R };
}

// ---- the MVP ladder ----
// Everybody in the race, best first: the men the voters named, then the rest by the same case. In college it is the Heisman race.
function ladderOrder(v = L.college ? null : runVotes()) {
  if (L.college) { const s = c270Heisman(), a = Object.values(L.pl).filter(p => p.pos in MVP_POS && p.st?.gp > 0).map(p => ({ id: p.id, pts: Math.round(s(p)), raw: s(p) })).sort((x, y) => y.raw - x.raw); return { a, R: null }; }
  const a = v.out.MVP, seen = new Set(a.map(x => x.id)), rest = []; for (const f of Object.values(v.R.F)) { const x = f.ok && !seen.has(f.p.id) && CASE.MVP(f); if (x) rest.push({ id: f.p.id, pts: 0, fv: 0, ...x }); }
  return { a: [...a, ...rest.sort((x, y) => y.d + y.w + y.s - (x.d + x.w + x.s))], R: v.R };
}
// Kept once a week, so the ladder can say who moved up. L.lad: { y, w: the week, a: the order after it, b: the order a week earlier }.
function ladderKeep(v) { const o = ladderOrder(v).a.slice(0, 40).map(x => x.id), k = L.lad; L.lad = { y: L.year, w: L.week, a: o, b: k?.y === L.year ? k.a : [] }; }

// ---- telling the story ----
const statTiles = (p, s = p.st) => { const f = k => (s[k] || 0).toLocaleString('en-US'); return { QB: [[f('py'), 'Pass yd'], [f('ptd'), 'Pass TD'], [f('pin'), 'Picks']], RB: [[f('ry'), 'Rush yd'], [f('rtd'), 'Rush TD'], [f('rctd'), 'Rec TD']], WR: [[f('rcy'), 'Rec yd'], [f('rc'), 'Catches'], [f('rctd'), 'Rec TD']], TE: [[f('rcy'), 'Rec yd'], [f('rc'), 'Catches'], [f('rctd'), 'Rec TD']], DL: [[f('sk'), 'Sacks'], [f('tfl'), 'For loss'], [f('tk'), 'Tackles']], LB: [[f('tk'), 'Tackles'], [f('sk'), 'Sacks'], [f('int'), 'Picks']], DB: [[f('int'), 'Picks'], [f('pbu'), 'Breakups'], [f('tk'), 'Tackles']], K: [[f('fgm'), 'Field goals'], [f('fgl'), 'Longest'], [f('p20'), 'Punts in 20']] }[p.pos] || [[f('ska'), 'Sacks allowed'], [s.pbs ? (100 - (s.pra || 0) / s.pbs * 100).toFixed(1) + '%' : '—', 'Pass win'], [f('pan'), 'Pancakes']]; };
const GROUP = { QB: ['quarterback', 'quarterbacks'], RB: ['running back', 'running backs'], TE: ['tight end', 'tight ends'], WR: ['receiver', 'receivers'], OT: ['tackle', 'tackles'], IOL: ['guard or center', 'guards and centers'], DL: ['defensive lineman', 'defensive linemen'], LB: ['linebacker', 'linebackers'], DB: ['defensive back', 'defensive backs'], K: ['kicker', 'kickers'] }, ORD = ['', '', 'Second', 'Third', 'Fourth', 'Fifth', 'Sixth', 'Seventh', 'Eighth', 'Ninth', 'Tenth'];
// Why he is in the running, the strongest reason first.
function reasons(k, f) {
  const a = [], p = f.p; if (k === 'Comeback player') a.push(f.out >= 17 ? 'Missed all of last season' : `Missed ${f.out} games last season`);
  if (f.rec.length) a.push(`Set the league record for ${andList(f.rec.map(l => l[1]))}`); const led = f.led.filter(l => !f.rec.includes(l)); if (led.length) a.push(`Led the league in ${andList(led.slice(0, 2).map(l => l[1]))}`); else if (f.rate) a.push('Had the best passer rating in the league');
  if (k.startsWith('Defensive') && ['LB', 'DB'].includes(p.pos) && p.st.tga >= 30 && p.st.tda !== undefined && coverRate(p.st) < 70) a.push(`Allowed a ${coverRate(p.st).toFixed(1)} passer rating in coverage`);
  if (k.endsWith('rookie') && p.dr) a.push(p.dr.r > 3 && !p.dr.n ? 'Was never drafted' : p.dr.r === 1 ? 'First-round pick' : p.dr.r === 2 ? 'Second-round pick' : 'Round '+p.dr.r+' pick');
  if (k === 'Blocker') a.push(f.p.st.ska ? `Gave up ${plural(p.st.ska, 'sack')} on ${p.st.pbs} pass plays` : `No sacks allowed on ${p.st.pbs} pass plays`);
  const s = seedTalk(f.seed); if (s && ['MVP', 'Offensive player', 'Defensive player'].includes(k)) a.push(`${recStr(f.t)} and ${s}`); if (f.miss > 2) a.push(`Did it in ${p.st.gp} games`); if (f.won.some(x => x.slice(5).startsWith(k))) a.push('Won it last year too');
  if (a.length < 2 && f.rank && f.rank < 11 && !led.length && !f.rec.length) a.push(f.rank === 1 ? `The best season of any ${GROUP[p.pos][0]}` : `${ORD[f.rank] || f.rank + 'th'}-best season among all ${GROUP[p.pos][1]}`); if (!a.length) a.push(`${recStr(f.t)} with ${theT(f.t)}`); return a.slice(0, 2);
}
function coachReasons(c) { const t = T(c.tid), a = [], s = seedTalk(standings(t.conf).seeds.indexOf(t)); if (c.up >= 3) a.push(`${plural(c.up, 'more win')} than last year`); if (c.over >= 2) a.push(`${plural(c.over, 'more win')} than his roster should give`); if (s || !a.length) a.push(`${recStr(t)}${s ? ' and ' + s : ''}`); return a.slice(0, 2); }
function nominee(k, x, R) {
  if (x.gm) return gmNominee(x);
  if (k === 'Coach') { const t = T(x.tid), c = t.coach; return { c: { ...c }, n: c.player ? 'You' : `${c.fn} ${c.ln}`, tid: t.id, l: `${t.ab}, ${recStr(t)}`, st: [[t.w, 'Wins'], [t.l, 'Losses'], [t.pf - t.pa > 0 ? '+' + (t.pf - t.pa) : t.pf - t.pa, 'Points']], why: coachReasons(x), pts: x.pts, fv: x.fv }; }
  const f = R.F[x.id], p = f.p; return { id: p.id, n: full(p), pos: p.pos, tid: p.tid, l: seasonLine(p), st: statTiles(p), why: reasons(k, f), pts: x.pts, fv: x.fv };
}

// The first and second All-Pro teams as they stand. must: the ids voted best, they are on the first team.
function proTeams(F, must = []) {
  const merit = p => { const f = F[p.id]; return f ? f.d + f.win * .06 + f.led.length * .05 + f.rec.length * .05 - f.miss * .03 - (f.ok ? 0 : 9) : -99; }, rank = Object.values(F).filter(f => f.ok).map(f => f.p).sort((a, b) => (must.includes(b.id) ? 9 - must.indexOf(b.id) : 0) - (must.includes(a.id) ? 9 - must.indexOf(a.id) : 0) || merit(b) - merit(a)), teams = [{}, {}];
  for (const pos of POS) { const slots = pos === 'DL' || pos === 'DB' ? NAT[pos].map(k => [k, 2]) : [['', LIMIT[pos]]], got = [[], []]; for (const [sp, n] of slots) { const a = rank.filter(p => p.pos === pos && (!sp || p.spot === sp)); got[0].push(...a.slice(0, n)); got[1].push(...a.slice(n, n * 2)); } teams.forEach((t, i) => t[pos] = got[i]); }
  return { merit, teams };
}

// ---- the end of the regular season ----
// L.aw keeps the winners for the history. x holds what is not one player's trophy: the second All-Pro team and the coach.
function awards() {
  const { out, R } = runVotes(), A = {}, F = R.F, show = [];
  for (const { k, n } of AWARDS) { const a = out[k]; if (!a?.length) continue; if (k !== 'Coach' && k !== 'General manager') { const p = P(a[0].id); A[k] = { n: full(p), pos: p.pos, spot: p.spot, t: T(p.tid).ab, id: p.id, tid: p.tid }; } show.push({ k: n, nom: a.slice(0, 5).map(x => nominee(k, x, R)), w: 0 }); }
  const order = {}; for (const k of ['MVP', 'Offensive player', 'Defensive player', 'Offensive rookie', 'Defensive rookie', 'Comeback player', 'Blocker']) if (A[k]) order[k] = A[k]; // the biggest one leads the history
  // All-Pro: the best seasons, wins count a little. Anyone voted best on offense, best on defense, best blocker or MVP is on the first team.
  const { merit, teams: picks } = proTeams(F, ['MVP', 'Offensive player', 'Defensive player', 'Blocker'].map(k => A[k]?.id));
  const teams = picks.map((t, i) => Object.fromEntries(POS.map(pos => [pos, t[pos].map(p => { const k = i ? 'ap2' : 'ap'; p[k] = (p[k] || 0) + 1; return { n: full(p), t: T(p.tid).ab, id: p.id }; })])));
  const co = out.Coach[0]; order.pro = teams[0]; order.x = { pro2: teams[1], ...(co ? { coach: { n: T(co.tid).coach.player ? "You" : `${T(co.tid).coach.fn} ${T(co.tid).coach.ln}`, t: T(co.tid).ab, tid: co.tid } } : {}) }; L.aw = order;
  const gm = out['General manager']?.[0]; if (gm) { order.x.gm = { n: gmNominee(gm).n, t: T(gm.tid).ab, tid: gm.tid }; if (gm.tid === me() && runsTeam()) L.rep = clamp(L.rep + 5, 0, 100); }
  for (const f of Object.values(F)) if (f.ok && f.d > 0) f.p.cw = Math.round(((f.p.cw || 0) + f.d) * 100) / 100; for (const f of Object.values(F)) { const a = f.p.tms || (f.p.tms = []); if (!a.includes(f.p.tid)) a.push(f.p.tid); } if (typeof rookieTeam === 'function') order.x.rk = rookieTeam(F, merit);
  for (const k in A) { const p = P(A[k].id); (p.aw || (p.aw = [])).push(L.year + ' ' + (k === 'MVP' ? k : k === 'Blocker' ? 'Protector of the Year' : k + ' of the year')); if (inMe(p)) p.morale = clamp(p.morale + 6, 0, 100); }
  for (const p of Object.values(L.pl)) { if (p.mg >= 5) p.lo = { y: L.year, n: Math.min(17, p.mg, 17 - (p.st.gp || 0)) }; else if (p.lo && p.lo.y < L.year) delete p.lo; delete p.mg; } // remembered for next year's comeback award
  L.night = { y: L.year, i: -1, v: 2, list: show }; for (const a of show) { const w = a.nom[0], o = [...a.nom]; shuffle(o); a.w = o.indexOf(w); a.nom = o; } if (typeof hallVote === 'function') L.night.hall = hallVote(); pickStars(merit);
  if (A.MVP) { const [a, b] = out.MVP, m = b ? a.pts - b.pts : 99; L.night.np = A.MVP.id; L.night.news = `${A.MVP.n} (${A.MVP.t}) is named MVP${a.fv === VOTERS ? ' by a unanimous vote' : m <= 40 && b ? `, ${plural(m, 'point')} ahead of ${full(P(b.id))}` : ''}.`; if (L.auto) { news(L.night.news, { p: A.MVP.id }); hallNews(); } }
  const all = Object.values(L.pl).filter(p => p.tid >= 0 && p.st.gp > 0); for (const k of ['py', 'ptd', 'ry', 'rtd', 'rcy', 'rc', 'rctd', 'sk', 'int', 'tk']) { const b = all.reduce((x, y) => (y.st[k] || 0) > (x?.st[k] || 0) ? y : x, null); if (b && b.st[k] > (L.recs[k]?.v || 0)) L.recs[k] = { v: b.st[k], n: full(b), t: T(b.tid).ab, y: L.year }; }
}
// Called every week of the season: games lost to injury are counted, and the MVP race makes the news now and then.
function awardsWeek() {
  L.mg ??= L.week < 2 ? L.year : L.year + 1; // the first season with every injury counted
  for (const p of Object.values(L.pl)) if (p.tid >= 0 && p.inj && !p.inj.play && !p.inj.fresh) p.mg = (p.mg || 0) + 1;
  const { out, R } = runVotes(); ladderKeep({ out, R }); if (L.week !== 9 && L.week !== 13 && L.week !== 16) return; const [a, b] = out.MVP; if (!b) return; const f = R.F[a.id], p = f.p, q = P(b.id), gap = a.pts - b.pts;
  news(`MVP race: ${full(p)} (${f.t.ab}) ${gap > 220 ? 'is running away with it' : gap < 60 ? `and ${full(q)} (${T(q.tid).ab}) are neck and neck` : `leads ${full(q)} (${T(q.tid).ab})`} after Week ${L.week}.`, { p: p.id });
}
