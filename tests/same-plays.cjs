// For code cleanup on the field: a bot plays whole games with the same dice and the same clock in two versions of the game. Every play, every man's
// place at the whistle, the stats and the score have to be the same. Uses every trick play, screens, runs, kicks, returns, scrambles and jukes.
// Run: git worktree add /tmp/old <commit before the cleanup>; OLD=/tmp/old NODE_PATH=$(npm root -g) node tests/same-plays.cjs   (under a minute)
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path'), NEW = path.resolve(__dirname, '..'), OLD = path.resolve(process.env.OLD);
const TYPES = { html: 'text/html', js: 'text/javascript', css: 'text/css', png: 'image/png', woff2: 'font/woff2', webmanifest: 'application/json' };
const GAMES = [{ n: 'nfl', diff: 1, seed: 11 }, { n: 'hard, arcade', diff: 3, seed: 12, arcade: 1 }, { n: 'college My Career, the coach kicks', diff: 1, seed: 13, auto: 1 }, { n: 'college', diff: 2, seed: 14, college: 1 }, { n: 'nfl, second game', diff: 1, seed: 21 }, { n: 'arcade, easy', diff: 0, seed: 22, arcade: 1 }, { n: 'college My Career, second game', diff: 0, seed: 23, auto: 1 }, { n: 'college, easy', diff: 0, seed: 24, college: 1 }];
// the same dice, and a clock that only moves when the bot says so
const CLOCK = () => {
  let s = 1, now = 0, id = 1; const q = new Map(), T0 = 1798900000000; Math.random = () => { s = s + 0x6D2B79F5 | 0; let x = Math.imul(s ^ s >>> 15, 1 | s); x = x + Math.imul(x ^ x >>> 7, 61 | x) ^ x; return ((x ^ x >>> 14) >>> 0) / 4294967296; };
  Date.now = () => T0 + now; performance.now = () => now; window.setInterval = () => 0; window.requestAnimationFrame = () => 0; window.cancelAnimationFrame = () => { };
  window.setTimeout = (f, ms = 0) => { q.set(id, [now + (+ms || 0), f]); return id++; }; window.clearTimeout = k => { q.delete(k); };
  window.CLOCK = { dice(n) { s = n; }, run(ms) { now += ms; for (const [k, [t, f]] of [...q]) if (t <= now && q.has(k)) { q.delete(k); if (typeof f === 'function') f(); } } };
};
const PLAY = ([o]) => {
  const log = [], errs = [], say = (k, v) => log.push([k, v]), count = {}; CLOCK.dice(o.seed); const fail = Safe.fail; Safe.fail = function (e) { errs.push(String(e?.stack || e).slice(0, 300)); return fail.apply(this, arguments); };
  slot = freeSlot(); if (o.auto) c270StartCareer({ tid: 5, diff: o.diff, style: 'realistic', career: true, name: 'Jordan Mercer', talent: 3 }); else if (o.college) collegeCreate(7, o.diff); else { createLeague(5, o.diff, o.diff); L.mode = 'franchise'; preseasonStories(); kickoffSeason(); } L.seen = 20; Tut.off?.(); Object.assign(L.set, { q: 120, sound: 0, crowd: 0, rep: 1, kr: 1, style: o.arcade ? 'arcade' : L.set.style }); UI.onClose = null; closeModal();
  const g = o.auto ? { h: 5, a: 8 } : o.college ? { h: 7, a: 8 } : myGame(); Game.start(g); const G = Game.G; let trick = 0, key = '', was = '', n = 0;
  const vis = e => e.offsetParent !== null && !e.disabled, all = s => [...document.querySelectorAll(s)].filter(vis), at = e => [e.x, e.y, e.vx, e.vy].map(v => Math.round(v * 1e6) / 1e6);
  const pass = () => { let best = null, top = -99; for (const e of F.elig) { if (e === F.qb) continue; let D = 1, w; for (let j = 0; j < 4; j++) { w = F.where(e, D); D = F.airTime(Math.hypot(w[0] - F.qb.x, w[1] - F.qb.y)); } if (w[1] < 1 || w[1] > W - 1 || w[0] > 118 || Math.hypot(w[0] - F.qb.x, w[1] - F.qb.y) > F.maxArm()) continue; const v = Math.min(...F.def.map(q => Math.hypot(q.x - w[0], q.y - w[1]))) * 1.6 + Math.min(14, (w[0] - F.los) * .45) + (F.play.scr && e === F.man(F.play.main) ? 99 : 0); if (v > top) { top = v; best = w; } } if (best) F.throwIt(best[0], best[1], G.plays % 5 === 0); };
  const field = () => {
    if (F.st === 'kick') { if (F.K.ph === 0 && F.K.p > .85 || F.K.ph === 1 && Math.abs(F.K.a + F.K.wind * .2) < 1.6) F.kickTap(); return; }
    if (F.ret) { if (F.st === 'pre') F.snap(); return; }
    if (F.st === 'pre' && F.ready()) {
      const k = G.q + ':' + G.plays; if (!F.two && key !== k) { key = k; n++; if (n % 4 === 1 && tricksLeft(G)) { ACT.trick ? ACT.trick(TRICKS[trick++ % TRICKS.length].k) : Game.act.trick?.(TRICKS[trick++ % TRICKS.length].k); return; } if (n % 4 === 2) { const s = SCREENS[n % SCREENS.length]; F.callScreen(s.n); return; } if (n % 7 === 0) F.changePlay(); if (n % 5 === 0) F.audible(F.elig[0]); if (n % 8 === 3) F.hailOn(); }
      const t = F.hail ? 'hail mary' : F.trk?.k || (F.play.scr ? 'screen' : 'play'); count[t] = (count[t] || 0) + 1; F.snap(n % 4 === 3); return;
    }
    if (F.st === 'live' && F.passing && F.carrier === F.qb && !F.scram) { const T = F.trk, w = T ? .5 : F.play.scr ? .9 : 1.3; if (n % 6 === 0 && !T) return; /* holds on to it: sacks */ if (n % 11 === 0 && F.t0 > 1) F.scramble(); else if (T ? T.ready && F.t0 > (T.at || 0) + w : F.t0 > w) pass(); }
    else if (F.st === 'live' && F.canMove() && Math.floor(F.t0 * 30) % 24 === 0) F.juke?.(n % 2 ? 1 : -1);
  };
  let i = 0, idle = 0; for (; i < 60000 && !$('#game').hidden && !G.over; i++) {
    CLOCK.run(1000 / 30); try {
      if (!$('#modal').hidden) { const b = all('#sheet button.go')[0] || all('#sheet [data-a=close]')[0] || all('#sheet button')[0]; if (b) b.click(); else { UI.onClose = null; closeModal(); } continue; }
      F.update(1 / 30); if (i % 15 === 0) F.draw();
      if (F.st === 'dead' && was !== 'dead') say('whistle ' + log.length, JSON.stringify([F.how, F.msg?.t, F.deadT, F.res.k, F.res.y, F.ents.map(at), $('#pre').innerHTML]));
      if (F.st === 'kick' && was !== 'kick') { const k = 'kick ' + F.K.kind; count[k] = (count[k] || 0) + 1; } if (F.st === 'kick') say('kick', JSON.stringify([F.K.ph, F.K.p, F.K.a, F.K.off, F.K.good, F.msg?.t, F.ents.map(at)])); was = F.st; if (['pre', 'live', 'air', 'kick', 'dead'].includes(F.st)) { field(); idle = 0; }
      else if (++idle > 2) { const c = all('#panel .call'), b = c.find(b => /^(fg|xp|kick)/.test(b.dataset.a)) || c.find(b => b.classList.contains('cp')) || c.find(b => /xp|deep|^half/.test(b.dataset.a)) || c[0] || all('#panel button').find(b => /let it run|skip/i.test(b.textContent)); if (b) { idle = 0; say('choice', b.textContent); b.click(); } }
      if (i % 90 === 0) say('on the way ' + i, JSON.stringify([G.sc, G.q, G.t, G.yl, F.st, F.cam, F.ents.slice(0, 22).map(at)]));
    } catch (e) { errs.push(String(e.stack).slice(0, 400)); if (errs.length > 5) break; }
  }
  say('game', JSON.stringify({ sc: G.sc, log: G.log, box: G.box, plays: G.plays, over: G.over })); say('save', JSON.stringify(L)); return { log, errs, count, sc: G.sc, plays: G.plays, over: !!G.over, frames: i, stuck: G.over ? '' : [F.st, G.phase, G.q, G.t, $('#panel').innerText.slice(0, 200), $('#sheet').innerText.slice(0, 100), $('#modal').hidden].join(' | ') };
};
(async () => {
  const serve = root => new Promise(k => { const s = http.createServer((q, r) => { let p = path.normalize(q.url.split('?')[0]); if (p === '/') p = '/index.html'; fs.readFile(path.join(root, p), (e, b) => { r.writeHead(e ? 404 : 200, { 'content-type': TYPES[p.split('.').pop()] || 'text/plain' }); r.end(e ? '' : b); }); }).listen(0, '127.0.0.1', () => k(s)); });
  const srv = [await serve(OLD), await serve(NEW)], browser = await chromium.launch({ ...(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {}), args: ['--no-sandbox'] }); let bad = 0;
  const one = async (root, o) => { const ctx = await browser.newContext({ viewport: { width: 1000, height: 700 }, serviceWorkers: 'block' }), errs = []; await ctx.route(u => u.hostname !== 'localhost', r => r.abort()); await ctx.addInitScript(CLOCK); const page = await ctx.newPage(); page.on('pageerror', e => errs.push(String(e))); await page.goto('http://localhost:' + srv[root].address().port + '/'); const r = await page.evaluate(PLAY, [o]); await ctx.close(); r.errs.push(...errs); return r; };
  for (const pair of [GAMES.slice(0, 2), GAMES.slice(2, 4), GAMES.slice(4, 6), GAMES.slice(6)]) await Promise.all(pair.map(async o => {
    const [a, b] = await Promise.all([one(0, o), one(1, o)]); a.log.push(['errors', a.errs.join('\n')]); b.log.push(['errors', b.errs.join('\n')]); const i = a.log.findIndex((x, i) => !b.log[i] || x[1] !== b.log[i][1]);
    const how = {}; for (const x of a.log) if (/^whistle/.test(x[0])) { const k = JSON.parse(x[1]); how[k[0] + ' ' + k[3]] = (how[k[0] + ' ' + k[3]] || 0) + 1; } const all = `${a.sc.join('-')}, ${a.plays} plays, ${a.log.filter(x => /^whistle/.test(x[0])).length} on the field ${JSON.stringify(a.count)} ${JSON.stringify(how)}${a.over ? '' : ', NOT FINISHED after ' + a.frames + ' ' + a.stuck}`;
    if (i < 0 && a.log.length === b.log.length && a.over) console.log('SAME', o.n, all, a.errs.length ? 'both versions: ' + a.errs[0] : ''); else { bad++; const x = a.log[i] || ['', ''], y = b.log[i] || ['', '']; let c = 0; while (c < x[1].length && x[1][c] === y[1][c]) c++; console.log(i < 0 ? 'BAD' : 'DIFFERENT', o.n, all, '\n  at', x[0], '\n  old:', x[1].slice(Math.max(0, c - 80), c + 120), '\n  new:', y[1].slice(Math.max(0, c - 80), c + 120), a.errs[0] || ''); }
  }));
  await browser.close(); srv.forEach(s => s.close()); process.exit(bad ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
