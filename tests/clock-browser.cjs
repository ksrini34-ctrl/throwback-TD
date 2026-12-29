// The clock between plays, in a real browser: it runs down a few seconds, then stands still until the next snap, on both sides of the ball.
// NODE_PATH needs playwright; CHROMIUM_PATH picks the browser; SHOTS saves pictures.
const { chromium } = require('playwright'), path = require('path'), assert = require('assert');
(async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || '/usr/bin/google-chrome', args: ['--no-sandbox'] });
  const page = await browser.newPage({ viewport: { width: 1200, height: 800 } }), errs = []; page.on('pageerror', e => errs.push(String(e)));
  const shot = n => process.env.SHOTS ? page.screenshot({ path: `${process.env.SHOTS}/${n}.png` }) : 0, clock = () => page.evaluate(() => document.querySelector('#sb .ck').textContent);
  const secs = t => { const [m, s] = t.split(':'); return m * 60 + +s; }, watch = async (ms, step = 100) => { const a = [], end = Date.now() + ms; while (Date.now() < end) { a.push(secs(await clock())); await page.waitForTimeout(step); } return a; };
  const falls = a => a.every((v, i) => !i || v <= a[i - 1]);
  await page.goto('file://' + path.resolve(__dirname, '../index.html'));
  await page.evaluate(() => { createLeague(0, 1, 1); L.mode = 'franchise'; L.phase = 'reg'; Object.assign(L.set, { q: 180, kr: 0, rep: 0, pu: 0, sound: 0, crowd: 0 }); L.seen = 20; const g = myGame(); Game.start(g); closeModal(); });
  // Puts the game at a chosen moment; mine: your ball.
  const at = o => page.evaluate(o => { const G = Game.G, m = Game.mine; clearTimeout(Game.tm); closeModal(); F.reset0(); F.st = 'idle'; Object.assign(G, { poss: o.mine ? m : 1 - m, q: o.q || 1, t: o.t, yl: 40, dn: 1, tg: 10, phase: 'play', over: false, newQ: false, ht: 0, toss: 0, on: 0, pend: 0, runoff: 0, running: !!o.mine, to: [3, 3], sc: [0, 0], drive: { n: 1, y: 40, kr: 0 } }); if (o.mine) Game.next(); else { Game.lg = []; Game.paused = false; Game.oppDraw(); } }, o);
  // Your ball: 11 seconds run off in view, then the clock holds as long as you like.
  await at({ mine: 1, t: 120 }); let a = await watch(1800);
  assert(a[0] > 112, 'starts near 2:00, was ' + a[0]); assert(new Set(a).size > 5 && falls(a), 'counts down in view: ' + a); assert.equal(a.at(-1), 109);
  await shot('offense'); a = await watch(5000, 500); assert(a.every(v => v === 109), 'holds before the snap: ' + a);
  await page.evaluate(() => Game.act.timeout()); assert.equal(secs(await clock()), 120, 'a timeout after the hold gives the seconds back'); a = await watch(1000); assert(a.every(v => v === 120));
  // A timeout and a snap while it still runs.
  await at({ mine: 1, t: 120 }); await page.waitForTimeout(500); await page.evaluate(() => Game.act.timeout()); a = await watch(1200); assert(a.every(v => v === 120), 'timeout during the count: ' + a);
  await at({ mine: 1, t: 120 }); await page.waitForFunction(() => F.ready()); await page.evaluate(() => F.snap(true)); a = await watch(300); assert(a[0] <= 109, 'a quick snap costs the same seconds: ' + a);
  // Their ball: a fixed gain so each step is the same.
  await page.evaluate(() => { window.realStep = simStep; simStep = G => { if (G.pend) return realStep(G); say(G, 'Test back runs for 3'); applyPlay(G, { k: 'run', y: 3, secs: 11, car: G.tm[G.poss].lu.RB[0] }); }; });
  const step = () => page.evaluate(() => Game.oppStep()), plays = () => page.evaluate(() => Game.G.plays);
  await at({ t: 170 }); let n = await plays(); await step(); a = await watch(2000); assert(new Set(a).size > 5 && falls(a) && a.at(-1) === 159, 'their play counts down: ' + a); await shot('defense');
  a = await watch(700); assert(a.every(v => v === 159) && await plays() === n + 1, 'holds so you can read: ' + a); await page.waitForTimeout(1100); assert.equal(await plays(), n + 2, 'the drive goes on by itself');
  await at({ t: 170 }); n = await plays(); await step(); await page.click('#panel [data-a=one]'); assert.equal(await plays(), n + 2, 'Next play moves on at once');
  await page.click('#panel [data-a=pause]'); await page.waitForTimeout(3500); assert.equal(await plays(), n + 2, 'Pause stops it');
  // Late in the half: more time to use a timeout, and it gives the seconds back.
  await at({ t: 100, q: 2 }); n = await plays(); await step(); await page.waitForTimeout(4000); assert.equal(await plays(), n + 1, 'waits longer when a timeout helps'); await shot('defense-timeout');
  await page.click('#panel [data-a=timeout]'); assert.equal(secs(await clock()), 98); await page.waitForTimeout(700); assert.equal(await plays(), n + 1); await page.waitForTimeout(1000); assert.equal(await plays(), n + 2, 'goes on after the timeout');
  // The half would run out: nothing moves until you choose.
  await at({ t: 9, q: 2 }); n = await plays(); await step(); await page.waitForTimeout(6000); assert.equal(await plays(), n + 1); assert.equal(await page.evaluate(() => Game.G.pend > 0 && Game.G.q), 2, 'waits for your answer'); await shot('defense-half');
  await page.click('#panel [data-a=timeout]'); await page.waitForTimeout(300); assert.equal(await page.evaluate(() => Game.G.q), 2); assert.equal(secs(await clock()), 3);
  await at({ t: 9, q: 2 }); await step(); await page.click('#panel [data-a=one]'); await page.waitForTimeout(200); assert.equal(await page.evaluate(() => Game.G.q), 3, 'Let it run ends the half');
  // With no timeouts left there is nothing to wait for.
  await at({ t: 9, q: 2 }); await page.evaluate(() => { Game.G.to = [0, 0]; Game.oppStep(); }); await page.waitForTimeout(5500); assert.equal(await page.evaluate(() => Game.G.q), 3, 'no timeouts, no waiting');
  if (process.env.SHOTS) { await page.setViewportSize({ width: 390, height: 844 }); await at({ t: 9, q: 2 }); await step(); await page.waitForTimeout(400); await shot('phone-half'); await at({ t: 100, q: 2 }); await step(); await page.waitForTimeout(400); await shot('phone-timeout'); await page.setViewportSize({ width: 844, height: 390 }); await at({ t: 100, q: 2 }); await step(); await page.waitForTimeout(400); await shot('phone-wide'); }
  assert.deepEqual(errs, []); console.log('clock between plays: ok'); await browser.close();
})().catch(e => { console.error(e); process.exit(1); });
