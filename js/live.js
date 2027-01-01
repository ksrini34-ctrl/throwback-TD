// Games people play online: their own league games against the computer, and live games between two people. The tables and the rules are
// in supabase/schema.sql.
//  - In this game you play your offense and the defense plays itself, so in a live game the person with the ball plays and the other one
//    watches it happen on their own screen. They trade places when the ball changes hands.
//  - After every play the device that ran it stores the whole game (live_put). That copy is what counts. It says whose turn is next, and
//    only that device may store the next one. A reload, or a lost connection, picks the game up from there.
//  - While a play runs, that device also sends small pictures of the field over a realtime channel. They are only for show: without them
//    the other side still gets the result of every play.
//  - Somebody else in the league can watch too (LV.fan, supabase/watch.sql). They only read the game and listen to the channel. A game against the
//    computer sends its pictures only while somebody watches. What a watching screen shows besides the field is in js/watch.js.
//  - A game runs in a league of its own (L), made from both rosters at the kickoff. Trades during the game change nothing in it, and it is
//    treated like an exhibition (R23.ex), so nothing touches a career. The result goes to the shared league as one more move.
const LV = {
  HERE: 'td-live-game', PREFS: 'td-live-set', LATE: .45, CLOCK: 40, GONE: 60,
  id: '', on: false, live: false, watching: false, fan: false, crowd: [], seat: 0, seq: 0, info: null, off: null, q: [], out: [], err: '',
  now: () => performance.now() / 1000, rest: ms => new Promise(r => setTimeout(r, ms)),
  my(turn) { return !this.fan && turn === this.seat; }, // is it this device's turn
  holder() { const m = this.info?.men; return !m || m[0] && m[1] ? this.turn ?? 0 : m[0] ? 0 : 1; }, // who runs the game somebody watches
  other() { return this.info?.names[this.fan ? this.holder() : 1 - this.seat] || (this.fan ? 'Somebody' : 'Your friend'); }, away() { if (this.fan) return this.info ? (this.info.gaps[this.holder()] ?? 999) + (this.now() - this.infoAt) : 0; return this.info ? this.info.away == null ? 999 : this.info.away + (this.now() - this.infoAt) : 0; },
  // The other side is here when the service or the channel heard from them a moment ago.
  here() { return !!(this.fan ? this.info : this.info?.other) && (this.away() < 20 || this.now() - (this.heardAt ?? -99) < 12); },

  // Its pictures go out when somebody is there to see them.
  airs() { return this.on && !this.watching && !this.over && (this.live || this.crowd.length > 0); },

  // ==== getting in ====
  async open(id, fan = false) {
    if (this.id) return; Object.assign(this, { id, fan, crowd: [], LATE: .45, want: .45, jit: .1, crowdAt: undefined, turn: undefined, on: false, live: false, watching: false, seq: 0, info: null, setup: null, inbox: null, next: null, pumping: false, making: false, over: false, me: Math.random().toString(36).slice(2, 10), q: [], out: [], off: null, peer: '', cur: null, fe: null, heardAt: undefined, wantTO: false, err: '', idle: null, fails: [] });
    try { sessionStorage.setItem(this.HERE, (fan ? 'fan:' : '') + id); } catch (e) { } lvPaint(1); await this.get();
  },
  // Ask how the game stands. It also tells the other side that this one is here.
  async get() {
    if (!this.id || this.getting) return; const id = this.id, seq = this.seq; this.getting = true; this.askedAt = this.now();
    try {
      const d = await OL.rpc(this.fan ? 'live_watch' : 'live_get', { p_id: id, p_seq: this.setup ? seq : null }); if (this.id !== id) return; if (!d || d.gone) return this.gone(); if (d.mine) { this.exit(); return this.open(id); } this.err = ''; if (this.fan) Object.assign(d, { solo: !d.live, live: true, seat: 0, maker: -1 });
      const { setup, state, ...info } = d; this.info = info; this.infoAt = this.now(); this.seat = info.seat; if (!this.on) this.live = info.live; if ((info.live || this.crowd.length) && !this.ws) this.connect(); if (!this.fan && info.league) this.look();
      if (setup && !this.setup) { const x = JSON.parse(await Cloud.unpack(setup)); if (this.id !== id) return; if (Cloud.tooNew({ meta: { build: x.build } })) { this.exit(); return nope('This game was started on a newer version. Reload the page.'); } this.setup = x; }
      if (state && this.setup && info.seq > this.seq && (this.watching || !this.on || !this.pumping && !this.next && this.seq === seq)) { const raw = await Cloud.unpack(state); if (this.id === id && info.seq > this.seq) this.inbox = { seq: info.seq, turn: info.turn, done: info.status === 'done', raw, at: this.now() }; }
    } catch (e) { if (this.id !== id) return; if (e.message === 'game_gone') return this.gone(); if (this.fan && lvNoFans(e)) { this.exit(); return nope('Watching is not switched on yet.'); } if (!e.offline && !/No connection/.test(e.message)) console.warn('Live game', e); this.err = olWhy(e); this.cut = !!e.offline; } finally { this.getting = false; }
    this.move();
  },
  move() { // whatever can happen now, happens
    if (!this.id) return; if (this.on) return this.apply(); if (this.inbox) return this.begin(); const i = this.info;
    if (i && !this.fan && !i.seq && i.seat === i.maker && !this.making && (!i.live || i.other && this.away() < 15)) return this.create(); lvPaint();
  },
  // The first one in (or the one who made the game) sets it up: both rosters, the coin toss, the weather.
  async create() {
    const id = this.id, i = this.info; this.making = true;
    try {
      const x = await OL.turn(async () => { if (i.league) { if (!OL.open()) throw Error('Open the league first.'); await OL.pull(); return lvLeagueSetup(i); } return lvExSetup(i); });
      const packed = await Cloud.pack(JSON.stringify(x, trim)); if (this.id !== id) return; this.setup = x; this.packed = packed; this.enter(); this.start(lvNewGame()); this.drive();
    } catch (e) { if (this.id !== id) return; if (e.gone) return this.gone(); if (!e.offline) { console.warn('Live game', e); this.exit(); return nope(olWhy(e)); } this.err = olWhy(e); this.making = false; lvPaint(); }
  },
  async begin() { // somebody already started it, or this page was reloaded
    const b = this.inbox, id = this.id; if (this.making) return; this.making = true; if (!R23.ex) await OL.turn(() => { }); if (this.id !== id) return; this.inbox = null; this.enter(); this.seq = b.seq; this.raw = b.raw; const G = lvLoad(b.raw); this.start(G); this.turn = b.turn;
    if (b.done || G.over) return this.final(); if (b.seq > 1 && !this.fan) toast('Right where you were.'); if (this.my(b.turn)) this.drive(1); else this.watch();
  },
  enter() { // swap in the game's own league
    this.prior = { L, id: NEXT_ID, slot }; R23.ex = { ...this.prior, live: true }; if (typeof BS !== 'undefined') BS.cx = null; const x = this.setup; L = structuredClone(x.L); NEXT_ID = x.next; slot = ''; L.me = this.seat ? x.a : x.h; let p = {}; try { p = JSON.parse(localStorage.getItem(this.PREFS)) || {}; } catch (e) { }
    for (const k of ['sound', 'crowd', 'assist', 'kr', 'pu']) if (p[k] === 0 || p[k] === 1) L.set[k] = p[k]; L.set.rep = 0; this.hurt = lvHurt(); UI.onClose = null; closeModal(); this.on = true; F.always = this.live;
  },
  start(G) { G.my = this.seat; Game.start({ h: this.setup.h, a: this.setup.a }, G); Game.mine = F.mine = this.seat; this.tickAt = this.now(); },
  drive(fresh) { const was = this.watching; this.watching = false; this.fresh = !!fresh; this.turn = this.seat; this.cur = null; this.fe = null; this.wantTO = false; this.idle = null; F.st = 'idle'; F.ents = []; F.msg = null; F.how = undefined; F.res = {}; Game.paid = 0; Game.G.my = this.seat; if (was && Game.G.poss === this.seat) { if (!Game.G.ht) toast('Your ball.'); if (document.hidden) this.flash = document.title; if (this.flash) document.title = '● Your ball'; } Game.next(); },
  watch() {
    clearTimeout(Game.tm); this.watching = true; this.cur = null; this.idle = null; const G = Game.G; Game.hud(); Game.panel(''); if (F.st !== 'idle' || !F.ents.length) { F.ents = []; F.st = 'idle'; F.msg = null; } F.camTo = F.camGoal(clamp(10 + G.yl, 20, 110)); this.half(); this.tips();
  },
  half() { if (!this.watching || !Game.G.ht || this.halfOn) return; this.halfOn = 1; lvOldHalf.call(Game); clearTimeout(Game.tm); $('#panel [data-a=half]')?.remove(); },
  // ==== storing the game ====
  turnOf(G) { return !this.live ? this.seat : G.on && G.q === 4 && G.t > 0 ? 1 - G.poss : G.poss; }, // whoever just scored picks the kick first
  keep(result) {
    if (this.over && !result) return; if (this.fresh) { this.fresh = false; if (!result) return; } const G = Game.G, turn = result ? this.seat : this.turnOf(G); this.raw = lvSave(G); this.turn = turn;
    this.next = { turn, raw: this.raw, result, at: this.now(), brief: { sc: G.sc, q: G.q, t: Math.max(0, Math.round(G.t)), n: G.over ? 1 : 0 } }; this.pump();
  },
  async pump() { // one at a time, always the newest, until the service has it
    if (this.pumping) return; this.pumping = true; const id = this.id;
    try {
      while (this.next && this.id === id) {
        const x = this.next; this.next = null; const body = { p_id: id, p_seq: this.seq + 1, p_turn: x.turn, p_state: await Cloud.pack(x.raw), p_brief: x.brief, p_setup: this.seq ? null : this.packed, p_result: x.result || null }; let r;
        for (let n = 0; this.id === id; n++) try { r = await OL.rpc('live_put', body); break; } catch (e) { if (this.id !== id) return; if (e.message === 'game_gone') return this.gone(); if (!e.offline && !e.out) throw e; this.err = olWhy(e); this.cut = !!e.offline; this.tips(); await this.rest(Math.min(8000, 700 * 2 ** n)); }
        if (this.id !== id) return; this.err = ''; if (!r.ok) { this.pumping = false; return this.lost(); }
        this.seq = body.p_seq; this.emit({ c: x.at, k: 'st', n: this.seq }); this.flush(); if (x.result) return this.final();
      }
    } catch (e) { console.warn('Live game', e); this.exit(); nope('This game could not be saved, so it was closed. ' + olWhy(e)); } finally { if (this.id === id) this.pumping = false; }
  },
  // Who in the league is watching. A game against the computer only sends pictures while there is somebody.
  async look() {
    if (this.noFans || this.crowdAt > this.now() - 10) return; const id = this.id; this.crowdAt = this.now(); let a; try { a = await OL.rpc('live_crowd', { p_id: id }); } catch (e) { if (lvNoFans(e)) this.noFans = 1; return; } if (this.id !== id || !Array.isArray(a)) return;
    const n = this.crowd.length, grew = a.length > n; this.crowd = a.map(x => String(x).slice(0, 40)); if (grew && this.on && !n) toast(`${this.crowd[0]}${a.length > 1 ? ` and ${a.length - 1} more` : ''} ${a.length > 1 ? 'are' : 'is'} watching your game.`); if (a.length && !this.ws) this.connect(); if (!a.length && n && !this.live) this.hang(); if (grew) this.fe = null; if (a.length !== n && this.on) Game.hud();
  },
  async lost() { // the stored game is ahead of this one
    if (!this.on) return; this.watching = true; this.seq = -1; this.q = []; await this.get();
  },
  // ==== taking the next state ====
  apply(late) {
    const b = this.inbox; if (!b || !this.on || this.over) return; if (!this.watching && this.my(b.turn) && b.seq <= this.seq) { this.inbox = null; return; }
    if (!late && this.q.some(m => m.k === 'st' && m.n >= b.seq) && this.now() - b.at < 4) return; // let the play on screen finish first
    this.inbox = null; this.seq = b.seq; this.raw = b.raw; this.turn = b.turn; const q = Game.G.q, was = Game.G.log.at(-1)?.x, G = lvLoad(b.raw), l = G.log.at(-1)?.x, saw = this.saw; this.saw = false; this.put(G); if (this.watching && !saw && l && l !== was && !G.over) toast(l); if (G.q !== q && !G.over) toast(G.q > 4 ? 'Overtime' : 'Quarter ' + G.q); if (!G.ht) this.halfOn = 0;
    if (b.done || G.over) return this.final(); if (this.my(b.turn)) { this.q = []; return this.drive(1); } if (F.st === 'dead') F.st = 'idle'; Game.hud(); Game.panel(''); this.half(); this.tips();
  },
  put(G) { G.my = this.seat; Game.G = F.G = G; Game.mine = F.mine = this.seat; F.O = G.tm[G.poss]; F.Dn = G.tm[1 - G.poss]; },
  // ==== the end ====
  finish() { if (this.over) return; this.over = true; clearTimeout(Game.tm); this.watching = false; Game.panel(''); F.st = 'idle'; F.ents = []; this.tips('Final. Saving the result…'); this.keep(lvResult(Game.G)); },
  final() {
    if (this.ended) return; this.ended = this.over = true; this.watching = false; clearTimeout(Game.tm); F.stop(); $('#game').hidden = true; document.body.style.overflow = ''; const G = Game.G, m = this.seat, d = G.sc[m] - G.sc[1 - m]; SND.play(this.fan ? 'quarter' : d > 0 ? 'win' : d < 0 ? 'lose' : 'quarter');
    this.flush(); const names = this.live || this.info.names[1 - m] ? ` · ${this.info.names[1]} at ${this.info.names[0]}`.replace(/ at $| · (?= at )/, '') : ''; boxCard({ h: G.h, a: G.a, sc: G.sc, line: G.line, x: 'Final' + names, exhibition: true, online: true, ...boxLines(G, lvSide(G)) }, 2);
    if (this.info.league) $('#sheet .dlg')?.insertAdjacentHTML?.('beforeend', '<p class="lv-note">The result is in the league. The standings change when the commissioner sims the week.</p>'); UI.onClose = () => this.exit();
  },
  gone() {
    const i = this.info, on = this.on, fan = this.fan; if (this.ended) return; this.exit(); const t = !i ? 'That game is not open any more.' : fan ? 'That game is closed. The week was simmed, or you are not in that league any more.' : i.league ? on ? 'This game is closed. The week was simmed, the commissioner reset it, or the other side went on without you.' : 'That game is closed. The week was simmed.' : on ? `${i.names[1 - i.seat] || 'The other side'} went on without you, or closed the game.` : 'The host closed that game.'; nope(t);
  },
  exit() { // back to where the player came from
    if (!this.id) return; const p = this.prior, i = this.info; if (this.on) { try { localStorage.setItem(this.PREFS, JSON.stringify(Object.fromEntries(['sound', 'crowd', 'assist', 'kr', 'pu'].map(k => [k, L.set[k] ? 1 : 0])))); } catch (e) { } clearTimeout(Game.tm); F.stop(); F.always = false; F.ents = []; $('#game').hidden = true; document.body.style.overflow = ''; }
    this.hang(); try { sessionStorage.removeItem(this.HERE); } catch (e) { } if (this.flash) { document.title = this.flash; this.flash = ''; } this.id = ''; this.fan = false; this.crowd = []; this.on = this.watching = this.live = this.ended = this.over = false; this.halfOn = 0; this.inbox = this.next = this.info = this.setup = this.prior = null; this.q = []; this.out = []; if (p) { L = p.L; NEXT_ID = p.id; slot = p.slot; R23.ex = null; } UI.onClose = null; closeModal();
    if (OL.open()) { olDraw(1); OL.check(); } else if (!L) { UI.step = 'online'; UI.ol = { page: 'ex' }; titleScreen(); lvMine(); } else render();
  },
  // Something broke in the middle of a play: start it again from the last stored state.
  recover(e) {
    const now = Date.now(); Safe.note(e); console.warn('Recovered from', e); this.fails = this.fails.filter(x => now - x < 20000); this.fails.push(now); UI.onClose = null; closeModal();
    if (this.fails.length > 3 || !this.raw) { this.exit(); return nope('This game hit a problem. Open it again to go on from the last play.'); }
    clearTimeout(Game.tm); F.st = 'idle'; F.rp = null; F.ret = 0; F.ents = []; F.carrier = F.ball = F.aim = F.msg = null; this.cur = null; this.halfOn = 0; this.put(lvLoad(this.raw)); if (!F.on) F.start(Game.G, $('#cv'), Game); if (this.my(this.turn)) this.drive(1); else this.watch();
  },
  // ==== the clock behind it all ====
  tick() {
    if (!this.id) return; const t = this.now(), hid = document.hidden; this.hid = hid ? this.hid ?? t : null; if (hid && t - this.hid > 45) return; const wait = t - (this.askedAt ?? -99);
    if (!this.on) { if (wait > 2.4) this.get(); return; } if (this.over) return; const quiet = t - (this.heardAt ?? -99) > 4;
    if (this.watching ? wait > (this.fan ? quiet ? 4 : 9 : quiet ? 2.5 : 7) : wait > 12) this.get(); if (this.inbox) this.apply(hid); if (!this.live) return; if (!(this.beat > t - 5)) { this.beat = t; this.emit({ k: 'hi' }); } if (!this.watching) { this.stopClock(); this.hurry(t); } this.tips();
  },
  // Nobody waits forever: with 40 seconds gone and nothing chosen, the play starts by itself.
  hurry(t) {
    const st = F.st, busy = st === 'pre' && !F.ret || st === 'idle' && !Game.G.ht || st === 'kick' && F.K.ph < 2, key = st + (F.ents === this.fe ? '' : 'x') + Game.G.plays; if (!busy) { this.idle = null; this.left = 0; return; } if (this.idle?.key !== key) this.idle = { key, t }; this.left = Math.ceil(this.CLOCK - (t - this.idle.t)); if (this.left > 0) return;
    this.idle = null; if (!$('#modal').hidden) { UI.onClose = null; closeModal(); } if (st === 'pre') F.snap(true); else if (st === 'kick') F.kickTap(); else ($('#panel .call.cp') || $('#panel .call'))?.click();
  },
  tips(x) {
    if (!this.on || this.ended) return; const el = $('#tip'), n = this.other(), G = Game.G; let t = x || ''; const gone = this.live && !this.over && !this.here();
    if (!t && this.err) t = this.cut ? 'No connection. Trying again…' : this.err; else if (!t && this.watching) t = gone ? this.fan ? `${n} has left for now. The game goes on when they are back.` : `${n} is away. Waiting…` : F.st === 'idle' ? G.ht ? `${n} starts the second half` : this.my(this.turn) ? 'One moment…' : this.fan && this.info.solo && G.poss !== this.holder() ? '' : G.on ? `${n} is choosing the kickoff` : G.phase === 'pat' ? `${n} is choosing after the touchdown` : G.dn === 4 ? `${n} is choosing on fourth down` : `${n} has the ball` : F.st === 'pre' && !F.ret ? `${n} is at the line` : '';
    else if (!t && this.live && this.left > 0 && this.left <= 10) t = `${this.left} seconds to choose`; else if (!t && !this.watching && !this.said) return; this.said = !!t; if (el.textContent !== t) el.textContent = t;
    const ask = this.watching && !this.fan && gone && this.away() > this.GONE && !this.halfOn, b = $('#panel .lv-alone'); if (ask && !b) Game.panel(`<div class="lv-alone"><p>${esc(n)} has been away for a minute.</p><button class="call" data-a="lvalone"><h3>Go on against the computer</h3><small>${esc(n)} cannot come back into this game</small></button></div>`); else if (!ask && b) Game.panel('');
  },
};

const lvNoFans = e => /does not exist|schema cache|Could not find/i.test(e.message || '');
// ==== the game's own league ====
// Only what a game needs: the 32 teams, and the players of the two that play.
function lvLeague(h, a, set, diff, two = [h, a]) { // two: every team that keeps its players, more than two for a tournament
  const x = { ...L }; for (const k in x) { const v = x[k]; if (['pl', 'teams', 'set', 'opt'].includes(k)) continue; if (Array.isArray(v)) x[k] = []; else if (v && typeof v === 'object' && JSON.stringify(v).length > 400) x[k] = {}; }
  for (const k of ['online', 'nobody', 'olog', 'olres', 'auto', 'god', 'goal', 'live', 'career', 'coachCareer', 'fd']) delete x[k];
  x.pl = Object.fromEntries(Object.entries(L.pl).filter(([, p]) => two.includes(p.tid)).map(([id, p]) => { const { car, hist, aw, neg, ...q } = p; return [id, { ...q, car: [], st: {}, po: undefined }]; }));
  x.teams = L.teams.map(t => two.includes(t.id) ? { ...t, ts: undefined, ev: undefined } : { id: t.id, city: t.city, name: t.name, ab: t.ab, c1: t.c1, c2: t.c2, conf: t.conf, div: t.div, w: t.w, l: t.l, t: t.t, pf: 0, pa: 0, coach: t.coach, rb: t.rb, ...(t.tier === undefined ? {} : { tier: t.tier }) });
  if (L.nflOverrides) x.nflOverrides = Object.fromEntries(two.filter(t => L.nflOverrides[t]).map(t => [t, L.nflOverrides[t]]));
  Object.assign(x, { mode: L.college ? 'college' : 'franchise', r23kit: 'home', diff, set: { ...L.set, ...set } }); return { build: R23.version, h, a, L: x, next: NEXT_ID };
}
const lvLeagueSetup = i => { const g = olWeek().find(g => olSlot(g) === i.slot); if (!g) throw Object.assign(Error('league_gone'), { gone: true }); return { ...lvLeague(g.h, g.a, { style: 'realistic' }, L.diff), po: L.phase === 'post', live: i.live }; };
function lvExSetup(i) {
  const m = i.meta, x = { src: m.src === 'fiction' ? 'fiction' : 'nfl', mine: m.mine, opp: m.guest, home: i.maker === 0 ? 1 : 0, q: m.q, diff: m.diff, kit: 'home', style: 'realistic', depth: {} }, prior = { L, id: NEXT_ID, slot };
  try { R23.ex = prior; const g = r23ExBuild(x); return { ...lvLeague(g.h, g.a, { q: m.q, style: 'realistic' }, m.diff), po: false, live: true }; } finally { L = prior.L; NEXT_ID = prior.id; slot = prior.slot; R23.ex = null; }
}
function lvNewGame() { // two people get the same rules on both sides; against the computer the usual difficulty counts
  const { h, a, po } = LV.setup, G = newGame(h, a, { Q: L.set.q, spp: 11, play: true, po }); if (LV.live) { G.ex = [0, 0]; G.st5 = [0, 0]; G.tm = [side(h, 0), side(a, 0)]; G.tm[0].adv = G.tm[1].adv = 0; } G.running = false; return G;
}
const lvHurtOf = p => JSON.stringify([p.inj || 0, p.hi || 0, p.sore || 0]), lvHurt = () => Object.fromEntries(Object.values(L.pl).map(p => [p.id, lvHurtOf(p)]));
const lvSide = G => id => [0, 1].find(i => P(id)?.tid === G.tm[i].tid) === 1 ? G.a : G.h;
function lvSave(G) { const hurt = {}; for (const p of Object.values(L.pl)) if (lvHurtOf(p) !== LV.hurt[p.id]) hurt[p.id] = [p.inj || 0, p.hi || 0, p.sore || 0]; return JSON.stringify({ ...G, log: G.log.slice(-40), hurt, tm: G.tm.map(s => ({ tr: s.tr, adv: s.adv })) }, trim); }
function lvLoad(raw) { // the same way Game.resume does it
  const v = JSON.parse(raw), { hurt, ...G } = v; for (const id in hurt || {}) { const p = P(id); if (p) { [p.inj, p.hi, p.sore] = hurt[id]; for (const k of ['inj', 'hi', 'sore']) if (!p[k]) delete p[k]; } }
  G.tm = v.tm.map((s, i) => { const n = side(i ? v.a : v.h, v.ex[i], v.st5?.[i] ?? 0); Object.assign(n.tr, s.tr); n.adv = s.adv; return n; }); return G;
}
function lvResult(G) { // what the shared league keeps
  const hurt = []; for (const p of Object.values(L.pl)) if (p.inj && lvHurtOf(p) !== LV.hurt[p.id]) { const n = INJ.findIndex(j => j[0] === p.inj.n); if (n >= 0) hurt.push([p.id, n, p.inj.w]); }
  return JSON.parse(JSON.stringify({ sc: G.sc, line: G.line, q: G.q, tot: G.tot, box: G.box, hurt }, trim));
}

// ==== what the watching side sees ====
// Sounds of the play itself. Steps and pads make themselves while drawing.
const LV_SND = new Set('snap handoff catch juke hesi hit sack int fumble recover first td two whistle kick good miss doink drop bat bounce power dive land throw bullet safety shed broke stiff truck steal timeout'.split(' ')), lvN = (v, k = 100) => Math.round((v || 0) * k) / k;
Object.assign(LV, {
  emit(m) { if (this.fan || !this.joined || !this.live && !this.crowd.length) return; m.c = lvN(m.c ?? this.now(), 1000); this.out.push(m); },
  flush() { if (!this.out.length || !this.joined) return; const m = this.out; this.out = []; this.say({ u: this.me, m }); },
  // ---- the side that plays ----
  film(dt) {
    if (F.ents !== this.fe) { this.fe = F.ents; this.fst = null; if (F.ents.length) this.emit(this.scene()); } const slow = F.st === 'pre' || F.st === 'idle'; this.fa = (this.fa || 0) + dt; if (F.st === this.fst && this.fa < (slow ? .5 : .055)) return; this.fa = 0; this.fst = F.st; if (F.ents.length) this.emit(this.frame());
  },
  scene() { return { k: 'set', los: F.los, togo: F.togo, two: F.two ? 1 : 0, ret: F.ret ? 1 : 0, kick: F.st === 'kick' ? 1 : 0, ps: Game.G.poss, d: [Game.G.yl, Game.G.dn, Game.G.tg], l: Game.G.log.at(-1)?.x, e: F.ents.map(e => [e.p.id, e.sd, e.r, lvN(e.x), lvN(e.y), lvN(e.hx), lvN(e.hy)]) }; },
  frame() {
    const x = {}, f = { k: 'f', s: F.st, t: lvN(Game.G.t, 10), p: F.ents.flatMap(e => [Math.round(e.x * 50), Math.round(e.y * 50)]), ca: F.ents.indexOf(F.carrier) }; if (F.how !== undefined && F.st === 'dead') f.how = F.how; if (F.msg) f.msg = [F.msg.t, F.msg.big];
    F.ents.forEach((e, i) => { const o = {}; if (e.stun > 0) o.s = lvN(e.stun); if (e.bite > 0) o.b = lvN(e.bite); if (e.eng) o.e = 1; if (e.thr > 0) o.h = lvN(e.thr); if (e.face !== (e.sd ? -1 : 1)) o.f = 1; if (e.an) { const { t, T, ...a } = e.an; o.a = { ...a, t: lvN(t, 1000), T: lvN(T, 1000) }; } for (const k in o) { x[i] = o; break; } }); if (Object.keys(x).length) f.x = x;
    if (F.ball) { const b = F.ball; f.b = Object.fromEntries(Object.entries(b).filter(([, v]) => typeof v === 'number' || typeof v === 'boolean').map(([k, v]) => [k, typeof v === 'number' ? lvN(v) : v])); f.b.tg = F.ents.indexOf(b.tgt); }
    if (F.st === 'kick') { const { k, u, ...K } = F.K; f.K = Object.fromEntries(Object.entries(K).map(([a, v]) => [a, typeof v === 'number' ? lvN(v) : v])); }
    for (const [a, k] of [['cu', 'cutT'], ['t0', 't0'], ['ga', 'giveAt'], ['dt', 'deadT'], ['got', 'gotAt']]) if (F[k]) f[a] = lvN(F[k]); if (F.cutT) f.cd = F.cutDir; if (F.hes) f.hes = Object.fromEntries(Object.entries(F.hes).map(([k, v]) => [k, typeof v === 'number' ? lvN(v) : v])); f.fl = (F.handed ? 1 : 0) | (F.passing ? 2 : 0) | (F.scram ? 4 : 0) | (F.path ? 8 : 0);
    if (F.wonAt != null) f.won = lvN(F.pt - F.wonAt); if (F.brokeAt != null) f.bro = lvN(F.pt - F.brokeAt); if (F.layAt != null) f.lay = 1;
    if (['live', 'dead'].includes(F.st) && F.res?.k) { const r = F.res, o = { k: r.k }; for (const k of ['y', 'td', 'loose', 'strip', 'oob', 'drop', 'dtd', 'ret', 'saf']) if (r[k]) o[k] = r[k]; for (const k of ['tgt', 'car', 'tack', 'by']) if (r[k]) o[k] = r[k].id; f.r = o; } return f;
  },
  // ---- the side that watches ----
  heard(d) { // what came in over the channel
    if (!d || d.u === this.me || !Array.isArray(d.m) || !this.on) return; const t = this.now(); if (this.fan && !d.m.some(m => m && ['set', 'f', 's', 'st', 'say'].includes(m.k))) return; // only the side that plays matters to a fan
    this.heardAt = t; if (d.u !== this.peer) { // somebody else has the ball now, on a clock of their own: what still waits to be shown keeps its time
      const was = this.off, c = d.m.filter(m => typeof m?.c === 'number').map(m => t - m.c); this.peer = d.u; this.off = c.length ? Math.min(...c) : null; if (!this.fan || was == null || this.off == null) this.q = []; else for (const m of new Set([...this.q, this.cur, this.before])) if (m) m.c += was - this.off;
    }
    const last = d.m.at(-1); if (typeof last?.c === 'number' && this.off !== null) { const j = clamp(t - last.c - this.off, 0, 1); this.jit = j > this.jit ? j : this.jit + (j - this.jit) * .04; this.want = clamp(.34 + this.jit, .45, 1.1); } // an uneven connection gets a longer head start
    for (const m of d.m) {
      if (!m || typeof m.c !== 'number') continue; const lag = t - m.c; if (this.off === null || lag < this.off) this.off = lag; else if (m.k === 'hi') this.off += Math.min(.02, (lag - this.off) * .1); // their clock against ours, from the quickest message so far
      if (m.k === 'hi') continue; if (m.k === 'to') { if (this.fan) { if (typeof m.n === 'number') Game.G.to[1 - Game.G.poss] = clamp(m.n, 0, 3); Game.hud(); } else if (!this.watching) { this.wantTO = true; this.stopClock(); } else if (typeof m.n === 'number') { Game.G.to[this.seat] = clamp(m.n, 0, 3); Game.pre(); Game.hud(); } continue; } if (m.k === 'need') { this.fe = null; continue; } if (m.k === 'st') this.get(); if (this.watching || m.k === 'st' || m.k === 'say') this.q.push(m);
    }
    if (this.q.length > 900) this.q = this.q.filter(m => m.k !== 'f' && m.k !== 's');
  },
  play(dt) { // draws the other side's play about half a second behind them, which hides an uneven connection
    this.LATE += clamp(this.want - this.LATE, -.04 * dt, .3 * dt);
    F.t += dt; F.pt = (F.pt || 0) + dt; F.shake = F.shake > .3 ? F.shake * Math.pow(.002, dt) : 0; F.parts = F.parts.filter(p => (p.l -= dt) > 0); for (const p of F.parts) { p.x += p.vx * dt; p.y += p.vy * dt; p.vy += (p.g || 0) * dt; } if (F.st === 'pre') F.lineT += dt; if (F.st === 'dead') F.deadT -= dt;
    const at = this.now() - (this.off ?? 0) - this.LATE, q = this.q; while (q.length && q[0].c <= at) { this.show(q.shift()); if (!this.watching) return; }
    const a = this.cur, n = q.findIndex(m => m.k === 'f' || m.k === 'set'), b = n >= 0 && q[n].k === 'f' && a && q[n].c - a.c < .4 ? q[n] : null; if (a && F.ents.length) this.pose(a, b, b ? clamp((at - a.c) / (b.c - a.c || 1), 0, 1) : 0, dt, this.before, b && q[n + 1]?.k === 'f' ? q[n + 1] : null, at - a.c); F.pan(dt);
  },
  show(m) {
    if (m.k === 'f') { if (!F.ents.length || m.p?.length !== F.ents.length * 2) { this.cur = null; if (!(this.needAt > this.now() - 2)) { this.needAt = this.now(); this.emit({ k: 'need' }); this.flush(); } return; } const was = F.st; this.before = this.cur; this.cur = m; this.frameNow(m, was); return; }
    if (m.k === 'set') return this.lineUp(m); if (m.k === 's') { if (LV_SND.has(m.n)) SND.play(m.n, typeof m.x === 'number' ? m.x : undefined); return; } if (m.k === 'say') return toast(String(m.x).slice(0, 160)); if (m.k === 'st') this.apply(this.inbox?.seq >= m.n);
  },
  lineUp(m) {
    const key = JSON.stringify([m.los, m.ps, m.l, (m.e || []).map(e => [e[0], e[2], e[5], e[6]])]); if (key === this.lined && F.ents.length && F.ents === this.men) return; this.lined = key; // sent again for somebody who came in late
    this.before = null; const G = Game.G; if (Array.isArray(m.d) && m.d.every(Number.isFinite)) [G.yl, G.dn, G.tg] = m.d; if (m.l && m.l !== G.log.at(-1)?.x) G.log.push({ ...G.log.at(-1), x: String(m.l).slice(0, 200) }); F.reset0(); this.cur = null; Object.assign(F, { los: +m.los || 0, togo: +m.togo || 0, two: !!m.two, ret: m.ret ? 1 : 0, res: {}, msg: null, how: undefined, ball: null, aim: null, play: null, lineT: 0, deadT: 0, giveAt: 0, st: 'idle', passing: true, layAt: null, K: null, O: G.tm[G.poss], Dn: G.tm[1 - G.poss], carrier: null }); const kit = [F.kit[G.poss], F.kit[1 - G.poss]], look = id => { const r = /^r([A-Z]+)(\d+)$/.exec(id); return r ? POS.includes(r[1]) ? randomGuy(r[1], +r[2]) : null : P(id); };
    F.ents = (m.e || []).slice(0, 40).map(([id, sd, r, x, y, hx, hy]) => { const p = look(id) || randomGuy('LB', 0), s = sd ? 1 : 0; return { p, sd: s, r, x, y, hx, hy, vx: 0, vy: 0, fx: rnd(0, 8), stun: 0, face: s ? -1 : 1, spd: 7, ag: 5, spr: manSprites(kit[s], p.sk || 0, ['OT', 'IOL', 'DL'].includes(p.pos) || r === 'OL' || r === 'DL', p.v3Look) }; });
    this.men = F.ents; const by = r => F.ents.find(e => e.r === r), none = { p: randomGuy('QB', 0), x: -20, y: MID, vx: 0, vy: 0 }; F.qb = by('QB') || none; F.rb = by('R') || none; F.te = by('E'); F.wa = by('A'); F.wb = by('B'); F.ws = by('S'); F.kicker = by('K'); F.def = F.ents.filter(e => e.sd); F.ol = F.ents.filter(e => e.r === 'OL'); F.elig = m.ret || m.kick ? [] : [F.wa, F.te, F.wb, F.rb, F.ws].filter(Boolean); for (const e of F.ents) e.route = e.run = []; if (m.ret) F.passing = false;
    const c = F.camGoal(F.los - 1); if (!m.kick && Math.abs(c - F.cam) > 45) { F.cam = c; F.camV = 0; } this.halfOn = 0; if (Game.shown) Game.panel(''); Game.hud();
  },
  frameNow(m, was) { // everything that does not slide from one picture to the next
    const G = Game.G, sec = Math.ceil(G.t); if (typeof m.t === 'number') { const t = G.t; G.t = m.t; if (m.s === 'pre' && t - m.t >= 1) Game.roll(t); } F.st = m.s; F.carrier = F.ents[m.ca] || null; F.how = m.how; F.handed = m.fl & 1; F.passing = !!(m.fl & 2); F.scram = m.fl & 4 ? 1 : 0; F.path = m.fl & 8 ? 1 : 0; F.cutT = m.cu || 0; F.cutDir = m.cd || 0; F.hes = m.hes || null; F.t0 = m.t0 || 0; F.giveAt = m.ga || 0; F.gotAt = m.got || 0; F.wonAt = m.won == null ? null : F.pt - m.won; F.brokeAt = m.bro == null ? null : F.pt - m.bro; F.layAt = m.lay ? F.pt : null; F.ball = m.b ? { ...m.b, tgt: F.ents[m.b.tg] } : null;
    const who = id => id === undefined ? undefined : F.ents.find(e => e.p.id === id)?.p || P(id); if (m.r) F.res = { ...m.r, tgt: who(m.r.tgt), car: who(m.r.car), tack: who(m.r.tack), by: who(m.r.by) }; const t = m.msg && String(m.msg[0]).slice(0, 60); F.msg = t ? { t: t === 'Fumble! You got it back' ? this.fan ? 'Fumble! The offense got it back' : 'Fumble! They got it back' : t, big: +m.msg[1] || 0 } : null;
    if (m.dt) F.deadT = m.dt; if (m.s === 'kick' && m.K) { const v = F.wide(); F.K = { ...m.K, k: F.kicker?.p }; F.K.cam = clamp(m.K.ph === 1 && m.K.kind !== 'punt' ? 125 - v : m.K.cam, -5, 125 - v); } if (m.s === 'kick') this.saw = true; if (was !== 'dead' && m.s === 'dead') { this.saw = true; F.deadAt = F.t; if (m.how === 'td' && POL.prefs.motion) F.confetti(); else if (['tackle', 'sack'].includes(m.how) && F.carrier && POL.prefs.motion) { F.shake = 2; F.dust(F.carrier, 10); } }
    if (was !== m.s || sec !== Math.ceil(G.t)) Game.hud();
  },
  // A curve through four pictures (a and b, the one before and the one after), so nobody turns in corners. With nothing new yet, everybody keeps running for a moment.
  pose(a, b, k, dt, o, z, past = 0) {
    const mix = (x, y) => x + (y - x) * k, ok = (p, q, i) => p && q && p.p.length === q.p.length && q.c - p.c < .3 && Math.hypot(p.p[i * 2] - q.p[i * 2], p.p[i * 2 + 1] - q.p[i * 2 + 1]) < 150, k2 = k * k, k3 = k2 * k, coast = b || !['live', 'air'].includes(F.st) ? 0 : Math.min(past, .15);
    const curve = (i, j, x0, x1, s) => { const n = i * 2 + j, m0 = ok(o, a, i) ? (b.p[n] - o.p[n]) / 50 / (b.c - o.c) * s : x1 - x0, m1 = ok(b, z, i) ? (z.p[n] - a.p[n]) / 50 / (z.c - a.c) * s : x1 - x0; return (2 * k3 - 3 * k2 + 1) * x0 + (k3 - 2 * k2 + k) * m0 + (3 * k2 - 2 * k3) * x1 + (k3 - k2) * m1; };
    F.ents.forEach((e, i) => {
      const x0 = a.p[i * 2] / 50, y0 = a.p[i * 2 + 1] / 50, x1 = b ? b.p[i * 2] / 50 : x0, y1 = b ? b.p[i * 2 + 1] / 50 : y0, s = b ? b.c - a.c || .05 : 1, A = a.x?.[i] || {}, B = b?.x?.[i], jump = Math.hypot(x1 - x0, y1 - y0) > 3; if (b && !jump) { e.x = curve(i, 0, x0, x1, s); e.y = curve(i, 1, y0, y1, s); e.vx = (x1 - x0) / s; e.vy = (y1 - y0) / s; } else if (coast && !jump) { e.x = x0 + e.vx * coast; e.y = y0 + e.vy * coast; } else { e.x = x0; e.y = y0; e.vx *= .8; e.vy *= .8; }
      e.stun = A.s || 0; e.bite = A.b || 0; e.eng = A.e ? e : null; if (A.h) e.thr = A.h; const w = A.a, y = B?.a; e.an = w && MOVES[w.n] || w?.n === 'tuck' ? { ...w, t: y && y.n === w.n && y.t >= w.t ? mix(w.t, y.t) : w.t } : null;
    });
    if (F.ball && a.b && b?.b) for (const q of ['x', 'y', 'h', 't']) if (typeof a.b[q] === 'number' && typeof b.b[q] === 'number') F.ball[q] = mix(a.b[q], b.b[q]); if (F.st === 'kick' && F.K && b?.K && b.K.ph === a.K?.ph) for (const q of ['t', 'a', 'p']) F.K[q] = mix(a.K[q] || 0, b.K[q] || 0);
  },
  // ---- timeouts from the side without the ball ----
  askTO() { if (this.fan) return; const G = Game.G; if (!(G.to[this.seat] > 0)) return nope('No timeouts left.'); if (!this.joined) return nope('No live connection right now.'); this.emit({ k: 'to' }); this.flush(); this.askedTO = this.now(); Game.pre(); },
  stopClock() { // on the device with the ball: their timeout, if the clock is running
    const G = Game.G, o = 1 - this.seat; if (!this.wantTO || this.watching || this.over) return; if (!(G.to[o] > 0)) { this.wantTO = false; return; } const back = (F.st === 'pre' || Game.paid) && G.ro > 0; if (F.st === 'dead' || F.st === 'live' || F.st === 'air') return; this.wantTO = false; if (!back) { this.emit({ k: 'say', x: 'The clock is already stopped.' }); return; }
    G.to[o]--; tick(G, -G.ro); G.ro = 0; this.called(); if (Game.paid) Game.fourthCalls();
  },
  // A timeout changes the clock between plays, so the game is stored once more.
  stored() { setTimeout(() => { if (this.on && !this.watching && (F.st === 'pre' && !F.ret || F.st === 'idle' && Game.paid)) this.keep(); }, 0); },
  called() { this.stored(); const t = `${this.other()} calls a timeout. ${Game.G.to[1 - this.seat] || 'None'} left.`; SND.play('timeout'); toast(t); this.emit({ k: 'say', x: `Timeout. The clock stops. ${Game.G.to[1 - this.seat] || 'None'} left.` }); this.emit({ k: 'to', n: Game.G.to[1 - this.seat] }); this.flush(); Game.hud(); },

  // ==== the channel ====
  async connect() {
    if (this.ws || typeof WebSocket !== 'function' || !this.id) return; const id = this.id; this.ws = 1; let tok; try { tok = await Cloud.token(); } catch (e) { this.ws = null; return; } if (this.id !== id) { return; }
    const topic = 'realtime:live:' + id, ws = this.ws = new WebSocket(CLOUD_CONFIG.url.replace(/^http/, 'ws') + '/realtime/v1/websocket?apikey=' + encodeURIComponent(CLOUD_CONFIG.key) + '&vsn=1.0.0'); let ref = 1, seen = this.now(); const send = (event, payload, to = topic, join) => { if (ws.readyState === 1) ws.send(JSON.stringify({ topic: to, event, payload, ref: String(++ref), join_ref: join || '1' })); };
    this.say = p => send('broadcast', { type: 'broadcast', event: 'g', payload: p }); ws.onopen = () => { ws.send(JSON.stringify({ topic, event: 'phx_join', ref: '1', join_ref: '1', payload: { config: { private: true, broadcast: { ack: false, self: false }, presence: { enabled: false }, postgres_changes: [] }, access_token: tok } })); };
    const down = () => { clearInterval(beat); if (this.ws !== ws) return; this.ws = null; this.joined = false; this.tries = (this.tries || 0) + 1; setTimeout(() => { if (this.id === id && (this.info?.live || this.crowd.length)) this.connect(); }, Math.min(20000, 1000 * 2 ** this.tries)); };
    const beat = setInterval(async () => { if (this.ws !== ws || this.now() - seen > 60) { try { ws.close(); } catch (e) { } return down(); } send('heartbeat', {}, 'phoenix'); try { const t = await Cloud.token(); if (t !== tok) { tok = t; send('access_token', { access_token: t }); } } catch (e) { } }, 20000);
    ws.onmessage = e => {
      seen = this.now(); let d; try { d = JSON.parse(e.data); } catch (z) { return; } if (this.ws !== ws) return; if (d.event === 'phx_reply' && d.ref === '1') { if (d.payload?.status === 'ok') { this.joined = true; this.tries = 0; this.fe = null; this.beat = 0; } else { console.warn('Live channel', d.payload?.response); try { ws.close(); } catch (z) { } } return; }
      if (d.topic !== topic) return; if (d.event === 'broadcast') { try { this.heard(d.payload?.payload); } catch (z) { Safe.note(z); } } else if (d.event === 'phx_error' || d.event === 'phx_close') try { ws.close(); } catch (z) { }
    };
    setTimeout(() => { if (this.ws === ws && !this.joined) { try { ws.close(); } catch (z) { } down(); } }, 10000); ws.onclose = down; ws.onerror = () => { };
  },
  hang() { const w = this.ws; this.ws = null; this.joined = false; this.tries = 0; try { w?.close?.(); } catch (e) { } },
});

// ==== the game itself, when it is played online ====
const lvOldHalf = Game.halftime;
{ const old = F.update; F.update = function (dt) { if (LV.watching) return LV.play(dt); old.call(this, dt); if (LV.airs()) LV.film(dt); }; }
{ const old = SND.play; SND.play = function (k, x) { if (LV.airs() && LV_SND.has(k)) LV.emit({ k: 's', n: k, x: typeof x === 'number' ? x : undefined }); return old.call(this, k, x); }; }
for (const k of ['canMove', 'canGive', 'ready']) { const old = F[k]; F[k] = function () { return LV.watching ? false : old.call(this); }; }
for (const k of ['drawRoutes']) { const old = F[k]; F[k] = function (...a) { if (!LV.watching) return old.apply(this, a); }; }
{ const old = F.text; F.text = function (s, ...a) { if (LV.watching && /^TAP /.test(s)) return; return old.call(this, s, ...a); }; }
{ const old = F.confetti; F.confetti = function () { if (!LV.on) return old.call(this); const was = L.me; L.me = Game.G.poss ? Game.G.a : Game.G.h; try { old.call(this); } finally { L.me = was; } }; }
{ const old = F.replayCut; F.replayCut = function () { return LV.live ? null : old.call(this); }; }
{ const old = Game.keep; Game.keep = function () { return LV.on ? LV.keep() : old.call(this); }; }
{ const old = Game.leaving; Game.leaving = function (x) { if (!LV.on) return old.call(this, x); }; }
{ const old = Game.end; Game.end = function () { return LV.on ? LV.finish() : old.call(this); }; }
{ const old = Game.opp; Game.opp = function () { return LV.on && LV.live ? LV.watch() : old.call(this); }; }
{ const old = Game.oppStep; Game.oppStep = function () { const raw = LV.raw, n = this.G?.log.length; old.call(this); if (LV.on && !LV.live && LV.airs() && LV.raw === raw && this.G.log.length > n && !this.G.over) LV.keep(); }; } // the computer's plays reach a fan one by one
{ const old = Game.halftime; Game.halftime = function () { return LV.on && LV.live && this.G.poss !== this.mine ? LV.watch() : old.call(this); }; }
{ const old = Game.next; Game.next = function (...a) {
  const G = this.G; if (!LV.on || Tut.on) return old.apply(this, a); if (LV.watching || LV.over) return;
  if (LV.live) { if (G.toss && !G.over) { G.toss = 0; const w = G.poss = ri(0, 1); G.drive = { n: 0, y: G.yl, kr: 1 }; const t = `Overtime. ${tname(w ? G.a : G.h)} ${does(w ? G.a : G.h, 'win')} the toss and ${does(w ? G.a : G.h, 'take')} the ball.`; toast(t); LV.emit({ k: 'say', x: t }); } if (G.told?.length) LV.emit({ k: 'say', x: G.told.join('. ') }); } return old.apply(this, a);
}; }
{ const old = Game.clock; Game.clock = function (two) { const G = this.G; if (LV.live && LV.wantTO) { LV.wantTO = false; if (G.running && !two && !this.paid && G.to[1 - LV.seat] > 0) { G.to[1 - LV.seat]--; G.running = false; LV.called(); } } return old.call(this, two); }; }
{ const old = Game.theirTo; Game.theirTo = function () { return LV.live ? false : old.call(this); }; }
{ const old = Game.pre; Game.pre = function () { if (!LV.watching) return old.call(this); const G = this.G, ok = ['pre', 'dead', 'live', 'air'].includes(F.st) && !F.two && !F.ret && G.phase !== 'pat'; $('#pre').innerHTML = ok && !LV.fan ? this.toBtn(LV.now() - (LV.askedTO ?? -99) > 4) : ''; }; }
{ const old = Game.hud; Game.hud = function () { old.call(this); if (!LV.on || Tut.on || !this.G) return; const el = $('#sb'); el?.querySelectorAll?.('.lv-badge').forEach(x => x.remove()); const eyes = LV.crowd.length ? `${LV.crowd.length} watching` : '', n = [LV.fan ? LV.info.solo ? `Live: ${LV.other()} against the computer` : `Live: ${LV.other()} has the ball` : LV.live ? LV.watching ? `${LV.other()} has the ball` : `Live against ${LV.other()}` : '', eyes].filter(Boolean).join(' · '); if (n) el?.insertAdjacentHTML?.('beforeend', `<div class="lv-badge ${LV.watching ? 'theirs' : ''}"><i></i>${esc(n)}</div>`); }; }
{ const old = Game.tip; Game.tip = function (t) { if (LV.watching) return; LV.said = false; return old.call(this, t); }; }
{ const old = Game.act.timeout; Game.act.timeout = function () { if (LV.watching) return LV.askTO(); const n = Game.G.to[Game.mine]; old.call(this); if (LV.on && Game.G.to[Game.mine] < n) LV.stored(); }; }
{ const old = Game.act.quitgame; Game.act.quitgame = function () { if (!LV.on) return old.call(this); if (LV.fan) return LV.exit(); modal(`<h2>Leave this game?</h2><p>${LV.live ? `It is kept after every play, so you can come back to it. If you are gone for a minute, ${esc(LV.other())} can go on against the computer.` : 'It is kept after every play. ' + (LV.info.league ? 'Open it again any time before the week is simmed.' : 'Open it again any time.')}</p><div class="v2row">${polBtn('close', 'Keep playing', 'v2primary')}${polBtn('lvleave', 'Leave')}</div>`); }; }
{ const old = Game.act.simrest; Game.act.simrest = function () { if (!LV.live) return old.call(this); }; }
{ const old = Game.act.menu; Game.act.menu = function (...a) { old.apply(this, a); if (!LV.on) return; const d = $('#sheet .dlg'); if (LV.fan) d?.querySelector?.('[data-a=backs]')?.remove(); for (const e of d?.querySelectorAll?.(LV.live ? '[data-a=simrest],[data-a^=pollivesim],h3,[data-a=r23exexit],[data-a=saveNow]' : '[data-a=r23exexit],[data-a=saveNow]') || []) e.remove(); const q = d?.querySelector?.('[data-a=quitgame]'); if (q) q.textContent = LV.fan ? 'Stop watching' : 'Leave this game'; }; }
{ const old = ACT.r23exexit; ACT.r23exexit = () => LV.on ? Game.act.quitgame() : old(); const x = r23ExExit; r23ExExit = function () { return LV.on ? LV.exit() : x(); }; }
{ const old = ACT.pollivesim; ACT.pollivesim = k => { if (!LV.live) return old(k); }; }
if (typeof Safe !== 'undefined') { const old = Safe.watch; Safe.watch = function () { if (LV.on && (LV.watching || LV.over)) { this.quiet = 0; return; } return old.call(this); }; const f = Safe.fail; Safe.fail = function (e) { return LV.on ? LV.ended ? this.note(e) : LV.recover(e) : f.call(this, e); }; const r = Safe.repaint; Safe.repaint = function () { return LV.on ? LV.recover(new Error('The picture was lost')) : r.call(this); }; const m = Safe.mark; Safe.mark = function (g) { if (!LV.on) return m.call(this, g); }; }
// While watching, taps and keys on the field do nothing except calling a timeout.
addEventListener('pointerdown', e => { if (LV.watching && $('#modal').hidden && e.target.closest?.('#game') && !e.target.closest('button')) { e.stopPropagation(); SND.init(); } }, true);
addEventListener('keydown', e => { if (!LV.watching || !$('#modal').hidden || /^(INPUT|TEXTAREA)$/.test(e.target.tagName) || e.key === 'Escape' || e.key === 'Tab' || e.target.closest?.('button') && (e.key === 'Enter' || e.key === ' ')) return; if (r23Key(e.key) === 't' && !e.repeat) LV.askTO(); e.stopPropagation(); if ([' ', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.key)) e.preventDefault(); }, true);
setInterval(() => { try { LV.tick(); } catch (e) { LV.on ? Safe.fail(e) : Safe.note(e); } }, 500); setInterval(() => LV.flush(), 240);
document.addEventListener('visibilitychange', () => { if (document.hidden || !LV.id) return; if (LV.flash) { document.title = LV.flash; LV.flash = ''; } LV.hid = null; LV.get(); });

// ==== league games ====
const olSlot = (g, x = L) => `${x.year}-${x.phase === 'post' ? 'p' + x.round : 'w' + (x.phase === 'pre' ? 1 : x.week)}-${g.h}-${g.a}`, olWeek = () => (L.phase === 'pre' ? L.sched?.[1] : L.phase === 'reg' ? L.sched?.[L.week] : L.phase === 'post' ? L.bracket : null) || [];
const olMine = () => olWeek().find(g => (g.h === OL.tid || g.a === OL.tid) && g.h !== g.a && g.hs === undefined), olRes = g => g && L.olres?.[olSlot(g)], olLive = g => g && OL.info.games?.find(x => x.slot === olSlot(g));
// Anything in a result that is not a number, a known team or a known player is dropped.
function olCheckResult(m) {
  const g = olWeek().find(g => g.h === m.a && g.a === m.b && olSlot(g) === m.give?.[0] && g.hs === undefined), r = m.get, num = (v, a, b) => typeof v === 'number' && v >= a && v <= b; if (!g || !r || L.olres?.[m.give[0]]) return null;
  if (!Array.isArray(r.sc) || r.sc.length !== 2 || !r.sc.every(v => Number.isInteger(v) && num(v, 0, 200)) || !Number.isInteger(r.q) || !num(r.q, 4, 30) || L.phase === 'post' && r.sc[0] === r.sc[1]) return null;
  const nums = (o, keys) => Object.fromEntries(Object.entries(o || {}).filter(([k, v]) => (keys || /^[a-z0-9]{1,6}$/i).test(k) && num(v, -500, 5000))), box = {}; for (const id in r.box || {}) if ([g.h, g.a].includes(P(id)?.tid)) box[id] = nums(r.box[id]);
  return { h: g.h, a: g.a, sc: r.sc, q: r.q, line: [0, 1].map(i => (Array.isArray(r.line?.[i]) ? r.line[i] : []).slice(0, 5).map(v => num(v, 0, 200) ? v : 0)), tot: [0, 1].map(i => ({ n: 0, p: 0, r: 0, sk: 0, to: 0, ...nums(r.tot?.[i]) })), box, hurt: (Array.isArray(r.hurt) ? r.hurt : []).slice(0, 30).filter(x => Array.isArray(x) && [g.h, g.a].includes(P(x[0])?.tid) && INJ[x[1]] && Number.isInteger(x[2]) && num(x[2], 1, 40)) };
}
function olTakeResult(m) {
  const r = olCheckResult(m); if (!r) return false; const { hurt, ...x } = r; (L.olres ||= {})[m.give[0]] = x; for (const [id, n, w] of hurt) { const p = P(id); p.inj = { n: INJ[n][0], w, t: w, r: 1, fresh: 1 }; p.sore = 0; p.hi = [[L.year, n, w], ...(p.hi || [])].slice(0, 4); }
  const [A, B] = r.sc[0] >= r.sc[1] ? [0, 1] : [1, 0], t = i => tname(i ? r.a : r.h), id = i => i ? r.a : r.h; news(r.sc[0] === r.sc[1] ? `${t(0)} and ${t(1)} played to a ${r.sc[0]}-${r.sc[1]} tie.` : `${t(A)} beat ${t(B)} ${r.sc[A]}-${r.sc[B]}${r.q > 4 ? ' in overtime' : ''}. ${[r.h, r.a].map(i => OL.who(i)?.name).filter(Boolean).join(' and ')} played it.`, { big: 1 }); return true;
}
{ const old = olApply; olApply = function (m) {
  if (m.kind === 'result') return olDice(m.id, () => olAs(L.nobody, () => olTakeResult(m)));
  if (m.kind === 'rules') { const { q, diff } = m.get || {}; if ([120, 180, 240, 300].includes(q)) L.set.q = q; if (DIFF[diff]) L.diff = diff; return true; } return old(m);
}; }
// A result goes through the same books as a simulated game when the week is simmed.
const olBook = r => { const G = newGame(r.h, r.a, { po: L.phase === 'post' }), { h, a, ...x } = r; return Object.assign(G, JSON.parse(JSON.stringify(x)), { over: true, sum: [], log: [], my: -1, lv: 0 }); };
function olFinishLive(slot, raw) { // a game that was started and not finished: the computer plays it out from where it stands
  const g = olWeek().find(g => olSlot(g) === slot && g.hs === undefined); if (!g || L.olres?.[slot]) return; const v = JSON.parse(raw); if (v.h !== g.h || v.a !== g.a) return; const { hurt, ...G } = v; G.ex = [0, 0]; G.st5 = [0, 0]; G.my = -1; G.lv = 0; G.played = false; G.on = 0; G.pend = 0; G.po = L.phase === 'post'; G.spp = 11; G.toss = 0; G.tm = v.tm.map((s, i) => { const n = side(i ? v.a : v.h); Object.assign(n.tr, s.tr); n.adv = 0; return n; }); simOut(G);
  const list = Object.entries(hurt || {}).filter(([, x]) => x[0]?.n).map(([id, x]) => [+id, INJ.findIndex(j => j[0] === x[0].n), x[0].w]); olDice(1, () => olTakeResult({ a: g.h, b: g.a, give: [slot], get: JSON.parse(JSON.stringify({ sc: G.sc, line: G.line, q: G.q, tot: G.tot, box: G.box, hurt: list }, trim)) }));
}
olBookPlayed = () => { if (L.olres && L.phase !== 'off') for (const g of olWeek()) { const r = g.hs === undefined && L.olres[olSlot(g)]; if (r) bookResult(g, olBook(r)); } delete L.olres; };
{ const old = OL.sim; OL.sim = async function (k) { this.unfinished = null; if (!this.busy && this.info?.boss && this.info.games?.some(g => g.status === 'live')) try { const a = await this.rpc('league_live', { p_id: this.id }); this.unfinished = []; for (const x of a) this.unfinished.push([x.slot, await Cloud.unpack(x.state)]); } catch (e) { return nope(olWhy(e)); } try { return await old.call(this, k); } finally { this.unfinished = null; } }; }
{ const old = olSim; olSim = async function (...a) { for (const [slot, raw] of OL.unfinished || []) try { olAs(L.nobody, () => olFinishLive(slot, raw)); } catch (e) { console.warn('Live game', slot, e.message); } return old(...a); }; }
{ const old = OL.tell; OL.tell = function (d) { const t = old.call(this, d); if (t || !d.was) return t; const g = olMine(), now = olLive(g), was = d.was.games?.find(x => x.slot === now?.slot); if (!g || !now || now.status !== 'open') return ''; const o = g.h === this.tid ? 1 : 0; return now.here[o] && !was?.here[o] ? `${this.who(o ? g.a : g.h)?.name || 'Your opponent'} is ready to play you.` : ''; }; }
const olBrief = x => x.brief?.sc ? `${+x.brief.sc[0] || 0}-${+x.brief.sc[1] || 0} ${x.brief.q > 4 ? 'in overtime' : `in the ${['', '1st', '2nd', '3rd', '4th'][x.brief.q] || ''} quarter`} (home team first).` : '';
// ==== exhibitions between two people ====
const lvUI = () => olUI(), LV_SRC = [['nfl', 'NFL rosters'], ['fiction', 'Fictional players']];
async function lvMine() { const u = olUI(); if (!Cloud.signedIn()) return; try { const a = await OL.rpc('live_mine'); if (UI.ol !== u) return; u.games = a; u.err = ''; } catch (e) { if (UI.ol !== u) return; u.err = olWhy(e); } if (!L && !LV.id && UI.step === 'online' && u.page === 'ex') titleScreen(); }
function lvPages(u) {
  const back = polBtn('olback', 'Back'), S = (t, s, b, f) => v2Shell(t, s, b, f, 'ONLINE EXHIBITION') + olBusy();
  if (u.page === 'exnew') return S('Host a game', 'You get a code. Your friend joins with it on their own device.', `<div class="ol-form">${olField('ol-who', 'Your name', u.who, 'maxlength="30"')}</div>` + polPanel('Rules', cxRow('Players', '', LV_SRC.map(([k, n]) => polBtn(`lvset|src|${k}`, n, u.src === k ? 'selected' : '')).join('')) + cxRow('Your side', '', [[1, 'Home'], [0, 'Away']].map(([k, n]) => polBtn(`lvset|home|${k}`, n, u.home === k ? 'selected' : '')).join('')) + cxRow('Quarter length', '', [120, 180, 240, 300].map(q => polBtn(`lvset|q|${q}`, q / 60 + ' min', u.q === q ? 'selected' : '')).join('')) + cxRow('Difficulty', 'How good both defenses are.', DIFF.map((d, i) => polBtn(`lvset|diff|${i}`, d.n, u.diff === i ? 'selected' : '')).join(''))) + polPanel('Your team', olGrid({ names: 'nfl' }, u.tid)), back + polBtn('lvhost', 'Get a code', 'v2primary'));
  if (u.page === 'excode') return S('Join a game', 'Ask your friend for the code.', `<div class="ol-form">${olField('ol-code', 'Game code', u.code, 'maxlength="12" autocapitalize="characters" spellcheck="false"')}</div>`, back + polBtn('lvfind', 'Find game', 'v2primary'));
  if (u.page === 'expick') return S(`Play ${esc(u.peek.name)}`, `${u.peek.meta.src === 'fiction' ? 'Fictional players' : 'NFL rosters'} · ${(+u.peek.meta.q || 180) / 60} minute quarters · ${esc(DIFF[u.peek.meta.diff]?.n || '')}`, `<div class="ol-form">${olField('ol-who', 'Your name', u.who, 'maxlength="30"')}</div>` + polPanel('Pick your team', olGrid({ names: 'nfl' }, u.tid, [{ tid: u.peek.meta.mine, name: u.peek.name }])), back + polBtn('lvjoin', 'Join', 'v2primary'));
  const a = (u.games || []).filter(g => g.status === 'live' || g.names[1 - g.seat] || g.code), t = i => esc(TEAM_SETS.nfl[i]?.[1] || '');
  return S('Online exhibition', 'One live game against a friend, each on your own device.', (u.err ? `<p class="cld-err">${esc(u.err)}</p>` : '') + polPanel('How it works', '<p>One of you hosts and shares the code. You play when your team has the ball and watch live when your friend has it.</p>') + (a.length ? polPanel('Your open games', a.map(g => `<div class="ol-person"><span><b>${t(g.meta.mine)}${g.meta.guest != null ? ' and ' + t(g.meta.guest) : ''}</b><small>${esc(g.names[1 - g.seat] || 'Nobody has joined yet')} · ${g.status === 'live' ? olBrief(g) : 'Code ' + esc(g.code)}</small></span>${polBtn('lvopen|' + esc(g.id), 'Open', 'v2primary')}${polBtn('lvdrop|' + esc(g.id), 'Remove')}</div>`).join('')) : ''), back + polBtn('lvgo|excode', 'Join with a code') + polBtn('lvgo|exnew', 'Host a game', 'v2primary'));
}
// Waiting for the other one. The game starts by itself when both are here.
function lvLobby() {
  const i = LV.info, ex = i && !i.league, row = s => { const you = s === i.seat, tid = i.league ? s ? i.a : i.h : s === i.maker ? i.meta.mine : i.meta.guest, t = tid == null ? null : i.league && OL.open() ? T(tid) : exTeam(exMetaOf(i), tid), ok = you || LV.here(); return `<div class="ol-person">${t ? helmet(t, 44) : ''}<span><b>${esc(i.names[s] || 'Waiting for somebody to join')}${you ? ' (you)' : ''}</b><small>${t ? esc(t.city === t.name ? t.city : t.city + ' ' + t.name) : ''}${t ? ' · ' : ''}${s ? 'Away' : 'Home'}</small></span><b class="lv-dot ${ok ? 'on' : ''}">${ok ? 'Here' : i.names[s] ? 'Not here yet' : ''}</b></div>`; }, both = i && i.other && LV.here(), solo = i && !i.live;
  return v2Shell(both || solo ? 'Starting the game…' : 'Waiting', '', (LV.err ? `<p class="cld-err">${esc(LV.err)}</p>` : '') + (!i ? '<p class="v2muted">One moment…</p>' : (ex && !i.other && !i.meta.tour ? polPanel('Your game code', `<p><b class="ol-code">${esc(i.code)}</b></p><p>Your friend chooses Exhibition, Online, Join with a code.</p><div class="v2row">${polBtn('lvcopy', 'Copy code', 'v2primary')}</div>`) : '') + (solo ? '' : polPanel('Players', row(1) + row(0)) + (both ? '' : `<p class="v2muted">Leave this page open. The game starts by itself when you are both here.</p>`))), polBtn('lvleave', 'Leave'), ex ? 'ONLINE EXHIBITION' : 'LIVE GAME');
}
function lvPaint(top) { if (!LV.id || LV.on) return; const h = lvLobby(); if (!top && LV.drawn === h && $('.lv-dot, .v2muted')) return; LV.drawn = h; theme(); Menus.keepFocus(() => { $('#app').innerHTML = h; }); if (top) window.scrollTo?.(0, 0); }
{ const old = render; render = () => LV.id && !LV.on ? lvPaint(1) : old(); }
{ const old = titleScreen; titleScreen = function () { if (LV.id && !LV.on) return lvPaint(1); if (!L && UI.step === 'olask') { theme(); $('#app').innerHTML = lvAsk(); return; } return old(); }; }
{ const old = olDraw; olDraw = function (t) { if (LV.id) return LV.on ? undefined : lvPaint(); return old(t); }; }
{ const old = olPages; olPages = function () { const u = olUI(); if (/^ex/.test(u.page)) return Cloud.signedIn() ? lvPages(u) : v2Shell('Online exhibition', 'One live game against a friend, each on your own device.', polPanel('Sign in first', '<p>An online game needs an account, so your friend can find it from their own device.</p><div class="v2row">' + polBtn('cldform|', 'Sign in', 'v2primary') + polBtn('cldform|up', 'Create account') + '</div>'), polBtn('olback', 'Back'), 'ONLINE EXHIBITION'); if (u.page === 'list' && !u.list && !u.err && Cloud.signedIn() && !u.asked) { u.asked = 1; OL.list(); } return old(); }; }

// ==== Single or Online ====
function lvAsk() {
  const k = UI.olAsk, ex = k === 'exhibition', m = V2MODES.find(m => m.id === k), card = (a, t, d, art) => `<button class="v2modecard c273-choice c302-mode" data-a="${a}" style="--accent:${m.color}">${art}<div class="v2modecopy"><h2>${t}</h2><p>${d}</p></div></button>`;
  const art = `<div class="v2art" style="--art:#2f6b70;--art2:#f0d49b"><div class="v2field"></div><div class="v2icon">${helmet({ c1: '#2f6b70', c2: '#f0d49b' }, 90)}${helmet({ c1: '#b55936', c2: '#f6d3a7' }, 90)}</div><span class="v2artword">ONLINE</span></div>`;
  return v2Shell(m.title, 'Single or online?', '<div class="v2modegrid c302-modes">' + card('lvsingle', 'Single', ex ? 'Against the computer, or two players on this device' : 'Your own franchise on this device', v2ModeArt(m)) + card('lvonline', 'Online', ex ? 'One game or a tournament with friends, each on your own device' : 'One league with your friends, everybody runs a team', art) + '</div>', polBtn('lvhub', 'Back'));
}
if (OL.on()) {
  const old = ACT.v2mode; ACT.v2mode = (k, how) => { if (how === 'single' || L || !(k === 'exhibition' && ['nfl', 'college'].includes(UI.c271League) || k === 'franchise' && UI.c271League === 'nfl')) return old(k); UI.olAsk = k; UI.step = 'olask'; UI.modePick = null; closeModal(); titleScreen(); window.scrollTo?.(0, 0); };
  const today = ACT.tt303today; ACT.tt303today = (...a) => { const ask = ACT.v2mode; ACT.v2mode = k => ask(k, 'single'); try { return today(...a); } finally { ACT.v2mode = ask; } };
}
{ const old = Menus.back; Menus.back = function () {
  if ($('#modal').hidden && $('#game').hidden && LV.id) { ACT.lvleave(); return true; } if ($('#modal').hidden && !L && UI.step === 'olask') { ACT.lvhub(); return true; } return old.call(this);
}; }
Object.assign(ACT, {
  lvsingle() { const k = UI.olAsk; if (k !== 'exhibition') UI.step = ''; ACT.v2mode(k, 'single'); }, lvonline() { if (UI.olAsk !== 'exhibition') return ACT.online(); UI.step = 'online'; UI.ol = { page: 'ex' }; titleScreen(); window.scrollTo?.(0, 0); lvMine(); }, lvhub() { ACT.v2hub(); },
  lvgo(p) { UI.ol = { page: p, who: Cloud.who()?.name || '', src: 'nfl', q: 180, diff: 1, home: 1, tid: R23.opts.favorite >= 0 ? R23.opts.favorite : 18, games: olUI().games }; titleScreen(); window.scrollTo?.(0, 0); },
  lvset(k, v) { const u = olKeep(); if (!['src', 'q', 'diff', 'home'].includes(k)) return; u[k] = k === 'src' ? v : +v; const y = $('.v2body')?.scrollTop, w = window.scrollY; titleScreen(); const b = $('.v2body'); if (b) b.scrollTop = y || 0; window.scrollTo?.(0, w || 0); },
  async lvhost() { const u = olKeep(); if (OL.busy) return; if (!u.who?.trim()) return nope('Enter your name.'); const id = crypto.randomUUID(), body = { p_id: id, p_who: u.who.trim(), p_seat: u.home ? 0 : 1, p_meta: { src: u.src, q: u.q, diff: u.diff, mine: u.tid, build: R23.version } }; OL.busy = 'Setting up the game…'; titleScreen(); try { await OL.rpc('live_host', body).catch(e => { if (!e.offline) throw e; return OL.rpc('live_host', body); }); OL.busy = ''; LV.open(id); } catch (e) { OL.busy = ''; titleScreen(); nope(olWhy(e)); } },
  async lvfind() { const u = olKeep(); if (!u.code?.trim()) return nope('Enter the game code.'); try { const d = await OL.rpc('live_peek', { p_code: u.code.trim() }); if (UI.ol !== u || u.page !== 'excode') return; if (!d) return nope('No open game has that code.'); if (d.in) return LV.open(d.id); if (d.full) return nope('Somebody else already joined that game.'); if (Cloud.tooNew({ meta: { build: d.meta?.build } })) return nope('Your friend has a newer version of the game. Reload this page.'); Object.assign(u, { page: 'expick', peek: d, tid: u.tid === d.meta.mine ? (u.tid + 1) % 32 : u.tid }); titleScreen(); window.scrollTo?.(0, 0); } catch (e) { nope(olWhy(e)); } },
  async lvjoin() { const u = olKeep(); if (OL.busy) return; if (!u.who?.trim()) return nope('Enter your name.'); try { const r = await OL.rpc('live_join', { p_code: u.code.trim(), p_who: u.who.trim(), p_tid: u.tid }); LV.open(r.id); } catch (e) { nope(olWhy(e)); } },
  lvopen(id) { LV.open(id); }, async lvdrop(id) { try { await OL.rpc('live_leave', { p_id: id }); } catch (e) { if (e.message !== 'game_gone') return nope(olWhy(e)); } lvMine(); },
  async lvcopy() { const c = LV.info?.code; try { await navigator.clipboard.writeText(c); toast('Code copied.'); } catch (e) { toast('The code is ' + c); } },
  lvleave() { LV.exit(); },
  async lvalone() { const id = LV.id; if (!LV.watching) return; try { const r = await OL.rpc('live_alone', { p_id: id }); if (LV.id !== id) return; if (!r.ok) { await LV.get(); return toast(`${LV.other()} is back.`); } LV.hang(); LV.live = false; F.always = false; LV.info.live = LV.info.other = false; LV.halfOn = 0; LV.err = ''; if (LV.inbox) { LV.seq = LV.inbox.seq; LV.raw = LV.inbox.raw; LV.inbox = null; } LV.put(lvLoad(LV.raw)); LV.info.names[1 - LV.seat] = ''; toast('The computer takes over.'); LV.drive(1); } catch (e) { nope(olWhy(e)); } },
  // league games
  async lvplay() { const g = olMine(); if (!g || OL.busy || LV.id) return; if (olRes(g)) return nope('That game is already played.'); if (olOverNow() && olLive(g)?.status !== 'live') { ACT.oltab('team'); return nope(overT(olOverNow())); } SND.init(); const slot0 = olSlot(g); let id = ''; const ok = await OL.act('Opening the game…', async () => { const now = olMine(); if (!now || olSlot(now) !== slot0 || olRes(now)) { nope('The league moved on. Look at your next game again.'); return false; } const r = await OL.rpc('live_open', { p_id: crypto.randomUUID(), p_league: OL.id, p_rev: OL.info.rev, p_slot: slot0, p_home: now.h, p_away: now.a }); id = r.id || ''; return r; }); if (ok && id) LV.open(id); },
  async lvrule(k, v) { if (!OL.info?.boss || !['q', 'diff'].includes(k)) return; await OL.act('Changing the rules…', () => OL.rpc('league_rules', { p_id: OL.id, p_q: k === 'q' ? +v : L.set.q, p_diff: k === 'diff' ? +v : L.diff, p_rev: OL.info.rev })); },
});
{ const old = ACT.olback; ACT.olback = function () { if (OL.busy) return; const u = olUI(); if (u.page === 'ex' || /^ex/.test(u.page) && !Cloud.signedIn()) { UI.ol = null; return ACT.v2hub(); } if (u.page === 'expick') { u.page = 'excode'; return titleScreen(); } if (/^ex/.test(u.page)) { UI.ol = { page: 'ex', games: u.games }; titleScreen(); return lvMine(); } if (u.page === 'list' || !Cloud.signedIn()) { UI.ol = null; if (!UI.c271League) return ACT.v2hub(); UI.olAsk = 'franchise'; UI.step = 'olask'; return titleScreen(); } return old(); }; }
{ const old = ACT.olsim; ACT.olsim = function (k) { const n = OL.open() && OL.info.games?.filter(g => g.status === 'live' && g.here.some(Boolean)).length; if (!n || L.phase === 'off' || OL.busy) return old(k); modal(`<h2>${n === 1 ? 'A game is' : n + ' games are'} being played right now</h2><p>Simming now ends ${n === 1 ? 'it' : 'them'}: the computer plays out the rest.</p><div class="v2row">${polBtn('close', 'Wait', 'v2primary')}${polBtn('olsimgo|' + k, 'Sim anyway')}</div>`); }; }
document.addEventListener('keydown', e => { if (e.key === 'Enter' && !L && !LV.id && UI.step === 'online' && ['ol-code', 'ol-who'].includes(e.target.id)) { const f = { excode: 'lvfind', exnew: 'lvhost', expick: 'lvjoin' }[olUI().page]; if (f) { e.preventDefault(); ACT[f](); } } });
{ const old = olWhy; olWhy = e => ({ game_gone: 'That game is not open any more.', game_full: 'Somebody else already joined that game.', game_limit: 'You have five open games. Finish or remove one first.', seat_taken: 'The other side went on without you.', bad_game: 'That game cannot be played.', bad_rules: 'Those rules are not possible.' })[e.message] || (e.message === 'bad_code' && /^ex/.test(UI.ol?.page || '') ? 'No open game has that code.' : old(e)); }
// A reload comes back to the game that was open, through its league when it has one.
if (OL.on()) { let was = ''; try { was = sessionStorage.getItem(LV.HERE); } catch (e) { } const lg = OL.busy; if (was && Cloud.signedIn()) { if (lg) { const wait = setInterval(() => { if (OL.busy) return; clearInterval(wait); if (OL.open()) LV.open(was.replace('fan:', ''), /^fan:/.test(was)); }, 60); } else if (!L && !/^fan:/.test(was)) { UI.step = 'online'; UI.ol = { page: 'ex' }; LV.open(was); } } }
