// My Career: asking for a trade. Run: node tests/qbtrade.cjs [part]   (parts: ask, move, hurt, real, spread, seasons)
const fs = require('fs'), src = fs.readFileSync(__dirname + '/careers.cjs', 'utf8').split('\n').slice(5, 11).join('\n');
globalThis.FAILS = 0; globalThis.PARTS = process.argv[2] ? [process.argv[2]] : ['ask', 'move', 'hurt', 'real', 'spread', 'seasons'];
require('./load.cjs')(src + `
const fresh = (o = {}, v = {}, wk = 4) => { start('player', { tier: 'great', ...v }, { stories: 0, life: 0, ...o }); clear(); let n = 0; while ((L.phase !== 'reg' || L.week < wk) && n++ < 30) { clear(); ACT.v2advance(); } clear(); v2PrepRoster(); UI.qcv = 'trade'; };
const legal = t => POS.every(k => activeN(t, k) >= LIMIT[k]) && capUsed(t) <= CAP + 8, force = f => { const h = compHash; compHash = x => String(x).startsWith('qt:') ? f : h(x); return () => compHash = h; };
const T_ = {
  ask() {
    fresh(); const c = qc(), p = v2QB(); p.inj = null; v2ProtectQB(); c.tr = 60; const m = qtMarket(); ok(m.length > 0, 'clubs that need him: ' + m.length); ok(m.every(d => d.t !== me() && tradeEval(d.t, [p.id], d.give).ratio >= 1 && !tradeProblem(d.t, [p.id], d.give)), 'every offer is one both sides can make');
    const html = v2ContractsPage(); ok(html.includes('Trade request') && html.includes('qtask|0') && !/undefined|NaN/.test(html), 'it is on the Contract page'); const o = qtOdds().o; c.bench = 3; ok(qtOdds().o > o + .1 || o > .9, 'easier from the bench'); c.bench = 0; const e = p.exp; p.exp = 0; const a = qtOdds().o; p.exp = 3; ok(qtOdds().o >= a, 'harder for a man they just drafted'); p.exp = e;
    let undo = force(.99); ok(qtAsk(0) === 0 && qtReq().st === 'no' && c.tr === 57, 'they can say no, for 3 trust'); ok(qtAsk(0) === false, 'and you cannot ask again right away'); ok(v2ContractsPage().includes('Go public'), 'going public is offered'); undo(); undo = force(0); const b = c.brand; ok(qtAsk(1) === 1 && qtReq().st === 'open' && c.brand < b && c.tr < 50, 'going public works and costs'); undo(); ok(me() === p.tid, 'you have not moved yet'); ok(v2ContractsPage().includes('Take the request back'), 'the page shows the search');
    c.event = null; c.treq.k = ''; L.week = 13; qtLook(); ok(!c.treq && c.notes[0].s.includes('deadline'), 'the deadline ends it'); ok(v2ContractsPage().includes('deadline has passed'), 'and the page says so');
    fresh(); v2QB().nt = clockNow() + 5; ok(!qtMarket().length && v2ContractsPage().includes('You just signed'), 'not right after signing');
  },
  move() {
    fresh(); let c = qc(), p = v2QB(); p.inj = null; v2ProtectQB(); c.tr = 60; const was = me(), club = qtMarket()[0].t, undo = force(0); c.qtw = [club]; qtAsk(0); undo(); let n = 0; while (!c.event && n++ < 300) { c.treq.k = ''; qtLook(); } ok(c.event?.tag === 'TRADE' && c.event.b.includes(T(club).name), 'the named club calls'); ok(!/undefined|NaN/.test(JSON.stringify(c.event)), c.event.b);
    ACT.v2answer('1'); ok(me() === was && qtReq().st === 'open' && qtReq().not === club, 'you can turn it down'); delete c.treq.not; n = 0; while (!c.event && n++ < 300) { c.treq.k = ''; qtLook(); } const give = c.event.o[0][3][3], sal = p.con.sal; ACT.v2answer('0');
    ok(me() === club && p.tid === club && c.treq.st === 'done' && qtAsk(0) === false && v2ContractsPage().includes('ask again next season'), 'then you say yes and move, once a season'); ok(give.every(id => (asset(id).own ?? asset(id).tid) === was), 'your old club gets what was agreed'); ok(lineup(club).QB[0] === p && p.con.sal === sal, 'you start, on the same contract'); ok(legal(club) && legal(was) && !lineup(was).QB[0].rand && !lineup(was).QB[0].career, 'both rosters are complete'); ok(c.tr === 57 && c.left.t === was && c.since === L.year && c.contracts[0].t === club, 'a new coach, a fresh start'); ok(!/undefined|NaN/.test(v2ContractsPage() + peoplePage() + v2Home()), 'the pages draw');
    const y = L.year; season(); ok(L.phase === 'off' && L.year === y, 'the season ends normally'); summer(); ok(['pre', 'reg'].includes(L.phase) && v2QB().tid === me() && c.history[0].team === club, 'and so does the summer'); JSON.parse(JSON.stringify(L));
  },
  hurt() { // injured players cannot be traded
    for (const w of [1, 5, 8]) { fresh(); const p = v2QB(); qc().tr = 60; p.inj = { n: 'ankle sprain', w, t: w, r: 1 }; v2ProtectQB(); ok(!qtMarket().length && v2ContractsPage().includes('cannot be traded'), 'out ' + w + ': nobody trades for you, and the page says why'); }
  },
  real() { // real rosters have their own depth charts
    R23.seedReal = true; fresh(); R23.seedReal = false; ok(L.realRoster && nfl250DepthOn(), 'real rosters with depth charts'); const p = v2QB(); p.inj = null; v2ProtectQB(); qc().tr = 60; const m = qtMarket(); ok(m.length > 0, 'clubs: ' + m.length); const d = m[0], was = me(); ok(qtMove(d.t, d.give), 'moved'); ok(lineup(me()).QB[0] === p && me() === d.t, 'you start there'); ok(lineup(was).QB[0].id !== p.id && !lineup(was).QB[0].rand, 'someone else starts at the old club'); clear(); for (let i = 0; i < 4; i++) { clear(); ACT.v2advance(); } ok(lineup(me()).QB[0] === p || !healthy(p), 'still so after four weeks');
  },
  spread() { // prices and odds over many careers
    const out = []; for (const tier of ['unlimited', 'great', 'good', 'scraps']) for (let i = 0; i < 2; i++) { fresh({}, { tier }, 3); const p = v2QB(), t0 = Date.now(), m = qtMarket(), d = m[0]; out.push(1); console.log(tier, 'ovr', Math.round(35 + raw(p) * 13), 'value', Math.round(playerValue(p)), 'clubs', m.length, 'ms', Date.now() - t0, 'odds', qtOdds().o.toFixed(2), 'public', qtOdds(1).o.toFixed(2), '+ ' + qtOdds().up, '- ' + qtOdds().down, d ? qtSay(d.give) : ''); } ok(out.length === 8, 'done');
  },
  seasons() { // ask every year and take every deal: nothing breaks, and people do move
    start('player', { tier: 'great' }, { stories: 1, life: 1 }); const od = []; let asked = 0, yes = 0, moved = 0; const mv = qtMove; qtMove = (...a) => { const r = mv(...a); if (r) moved++; return r; }; for (let y = 0; y < 4 && !qc().done; y++) { season(() => { if (qc().event || !qtOpen()) return; const o = qtOdds().o, r = qtAsk(0); if (r !== false) { od.push(o.toFixed(2)); asked++; yes += r; } }); summer(); const p = v2QB(); if (!p || p.tid !== me() || !lineup(me()).QB[0]) ok(0, 'lost in year ' + y); if (JSON.stringify(L).includes('null,"qtw":null')) ok(0, 'save'); } ok(asked > 0, 'asked ' + asked + ', agreed ' + yes + ', moved ' + moved + ' ' + od); ok(L.teams.every(t => legal(t.id)), 'every roster is complete');
  },
};
for (part of PARTS) T_[part](); console.log(FAILS ? FAILS + ' FAILED' : 'ALL PASS'); if (FAILS) process.exit(1);
`);
