// Online leagues, the last layer: the menu beside the pages like everywhere else in the game, the league's message board, and the note on
// the home screen that says what waits for you. Messages and the note come from their own functions in supabase/schema.sql and are not part
// of the league's save.
Object.assign(MC_ART, {
  chat: '........... ##########. #........#. #.##.##..#. #........#. #.####...#. #........#. ##########. ..##....... .##........ .#.........',
  people: '..###...... .#####..... .#####.##.. .#####.###. ..###..###. ........#.. .#####..... #######.##. #######.### #######.### ...........',
});
const OC = { id: '', msgs: [], seen: 0, last: 0, at: 0, news: null, newsAt: 0, off: 0 };

// ==== the frame ====
const OC_ICON = { home: 'home', run: 'me', scouting: 'team', gm: 'deal', team: 'me', trades: 'swap', fa: 'sign', chat: 'chat', league: 'league', people: 'people' }, ocNew = () => OC.id === OL.id ? OC.msgs.filter(m => !m.you && !m.old && m.id > OC.seen).length : 0;
const ocLabel = () => 'Chat' + (ocNew() ? ` (${ocNew()})` : '');
function ocFrame(html) {
  if (typeof ResizeObserver !== 'function') return html; const all = mcParse(html), sh = all?.querySelector?.('.v2shell'), head = sh?.querySelector(':scope>.v2head'), body = sh?.querySelector(':scope>.v2body'), tabs = body?.querySelector(':scope>.pol-tabs'); if (!tabs || !head) return html;
  const t = T(OL.tid), nav = document.createElement('nav'), id = document.createElement('div'), keep = document.createElement('div'), h1 = head.querySelector('h1'), p = head.querySelector('p'), page = olUI().page; nav.className = 'cxnav mcnav gpnav'; nav.setAttribute('aria-label', 'Online league'); nav.append(...[...tabs.querySelectorAll('button')].sort((a, b) => ohSort(a.dataset.a.split('|')[1]) - ohSort(b.dataset.a.split('|')[1]))); tabs.remove();
  let cur = null; for (const b of nav.children) { const k = b.dataset.a.split('|')[1], n = b.textContent.trim(); b.className = 'v2btn' + (OH_MORE.includes(k) ? ' gpwide' : ''); b.innerHTML = `${mcIcon(OC_ICON[k] || 'star')}<span>${esc(n)}</span>`; if (k === page) { cur = n; b.classList.add('selected'); b.setAttribute('aria-current', 'page'); } }
  id.className = 'mcid'; id.innerHTML = `${helmet(t, 56)}<div><b>${esc(t.name)}</b><small>${recStr(t)}, ${POL_RANK()}</small></div>`; keep.className = 'mcsave'; keep.innerHTML = '<button class="r232-save" data-a="olexit">All leagues</button>';
  head.querySelector('.v2eyebrow')?.remove(); head.querySelector('.v2headteam')?.remove(); head.querySelector('.v2stamp')?.remove(); sh.querySelector(':scope>.v2foot')?.remove();
  if (cur && page !== 'home') { p?.prepend(h1.textContent + ' · '); h1.textContent = cur.replace(/ \(\d+\)$/, ''); }
  sh.id = 'mc'; sh.classList.add('mcset', 'hsset', 'gprail', 'olrail'); sh.prepend(id, keep, nav); const out = document.createElement('div'); out.append(all); return out.innerHTML;
}
{ const old = olPage; olPage = function () { return ocFrame(old()); }; }

// ==== the message board ====
{ const old = olWhy; olWhy = e => ({ chat_fast: 'That is a lot of messages. Wait a minute.', chat_empty: 'Write something first.' })[e.message] || old(e); }
const ocTime = t => { const d = new Date(t), n = new Date(), h = d.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' }); return d.toDateString() === n.toDateString() ? h : d.toLocaleDateString([], { month: 'short', day: 'numeric' }) + ', ' + h; };
const ocList = () => OC.id !== OL.id || !OC.at ? '<p class="v2muted">Loading the messages…</p>' : OC.msgs.map((m, i) => {
  const b = OC.msgs[i - 1], same = b && b.tid === m.tid && b.name === m.name && b.you === m.you && Date.parse(m.at) - Date.parse(b.at) < 3e5;
  return `<div class="ocmsg ${m.you ? 'me' : ''} ${same ? 'more' : ''}">${same ? '<span></span>' : helmet(T(m.tid), 34)}<div>${same ? '' : `<small><b>${esc(m.you ? 'You' : m.name)}</b> ${esc(T(m.tid).name)}, ${esc(ocTime(m.at))}</small>`}<p>${esc(m.body)}</p></div>${m.you || OL.info.boss ? `<button class="v2btn ocx" data-a="ocdrop|${m.id}" aria-label="Delete this message">✕</button>` : ''}</div>`;
}).join('') || `<div class="ocnone">${mcIcon(OC_ICON.chat)}<b>No messages yet</b><p>Everybody in this league can read what you write here.</p></div>`;
const ocChat = () => OC.off ? '<p>The message board is not switched on yet.</p>' : `<div class="occhat"><div id="oclist" role="log" aria-label="Messages">${ocList()}</div><div class="ocsay"><input id="ocsay" type="text" maxlength="300" autocomplete="off" placeholder="Write to the league" aria-label="Message" value="${esc(olUI().say || '')}">${polBtn('ocsend', 'Send', 'v2primary')}</div></div>`;
olBodies.chat = ocChat; { const old = olMore; olMore = () => [...old(), ['chat', ocLabel()]]; }
const ocDown = () => { const e = $('#oclist'); if (e) e.scrollTop = e.scrollHeight; };
Object.assign(OC, {
  here: () => OL.open() && $('#game').hidden && olUI().page === 'chat',
  async pull() {
    const id = OL.id, fresh = this.id !== id, read = this.here(); this.tried = Date.now(); if (fresh) Object.assign(this, { id, msgs: [], last: 0, seen: 0, at: 0 });
    const d = await OL.rpc('league_chat_get', { p_id: id, p_after: this.last, p_read: read }); if (this.id !== id || OL.id !== id) return; this.off = 0;
    const keep = new Set(d.ids), first = !this.at, was = this.msgs.length, inn = d.msgs.filter(m => m.id > this.last); this.msgs = [...this.msgs.filter(m => keep.has(m.id)), ...inn].slice(-100); const gone = this.msgs.length !== was + inn.length; this.last = Math.max(this.last, ...inn.map(m => m.id)); this.seen = d.seen; this.at = Date.now();
    if (read) { if (first || inn.length || gone) { const e = $('#oclist'), low = !e || first || e.scrollHeight - e.scrollTop - e.clientHeight < 80 || inn.some(m => m.you); if (e) e.innerHTML = ocList(); if (low) ocDown(); } }
    else { const n = inn.filter(m => !m.you).at(-1); if (n && !first && $('#game').hidden) toast(`${n.name}: ${n.body.length > 70 ? n.body.slice(0, 68) + '…' : n.body}`); }
    this.badge();
  },
  badge() { const b = document.querySelector('[data-a="oltab|chat"]'), e = b?.querySelector('span') || b; if (e && e.textContent !== ocLabel()) e.textContent = ocLabel(); },
  async tick() {
    if (document.hidden || this.busy || !Cloud.signedIn()) return;
    if (OL.open()) { if (!$('#game').hidden || OL.busy || Date.now() - (this.id === OL.id ? this.tried || 0 : 0) < (this.off ? 6e4 : this.here() ? 4000 : 15000)) return; this.busy = 1; try { await this.pull(); } catch (e) { if (e.gone || e.message === 'league_gone') OL.trouble(Object.assign(e, { gone: 1 })); else if (/does not exist|schema cache|Could not find/i.test(e.message)) { this.off = 1; if (this.here()) olDraw(); } } finally { this.busy = 0; } }
    else if (!L && document.querySelector('#hs:is(.hstitle,.hsmodes)') && Date.now() - this.newsAt > 45000) this.look();
  },
});
{ const old = olDraw; olDraw = function (top) { const e = $('#oclist'), y = e?.scrollTop, low = !e || e.scrollHeight - y - e.clientHeight < 80; old(top); const n = $('#oclist'); if (n) { if (low) ocDown(); else n.scrollTop = y; } }; }
Object.assign(ACT, {
  async ocsend() {
    const u = olUI(), t = (u.say || '').trim(); if (!OL.open() || OC.sending) return; if (!t) return $('#ocsay')?.focus(); OC.sending = 1; try { await OL.rpc('league_chat_say', { p_id: OL.id, p_body: t }); if ((u.say || '').trim() === t) { u.say = ''; const e = $('#ocsay'); if (e) e.value = ''; } if (OL.open()) await OC.pull(); $('#ocsay')?.focus(); } catch (e) { nope(olWhy(e)); } finally { OC.sending = 0; }
  },
  ocdrop(id) { const m = OC.msgs.find(m => m.id === +id); if (m) olSure('Delete this message?', esc(m.body), 'ocdropgo|' + id, 'Delete'); },
  async ocdropgo(id) { closeModal(); try { await OL.rpc('league_chat_drop', { p_id: OL.id, p_msg: +id }); await OC.pull(); } catch (e) { nope(olWhy(e)); } },
  ocgo(id, page) { UI.modePick = null; UI.step = 'online'; UI.ol = { page: 'list' }; OL.enter(id).then(() => { if (OL.open() && page && page !== 'home') ACT.oltab(page); }); },
});
{ const old = ACT.oltab; ACT.oltab = function (k) { old.call(this, k); if (k === 'chat' && OC.here()) { ocDown(); if (!OC.busy) { OC.busy = 1; OC.pull().catch(() => { }).finally(() => { OC.busy = 0; }); } } }; }
document.addEventListener('input', e => { if (e.target.id === 'ocsay' && OL.open()) olUI().say = e.target.value; });
document.addEventListener('keydown', e => { if (e.key === 'Enter' && !e.isComposing && e.target.id === 'ocsay' && OL.open()) { e.preventDefault(); ACT.ocsend(); } });

// ==== your turn ====
// The one or two things in a league that wait for this person, the most urgent first: [what to say, which page].
function ocWaits(l) {
  const m = l.meta, out = [], vs = m.vs?.[l.tid] ?? -1, name = t => l.people.find(p => p.tid === t)?.name || 'the ' + olData(m, t).name, done = new Set(l.played.flat()), games = l.people.filter(p => (m.vs?.[p.tid] ?? -1) >= 0), when = m.ph === 'post' ? ROUND[m.round || 0] : m.ph === 'pre' ? 'Week 1' : 'Week ' + m.wk;
  if (l.draft) out.push(['The draft is on.', 'gm']);
  if (l.game?.live && l.game.there) out.push([`${vs >= 0 ? name(vs) : 'Your opponent'} is there and ready to play you.`, 'home']); else if (l.game?.status === 'live') out.push(['Your game is not finished.', 'home']);
  if (l.offers) out.push([l.offers === 1 ? 'You have a trade offer.' : `You have ${l.offers} trade offers.`, 'trades']);
  if (m.ph !== 'off' && vs >= 0 && !done.has(l.tid) && l.game?.status !== 'live' && !(l.game?.live && l.game.there)) out.push([`${when}: play ${name(vs)}.`, 'home']);
  if (m.ph === 'off' && m.hand?.includes(l.tid)) { if (/^fa/.test(m.stage)) out.push([`Free agency, round ${m.stage[2]} of 3: send your offers.`, 'gm']); else if (['tag', 'resign'].includes(m.stage)) out.push(['Decide who gets a new contract.', 'gm']); }
  if (l.boss && m.ph !== 'off' && games.length && games.every(p => done.has(p.tid))) out.push(['Everybody has played. Sim the week.', 'home']);
  if (l.chat) out.push([l.chat === 1 ? '1 new message.' : `${l.chat} new messages.`, 'chat']); return out;
}
OC.look = async function () { this.newsAt = Date.now(); try { this.news = await OL.rpc('league_news'); } catch (e) { return; } this.note(); };
OC.note = function () {
  const body = !L && document.querySelector('#hs:is(.hstitle,.hsmodes)>.v2body'); if (!body) return; const a = Cloud.signedIn() ? (this.news || []).map(l => [l, ocWaits(l)]).filter(x => x[1].length).slice(0, 3) : [], h = a.map(([l, w]) => { const t = olData(l.meta, l.tid); return `<button class="octurn" style="--tc:${esc(t.c1)}" data-a="ocgo|${esc(l.id)}|${w[0][1]}">${helmet(t, 44)}<span><small>${w[0][1] === 'chat' ? '' : 'Your turn in '}${esc(l.name)}</small><b>${esc(w[0][0])}${w[1] ? ` <em>${esc(w[1][0])}</em>` : ''}</b></span>${hsIcon('go')}</button>`; }).join(''), was = body.querySelector(':scope>.octurns');
  if ((was?.dataset.k || '') === h) return; was?.remove(); if (h) { const d = document.createElement('div'); d.className = 'octurns'; d.dataset.k = h; d.innerHTML = h; body.prepend(d); body.parentElement.classList.add('ocwait'); } else body.parentElement.classList.remove('ocwait'); HS.paint();
};
{ const old = titleScreen; titleScreen = function (...a) { const r = old.apply(this, a); if (typeof ResizeObserver === 'function' && OL.on() && !L) { OC.note(); if (Cloud.signedIn() && document.querySelector('#hs:is(.hstitle,.hsmodes)') && Date.now() - OC.newsAt > 5000) OC.look(); } return r; }; }
{ const old = OL.close; OL.close = function () { OC.newsAt = 0; return old.call(this); }; }
if (OL.on()) { setInterval(() => OC.tick(), 1000); if (!L && $('#game').hidden) titleScreen(); }
