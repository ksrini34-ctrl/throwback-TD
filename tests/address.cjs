// Which database each address gets: the real site the real one, everything else never. Also the server function, and that every SQL file is listed. Run: node tests/address.cjs
const fs = require('fs'), path = require('path'), assert = require('assert'), root = path.resolve(__dirname, '..'), REAL = 'vyihngynahqdhxkbnnsh';
const src = fs.readFileSync(root + '/js/cloud-config.js', 'utf8'), at = host => new Function('location', src + ';return CLOUD_CONFIG')(host === undefined ? undefined : { hostname: host });
assert(at('throwback-td-five.vercel.app').url.includes(REAL) && at('throwback-td-five.vercel.app').key, 'the real site has the real database');
const OTHER = [undefined, '', 'localhost', '127.0.0.1', 'throwback-td-git-next-update-ksrini.vercel.app', 'throwback-td-git-main-ksrini.vercel.app', 'x-throwback-td-five.vercel.app', 'throwback-td-five.vercel.app.example.com'];
for (const h of OTHER) { const c = at(h); assert(!c.url.includes(REAL) && !!c.url === !!c.key, 'not the real one at ' + h); }
for (const f of [...fs.readdirSync(root + '/js').filter(f => f !== 'cloud-config.js').map(f => 'js/' + f), 'index.html', 'api/league.js', 'api/_game.js']) assert(!fs.readFileSync(path.join(root, f), 'utf8').includes(REAL), f + ' names the real database itself');
(async () => {
  delete process.env.ROBOT_SERVICE; const asked = []; globalThis.fetch = async u => { asked.push(u); return { ok: false, status: 400, text: async () => '{"message":"robot_key"}' }; };
  const go = async host => { asked.length = 0; const r = { setHeader() { }, end() { } }; await require('../api/league.js')({ method: 'POST', headers: { host }, body: { id: '0'.repeat(8) + '-0000-0000-0000-' + '0'.repeat(12), key: 'a'.repeat(64) } }, r); return r.statusCode; };
  assert.equal(await go('throwback-td-five.vercel.app'), 403); assert(asked.length && asked.every(u => u.includes(REAL)), 'the server function of the real site');
  for (const h of OTHER) { await go(h); assert(!asked.some(u => u.includes(REAL)), 'server function at ' + h); }
  const T = require('../supabase/testing.cjs'), files = fs.readdirSync(root + '/supabase').filter(f => f.endsWith('.sql')).sort(); assert.deepEqual([...T.ORDER, 'auto-clock.sql'].sort(), files, 'every SQL file is in supabase/testing.cjs');
  assert(T.sql('https://testing.example').includes("'https://testing.example/api/league'"), 'the testing database calls the testing site');
  console.log('PASS every address gets the right database');
})().catch(e => { console.error(e); process.exit(1); });
