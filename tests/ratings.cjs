// Ratings: what each star is worth, that a rating is not a plain average, and that old saves move to the new scale once. Run: node tests/ratings.cjs
const fs = require('fs'), path = require('path');
globalThis.OLD = require('zlib').gunzipSync(fs.readFileSync(path.join(__dirname, 'saves', 'v210-player.json.gz'))).toString();
require('./load.cjs')(`
const want = [65, 74, 80, 88, 97];
for (const c of [false, true]) check(want.slice(0, 4).every((w, i) => ovrOf([[1, 2, 3, 4], [2, 2.5, 3.05, 3.65]][+c][i], c) === w), 'scale ' + c); check(ovrOf(4.75, false) === 97 && ovrOf(5, false) === 99, '5 stars are 97 and up');
for (let s = 1; s < 6; s++) { const a = Object.keys(C272_ORDERS).map(k => v2Overall(c272Preset({ stars: s }, k), true)); console.log(s + ' star recruit', a.join(' ')); check(s === 5 ? a.every(o => o >= 97) : a.every(o => Math.abs(o - want[s - 1]) <= 5), s + ' star recruit'); }
const qb = (arm, acc, poi, spd, agi, sta) => v2Overall({ arm, acc, poi, spd, agi, sta });
console.log('no strength', qb(7, 7, 7, 5, 5, 7), 'pocket', qb(7, 9, 9, 4, 4, 7), 'runner', qb(7, 7, 6, 10, 9, 5), 'inaccurate', qb(10, 3, 7, 7, 7, 7), 'all 10s', qb(10, 10, 10, 10, 10, 10));
check(qb(7, 9, 9, 4, 4, 7) > qb(7, 7, 7, 5, 5, 7) + 4, 'being great at the job beats being fine at everything'); check(qb(10, 3, 7, 7, 7, 7) < qb(7, 7, 7, 5, 5, 7), 'no accuracy, no rating'); check(qb(10, 10, 10, 10, 10, 10) === 99, 'perfect is 99');
for (const pos of POS) for (let i = 0; i < 60; i++) { const p = makePlayer(pos, rnd(1, 4.8), 25), was = avgAtt(p); for (const k in WEIGHT[pos]) { const q = { ...p, att: { ...p.att, [k]: p.att[k] + .5 } }; check(avgAtt(q) >= was - 1e-9, pos + ': better ' + k + ' never lowers a rating'); } }
for (const s of STYLE_LIST()) check(Math.abs(s - 1) < 1e-9, 'style weights add up to one'); function STYLE_LIST() { return Object.values(STYLE).flat().map(s => Object.values(s).reduce((a, b) => a + b, 0)); }
createLeague(0, 1, 1); const a = Object.values(L.pl).filter(p => p.tid >= 0), m = avg(a, polOverall); console.log('league average', m.toFixed(1)); check(m > 77 && m < 83, 'an average pro is about 80'); check(a.every(p => potOf(p) >= polOverall(p)), 'potential is never below the rating');
L = JSON.parse(OLD); L.career.history.unshift({ y: 2026, ovr: 87, s: {}, aw: [] }); updateLeague(); check(L.career.history[0].ovr === 88, 'an old 87 becomes 88'); updateLeague(); check(L.career.history[0].ovr === 88, 'only once'); check(polOverall(v2QB()) >= 60, 'and the quarterback has a rating');
console.log('PASS ratings');
`);
