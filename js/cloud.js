// Accounts and cloud saves. The careers on this device stay the ones you play; an account keeps a copy of each online so another
// device can pick it up. Three rules keep saves safe:
//  1. Signing in never removes or replaces a career on this device, and never uploads one without asking.
//  2. An upload names the version it started from. If another device got there first, the server refuses it and the player chooses.
//  3. A newer copy only replaces a career here when this device has no changes of its own, and the old one is kept as a checkpoint.
const Cloud = {
  SESS: 'td-cloud-session', LINKS: 'td-cloud-links', HELD: 'td-cloud-held', MAX: 12,
  on: !!(typeof CLOUD_CONFIG !== 'undefined' && CLOUD_CONFIG.url && CLOUD_CONFIG.key && typeof fetch === 'function' && typeof CompressionStream === 'function' && /^http/.test(location.protocol)),
  rows: null, status: '', err: '', last: 0, clash: {}, newer: {}, asked: {},
  // ---- stored state: always read from storage, because another tab may have changed it ----
  read(k) { try { return JSON.parse(localStorage.getItem(k)) || null; } catch (e) { return null; } },
  write(k, v) { try { v ? localStorage.setItem(k, JSON.stringify(v)) : localStorage.removeItem(k); return true; } catch (e) { return false; } },
  who() { return this.on ? this.read(this.SESS)?.user || null : null; },
  signedIn() { return this.on && !!this.read(this.SESS)?.refresh; },
  // Which career here belongs to which row online, per account: { slot: { id, rev, sig, fp, tried } }
  links() { return this.read(this.LINKS)?.[this.who()?.id] || {}; },
  setLink(k, v) { const id = this.who()?.id; if (!id) return; const all = this.read(this.LINKS) || {}, a = all[id] ||= {}; if (v) a[k] = v; else delete a[k]; this.write(this.LINKS, all); },
  // Careers that were here before this account signed in. They are only uploaded when the player says so.
  held() { return this.read(this.HELD)?.[this.who()?.id] || {}; },
  setHeld(k, v) { const id = this.who()?.id; if (!id) return; const all = this.read(this.HELD) || {}, a = all[id] ||= {}; if (v) a[k] = v; else delete a[k]; this.write(this.HELD, all); },
  forget(k) { for (const key of [this.LINKS, this.HELD]) { const all = this.read(key); if (!all) continue; for (const u in all) delete all[u][k]; this.write(key, all); } delete this.clash[k]; delete this.newer[k]; delete this.asked[k]; },
  has(k) { try { return !!localStorage.getItem(k); } catch (e) { return false; } },
  fp(k) { return String(infos()[k]?.created || saves().find(s => s.k === k)?.created || 'old'); },
  // A checksum of the save and its name. Packed saves already carry one.
  sig(k) {
    const s = localStorage.getItem(k); if (!s) return ''; let h; if (s.startsWith('TTZ2:')) h = s.slice(5, 13);
    else { let n = 2166136261; for (const b of new TextEncoder().encode(ttSaveRead(k))) n = Math.imul(n ^ b, 16777619) >>> 0; h = n.toString(16).padStart(8, '0'); }
    const c = infos()[k]?.custom; return c ? h + ':' + c.slice(0, 45) : h;
  },
  open(k) { return !!L && slot === k; },
  // Another tab that has the career open holds a lock with this name, so this tab never replaces it underneath.
  async elsewhere(k) { try { const n = (await navigator.locks.query()).held.filter(x => x.name === 'td-career-' + k).length; return n > (this.holding === k ? 1 : 0); } catch (e) { return false; } },
  hold() { const k = L && !R23.ex ? slot : ''; if (k === (this.holding || '')) return; this.letGo?.(); this.letGo = null; this.holding = k; if (k) navigator.locks?.request('td-career-' + k, { mode: 'shared' }, () => new Promise(r => { if (this.holding === k) this.letGo = r; else r(); })).catch(() => { }); },
  lock(name, f) { return navigator.locks ? navigator.locks.request(name, f) : f(); },

  // ---- talking to the service ----
  async api(path, o = {}) {
    const c = new AbortController(), t = setTimeout(() => c.abort(), o.wait || 45000), headers = { apikey: CLOUD_CONFIG.key, 'content-type': 'application/json' };
    if (o.auth !== false) headers.authorization = 'Bearer ' + (o.token || await this.token().catch(e => { clearTimeout(t); throw e; }));
    let r, d; try { r = await fetch(CLOUD_CONFIG.url + path, { method: o.method || 'POST', headers, body: o.body === undefined ? undefined : JSON.stringify(o.body), signal: c.signal }); const s = await r.text(); try { d = s ? JSON.parse(s) : null; } catch (e) { d = null; } }
    catch (e) { throw Object.assign(Error('No connection'), { offline: true }); } finally { clearTimeout(t); }
    if (r.ok) return d;
    if (r.status === 401 && o.auth !== false && !o.token && !o.again) { const s = this.read(this.SESS); if (s?.refresh) { this.write(this.SESS, { ...s, until: 0 }); return this.api(path, { ...o, again: 1 }); } } // the clock on this device was off
    throw Object.assign(Error(d?.msg || d?.message || d?.error_description || 'Error ' + r.status), { status: r.status, code: d?.error_code || d?.code || d?.error || '', offline: r.status >= 500 });
  },
  keep(d, name) { const u = d.user || {}, old = this.who(); this.write(this.SESS, { access: d.access_token, refresh: d.refresh_token, until: Date.now() + (d.expires_in || 3600) * 1000, user: { id: u.id || old?.id, email: u.email || old?.email || '', name: String(u.user_metadata?.name || name || old?.name || '').slice(0, 30) } }); },
  async token() {
    let s = this.read(this.SESS); if (!s?.refresh) throw Object.assign(Error('Signed out'), { out: true }); if (s.until - Date.now() > 60000) return s.access;
    return this.lock('td-cloud-auth', async () => {
      s = this.read(this.SESS); if (!s?.refresh) throw Object.assign(Error('Signed out'), { out: true }); if (s.until - Date.now() > 60000) return s.access;
      try { const d = await this.api('/auth/v1/token?grant_type=refresh_token', { auth: false, body: { refresh_token: s.refresh } }); this.keep(d); return d.access_token; }
      catch (e) {
        // Another tab may have renewed it a moment ago, and what it wrote reaches this one a little late.
        if (!e.offline && e.status !== 429) { await new Promise(r => setTimeout(r, 300)); const t = this.read(this.SESS); if (t?.refresh && t.refresh !== s.refresh) return t.access; this.write(this.SESS, { user: s.user }); e.out = true; } throw e; }
    });
  },
  async pack(raw) { const b = new Uint8Array(await new Response(new Blob([raw]).stream().pipeThrough(new CompressionStream('gzip'))).arrayBuffer()), a = []; for (let i = 0; i < b.length; i += 32766) a.push(btoa(String.fromCharCode.apply(null, b.subarray(i, i + 32766)))); return a.join(''); },
  async unpack(s) { const t = atob(s), b = new Uint8Array(t.length); for (let i = 0; i < t.length; i++) b[i] = t.charCodeAt(i); return new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('gzip'))).text(); },
  meta(k) { const s = saves().find(x => x.k === k) || {}, m = { build: R23.version }; for (const f of ['city', 'name', 'c1', 'c2', 'rec', 'year', 'ph', 'wk', 'at', 'mode', 'who', 'role', 'created', 'seasons', 'titles', 'status', 'gm', 'custom']) if (s[f] !== undefined && s[f] !== null && s[f] !== '') m[f] = typeof s[f] === 'string' ? s[f].slice(0, 60) : s[f]; return m; },
  // What comes back from the service is shown on cards, so only plain text, numbers and real colours get through.
  clean(r) { const m = {}, x = r.meta && typeof r.meta === 'object' ? r.meta : {}; for (const f in x) if (typeof x[f] === 'number' || typeof x[f] === 'string') m[f] = typeof x[f] === 'string' ? x[f].slice(0, 60) : x[f]; for (const c of ['c1', 'c2']) if (!/^#[0-9a-f]{6}$/i.test(m[c] || '')) m[c] = '#667788'; m.city = String(m.city || 'Career'); m.name = String(m.name || ''); for (const n of ['year', 'wk', 'at', 'seasons', 'titles', 'created']) if (m[n] !== undefined && !Number.isFinite(+m[n])) delete m[n]; return { id: String(r.id), rev: +r.rev, sig: String(r.sig), at: Date.parse(r.updated_at) || 0, meta: m }; },
  tooNew(row) { const v = s => String(s || '0').split('.').map(Number), a = v(row.meta.build), b = v(R23.version); for (let i = 0; i < 3; i++) if ((a[i] || 0) !== (b[i] || 0)) return (a[i] || 0) > (b[i] || 0); return false; },

  // ---- one career up or down ----
  async upload(k, link) {
    const sig = this.sig(k), raw = ttSaveRead(k); if (!raw) return; r23Validate(raw); const meta = this.meta(k);
    link = { ...link, fp: this.fp(k), tried: sig }; this.setLink(k, link);
    const d = await this.api('/rest/v1/rpc/put_career', { body: { p_id: link.id, p_rev: link.rev, p_sig: sig, p_meta: meta, p_data: await this.pack(raw) } });
    if (this.links()[k]?.id !== link.id) { if (d.ok && link.rev === 0) this.api('/rest/v1/careers?id=eq.' + link.id, { method: 'DELETE' }).catch(() => { }); return; } // deleted here while it was on its way
    if (d.ok || d.sig === sig) { delete link.tried; this.setLink(k, { ...link, rev: d.rev, sig }); return; }
    if (d.gone) { this.setLink(k); this.setHeld(k, this.fp(k)); return; }
    this.clash[k] = this.clean({ id: link.id, ...d });
  },
  // Put a copy from the account into a slot. before: the checksum the slot had when we decided to, '' for an empty one.
  async download(k, row, before) {
    if (this.tooNew(row)) throw Error('That career was saved by a newer version of the game. Reload this page first.');
    const got = await this.api('/rest/v1/rpc/get_career', { body: { p_id: row.id } }); if (!got) throw Error('That career is no longer in your account.');
    const raw = await this.unpack(got.data), d = r23Validate(raw), was = localStorage.getItem(k); row = this.clean(got);
    if (await this.elsewhere(k)) throw Error('That career is open in another tab. Close it there first.');
    if (this.sig(k) !== before) throw Error('That career changed while it was loading. Try again.');
    if (was) await r23Checkpoint(k, was); if (this.sig(k) !== before) throw Error('That career changed while it was loading. Try again.');
    try { ttSaveWrite(k, raw); } catch (e) { throw Error('There is not enough room on this device. Delete a career you no longer play.'); }
    const a = infos(); a[k] = { ...describe(d), at: row.meta.at || row.at, custom: String(row.meta.custom || '') }; localStorage.setItem(INFO_KEY, JSON.stringify(a));
    this.setHeld(k); delete this.clash[k]; delete this.newer[k]; delete this.asked[k]; this.setLink(k, { id: row.id, rev: row.rev, sig: this.sig(k), fp: this.fp(k) });
  },

  // ---- keeping both sides the same ----
  async sync() {
    if (!this.signedIn()) return this.show(this.who() ? 'out' : ''); if (this.busy) { this.again = 1; return this.busy; } clearTimeout(this.tm); this.tm = 0; this.show('sync');
    this.busy = this.lock('td-cloud-sync', () => this.pass()).then(() => { this.last = Date.now(); this.wait = 0; this.show(Object.keys(this.clash).length ? 'clash' : 'ok'); }, e => this.fail(e)).finally(() => { this.busy = null; if (this.again) { this.again = 0; this.later(4000); } this.prompt(); });
    return this.busy;
  },
  fail(e) { this.err = e.message; if (e.out) return this.show('out'); if (!e.offline) console.warn('Cloud save', e); this.wait = Math.min(600000, (this.wait || 15000) * 2); this.later(this.wait); this.show(e.offline ? 'offline' : /career_limit/.test(e.message) ? 'full' : 'err'); },
  later(ms) { if (!this.signedIn()) return; const at = Date.now() + ms; if (this.tm && this.at <= at) return; clearTimeout(this.tm); this.at = at; this.tm = setTimeout(() => { this.tm = 0; this.sync(); }, ms); },
  async pass() {
    const me = this.who().id, rows = (await this.api('/rest/v1/careers?select=id,rev,sig,meta,updated_at&order=updated_at.desc', { method: 'GET' })).map(r => this.clean(r)); if (this.who()?.id !== me) return; this.rows = rows; let bad, moved = 0;
    for (const k of SLOTS) {
      if (this.who()?.id !== me) return; let link = this.links()[k]; const row = link && rows.find(r => r.id === link.id);
      if (!this.has(k)) { if (link || this.held()[k]) this.forget(k); continue; }
      if (link && link.fp !== this.fp(k)) { this.forget(k); link = null; }
      if (!link) { if (this.held()[k]) continue; link = { id: crypto.randomUUID(), rev: 0, sig: '' }; }
      else if (!row && link.rev) { this.setLink(k); this.setHeld(k, this.fp(k)); continue; } // removed from the account on another device; the one here stays
      const mine = this.sig(k); delete this.clash[k]; delete this.newer[k];
      if (row && row.rev !== link.rev) {
        if (row.sig === mine || row.sig === link.tried) { link = { ...link, rev: row.rev, sig: row.sig }; delete link.tried; this.setLink(k, link); }
        else if (mine !== link.sig) { this.clash[k] = row; continue; }
        else if (this.open(k) || await this.elsewhere(k)) { this.newer[k] = row; continue; }
        else { try { await this.download(k, row, mine); } catch (e) { if (e.offline || e.out) throw e; bad = e; } continue; }
      }
      if (mine !== link.sig) try { moved = 1; await this.upload(k, link); } catch (e) { if (e.offline || e.out) throw e; if (/career_limit/.test(e.message)) { this.setLink(k); this.setHeld(k, this.fp(k)); nope(CLD_STATUS.full); } bad = e; }
    }
    if (moved) this.rows = (await this.api('/rest/v1/careers?select=id,rev,sig,meta,updated_at&order=updated_at.desc', { method: 'GET' })).map(r => this.clean(r)); if (bad) throw bad;
  },
  // Rows in the account that are not on this device.
  away() { const l = Object.values(this.links()).map(x => x.id); return this.signedIn() ? (this.rows || []).filter(r => !l.includes(r.id)) : []; },
  dirty(k) { const l = this.links()[k]; return !!l && this.has(k) && this.sig(k) !== l.sig; },
  // Ask only when nothing else is going on: no game, no dialog, no batch of weeks being simulated.
  calm() { return $('#modal').hidden && $('#game').hidden && !Tut.on && !R23.ex && !(typeof POL !== 'undefined' && POL.batch); },
  prompt() {
    if (!this.signedIn() || !this.calm()) return; const k = SLOTS.find(k => (this.clash[k] || this.newer[k]) && this.asked[k] !== (this.clash[k] || this.newer[k]).rev && (!L || slot === k)); if (!k) return;
    if (this.clash[k]) { this.asked[k] = this.clash[k].rev; return ACT.cldclash(k); }
    if (!this.open(k)) return; const r = this.newer[k]; this.asked[k] = r.rev;
    modal('<h2>A newer version is in your account</h2><p>You played this career on another device since this copy was opened.</p>' + cldSide('Your account', r.meta, r.at) + cldSide('This screen', describe({ L }), infos()[k]?.at) + '<div class="v2row">' + polBtn('cldtake|' + k, 'Open the newer one', 'v2primary') + polBtn('close', 'Not now') + '</div>');
  },
  show(s) { this.status = s; if (!$('#modal').hidden && UI.scr === cldScreen && !$('#sheet form')) screen(cldScreen); else if ($('#modal').hidden && !L && $('#game').hidden && !UI.step) { const now = [s, ...(this.rows || []).map(r => r.id + r.rev)].join(); if (now === this.drawn) return; this.drawn = now; const a = document.activeElement?.dataset?.a; titleScreen(); if (a) [...document.querySelectorAll('#app [data-a]')].find(e => e.dataset.a === a)?.focus({ preventScroll: true }); } },
  // After signing in: everything already here is held back until the player decides.
  async arrive() {
    const l = this.links(); for (const k of SLOTS) if (this.has(k) && !l[k]) this.setHeld(k, this.fp(k)); this.clash = {}; this.newer = {}; this.asked = {}; this.rows = null; this.err = ''; this.wait = 0;
    screen(cldScreen); await this.sync(); if (UI.scr !== cldScreen || !this.signedIn()) return; const n = Object.keys(this.held()).filter(k => this.has(k)).length;
    if (n) modal('<h2>Add ' + (n === 1 ? 'the career' : 'the ' + n + ' careers') + ' on this device?</h2><p>' + (n === 1 ? 'It stays' : 'They stay') + ' here either way. Adding ' + (n === 1 ? 'it' : 'them') + ' to your account lets you play on your other devices too.</p><div class="v2row">' + polBtn('cldaddall', n === 1 ? 'Add it' : 'Add all ' + n, 'v2primary') + polBtn('cloud', 'Choose later') + '</div>');
  },
};

// ---- screens ----
const CLD_STATUS = { '': '', sync: 'Saving…', ok: 'Saved online', offline: 'Offline. Careers are saved on this device and go online later.', out: 'You have been signed out. Sign in again to keep saving online.', clash: 'A career has two versions. Choose which to keep.', full: 'Your account is full at 12 careers. Remove one to add another.', err: 'Could not save online. Trying again soon.' };
const cldWhen = m => (m.year || '') + ({ pre: ' · Preseason', post: ' · Playoffs', off: ' · Offseason' }[m.ph] || (m.wk ? ' · Week ' + m.wk : '')) + (m.rec ? ' · ' + m.rec : '');
const cldTitle = m => m.custom || m.who || savedName(m);
const cldDate = t => t ? new Date(t).toLocaleString([], { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' }) : 'unknown';
const cldSide = (t, m, at) => '<div class="cld-side"><b>' + t + '</b><span>' + esc(cldWhen(m)) + (m.gm ? ' · ' + esc(m.gm) : '') + '</span><small>Last played ' + esc(cldDate(m.at || at)) + '</small></div>';
const cldCard = (m, small, act, buttons = '') => '<div class="v2save pol-save">' + helmet(m, 54) + (act ? '<button class="v2saveopen" data-a="' + act + '">' : '<div class="v2saveopen">') + '<b>' + esc(cldTitle(m)) + '</b><span>' + esc(savedName(m)) + ' · ' + esc(v2ModeTitle(m.mode || 'franchise')) + ' · ' + esc(cldWhen(m)) + '</span><small>' + small + '</small>' + (act ? '</button>' : '</div>') + buttons + '</div>';
const cldAway = a => a.map(r => cldCard(r.meta, 'In your account · last played ' + esc(cldDate(r.meta.at || r.at)), 'cldget|' + r.id, polBtn('cldget|' + r.id, 'Play here', 'v2primary'))).join('');
// An account is an email address or just a username. The service only knows addresses, so a username is kept as one under a name that
// can never receive mail (.invalid is reserved for that). Never change CLD_NAMES: every username account signs in through it.
const CLD_NAMES = '@players.throwback-td.invalid';
const cldAddress = t => t.includes('@') ? t : t.toLowerCase() + CLD_NAMES;
const cldNameOnly = u => String(u?.email || '').endsWith(CLD_NAMES);
const cldLogin = u => cldNameOnly(u) ? u.name || u.email.slice(0, -CLD_NAMES.length) : u?.email || '';
// Signing up: an email also needs a name to show other players, a username is that name already.
function cldKind() { const f = $('#cld-form[data-mode=up]'); if (!f) return; const mail = f.elements.email.value.includes('@'); f.querySelector('.cld-name').hidden = !mail; f.querySelector('.cld-only').hidden = mail; }
const cldEye = show => { const i = $('#cld-pw'), b = $('.cld-eye'); if (!i || !b) return; i.type = show ? 'text' : 'password'; b.textContent = show ? 'Hide' : 'Show'; b.setAttribute('aria-label', show ? 'Hide password' : 'Show password'); };
function cldForm(mode) {
  const up = mode === 'up', reset = mode === 'reset', set = mode === 'set';
  return v2Shell({ up: 'Create account', reset: 'Reset password', set: 'New password' }[mode] || 'Sign in', { up: 'Keep your careers online and pick them up on any device.', reset: 'We will email you a link to choose a new password.', set: esc(cldLogin(Cloud.who())) }[mode] || 'Pick up your careers on this device.',
    '<form id="cld-form" class="v2panel cld-form" data-mode="' + mode + '" novalidate>' + (set ? '' : '<label>' + (reset ? 'Email' : 'Username or email') + '<input name="email" type="text" maxlength="200" autocomplete="username"' + (reset ? ' inputmode="email"' : '') + ' autocapitalize="none" autocorrect="off" spellcheck="false"></label>') +
    (up ? '<small class="cld-only">With only a username, a forgotten password can’t be reset. Use an email if you want that.</small><label class="cld-name" hidden>Name other players see<input name="name" type="text" maxlength="30" autocomplete="nickname"></label>' : '') +
    (reset ? '' : '<div class="cld-field"><label for="cld-pw">Password</label><div class="cld-pw"><input id="cld-pw" name="password" type="password" maxlength="72" autocapitalize="none" autocorrect="off" spellcheck="false" autocomplete="' + (up || set ? 'new-password' : 'current-password') + '"><button type="button" class="v2btn cld-eye" data-a="cldeye" aria-label="Show password">Show</button></div></div>') + (up || set ? '<small>At least 8 characters.</small>' : '') + (reset ? '<small>An account made with only a username has no email, so it can’t be reset.</small>' : '') +
    '<p class="cld-err" role="alert" hidden></p><button type="submit" class="v2btn v2primary">' + ({ up: 'Create account', reset: 'Send link', set: 'Save password' }[mode] || 'Sign in') + '</button></form>' +
    (set ? '' : '<div class="v2row">' + (mode ? polBtn('cldform|', 'I have an account') : polBtn('cldform|up', 'Create account') + polBtn('cldform|reset', 'Forgot password')) + '</div>') + '<p class="v2muted">You can keep playing without an account. Careers already on this device stay here.</p>', polBtn('cldclose', 'Back'));
}
function cldScreen() {
  const u = Cloud.who(), l = Cloud.links(), h = Cloud.held(), a = saves(), away = Cloud.away(), st = Cloud.status;
  const here = a.map(s => { const link = l[s.k], c = Cloud.clash[s.k]; return cldCard(s, c ? 'Two versions. Choose which to keep.' : link ? (link.rev && !Cloud.dirty(s.k) ? 'Saved online' : 'Not online yet') : 'On this device only', '', c ? polBtn('cldclash|' + s.k, 'Choose', 'v2primary') : link ? '' : polBtn('cldadd|' + s.k, 'Add to account', 'v2primary')); }).join('');
  return v2Shell('Account', '', polPanel(esc(u?.name || cldLogin(u)), (cldNameOnly(u) ? polRow('Username', esc(cldLogin(u))) : u?.name ? polRow('Email', esc(u.email)) : '') + '<p class="cld-status" data-s="' + st + '">' + esc((st === 'err' && Cloud.err && !/^Error \d/.test(Cloud.err) ? 'Could not save online: ' + Cloud.err : CLD_STATUS[st]) || '') + (st === 'ok' && Cloud.last ? ' · ' + esc(cldDate(Cloud.last)) : '') + '</p><div class="v2row">' + (Cloud.signedIn() ? polBtn('cldsync', 'Save now', st === 'sync' ? 'disabled' : '') : polBtn('cldform|', 'Sign in again', 'v2primary')) + polBtn('cldout', 'Sign out') + '</div>') +
    (away.length ? polPanel('In your account', '<div class="v2saves">' + away.map(r => cldCard(r.meta, 'Last played ' + esc(cldDate(r.meta.at || r.at)), '', polBtn('cldget|' + r.id, 'Play here', 'v2primary') + polBtn('cldrm|' + r.id, 'Delete', 'pol-danger'))).join('') + '</div>') : '') +
    polPanel('On this device', here ? '<div class="v2saves">' + here + '</div>' : '<p class="v2muted">No careers here yet. New ones you start are saved to your account.</p>') +
    (Cloud.signedIn() ? '<div class="v2row">' + polBtn('cldform|set', 'Change password') + polBtn('cldkill', 'Delete account') + '</div>' : ''), polBtn('cldclose', 'Back'));
}
const cldOpen = k => { slot = k; try { loadSave(); openGame(); } catch (e) { L = null; ACT.r23damaged(k, e); } };
const cldSay = t => { const e = $('#sheet .cld-err'); if (e) { e.textContent = t; e.hidden = !t; } else if (t) nope(t); };
// Errors in words a player can act on.
function cldWhy(e, name) {
  if (e.offline) return 'Could not reach the account service. Check your connection and try again.'; const c = e.code, m = e.message;
  if (c === 'invalid_credentials') return name ? 'That username and password do not match. If you signed up with an email, use the email.' : 'That email and password do not match.'; if (c === 'user_already_exists' || c === 'email_exists') return name ? 'That username is taken. Pick another, or sign in if it is yours.' : 'There is already an account with that email. Sign in instead.';
  if (c === 'weak_password') return 'Choose a stronger password, at least 8 characters.'; if (c === 'same_password') return 'That is already your password.'; if (/email_address_invalid|validation_failed/.test(c)) return name ? 'That username does not look right.' : 'That email address does not look right.';
  if (c === 'email_not_confirmed') return 'Open the link in the email we sent you, then sign in.'; if (c === 'email_address_not_authorized') return 'Password emails are not available for this address yet.'; if (e.status === 429) return 'Too many tries. Wait a few minutes and try again.'; if (e.out) return 'You have been signed out. Sign in again.'; return m;
}
Object.assign(ACT, {
  cloud() { if (!Cloud.on) return; if (!Cloud.who()) return ACT.cldform(''); screen(cldScreen); if (Cloud.signedIn() && Date.now() - Cloud.last > 15000) Cloud.sync(); },
  cldform(m = '') { screen(() => cldForm(m)); $('#cld-form input')?.focus({ preventScroll: true }); },
  cldeye() { const i = $('#cld-pw'); if (!i) return; cldEye(i.type === 'password'); i.focus({ preventScroll: true }); const n = i.value.length; i.setSelectionRange?.(n, n); },
  cldclose() { closeModal(); L ? render() : titleScreen(); },
  async cldsync() { await Cloud.sync(); if (Cloud.status === 'ok') toast('Saved to your account.'); },
  cldaddall() { for (const k of SLOTS) Cloud.setHeld(k); screen(cldScreen); Cloud.sync(); }, cldadd(k) { Cloud.setHeld(k); screen(cldScreen); Cloud.sync(); },
  async cldget(id) {
    const row = Cloud.away().find(r => r.id === id); if (!row || L || Cloud.getting) return; const k = freeSlot(); if (!k) return nope('All six places on this device are used. Delete a career here first.');
    Cloud.getting = 1; toast('Loading your career…'); try { await Cloud.lock('td-cloud-sync', () => Cloud.download(k, row, '')); } catch (e) { Cloud.getting = 0; nope(cldWhy(e)); return Cloud.sync(); } Cloud.getting = 0; if (!L) { closeModal(); cldOpen(k); }
  },
  cldclash(k) {
    const r = Cloud.clash[k], s = saves().find(x => x.k === k); if (!r || !s) return; Cloud.asked[k] = r.rev;
    modal('<h2>' + esc(cldTitle(s)) + ' has two versions</h2><p>You played it on two devices before they could sync. Nothing has been replaced.</p>' + cldSide('This device', s, s.at) + cldSide('Your account', r.meta, r.at) + '<div class="v2row">' + polBtn('cldboth|' + k, 'Keep both', 'v2primary') + polBtn('cldmine|' + k, 'Keep this device’s') + polBtn('cldtake|' + k, 'Keep the account’s') + '</div>');
  },
  // Keep both: the one here becomes a career of its own, and the other stays in the account.
  cldboth(k) {
    if (!Cloud.clash[k]) return; if (Cloud.rows && Cloud.rows.length >= Cloud.MAX) return nope('Your account is full at 12 careers. Remove one first.'); const a = infos(), s = saves().find(x => x.k === k); a[k] = { ...a[k], custom: (cldTitle(s).slice(0, 38) + ' (copy)') }; Cloud.write(INFO_KEY, a);
    Cloud.forget(k); closeModal(); if (!L) titleScreen(); toast('Kept both. The one here is marked “copy”.'); Cloud.sync();
  },
  cldmine(k) { const r = Cloud.clash[k], l = Cloud.links()[k]; if (!r || !l) return; Cloud.setLink(k, { ...l, rev: r.rev, sig: '' }); delete Cloud.clash[k]; closeModal(); if (!L) titleScreen(); Cloud.sync(); },
  async cldtake(k) {
    const r = Cloud.clash[k] || Cloud.newer[k]; if (!r) return; const open = Cloud.open(k); closeModal(); toast('Loading the other version…');
    try { await Cloud.lock('td-cloud-sync', () => Cloud.download(k, r, Cloud.sig(k))); } catch (e) { return nope(cldWhy(e)); }
    if (open && Cloud.open(k)) cldOpen(k); else if (!L) titleScreen(); toast('Now playing the version from your account.'); Cloud.sync();
  },
  cldrm(id) { const r = Cloud.away().find(x => x.id === id); if (r) modal('<h2>Delete from your account?</h2><p>' + esc(cldTitle(r.meta)) + ' · ' + esc(cldWhen(r.meta)) + '</p><p>It is not on this device, so this deletes it for good.</p><div class="v2row">' + polBtn('cloud', 'Keep it', 'v2primary') + polBtn('cldrmdo|' + id, 'Delete for good', 'pol-danger') + '</div>'); },
  async cldrmdo(id) { screen(cldScreen); try { await Cloud.api('/rest/v1/careers?id=eq.' + encodeURIComponent(id), { method: 'DELETE' }); toast('Deleted from your account.'); } catch (e) { nope(cldWhy(e)); } Cloud.sync(); },
  cldout() { const n = SLOTS.filter(k => Cloud.dirty(k)).length; modal('<h2>Sign out?</h2><p>The careers on this device stay here, so anyone using this browser can play them.</p>' + (n ? '<p>' + (n === 1 ? 'One career has' : n + ' careers have') + ' changes that are not online yet.</p>' : '') + '<div class="v2row">' + polBtn('cldoutdo', 'Sign out', 'v2primary') + polBtn('cloud', 'Cancel') + '</div>'); },
  async cldoutdo() { const s = Cloud.read(Cloud.SESS); clearTimeout(Cloud.tm); Cloud.tm = 0; Cloud.write(Cloud.SESS); Object.assign(Cloud, { rows: null, clash: {}, newer: {}, asked: {}, status: '' }); ACT.cldclose(); toast('Signed out.'); if (s?.access) Cloud.api('/auth/v1/logout?scope=local', { token: s.access }).catch(() => { }); },
  cldkill() { modal('<h2>Delete your account?</h2><p>This deletes your account and every career saved in it, for good. Careers on this device stay here.</p><label>Type DELETE to confirm<input type="text" id="cld-kill" autocomplete="off"></label><div class="v2row">' + polBtn('cloud', 'Keep my account', 'v2primary') + polBtn('cldkilldo', 'Delete account', 'pol-danger') + '</div>'); },
  async cldkilldo() { if ($('#cld-kill')?.value.trim().toUpperCase() !== 'DELETE') return nope('Type DELETE first.'); const id = Cloud.who()?.id; try { await Cloud.api('/rest/v1/rpc/delete_me', { body: {} }); } catch (e) { return nope(cldWhy(e)); } for (const key of [Cloud.LINKS, Cloud.HELD]) { const all = Cloud.read(key); if (all) { delete all[id]; Cloud.write(key, all); } } Cloud.write(Cloud.SESS); Object.assign(Cloud, { rows: null, clash: {}, newer: {}, status: '' }); ACT.cldclose(); toast('Your account is deleted.'); },
});
document.addEventListener('submit', async e => {
  if (e.target?.id !== 'cld-form') return; e.preventDefault(); const f = e.target, mode = f.dataset.mode, v = n => f.elements[n]?.value || '', email = v('email').trim(), pw = v('password'), b = f.querySelector('[type=submit]'); if (b.disabled) return; cldSay('');
  const only = !!f.elements.email && !email.includes('@');
  if (f.elements.email && !email) return cldSay(mode === 'reset' ? 'Enter your email address.' : 'Enter a username or email.'); if (only && mode === 'reset') return cldSay('Enter the email you signed up with. A username account can’t be reset.');
  if (f.elements.email && !only && !/^\S+@\S+\.\S+$/.test(email)) return cldSay('That email address does not look right.'); if (only && mode === 'up' && !/^[a-z0-9_-]{3,20}$/i.test(email)) return cldSay('A username is 3 to 20 letters, numbers, dashes or underscores, with no spaces.'); if (f.elements.password && !pw) return cldSay('Enter your password.'); if ((mode === 'up' || mode === 'set') && pw.length < 8) return cldSay('The password needs at least 8 characters.'); const name = only ? email : v('name').trim(); if (mode === 'up' && !name) { cldKind(); return cldSay('Enter a name for other players to see.'); }
  cldEye(false); b.disabled = true; const address = cldAddress(email); try {
    const back = encodeURIComponent(location.origin + location.pathname);
    if (mode === 'reset') { await Cloud.api('/auth/v1/recover?redirect_to=' + back, { auth: false, body: { email } }); ACT.cldform(''); return modal('<h2>Check your email</h2><p>If ' + esc(email) + ' has an account, a link is on its way. It can take a few minutes.</p><div class="v2row">' + polBtn('cldform|', 'OK', 'v2primary') + '</div>'); }
    if (mode === 'set') { await Cloud.api('/auth/v1/user', { method: 'PUT', body: { password: pw } }); ACT.cloud(); return toast('Password saved.'); }
    const d = mode === 'up' ? await Cloud.api('/auth/v1/signup?redirect_to=' + back, { auth: false, body: { email: address, password: pw, data: { name } } }) : await Cloud.api('/auth/v1/token?grant_type=password', { auth: false, body: { email: address, password: pw } });
    if (!d?.access_token) { ACT.cldform(''); return modal('<h2>Check your email</h2><p>Open the link we sent to ' + esc(email) + ', then sign in.</p><div class="v2row">' + polBtn('cldform|', 'OK', 'v2primary') + '</div>'); }
    Cloud.keep(d, name); await Cloud.arrive();
  } catch (x) { cldSay(cldWhy(x, only)); } finally { b.disabled = false; }
});
document.addEventListener('input', e => { if (e.target?.name === 'email' && e.target.form?.id === 'cld-form') cldKind(); });

if (Cloud.on) {
  // Every save counts as a change. During a game the upload waits longer, because the game saves after each play.
  { const old = r23AfterSave; r23AfterSave = function (...a) { const r = old(...a); if (Cloud.signedIn() && !R23.ex) Cloud.later(L?.live ? 60000 : 12000); return r; }; }
  { const old = ACT.saveNow; ACT.saveNow = () => { old(); if (Cloud.signedIn()) Cloud.later(300); }; }
  { const old = ACT.tt303exit; ACT.tt303exit = () => { old(); if (!L && Cloud.signedIn()) Cloud.later(300); }; }
  { const old = ACT.polname; ACT.polname = k => { old(k); Cloud.later(300); }; }
  // Before a career opens, take the newer copy if another device has one. Never waits long, and never blocks playing offline.
  { const old = ACT.load; ACT.load = async k => {
    const link = Cloud.signedIn() && Cloud.links()[k]; if (!link?.rev || Cloud.opening) return Cloud.opening ? undefined : old(k); Cloud.opening = 1; const slow = setTimeout(() => toast('Checking for a newer version…'), 500);
    try { const d = await Cloud.api('/rest/v1/careers?select=id,rev,sig,meta,updated_at&id=eq.' + link.id, { method: 'GET', wait: 2500 }), row = d?.[0] && Cloud.clean(d[0]), mine = Cloud.sig(k);
      if (row && row.rev !== link.rev && row.sig !== mine && row.sig !== link.tried && !L) { if (mine !== link.sig) { Cloud.clash[k] = row; return ACT.cldclash(k); } toast('Loading the newer version from your account…'); await Cloud.lock('td-cloud-sync', () => Cloud.download(k, row, mine)); }
    } catch (e) { if (!e.offline && !e.out) toast(cldWhy(e)); } finally { clearTimeout(slow); Cloud.opening = 0; } if (!L) old(k);
  }; }
  // A slot that is emptied is no longer tied to anything online, so a new career there never lands on the old one.
  { const old = ACT.poldel; ACT.poldel = k => { const had = Cloud.has(k); old(k); if (had && !Cloud.has(k)) { Cloud.forget(k); Cloud.later(300); } }; }
  { const old = ACT.dodel; ACT.dodel = k => { old(k); if (!Cloud.has(k)) Cloud.forget(k); }; }
  { const old = ACT.poldelete; ACT.poldelete = k => { const link = Cloud.links()[k], s = saves().find(x => x.k === k); if (!link?.rev || !s || !Cloud.signedIn()) return old(k); modal('<h2>Delete career?</h2><p>' + esc(cldTitle(s)) + ' · ' + esc(cldWhen(s)) + '</p>' + (Cloud.dirty(k) ? '<p>The newest changes here are not online yet.</p>' : '') + '<div class="v2row">' + polBtn('polmanage', 'Keep career', 'v2primary') + polBtn('poldel|' + k, 'Remove from this device') + polBtn('cldboom|' + k, 'Delete everywhere', 'pol-danger') + '</div><p class="v2muted">Removing it here keeps the copy in your account.</p>'); }; }
  ACT.cldboom = async k => { const link = Cloud.links()[k]; if (!link) return; try { await Cloud.api('/rest/v1/careers?id=eq.' + link.id, { method: 'DELETE' }); } catch (e) { return nope(cldWhy(e)); } ACT.poldel(k); };
  // Where it shows: a button on the title page, careers waiting in the account, and a line under Manage saves.
  const chip = () => { const s = Cloud.status, t = !Cloud.who() ? 'Sign in' : !Cloud.signedIn() ? 'Sign in again' : 'Account · ' + ({ ok: 'Saved', sync: 'Saving', offline: 'Offline', clash: 'Choose', full: 'Full', err: 'Not saved' }[s] || 'On'); return polBtn('cloud', t, 'cld-chip' + (['clash', 'full', 'err'].includes(s) || Cloud.who() && !Cloud.signedIn() ? ' cld-look' : '')); };
  const waiting = f => { const a = Cloud.away().filter(f); return a.length ? '<section class="v2panel cld-away"><h2>In your account</h2><div class="v2saves">' + cldAway(a) + '</div></section>' : ''; };
  { const old = v2ModePage; v2ModePage = function () { return old().replace('<footer class="v2foot">', () => '<footer class="v2foot">' + chip()).replace('</main>', () => waiting(r => !C271_LEAGUES[UI.c271League] || c271LevelModes(UI.c271League).includes(r.meta.mode || 'franchise')) + '</main>'); }; }
  { const old = v2SavePage; v2SavePage = mode => old(mode).replace('</main>', () => waiting(r => (r.meta.mode || 'franchise') === mode) + '</main>'); }
  { const old = collegeMenu; collegeMenu = function () { return old().replace('</main>', () => waiting(r => r.meta.mode === 'college') + '</main>'); }; }
  { const old = ACT.polmanage; ACT.polmanage = () => { old(); const draw = UI.scr; if (!draw) return; screen(() => draw().replace('<main class="v2body">', () => '<main class="v2body">' + polPanel('Account', '<p>' + esc(Cloud.signedIn() ? cldLogin(Cloud.who()) + '. ' + (CLD_STATUS[Cloud.status] || '') : 'Sign in to keep your careers online and play them on any device.') + '</p>' + (L ? '' : polBtn('cloud', Cloud.who() ? 'Open account' : 'Sign in'))))); }; }
  // The link in a password email comes back here with a session in the address. Take it out of the address right away.
  const back = new URLSearchParams(location.hash.slice(1)); if (back.get('access_token') || back.get('error_code')) {
    history.replaceState(null, '', location.pathname + location.search); const type = back.get('type'), token = back.get('access_token');
    if (!token) setTimeout(() => modal('<h2>That link no longer works</h2><p>Links work once and run out after a while. Ask for a new one.</p><div class="v2row">' + polBtn('cldform|reset', 'Send a new link', 'v2primary') + polBtn('close', 'Close') + '</div>'), 0);
    else (async () => { try { const user = await Cloud.api('/auth/v1/user', { method: 'GET', token }); Cloud.keep({ access_token: token, refresh_token: back.get('refresh_token'), expires_in: +back.get('expires_in') || 3600, user }); if (type === 'recovery') { for (const k of SLOTS) if (Cloud.has(k) && !Cloud.links()[k]) Cloud.setHeld(k, Cloud.fp(k)); ACT.cldform('set'); Cloud.sync(); } else await Cloud.arrive(); } catch (e) { nope(cldWhy(e)); } })();
  }
  addEventListener('online', () => Cloud.later(500)); document.addEventListener('visibilitychange', () => { if (!Cloud.signedIn()) return; if (document.hidden) { if (SLOTS.some(k => Cloud.dirty(k))) Cloud.sync(); } else if (Date.now() - Cloud.last > 20000) Cloud.later(300); });
  addEventListener('storage', e => { if (e.key === Cloud.SESS) Cloud.show(Cloud.who() ? Cloud.status : ''); });
  setInterval(() => { Cloud.hold(); if (!Cloud.busy) Cloud.prompt(); }, 2000);
  if (!L) titleScreen(); if (Cloud.signedIn()) Cloud.later(400); else if (Cloud.who()) Cloud.status = 'out';
}
