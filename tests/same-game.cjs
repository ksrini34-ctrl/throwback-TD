// For code cleanup that must not change anything: the same careers with the same dice in two versions of the game, in real browsers, have to give
// the same seasons, the same saves, the same pages and the same answer to every button. Names the first thing that differs.
// Run: git worktree add /tmp/old <commit before the cleanup>; OLD=/tmp/old NODE_PATH=$(npm root -g) node tests/same-game.cjs   (about a minute)
//      ONLY=myCareer one kind of career, WEEKS=12 more weeks, CHROMIUM_PATH picks the browser
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path'), NEW = path.resolve(__dirname, '..'), OLD = path.resolve(process.env.OLD);
const TYPES = { html: 'text/html', js: 'text/javascript', css: 'text/css', png: 'image/png', woff2: 'font/woff2', webmanifest: 'application/json' }, WEEKS = +process.env.WEEKS || 5;
const START = {
  franchiseReal: () => { R23.seedReal = true; createLeague(5, 1, 1); R23.seedReal = false; L.mode = 'franchise'; preseasonStories(); kickoffSeason(); },
  offseason: () => { createLeague(9, 2, 2); L.mode = 'franchise'; preseasonStories(); kickoffSeason(); },
  myCareer: () => { UI.opt = { ...OPT_BASE }; v2NewSetup('player'); UI.v2.tier = 'great'; UI.v2.atts = v2SeedBuild(v2Tier()); ACT.v2begin(); L.career.rookieSigned = true; },
  coachCareer: () => { UI.opt = { ...OPT_BASE }; v2NewSetup('coach'); Object.assign(UI.v2, { role: 'hc', team: 11 }); ACT.v2begin(); },
  collegeCareer: () => { c270StartCareer({ tid: 5, diff: 1, style: 'realistic', career: true, name: 'Jordan Mercer', talent: 3 }); },
  collegeDynasty: () => { collegeCreate(7, 1); },
};
// the same dice and the same clock in both versions
const DICE = () => { let s = 20270102, t = 1798900000000; Math.random = () => { s = s + 0x6D2B79F5 | 0; let x = Math.imul(s ^ s >>> 15, 1 | s); x = x + Math.imul(x ^ x >>> 7, 61 | x) ^ x; return ((x ^ x >>> 14) >>> 0) / 4294967296; }; window.DICE = n => { s = n; }; Date.now = () => t; performance.now = () => t - 1798900000000; window.setInterval = () => 0; window.requestAnimationFrame = () => 0; };
const PLAY = async ([start, weeks, off]) => {
  const log = [], say = (k, v) => log.push([k, String(v)]), quiet = () => { UI.onClose = null; const c = typeof v2Career === 'function' && v2Career(); let k = 0; if (c) while (c.event && k++ < 5) ACT.v2answer('0'); for (const x of ['night', 'stars']) if (L[x]) L[x].done = 1; UI.onClose = null; closeModal(); };
  const week = async () => { quiet(); if (L.college) await collegeAdvance(); else if (v2Career()) ACT.v2advance(); else { for (const e of pendingStories()) e.done = true; tidyTeam(me()); fillHoles(me(), 2); stopGap(me()); const g = myGame(); if (g) bookResult(g, simOut(newGame(g.h, g.a, { po: L.phase === 'post' }))); finishWeek(); } quiet(); };
  const look = k => say(k, $('#app').innerHTML + '|' + ($('#modal').hidden ? '' : $('#sheet').innerHTML));
  const real = window.setTimeout; DICE(7); slot = freeSlot(); (0, eval)('(' + start + ')')(); quiet();
  for (let i = 0; i < weeks; i++) { DICE(100 + i); try { await week(); } catch (e) { say('week ' + i, e); } say('save after week ' + (i + 1), JSON.stringify(L)); }
  if (off) { let n = 0; while (L.phase !== 'off' && n++ < 30) { DICE(500 + n); try { quiet(); await week(); } catch (e) { say('season ' + n, e); } } if (L.phase !== 'off') say('error', 'the season never ended'); say('save in the offseason', JSON.stringify(L)); }
  window.setTimeout = () => 0; // buttons only do what they do at once
  const tour = () => {
    const keep = JSON.stringify({ L, NEXT_ID }), no = /^(load|del|erase|export|backup|paste|dopaste|import|share|cld|ol|lv|fr|ex|wc|quit|title|fullscreen|play$|v2play|simGame|bye|next|v2advance|c260adv|c270sim|simto|sim|auto)/i;
    const back = () => { UI.onClose = null; try { closeModal(); } catch (e) { } loadSave(keep); UI.onClose = null; try { closeModal(); } catch (e) { } };
    const seen = new Set(), pages = Object.keys(V).sort(); let todo = [];
    const list = from => { for (const b of document.querySelectorAll('#app [data-a],#modal [data-a]')) { const a = b.dataset.a, k = a.split('|').slice(0, 2).join('|').replace(/\d+/g, '#'); if (!no.test(a) && !seen.has(k)) { seen.add(k); todo.push([from, a]); } } };
    const go = (from, n) => { UI.view = from[0]; for (const a of from.slice(1)) press(a); }, press = a => { const [k, ...r] = a.split('|'); try { ACT[k] ? ACT[k](...r) : say('no action', k); } catch (e) { say('error ' + a, e); } };
    for (const v of pages) { back(); DICE(9); UI.view = v; try { render(); } catch (e) { say('error page ' + v, e); } look('page ' + v); list([v]); }
    for (let done = 0; todo.length && done < 150; done++) { const [from, a] = todo.shift(); back(); DICE(11); go(from); try { render(); for (const x of from.slice(1)) press(x); } catch (e) { } press(a); look('button ' + [...from, a].join(' > ')); say('after ' + a, JSON.stringify(L).length); if (from.length < 3) list([...from, a]); }
    say('pages and buttons', pages.length + ' ' + seen.size); back();
  };
  if (!off) tour();
  if (off) for (let n = 0; n < 14 && L.phase === 'off'; n++) { DICE(900 + n); const s = L.stage; for (const e of pendingStories()) e.done = true; L.momentStage = stageKey(); UI.view = stageView[s] || 'home'; try { render(); look('stage ' + s); if (s === 'draft') while (onClock()) onClock().own === me() ? draftPick(v21BestAvailable(1)[0], onClock()) : aiPick(); if (s === 'coach') for (const k of ['oc', 'dc']) if (!T(me())[k]) T(me())[k] = makeCoord(k); if (s === 'resign' || s === 'fa1') tour(); tidyTeam(me()); fillHoles(me(), 3); while (L.final?.length) finalOffer(0, 0, 0); nextStage(); } catch (e) { say('stage ' + s, e); } say('save after ' + s, JSON.stringify(L)); }
  window.setTimeout = real; return log;
};
(async () => {
  const serve = root => new Promise(k => { const s = http.createServer((q, r) => { let p = path.normalize(q.url.split('?')[0]); if (p === '/') p = '/index.html'; fs.readFile(path.join(root, p), (e, b) => { r.writeHead(e ? 404 : 200, { 'content-type': TYPES[p.split('.').pop()] || 'text/plain' }); r.end(e ? '' : b); }); }).listen(0, '127.0.0.1', () => k(s)); });
  const srv = [await serve(OLD), await serve(NEW)], browser = await chromium.launch({ ...(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {}), args: ['--no-sandbox'] }); let bad = 0;
  const one = async (root, k) => { const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 }, serviceWorkers: 'block' }), errs = []; await ctx.route(u => u.hostname !== 'localhost', r => r.abort()); await ctx.addInitScript(DICE); const page = await ctx.newPage(); page.on('pageerror', e => errs.push(['page error', String(e)])); await page.goto('http://localhost:' + srv[root].address().port + '/'); const log = await page.evaluate(PLAY, [START[k].toString(), WEEKS, k === 'offseason']); await ctx.close(); return [...log, ...errs]; };
  await Promise.all(Object.keys(START).filter(k => !process.env.ONLY || k === process.env.ONLY).map(async k => {
    const [a, b] = await Promise.all([one(0, k), one(1, k)]), i = Math.max(a.length, b.length) && Array.from({ length: Math.max(a.length, b.length) }, (_, i) => i).find(i => !a[i] || !b[i] || a[i][0] !== b[i][0] || a[i][1] !== b[i][1]);
    const errs = a.filter(x => /^error|page error|no action|^week|^season|^stage .*Error/.test(x[0]) || /^\w*Error:/.test(x[1]));
    if (i === undefined || i === 0 && !a.length) console.log('SAME', k, a.length, 'checks,', a.filter(x => /^button/.test(x[0])).length, 'buttons', errs.length ? '(both versions: ' + errs.length + ' errors, first ' + errs[0].join(' ').slice(0, 120) + ')' : '');
    else { bad++; const x = a[i] || ['nothing', ''], y = b[i] || ['nothing', '']; let c = 0; while (c < x[1].length && x[1][c] === y[1][c]) c++; console.log('DIFFERENT', k, 'at', x[0], '/', y[0], '\n  old:', x[1].slice(Math.max(0, c - 60), c + 100), '\n  new:', y[1].slice(Math.max(0, c - 60), c + 100)); }
  }));
  await browser.close(); srv.forEach(s => s.close()); process.exit(bad ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
