// Friends: find another player by username, and invite friends to an online league or an online exhibition. No code has to be passed on:
// an invite carries it, and joining goes through the same pages as joining with a code (js/online.js, js/live.js).
// The tables and the rules are in supabase/friends.sql. Loads after js/olhome.js.
// For other files: FR.friends is a list of { id, name, tag, on (here now) }, FR.load() asks again, ACT.friends() opens the page.
const FR = {
  me: null, friends: [], asks: [], sent: [], invites: [], out: [], at: 0, tried: 0, off: false, err: '', known: null, user: '',
  on: () => OL.on() && Cloud.signedIn(), waits() { return this.on() ? this.asks.length + this.invites.length : 0; },
  who(id) { return this.friends.find(f => f.id === id); }, invited(id, to) { return this.out.find(i => i.to === id && (i.league === to || i.game === to)); },
  clear() { Object.assign(this, { me: null, friends: [], asks: [], sent: [], invites: [], out: [], at: 0, tried: 0, known: null, err: '' }); },
  async load() {
    const id = Cloud.who()?.id; if (!this.on()) return; if (this.user !== id) { this.clear(); this.user = id; } if (this.busy) return this.busy; this.tried = Date.now();
    this.busy = (async () => {
      try { const [d, tours] = await Promise.all([OL.rpc('fr_get'), typeof ET === 'undefined' ? [] : ET.look()]); if (Cloud.who()?.id !== id) return; d.invites = [...tours, ...d.invites || []]; for (const k of ['friends', 'asks', 'sent', 'invites', 'out']) this[k] = d[k] || []; this.me = d.me; this.at = Date.now(); this.off = false; this.err = ''; this.news(); }
      catch (e) { if (/does not exist|schema cache|Could not find/i.test(e.message)) this.off = true; else this.err = olWhy(e); }
    })().finally(() => { this.busy = null; this.draw(); }); return this.busy;
  },
  // Say it once when something new comes in while another page is open. The home screen has its own note.
  news() {
    const now = [...this.asks.map(a => ['a' + a.id, `${a.name} wants to be your friend.`]), ...this.invites.map(i => ['i' + i.id, `${i.from} invites you to ${i.kind === 'game' ? 'a game' : i.kind === 'tour' ? 'a tournament' : i.name}.`])], fresh = this.known && now.filter(x => !this.known.has(x[0]));
    this.known = new Set(now.map(x => x[0])); if (fresh?.length && $('#game').hidden && !frHere() && !document.querySelector('#hs:is(.hstitle,.hsmodes)')) toast(fresh[0][1] + (L || LV.id ? ' You find it on the home screen.' : ''));
  },
  // Every so often while the game is on screen, but never during a game. More often where an answer is expected.
  tick() { if (!this.on() || document.hidden || !$('#game').hidden || OL.busy || Date.now() - this.tried < (this.off ? 3e5 : frHere() || LV.id ? 8e3 : L ? 6e4 : 2e4)) return; this.load(); },
  draw() {
    this.note(); if (LV.id) return lvPaint(); if (OL.open() && olUI().page === 'people' && !OL.busy && $('#modal').hidden) return this.same(olDraw); if (frHere() && !OL.busy) this.same(() => {
      const e = document.activeElement, id = e?.tagName === 'INPUT' ? e.id : '', at = id && e.selectionStart, y = $('.v2body')?.scrollTop, w = window.scrollY; olKeep(); titleScreen(); const x = id && document.getElementById(id); if (x) { x.focus({ preventScroll: true }); x.setSelectionRange?.(at, at); } const b = $('.v2body'); if (b) b.scrollTop = y || 0; window.scrollTo?.(0, w || 0); });
  },
  same(f) { const k = JSON.stringify([this.friends, this.asks, this.sent, this.invites, this.out, this.off, this.err, olUI().page]); if (k === this.drawn) return; this.drawn = k; f(); },
  // The note on the home screen, under the one of the leagues.
  note() {
    const body = !L && document.querySelector('#hs:is(.hstitle,.hsmodes)>.v2body'); if (!body) return; for (const e of document.querySelectorAll('#hs .hsfoot [data-a=friends] span')) e.textContent = frLabel();
    const row = (a, i, s, t) => `<button class="octurn" data-a="${a}">${i}<span><small>${s}</small><b>${t}</b></span>${hsIcon('go')}</button>`, ic = `<span class="fric">${hsIcon('people')}</span>`, a = this.on() ? [...this.invites.slice(0, 2).map(i => row('frjoin|' + esc(i.id), i.kind === 'game' && frTeam(i) ? helmet(frTeam(i), 44) : ic, i.kind === 'game' ? 'Game invite' : i.kind === 'tour' ? 'Tournament invite' : 'League invite', esc(frSay(i)))), ...(this.asks.length ? [row('friends', ic, 'Friend request', this.asks.length === 1 ? esc(this.asks[0].name) + ' wants to be your friend.' : this.asks.length + ' people want to be your friend.')] : [])] : [];
    if (this.on() && typeof ET !== 'undefined') for (const x of ET.list.filter(x => x.wait).slice(0, 1)) a.unshift(row('extopen|' + esc(x.id), helmet(exTeam(x.meta, x.tid), 44), 'Tournament', esc(x.wait) + ' is waiting to play you.')); const h = a.join(''), was = body.querySelector(':scope>.frturns'); if ((was?.dataset.k || '') !== h) { was?.remove(); if (h) { const d = document.createElement('div'); d.className = 'frturns'; d.dataset.k = h; d.innerHTML = h; body.prepend(d); } HS.paint(); }
  },
};
const frHere = () => !L && UI.step === 'online' && ['fr', 'list', 'ex'].includes(UI.ol?.page), frLabel = () => 'Friends' + (FR.waits() ? ` (${FR.waits()})` : '');
const frTeam = i => i.meta?.mine != null && typeof exTeam === 'function' ? exTeam(i.meta, i.meta.mine) || null : null;
const frSay = i => i.kind === 'tour' ? `${i.from} invites you to a tournament.` : i.kind === 'game' ? `${i.from} wants to play you${i.here ? ' and is waiting now' : ''}.` : `${i.from} invites you to ${i.name}.`;
const frFace = f => `<span class="frface ${f.on ? 'on' : ''}" aria-hidden="true">${esc([...f.name][0].toUpperCase())}</span>`;
const frRow = (f, small, acts) => `<div class="ol-person">${frFace(f)}<span><b>${esc(f.name)}</b><small>${small}</small></span>${acts}</div>`, frTag = f => f.tag === f.name.toLowerCase() ? '' : esc(f.tag);
// Invites, on the friends page and on the page they are for.
const frInvites = kind => { const a = FR.on() ? FR.invites.filter(i => !kind || i.kind === kind || kind === 'game' && i.kind === 'tour') : []; return a.length ? polPanel('Invites', a.map(i => `<div class="ol-person">${i.kind === 'game' && frTeam(i) ? helmet(frTeam(i), 44) : `<span class="frface">${hsIcon('people')}</span>`}<span><b>${esc(frSay(i))}</b><small>${i.kind === 'tour' ? `${+i.size} teams, ${esc(exSay(i.meta))}` : i.kind === 'game' ? esc(exSay(i.meta)) : `${esc(olWhen(i.meta).replace(' · ', ', '))}, ${+i.people} ${+i.people === 1 ? 'manager' : 'managers'}`}</small></span>${polBtn('frjoin|' + esc(i.id), i.kind === 'game' ? 'Play' : 'Pick a team', 'v2primary')}${polBtn('frno|' + esc(i.id), 'No thanks')}</div>`).join('')) : ''; };
function frPage() {
  const S = b => v2Shell('Friends', 'Play against people you know, in a league or a single game.', b, polBtn('olback', 'Back'), 'ONLINE') + olBusy(), u = olUI();
  if (!Cloud.signedIn()) return S(polPanel('Sign in first', '<p>Friends find you through your account.</p><div class="v2row">' + polBtn('cldform|', 'Sign in', 'v2primary') + polBtn('cldform|up', 'Create account') + '</div>'));
  if (FR.off) return S('<p>Friends are not switched on yet.</p>'); if (!FR.at) return S(FR.err ? `<p class="cld-err">${esc(FR.err)}</p>` : '<p class="v2muted">Loading your friends…</p>');
  const list = [...FR.friends].sort((a, b) => b.on - a.on), here = f => [frTag(f), f.on ? '<i class="fron">Here now</i>' : ''].filter(Boolean).join(', ');
  return S((FR.err ? `<p class="cld-err">${esc(FR.err)}</p>` : '') + frInvites() +
    (FR.asks.length ? polPanel('Friend requests', FR.asks.map(f => frRow(f, frTag(f), polBtn(`fransw|${esc(f.id)}|yes`, 'Accept', 'v2primary') + polBtn(`fransw|${esc(f.id)}|no`, 'Decline'))).join('')) : '') +
    polPanel('Add a friend', `<div class="fradd"><input id="fr-tag" type="text" maxlength="40" aria-label="Username" placeholder="Their username" value="${esc(u.tag || '')}" autocomplete="off" autocapitalize="none" autocorrect="off" spellcheck="false">${polBtn('fradd', 'Send request', 'v2primary')}</div><p class="frme">Friends find you as <b>${esc(FR.me.tag)}</b></p>`) +
    polPanel('Your friends', list.map(f => frRow(f, here(f), polBtn('frplay|' + esc(f.id), 'Play a game', 'v2primary') + polBtn('frleague|' + esc(f.id), 'Invite to a league') + polBtn('frdrop|' + esc(f.id), 'Remove'))).join('') || '<p>Nobody yet. Send a request to somebody, or tell them your username.</p>') +
    (FR.sent.length ? polPanel('Waiting for an answer', FR.sent.map(f => frRow(f, frTag(f), polBtn(`fransw|${esc(f.id)}|drop`, 'Take back'))).join('')) : ''));
}
// Friends to invite, in the lobby of a game and on the managers page of a league.
const frPick = (to, skip = () => false) => {
  if (!FR.on() || FR.off || !FR.at) return ''; const a = FR.friends.filter(f => !skip(f)).sort((x, y) => y.on - x.on);
  return polPanel('Invite a friend', a.map(f => { const i = FR.invited(f.id, to); return frRow(f, f.on ? '<i class="fron">Here now</i>' : frTag(f), i ? `<b class="frdone">Invited</b>${polBtn('frback|' + esc(i.id), 'Take back')}` : polBtn(`frinv|${esc(f.id)}|${esc(to)}`, 'Invite', 'v2primary')); }).join('') || '<p>No friends to invite yet. Add them on the Friends page of the home screen, and they need no code.</p>');
};

{ const old = olWhy; olWhy = e => ({ fr_none: 'Nobody has that username. Check it with them.', fr_self: 'That is you.', fr_no: 'They turned down your last request. They can still add you.', fr_full: 'A hundred friends is the most.', fr_many: 'You have too many open requests or invites. Take one back first.', fr_not: 'You are not friends any more.', fr_gone: 'That game is not open any more.', fr_noteam: 'Every team in this league is taken.' })[e.message] || old(e); }
// ---- where it shows ----
{ const old = olPages; olPages = function () {
  const u = olUI(); if (u.page === 'fr') return frPage(); let h = old(); if (!Cloud.signedIn() || !['list', 'ex'].includes(u.page)) return h; const inv = frInvites(u.page === 'ex' ? 'game' : 'league');
  if (inv) h = h.replace(/<main class="v2body[^>]*>/, m => m + inv); if (u.page === 'list') h = h.replace('<div class="ohtiles">', () => '<div class="ohtiles">' + ohTile('friends', 'chat', frLabel(), 'Add people you know and invite them')); return h;
}; }
{ const old = lvPages; lvPages = function (u) { const h = old(u), f = u.page === 'exnew' && FR.who(u.friend); return f ? h.replace('You get a code. Your friend joins with it on their own device.', () => `${esc(f.name)} gets an invite and joins on their own device.`).replace('>Get a code<', () => `>Invite ${esc(f.name)}<`) : h; }; }
{ const old = lvLobby; lvLobby = function () { const h = old(), i = LV.info; if (!i || i.league || i.other || i.status === 'live') return h; const p = polPanel('Players', ''), at = h.indexOf(p.slice(0, p.indexOf('Players') + 7)), x = frPick(i.id); return at < 0 ? h : h.slice(0, at) + x + h.slice(at); }; }
{ const old = olPeople; olPeople = function () { const h = old(), x = OL.info.boss ? frPick(OL.id) : ''; if (!x) return h; const p = polPanel('Invite people', ''), at = h.indexOf(p.slice(0, p.indexOf('Invite people') + 13)); return at < 0 ? h + x : h.slice(0, at) + x + h.slice(at); }; }
{ const old = olPage; olPage = function () { const h = old(); return OL.info?.boss && !FR.off && olUI().page === 'home' ? h.replace(/(<button[^>]*data-a="olcopy">Copy code<\/button>)/, (_, b) => ohBtn('frhome', 'Invite friends', 1) + b) : h; }; }
{ const old = hsPage; hsPage = function (sheet, h1) { return !sheet && h1 === 'Friends' ? { pic: 'online', t: 'Friends', d: 'Invite them to a league or a game' } : old(sheet, h1); }; }
if (OL.on()) { HS_TOOLS.friends = 'people'; const old = v2ModePage; v2ModePage = function () { return old().replace('<footer class="hsfoot">', m => `${m}<button data-a="friends">${hsIcon('people')}<span>${frLabel()}</span></button>`); }; }
{ const old = OC.note; OC.note = function () { old.call(this); FR.note(); }; }

// ==== the managers of your league: a friend request from their team page and from the managers page (supabase/friends-league.sql) ====
const FL = {
  id: '', at: 0, tried: 0, by: {}, off: 0,
  async load() {
    const id = OL.id; if (this.busy || !OL.open() || !Cloud.signedIn()) return; if (this.id !== id) Object.assign(this, { id, at: 0, by: {} }); this.busy = 1; this.tried = Date.now(); const was = JSON.stringify([this.at > 0, this.by]);
    try { const a = await OL.rpc('fr_league', { p_id: id }); if (OL.id !== id) return; this.by = Object.fromEntries(a.map(x => [x.tid, x.s])); this.at = Date.now(); this.off = 0; } catch (e) { if (/does not exist|schema cache|Could not find/i.test(e.message)) this.off = 1; } finally { this.busy = 0; }
    if (JSON.stringify([this.at > 0, this.by]) !== was && OL.open() && !OL.busy && ['team', 'people'].includes(olUI().page) && $('#modal').hidden && $('#game').hidden) olDraw();
  },
  // The button for one team, or nothing: your own team, a computer team, or before the service has answered.
  btn(tid, cl = '') {
    const w = OL.who(tid); if (!w || w.you || !FR.on()) return ''; if (Date.now() - this.tried > (this.off ? 3e5 : 15000) || this.id !== OL.id && !this.busy) setTimeout(() => this.load(), 0); if (this.off || this.id !== OL.id || !this.at) return '';
    const s = this.by[tid]; return s === 'yes' || s === 'sent' ? `<button class="${cl} frstate" disabled>${s === 'yes' ? 'Friends' : 'Request sent'}</button>` : s ? `<button class="${cl}" data-a="frmate|${tid}">${s === 'asked' ? 'Accept friend request' : 'Send friend request'}</button>` : '';
  },
};
ACT.frmate = async t => {
  const tid = +t, w = OL.open() && OL.who(tid); if (!w || w.you || FL.asking) return; FL.asking = 1;
  try { const r = await OL.rpc('fr_league_ask', { p_id: OL.id, p_tid: tid }); toast(r.now === 'yes' ? `You and ${w.name} are friends.` : `Friend request sent to ${w.name}.`); FL.by[tid] = r.now === 'yes' ? 'yes' : 'sent'; if (OL.open()) olDraw(); FR.load(); } catch (e) { nope(olWhy(e)); } finally { FL.asking = 0; }
};
{ const old = OE.page; OE.page = function (...a) { const h = old.apply(this, a), tid = olUI().team ?? OL.tid, b = FL.btn(tid); return b ? h.replace(new RegExp(`<button[^>]*data-a="olwith\\|${tid}"[^>]*>Trade with them`), m => b + m) : h; }; }
{ const old = olPeople; olPeople = function () { return old().replace(/<button[^>]*data-a="olwith\|(\d+)"[^>]*>/g, (m, t) => FL.btn(+t, 'v2btn') + m); }; }

Object.assign(ACT, {
  friends() { if (L || LV.id || !OL.on()) return; UI.modePick = null; UI.step = 'online'; UI.ol = { page: 'fr' }; closeModal(); FR.drawn = ''; titleScreen(); window.scrollTo?.(0, 0); FR.load(); },
  async fradd() {
    const u = olUI(), e = $('#fr-tag'), t = (e?.value || '').trim().replace(/^@/, ''); if (!t) return e?.focus(); if (/@/.test(t)) return nope('Use their username, not their email.'); if (FR.adding) return; FR.adding = 1;
    try { const r = await OL.rpc('fr_ask', { p_tag: t }); u.tag = ''; if (e) e.value = ''; toast(r.now === 'yes' ? `You and ${r.name} are friends.` : r.same ? `${r.name} already has your request.` : `Request sent to ${r.name}.`); await FR.load(); } catch (x) { nope(olWhy(x)); } finally { FR.adding = 0; }
  },
  async fransw(id, say) { const f = [...FR.asks, ...FR.sent, ...FR.friends].find(x => x.id === id); if (!f) return; try { await OL.rpc('fr_answer', { p_who: id, p_say: say }); if (say === 'yes') toast(`You and ${f.name} are friends.`); await FR.busy; await FR.load(); } catch (e) { nope(olWhy(e)); } },
  frdrop(id) { const f = FR.who(id); if (f) modal(`<h2>Remove ${esc(f.name)}?</h2><p>Open invites between you go away too. Leagues you are both in stay as they are.</p><div class="v2row">${polBtn('close', 'Keep', 'v2primary')}${polBtn('frdropgo|' + esc(id), 'Remove', 'pol-danger')}</div>`); }, frdropgo(id) { closeModal(); return ACT.fransw(id, 'drop'); },
  // ---- inviting ----
  async frinv(id, to) { const f = FR.who(id), game = LV.id === to; if (!f || FR.inviting) return; FR.inviting = 1; try { const r = await OL.rpc('fr_invite', { p_to: id, [game ? 'p_game' : 'p_league']: to }); if (r.in) nope(`${f.name} is already in that league.`); else toast(`${f.name} has your invite.`); await FR.busy; await FR.load(); return r.ok; } catch (e) { nope(olWhy(e)); } finally { FR.inviting = 0; } },
  async frback(id) { try { await OL.rpc('fr_uninvite', { p_id: id }); await FR.busy; await FR.load(); } catch (e) { nope(olWhy(e)); } },
  frplay(id) { const f = FR.who(id); if (!f || L) return; ACT.lvgo('exnew'); UI.ol.friend = id; titleScreen(); },
  async frleague(id) {
    const f = FR.who(id); if (!f) return; let a; try { a = (await OL.rpc('my_leagues')).filter(l => l.boss); } catch (e) { return nope(olWhy(e)); } if (!frHere() || !$('#modal').hidden) return;
    modal(`<h2>Invite ${esc(f.name)} to a league</h2>` + (a.length ? a.map(l => `<div class="ol-person">${helmet(olData(l.meta, l.tid), 40)}<span><b>${esc(l.name)}</b><small>${esc(olWhen(l.meta).replace(' · ', ', '))}, ${l.people} ${l.people === 1 ? 'manager' : 'managers'}</small></span>${FR.invited(id, l.id) ? '<b class="frdone">Invited</b>' : polBtn(`frto|${esc(id)}|${esc(l.id)}`, 'Invite', 'v2primary')}</div>`).join('') : '<p>Only the commissioner invites people, and you do not run a league yet.</p>') + `<div class="v2row">${a.length ? '' : polBtn('frnew', 'Create a league', 'v2primary')}${polBtn('close', 'Close')}</div>`);
  },
  frto(id, to) { closeModal(); return ACT.frinv(id, to); }, frnew() { closeModal(); ACT.olgo('new'); }, frhome() { ACT.oltab('people'); FR.load(); },
  // ---- answering ----
  async frno(id) { FR.invites = FR.invites.filter(i => i.id !== id); FR.draw(); const t = typeof ET !== 'undefined' && ET.invites.some(i => i.id === id); if (t) { ET.invites = ET.invites.filter(i => i.id !== id); try { await OL.rpc('ex_tour_no', { p_id: id }); } catch (e) { nope(olWhy(e)); } return; } return ACT.frback(id); },
  async frjoin(id) {
    const i = FR.invites.find(x => x.id === id); if (!i || L || LV.id || OL.busy) return; const game = i.kind !== 'league'; UI.modePick = null; UI.step = 'online'; UI.ol = { page: game ? 'ex' : 'list' }; closeModal();
    if (game) ACT.lvgo('excode'); else ACT.olgo('join'); const u = UI.ol; u.code = i.code; titleScreen(); await ACT[game ? 'lvfind' : 'olfind'](); if (UI.ol === u && ['excode', 'join'].includes(u.page) && !LV.id && !L) { UI.ol = { page: 'fr' }; titleScreen(); FR.load(); }
  },
});
// Hosting with a friend picked: the invite goes out as soon as the game is there.
{ const old = ACT.lvhost; ACT.lvhost = async function () { const id = UI.ol?.friend; await old(); if (id && LV.id) { await FR.busy; await ACT.frinv(id, LV.id); } }; }
{ const old = ACT.olback; ACT.olback = function () { if (OL.busy) return; const u = olUI(); if (u.page === 'fr') { UI.step = ''; UI.ol = null; return titleScreen(); } if (u.page === 'exnew' && u.friend) return ACT.friends(); return old(); }; }
{ const old = titleScreen; titleScreen = function (...a) { const r = old.apply(this, a); if (!L && !LV.id && FR.on() && Date.now() - FR.tried > 5000 && document.querySelector('#hs:is(.hstitle,.hsmodes)')) FR.load(); return r; }; }
{ const old = ACT.cldoutdo; ACT.cldoutdo = function () { FR.clear(); FR.user = ''; return old.call(this); }; }
document.addEventListener('input', e => { if (e.target.id === 'fr-tag') olUI().tag = e.target.value; });
document.addEventListener('keydown', e => { if (e.key === 'Enter' && !e.isComposing && e.target.id === 'fr-tag') { e.preventDefault(); ACT.fradd(); } });
if (OL.on()) { setInterval(() => FR.tick(), 1000); if (!L && $('#game').hidden) titleScreen(); }
