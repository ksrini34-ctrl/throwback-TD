// Some browsers round the time of a frame, so two frames in a row can have the same time. That used to sack the quarterback at the snap and break the game.
// Snaps the ball in a real game with rounded frame times and lets the play run: no error, nobody without a place on the field, no sack in the first half second.
// Run: NODE_PATH=<global node_modules> node tests/sameframe-browser.cjs   (ROOT = another checkout to test, CHROMIUM = a browser)
require('./page.cjs');
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path'), assert = require('assert'), root = process.env.ROOT || path.resolve(__dirname, '..');
const TYPES = { html: 'text/html', js: 'text/javascript', css: 'text/css', png: 'image/png', woff2: 'font/woff2', webmanifest: 'application/json' };
(async () => {
  const srv = http.createServer((q, r) => { let p = path.normalize(q.url.split('?')[0]); if (p === '/') p = '/index.html'; fs.readFile(path.join(root, p), (e, b) => { r.writeHead(e ? 404 : 200, { 'content-type': TYPES[p.split('.').pop()] || 'text/plain' }); r.end(e ? '' : b); }); }); await new Promise(k => srv.listen(0, '127.0.0.1', k));
  const browser = await chromium.launch({ ...(process.env.CHROMIUM ? { executablePath: process.env.CHROMIUM } : {}), args: ['--no-sandbox'] }), page = await browser.newPage({ viewport: { width: 1280, height: 800 } }), errs = []; page.on('pageerror', e => errs.push(String(e)));
  await page.route(u => u.hostname !== 'localhost', r => r.abort());
  await page.addInitScript(() => { const raf = requestAnimationFrame.bind(window); window.requestAnimationFrame = f => raf(t => f(Math.floor(t / 40) * 40)); });
  await page.goto('http://localhost:' + srv.address().port + '/');
  const out = await page.evaluate(async () => {
    const bad = [], fail = Safe.fail, wait = ms => new Promise(r => setTimeout(r, ms)); Safe.fail = function (e) { bad.push(String(e?.message || e)); return fail.apply(this, arguments); };
    R23.seedReal = true; slot = freeSlot(); createLeague(5, 1, 1); R23.seedReal = false; L.mode = 'franchise'; kickoffSeason(); L.inbox = []; L.seen = 20; UI.onClose = null; closeModal(); while (!myGame()) finishWeek(); Game.start(myGame()); const r = { snaps: 0, early: 0, nowhere: 0, bad };
    while (r.snaps < 8) {
      UI.onClose = null; closeModal(); clearTimeout(Game.tm); const G = Game.G; Object.assign(G, { poss: Game.mine, q: 1, t: 600, dn: 1, tg: 10, yl: 40, phase: '' }); F.reset0(); F.setup(F.autoPlay(false), false); for (let i = 0; i < 200 && !F.ready(); i++) await wait(25); /* slow frames move the clock slowly */ if (!F.snap(false)) { bad.push('no snap'); break; } r.snaps++;
      const at = Date.now(); while (Date.now() - at < 500) { if (F.ents.some(e => !Number.isFinite(e.x + e.y))) { r.nowhere++; break; } if (F.st === 'dead' && F.how === 'sack') { r.early++; break; } await wait(15); } await wait(300);
    } return r;
  });
  console.log(JSON.stringify(out), errs); await browser.close(); srv.close(); assert.deepEqual([out.snaps, out.early, out.nowhere, out.bad, errs], [8, 0, 0, [], []]); console.log('PASS rounded frame times');
})().catch(e => { console.error(e.message); process.exit(1); });
