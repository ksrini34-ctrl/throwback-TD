// Real browser: a late field goal to win or tie, kicked without the player, in NFL My Career, College My Career and Coach Career. Run: node tests/lastkick-browser.cjs   (needs playwright; CHROMIUM_PATH picks the browser)
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path'), assert = require('assert'), root = path.resolve(__dirname, '..'), out = process.env.SHOTS || '/tmp/lastkick';
const TYPES = { html: 'text/html', js: 'text/javascript', css: 'text/css', png: 'image/png', woff2: 'font/woff2' };
(async () => {
  fs.mkdirSync(out, { recursive: true }); const srv = http.createServer((q, r) => { let p = path.normalize(q.url.split('?')[0]); if (p === '/') p = '/index.html'; fs.readFile(path.join(root, p), (e, b) => { r.writeHead(e ? 404 : 200, { 'content-type': TYPES[p.split('.').pop()] || 'text/plain' }); r.end(e ? '' : b); }); }); await new Promise(k => srv.listen(0, '127.0.0.1', k));
  const browser = await chromium.launch({ ...(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {}), args: ['--no-sandbox'] });
  await Promise.all(['nfl', 'college', 'coach'].map(async mode => {
    const errs = [], page = await browser.newPage({ viewport: mode === 'college' ? { width: 390, height: 844 } : { width: 1200, height: 800 } }); page.setDefaultTimeout(20000); page.on('pageerror', e => errs.push(String(e))); await page.goto('http://localhost:' + srv.address().port + '/');
    const play = () => page.evaluate(mode => {
      if (mode === 'college') c270StartCareer({ tid: 5, diff: 1, style: 'realistic', career: true, name: 'Test Passer', talent: 3 });
      else { UI.opt = { ...OPT_BASE, stories: 0, life: 0 }; v2NewSetup(mode === 'nfl' ? 'player' : 'coach'); if (mode === 'nfl') { UI.v2.tier = 'great'; UI.v2.atts = v2SeedBuild(v2Tier()); } ACT.v2begin(); const c = v2Career(); if (mode === 'nfl') c.rookieSigned = true; UI.onClose = null; closeModal(); let n = 0; while (!myGame() && n++ < 9) { c.event = null; ACT.v2advance(); UI.onClose = null; closeModal(); } c.event = null; }
      const p = v2QB?.(); if (p) p.inj = null; L.seen = 20; const g = myGame(); Game.start(g); UI.onClose = null; closeModal(); clearTimeout(Game.tm);
    }, mode);
    await play(); await page.waitForFunction(() => !$('#game').hidden);
    // o: the situation; lead: ours; ran: the clock is running, so time comes off before the next snap
    const at = (o, lead, ran) => page.evaluate(([o, lead, ran]) => { clearTimeout(Game.tm); const G = Game.G, m = Game.mine; Object.assign(G, { over: false, poss: m, phase: 'play', dn: 1, tg: 10, yl: 85, q: 4, t: 30, running: !!ran, on: 0, pend: 0, newQ: false, toss: 0, ht: 0, otp: 0, po: false, to: [0, 0], ...o }); G.sc = [20, 20]; G.sc[m] += lead; G.drive = { n: 4, y: 40, kr: 0 }; F.st = 'idle'; Game.paid = 0; Game.next(); }, [o, lead, ran]);
    const st = () => page.evaluate(() => ({ st: F.st, kind: F.st === 'kick' && F.K.kind, t: Game.G.t, btn: !!document.querySelector('#sb [data-a="fg"]'), over: Game.G.over, sc: Game.G.sc[Game.mine] }));
    const make = async (what, over) => { let s = await st(); const had = s.sc; assert(s.st === 'kick' && s.kind === 'fg', what + ': the kick is up ' + JSON.stringify(s)); assert(await page.evaluate(() => { const K = F.K; if (!K.auto) return false; K.auto.good = true; K.t = .5; F.kickTap(); return K.ph === 0; }), what + ': he kicks by himself, taps do nothing'); await page.waitForFunction(() => F.st !== 'kick'); s = await st(); assert.equal(s.sc, had + 3, what + ': three points'); if (over) await page.waitForFunction(() => Game.G.over); };
    // tied, first down, half a minute left: the button is there and it kicks
    await at({}, 0); await page.waitForFunction(() => F.st === 'pre'); assert((await st()).btn, 'Kick button'); await page.screenshot({ path: `${out}/${mode}-button.png` }); await page.click('#sb [data-a="fg"]'); await page.screenshot({ path: `${out}/${mode}-kick.png` }); await make('early down', false);
    await play(); await at({ dn: 2, tg: 7, t: 12, to: [2, 2] }, -3, true); await page.waitForFunction(() => F.st === 'pre'); assert.deepEqual(await page.evaluate(() => [Game.G.to[Game.mine], Math.round(Game.G.t)]), [1, 12], 'down three: a timeout first');
    await play(); await at({ dn: 2, tg: 7, t: 12, to: [2, 2] }, 0, true); await make('tied with timeouts: the clock runs, then the kick', true);
    if (mode === 'college') {
      await play(); await at({ dn: 4, tg: 5, t: 100, q: 1 }, 0); assert.deepEqual(await page.evaluate(() => [...document.querySelectorAll('#panel [data-a]')].map(b => b.dataset.a).filter(a => ['go4', 'fg', 'simfg'].includes(a))), ['go4', 'fg'], 'fourth down: your choice'); await page.click('#panel [data-a=fg]'); await make('fourth down in college', false);
      await play(); await at({ phase: 'pat', yl: 100, q: 1, t: 100 }, 0); await page.click('#panel [data-a=xp]'); assert(await page.evaluate(() => F.K.auto && F.K.kind === 'xp'), 'extra point by himself');
      await page.evaluate(() => { const c = L.collegeCareer; delete L.collegeCareer; F.st = 'idle'; F.kick('fg'); window.aim = !F.K.auto; L.collegeCareer = c; }); assert(await page.evaluate(() => window.aim), 'other modes still aim');
    }
    if (mode !== 'college') {
      await play(); await at({ dn: 2, tg: 7, t: 13 }, 0, true); await make('last seconds, second down: the coach sends the kicker', true);
      await play(); await at({ dn: 3, tg: 7, t: 5 }, -3); await make('down three, this one ties', false);
      await play(); await at({ dn: 4, tg: 7, t: 20 }, -1); await make('fourth down, down one', false);
      await play(); await at({ t: 30 }, -6); await page.waitForFunction(() => F.st === 'pre'); assert(!(await st()).btn, 'down six: no field goal'); await at({ t: 5 }, -6); assert.notEqual((await st()).st, 'kick', 'down six at the end: a play');
      await at({ t: 200, dn: 2 }, 0); assert.notEqual((await st()).st, 'kick', 'plenty of time: a play'); await at({ t: 5, q: 1 }, 0); assert.notEqual((await st()).st, 'kick', 'first quarter: a play');
      await at({ t: 5, q: 2 }, -10); assert(await page.evaluate(() => Game.G.log.slice(-3).some(l => /yard field goal|misses from/.test(l.x))), 'before halftime the coach takes the points');
    }
    assert.deepEqual(errs, []); console.log('PASS ' + mode); await page.close();
  }));
  await browser.close(); srv.close();
})().catch(e => { console.error(e); process.exit(1); });
