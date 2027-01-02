// Real browser: the weekly highlights show in a franchise, My Career and College Dynasty. It opens after a week, can be walked through, skipped and switched off.
// Run: node tests/weekshow-browser.cjs [franchise|career|college]   (needs playwright; CHROMIUM_PATH picks the browser). Pictures go to SHOTS or /tmp/weekshow.
require('./page.cjs');
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path'), assert = require('assert'), root = path.resolve(__dirname, '..'), out = process.env.SHOTS || '/tmp/weekshow';
const TYPES = { html: 'text/html', js: 'text/javascript', css: 'text/css', png: 'image/png', woff2: 'font/woff2', webmanifest: 'application/json' };
(async () => {
  fs.mkdirSync(out, { recursive: true }); const srv = http.createServer((q, r) => { let p = path.normalize(q.url.split('?')[0]); if (p === '/') p = '/index.html'; fs.readFile(path.join(root, p), (e, b) => { r.writeHead(e ? 404 : 200, { 'content-type': TYPES[p.split('.').pop()] || 'text/plain' }); r.end(e ? '' : b); }); }); await new Promise(k => srv.listen(0, '127.0.0.1', k));
  const browser = await chromium.launch({ ...(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {}), args: ['--no-sandbox'] }), errs = [], page = await browser.newPage({ viewport: { width: 1200, height: 800 } }); page.setDefaultTimeout(20000); page.on('pageerror', e => errs.push(String(e))); await page.goto('http://localhost:' + srv.address().port + '/');
  const shot = async n => { for (const [k, width, height] of [['desktop', 1200, 800], ['phone', 390, 844]]) { await page.setViewportSize({ width, height }); await page.waitForTimeout(400); await page.screenshot({ path: `${out}/${n}-${k}.png` }); const wide = await page.evaluate(() => { const s = document.querySelector('#sheet'); return s.scrollWidth - s.clientWidth; }); assert(wide <= 1, `${n} ${k} is ${wide}px too wide`); } await page.setViewportSize({ width: 1200, height: 800 }); };
  const walk = async n => { await page.locator('.wshow').waitFor(); for (const k of ['up', 'best', 'race']) { await shot(n + '-' + k); if (k !== 'race') await page.click('.wshow footer .go'); } await page.click('.wshow footer .go'); await page.waitForTimeout(100); assert.equal(await page.evaluate(() => $('#modal').hidden || !document.querySelector('.wshow')), true, 'Done closes it'); };
  // moments that need an answer come first, and are answered here
  const calm = () => page.evaluate(async () => { for (let i = 0; i < 12; i++) { await new Promise(r => setTimeout(r, 30)); if (document.querySelector('.wshow')) return; const c = v2Career?.(); if (c?.event) { ACT.v2answer('0'); } L.inbox?.forEach(m => m.done = 1); UI.onClose = null; if (!$('#modal').hidden) closeModal(); } });
  const only = process.argv[2], part = k => !only || only === k;
  if (part('franchise')) { // franchise
  await page.evaluate(() => { UI.nw = { ...(UI.nw || {}), mode: 'franchise', real: false }; createLeague(5, 1, 1); slot = freeSlot(); L.inbox = []; kickoffSeason(); L.inbox = []; save(); UI.view = 'home'; render(); });
  await page.evaluate(() => { for (let i = 0; i < 6; i++) { POL.batch = 1; const g = myGame(); if (g) wrapUp(g, simOut(newGame(g.h, g.a, {}))); else finishWeek(); POL.batch = 0; } L.inbox = []; UI.onClose = null; closeModal(); }); await page.waitForTimeout(200);
  assert.equal(await page.evaluate(() => !!L.show && !document.querySelector('.wshow')), true, 'a longer sim does not open it');
  await page.evaluate(() => { const g = myGame(); g ? wrapUp(g, simOut(newGame(g.h, g.a, {}))) : (finishWeek(), render()); }); await calm(); await walk('franchise');
  await page.evaluate(() => { L.inbox?.forEach(m => m.done = 1); ACT.c302leagueMenu(); }); await page.click('[data-a="wsopen"]'); await page.locator('.wshow').waitFor(); await page.click('.wsquiet'); await page.evaluate(() => { const g = myGame(); g ? wrapUp(g, simOut(newGame(g.h, g.a, {}))) : finishWeek(); render(); }); await calm(); assert.equal(await page.evaluate(() => !document.querySelector('.wshow') && !!L.show && !POL.prefs.recap), true, 'switched off');
  await page.evaluate(() => { ACT.polsettings(); ACT.s231tab('presentation'); }); await page.locator('[data-a="polset|recap|1"]').scrollIntoViewIfNeeded(); await shot('setting'); await page.click('[data-a="polset|recap|1"]'); assert.equal(await page.evaluate(() => POL.prefs.recap), 1);
  await page.evaluate(() => { let n = 0; UI.onClose = null; closeModal(); POL.batch = 1; while (L.phase === 'reg' && n++ < 20) { const g = myGame(); if (g) bookResult(g, simOut(newGame(g.h, g.a, {}))); finishWeek(); } const g = myGame(); if (g) bookResult(g, simOut(newGame(g.h, g.a, { po: 1 }))); finishWeek(); POL.batch = 0; ACT.wsopen(); wsShow('race'); }); await shot('playoffs-race');
  }
  if (part('career')) { // My Career
  await page.evaluate(() => { UI.onClose = null; closeModal(); L = null; UI.opt = { ...OPT_BASE }; v2NewSetup('player'); UI.v2.tier = 'great'; UI.v2.atts = v2SeedBuild(v2Tier()); ACT.v2begin(); L.career.rookieSigned = true; UI.onClose = null; closeModal(); });
  await page.evaluate(() => { for (let i = 0; i < 4; i++) { const c = v2Career(); c.event = null; UI.onClose = null; closeModal(); POL.batch = i < 3; ACT.v2advance(); } POL.batch = 0; }); await calm(); await walk('career');
  }
  if (part('college')) { // College Dynasty, through its own buttons
  await page.evaluate(() => { UI.onClose = null; closeModal(); collegeCreate(20, 1); slot = freeSlot(); UI.c260tab = 'home'; save(); render(); }); await page.locator('#app [data-a="c260simmine"]').first().click(); await page.waitForTimeout(300); await page.evaluate(() => closeModal()); await walk('college');
  }
  assert.deepEqual(errs, []); console.log('PASS'); await browser.close(); srv.close();
})().catch(e => { console.error(e); process.exit(1); });
