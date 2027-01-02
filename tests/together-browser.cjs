// Everything of an update together, played like a person would: a franchise that moves to a new city, then whole games on the field
// (weather, trick plays, screens, auto difficulty, the weekly show), the trick plays and screens in free practice, and Coach Career weeks.
// A bot plays through the page's own buttons and field actions on a sped up clock.
// Run: NODE_PATH=<global node_modules> node tests/together-browser.cjs [games|practice|coach] (CHROMIUM names a browser, SHOTS keeps pictures, GAMES how many, DIFF the level).
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path'), assert = require('assert'), root = path.resolve(__dirname, '..'), out = process.env.SHOTS, only = process.argv[2];
const TYPES = { html: 'text/html', js: 'text/javascript', css: 'text/css', png: 'image/png', woff2: 'font/woff2', webmanifest: 'application/json' };
// ---- runs in the page ----
const bot = () => {
  window.Showing = () => !$('#modal').hidden && !!document.querySelector('.wshow');
  const B = window.Bot = { log: [], bad: [], plays: [], seen: {}, trick: 0, want: null, note(x) { B.log.push(x); }, wrong(x) { if (!B.bad.includes(x)) B.bad.push(x); } };
  const fail = Safe.fail; Safe.fail = function (e) { B.wrong('caught error: ' + (e?.stack || e)); return fail.apply(this, arguments); };
  const vis = e => !!e && e.offsetParent !== null && !e.disabled, click = e => { e.click(); }, all = s => [...document.querySelectorAll(s)].filter(vis);
  B.snap = 0; B.key = '';
  // throws to the man with the most room, sooner for short ones
  B.throw = () => {
    let best = null, top = -99; for (const e of F.elig) { if (e === F.qb) continue; let D = 1, w; for (let j = 0; j < 4; j++) { w = F.where(e, D); D = F.airTime(Math.hypot(w[0] - F.qb.x, w[1] - F.qb.y)); } if (w[1] < 1 || w[1] > W - 1 || w[0] > 118 || Math.hypot(w[0] - F.qb.x, w[1] - F.qb.y) > F.maxArm()) continue;
      const s = Math.min(...F.def.filter(q => !q.eng).map(q => Math.hypot(q.x - w[0], q.y - w[1]))) * 1.6 + Math.min(14, (w[0] - F.los) * .45) + (F.trk?.k === 'qbcatch' && e === F.trk.qb0 || F.play.scr && e === F.man(F.play.main) ? 99 : 0); if (s > top) { top = s; best = w; } }
    if (best && (top > 5 || F.t0 > (F.trk?.at || 0) + 2.6)) F.throwIt(best[0], best[1], false);
  };
  B.field = () => {
    if (F.st === 'kick') { if (F.K.ph === 0 && F.K.p > .85 || F.K.ph === 1 && Math.abs(F.K.a + F.K.wind * .2) < 1.6) F.kickTap(); return; }
    if (F.ret) { if (F.st === 'pre') F.snap(); return; }
    if (F.st === 'pre' && F.ready()) {
      const G = Game.G; if (B.want) { const [k, n] = B.want; if (k === 'trick' ? F.trk?.k !== n : F.play.of !== n && F.play.n !== n) { B.wrong('asked for ' + n + ', lined up ' + (F.trk?.k || F.play.n)); } }
      else if (!Prac.on && !F.two && B.key !== G.q + ':' + G.plays) { B.key = G.q + ':' + G.plays; const r = Math.random(), m = tricksLeft(G); if (G.dn < 3 && m && r < .3) { const d = TRICKS[B.trick++ % TRICKS.length]; click(all('#pre [data-a=tricks]')[0] || document.body); const b = all(`#panel [data-a="trick|${d.k}"]`)[0]; if (!b) return B.wrong('no button for ' + d.k); click(b); if (F.trk?.k !== d.k) B.wrong('trick not on: ' + d.k); return; } if (r > .85) { const s = SCREENS.filter(s => s.t)[Math.floor(Math.random() * 4)]; F.callScreen(s.n); } }
      B.cur = { k: F.trk ? 'trick ' + F.trk.k : F.play.scr ? 'screen ' + (F.play.of || F.play.n) : 'play', q: G.q, t: G.t, left: tricksLeft(G) }; F.snap(!F.trk && !F.play.scr && !Prac.on && Math.random() < .4); B.at = F.t0; return;
    }
    if (F.st === 'live' && F.passing && F.carrier === F.qb && !F.scram) { const T = F.trk, w = T ? .5 : F.play.scr ? { R: 1.05, F: .75, S: .45, E: 1.1 }[F.play.main] : 1.3; if (T ? T.ready && F.t0 > (T.at || 0) + w : F.t0 > w) B.throw(); }
    if (F.st === 'dead' && B.cur) { const r = F.res, c = B.cur; B.cur = null; if (!Number.isFinite(+r.y) && r.k !== 'inc' && r.k !== 'int') B.wrong('odd result ' + JSON.stringify([c.k, r.k, r.y])); B.plays.push([c.k, r.k, r.y || 0]); }
  };
  B.panel = () => { const calls = all('#panel .call'); if (!calls.length || F.st === 'kick') return; const pick = calls.find(b => b.classList.contains('cp')) || calls.find(b => /xp|toss1|deep|^half/.test(b.dataset.a)) || calls[0]; B.note('choice: ' + (all('#panel .calls p')[0]?.innerText || '') + ' > ' + pick.innerText.replace(/\n/g, ', ')); click(pick); };
  B.tick = () => {
    try {
      if ($('#game').hidden) return; const G = Game.G; if (!G) return;
      if (!Prac.on) { const s = G.sc.join('-'); if (!G.sc.every(Number.isFinite) || !Number.isFinite(G.t) || !Number.isFinite(G.yl)) B.wrong('bad numbers ' + JSON.stringify([G.sc, G.t, G.yl])); if (/-/.test($('#sb .ck')?.textContent || '')) B.wrong('clock below zero on screen: ' + $('#sb .ck').textContent); if (G.t < 0 && !G.pend) B.neg = (B.neg || 0) + 1; else B.neg = 0; if (B.neg === 1) B.note('NEG ' + JSON.stringify([G.t, G.q, F.st, G.poss === Game.mine, G.over, G.phase, G.log.at(-1)?.x])); }
      if (!$('#modal').hidden) { const b = all('#sheet button.go')[0] || all('#sheet [data-a=close]')[0] || all('#sheet button')[0]; B.note('window: ' + $('#sheet').innerText.slice(0, 80).replace(/\n/g, ' / ')); if (b) click(b); return; }
      if (F.st === 'pre' || F.st === 'live' || F.st === 'kick' || F.st === 'dead' || F.st === 'air') return B.field(); if (!Prac.on && (G.poss === Game.mine || !all('#panel .drive').length)) B.panel(); else if (!Prac.on) { const b = all('#panel .call')[0] || Game.asking() && all('#panel button').find(b => b.textContent === 'Let it run'); if (b) click(b); }
    } catch (e) { B.wrong('bot: ' + e.stack); }
  };
  setInterval(B.tick, 50);
};
(async () => {
  if (out) fs.mkdirSync(out, { recursive: true }); const srv = http.createServer((q, r) => { let p = path.normalize(q.url.split('?')[0]); if (p === '/') p = '/index.html'; fs.readFile(path.join(root, p), (e, b) => { r.writeHead(e ? 404 : 200, { 'content-type': TYPES[p.split('.').pop()] || 'text/plain' }); r.end(e ? '' : b); }); }); await new Promise(k => srv.listen(0, '127.0.0.1', k));
  const browser = await chromium.launch({ ...(process.env.CHROMIUM ? { executablePath: process.env.CHROMIUM } : {}), args: ['--no-sandbox'] });
  const open = async () => { const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 } }), page = await ctx.newPage(), errs = []; page.on('pageerror', e => errs.push(String(e.stack || e))); page.on('console', m => m.type() === 'error' && !/ERR_FAILED|Failed to load/.test(m.text()) && errs.push(m.text())); await page.route(u => u.hostname !== 'localhost', r => r.abort()); await page.clock.install(); await page.goto('http://localhost:' + srv.address().port + '/'); await page.clock.runFor(500); await page.evaluate(bot); return { page, errs, it: (f, a) => page.evaluate(f, a), run: ms => page.clock.runFor(ms), shot: n => out ? page.screenshot({ path: `${out}/${n}.png` }) : 0 }; };
  const until = async (p, f, n = 400, ms = 1000) => { for (let i = 0; i < n; i++) { if (await p.it(f)) return true; await p.run(ms); } return false; };

  const games = async () => {
    const p = await open(), { it } = p;
    await it(d => { UI.modePick = 'franchise'; R23.seedReal = 1; slot = freeSlot(); createLeague(3, d, d); R23.seedReal = 0; L.mode = 'franchise'; L.inbox = []; Tut.off?.(); L.seen = 20; Object.assign(L.set, { q: 120, sound: 0, crowd: 0, rep: 0 }); save(); openGame(); closeModal(); ACT.autodiff('1'); }, +(process.env.DIFF || 1));
    const moved = await it(() => { L.rep = 85; clubOf().cash = 600; ACT.view('club'); ACT.sub?.('club', 'move'); const o = { ...clubOrder(), to: 'stl' }; UI.clubm = o; return [clubMoveNo(o), clubMove(o) || '', tname(me()), T(me()).ab]; }); console.log('move', JSON.stringify(moved)); assert.match(moved[2], /St\. Louis/);
    await it(() => { closeModal(); kickoffSeason(); L.inbox = []; UI.onClose = null; closeModal(); render(); });
    const rows = [];
    for (let n = 0; n < +(process.env.GAMES || 4); n++) {
      const g = await it(() => { for (let i = 0; i < 3 && !myGame(); i++) { POL.batch = 1; finishWeek(); POL.batch = 0; } L.inbox.forEach(m => m.done = 1); UI.onClose = null; closeModal(); delete L.show; const g = myGame(), x = wxOf(g.h, g.a); Object.assign(Bot, { log: [], plays: [] }); Game.start(g); return { home: g.h === me(), at: T(g.h).ab, vs: T(g.h === me() ? g.a : g.h).ab, wx: x, on: [Game.G.wx, Game.G.wind], lv: dLv(), week: L.week }; });
      await p.run(3000); await p.shot('game' + n + '-start'); assert.equal(g.on[0], g.wx.k, 'weather is the forecast'); const ok = await until(p, () => $('#game').hidden, 900); if (!ok) { await p.shot('stuck'); console.log(await it(() => [F.st, Game.G.phase, Game.G.q, Game.G.t, $('#panel').innerText, $('#sheet').innerText.slice(0, 300)])); } assert(ok, 'the game comes to an end');
      const r = await it(() => ({ sc: L.last.sc, line: L.last.line, plays: Bot.plays, log: Bot.log, bad: Bot.bad, lv: dLv(), adapt: L.adapt, h: L.last.h === me(), show: !!L.show, up: $('#sheet').innerText.slice(0, 100) })); await p.shot('game' + n + '-end');
      const by = {}; for (const [k, a, y] of r.plays) (by[k] ||= []).push(a + ' ' + Math.round(y)); console.log(JSON.stringify(g), '\n  score', r.sc.join('-'), 'level after', r.lv, JSON.stringify(r.adapt), '\n  plays', r.plays.length, JSON.stringify(Object.fromEntries(Object.entries(by).filter(([k]) => k !== 'play'))), '\n  choices', r.log.length); if (process.env.LOG) console.log(r.log.join('\n')); rows.push(r); assert.deepEqual(r.bad, []); assert.deepEqual(p.errs, []);
      const show = await it(async () => { for (let i = 0; i < 12; i++) { if (window.Showing()) return true; L.inbox.forEach(m => m.done = 1); UI.onClose ? closeModal() : ($('#modal').hidden || closeModal()); await new Promise(r => { r(); }); } return Showing(); }) || await until(p, () => { if (window.Showing()) return true; if (!$('#modal').hidden) closeModal(); return false; }, 15, 200); await p.shot('game' + n + '-show'); assert(show, 'the weekly show opens after a played game'); await it(() => { UI.onClose = null; closeModal(); });
    }
  };
  const practice = async () => {
    const p = await open(), { it } = p; await it(() => { document.querySelector('[data-a="c271league|nfl"]').click(); }); await p.run(300); await it(() => document.querySelector('[data-a=practice]').click()); await p.run(300); await it(() => document.querySelector('[data-a=prstart]').click()); await p.run(300);
    const list = await it(() => [...TRICKS.map(d => ['trick', d.k]), ...SCREENS.map(s => ['play', s.n])]);
    for (const [k, n] of list) { await it(([k, n]) => { Bot.want = null; ACT.prset(k, n); if (!$('#modal').hidden) closeModal(); Bot.plays = []; Bot.want = [k, n]; }, [k, n]); assert(await until(p, () => Prac.sum.n >= 6, 120), n + ': six reps'); const r = await it(() => ({ s: Prac.sum, p: Bot.plays, bad: Bot.bad, t: Prac.tally() })); await p.shot('practice-' + n); console.log(n.padEnd(12), r.t, '|', r.p.map(x => x[1] + ' ' + Math.round(x[2])).join(', ')); assert.deepEqual(r.bad, [], n); assert.deepEqual(p.errs, []); }
  };
  const coach = async () => {
    const p = await open(), { it } = p; for (const role of ['hc', 'qb']) {
      await it(r => { L = null; UI.opt = { ...OPT_BASE }; v2NewSetup('coach'); UI.v2.role = r; ACT.v2begin(); UI.onClose = null; closeModal(); }, role); let shows = 0;
      for (let i = 0; i < 8 && shows < 2; i++) { await it(() => { const c = v2Career(); c.event = null; L.inbox?.forEach(m => m.done = 1); UI.onClose = null; closeModal(); ACT.v2advance(); }); await p.run(600); const s = await until(p, () => { if (window.Showing()) return true; const c = v2Career(); if (c?.event) ACT.v2answer('0'); L.inbox?.forEach(m => m.done = 1); if (!$('#modal').hidden) closeModal(); return false; }, 15, 200); console.log('coach', role, await it(() => L.phase + ' week ' + L.week), 'show', s); if (s) { shows++; await p.shot(`coach-${role}-${shows}`); for (let k = 0; k < 3; k++) { await it(() => document.querySelector('.wshow footer .go').click()); await p.run(200); if (k < 2) await p.shot(`coach-${role}-${shows}-${k + 2}`); } assert(await it(() => !Showing()), 'Done closes it'); } }
      assert.equal(shows, 2, 'the show opens in Coach Career as ' + role); assert.deepEqual(p.errs, []); assert.deepEqual(await it(() => Bot.bad), []);
    }
  };
  for (const [k, f] of Object.entries({ practice, coach, games })) if (!only || only === k) { await f(); console.log('ok', k); }
  console.log('PASS'); await browser.close(); srv.close();
})().catch(e => { console.error(e); process.exit(1); });
