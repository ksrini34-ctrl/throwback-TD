// What you see while somebody else has the ball in an online game, for the other player and for people from the league who only watch.
// The pictures themselves come from js/live.js. This adds names on the field, a line with the drive under the score, replays while the
// next play is being picked, and the way in for people who are not in the game. Loads after js/olhome.js, js/halftime.js and js/kickcam.js.
const LV_SLOW = .6, LV_BIG = 20;
Object.assign(LV, {
  tape: null, last: null, re: null,
  // ==== replays: the pictures of the last play once more, slower ====
  done() { const t = this.tape?.f.at(-1)?.s === 'dead' ? this.tape : this.last; return t && t.f.length > 12 && t.f.some(m => m.s === 'dead') ? t : null; }, // the last play that is over
  between() { return this.watching && !this.over && !Game.G.ht && !Game.G.over && ['pre', 'idle'].includes(F.st) && $('#modal').hidden; },
  canAgain() { return !this.re && this.between() && !$('#panel .drive') && !!this.done(); },
  isBig(t) { const m = t.f.findLast(m => m.r), r = m?.r || {}; return t.f.some(m => ['td', 'sack', 'int'].includes(m.how)) || r.k === 'fum' || !!r.loose || ['run', 'pass', 'ret'].includes(r.k) && (r.y || 0) >= LV_BIG; },
  again(auto) {
    const t = this.done(); if (!this.canAgain() || auto && (t.seen || !POL.prefs.motion || ['off', 'manual'].includes(R23.opts.replay) || !this.isBig(t))) return; t.seen = 1;
    const snap = Math.max(0, t.f.findIndex(m => m.s !== 'pre') - 1), over = t.f.find(m => m.s === 'dead').c, f = t.f.slice(snap).filter(m => m.c > over - 8 && m.c < over + 1.2); if (f.length < 8) return;
    this.re = { f, i: -1, c: f[0].c, set: F.ents.length ? this.tape?.set : null, now: this.cur }; this.lined = ''; this.lineUp({ ...t.set, d: null, l: '' }); F.rp = { watch: 1 }; F.cam = F.camGoal(F.los - 1); F.camV = 0; F.ghosts = []; this.tips(); Game.hud();
  },
  backLive() { // to where the game is now
    const R = this.re; if (!R) return; this.re = null; F.rp = null; this.lined = ''; this.head = null; this.cur = this.before = null; F.ents = []; F.st = 'idle'; F.parts = []; F.shake = 0;
    if (R.set) { this.lineUp(R.set); if (R.now) { this.cur = R.now; this.frameNow(R.now, R.now.s); } } this.tape && (this.tape.ents = F.ents); this.saw = false; Game.hud(); this.tips();
  },
  rerun(dt) {
    const R = this.re, q = this.q, at = this.now() - (this.off ?? 0) - this.LATE;
    while (q.length && q[0].c <= at) { // the game goes on behind it: the next snap ends the replay
      const m = q[0]; if (m.k === 'set') { this.last = this.done() || this.last; this.tape = { set: m, f: [] }; R.set = m; R.now = null; } else if (m.k === 'f' && ['pre', 'idle'].includes(m.s)) { R.now = m; this.roll(m); } else if (m.k === 'say') toast(String(m.x).slice(0, 160)); else if (m.k !== 's') return this.backLive(); q.shift();
    }
    dt *= LV_SLOW; F.t += dt; F.pt = (F.pt || 0) + dt; F.shake = 0; F.parts = F.parts.filter(p => (p.l -= dt) > 0); for (const p of F.parts) { p.x += p.vx * dt; p.y += p.vy * dt; p.vy += (p.g || 0) * dt; } R.c += dt;
    while (R.f[R.i + 1]?.c <= R.c) { const m = R.f[++R.i], was = F.st; this.frameNow({ ...m, t: undefined }, was); F.msg = null; } const a = R.f[R.i], b = R.f[R.i + 1]; if (!b) return this.backLive();
    this.pose(a, b, clamp((R.c - a.c) / (b.c - a.c || 1), 0, 1), dt, R.f[R.i - 1], R.f[R.i + 2]); F.pan(dt);
  },
  roll(m) { const t = this.tape; if (!t) return; if (m.s === 'pre' && t.f.at(-1)?.s === 'pre') t.f[t.f.length - 1] = m; else if (t.f.length < 900) t.f.push(m); },
  // ==== names on the field ====
  names() {
    const g = F.g, st = F.st, c = F.carrier, up = (e, t, col = '#ffffff') => F.text(t, clamp(F.sx(e.x), 40, F.VW - 40), F.sy(e.y) - 36, col, 15), under = (e, t, col) => F.text(t, clamp(F.sx(e.x), 40, F.VW - 40), F.sy(e.y) + 14, col, 15), ln = e => e.p.rand ? '' : e.p.ln, D = this.fan ? '#bfe3ff' : '#ffe14d';
    const near = (x, y, far) => { const d = e => Math.hypot(e.x - x, e.y - y), a = F.def.filter(e => !e.p.rand && !(e.stun > .45)).sort((a, b) => d(a) - d(b))[0], w = this.chase; if (!a || d(a) > far) return null; return this.chase = w && F.def.includes(w) && !(w.stun > .45) && d(w) < d(a) + 1.2 ? w : a; }; // the same man as long as he is about as close
    if (!F.ents.length || st === 'kick' || POL.prefs.names === false || POL.prefs.names === 0) return;
    if (st === 'pre' && !F.ret) for (const e of F.def.filter(e => !e.p.rand && !['DL', 'NT', 'DE', 'DT'].includes(e.r) && e.p.pos !== 'DL' && stars(e.p) >= 4).sort((a, b) => raw(b.p) - raw(a.p)).slice(0, 3)) under(e, ln(e), D);
    if (st === 'air' && F.ball) { const e = F.ball.tgt, d = near(F.ball.tx, F.ball.ty, 6); if (e) up(e, ln(e)); if (d) under(d, ln(d), D); }
    if (st === 'live' && c && !c.sd) { up(c, ln(c)); const d = c === F.qb && F.passing && !F.scram ? null : near(c.x, c.y, 7); if (d) under(d, ln(d), D); }
    if (st === 'live' && c?.sd) up(c, ln(c), D);
    if (st === 'dead') { const r = F.res || {}, p = F.how === 'int' || F.how === 'inc' ? r.by : F.how === 'td' ? null : r.tack, e = p && F.ents.find(e => e.p.id === p.id), what = { sack: 'sack', int: 'interception', inc: 'breaks it up' }[F.how] || 'tackle'; if (e && !p.rand) under(e, `${p.ln}, ${what}`.replace(', breaks', ' breaks'), D); if (F.how === 'td' && c) up(c, ln(c)); }
  },
  // ==== the line under the score ====
  bar() {
    const G = Game.G, D = G.drive || {}, l = G.log.at(-1), T2 = [G.h, G.a], n = Math.round(G.yl - (D.y ?? G.yl)), who = this.fan ? this.info.solo ? `${this.other()} against the computer` : `${this.info.names[1]} at ${this.info.names[0]}` : `${this.other()} has the ball`, pat = G.phase === 'pat', crowd = this.crowd.length || this.fan && this.info.crowd > 1 && this.info.crowd || 0;
    const good = /sack|pick|intercept|fumble|strip|punt|miss|downs|stop|No good|fail|breaks up|Safety|incomplete/i.test(l?.x || ''), qb = G.tm[G.poss].lu?.QB?.[0], s = qb && G.box[qb.id], line = s?.pa ? `${nm(qb)} ${s.pc || 0}/${s.pa}, ${s.py || 0} yards` : '';
    return `<div class="lv-bar ${this.fan ? 'fan' : ''}"><span class="lvw"><i></i>${esc(who)}${crowd ? `<em>${crowd} watching</em>` : ''}</span><span class="lvs ${this.fan ? '' : good ? 'good' : l?.big ? 'bad' : ''}">${this.re ? 'Replay. Tap the field to skip it.' : esc(l?.x || '')}</span>${D.n && !pat ? `<span class="drv">${esc(T(T2[G.poss]).ab)} drive: ${D.n} play${D.n === 1 ? '' : 's'}, ${n} yard${Math.abs(n) === 1 ? '' : 's'}</span>` : ''}${line ? `<span class="qb">${esc(line)}</span>` : ''}</div>`;
  },
  // ==== after every new state ====
  tv() {
    if (!this.watching || !this.on) return; const G = Game.G; $('#game').classList.toggle('lvfan', this.fan); if (G.over) return;
    if (this.fan && this.info.solo && !G.ht && G.poss !== this.holder()) { // the computer has the ball: the drive page the player sees, without the buttons
      const was = Game.mine, side = this.holder(); Game.mine = side; Game.lg = G.log.slice(-3); Game.paused = false; try { Game.oppDraw(); } finally { Game.mine = was; } const p = $('#panel .drive'); if (!p) return; p.querySelectorAll('.row .row button').forEach(b => b.remove());
      p.querySelectorAll('.tdm span').forEach(e => { const t = e.firstChild; if (t?.nodeType === 3) t.data = t.data.replace('Their best', T(side ? G.h : G.a).ab).replace('Your best', T(side ? G.a : G.h).ab); }); const x = p.querySelector('.lastp'); if (x?.textContent === 'Your defense takes the field') x.textContent = 'The computer has the ball'; if (G.pend) p.querySelector('.ds .flag')?.remove(); Game.pre(); return;
    }
    this.again(1);
  },
});
{ const old = LV.open; LV.open = function (...a) { if (!this.id) { this.tape = this.last = this.re = this.chase = null; this.lined = ''; } return old.apply(this, a); }; }
{ const old = LV.exit; LV.exit = function () { this.re = this.tape = this.last = null; F.rp = null; $('#game').classList.remove('lvfan'); return old.call(this); }; }
{ const old = LV.recover; LV.recover = function (e) { this.re = this.tape = this.last = null; this.lined = ''; return old.call(this, e); }; }
{ const old = LV.put; LV.put = function (G) { if (this.re) this.backLive(); return old.call(this, G); }; }
{ const old = LV.play; LV.play = function (dt) { return this.re ? this.rerun(dt) : old.call(this, dt); }; }
{ const old = LV.show; LV.show = function (m) { old.call(this, m); if (!this.on || !this.watching) return; if (m.k === 'set' && F.ents !== this.tape?.ents) { this.last = this.done(); this.tape = { set: m, f: [], ents: F.ents }; Game.pre(); } else if (m.k === 'f' && this.cur === m) this.roll(m); }; }
{ const old = LV.half; LV.half = function () { const had = this.halfOn; old.call(this); if (this.fan && this.halfOn && !had && $('#panel .drive.hta')) { Half.tab = 'st'; Half.draw(); $('#panel .drive.hta').querySelectorAll('h4').forEach(e => { if (!e.children.length) e.textContent = e.textContent.replace(/, (your|their) best/i, ''); }); } this.tv(); }; }
// Good news for a defense is good news on this screen too.
{ const old = LV.frameNow; LV.frameNow = function (m, was) { old.call(this, m, was); const t = F.msg; if (!t || !t.big) return; t.big = this.fan ? Math.abs(t.big) : -t.big; if (!this.fan) t.t = t.t.replace('Defense ball', 'Your ball'); }; }
{ const old = F.weather; F.weather = function (...a) { if (LV.watching && LV.on) LV.names(); return old.apply(this, a); }; }
{ const old = Game.pre; Game.pre = function () { old.call(this); if (LV.watching && LV.canAgain()) $('#pre').insertAdjacentHTML('afterbegin', '<button data-a="lvagain">Watch again</button>'); }; }
{ const old = Game.hud; Game.hud = function () { old.call(this); if (!LV.on || !LV.watching || !this.G || this.G.over) return; const el = $('#sb'); el?.querySelectorAll?.('.lv-badge,.pol-lastplay,.lv-bar').forEach(x => x.remove()); el?.insertAdjacentHTML?.('beforeend', LV.bar()); }; }
Object.assign(Game.act, { lvagain() { LV.again(); } });
addEventListener('pointerdown', e => { if (LV.re && $('#modal').hidden && e.target.closest?.('#fieldbox') && !e.target.closest('button')) LV.backLive(); }, true);
{ const old = F.replaySign; F.replaySign = function () { if (!this.rp?.watch) return old.call(this); const y = TOP - 24; if (Math.floor(this.t * 4) % 3) { this.g.fillStyle = '#ff5a4a'; this.g.fillRect(14, y + 5, 10, 10); } this.text('REPLAY', 30, y + 17, '#ffffff', 21, 'left'); }; }
{ const old = Half.can; Half.can = function (G) { return !LV.fan && old.call(this, G); }; }

// ==== people from the league who are not in the game ====
const lvOpenGames = () => OL.open() && L.phase !== 'off' ? olWeek().map(g => [g, olLive(g)]).filter(([g, x]) => x && !x.mine && x.status === 'live' && x.here.some(Boolean) && !olRes(g)) : [];
const lvWhoPlays = g => { const n = [g.a, g.h].map(t => OL.who(t)?.name).filter(Boolean); return n.length > 1 ? `${n[0]} and ${n[1]} are playing each other` : `${n[0] || 'Somebody'} is playing the ${T(OL.who(g.h) ? g.a : g.h).name}`; };
const lvScore = (g, x) => x.brief?.sc ? `${tname(g.a)} ${+x.brief.sc[1] || 0}, ${tname(g.h)} ${+x.brief.sc[0] || 0}, ${x.brief.q > 4 ? 'overtime' : ['', '1st', '2nd', '3rd', '4th'][x.brief.q] + ' quarter'}.` : '';
{ const old = ohWaits; ohWaits = function () { return [...lvOpenGames().map(([g, x]) => [`<b class="lv-on">Live</b> ${esc(lvWhoPlays(g))}. ${esc(lvScore(g, x))}`, 'lvwatch|' + x.id, 'Watch']), ...old()]; }; }
{ const old = ohGame; ohGame = function (g, st, box) { const x = st === 'Being played' && lvOpenGames().find(a => a[0].h === g.h && a[0].a === g.a)?.[1], h = old(g, st, x ? '' : box); return x ? h.replace(/<\/div>$/, `<button class="v2btn lv-see" data-a="lvwatch|${esc(x.id)}">Watch live</button></div>`) : h; }; }
{ const old = OL.tell; OL.tell = function (d) { const t = old.call(this, d); if (t || !d.was) return t; const n = lvOpenGames().find(([, x]) => d.was.games?.find(w => w.id === x.id)?.status !== 'live'); return n ? `${lvWhoPlays(n[0])} right now. You can watch it live.` : ''; }; }
{ const old = lvLobby; lvLobby = function () { if (!LV.fan) return old(); const i = LV.info; return v2Shell(i ? 'Joining the game…' : 'One moment…', '', (LV.err ? `<p class="cld-err">${esc(LV.err)}</p>` : '') + `<p class="v2muted">${i && !i.seq ? 'They have not kicked off yet. It starts here by itself.' : 'Getting the score and both rosters.'}</p>`, polBtn('lvleave', 'Leave'), 'WATCH LIVE'); }; }
ACT.lvwatch = id => { if (LV.id || OL.busy || !OL.open()) return; SND.init(); LV.open(id, true); };
