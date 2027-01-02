// The career pages in a real browser: My Career, Coach Career and College My Career, before the season, during it and after it, on five
// window sizes, in the light theme and with extra large text. Nothing may run off the side or be cut short, every button does something, every page is one press from home.
// Needs Playwright; CHROMIUM can name a browser. Each career runs in its own page, side by side.
require('./page.cjs');
const { chromium } = require('playwright'), path = require('path');
const START = {
  player: () => { UI.opt = { ...OPT_BASE }; v2NewSetup('player'); Object.assign(UI.v2, { tier: 'great' }); UI.v2.atts = v2SeedBuild(v2Tier()); ACT.v2begin(); L.career.rookieSigned = true; },
  coach: () => { UI.opt = { ...OPT_BASE }; v2NewSetup('coach'); Object.assign(UI.v2, { role: 'hc', team: 11 }); ACT.v2begin(); },
  college: () => { c270StartCareer({ tid: 5, diff: 1, style: 'realistic', career: true, name: 'Jordan Mercer', talent: 3 }); },
}, PAGES = { player: ['home', 'stats', 'training', 'contracts', 'people', 'history', 'team', 'roster', 'schedule', 'league', 'settings'], coach: ['home', 'team', 'plan', 'training', 'schemes', 'roster', 'schedule', 'jobs', 'people', 'history', 'league'], college: ['home', 'mystats', 'team-menu', 'career-menu', 'roster', 'schedule', 'training', 'careerhistory', 'league-menu'] };
const MOVE = { pre: () => {}, mid: async () => { for (let i = 0; i < 6; i++) await ciStep(); }, off: async () => { let n = 0; while ((L.college ? L.college.stage !== 'complete' : L.phase !== 'off') && n++ < 40) await ciStep(); } };
const audit = () => {
  const R = $('#app'), bad = [], inScroll = e => { for (let p = e.parentElement; p; p = p.parentElement) if (/auto|scroll/.test(getComputedStyle(p).overflowX) && p.scrollWidth > p.clientWidth + 2) return true; return false; };
  for (const e of R.querySelectorAll('*')) { if (e.closest('svg,.v2art')) continue; const r = e.getBoundingClientRect(); if (r.width > 1 && r.right > innerWidth + 2 && !inScroll(e)) bad.push('off the side: ' + e.className + ' ' + (e.textContent || '').slice(0, 30)); if (e.dataset?.a) { const a = e.dataset.a.split('|')[0]; if (!ACT[a] && !Game.act[a]) bad.push('dead button: ' + e.dataset.a); } }
  for (const e of R.querySelectorAll('.v2stat.ci *')) if (e.scrollWidth > e.clientWidth + 1) bad.push('cut short: ' + e.textContent + ' (' + e.scrollWidth + ' in ' + e.clientWidth + ')');
  if (/undefined|NaN|\[object/.test(R.innerText)) bad.push('broken text'); return bad;
};
(async () => {
  const browser = await chromium.launch(process.env.CHROMIUM ? { executablePath: process.env.CHROMIUM } : {}); let n = 0; const only = process.argv[2];
  const one = async mode => {
    const page = await browser.newPage(), errs = [], found = []; page.on('pageerror', e => errs.push(String(e))); await page.route(/^https?:/, r => r.abort()); await page.goto('file://' + path.resolve(__dirname, '../index.html'));
    await page.evaluate(f => { closeModal(); L = null; (0, eval)('(' + f + ')')(); window.ciQuiet = () => { const c = v2Career(); let k = 0; if (c) while (c.event && k++ < 5) ACT.v2answer('0'); for (const x of ['night', 'stars']) if (L[x]) L[x].done = 1; closeModal(); }; window.ciStep = async () => { ciQuiet(); if (L.college) await collegeAdvance(); else ACT.v2advance(); ciQuiet(); }; }, START[mode].toString());
    for (const when in MOVE) {
      await page.evaluate(async f => { await (0, eval)('(' + f + ')')(); ciQuiet(); render(); }, MOVE[when].toString());
      for (const theme of ['', 'light', 'xl']) for (const [width, height] of theme ? [[1280, 800], [390, 844]] : [[1280, 800], [1024, 600], [844, 390], [390, 844], [320, 568]]) {
        await page.setViewportSize({ width, height });
        for (const k of PAGES[mode]) {
          const bad = await page.evaluate(([k, t, f]) => { const look = () => { const d = document.documentElement.dataset; d.tdTheme = t === 'light' ? t : 'modern'; if (t === 'xl') d.tdText = t; else delete d.tdText; }; ciQuiet(); if (L.college) ACT.c260tab(k); else ACT.v2tab(k); closeModal(); look(); return (0, eval)('(' + f + ')')(); }, [k, theme, audit.toString()]); n++;
          if (bad.length) found.push([mode, when, theme || 'dark', width + 'x' + height, k, ...new Set(bad)].join(' | '));
        }
      }
      for (const k of PAGES[mode].slice(1)) { await page.evaluate(k => { ciQuiet(); (L.college ? ACT.c260tab : ACT.v2tab)(k); }, k); for (let i = 0; i < 3; i++) await page.keyboard.press('Escape'); if (!await page.evaluate(() => (L.college ? UI.c260tab : UI.v2tab) === 'home')) found.push('Escape does not lead home from ' + mode + ' ' + k); }
    }
    // one press on the main menu opens My stats, and each of its buttons works
    if (mode !== 'coach') for (const width of [1280, 390]) { await page.setViewportSize({ width, height: 844 }); await page.evaluate(() => { ciQuiet(); (L.college ? ACT.c260tab : ACT.v2tab)('home'); }); await page.locator('.cxnav button, .c302-main-nav button', { hasText: 'My stats' }).click(); for (const [t, has] of [['This season', 'Passer rating'], ['Game log', 'game score'], ['Career', 'Season by season'], ['Bests and honors', 'Best games'], ['Everything', 'Completions']]) { await page.locator('.cistat button', { hasText: t }).click(); const x = await page.locator('.v2body').innerText(); if (!x.toLowerCase().includes(has.toLowerCase())) found.push(mode + ' My stats: ' + t + ' does not show ' + has); } }
    // real clicks, from the home page to each page behind it
    await page.setViewportSize({ width: 390, height: 844 }); for (const text of ['Team page', ...(mode === 'coach' ? ['Roster', 'Schedule'] : ['All my stats'])]) { await page.evaluate(() => { ciQuiet(); (L.college ? ACT.c260tab : ACT.v2tab)('home'); }); await page.locator('.cihead button', { hasText: text }).click(); if (await page.evaluate(() => (L.college ? UI.c260tab : UI.v2tab) === 'home')) found.push(mode + ': "' + text + '" goes nowhere'); }
    // My Career: Roster and Schedule are tabs of the Team page, and a fold opens and stays open
    if (mode !== 'coach') { await page.evaluate(() => (L.college ? ACT.c260tab('team-menu') : ACT.v2tab('team'))); for (const text of ['Roster', 'Schedule', 'Overview']) { await page.locator('.cxsub button', { hasText: text }).click(); if (!await page.locator('.cxsub button.selected', { hasText: text }).count()) found.push(mode + ': the ' + text + ' tab does not open'); } await page.locator('.mcfold summary', { hasText: 'Coaches' }).click(); await page.evaluate(() => render()); if (!await page.locator('.mcfold', { hasText: 'Coaches' }).locator('.cxres').first().isVisible()) found.push(mode + ': a fold closes by itself'); await page.locator('.tmleads button').first().click(); }
    else { await page.evaluate(() => { ACT.v2tab('home'); for (const d of document.querySelectorAll('#app details')) d.open = true; $('.cilead').click(); }); } if (await page.evaluate(() => $('#modal').hidden)) found.push(mode + ': a team leader does not open'); return [...found, ...errs];
  };
  const bad = (await Promise.all(Object.keys(START).filter(m => !only || m === only).map(one))).flat(); await browser.close(); if (bad.length) { console.log(bad.join('\n')); process.exit(1); } console.log('PASS', n, 'career screens');
})().catch(e => { console.error(e); process.exit(1); });
