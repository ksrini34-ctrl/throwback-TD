// Different quarterbacks become different coaches. Run: node tests/secondact-skills.cjs (a few seconds)
const run = require('./load.cjs'); globalThis.FAILS = 0;
run(`
const ok = (c, t) => { console.log((c ? '  ok    ' : '  FAIL  ') + t); if (!c) FAILS++; };
UI.opt = { ...OPT_BASE }; v2NewSetup('player'); UI.v2.atts = v2SeedBuild(v2Tier()); ACT.v2begin(); L.career.rookieSigned = true; L.phase = 'off'; L.stage = 'resign'; const base = JSON.stringify(L);
const norm = (() => { const v = Object.values(L.pl).filter(p => p.pos === 'QB' && !p.career && p.tid >= -1).map(careerOf).filter(x => x.pa > 800); return Object.fromEntries(Object.keys(SA_NUM).map(k => [k, avg(v, SA_NUM[k])])); })();
const make = (iq, d, rec = '11-6') => { // 12 seasons, 8 for team 3 and 4 for team 9; d: how far from the league average he was
  L = JSON.parse(base); const p = v2QB(), c = L.career, n = { ...norm }; for (const k in d) n[k] += d[k]; p.iq = iq; p.age = 36; p.car = [];
  for (let i = 0; i < 12; i++) { const pa = 560, pc = Math.round(pa * n.cmp); p.car.push({ y: 2014 + i, t: i < 8 ? 3 : 9, s: { gp: 17, pa, pc, py: Math.round(pc * n.ypc), ptd: 27, pin: Math.round(pa * n.int), p20s: Math.round(pa * n.p20), ra: 60, ry: Math.round(n.ryg * 17) } }); c.history.unshift({ y: 2014 + i, team: i < 8 ? 3 : 9, rec, age: 24 + i, rings: 0, s: {}, hc: { cid: 9000 + (i >> 2), n: 'Coach ' + (i >> 2), os: i > 3 && i < 8 ? 'Air Raid' : 'West Coast', off: 7, dev: 6 } }); }
  c.history.unshift({ y: L.year, team: 9, rec, age: 36, rings: 0, s: {} }); retireQB(); saStart(); saFirstPage(); return JSON.parse(JSON.stringify(cc())); };
const prec = make(7, { cmp: .035, int: -.006 }), deep = make(7, { cmp: -.03, ypc: 1.5, p20: .04, int: .004 }), runner = make(7, { ryg: 35 }), dull = make(3, { cmp: .035, int: -.006 }), loser = make(7, { cmp: .035, int: -.006 }, '4-13'); for (const [n, c] of Object.entries({ prec, deep, runner, dull, loser })) console.log(n.padEnd(7), c.qb.style, JSON.stringify(c.sk), 'reputation', c.grade);
ok(prec.qb.style === 'prec' && deep.qb.style === 'deep' && runner.qb.style === 'run', 'accurate, deep and running quarterbacks are different kinds of coach'); ok(prec.sk.teach > deep.sk.teach + .7 && deep.sk.scheme > prec.sk.scheme + .4 && runner.sk.lead > prec.sk.lead + .3, 'and each is best at something else');
ok(prec.sk.scheme > dull.sk.scheme + 1.5 && prec.sk.teach > dull.sk.teach + 1, 'football IQ matters a lot'); ok(prec.sk.lead > loser.sk.lead + 1, 'so do the teams you played for');
make(7, {}); const t = saTie(3); ok(t > saTie(9) && saTie(9) > 0 && saTie(20) === 0 && cc().mkt.offers[0].t === 3 && saLift(.3, 3) > saLift(.3, 9) && saLift(.3, 20) === .3, 'old teams are likelier to hire you, the long and winning stay most');
if (FAILS) process.exit(1); console.log('ALL PASS');
`);
