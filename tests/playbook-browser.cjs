// The three formations in a real browser: lined up, New play, a throw and a handoff, on a computer and a phone.
// NODE_PATH needs playwright; CHROMIUM_PATH picks the browser; SHOTS saves pictures.
const { chromium } = require('playwright'), path = require('path'), assert = require('assert');
(async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || '/usr/bin/google-chrome', args: ['--no-sandbox'] });
  const page = await browser.newPage({ viewport: { width: 1200, height: 800 } }), errs = []; page.on('pageerror', e => errs.push(String(e)));
  const shot = n => process.env.SHOTS ? page.screenshot({ path: `${process.env.SHOTS}/${n}.png` }) : 0;
  await page.goto('file://' + path.resolve(__dirname, '../index.html'));
  await page.evaluate(() => { createLeague(0, 1, 1); L.mode = 'franchise'; L.phase = 'reg'; Object.assign(L.set, { q: 180, kr: 0, rep: 0, pu: 0, sound: 0, crowd: 0 }); L.seen = 20; Game.start(myGame()); closeModal(); window.realAuto = F.autoPlay; });
  // Lines up in one play through the game's own flow.
  const line = async (n, run = 'inside', side = 1) => { await page.evaluate(([n, run, side]) => { const G = Game.G, m = Game.mine; clearTimeout(Game.tm); closeModal(); F.reset0(); F.st = 'idle'; Object.assign(G, { poss: m, q: 1, t: 150, yl: 40, dn: 1, tg: 10, phase: 'play', over: false, newQ: false, ht: 0, toss: 0, on: 0, pend: 0, runoff: 0, running: false, to: [3, 3], sc: [0, 0], used: {}, drive: { n: 1, y: 40, kr: 0 } }); const p = PLAYS.find(p => p.n === n); F.autoPlay = () => ({ ...p, r: { ...p.r, R: BACKS[p.b[0]] }, back: p.b[0], run, gun: true, side }); Game.next(); F.autoPlay = window.realAuto; }, [n, run, side]); await page.waitForFunction(() => F.ready()); await page.waitForTimeout(500); };
  const over = () => page.waitForFunction(() => !['live', 'air'].includes(F.st), null, { timeout: 20000 });
  for (const [n, run, side] of [['ycross', 'dive', 1], ['sail', 'counter', 1], ['scissors', 'cutback', -1], ['waggle', 'counter', -1]]) {
    await line(n, run, side); await shot(n); assert.equal(await page.evaluate(() => F.play.n), n);
    const y = await page.evaluate(() => F.ents.map(e => e.y)), f = await page.evaluate(() => F.play.f); await page.click('#pre [data-a=newplay]'); await page.waitForTimeout(150);
    const now = await page.evaluate(() => ({ n: F.play.n, f: F.play.f, y: F.ents.map(e => e.y) })); assert.notEqual(now.n, n, 'New play changes the play'); assert.equal(now.f, f, 'and keeps the formation'); assert(y.every((v, i) => Math.abs(v - now.y[i]) < .5));
    await line(n, run, side); await page.evaluate(() => F.snap()); await page.waitForTimeout(1300); await shot(n + '-pass'); await page.evaluate(() => { if (F.st === 'live' && F.passing) { const w = F.where(F.te, .7); F.throwIt(w[0], w[1], false); } }); await over();
    await line(n, run, side); await page.evaluate(() => F.snap(true)); await page.waitForTimeout(700); await shot(n + '-run'); await over();
  }
  await page.setViewportSize({ width: 390, height: 844 }); await line('sail', 'counter'); await shot('phone-sail');
  await page.setViewportSize({ width: 844, height: 390 }); await line('waggle', 'dive'); await shot('phone-wide-waggle');
  assert.deepEqual(errs, []); console.log('playbook in the browser: ok'); await browser.close();
})().catch(e => { console.error(e); process.exit(1); });
