// The weekly challenge with two friends and a stranger on their own devices: the same game for each, a try is used at kickoff,
// scores reach friends and nobody else. Needs what online-service.cjs needs. Run: node tests/weekly-browser.cjs
const assert = require('assert'), fs = require('fs'), path = require('path');
(async () => {
  const S = await require('./online-service.cjs')('weekly'); await S.pool.query(fs.readFileSync(path.join(__dirname, '../supabase/weekly.sql'), 'utf8')); // it can be run again
  const [a, b, c] = await Promise.all(['Ann', 'Ben', 'Cal'].map((n, i) => S.person(n, i === 1 ? { width: 390, height: 844 } : undefined))), id = S.uid;
  for (const n of ['Ann', 'Ben', 'Cal']) await S.pool.query("insert into public.players(user_id,tag,name) values($1,$2,$3) on conflict(user_id) do update set name=$3", [id(n), 'tag' + n.toLowerCase(), n]);
  const two = [id('Ann'), id('Ben')].sort(); await S.pool.query("insert into public.friends(a,b,by_user,status) values($1,$2,$1,'yes')", two);
  const play = async (p, pts) => {
    await p.evaluate(() => { ACT.c271leaguehome(); }); await p.click('#hs [data-a=weekly]'); await p.waitForFunction(() => WK.board); await p.click('#sheet [data-a=wkgo]'); await p.click('[data-a=bskick]'); await p.waitForFunction(() => Game.G);
    const same = await p.evaluate(() => c271Hash(Object.values(L.pl).filter(p => p.tid === BS.cx.x.mine || p.tid === BS.cx.x.opp).map(p => nm(p) + raw(p).toFixed(3)).sort().join() + BS.cx.S.wx + BS.cx.S.wind)); await p.waitForFunction(() => WK.board.rows.find(r => r.me).tries > 0);
    await p.evaluate(n => { Game.G.sc[Game.mine] += n; Game.G.over = true; Game.end(); }, pts); await p.waitForFunction(() => WK.board.rows.find(r => r.me).score !== null); return same;
  };
  const h1 = await play(a, 14), h2 = await play(b, 17), h3 = await play(c, 24); assert(h1 === h2 && h2 === h3, 'everybody gets the same game');
  assert.match(await b.textContent('.bs-note'), /1st of 2/); await S.shot(b, 'weekly-end-phone');
  await a.click('[data-a=bsdone]'); await a.waitForFunction(() => document.querySelectorAll('.wk-board li').length === 2 && WK.board.rows.every(r => r.score !== null));
  const seen = await a.$$eval('.wk-board li', l => l.map(e => e.querySelector('b').textContent + ' ' + e.querySelector('strong').textContent)); console.log(seen); assert.deepEqual(seen.map(s => s.split(' ')[0]), ['Ben', 'You']);
  await a.evaluate(() => $('.wk-board').scrollIntoView({ block: 'center' })); await S.shot(a, 'weekly-scores');
  assert.equal(await c.evaluate(() => WK.board.rows.length), 1, 'a stranger sees only their own score');
  const w = await a.evaluate(() => WK.week()), put = (o = {}) => S.call(id('Ann'), 'weekly_put', { p_week: w, p_tries: 1, p_score: 5, p_stars: 0, p_us: 0, p_them: 0, ...o });
  assert.equal((await put()).rows.find(r => r.me).score > 5, true, 'a lower score does not replace the best'); assert.equal((await put({ p_week: w + 1 })).closed, true, 'only this week'); await S.refused(S.call(null, 'weekly_board'), /permission denied/); await S.refused(S.call(id('Ann'), 'wk_rows', { p_week: w }), /permission denied/);
  await a.evaluate(() => $('#sheet').scrollTop = 0); await S.shot(a, 'weekly-top'); assert.deepEqual(S.errs, []); console.log('PASS weekly challenge'); await S.bye();
})().catch(e => { console.error(e); process.exit(1); });
