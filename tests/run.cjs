// One command that checks a release. Prints a line per test and ends with PASS or the list of what failed.
//   node tests/run.cjs            the short check before a release, about 3 minutes
//   node tests/run.cjs all        everything, about 25 minutes
//   node tests/run.cjs rules      all rule tests (no browser), or: browser (single player), online
//   node tests/run.cjs difficulty olup-browser    just these; "failed" runs again what failed last time
// JOBS=4 tests at a time. Logs are in LOGS (default: a folder in the system's temp folder).
// Browser tests need playwright (NODE_PATH); CHROMIUM names a browser. Online tests need pg and ws (NODE_PATH) and PG=postgres://... of an empty local
// Postgres with the roles anon and authenticated. release-browser and olup-browser compare with the live version: OLD = a checkout of it
// (git worktree add /tmp/old <live commit>). What is missing is said, never skipped in silence.
const { spawn, spawnSync } = require('child_process'), fs = require('fs'), os = require('os'), path = require('path');
const dir = __dirname, logs = process.env.LOGS || path.join(os.tmpdir(), 'td-tests'), last = path.join(logs, 'failed.json'), src = n => fs.readFileSync(path.join(dir, n + '.cjs'), 'utf8');
const HELP = ['load', 'run', 'page', 'online-service', 'release-base'], all = fs.readdirSync(dir).filter(f => f.endsWith('.cjs')).map(f => f.slice(0, -4)).filter(n => !HELP.includes(n));
const browser = all.filter(n => /require\('playwright'\)/.test(src(n))), online = all.filter(n => /online-service/.test(src(n))), rules = all.filter(n => !browser.includes(n) && !online.includes(n));
const SHORT = ['address', 'engine-smoke', 'ratings', 'tradevalue', 'qbtrade', 'online', 'season301', 'reliability', 'v302', 'release-browser', 'home-browser', 'careerinfo-browser', 'sameframe-browser', 'clips-browser', 'highschool-browser', 'olup-browser', 'olauto-browser', 'online-browser'];
const ALONE = ['live-browser', 'watch-faults-browser']; // play in real time, so nothing may run beside them
const ask = process.argv.slice(2), pick = ask.flatMap(a => a === 'all' ? all : a === 'rules' ? rules : a === 'browser' ? browser.filter(n => !online.includes(n)) : a === 'online' ? online : a === 'failed' ? JSON.parse(fs.readFileSync(last)) : [a.replace(/^.*\/|\.cjs$/g, '')]);
const list = [...new Set(ask.length ? pick : SHORT)], unknown = list.filter(n => !all.includes(n)); if (unknown.length) { console.log('No such test: ' + unknown.join(', ')); process.exit(1); }
const env = { ...process.env }; if (env.CHROMIUM) env.CHROMIUM_PATH ||= env.CHROMIUM; const has = m => !spawnSync(process.execPath, ['-e', `require.resolve('${m}')`], { env, cwd: dir }).status;
const need = n => { const s = src(n), no = []; if (browser.includes(n) && !has('playwright')) no.push('playwright'); if (online.includes(n) && !(env.PG && has('pg') && has('ws'))) no.push('PG with pg and ws'); if (/@napi-rs\/canvas/.test(s) && !has('@napi-rs/canvas')) no.push('@napi-rs/canvas'); if (/process\.env\.OLD\b/.test(s) && !env.OLD) no.push('OLD'); return no; };
fs.mkdirSync(logs, { recursive: true });
const failed = [], missing = [], t0 = Date.now(), run = n => new Promise(done => {
  const no = need(n); if (no.length) { missing.push(n); console.log(`not run  ${n} (needs ${no.join(', ')})`); return done(); }
  const at = Date.now(), log = path.join(logs, n + '.log'), out = fs.openSync(log, 'w'), p = spawn(process.execPath, [path.join(dir, n + '.cjs')], { env, cwd: path.dirname(dir), stdio: ['ignore', out, out] }), stop = setTimeout(() => p.kill('SIGKILL'), 15 * 60000);
  p.on('exit', code => { clearTimeout(stop); fs.closeSync(out); if (code) failed.push(n); console.log(`${code ? 'FAILED ' : 'ok     '}  ${n} ${Math.round((Date.now() - at) / 1000)} s${code ? '  ' + log : ''}`); done(); });
});
(async () => {
  const q = list.filter(n => !ALONE.includes(n)).sort((a, b) => online.includes(a) - online.includes(b)); await Promise.all(Array.from({ length: +process.env.JOBS || Math.max(2, Math.min(4, os.cpus().length)) }, async () => { while (q.length) await run(q.shift()); }));
  for (const n of list.filter(n => ALONE.includes(n))) await run(n);
  fs.writeFileSync(last, JSON.stringify(failed)); console.log(`${failed.length || missing.length ? '' : 'PASS '}${list.length - failed.length - missing.length} of ${list.length} passed in ${Math.round((Date.now() - t0) / 1000)} s` + (failed.length ? `. Failed: ${failed.join(', ')}` : '') + (missing.length ? `. Not run: ${missing.join(', ')}` : '')); process.exit(failed.length || missing.length ? 1 : 0);
})();
