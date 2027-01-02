// What-if seasons in a real browser: pick a situation, look at a team, start, play the season out, see the result, start over.
// Run: NODE_PATH=<global node_modules> CHROMIUM=/usr/bin/google-chrome node tests/whatif-browser.cjs [folder for pictures]
require('./page.cjs');
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path'), assert = require('assert'), root = path.resolve(__dirname, '..'), out = process.argv[2];
const TYPES = { html: 'text/html', js: 'text/javascript', css: 'text/css', png: 'image/png', woff2: 'font/woff2', webmanifest: 'application/json' };
(async () => {
  const srv = http.createServer((q, r) => { let p = path.normalize(q.url.split('?')[0]); if (p === '/') p = '/index.html'; fs.readFile(path.join(root, p), (e, b) => { r.writeHead(e ? 404 : 200, { 'content-type': TYPES[p.split('.').pop()] || 'text/plain' }); r.end(e ? '' : b); }); }); await new Promise(k => srv.listen(0, '127.0.0.1', k));
  const browser = await chromium.launch({ ...(process.env.CHROMIUM ? { executablePath: process.env.CHROMIUM } : {}), args: ['--no-sandbox'] }), page = await browser.newPage({ viewport: { width: 1280, height: 800 } }), errs = []; page.setDefaultTimeout(40000);
  page.on('pageerror', e => errs.push(String(e))); page.on('console', m => m.type() === 'error' && !/ERR_FAILED|404|Failed to load/.test(m.text()) && errs.push(m.text())); await page.route(u => u.hostname !== 'localhost', r => r.abort()); await page.goto('http://localhost:' + srv.address().port + '/');
  const shot = async n => { if (out) { await page.waitForTimeout(250); await page.screenshot({ path: path.join(out, n + '.png') }); } }, on = a => page.locator(`[data-a="${a}"]:visible`).last().click(), ev = f => page.evaluate(f), wide = async at => assert(await ev(() => document.documentElement.scrollWidth <= innerWidth + 1), 'too wide: ' + at);
  const phone = async (n, back = { width: 1280, height: 800 }) => { await page.setViewportSize({ width: 390, height: 844 }); await wide(n); await shot(n); await page.setViewportSize(back); };
  await ev(() => ACT.c271league('nfl')); await shot('1-nfl'); await on('v2mode|franchise'); await on('wif'); await shot('2-situations'); await phone('2-phone');
  await on('wigo|hurt'); await page.keyboard.press('Escape'); assert.equal(await ev(() => UI.step), 'wif', 'Escape goes back to the situations'); await on('wigo|hurt'); await shot('3-teams'); await on('nt|18'); await page.waitForSelector('.wibar'); await shot('4-building'); await page.waitForSelector('[data-a="tpok"]'); await shot('5-team'); await phone('5-phone');
  assert.equal(await ev(() => L), null, 'no league is open while you look'); await on('tpok'); if (await page.locator('#sheet [data-a="close"]:visible').count()) await on('close');
  const a = await ev(() => ({ rec: recStr(T(me())), id: L.wif.id, me: me(), problem: rosterProblem(), qb: lineup(me()).QB[0].rand, slots: saves().length, nw: UI.nw.wi })); assert.deepEqual([a.rec, a.id, a.me, a.problem, !!a.qb, a.slots, a.nw], ['6-2', 'hurt', 18, '', false, 1, undefined]); await page.waitForTimeout(300); await shot('6-home'); await phone('6-phone');
  // the save opens again with the goal still in it, then the season is simmed to its end
  await ev(() => { const k = slot; ACT.newgame(); ACT.load(k); }); assert.equal(await ev(() => L.wif.id), 'hurt');
  await ev(() => { POL.batch = 1; let n = 0; while (!L.wif.r[0] && n++ < 25) { const g = myGame(); if (g) bookResult(g, simOut(newGame(g.h, g.a, { po: L.phase === 'post' }))); finishWeek(); } POL.batch = 0; L.show && (L.show.n = 0); L.inbox = []; UI.view = 'home'; closeModal(); save(); render(); });
  console.log(await ev(() => [recStr(T(me())), L.wif.at, L.wif.r.join('/')].join(' '))); await ev(() => { L.inbox = []; L.soon = []; if (pendingMoment()) console.log('waiting: ' + JSON.stringify(pendingMoment()).slice(0, 200)); });
  await page.waitForTimeout(700); if (!await page.locator('.wires').count()) await ev(() => { closeModal(); wiResult(); }); await shot('7-result');
  await on('wiagain'); await page.waitForSelector('[data-a="tpok"]'); assert.equal(await ev(() => saves().length), 1, 'the old save is still there while you look'); await shot('8-again'); await on('tpok'); assert.deepEqual(await ev(() => [saves().length, recStr(T(me())), L.wif.r.join(), wiBook().hurt.n]), [1, '6-2', '0,0', 2]);
  // a normal franchise is not touched by any of this
  await ev(() => { closeModal(); ACT.newgame(); ACT.c271league('nfl'); ACT.v2mode('franchise', 'single'); ACT.cu('franchise'); ACT.step('team'); }); await on('nt|3'); await page.waitForSelector('[data-a="tpok"]'); await on('tpok'); assert.deepEqual(await ev(() => [L.wif, L.phase, recStr(T(me()))]), [undefined, 'pre', '0-0']);
  assert.deepEqual(errs, []); console.log('what-if seasons: ok'); await browser.close(); srv.close();
})().catch(e => { console.error(e); process.exit(1); });
