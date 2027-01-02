// Game day: play calling, opponent drives, scoreboard and the box score.
function wrapUp(g, G) {
  const mine = g.h === me() ? 0 : 1, o = T(mine ? g.h : g.a), a = G.sc[mine], b = G.sc[1 - mine]; const facts = gameFacts(g, G); if(typeof v2GameRecord==="function")v2GameRecord(g,G); bookResult(g, G); checkAch('game', facts); const wk = weekLabel();
  const lines = { h: g.h, a: g.a, sc: G.sc, line: G.line, x: `${wk}: ${a > b ? 'beat' : a < b ? 'lost to' : 'tied'} ${theT(o)} ${a}-${b}`, ...boxLines(G) }; L.last = lines; news(`${tname(me())} ${a > b ? does(me(), 'beat') : a < b ? does(me(), 'lose') + ' to' : does(me(), 'tie')} ${tname(o)} ${a}-${b}.`, { big: a > b, bad: a < b });
  finishWeek(); const moved = G.played ? autoAfter(a - b) : ''; UI.view = 'home'; save(); render(); if(!(typeof POL!=='undefined'&&POL.batch))boxCard(L.last); if (moved) toast(moved); if ((!L.mode || L.mode==='franchise') && L.phase === 'off' && L.champ === me()) UI.onClose = () => ACT.parade();
}
// One man's day in a few words, for the box score.
function dayLine(pos, s) {
  const v = k => s[k] || 0, a = [], add = (k, w, many) => v(k) && a.push(`${v(k) % 1 ? v(k).toFixed(1) : v(k)} ${v(k) === 1 ? w : many || w}`);
  if (v('pa')) a.push(`${v('pc')}/${v('pa')}, ${v('py')} yd`); add('ptd', 'TD'); add('pin', 'int'); if (v('ra')) a.push(`${v('ra')} car, ${v('ry')} yd`); add('rtd', 'TD'); if (v('tg')) a.push(`${v('rc')}/${v('tg')} rec, ${v('rcy')} yd`); add('rctd', 'TD'); add('fum', 'fumble', 'fumbles');
  if (pos === 'OT' || pos === 'IOL') { if (v('ska')) add('ska', 'sack', 'sacks'); add('pra', 'pressure', 'pressures'); add('pan', 'pancake', 'pancakes'); if (!a.length) a.push('no sacks'); }
  if (DEF_POS.includes(pos)) { add('tk', 'tkl'); add('sk', 'sack', 'sacks'); add('int', 'int'); add('pbu', 'breakup', 'breakups'); add('ff', 'forced fumble', 'forced fumbles'); add('dtd', 'TD'); }
  if (pos === 'K') { if (v('fga')) a.push(`${v('fgm')}/${v('fga')} FG`); if (v('xpa')) a.push(`${v('xpm')}/${v('xpa')} XP`); add('pn', 'punt', 'punts'); } if (v('kr')) a.push(`${v('kry')} return yd`); return a.join(', ') || 'No stats';
}
// Game: runs the flow around the plays. Plays are picked for you, so the only choices are on fourth down, after a touchdown, and near the end of a half.
const Game = {
  start(g, old) { this.g = g; const G = this.G = old || newGame(g.h, g.a, { Q: L.set.q, spp: 11, play: true, po: L.phase === 'post' }); this.mine = g.h === (g.star ? 32 + T(me()).conf : me()) ? 0 : 1; if (!old) G.running = false; this.paused = false; $('#game').hidden = false; document.body.style.overflow = 'hidden'; if (!this.bound) { bindField($('#cv')); this.bound = true; } for (const k in ART) if (k.startsWith('m,')) delete ART[k]; F.ents = []; F.cam = 35; this.panel(''); this.tip(''); F.start(G, $('#cv'), this); this.hud(); if (old) return; const sky = G.wx !== 'clear' || Math.abs(G.wind) >= WX_CALM ? `${wxWords(wxNow(G))}. ${wxMeans(wxNow(G))}.` : ''; if (sky) toast(sky); if (!g.star && isRival(g) && L.phase === 'reg') toast(`${sky ? sky + ' ' : ''}Rivalry week against ${theT(rivalOf(g))}. This one counts double for morale and reputation.`); this.next(); },
  // ---- saving in the middle of a game ----
  // The game is written into the save before every play, so coming back puts you at the start of the play you left. The two
  // sides are not stored, because side() builds the same ones again from the rosters; only how tired everyone is goes along.
  keep() { const G = this.G; L.live = { ...G, star: this.g.star, ab: [T(G.h).ab, T(G.a).ab], tm: G.tm.map(s => ({ tr: s.tr, adv: s.adv })) }; (typeof Soon !== 'undefined' ? Soon.save : save)(); },
  // why: nothing when the player opens a save, 'back' after the page reloaded by itself, or the text of an error it is recovering from.
  resume(why) {
    const v = JSON.parse(JSON.stringify(L.live)), g = v.star ? { h: 32, a: 33, star: 1 } : myGame();
    try { if (!g || g.h !== v.h || g.a !== v.a) throw 0; if (v.star) buildStars(); const { star, ab, ...G } = v; G.tm = v.tm.map((s, i) => { const n = side(i ? v.a : v.h, v.ex[i], v.st5?.[i] ?? (v.ex[i] ? dRow().star : 0)); Object.assign(n.tr, s.tr); n.adv = s.adv; return n; }); this.start(g, G); }
    catch (e) { L.live = null; F.stop(); $('#game').hidden = true; document.body.style.overflow = ''; save(); render(); return toast('That game could not be picked up again. You can play it from the start.'); }
    const G = this.G; this.show(clamp(10 + (G.poss === this.mine ? G.yl : 100 - G.yl), 20, 110)); modal(`<h2>${why ? why === 'back' ? 'Right where you were' : 'That play broke, so it starts over' : 'Welcome back'}</h2><p>${why === 'back' ? 'The page reloaded. Only this play starts over. ' : why ? 'Your save is fine. ' : ''}${esc(liveLine(v))}. ${G.poss === this.mine ? 'You have the ball' : 'They have the ball'}.</p>${why && why !== 'back' ? `<p><small>What broke: ${esc(why)}</small></p>` : ''}<div class="row end">${btn('simrest', 'Sim the rest')}${btn('close', 'Keep playing', 'go')}</div>`); UI.onClose = () => this.next();
  },
  // A play that is already decided counts, even if the page closes before the whistle has finished.
  settle() { if (F.ir && F.st === 'live') F.dead('int', F.carrier); if (F.rp) F.stopReplay(); else if (F.st === 'dead') { F.st = 'idle'; F.finish(); } else if (F.st === 'kick' && F.K.ph === 2) { F.K.t = 99; F.kickUpdate(0); } },
  leaving(gone) { const G = this.G; if (!L || !G || G.over || Tut.on || $('#game').hidden || UI.onClose) return; if (gone) this.settle(); if (!G.over && G.poss !== this.mine && F.st === 'idle') this.keep(); },
  hud() {
    if (Tut.on) { $('#sb').innerHTML = `<div class="mid"><span class="flag">Practice ${Tut.i + 1} of ${Tut.steps.length}</span><span>${Tut.steps[Tut.i].n}</span></div><div class="ctl">${btn('tutnext', 'Next', 'sm')}${btn('tutskip', 'Leave', 'sm')}</div>`; return this.pre(); }
    const G = this.G, tm = i => { const t = T(i ? G.a : G.h), n = G.to[i] || 0; return `<div class="tm" style="background:${t.c1};color:${inkOn(t.c1)}">${G.poss === i ? '<i aria-label="has the ball"></i>' : ''}<span>${t.ab}<em class="tos" aria-label="${n} timeouts left">${[0, 1, 2].map(k => `<u class="${k < n ? 'on' : ''}"></u>`).join('')}</em></span><b>${G.sc[i]}</b></div>`; }, dn = F.ret ? 'Kick return' : G.phase === 'pat' ? F.two && F.st !== 'idle' ? 'Two-point try' : 'After the touchdown' : `${['', '1st', '2nd', '3rd', '4th'][G.dn]} & ${100 - G.yl <= G.tg + .05 ? 'Goal' : Math.max(1, Math.round(G.tg))}`, my = G.poss === this.mine, d = fgDist(G), late = my && G.phase !== 'pat' && G.dn < 4 && d < 62 && G.t < 45 && (G.q % 2 === 0 || G.q > 4);
    $('#sb').innerHTML = `${tm(1)}${tm(0)}<div class="mid">${late && innerHeight > innerWidth ? btn('fg', `Kick ${d}`, 'sm') : ''}<span class="flag sbc">${G.q > 4 ? 'OT' : 'Q' + G.q} <span class="ck">${this.clockText()}</span></span><span class="sbc dd">${dn}</span>${G.phase === 'pat' || F.ret ? '' : `<span class="spot sbc">${spot(G.yl)}</span>`}</div><div class="ctl">${late && innerHeight <= innerWidth ? btn('fg', `Kick ${d}`, 'sm') : ''}${btn('menu', 'Menu', 'sm')}</div>`; this.pre();
  },
  day(p, add) {
    if (F.res?.k === 'ret') { const b = this.G.box[p.id] || {}, on = F.ret ? 1 : 0, n = (b.kr || 0) + on, y = Math.round((b.kry || 0) + (on && F.carrier ? F.carrier.x - F.los : 0)); return p.rand ? '' : `${n} return${n === 1 ? '' : 's'}, ${y} yd`; }
    return p.rand ? '' : liveStats(p, this.G.box[p.id] || {}, add); },
  // Before the snap: change the whole play, or stop the clock. Both show how many you have left.
  pre() {
    const G = this.G, on = F.on && F.st === 'pre' && !F.ret && !Tut.on && G.poss === this.mine && !G.over, n = on ? F.calls(F.qb.p) : 0; $('#pre').innerHTML = !on ? '' : `<button data-a="newplay" ${n ? '' : 'disabled'} aria-label="Change the play, ${n} left this half">New play <b>${n}</b></button>${F.two ? '' : this.canKneel() ? '<button data-a="kneel" aria-label="Take a knee to run the clock">Kneel</button>' : this.toBtn(G.ro > 0)}`;
  },
  toBtn(ok) { const n = this.G.to[this.mine]; return `<button data-a="timeout" class="to" ${ok && n > 0 ? '' : 'disabled'} aria-label="Timeout, ${n} left this half">Timeout <span>${[0, 1, 2].map(i => `<i class="${i < n ? 'on' : ''}"></i>`).join('')}</span></button>`; },
  tip(t) { if (!Tut.on) $('#tip').textContent = t || ''; },
  // Held upright there is room under the field, so the last few plays are listed there. It also takes drags.
  panel(h) { this.shown = h; if (Tut.on) h = ' '; $('#panel').innerHTML = h || (innerHeight > innerWidth ? `<div class="feed">${this.G.log.slice(-6).reverse().map((l, i) => `<div class="${i ? 'dim' : ''}">${esc(l.x)}</div>`).join('') || '<div class="dim">You can pull back or swipe down here too.</div>'}</div>` : ''); },
  next() {
    if (Tut.on) return Tut.next(); const G = this.G; clearTimeout(this.tm); this.rollEnd(); this.paid = 0; this.hud(); if (G.told?.length) toast(G.told.splice(0).join('. ')); this.tip(''); this.panel(''); if (G.newQ && G.q === 3 && !G.over) G.ht = 1; this.newQ(); if (G.over) return this.end(); this.keep(); if (G.ht) return this.halftime(); if (G.toss) return this.toss();
    if (G.phase === 'pat' && G.q >= 4 && G.t <= 0 && (G.sc[G.poss] > G.sc[1 - G.poss] || G.sc[G.poss] < G.sc[1 - G.poss] - 2)) { const S = G.sum?.at(-1); doPat(G, false); if (S) delete S.pat; return this.next(); } // the point after cannot change the result
    if (G.poss !== this.mine && G.on && G.q === 4 && G.t > 0) return this.kickChoice(); if (G.poss !== this.mine) return this.opp(); if (G.drive.kr && !G.drive.n && G.phase === 'play') { if(L.set.kr!==0){G.drive.kr=0;return F.kickReturn();}simKickReturn(G);if(G.over||G.phase==='pat'||G.newQ)return this.next(); } if (G.phase === 'pat') return this.pat(); if (G.dn === 4) return this.fourth(); this.line();
  },
  // Seconds between plays: your team hurries when it is behind or the half is ending, and takes its time with a lead late.
  pace() { const G = this.G, d = G.sc[this.mine] - G.sc[1 - this.mine]; return (G.q === 2 && G.t < 60) || (G.q > 3 && G.t < 90 && d <= 0) ? 7 : G.q > 3 && d > 0 && G.t < 150 ? 14 : 11; },
  // Behind late, they stop the clock with the timeouts they have left.
  theirTo() { const G = this.G, o = 1 - this.mine, d = G.sc[this.mine] - G.sc[o]; if (Tut.on || G.q !== 4 || G.t > 75 || d < 1 || d > 16 || !(G.to[o] > 0)) return false; G.to[o]--; const t = o ? G.a : G.h; toast(`${tname(t)} ${does(t, 'use')} a timeout. ${G.to[o] || 'None'} left.`); SND.play('timeout'); return true; },
  canKneel() { const G = this.G; return F.on && F.st === 'pre' && !F.two && !F.ret && !Tut.on && G.q > 3 && G.poss === this.mine && G.sc[this.mine] > G.sc[1 - this.mine] && G.t < 75 && G.yl > 3 && G.dn < 4; },
  line(two) {
    this.clock(two); this.hud();
    this.panel(''); F.setup(F.autoPlay(two), two); if (two) this.hud(); this.pre(); this.tip(two ? 'Two yards for two points' : L.seen < 5 ? 'Pull back to throw, or tap the blue circle to hand off' : L.seen < 12 ? 'Tap a receiver to change his route' : !this.G.sct && !Tut.on && !this.G.star ? (this.G.sct = 1, `${this.G.tm[this.mine].c.os} offense`) : ''); },
  // ---- the clock on screen ----
  // G.t already has the seconds between plays taken off. The clock on screen counts down to it, then stands still until the next snap.
  // Anything else that changes the time (a snap, a timeout, a new quarter) ends the count, because ck only fits the time it was made for.
  roll(from) {
    const G = this.G, n = from - G.t; this.rollEnd(); if (Tut.on || G.over || !(n >= 1)) return;
    this.ck = { from, to: G.t, q: G.q, at: performance.now(), ms: clamp(n * 170, 500, 2400) / this.speed() };
    this.ckT = setInterval(() => { const e = $('#sb .ck'); if (e) e.textContent = this.clockText(); if (!this.rolling()) this.rollEnd(); }, 80);
  },
  rolling() { const c = this.ck, G = this.G; return !!c && c.q === G.q && c.to === G.t && performance.now() - c.at < c.ms; },
  rollEnd() { clearInterval(this.ckT); this.ck = null; },
  clockText() { const c = this.ck, G = this.G; return clockStr({ t: this.rolling() ? c.from - (c.from - c.to) * (performance.now() - c.at) / c.ms : G.t }); },
  speed() { return typeof R23 !== 'undefined' && R23.opts?.speed || 1; },
  // The time that runs off between plays. A fourth down has already paid for it when you choose to go for it.
  clock(two) { const G = this.G; if (this.paid) { this.paid = 0; return; } G.ro = 0; if (G.running && !two) { G.ro = Math.min(this.pace(), Math.max(0, G.t - 1)); if (this.theirTo()) G.ro = 0; const t = G.t; tick(G, G.ro); this.roll(t); } G.running = false; },
  // the field tells us how the play is going
  snapped() { this.rollEnd(); if (L.seen < 20) L.seen++; this.tip(F.passing && !L.set.thrown ? 'Pull back, then let go to throw' : ''); this.hud(); },
  thrown() { L.set.thrown = 1; this.tip(''); },
  carrying() { this.tip(L.seen < 8 ? 'Auto run. Swipe up or down to change direction.' : ''); },
  kickChoice() { this.show(45); this.choices([['deep', 'Kick deep', 'Trust your defense'], ['onside', 'Onside kick', `About ${Math.round(onsideOdds(this.G, this.mine) * 100)}% to get it back`]]); },
  show(x) { F.ents = []; F.st = 'idle'; F.msg = null; F.camTo = F.camGoal(x); },
  newQ() { const G = this.G; if (G.newQ && !G.over) SND.play('quarter'), G.q !== 3 && toast(G.q > 4 ? 'Overtime' : `Quarter ${G.q}`); G.newQ = false; },
  // Their drive. It plays by itself; The clock runs down after each play and holds while you read; Next play moves on
  // at once and Pause stops it. When the half would run out and you can stop it, nothing moves until you choose.
  opp() { this.from = this.G.drive.y; this.lg = []; this.paused = false; this.oppDraw(); if (!this.asking()) this.tm = setTimeout(() => this.oppStep(), 500); },
  brk() { const G = this.G; return G.toss || (G.newQ && (G.q === 3 || G.q === 5)); }, // halftime and the start of overtime have their own screen, even when they keep the ball
  oppStep() {
    const G = this.G; if (!this.brk()) this.newQ(); const wait = (f, ms) => { clearTimeout(this.tm); if (!this.paused) this.tm = setTimeout(f, ms); };
    if (G.over || G.poss === this.mine || this.brk()) { this.hud(); this.oppDraw(); return wait(() => this.next(), 800); }
    const n = G.log.length, t = G.t, q = G.q; simStep(G); this.lg.push(...G.log.slice(n)); this.rollEnd(); if (G.q === q) this.roll(t); this.hud(); this.oppDraw(); const l = G.log.at(-1); if ((l?.big || G.poss === this.mine) && !G.over) this.keep(); if (l && G.log.length > n) SND.drive(l, this.mine); if (this.asking()) return clearTimeout(this.tm); wait(() => this.oppStep(), this.beat(l));
  },
  end() { this.rollEnd(); L.live = null; F.stop(); $('#game').hidden = true; document.body.style.overflow = ''; const G = this.G; SND.play(G.sc[this.mine] > G.sc[1 - this.mine] ? 'win' : G.sc[this.mine] < G.sc[1 - this.mine] ? 'lose' : 'quarter'); if (this.g.star) return starDone(G); wrapUp(this.g, G); },
  help() {
    const row = (a, b) => `<div><b>${a}</b><span>${b}</span></div>`, box = (t, r) => `<section><h3>${t}</h3>${r.map(x => row(...x)).join('')}</section>`;
    modal(`<div class="row sp"><h2>Controls</h2>${btn('close', 'Back', 'go')}</div><div class="hk">${box('Passing', [['Throw', 'Pull back, let go'], ['Scramble', 'Pull left, let go']])}${box('Running', [['Hand off', 'Tap the blue circle'], ['Auto run', 'Runs forward automatically'], ['Juke', 'Swipe up or down; swipe again to cut again'], ['Hesi', 'Swipe right'], ['Dive', 'Swipe left'], ['Step out', 'Juke into the sideline. The clock stops']])}${box('Reading the defense', [['Safety up', 'Throw it'], ['Two deep', 'Run it'], ['LB creeps', 'Blitz: throw early']])}${box('Before the snap', [['Audible', 'Tap a receiver'], ['New play', 'Changes the whole play'], ['Tricks', 'Pick a trick play, 3 a quarter, or a screen']])}${box('Kicking', [['Field goal', 'Tap past the red line, then aim against the wind'], ['Punt', 'Automatic. To aim them yourself, turn on Aim punts in Settings']])}${box('Stars on defense', [['Lock', 'Defensive back'], ['Flame', 'Linebacker'], ['Bolt', 'Lineman']])}<div class="kbd">${box('Keyboard', [['Space', 'Snap and throw'], ['Arrows / WASD', 'Aim before throwing; up/down juke, right hesi, left dive'], ['H R', 'Hand off, scramble'], ['X', 'QB slide; sprint is automatic'], ['P K T', 'New play, tricks, timeout'], ['1 2 3', 'Pick a choice'], ['Menus', '1 to 9 open a screen, Esc goes back']])}</div>${box('Overtime', [['Rule', 'Each team gets the ball once, then the next score wins']])}</div>`);
  },
  act: {
    bxt(i) { boxCard(UI.box, +i); },
    newplay() { if (!Tut.on && F.changePlay()) Game.hud(); }, timeout() { const G = Game.G; if (Tut.on) return; if (G.poss !== Game.mine) { // on defense it gives back the time that ran off after their last play
      if (!(G.runoff > 1 || G.pend) || !G.to[Game.mine]) return; G.to[Game.mine]--; if (G.pend) G.pend = 0; else tick(G, -G.runoff); G.runoff = 0; Game.rollEnd(); Game.hud(); Game.oppDraw(); if (!Game.paused) { clearTimeout(Game.tm); Game.tm = setTimeout(() => Game.oppStep(), 1300); } SND.play('timeout'); return toast('Timeout. The clock stops.'); } if ((F.st !== 'pre' && !Game.paid) || !G.ro) return nope('The clock is already stopped.'); if (!G.to[Game.mine]) return nope('No timeouts left.'); G.to[Game.mine]--; tick(G, -G.ro); G.ro = 0; Game.rollEnd(); Game.hud(); if (Game.paid) Game.fourthCalls(); SND.play('timeout'); toast('Timeout. The clock stops.'); }, go4() { Game.line(); }, fg() { if (!['pre', 'idle'].includes(F.st)) return; Game.panel(''); Game.tip(''); F.kick('fg'); }, xp() { Game.panel(''); Game.tip(''); F.kick('xp'); }, punt() { const G = Game.G; if (F.st !== 'idle') return; if (L.set.pu !== 0) { Game.panel(''); Game.tip(''); return F.punt(); } SND.play('kick'); toast(doPunt(G)); G.running = false; Game.next(); },
    kneel() { const G = Game.G; if (!Game.canKneel()) return; G.ro = 0; tick(G, Math.min(2, G.t)); G.tg++; G.yl--; G.dn++; G.drive.n++; G.plays++; G.tot[G.poss].n++; G.tot[G.poss].r--; rec(G,F.qb.p,'ra'); rec(G,F.qb.p,'ry',-1); say(G, `${nm(F.qb.p)} takes a knee`); G.running = true; F.st = 'idle'; checkClock(G); if (G.newQ) G.running = false; F.reset(); },
    deep() { Game.G.on = 0; Game.next(); }, onside() { const G = Game.G; if (!G.on) return; SND.play('kick'); const got = onside(G, Game.mine); toast(got ? 'You got it back!' : 'They recovered it.'); SND.play(got ? 'good' : 'miss'); checkClock(G); Game.next(); },
    two() { Game.line(true); }, skip() { const G = Game.G; clearTimeout(Game.tm); let n = 0; while (!G.over && G.poss !== Game.mine && !Game.brk() && n++ < 90) { const k = G.log.length; simStep(G); Game.lg.push(...G.log.slice(k)); } toast(Game.lg.filter(l => l.big || /field goal|punts|misses|downs/i.test(l.x)).at(-1)?.x || 'Your ball.'); Game.next(); },
    menu() { if (Game.G.poss !== Game.mine && !Game.G.over && F.st === 'idle' && $('#panel .drive.full')) { Game.paused = true; clearTimeout(Game.tm); Game.oppDraw(); } modal(`<h2>Game menu</h2><div class="gmn">${btn('close', 'Back to the game', 'go')}${btn('livebox', 'Box score')}${btn('backs', 'Running backs')}${btn('howto', 'How to play')}${btn('mute', L.set.sound ? 'Turn sound off' : 'Turn sound on')}${btn('simrest', 'Sim the rest of the game')}${manualSaveButton()} ${btn('quitgame', 'Save and leave')}</div>`); }, quitgame() { closeModal(); Game.leaving(1); clearTimeout(Game.tm); if (!L.live) return; F.stop(); $('#game').hidden = true; document.body.style.overflow = ''; ACT.newgame(); }, howto() { Game.help(); }, pause() { Game.paused = !Game.paused; clearTimeout(Game.tm); if (Game.paused) return Game.oppDraw(); if (Game.G.poss === Game.mine || Game.G.over || Game.brk()) return Game.next(); Game.oppStep(); }, one() { clearTimeout(Game.tm); if (Game.G.over || Game.brk()) return Game.next(); Game.oppStep(); }, mute() { L.set.sound = L.set.sound ? 0 : 1; closeModal(); }, simrest() { UI.onClose = null; closeModal(); clearTimeout(Game.tm); if (F.rp || F.st === 'dead') { const n = Game.next; Game.next = () => { }; if (F.rp) F.stopReplay(); else { F.st = 'idle'; F.finish(); } Game.next = n; } F.st = 'idle'; F.rp = null; F.ret = 0; Game.G.spp = 11; simOut(Game.G); Game.end(); },
  },
};
addEventListener('pagehide', () => Game.leaving(1)); document.addEventListener('visibilitychange', () => { if (document.hidden) Game.leaving(); });
render();
if (document.fonts?.load) document.fonts.load('20px "Jersey 15"').catch(() => { });
