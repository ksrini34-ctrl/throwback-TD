// The Tricks button in a real browser: open it, pick, snap and throw with the mouse, on a computer and a phone.
// NODE_PATH needs playwright; CHROMIUM_PATH picks the browser; SHOTS saves pictures.
const { chromium } = require('playwright'), path = require('path'), assert = require('assert');
(async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || '/usr/bin/google-chrome', args: ['--no-sandbox'] });
  const page = await browser.newPage({ viewport: { width: 1280, height: 800 } }), errs = []; page.on('pageerror', e => errs.push(String(e)));
  const shot = n => process.env.SHOTS ? page.screenshot({ path: `${process.env.SHOTS}/${n}.png` }) : 0;
  await page.goto('file://' + path.resolve(__dirname, '../index.html'));
  await page.evaluate(() => { createLeague(0, 1, 1); L.mode = 'franchise'; L.phase = 'reg'; Object.assign(L.set, { q: 180, kr: 0, rep: 0, pu: 0, sound: 0, crowd: 0 }); L.seen = 20; Game.start(myGame()); closeModal(); });
  const line = async (o = {}) => { await page.evaluate(o => { const G = Game.G, m = Game.mine; clearTimeout(Game.tm); closeModal(); F.reset0(); F.st = 'idle'; Object.assign(G, { poss: m, q: 1, t: 150, yl: 40, dn: 1, tg: 10, phase: 'play', over: false, newQ: false, ht: 0, toss: 0, on: 0, pend: 0, runoff: 0, running: false, to: [3, 3], sc: [0, 0], used: {}, drive: { n: 1, y: 40, kr: 0 } }, o); const f = F.autoPlay; do Game.next(); while (F.play.scr && !F.clearTrick() && (F.st = 'idle')); }, o); await page.waitForFunction(() => F.ready()); await page.waitForTimeout(350); };
  const over = () => page.waitForFunction(() => !['live', 'air'].includes(F.st), null, { timeout: 20000 }), left = () => page.locator('#pre [data-a=tricks] b').innerText();
  const fits = async n => { const bad = await page.evaluate(() => [...document.querySelectorAll('#panel .trkp button,#pre button')].filter(b => b.offsetParent).filter(b => { if (innerHeight > innerWidth) b.scrollIntoView({ block: 'nearest' }); const r = b.getBoundingClientRect(); return r.left < 0 || r.right > innerWidth + 1 || r.top < 0 || r.bottom > innerHeight + 1 || b.scrollWidth > b.clientWidth + 14; }).map(b => b.innerText)); assert.equal(bad.join(' | '), '', n + ': every button fits'); };
  await line(); assert.equal(await left(), '3'); await shot('1-before'); await page.click('#pre [data-a=tricks]'); await page.waitForTimeout(150); await shot('2-menu'); await fits('computer');
  for (const [i, k] of ['flea', 'reverse', 'hbpass', 'double', 'statue', 'qbcatch'].entries()) {
    await line(i === 3 ? { q: 2 } : { q: i < 3 ? 1 : 2 }); assert.equal(await left(), String(3 - i % 3)); await page.keyboard.press('k'); await page.click(`#panel [data-a="trick|${k}"]`); await page.waitForTimeout(120); assert.equal(await page.evaluate(() => F.trk.k), k); assert.equal(await page.locator('#panel .trkp').count(), 0); await shot('3-' + k);
    // a real press, pull back and let go, once the thrower has the ball
    await page.mouse.move(620, 420); await page.mouse.down(); await page.waitForTimeout(500); await shot('4-' + k + '-early'); const pass = !/reverse|statue/.test(k);
    await page.waitForFunction(() => F.trk?.ready || F.st !== 'live', null, { timeout: 8000 }); if (pass) { await page.waitForTimeout(400); await page.mouse.move(720, 440, { steps: 4 }); await page.waitForTimeout(80); await shot('5-' + k); } else await shot('5-' + k); await page.mouse.up(); await over(); console.log(k, await page.evaluate(() => [F.res.k, F.res.y, F.qb.p.pos, F.msg?.t].join(' ')));
  }
  await line({ q: 2 }); assert.equal(await left(), '0'); await page.keyboard.press('k'); assert.equal(await page.locator('#panel .call:disabled').count(), 6, 'no trick plays left'); await page.click('#panel [data-a="screenplay|backscreen"]'); await page.waitForTimeout(120); await shot('6-screen'); await page.keyboard.press('k'); await page.click('#panel [data-a=trkplain]'); assert(!await page.evaluate(() => F.play.scr));
  await line({ q: 3 }); for (const [w, h, n] of [[390, 844, 'phone'], [844, 390, 'phone-wide'], [360, 640, 'small']]) { await page.setViewportSize({ width: w, height: h }); await line({ q: 3 }); await shot('7-' + n); await fits(n); await page.click('#pre [data-a=tricks]'); await page.waitForTimeout(150); await shot('8-' + n + '-menu'); if (n !== 'small') await fits(n); await page.click('#panel [data-a="trick|flea"]'); await page.waitForTimeout(120); await shot('9-' + n + '-picked'); }
  assert.deepEqual(errs, []); console.log('tricks in the browser: ok'); await browser.close();
})().catch(e => { console.error(e); process.exit(1); });
