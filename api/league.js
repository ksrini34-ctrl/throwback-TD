// Moves one online league one step on, when its schedule says so (supabase/auto.sql). The service calls this with a league and a key that is good for
// a few minutes and for that league only. There is no secret here: without a good key the service refuses every call below.
const load = require('./_game.js'), fs = require('fs'), path = require('path');
// The address it was called at decides the database, as in the page: only the real site gets the real one.
const conf = host => process.env.ROBOT_SERVICE ? JSON.parse(process.env.ROBOT_SERVICE) : new Function('location', fs.readFileSync(path.join(__dirname, '../js/cloud-config.js'), 'utf8') + ';return CLOUD_CONFIG')({ hostname: String(host || '').split(':')[0].toLowerCase() });
async function call(c, f, body) {
  const r = await fetch(`${c.url}/rest/v1/rpc/${f}`, { method: 'POST', headers: { apikey: c.key, 'content-type': 'application/json' }, body: JSON.stringify(body), signal: AbortSignal.timeout(30000) }), s = await r.text(); let d = null; try { d = s ? JSON.parse(s) : null; } catch (e) { }
  if (!r.ok) throw Error(d?.message || 'service ' + r.status); return d;
}
module.exports = async function (q, r) {
  const say = (code, d) => { r.statusCode = code; r.setHeader('content-type', 'application/json'); r.setHeader('cache-control', 'no-store'); r.end(JSON.stringify(d)); };
  let b = {}; try { b = (typeof q.body === 'string' ? JSON.parse(q.body) : q.body) || {}; } catch (e) { }
  if (q.method !== 'POST' || !/^[0-9a-f-]{36}$/i.test(b.id || '') || !/^[0-9a-f]{64}$/.test(b.key || '')) return say(400, { error: 'bad request' });
  const me = { p_id: b.id, p_key: b.key }, c = conf(q.headers?.host), rpc = (f, d) => call(c, f, d); if (!c.url) return say(503, { error: 'no service here' });
  try {
    for (let n = 0; n < 4; n++) { // again when a trade got in while the week was running
      const x = await load()(JSON.stringify(await rpc('robot_get', me)));
      if (x.wait) { await rpc('robot_wait', { ...me, p_secs: x.wait, p_why: x.why }); return say(200, { wait: x.why }); }
      const at = { ...me, p_rev: x.rev, p_move: x.move }, a = x.draft ? await rpc('robot_draft', at) : await rpc('robot_save', { ...at, p_meta: x.meta, p_data: x.data, p_bids: x.bids });
      if (a.ok) return say(200, { done: x.draft ? 'draft' : x.now });
    }
    await rpc('robot_wait', { ...me, p_secs: 60, p_why: null }); return say(200, { wait: 'busy' });
  } catch (e) {
    if (e.message === 'robot_key') return say(403, { error: 'key' }); // used up, or somebody simmed by hand in the meantime
    console.error('Automatic sim', b.id, e); await rpc('robot_wait', { ...me, p_secs: 1800, p_why: 'sim' }).catch(() => { }); return say(500, { error: 'sim' });
  }
};
