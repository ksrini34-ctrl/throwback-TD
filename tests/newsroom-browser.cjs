// Real browser: the news page in a franchise and in College Dynasty. Every story opens, Escape goes back, nothing is wider than a phone, no errors.
// Run: node tests/newsroom-browser.cjs   (needs playwright; CHROMIUM_PATH picks the browser; about 20 s)
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path'), assert = require('assert'), root = path.resolve(__dirname, '..');
const TYPES = { html: 'text/html', js: 'text/javascript', css: 'text/css', png: 'image/png', woff2: 'font/woff2', webmanifest: 'application/json' };
(async () => {
  const srv = http.createServer((q, r) => { let p = path.normalize(q.url.split('?')[0]); if (p === '/') p = '/index.html'; fs.readFile(path.join(root, p), (e, b) => { r.writeHead(e ? 404 : 200, { 'content-type': TYPES[p.split('.').pop()] || 'text/plain' }); r.end(e ? '' : b); }); }); await new Promise(k => srv.listen(0, '127.0.0.1', k));
  const browser = await chromium.launch({ ...(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {}), args: ['--no-sandbox'] }), errs = [], page = await browser.newPage({ viewport: { width: 390, height: 844 } }); page.on('pageerror', e => errs.push(String(e))); page.on('console', m => m.type() === 'error' && /at .*js/.test(m.text()) && errs.push(m.text())); await page.goto('http://localhost:' + srv.address().port + '/');
  const look = async n => {
    const size = await page.evaluate(() => JSON.stringify(L).length), r = await page.evaluate(() => {
      UI.onClose = null; closeModal(); const N = nwAll(), bad = [], all = [...new Set([...N.eds.flatMap(e => N.day(e)), ...N.wire])], ids = new Set(all.map(s => s.id)); ACT.nw('open');
      for (const s of all) { ACT.nw('read', s.id); const h = document.querySelector('.npread>h2')?.textContent, t = document.querySelector('.npread')?.textContent || ''; if (h !== s.h || /undefined|NaN|\[object|null/.test(t)) bad.push([s.id, s.h, h]); }
      const wide = []; for (const k of ['', 'mine', ...NW.secs().map(x => x[0])]) { ACT.nw('sec', k); for (const e of document.querySelectorAll('.nw *')) { const b = e.getBoundingClientRect(); if (b.width && b.right > innerWidth + 1 && !e.closest('.nptick,.npsecs')) { wide.push(k + ' ' + e.className); break; } } }
      ACT.nw('sec', ''); return { n: all.length, twice: all.length - ids.size, bad, wide };
    });
    assert(r.n > 40, n + ' has only ' + r.n + ' stories'); assert.deepEqual([r.twice, r.bad, r.wide], [0, [], []]); assert.equal(await page.evaluate(() => JSON.stringify(L).length), size, 'reading adds nothing to the save');
    await page.click('.npmain'); await page.keyboard.press('Escape'); assert.deepEqual(await page.evaluate(() => [!!document.querySelector('.npread'), !!document.querySelector('.npmast')]), [false, true], 'Escape goes back to the front page'); console.log('ok  ' + n + ': ' + r.n + ' stories');
  };
  await page.evaluate(() => { UI.nw = { ...(UI.nw || {}), mode: 'franchise', real: true }; R23.seedReal = true; createLeague(5, 1, 1); L.mode = 'franchise'; slot = freeSlot(); L.inbox = []; kickoffSeason(); POL.batch = 1; for (let i = 0; i < 5; i++) { const g = myGame(); if (g) wrapUp(g, simOut(newGame(g.h, g.a, {}))); else finishWeek(); L.inbox = []; } POL.batch = 0; }); await look('franchise');
  await page.evaluate(() => { UI.onClose = null; closeModal(); collegeCreate(20, 1); slot = freeSlot(); POL.batch = 1; for (let i = 0; i < 3; i++) { for (const g of L.sched[L.week]) if (g.hs === undefined) collegeBook(g, simOut(newGame(g.h, g.a, {}))); collegeNextStage(); } POL.batch = 0; }); await look('college');
  assert.deepEqual(errs, []); console.log('PASS'); await browser.close(); srv.close();
})().catch(e => { console.error(e); process.exit(1); });
