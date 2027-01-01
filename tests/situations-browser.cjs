// Situation plays, the backups button and an exhibition moment in a real browser. NODE_PATH needs playwright; SHOTS saves pictures.
const { chromium } = require('playwright'), path = require('path'), assert = require('assert');
(async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || '/opt/pw-browsers/chromium', args: ['--no-sandbox'] });
  const page = await browser.newPage({ viewport: { width: 1280, height: 800 } }), errs = []; page.on('pageerror', e => errs.push(String(e.stack)));
  const shot = n => process.env.SHOTS ? page.screenshot({ path: `${process.env.SHOTS}/${n}.png` }) : 0, ev = (f, a) => page.evaluate(f, a);
  await page.goto('file://' + path.resolve(__dirname, '../index.html'));
  await ev(() => { createLeague(0, 1, 1); L.mode = 'franchise'; L.phase = 'reg'; Object.assign(L.set, { q: 180, kr: 0, rep: 0, pu: 0, sound: 0, crowd: 0 }); L.seen = 20; Game.start(myGame()); closeModal(); });
  const line = async (o = {}) => { await ev(o => { const G = Game.G, m = Game.mine; clearTimeout(Game.tm); closeModal(); F.reset0(); F.st = 'idle'; if (o.diff) { const d = o.diff; o.sc = m ? [0, d] : [d, 0]; if (d < 0) o.sc = m ? [-d, 0] : [0, -d]; delete o.diff; } Object.assign(G, { poss: m, q: 1, t: 150, yl: 40, dn: 1, tg: 10, phase: 'play', over: false, newQ: false, ht: 0, toss: 0, on: 0, pend: 0, runoff: 0, ro: 0, running: false, to: [3, 3], sc: [0, 0], used: {}, drive: { n: 1, y: 40, kr: 0 } }, o); Game.next(); }, o); await page.waitForTimeout(200); };
  const fits = async n => { const bad = await ev(() => [...document.querySelectorAll('#panel .trkp button,#pre button')].filter(b => b.offsetParent).filter(b => { if (innerHeight > innerWidth) b.scrollIntoView({ block: 'nearest' }); const r = b.getBoundingClientRect(); return r.left < 0 || r.right > innerWidth + 1 || r.top < 0 || r.bottom > innerHeight + 1; }).map(b => b.innerText)); assert.equal(bad.join(' | '), '', n + ': every button fits'); };
  const list = () => ev(() => sitList(Game.G, F.two).map(p => p.k).join());
  await line(); console.log('1st and 10:', await list() || 'none'); assert.equal(await page.locator('#pre .sitb').count(), 0);
  await line({ dn: 3, tg: 8 }); console.log('3rd and 8:', await list()); await shot('1-third'); await page.click('#pre .sitb'); await page.waitForTimeout(150); await shot('2-list'); await fits('list'); await page.click('#panel [data-a="sit|sticks"]'); await page.waitForTimeout(150); await shot('3-sticks');
  await line({ q: 4, t: 60, diff: -4, yl: 50 }); console.log('two-minute:', await list());
  await line({ q: 4, t: 60, diff: 7, yl: 50 }); console.log('ahead late:', await list());
  await line({ q: 3, yl: 97, tg: 3, dn: 2 }); console.log('goal line:', await list());
  // Hail Mary: the coach calls it, and a real throw
  const tally = {}; for (let i = 0; i < 24; i++) {
    await line({ q: 4, t: 4, diff: -4, yl: 52, dn: 2 }); assert.equal(await ev(() => F.play.sit), 'hail'); if (!i) { await shot('4-hail'); await fits('hail'); }
    const r = await ev(() => { F.lineT = 1; F.snap(); let t = 0, sacked = 0; const dt = 1 / 60; while (F.st === 'live' && t < 6) { F.update(dt); t += dt; if (F.st === 'live' && t > 3.3) { F.throwIt(114, 26); break; } } const th = F.st === 'air', tt = t; let n = 0; while (F.st === 'air' && n++ < 2000) F.update(dt); return [F.res?.k, F.msg?.t, tt.toFixed(1), F.st, th]; }); const w = r[1] || 'Caught short of the end zone'; tally[w] = (tally[w] || 0) + 1; if (!i) { console.log(r.join()); await shot('5-hail-down'); }
  } console.log('Hail Mary x24:', JSON.stringify(tally));
  // spike
  await line({ q: 4, t: 40, diff: -4, yl: 60 }); const sp = await ev(() => { Game.G.ro = 11; const a = [Game.G.t, Game.G.dn]; Game.act.spike(); return [...a, Game.G.t, Game.G.dn]; }); console.log('spike: clock, down', sp.join()); assert(sp[2] > sp[0] && sp[3] === 2);
  // backups
  await line({ q: 2, diff: 28 }); await ev(() => Game.act.menu()); assert.equal(await page.locator('#sheet [data-a=bench]').count(), 0, 'not in the first half'); await line({ q: 3, diff: 20 }); await ev(() => Game.act.menu()); assert.equal(await page.locator('#sheet [data-a=bench]').count(), 0, 'not at 20');
  for (const d of [21, -21]) {
    await line({ q: 3, diff: d }); await ev(() => Game.act.menu()); await page.waitForTimeout(200); if (d > 0) await shot('6-menu'); const who = () => ev(() => POS.filter(k => k !== 'K').flatMap(k => Game.G.tm[Game.mine].lu[k].map(p => p.id))), a = await who(); await page.click('#sheet [data-a=bench]'); await page.waitForTimeout(250); const b = await who(); console.log('starters still in:', b.filter(x => a.includes(x)).length, 'of', a.length, 'men on field', b.length); assert.equal(b.filter(x => a.includes(x)).length, 0); assert.equal(b.length, a.length); if (d > 0) await shot('7-backups');
    assert.equal(await ev(() => roster(Game.G.tm[Game.mine].tid).filter(p => p.rest).length), 0, 'nobody left marked'); await ev(() => { subOut(Game.G, Game.mine); }); assert.deepEqual(await who(), b); if (d > 0) { await ev(() => { Game.keep(); Game.resume(); }); await page.waitForTimeout(200); assert.deepEqual(await who(), b, 'after a reload'); }
    await ev(() => { closeModal(); Game.act.menu(); }); await page.click('#sheet [data-a=bench]'); await page.waitForTimeout(150); assert.deepEqual((await who()).sort(), a.sort());
  }
  // the other team's ball: their Hail Mary, and a game simulated to the end with backups in
  const end = await ev(() => { const G = Game.G, c = {}; for (let i = 0; i < 200; i++) { Object.assign(G, { poss: 1 - Game.mine, q: 2, t: 4, yl: 50, dn: 2, tg: 10, phase: 'play', over: false, pend: 0, drive: { n: 1, y: 40, kr: 0 }, played: G.played || 1 }); simStep(G); c[G.lp?.k] = (c[G.lp?.k] || 0) + 1; } return c; }); console.log('their last snap x200:', JSON.stringify(end));
  // moments
  await ev(() => { window.moment = (id, kick = 1) => { if (R23.ex) r23ExExit(); UI.r23ex = null; UI.c271League = id[0] === 'c' ? 'college' : 'nfl'; UI.bsCh = id; UI.bsPick = null; ACT.bsgo(); if (kick) ACT.bskick(); }; });
  await ev(() => { clearTimeout(Game.tm); closeModal(); moment('nhail', 0); }); await page.waitForTimeout(400); await shot('8-intro'); await ev(() => ACT.bskick()); await page.waitForTimeout(900); await shot('9-moment'); console.log('moment:', await ev(() => [F.play?.label, $('#sb .bs-badge')?.innerText, F.st].join(' / '))); assert.equal(await ev(() => F.play?.sit), 'hail');
  await ev(() => Game.act.menu()); await page.click('#sheet [data-a=bsagain]'); await page.waitForTimeout(500); assert.equal(await ev(() => F.play?.sit), 'hail', 'started over');
  for (const ch of await ev(() => [...BS_CH.nfl, ...BS_CH.college].filter(c => c.at).map(c => c.id))) { const r = await ev(id => { moment(id); const G = Game.G; return [id, F.st, F.play?.sit || '-', G.poss === Game.mine ? 'ours' : 'theirs', bsNeed(G, Game.mine), sitWords(sitOf(G), G)].join(' | '); }, ch); console.log(r); }
  for (const [w, h, n] of [[844, 390, 'phone-wide'], [390, 844, 'phone']]) { await page.setViewportSize({ width: w, height: h }); await ev(() => moment('nhail')); await page.waitForTimeout(700); await shot('10-' + n); await fits(n); await page.waitForTimeout(3000); await page.click('#pre .sitb'); await page.waitForTimeout(150); await shot('11-' + n); await fits(n + ' list'); }
  assert.deepEqual(errs, []); console.log('situations in the browser: ok'); await browser.close();
})().catch(e => { console.error(e); process.exit(1); });
