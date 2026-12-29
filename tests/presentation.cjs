// Opens the main screens of every mode in a real browser, on five window sizes, and checks that nothing runs off the
// side, every button does something, and Escape leads back to the mode's home. Needs Playwright; CHROMIUM can name a browser.
const { chromium } = require('playwright'), path = require('path');
(async () => {
  const browser = await chromium.launch(process.env.CHROMIUM ? { executablePath: process.env.CHROMIUM } : {}), page = await browser.newPage(), errs = [];
  page.on('pageerror', e => errs.push(String(e))); await page.route(/^https?:/, r => r.abort());
  await page.goto('file://' + path.resolve(__dirname, '../index.html'));
  const make = {
    franchise: () => { createLeague(4, 1, 1); L.phase = 'reg'; }, today: () => { UI.nw = { today: true, real: true, tid: 0 }; R23.seedReal = true; createLeague(0, 1, 1); R23.seedReal = false; UI.nw = null; },
    college: () => collegeCreate(5, 1),
  }, open = {
    franchise: ['', "ACT.team(9)", "ACT.p(roster(me())[0].id)", "ACT.view('roster')", "ACT.view('trade')", "ACT.view('coach')", "ACT.view('coaching')", "ACT.staff('oc')", "ACT.coaches()", "ACT.view('more')", "ACT.c302team()", "ACT.polroster()", "ACT.polcompare(roster(me())[0].id)", "ACT.c302nflLeague('stats')", "ACT.c302nflLeague('history')"],
    today: ['', "ACT.p(roster(me())[0].id)", "ACT.nflsnapshot('own')", "ACT.c302nflLeague('stand')"],
    college: ['', "ACT.c260tab('roster')", "ACT.c260tab('settings')", "ACT.c302collegeLeague('stats')", "ACT.c270hub('directory')"],
  };
  const audit = () => {
    const R = $('#modal').hidden ? $('#app') : $('#sheet'), bad = [], scrolls = e => { for (let p = e.parentElement; p; p = p.parentElement) if (/auto|scroll/.test(getComputedStyle(p).overflowX) && p.scrollWidth > p.clientWidth + 2) return true; return false; };
    for (const e of R.querySelectorAll('*')) { if (e.closest('svg,.v2art') || e.tagName === 'OPTION') continue; const r = e.getBoundingClientRect(); if (r.width > 1 && r.height > 1 && r.right > innerWidth + 2 && !scrolls(e)) bad.push('off the side: ' + e.className + ' ' + (e.textContent || '').slice(0, 30)); if (e.dataset?.a) { const a = e.dataset.a.split('|')[0]; if (!ACT[a] && !Game.act[a]) bad.push('dead button: ' + e.dataset.a); } }
    const f = R.querySelector('.v2shell'); if (f && f.getBoundingClientRect().width < Math.min(innerWidth, 1240) - 20) bad.push('page is narrower than the window'); if (/undefined|NaN|\[object/.test(R.innerText)) bad.push('broken text'); return bad;
  };
  let n = 0; for (const mode in make) for (const [width, height] of [[1280, 800], [1024, 600], [844, 390], [390, 844], [320, 568]]) {
    await page.setViewportSize({ width, height });
    await page.evaluate(f => { closeModal(); L = null; (0, eval)('(' + f + ')')(); for (const x of L.inbox || []) x.done = 1; UI.view = 'home'; UI.c260tab = 'home'; render(); }, make[mode].toString());
    for (const a of open[mode]) {
      const bad = await page.evaluate(([a, f]) => { closeModal(); if (a) (0, eval)(a); return (0, eval)('(' + f + ')')(); }, [a, audit.toString()]); n++;
      if (bad.length) throw Error([mode, width + 'x' + height, a || 'home', ...new Set(bad)].join('\n  '));
      if (a) { for (let i = 0; i < 3; i++) await page.keyboard.press('Escape'); const home = await page.evaluate(() => $('#modal').hidden && (L.college ? UI.c260tab === 'home' : UI.view === 'home')); if (!home) throw Error('Escape does not lead home from ' + mode + ' ' + a); }
    }
  }
  if (errs.length) throw Error(errs.join('\n')); console.log('PASS', n, 'screens: nothing off the side, no dead buttons, Escape leads home'); await browser.close();
})().catch(e => { console.error(e); process.exit(1); });
