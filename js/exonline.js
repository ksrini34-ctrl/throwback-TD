// Exhibitions with friends: an online game with the same setup as one on this device, tournaments in one bracket (supabase/exhibition.sql),
// and friends' results on the exhibition challenges. Loads after js/friends.js, js/weekly.js and js/olfan.js. Without exhibition.sql a normal
// online game still works and the rest says that it is not switched on yet.
//  - What a host picks travels in the meta of the game: src (nfl, fiction, college or save), q, diff, style, occ, wx, sky, kit, depth, mine. The guest adds
//    guest and gx { kit, depth }. A saved team stays on the host's device (key); lg, nm and mv are its league and team names, for everybody else.
//  - A tournament stores every roster once, at the start, so all its games use the same players. The service keeps the bracket.
const exLg = m => m.src === 'college' || m.lg === 'college' ? 'college' : 'nfl', exOff = e => /does not exist|schema cache|Could not find/i.test(e.message || '');
const exTeam = (m, tid) => { if (exLg(m) === 'nfl') return olData({ names: m.nm || 'nfl', mv: m.mv }, tid); const t = C260_TEAMS[tid], x = m.mv?.[tid]; return x ? { ...t, city: String(x[0]).slice(0, 26), name: String(x[1]).slice(0, 26), ab: String(x[2]).slice(0, 4) } : t; };
const exMetaOf = i => i.meta?.tour && ET.d?.id === i.meta.tour ? { ...i.meta, mv: ET.d.meta.mv } : i.meta;
const exSaves = () => saves().filter(s => ['franchise', 'college', 'collegePlayer'].includes(s.mode || 'franchise') && !s.bad);
const EX_SRC = [['nfl', 'NFL rosters'], ['fiction', 'NFL, fictional players'], ['college', 'College']], EX_WX = [['', 'Any'], ['clear', 'Clear'], ['rain', 'Rain'], ['snow', 'Snow']], EX_SKY = [['', 'Any'], ['day', 'Day'], ['dusk', 'Dusk'], ['night', 'Night']];
// The league, the names and the colors behind a choice of players.
const EXS = {};
function exSource(src) {
  if (EX_SRC.some(s => s[0] === src)) return { src }; if (EXS[src]) return EXS[src]; const s = exSaves().find(s => s.k === src); if (!s) return { src: 'nfl' };
  const ts = r23ExTeams({ src }), lg = s.mode && s.mode !== 'franchise' ? 'college' : 'nfl', o = { src: 'save', key: src, lg }, same = (a, b) => ['city', 'name', 'ab', 'c1', 'c2'].every(k => a[k] === b[k]);
  const diff = nm => ts.filter(t => { const b = lg === 'college' ? C260_TEAMS[t.id] : olData({ names: nm }, t.id); return !b || !same(t, b); }); let left;
  if (lg === 'college') left = diff(); else for (const nm of Object.keys(TEAM_SETS)) { const d = diff(nm); if (!left || d.length < left.length) { left = d; o.nm = nm; } }
  o.mv = {}; for (const t of left) { o.mv[t.id] = [t.city, t.name, t.ab, t.c1, t.c2]; if (JSON.stringify(o.mv).length > 900) { delete o.mv[t.id]; break; } } return EXS[src] = o; // the meta of a game has a size limit; the game itself always has the right names
}
const exMeta = u => ({ ...exSource(u.src), q: u.q, diff: u.diff, style: u.style || 'realistic', occ: u.occ || 'reg', ...(u.wx ? { wx: u.wx } : {}), ...(u.sky ? { sky: u.sky } : {}), build: R23.version });
const exMine = u => ({ kit: u.kit || 'home', ...(u.depth && u.depthOf === u.tid && Object.keys(u.depth).length ? { depth: u.depth } : {}) });
const exOccName = m => m.occ === 'stages' ? 'Playoff stages' : bsOcc(exLg(m), m.occ).n;
const exSay = m => [m.src === 'save' ? 'A saved league' : EX_SRC.find(s => s[0] === m.src)?.[1] || 'NFL rosters', `${(+m.q || 180) / 60} minute quarters`, DIFF[m.diff]?.n, m.style === 'arcade' ? 'Arcade' : '', m.occ && m.occ !== 'reg' ? exOccName(m) : '', m.wx ? EX_WX.find(w => w[0] === m.wx)?.[1] : '', m.sky ? EX_SKY.find(w => w[0] === m.sky)?.[1] : ''].filter(Boolean).join(', ');

// ==== picking ====
const exOpts = (m, on, taken = []) => { const o = t => `<option value="${t.id}" ${t.id === on ? 'selected' : ''} ${taken.includes(t.id) && t.id !== on ? 'disabled' : ''}>${esc(bsName(t))}</option>`, lg = exLg(m), ts = (lg === 'college' ? C260_TEAMS : TEAM_SETS.nfl).map((_, i) => ({ ...exTeam(m, i), id: i })); return lg === 'nfl' ? ts.map(o).join('') : C260_CONF.map((n, i) => `<optgroup label="${esc(n)}">${ts.filter(t => C260_TEAMS[t.id].conf === i).map(o).join('')}</optgroup>`).join(''); };
const exPicker = (m, sel, people = []) => exLg(m) === 'nfl' ? olGrid({ names: m.nm || 'nfl', mv: m.mv }, sel, people) : `<label class="ex-school">${helmet(exTeam(m, sel), 96)}<select data-ex="tid" aria-label="Your team">${exOpts(m, sel, people.map(p => p.tid))}</select></label>`;
const exYours = (u, m, tour) => polPanel('Your team', exPicker(m, u.tid, u.taken || []) + (tour ? '' : cxRow('Uniform', '', s231Choices('exset|kit', ['home', 'away', 'alt'].map(k => [k, R23_KITS[k]]), u.kit || 'home')) + (m.src === 'nfl' ? cxRow('Starters', u.depthOf === u.tid && Object.keys(u.depth || {}).length ? 'You picked your own.' : 'The usual depth chart.', polBtn('exdepth', 'Set starters')) : '')));
function exRules(u, tour) {
  const m = exSource(u.src), lg = exLg(m), o = u.occ === 'stages' ? { id: 'stages' } : bsOcc(lg, u.occ), list = [...(tour ? [{ id: 'stages', n: 'Playoff stages', s: 'Bigger every round', art: 'cup', c: ['#101c3f', '#f5c451'] }] : []), ...BS_OCC[lg]], sv = exSaves();
  const occ = list.map(k => `<button class="bs-occ ${k.id === o.id ? 'selected' : ''}" data-a="exset|occ|${k.id}" aria-pressed="${k.id === o.id}" style="--a:${k.c?.[0] || '#214941'};--b:${k.c?.[1] || '#e8ba57'}">${bsEmblem({ art: k.art || 'star', c: k.c || ['#214941', '#9fb8ae'] }, 46)}<span><b>${esc(k.n)}</b><small>${esc(k.s)}</small></span></button>`).join('');
  return polPanel('Game', cxRow('Players', '', s231Choices('exset|src', EX_SRC, u.src)) + (sv.length ? cxRow('Or a saved league', 'Its rosters as they are now. It stays unchanged.', `<select data-ex="src" aria-label="Saved league"><option value="" ${m.src === 'save' ? '' : 'selected'}>None</option>${sv.map(s => `<option value="${esc(s.k)}" ${s.k === u.src ? 'selected' : ''}>${esc(s.custom || savedName(s))} · ${s.year}</option>`).join('')}</select>`) : '')
    + (tour ? cxRow('Teams', 'The computer plays the ones nobody takes.', s231Choices('exset|size', [[4, '4'], [8, '8']], u.size)) : cxRow('Your side', '', o.neutral ? '<span class="bs-neutral">Neutral site</span>' : s231Choices('exset|home', [[1, 'Home'], [0, 'Away']], u.home)))
    + cxRow('Quarter length', '', s231Choices('exset|q', [120, 180, 240, 300].map(q => [q, q / 60 + ' min']), u.q)) + cxRow('Difficulty', tour ? 'Against the computer.' : 'If one of you goes on against the computer.', s231Choices('exset|diff', DIFF.map((d, i) => [i, d.n]), u.diff)) + cxRow('Game style', '', s231Choices('exset|style', g250Styles, u.style || 'realistic')))
    + polPanel('The occasion', `<div class="bs-occs">${occ}</div>`) + polPanel('Weather', cxRow('Sky', '', s231Choices('exset|wx', EX_WX, u.wx || '')) + cxRow('Time of day', '', s231Choices('exset|sky', EX_SKY, u.sky || '')));
}
const exDraw = () => { const y = $('.v2body')?.scrollTop, w = window.scrollY; titleScreen(); const b = $('.v2body'); if (b) b.scrollTop = y || 0; window.scrollTo?.(0, w || 0); };
Object.assign(ACT, {
  exset(k, v) {
    const u = olKeep(); if (!['src', 'q', 'diff', 'home', 'style', 'occ', 'wx', 'sky', 'kit', 'size'].includes(k)) return; const was = exLg(exSource(u.src)); u[k] = ['q', 'diff', 'home', 'size'].includes(k) ? +v : v || '';
    if (k === 'src') { u.src ||= 'nfl'; const lg = exLg(exSource(u.src)); if (lg !== was) { u.tid = bsMine(lg); if (u.occ !== 'stages') u.occ = 'reg'; } } exDraw();
  },
  exdepth() { const u = olKeep(); if (u.depthOf !== u.tid) { u.depth = {}; u.depthOf = u.tid; } UI.exdepth = u; UI.r23ex = { src: 'nfl', mine: u.tid, opp: (u.tid + 1) % 32, home: 1, q: 180, kit: 'home', diff: 1, style: 'realistic', depth: { mine: u.depth ||= {}, opp: {} } }; ACT.g250exdepth('mine'); },
});
{ const old = ACT.r23ex; ACT.r23ex = (...a) => { if (UI.exdepth && !L && UI.step === 'online' && UI.ol === UI.exdepth) { UI.exdepth = null; closeModal(); return exDraw(); } UI.exdepth = null; return old(...a); }; }
document.addEventListener('change', e => { const k = e.target.dataset?.ex; if (!k || L) return; if (k === 'src') return ACT.exset('src', e.target.value); if (k === 'tid') { olKeep().tid = +e.target.value; return exDraw(); } if (k.startsWith('fill')) { ET.fill[+k.slice(4)] = +e.target.value; exDraw(); } });

// ==== building the game ====
function exStage(lg, occ, m, home) { const o = bsOcc(lg, occ), over = {}; if (m.wx) over.wx = m.wx; if (m.sky) over.sky = m.sky; if (!o.lvl && !m.wx && !m.sky) return null; const { bowls, ...S } = bsStage(lg, o.id, over, home); return S; }
const exIn = f => { const prior = { L, id: NEXT_ID, slot }; try { R23.ex = prior; return f(); } finally { L = prior.L; NEXT_ID = prior.id; slot = prior.slot; R23.ex = null; } };
lvExSetup = function (i) {
  const m = i.meta, lg = exLg(m), set = { q: m.q, style: m.style || 'realistic' }, kits = [m.kit || 'home', m.gx?.kit || 'home']; if (i.maker) kits.reverse(); if (m.tour) return ET.game(i, set);
  return exIn(() => {
    let g; try { g = r23ExBuild({ src: m.src === 'save' ? m.key : ['fiction', 'college'].includes(m.src) ? m.src : 'nfl', mine: m.mine, opp: m.guest, home: i.maker === 0 ? 1 : 0, q: m.q, diff: m.diff, kit: 'home', style: set.style, depth: { mine: m.depth || {}, opp: m.gx?.depth || {} } }); } catch (e) { throw m.src === 'save' ? Error('The saved league of this game is not on this device.') : e; }
    const stage = exStage(lg, m.occ, m, T(g.h).ab), x = lvLeague(g.h, g.a, set, m.diff); x.L.xkits = kits; return { ...x, po: !!stage?.po, live: true, stage };
  });
};
{ const old = lvNewGame; lvNewGame = function () { const G = old(), S = LV.setup.stage; if (S) { G.wx = S.wx; G.wind = S.wind; G.sky = S.sky; if (S.lvl) G.bs = S; if (S.neutral) G.tm[0].adv = 0; } return G; }; }
{ const old = kits; kits = function (h, a) { // each side of an online game wears what its player picked
  const x = L?.xkits; if (!x) return old(h, a); const was = [L.me, L.r23kit], one = (id, k) => { L.me = id; L.r23kit = k; return old(h, a); }; let p, q; try { p = one(h, x[0]); q = one(a, x[1]); } finally { [L.me, L.r23kit] = was; }
  const k = [p[0], { ...q[1] }]; if (Math.abs(lum(k[0].j) - lum(k[1].j)) < .24) k[1].j = lum(k[0].j) > .55 ? '#151d29' : '#f4f4f0'; return k;
}; }

// ==== pages of an online exhibition ====
{ const old = lvPages; lvPages = function (u) {
  const S = (t, d, b, foot) => v2Shell(t, d, b, foot, 'ONLINE EXHIBITION') + olBusy(), back = polBtn('olback', 'Back'), who = `<div class="ol-form">${olField('ol-who', 'Your name', u.who, 'maxlength="30"')}</div>`;
  if (u.page === 'exnew') { const f = FR.who(u.friend); return S('Host a game', f ? `${esc(f.name)} gets an invite and joins on their own device.` : 'You get a code. Your friend joins with it on their own device.', who + exYours(u, exSource(u.src)) + exRules(u), back + polBtn('lvhost', f ? `Invite ${esc(f.name)}` : 'Get a code', 'v2primary')); }
  if (u.page === 'expick') { const m = u.peek.meta; u.taken = [{ tid: m.mine, name: u.peek.name }]; return S(`Play ${esc(u.peek.name)}`, esc(exSay(m)), who + exYours(u, m), back + polBtn('lvjoin', 'Join', 'v2primary')); }
  if (u.page === 'extnew') return S('New tournament', 'Everybody plays on their own device. Lose once and you are out.', who + exYours(u, exSource(u.src), 1) + exRules(u, 1), back + polBtn('extmake', 'Create it', 'v2primary'));
  if (u.page === 'extpick') { const m = u.peek.meta; return S('Join the tournament', `${u.peek.size} teams. ${esc(exSay(m))}`, who + polPanel('Your team', exPicker(m, u.tid, u.peek.people)), back + polBtn('extjoin', 'Join', 'v2primary')); }
  if (u.page === 'ext') return ET.page(S); if (u.page !== 'ex') return old(u);
  const a = (u.games || []).filter(g => !g.meta.tour && (g.status === 'live' || g.names[1 - g.seat] || g.code)), t = (m, i) => esc(bsName(exTeam(m, i)));
  return S('Online exhibition', 'Play your friends, each on your own device.', (u.err ? `<p class="cld-err">${esc(u.err)}</p>` : '') + `<div class="ohtiles">${ohTile('lvgo|exnew', 'go', 'Play one game', 'Pick the teams, the stadium and the rules')}${ohTile('extnew', 'crown', 'Start a tournament', '4 or 8 teams in one bracket')}${ohTile('lvgo|excode', 'people', 'Join with a code', 'A game or a tournament')}</div>`
    + (ET.list.length ? polPanel('Your tournaments', ET.list.map(x => `<div class="ol-person">${helmet(exTeam(x.meta, x.tid), 44)}<span><b>${t(x.meta, x.tid)}</b><small>${ET.how(x)}</small></span>${polBtn('extopen|' + esc(x.id), 'Open', x.up || x.wait ? 'v2primary' : '')}</div>`).join('')) : '')
    + (a.length ? polPanel('Your open games', a.map(g => `<div class="ol-person"><span><b>${t(g.meta, g.meta.mine)}${g.meta.guest != null ? ' and ' + t(g.meta, g.meta.guest) : ''}</b><small>${esc(g.names[1 - g.seat] || 'Nobody has joined yet')}, ${g.status === 'live' ? olBrief(g) : 'code ' + esc(g.code)}</small></span>${polBtn('lvopen|' + esc(g.id), 'Open', 'v2primary')}${polBtn('lvdrop|' + esc(g.id), 'Remove')}</div>`).join('')) : ''), back);
}; }
{ const old = lvLobby; lvLobby = function () { // the names of any league, and the setup of the game
  const i = LV.info, h = old(); return !i || i.league ? h : h.replace('</main>', () => polPanel(i.meta.tour ? ET.round(i.meta.left) : 'This game', `<p>${esc(exSay(i.meta.occ === 'stages' ? { ...i.meta, occ: ET.stage(i.meta) } : i.meta))}</p>`) + '</main>');
}; }
{ const old = ACT.lvgo; ACT.lvgo = p => { const g = olUI().games; old(p); const u = UI.ol, c = UI.c271League === 'college'; Object.assign(u, { games: g, src: c ? 'college' : 'nfl', occ: p === 'extnew' ? 'stages' : 'reg', style: R23.opts.gameDefaults?.style || 'realistic', kit: 'home', size: 4 }); if (c) u.tid = bsMine('college'); titleScreen(); }; }
Object.assign(ACT, {
  async lvhost() {
    const u = olKeep(), friend = u.friend; if (OL.busy) return; if (!u.who?.trim()) return nope('Enter your name.'); const id = crypto.randomUUID(), body = { p_id: id, p_who: u.who.trim(), p_seat: u.home ? 0 : 1, p_meta: { ...exMeta(u), ...exMine(u), mine: u.tid } }; if (JSON.stringify(body.p_meta).length > 1800) delete body.p_meta.mv;
    OL.busy = 'Setting up the game…'; titleScreen(); try { await OL.rpc('live_host', body).catch(e => { if (!e.offline) throw e; return OL.rpc('live_host', body); }); OL.busy = ''; LV.open(id); if (friend) { await FR.busy; await ACT.frinv(friend, id); } } catch (e) { OL.busy = ''; titleScreen(); nope(olWhy(e)); }
  },
  async lvfind() {
    const u = olKeep(), code = u.code?.trim(); if (!code) return nope('Enter the code.');
    try {
      const d = await OL.rpc('live_peek', { p_code: code }), t = d ? null : await OL.rpc('ex_tour_peek', { p_code: code }).catch(e => { if (exOff(e)) return null; throw e; }); if (UI.ol !== u || u.page !== 'excode') return; const x = d || t; if (!x) return nope('Nothing open has that code.');
      if (x.in) return t ? ET.open(t.id) : LV.open(d.id); if (d?.full) return nope('Somebody else already joined that game.'); if (t && !t.open) return nope('That tournament has already started.'); if (t && t.people.length >= t.size) return nope('That tournament is full.'); if (Cloud.tooNew({ meta: { build: x.meta?.build } })) return nope('Your friend has a newer version of the game. Reload this page.');
      const lg = exLg(x.meta), n = lg === 'college' ? C260_TEAMS.length : 32, used = t ? t.people.map(p => p.tid) : [d.meta.mine]; let tid = bsMine(lg); while (used.includes(tid)) tid = (tid + 1) % n; Object.assign(u, { page: t ? 'extpick' : 'expick', peek: x, tid }); titleScreen(); window.scrollTo?.(0, 0);
    } catch (e) { nope(olWhy(e)); }
  },
  async lvjoin() {
    const u = olKeep(), m = u.peek?.meta; if (OL.busy || !m) return; if (!u.who?.trim()) return nope('Enter your name.'); const b = { p_code: u.code.trim(), p_who: u.who.trim(), p_tid: u.tid };
    try { const r = await OL.rpc('ex_join', { ...b, p_more: exMine(u) }).catch(e => { if (exOff(e) && u.tid < 32) return OL.rpc('live_join', b); throw e; }); LV.open(r.id); } catch (e) { nope(olWhy(e)); }
  },
});

// ==== tournaments ====
const ET = {
  d: null, list: [], invites: [], off: false, err: '', fill: [], sims: {}, box: {}, at: 0,
  round: n => n === 2 ? 'Final' : n === 4 ? 'Semifinal' : 'Quarterfinal', stage(m) { return m.occ !== 'stages' ? m.occ : exLg(m) === 'college' ? { 2: 'natty', 4: 'cfps' }[m.left] || 'cfpq' : { 2: 'sb', 4: 'conf' }[m.left] || 'div'; },
  how(x) { const n = `${x.size} teams`; return x.status === 'open' ? `${n}, not started, ${x.people} joined` : x.status === 'done' ? x.won === x.tid ? 'You won it' : `${esc(bsName(exTeam(x.meta, x.won)))} won it` : x.wait ? `${esc(x.wait)} is waiting for you` : x.up ? `${this.round(x.left)}: your game is up` : `${n}, ${this.round(x.left).toLowerCase()}s`.replace('finals', x.left === 2 ? 'final' : 'finals'); },
  async look() { // your tournaments and the invites you have; never in the way when the service does not know them yet
    if (!OL.on() || !Cloud.signedIn() || this.off && Date.now() - this.offAt < 3e5) return []; const id = Cloud.who()?.id;
    try { const d = await OL.rpc('ex_tour_list'); if (Cloud.who()?.id !== id) return []; this.list = d.tours; this.invites = d.invites; this.off = false; } catch (e) { if (exOff(e)) { this.off = true; this.offAt = Date.now(); this.list = []; this.invites = []; } } return this.invites;
  },
  here() { return !L && !LV.id && !R23.ex && UI.step === 'online' && UI.ol?.page === 'ext'; },
  open(id) { if (L || LV.id) return; if (this.d?.id !== id) { this.d = null; this.fill = []; } UI.modePick = null; UI.step = 'online'; UI.ol = { page: 'ext', tour: id, who: Cloud.who()?.name || '', games: UI.ol?.games }; this.err = ''; closeModal(); titleScreen(); window.scrollTo?.(0, 0); return this.load(); },
  take(d) { if (!d) return; const k = JSON.stringify(d), same = k === this.key && !this.err; this.key = k; this.d = d; this.err = ''; if (this.here() && UI.ol.tour === d.id && !same) exDraw(); },
  async load() {
    const id = UI.ol?.tour; if (!id || this.busy) return; this.busy = 1; this.at = Date.now();
    try { const d = await OL.rpc('ex_tour_get', { p_id: id }); if (UI.ol?.tour !== id) return; this.take(d); await this.rest(); } catch (e) { if (UI.ol?.tour !== id) return; if (e.message === 'tour_gone') { UI.ol = { page: 'ex' }; titleScreen(); lvMine(); return nope('That tournament is closed.'); } this.err = olWhy(e); if (this.here()) exDraw(); } finally { this.busy = 0; }
  },
  async rosters(id) { if (this.box.id !== id) { const s = await OL.rpc('ex_tour_setup', { p_id: id }), raw = await Cloud.unpack(s); if (Cloud.tooNew({ meta: { build: JSON.parse(raw).build } })) throw Error('This tournament was started on a newer version. Reload the page.'); this.box = { id, raw }; } return JSON.parse(this.box.raw); },
  person(tid) { return this.d.people.find(p => p.tid === tid); },
  // Games between two computer teams are played by whichever device looks first. The service takes one result.
  async rest() { const d = this.d; if (d?.status !== 'live') return; const a = d.games.filter(g => g.w == null && !this.person(g.h) && !this.person(g.a)); for (const g of a) { if (!this.here() || this.d.id !== d.id) return; await this.sim(g); } if (a.length && this.d.games.length > d.games.length) return this.rest(); },
  async sim(g) {
    const id = this.d.id, x = await this.rosters(id); if (L || LV.id || R23.ex) return;
    const sc = exIn(() => { L = x.L; NEXT_ID = x.next; slot = ''; L.me = L.teams.find(t => t.id !== g.h && t.id !== g.a).id; const G = simOut(newGame(g.h, g.a, { Q: L.set.q, spp: 11, po: true })); if (G.sc[0] === G.sc[1]) L.college ? collegeResolveTie(G) : v3Overtime(G); return G.sc; });
    if (sc[0] === sc[1]) sc[0]++; const d = await OL.rpc('ex_tour_sim', { p_id: id, p_r: g.r, p_i: g.i, p_score: sc }); if (this.d?.id === id) this.take(d);
  },
  async game(i, set) { const m = i.meta, x = await this.rosters(m.tour), h = i.seat ? m.guest : m.mine, a = i.seat ? m.mine : m.guest; return exIn(() => { L = x.L; NEXT_ID = x.next; const stage = exStage(exLg(m), this.stage(m), m, T(h).ab); return { ...lvLeague(h, a, set, m.diff), po: true, live: i.live, stage }; }); },
  // The teams nobody took: the host's picks, or good ones drawn at random.
  fills() {
    const d = this.d, used = new Set(d.people.map(p => p.tid)), n = d.size - used.size, out = [], ok = t => Number.isInteger(t) && !used.has(t); for (let k = 0; k < n; k++) { let t = this.fill[k]; if (!ok(t)) { const pool = (exLg(d.meta) === 'college' ? C260_TEAMS.filter(t => t.tier > 3).map(t => t.id) : bsRank().slice(0, 20)).filter(t => ok(t) && !this.fill.includes(t)); t = pick(pool); } used.add(t); out.push(t); } return this.fill = out;
  },
  page(S) {
    const d = this.d, back = polBtn('olback', 'Back'), err = this.err ? `<p class="cld-err">${esc(this.err)}</p>` : ''; if (!d || d.id !== UI.ol.tour) return S('Tournament', '', err || '<p class="v2muted">One moment…</p>', back);
    const m = d.meta, me1 = d.people.find(p => p.you), team = t => exTeam(m, t), leave = polBtn('extleave', d.status === 'open' && d.boss ? 'Close it' : 'Leave');
    if (d.status === 'open') {
      const fr = FR.on() && FR.at ? FR.friends.filter(f => !d.people.some(p => p.id === f.id)).sort((a, b) => b.on - a.on) : [], fill = d.boss ? this.fills() : [];
      return S('Tournament', `${d.size} teams. ${esc(exSay(m))}`, err + polPanel(`Players (${d.people.length} of ${d.size})`, d.people.map(p => `<div class="ol-person">${helmet(team(p.tid), 44)}<span><b>${esc(p.name)}${p.you ? ' (you)' : ''}</b><small>${esc(bsName(team(p.tid)))}${p.host ? ', host' : ''}</small></span>${p.you ? polBtn('extteam', 'Change team') : ''}</div>`).join('') + (d.boss ? '' : '<p>The host starts it.</p>'))
        + polPanel('Invite people', `<p><b class="ol-code">${esc(d.code)}</b></p><div class="v2row">${polBtn('extcopy', 'Copy code')}</div>` + fr.map(f => frRow(f, f.on ? '<i class="fron">Here now</i>' : frTag(f), d.invited.includes(f.id) ? '<b class="frdone">Invited</b>' : polBtn('extinv|' + esc(f.id), 'Invite', 'v2primary'))).join(''))
        + (fill.length ? polPanel('Computer teams', `<div class="v3-seeds">${fill.map((t, k) => `<label class="v3-seed">${helmet(team(t), 44)}<select data-ex="fill${k}" aria-label="Computer team ${k + 1}">${exOpts(m, t, [...d.people.map(p => p.tid), ...fill])}</select></label>`).join('')}</div>`) : ''), back + leave + (d.boss ? polBtn('extstart', 'Start', 'v2primary') : ''));
    }
    const mine = d.games.find(g => g.w == null && me1 && [g.h, g.a].includes(me1.tid)), foe = mine && this.person(mine.h === me1.tid ? mine.a : mine.h), foeIn = mine?.here?.[mine.h === me1.tid ? 1 : 0], champ = d.status === 'done' ? d.games.at(-1).w : null;
    const row = g => { const men = [g.h, g.a].filter(t => this.person(t)), on = g.w == null && g.here?.some(Boolean); return `<div class="v3-match-card ${g === mine ? 'ex-mine' : ''}">${[g.h, g.a].map((t, j) => `<div class="v3-match-team ${g.w === t ? 'v3-winner' : ''}">${helmet(team(t), 34)}<span>${esc(bsName(team(t)))}<small>${this.person(t) ? esc(this.person(t).name) : 'Computer'}</small></span><b>${g.sc ? g.sc[j] : g.st === 'live' && g.brief?.sc ? +g.brief.sc[j] : ''}</b></div>`).join('')}${g.w != null ? '<small>Final</small>' : g.st === 'live' ? `<small>${on ? 'Being played' : 'Paused'}, ${g.brief?.q > 4 ? 'overtime' : 'Q' + (+g.brief?.q || 1)}</small>` : men.length ? '<small>Not played yet</small>' : ''}${d.boss && g !== mine && men.length && g.w == null && !on ? polBtn(`extsim|${g.r}|${g.i}`, 'Let the computer play it') : ''}</div>`; };
    const n = Math.log2(d.size), rounds = Array.from({ length: n }, (_, r) => { const a = d.games.filter(g => g.r === r), k = d.size >> r; return `<section class="v3-round"><h3>${k === 2 ? 'Final' : this.round(k) + 's'}</h3>${a.length ? a.map(row).join('') : `<div class="v3-match-card"><small>${k === 2 ? 'The last two' : `The last ${k}`}</small></div>`}</section>`; }).join('');
    const top = champ != null ? polPanel('Champion', `<div class="v3-champ">${helmet(team(champ), 84)}<h2>${esc(bsName(team(champ)))}</h2><p>${this.person(champ) ? esc(this.person(champ).you ? 'You won it all.' : this.person(champ).name) : 'The computer'}</p></div>`)
      : mine ? polPanel(this.round(d.size >> mine.r), `<p>${foe ? `You play ${esc(foe.name)}. ${foeIn ? 'They are in the game now.' : 'The game starts when you are both in it.'}` : 'You play the computer.'}</p><div class="v2row">${polBtn('extplay', mine.st === 'live' ? 'Go on playing' : 'Play', 'v2primary')}${d.boss && foe && !foeIn ? polBtn(`extsim|${mine.r}|${mine.i}`, 'Let the computer play it') : ''}</div>`) : `<p class="ex-out">${me1 && d.games.some(g => g.w != null && g.w !== me1.tid && [g.h, g.a].includes(me1.tid)) ? 'You are out. The others play on.' : 'You are through. The next round starts when the other games are done.'}</p>`;
    return S('Tournament', `${d.size} teams. ${esc(exSay(m))}`, err + top + `<div class="v3-bracket">${rounds}</div>`, back + leave + (champ != null ? polBtn('extnew', 'New tournament', 'v2primary') : ''));
  },
};
async function exDo(f) { if (ET.doing) return; ET.doing = 1; try { return await f(); } catch (e) { nope(exOff(e) ? 'Tournaments with friends are not switched on yet.' : olWhy(e)); } finally { ET.doing = 0; } }
Object.assign(ACT, {
  extnew() { ACT.lvgo('extnew'); }, extopen(id) { return ET.open(id); },
  extfriends() { if (L || R23.ex || !OL.on()) return; const x = UI.r23ex, s = V3.draft; closeModal(); UI.step = 'online'; UI.modePick = null; UI.ol = { page: 'ex' }; ACT.lvgo('extnew'); if (x) Object.assign(UI.ol, { src: x.src, q: x.q, diff: x.diff, style: x.style || 'realistic', tid: s?.ids[0] ?? x.mine, size: s?.size || 4 }); titleScreen(); }, // from the tournament page on this device
  extmake() { const u = olKeep(); if (!u.who?.trim()) return nope('Enter your name.'); return exDo(async () => { const d = await OL.rpc('ex_tour_new', { p_id: crypto.randomUUID(), p_who: u.who.trim(), p_tid: u.tid, p_size: u.size, p_meta: exMeta(u) }); await ET.open(d.id); }); },
  extjoin() { const u = olKeep(); if (!u.who?.trim()) return nope('Enter your name.'); return exDo(async () => { try { const d = await OL.rpc('ex_tour_join', { p_code: u.code.trim(), p_who: u.who.trim(), p_tid: u.tid }); FR.load(); await ET.open(d.id); } catch (e) { if (e.message !== 'team_taken') throw e; const p = await OL.rpc('ex_tour_peek', { p_code: u.code.trim() }); if (p && UI.ol === u) { u.peek = p; titleScreen(); } nope('Somebody just took that team. Pick another.'); } }); },
  extteam() { const d = ET.d; if (!d) return; UI.ol = { ...UI.ol, page: 'extpick', tour: undefined, code: d.code, who: d.people.find(p => p.you)?.name, peek: { ...d, people: d.people.filter(p => !p.you) }, tid: d.people.find(p => p.you)?.tid ?? 0 }; titleScreen(); window.scrollTo?.(0, 0); },
  async extcopy() { const c = ET.d?.code; try { await navigator.clipboard.writeText(c); toast('Code copied.'); } catch (e) { toast('The code is ' + c); } },
  extinv(id) { return exDo(async () => { ET.take(await OL.rpc('ex_tour_invite', { p_id: ET.d.id, p_to: id })); toast(`${FR.who(id)?.name || 'Your friend'} has your invite.`); }); },
  extstart() {
    const d = ET.d; if (!d?.boss) return; return exDo(async () => {
      OL.busy = 'Drawing the bracket…'; titleScreen(); await new Promise(r => setTimeout(r, 30)); try {
        const now = await OL.rpc('ex_tour_get', { p_id: d.id }); ET.d = now; const m = now.meta, ids = [...now.people.map(p => p.tid), ...ET.fills()];
        const x = exIn(() => { r23ExBuild({ src: m.src === 'save' ? m.key : m.src, mine: ids[0], opp: ids[1], home: 1, q: m.q, diff: m.diff, kit: 'home', style: m.style, depth: {}, v3Teams: ids }); return lvLeague(ids[0], ids[1], { q: m.q, style: m.style }, m.diff, ids); });
        const r = await OL.rpc('ex_tour_start', { p_id: d.id, p_teams: ids, p_setup: await Cloud.pack(JSON.stringify(x, trim)) }); OL.busy = ''; ET.key = ''; ET.take(r); if (r.again) nope('Somebody joined just now. Look at the teams and start again.');
      } finally { OL.busy = ''; if (ET.here()) titleScreen(); }
      ET.load();
    });
  },
  extplay() { const d = ET.d; SND.init(); return exDo(async () => { const r = await OL.rpc('ex_tour_open', { p_id: d.id, p_game: crypto.randomUUID() }); if (!r.ok) return ET.load(); LV.open(r.id); }); },
  extsim(r, i) { modal(`<h2>Let the computer play this game?</h2><p>The result counts, and it cannot be undone.</p><div class="v2row">${polBtn('close', 'Wait', 'v2primary')}${polBtn(`extsimgo|${r}|${i}`, 'Play it')}</div>`); },
  extsimgo(r, i) { closeModal(); const g = ET.d?.games.find(g => g.r === +r && g.i === +i); if (g) return exDo(async () => { await ET.sim(g); ET.load(); }); },
  extleave() { const d = ET.d, shut = d.status === 'open' && d.boss; modal(`<h2>${shut ? 'Close this tournament?' : 'Leave this tournament?'}</h2><p>${shut ? 'It goes away for everybody who joined.' : d.status === 'live' ? 'The computer takes over your team. You cannot come back.' : 'It leaves your list.'}</p><div class="v2row">${polBtn('close', 'Stay', 'v2primary')}${polBtn('extleavego', shut ? 'Close it' : 'Leave')}</div>`); },
  extleavego() { closeModal(); return exDo(async () => { await OL.rpc('ex_tour_leave', { p_id: ET.d.id }); ET.d = null; UI.ol = { page: 'ex' }; titleScreen(); lvMine(); }); },
});
{ const old = lvMine; lvMine = async function () { const u = olUI(); await Promise.all([old(), ET.look()]); if (UI.ol === u && !L && !LV.id && UI.step === 'online' && u.page === 'ex') exDraw(); }; }
{ const old = LV.exit; LV.exit = function () { const t = !this.info?.league && this.info?.meta?.tour, r = old.call(this); if (t && !L) ET.open(t); return r; }; }
{ const old = LV.final; LV.final = function () { const was = this.ended; old.call(this); const m = this.info?.meta; if (was || !m?.tour) return; const G = Game.G, won = G.sc[this.seat] > G.sc[1 - this.seat]; $('#sheet .dlg')?.insertAdjacentHTML?.('beforeend', `<p class="lv-note">${won ? m.left === 2 ? 'You won the tournament.' : 'You are through to the next round.' : 'You are out of the tournament.'}</p>`); }; }
{ const old = olWhy; olWhy = e => ({ tour_gone: 'That tournament is closed.', tour_on: 'That tournament has already started.', tour_full: 'That tournament is full.', tour_limit: 'You have five open tournaments. Finish or close one first.', tour_busy: 'Somebody is in that game right now.', team_taken: 'Somebody has that team.', host_only: 'Only the host can do that.' })[e.message] || old(e); }
{ const old = v3TourConfig; v3TourConfig = function () { return OL.on() ? old().replace('</main>', () => `<div class="v2row">${polBtn('extfriends', 'Play it online with friends')}</div></main>`) : old(); }; }
{ const old = hsPage; hsPage = function (sheet, h1) { return !sheet && /^(Host a game|Join a game|Play .*|New tournament|Join the tournament|Tournament)$/.test(h1) && UI.step === 'online' ? { pic: 'online', t: /ournament/.test(h1) ? 'Tournament' : 'Online game', d: /ournament/.test(h1) ? 'You and your friends in one bracket' : 'A live game against a friend' } : old(sheet, h1); }; }
if (OL.on()) setInterval(() => { if (ET.here() && !document.hidden && !OL.busy && !ET.doing && $('#modal').hidden && Date.now() - ET.at > 3500) ET.load(); }, 1000);

// ==== friends' results on the challenges ====
// Results live on this device (BS.store) and in the account when there is one. Stars add up, so two devices never take anything from each other.
const exStarsOf = b => (b & 1) + (b >> 1 & 1) + (b >> 2 & 1), exBetter = (a, b) => !b ? a : !a ? b : b[2] > a[2] || b[2] === a[2] && b[0] - b[1] > a[0] - a[1] ? b : a;
const ES = {
  board: null, who: '', off: false, sent: '',
  on() { return typeof Cloud !== 'undefined' && Cloud.on && Cloud.signedIn(); }, id() { return Cloud.who()?.id || ''; },
  // What was earned before signing in goes to the first account on this device. Another account gets its own copy.
  mine() { const id = this.id(), s = BS.store, key = k => BS.key + '@' + k; if (!id || s.own === id) return; if (s.own) { let o = null; try { localStorage.setItem(key(s.own), JSON.stringify(s)); o = JSON.parse(localStorage.getItem(key(id))); } catch (e) { } Object.assign(s, { c: {}, me: {}, run: {}, titles: {}, day: {} }, o || {}); } s.own = id; bsKeep(); },
  rows() { const o = {}; for (const l of ['nfl', 'college']) for (const c of BS_CH[l]) { const r = BS.store.c[c.id]; if (r?.n) o[c.id] = [r.s || 0, r.d ?? -1, r.n, r.b?.[0] ?? null, r.b?.[1] ?? null, r.b?.[2] || 0]; } for (const [k, n] of Object.entries(BS.store.titles)) if (n) o['t:' + k] = [0, -1, n, null, null, 0]; return o; },
  take(a, id) {
    if (!Array.isArray(a) || id !== this.id()) return; this.board = a; this.who = id; const me1 = a.find(x => x.me)?.c || {}, S = BS.store;
    for (const [k, [s, d, n, us, them, bs]] of Object.entries(me1)) { if (k.startsWith('t:')) { const t = k.slice(2); S.titles[t] = Math.max(S.titles[t] || 0, n); continue; } const r = S.c[k] || { s: 0, d: -1, n: 0 }, b = exBetter(r.b, us == null ? null : [us, them, bs]); S.c[k] = { s: r.s | s, d: Math.max(r.d ?? -1, d), n: Math.max(r.n || 0, n), ...(b ? { b } : {}) }; } bsKeep();
  },
  async load() {
    if (!this.on() || this.busy) return; this.busy = 1; this.mine(); const id = this.id(), rows = this.rows(), key = id + JSON.stringify(rows);
    try { const send = key !== this.sent && Object.keys(rows).length; const a = await OL.rpc(send ? 'ex_put' : 'ex_board', send ? { p_rows: rows } : {}); this.take(a, id); this.sent = id + JSON.stringify(this.rows()) === key ? key : ''; this.off = false; } catch (e) { this.off = exOff(e); } finally { this.busy = 0; }
    if (!R23.ex && !$('#modal').hidden && [bsChallenges, bsDetail].includes(UI.scr)) { const y = $('#sheet').scrollTop, z = $('#sheet .v2body')?.scrollTop; screen(UI.scr); $('#sheet').scrollTop = y; const b = $('#sheet .v2body'); if (b) b.scrollTop = z || 0; }
  },
  all() { return this.on() && this.who === this.id() && this.board || []; }, friends() { return this.all().filter(x => !x.me); },
  total(x, l) { return x.me ? BS_CH[l].reduce((n, c) => n + bsStars(c.id), 0) : BS_CH[l].reduce((n, c) => n + exStarsOf(x.c[c.id]?.[0] || 0), 0); },
  titles(x, l) { return Object.entries(x.me ? BS.store.titles : x.c).reduce((n, [k, v]) => n + (k.startsWith((x.me ? '' : 't:') + l + ':') ? x.me ? v : v[2] : 0), 0); },
};
const exName = x => esc(x.name || 'A friend'), exLine = r => [r[3] != null ? `${r[3]}-${r[4]}` : '', r[1] >= 0 ? DIFF[r[1]]?.n : '', r[2] ? `${r[2]} ${r[2] === 1 ? 'try' : 'tries'}` : ''].filter(Boolean).join(', ');
{ const old = bsCard; bsCard = function (ch) { const a = ES.friends().map(x => [x, x.c[ch.id]?.[0] || 0]).filter(x => x[1]).sort((x, y) => exStarsOf(y[1]) - exStarsOf(x[1])); return a.length ? old(ch).replace(/<\/button>$/, () => `<span class="ex-fr">${exName(a[0][0])}${bsStarRow(a[0][1])}${a.length > 1 ? `<i>and ${a.length - 1} more</i>` : ''}</span></button>`) : old(ch); }; }
{ const old = bsChallenges; bsChallenges = function () {
  const l = bsLeague(), a = ES.all().map(x => [x, ES.total(x, l), ES.titles(x, l)]).sort((x, y) => y[1] - x[1] || y[2] - x[2]); let at = 0, was = -1; const row = ([x, n, t], i) => { if (n !== was) { at = i + 1; was = n; } const s = `<i>${at}</i><span><b>${x.me ? 'You' : exName(x)}</b><small>${t ? `${t} playoff ${t === 1 ? 'title' : 'titles'}` : 'No playoff titles yet'}</small></span><strong>${n} <em>★</em></strong>`; return `<li class="${x.me ? 'me' : ''}">${x.me ? `<div>${s}</div>` : `<button data-a="exfriend|${esc(x.id)}">${s}</button>`}</li>`; };
  const add = a.length > 1 ? polPanel('You and your friends', `<ol class="ex-board">${a.map(row).join('')}</ol>`) : ES.on() ? '' : typeof Cloud !== 'undefined' && Cloud.on ? `<p class="ex-note">Sign in to see your friends’ stars here. ${polBtn('cloud', 'Sign in')}</p>` : ''; return old().replace('<nav class="bs-cats">', () => add + '<nav class="bs-cats">');
}; }
{ const old = bsDetail; bsDetail = function () { // the best result of everybody who tried it
  const id = UI.bsCh, b = BS.store.c[id]?.b, a = ES.friends().map(x => [x, x.c[id]]).filter(x => x[1]?.[2]).sort((x, y) => exStarsOf(y[1][0]) - exStarsOf(x[1][0]) || (y[1][3] - y[1][4] || 0) - (x[1][3] - x[1][4] || 0)); let h = old(); if (b) h = h.replace(/(<h[23][^>]*>Your record<\/h[23]>)/, (_, x) => x + polRow('Best result', `${b[0]}-${b[1]}`));
  return id === 'day' || !ES.friends().length ? h : h.replace('</main>', () => polPanel('Your friends', a.length ? a.map(([x, r]) => `<div class="ol-person ex-res"><span><b>${exName(x)}</b><small>${exLine(r)}</small></span>${bsStarRow(r[0])}</div>`).join('') : '<p>None of your friends has tried this one yet.</p>') + '</main>');
}; }
function exFriendPage() {
  const x = ES.friends().find(x => x.id === UI.exFriend), l = bsLeague(); if (!x) return bsChallenges(); const me1 = ES.all().find(x => x.me), rows = BS_CH[l].map(c => [c, x.c[c.id]]).filter(r => r[1]?.[2] || bsStars(r[0].id)).sort((a, b) => exStarsOf(b[1]?.[0] || 0) - exStarsOf(a[1]?.[0] || 0));
  const cups = Object.entries(x.c).filter(([k]) => k.startsWith(`t:${l}:`)).map(([k, r]) => [bsTeams(l).find(t => t.ab === k.split(':')[2]), r[2]]).filter(r => r[0]);
  return v2Shell(exName(x), `${ES.total(x, l)} stars, you have ${ES.total(me1, l)}`, (cups.length ? polPanel('Playoff titles', `<div class="bs-case">${cups.map(([t, n]) => `<div>${trophy('cup', t)}<b>${esc(bsName(t))}</b><small>${n} title${n > 1 ? 's' : ''}</small></div>`).join('')}</div>`) : '')
    + polPanel('Challenges', rows.length ? `<div class="ex-cmp"><span></span><small>${exName(x)}</small><small>You</small></div>` + rows.map(([c, r]) => `<button class="ex-cmp" data-a="bsch|${c.id}"><span><b>${esc(c.n)}</b><small>${r ? exLine(r) : 'Not tried yet'}</small></span>${bsStarRow(r?.[0] || 0)}${bsStarRow(BS.store.c[c.id]?.s || 0)}</button>`).join('') : '<p>Nothing played yet.</p>'), polBtn('bstab|challenges', 'Back'));
}
ACT.exfriend = id => { UI.exFriend = id; screen(exFriendPage); $('#sheet').scrollTop = 0; };
{ const old = ACT.bstab; ACT.bstab = k => { const r = old(k); if (k === 'challenges') ES.load(); return r; }; }
{ const old = Game.end; Game.end = function (...a) { const r = old.apply(this, a); if ((BS.res?.ch && !BS.res.ch.week || BS.res?.run) && R23.ex && !LV.on) ES.load(); return r; }; }
if (!L && $('#game').hidden && ES.on()) ES.load();
