// The release check in a real browser: careers made in the version that is live now open in the new one at the same address, signed out
// and without the online service, and play on, save and reload. Then every main mode starts fresh.
// Run: git worktree add /tmp/old origin/main; OLD=/tmp/old node tests/release-browser.cjs   (needs playwright; CHROMIUM_PATH picks the browser)
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path'), assert = require('assert'), NEW = path.resolve(__dirname, '..'), OLD = path.resolve(process.env.OLD), out = process.env.SHOTS || '/tmp/release';
const TYPES = { html: 'text/html', js: 'text/javascript', css: 'text/css', png: 'image/png', woff2: 'font/woff2', webmanifest: 'application/json' };
const ONLY = process.env.ONLY; const START = {
  franchiseReal: () => { R23.seedReal = true; createLeague(5, 1, 1); R23.seedReal = false; L.mode = 'franchise'; preseasonStories(); kickoffSeason(); },
  franchiseFiction: () => { createLeague(9, 2, 2); L.mode = 'franchise'; preseasonStories(); kickoffSeason(); },
  myCareer: () => { UI.opt = { ...OPT_BASE }; v2NewSetup('player'); UI.v2.tier = 'great'; UI.v2.atts = v2SeedBuild(v2Tier()); ACT.v2begin(); L.career.rookieSigned = true; },
  coachCareer: () => { UI.opt = { ...OPT_BASE }; v2NewSetup('coach'); Object.assign(UI.v2, { role: 'hc', team: 11 }); ACT.v2begin(); },
  collegeCareer: () => { c270StartCareer({ tid: 5, diff: 1, style: 'realistic', career: true, name: 'Jordan Mercer', talent: 3 }); },
  collegeDynasty: () => { collegeCreate(7, 1); },
};
const quiet = () => { UI.onClose = null; const c = typeof v2Career === 'function' && v2Career(); let k = 0; if (c) while (c.event && k++ < 5) ACT.v2answer('0'); for (const x of ['night', 'stars']) if (L[x]) L[x].done = 1; UI.onClose = null; closeModal(); };
const week = async () => { quiet(); if (L.college) await collegeAdvance(); else if (v2Career()) ACT.v2advance(); else if (myGame()) ACT.simGame(); else ACT.bye(); quiet(); };
const facts = () => JSON.stringify({ mode: L.mode, me: L.me, year: L.year, week: L.week, college: L.college && [L.college.week, L.college.stage], team: L.teams[L.me]?.w + '-' + L.teams[L.me]?.l, roster: roster(L.me).filter(p => !p.ir).map(p => p.id).sort(), names: roster(L.me).filter(p => !p.ir).map(p => p.fn + p.ln + p.name).length, live: L.live && [L.live.q, Math.round(L.live.t), L.live.sc, L.live.plays], set: L.set });
(async () => {
  fs.mkdirSync(out, { recursive: true }); let root = OLD; const errs = [], asked = [];
  const srv = http.createServer((q, r) => { let p = path.normalize(q.url.split('?')[0]); if (p === '/') p = '/index.html'; fs.readFile(path.join(root, p), (e, b) => { r.writeHead(e ? 404 : 200, { 'content-type': TYPES[p.split('.').pop()] || 'text/plain' }); r.end(e ? '' : b); }); }); await new Promise(k => srv.listen(0, '127.0.0.1', k));
  const url = 'http://localhost:' + srv.address().port + '/', browser = await chromium.launch({ ...(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {}), args: ['--no-sandbox'] }), ctx = await browser.newContext({ viewport: { width: 1280, height: 800 } });
  await ctx.route(u => u.hostname !== 'localhost', r => { asked.push(r.request().url()); return r.abort(); });
  const page = await ctx.newPage(); page.setDefaultTimeout(20000); page.on('pageerror', e => errs.push(String(e.stack || e)));
  const helpers = () => page.evaluate(([q, w, f]) => { for (const [n, s] of [['quiet', q], ['week', w], ['facts', f]]) window[n] = (0, eval)('(' + s + ')'); }, [quiet, week, facts].map(String));
  // in the live version: six careers, three weeks in, two of them left in the middle of a game
  await page.goto(url); await helpers(); const was = {}, oldV = await page.evaluate(() => GAME_VERSION + " build " + R23.version);
  for (const k in START) if (!ONLY || k === ONLY) was[k] = await page.evaluate(async ([k, f]) => {
    slot = freeSlot(); (0, eval)('(' + f + ')')(); quiet(); for (let i = 0; i < 3; i++) await week();
    if (k === 'franchiseReal' || k === 'myCareer') { let n = 0; while (!myGame() && n++ < 9) await week(); L.seen = 20; Game.start(myGame()); UI.onClose = null; closeModal(); clearTimeout(Game.tm); F.stop(); Game.G.sc[0] += 7; save(); }
    save(); const r = { slot, facts: facts() }; clearTimeout(Game.tm); return r;
  }, [k, START[k].toString()]);
  // the update arrives at the same address
  root = NEW; await page.goto(url); await helpers(); const newV = await page.evaluate(() => GAME_VERSION + " build " + R23.version); assert.notEqual(oldV, newV); assert.equal(await page.locator('[data-a^="load|"]').count() > 0, true); assert.equal(await page.evaluate(() => saves().length), Object.keys(was).length); await page.screenshot({ path: out + '/title.png' });
  assert.equal(await page.evaluate(() => localStorage.getItem('td-cloud-session')), null, 'signed out');
  for (const k in was) {
    await page.goto(url); await helpers(); const now = await page.evaluate(s => { ACT.load(s); const f = facts(); UI.onClose = null; clearTimeout(Game.tm); return f; }, was[k].slot);
    const a = JSON.parse(was[k].facts), b = JSON.parse(now); for (const x in a.set) if (process.env.NOTES && JSON.stringify(a.set[x]) !== JSON.stringify(b.set[x])) console.log('note', k, 'setting', x, a.set[x], b.set[x]); delete a.set; delete b.set; for (const x in a) assert.deepEqual([x, b[x]], [x, a[x]], k + ' is the same career');
    const on = await page.evaluate(async () => { if (L.live) { L.live = null; Game.quit?.(); } $('#game').hidden = true; await week(); await week(); save(); return facts(); }); await page.reload(); await helpers();
    const again = await page.evaluate(s => { ACT.load(s); quiet(); return facts(); }, was[k].slot); assert.equal(again, on, k + ' saves and reloads'); await page.screenshot({ path: `${out}/${k}.png` }); console.log('PASS', oldV, '->', newV, k);
  }
  // fresh starts in the new version, signed out
  await page.evaluate(() => { L = null; localStorage.clear(); }); await page.goto(url); await helpers();
  for (const k in START) { await page.evaluate(async f => { slot = freeSlot(); (0, eval)('(' + f + ')')(); quiet(); await week(); save(); }, START[k].toString()); assert.equal(await page.evaluate(() => { const t = $('#app').innerText; return /undefined|NaN/.test(t) ? t.slice(0, 200) : ''; }), '', k); } console.log('PASS fresh starts');
  assert.deepEqual(asked.filter(u => /supabase/.test(u)), [], 'signed out, the game never asks the online service'); assert.deepEqual(errs, []); console.log('PASS', newV, 'release check, no page errors'); await browser.close(); srv.close();
})().catch(e => { console.error(e); process.exit(1); });
