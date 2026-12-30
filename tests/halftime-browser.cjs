// Real browser: the halftime page in Franchise (a bot plays the first half on the field), My Career, Coach Career, College My Career and two people on one device.
// Run: NODE_PATH=<global node_modules> node tests/halftime-browser.cjs   (CHROMIUM names a browser, SHOTS keeps pictures)
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path'), assert = require('assert'), root = path.resolve(__dirname, '..'), out = process.env.SHOTS;
const TYPES = { html: 'text/html', js: 'text/javascript', css: 'text/css', png: 'image/png', woff2: 'font/woff2' };
(async () => {
  if (out) fs.mkdirSync(out, { recursive: true }); const srv = http.createServer((q, r) => { let p = path.normalize(q.url.split('?')[0]); if (p === '/') p = '/index.html'; fs.readFile(path.join(root, p), (e, b) => { r.writeHead(e ? 404 : 200, { 'content-type': TYPES[p.split('.').pop()] || 'text/plain' }); r.end(e ? '' : b); }); }); await new Promise(k => srv.listen(0, '127.0.0.1', k));
  const browser = await chromium.launch({ ...(process.env.CHROMIUM ? { executablePath: process.env.CHROMIUM } : {}), args: ['--no-sandbox'] });
  await Promise.all(['franchise', 'player', 'coach', 'college', 'local'].map(async mode => {
    const errs = [], page = await browser.newPage({ viewport: { width: 1280, height: 800 } }); page.setDefaultTimeout(90000); page.on('pageerror', e => errs.push(String(e.stack || e))); await page.goto('http://localhost:' + srv.address().port + '/'); const it = (f, a) => page.evaluate(f, a), shot = async n => out && page.screenshot({ path: `${out}/${mode}-${n}.png` });
    await it(mode => {
      const safe = Safe.fail; window.bad = []; Safe.fail = function (e) { bad.push(String(e?.stack || e)); return safe.apply(this, arguments); };
      if (mode === 'franchise') { UI.modePick = 'franchise'; slot = freeSlot(); createLeague(3, 1, 1); L.mode = 'franchise'; Tut.off?.(); kickoffSeason(); }
      else if (mode === 'local') { UI.r23ex = { src: 'nfl', mine: 3, opp: 8, home: 1, q: 120, kit: 'home', diff: 1, style: 'realistic', local: 1 }; R23.ex = { L, id: NEXT_ID, slot }; window.exg = r23ExBuild(UI.r23ex); }
      else if (mode === 'college') c270StartCareer({ tid: 5, diff: 1, style: 'realistic', career: true, name: 'Test Passer', talent: 3 });
      else { UI.opt = { ...OPT_BASE, stories: 0, life: 0 }; v2NewSetup(mode); if (mode === 'player') { UI.v2.tier = 'great'; UI.v2.atts = v2SeedBuild(v2Tier()); } else UI.v2.role = 'oc'; ACT.v2begin(); const c = v2Career(); if (mode === 'player') { c.rookieSigned = true; c.voiced = 1; } UI.onClose = null; closeModal(); let n = 0; while (!myGame() && n++ < 9) { c.event = null; ACT.v2advance(); UI.onClose = null; closeModal(); } c.event = null; if (mode === 'player') c.tr = 75; }
      if (L.inbox) L.inbox = []; Object.assign(L.set, { q: 120, sound: 0, rep: 0 }); L.seen = 20; const p = v2QB?.(); if (p) p.inj = null; UI.onClose = null; closeModal(); Game.start(window.exg || myGame()); UI.onClose = null; closeModal();
      if (mode !== 'franchise') { clearTimeout(Game.tm); F.st = 'idle'; F.ents = []; const G = Game.G; while (G.q < 3) simStep(G); Game.next(); return; }
      // the bot: hands off or throws to somebody after a moment, on a field that runs faster than real time
      const up = F.update; F.update = function (dt) { for (let i = 0; i < 6 && F.on; i++) up.call(this, dt); };
      window.bot = setInterval(() => { if (Game.G.ht || $('#game').hidden) return; if (!$('#modal').hidden) return closeModal(); if (F.st === 'pre') F.snap(!F.ret && Math.random() < .5); else if (F.st === 'live' && F.passing && F.carrier === F.qb && F.t0 > 1) { const e = F.elig[Math.floor(Math.random() * 4)]; F.throwIt(e.x + e.vx, e.y + e.vy, false); } else if (F.st === 'kick' && F.K.t > .5 && F.K.ph < 2) F.kickTap(); else if (Game.G.poss !== Game.mine) document.querySelector('#panel [data-a=one]')?.click(); else if (F.st === 'idle') (document.querySelector('#panel .call.cp') || document.querySelector('#panel .call'))?.click(); }, 60);
    }, mode);
    if (mode === 'local') { await page.waitForSelector('#panel .hta, #panel [data-a=c270handoff]'); if (await page.$('[data-a=c270handoff]')) await page.click('[data-a=c270handoff]'); }
    await page.waitForSelector('#panel .hta'); await page.waitForTimeout(400); await shot('open'); assert.match(await page.textContent('#panel [data-a=half]'), /Starts in/, 'it starts by itself');
    const G = () => it(() => ({ adj: Game.G.adj, hs: Game.G.hs, mine: Game.mine, box: Game.G.tm[Game.mine].lu.QB.map(p => Game.G.box[p.id]) })), g = await G(), h = g.hs[g.mine], pa = g.box.reduce((a, b) => a + (b?.pa || 0), 0); assert.equal((h.s || 0) + (h.d || 0), pa, 'every throw is counted'); console.log(mode, JSON.stringify(h), JSON.stringify(g.adj));
    const rate = () => it(() => { const m = Game.mine, s = Game.G.tm[m], e = p => s.e(p, 'pbk'); adjOn(Game.G); return { pb: s.pb, one: e(s.lu.OT[0]), runD: s.runD, cov: s.cov, deep: s.deep || 1 }; });
    if (mode === 'player') { assert.equal(await page.locator('#panel [data-a^=htset]').count(), 0, 'the coach decides'); await page.locator('#panel [data-a^=htask]').first().click(); assert.match(await page.textContent('#panel .htsay'), /do it your way|stay with my plan/); assert.equal(await page.locator('#panel [data-a^=htask]').count(), 0, 'one thing only'); }
    else if (mode === 'college') assert(await page.locator('#panel [data-a^=htset]').count() === 0);
    else {
      if (mode === 'coach') assert.equal(await page.locator('#panel [data-a^="htset|def"]').count(), 0, 'a coordinator leaves the defense alone');
      const a = await rate(); await page.click('#panel [data-a="htset|prot|max"]'); const b = await rate(); assert(b.pb > a.pb + .4 && b.one > a.one, 'extra help lifts pass blocking ' + JSON.stringify([a, b])); await page.click('#panel [data-a="htset|atk|deep"]'); assert((await rate()).deep > a.deep, 'more deep plays');
      if (mode !== 'coach') { await page.click('#panel [data-a="htset|def|run"]'); const c = await rate(); assert(c.runD > a.runD && c.cov < a.cov, 'stopping the run costs coverage'); } await page.locator('#panel [data-a^="htset|feat"]').nth(1).click(); await page.waitForTimeout(1500); assert.match(await page.textContent('#panel [data-a=half]'), /When you are ready/, 'touching it stops the count');
      if (mode === 'local') { await page.click('#panel [data-a^=htteam]:not(.on)'); await page.click('#panel [data-a="htset|atk|run"]'); const x = await it(() => Game.G.adj.map(a => a.atk)); assert.deepEqual(x.sort(), ['deep', 'run'], 'both people choose'); }
    }
    await shot('picked'); for (const [n, w, hh] of [['phone', 390, 844], ['wide', 844, 390]]) { await page.setViewportSize({ width: w, height: hh }); await page.waitForTimeout(500); await shot(n); const o = await it(() => { const p = $('#panel .hta').getBoundingClientRect(), b = $('#panel [data-a=half]').getBoundingClientRect(); return { l: p.left, r: innerWidth - p.right, t: p.top, b: innerHeight - p.bottom, side: $('#panel .htb').scrollWidth - $('#panel .htb').clientWidth, go: b.top >= 0 && b.bottom <= innerHeight }; }); assert(o.l >= 0 && o.r >= 0 && o.t >= 0 && o.b >= 0 && o.side < 2 && o.go, n + ' fits ' + JSON.stringify(o)); } await page.setViewportSize({ width: 1280, height: 800 }); await page.waitForTimeout(400);
    await page.click('#panel [data-a="httab|st"]'); assert(await page.isVisible('#panel .hg')); await shot('stats'); const was = (await G()).adj; await page.click('#panel [data-a=half]'); assert.equal(await it(() => Game.G.ht), 0);
    if (mode === 'franchise') { // a reload in the third quarter keeps the changes, and the game comes to an end
      await page.waitForFunction(() => Game.G.q > 2 && L.live?.adj); await it(() => { clearTimeout(Game.tm); Game.keep(); Game.resume(); UI.onClose = null; closeModal(); Game.next(); }); assert.deepEqual((await G()).adj, was); assert((await rate()).deep > 1); await page.waitForFunction(() => $('#game').hidden, null, { timeout: 90000 }); }
    else { await it(() => Game.act.simrest()); await page.waitForFunction(() => $('#game').hidden); }
    assert.deepEqual(errs, []); assert.deepEqual(await it(() => bad), []); console.log('ok', mode); await page.close();
  }));
  console.log('PASS'); await browser.close(); srv.close();
})().catch(e => { console.error(e); process.exit(1); });
