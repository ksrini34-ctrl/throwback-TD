// Two extras on the field: slow-motion replays of your big plays, and kick returns. Both have a switch in Settings.
const RP_SLOW = .45, RP_ZOOM = 1.35;
Object.assign(F, {
  // ---- replays ----
  // While a play runs, where everyone stands is written down 30 times a second. A replay draws the same players from those notes.
  film(dt) {
    if (this.st === 'dead' && this.how === undefined) return; const R = this.reel || (this.reel = { t: 0, at: -1, f: [] }); R.t += dt; if (R.t - R.at < .032 || R.f.length > 700) return; R.at = R.t; const b = this.ball, h = this.hes;
    R.f.push({ t: R.t, st: this.st, how: this.how, cam: this.cam, c: this.ents.indexOf(this.carrier), b: b && { ...b, tgt: null, near: null }, tg: b ? this.ents.indexOf(b.tgt) : -1, cut: this.cutT, cd: this.cutDir, h: h && { ...h }, hd: this.handed, ps: this.passing, sc: this.scram, t0: this.t0, won: this.wonAt == null ? null : this.pt - this.wonAt, e: this.ents.map(e => [e.x, e.y, e.vx, e.vy, e.fx, e.face, e.stun, e.bite || 0, e.eng ? 1 : 0, e.thr || 0, e.an ? { ...e.an } : null]) });
  },
  // Which plays get one: a touchdown of 20 yards or more, a late touchdown when you were not ahead, a gain of 35, or (once a quarter) a catch won with a defender on him.
  replayCut() {
    const r = this.res, f = this.reel?.f; if (L.set.rep === 0 || this.G.tut || !f || f.length < 20 || this.two || !['run', 'pass', 'ret'].includes(r.k) || r.saf) return null;
    const far = r.k === 'ret' ? r.td || r.y >= 45 : (r.td && r.y >= 20) || r.y >= 35, clutch = r.td && this.G.q >= 4 && this.G.t < 60 && this.G.sc[this.G.poss] <= this.G.sc[1 - this.G.poss], won = r.k === 'pass' && this.wonAt != null && (r.td || r.y >= 12) && this.G.rpq !== this.G.q; if (!far && !won && !clutch) return null; if (!far && !clutch) this.G.rpq = this.G.q;
    const got = f.findIndex((q, i) => i && q.st === 'live' && f[i - 1].st === 'air'), end = f.findIndex(q => q.st === 'dead'), stop = f[Math.min(f.length - 1, (end < 0 ? f.length - 1 : end) + 16)].t, move = f.find(q => q.h || q.cut > .2), a = [];
    if (got > 0) a.push([f[got].t - .55, f[got].t + (won ? .75 : .45)]); else if (move) a.push([move.t - .35, move.t + .7]); else a.push([f[0].t + .5, f[0].t + 1.6]);
    if (far) a.push([stop - 1.5, stop]); if (a[1] && a[1][0] <= a[0][1]) { a[0][1] = a[1][1]; a.length = 1; } return a.map(([s, e]) => [Math.max(f[0].t, s), Math.min(stop, e)]);
  },
  startReplay(cut) { this.rp = { cut, i: 0, t: cut[0][0], age: 0, keep: { carrier: this.carrier, how: this.how, ball: this.ball, cam: this.cam, passing: this.passing, handed: this.handed, scram: this.scram, t0: this.t0, wonAt: this.wonAt, res: this.res } }; this.msg = null; this.parts = []; this.shake = 0; this.aim = null; this.path = 0; this.hes = null; this.ghosts = []; this.ui.tip(''); },
  replayTick(dt) {
    const R = this.rp, f = this.reel.f; this.t += dt; R.age += dt; R.t += dt * RP_SLOW; if (R.skip && R.age > .15) return this.stopReplay();
    if (R.t >= R.cut[R.i][1]) { if (++R.i >= R.cut.length) return this.stopReplay(); R.t = R.cut[R.i][0]; this.ghosts = []; }
    let j = f.findIndex(q => q.t > R.t); if (j < 1) j = f.length - 1; const a = f[j - 1], b = f[j], k = clamp((R.t - a.t) / (b.t - a.t || 1), 0, 1), mix = (x, y) => x + (y - x) * k;
    this.st = a.st; this.how = a.how; this.cam = mix(a.cam, b.cam); this.carrier = this.ents[a.c] || null; this.cutT = a.cut; this.cutDir = a.cd; this.hes = a.h; this.handed = a.hd; this.passing = a.ps; this.scram = a.sc; this.t0 = a.t0; this.wonAt = a.won == null ? null : this.pt - a.won;
    this.ball = a.b && { ...a.b, tgt: this.ents[a.tg] }; if (a.b && b.b) for (const q of ['x', 'y', 'h', 't']) this.ball[q] = mix(a.b[q], b.b[q]);
    this.ents.forEach((e, i) => { const p = a.e[i], q = b.e[i]; e.x = mix(p[0], q[0]); e.y = mix(p[1], q[1]); [, , e.vx, e.vy, e.fx, e.face, e.stun, e.bite, , e.thr] = p; const m = p[10], w = q[10]; e.an = m && w && m.n === w.n && w.t >= m.t ? { ...m, t: mix(m.t, w.t) } : m; e.eng = p[8] ? e : null; });
  },
  stopReplay() { const R = this.rp; if (!R) return; this.rp = null; Object.assign(this, R.keep); this.cutT = 0; this.hes = null; for (const e of this.ents) e.eng = null; this.st = 'idle'; this.finish(); },
  zoomIn() { // close on the ball
    const g = this.g, b = this.st === 'air' ? this.ball : this.carrier; if (!b) return; const z = RP_ZOOM, w = this.VW / z / 2, h = VH / z / 2, X = clamp(this.sx(b.x), w, this.VW - w), Y = clamp(this.sy(b.y) - 10, h, VH - h); g.translate(this.VW / 2, VH / 2); g.scale(z, z); g.translate(-X, -Y);
  },
  replaySign() { const g = this.g; g.fillStyle = 'rgba(8,12,24,.8)'; const y = innerHeight > innerWidth ? 0 : 40; g.fillRect(0, y, this.VW, 26); g.fillRect(0, VH - 24, this.VW, 24); if (Math.floor(this.t * 2.5) % 3) { g.fillStyle = '#ff5a4a'; g.fillRect(12, y + 9, 9, 9); } this.text('REPLAY', 28, y + 20, '#ffffff', 19, 'left'); this.text('Tap to skip', this.VW - 12, VH - 7, '#ffe3a3', 16, 'right'); },
  // ---- kick returns: he catches it and runs by himself, with the same juke and hesi ----
  kickReturn() {
    const G = this.G, O = G.tm[G.poss], D = G.tm[1 - G.poss], x0 = 10 + ri(-1, 5), y0 = MID + rnd(-6, 6); this.goalLine(30); this.D.hold *= RET.hold; this.changed = 0; this.two = false; this.ret = 1; this.los = x0; this.togo = 999; this.O = O; this.Dn = D; this.ents = []; this.ball = null; this.res = { k: 'ret' }; this.t = 0; this.presser = null; this.late = 0; this.aim = null; this.how = undefined; this.reel = null;
    const kit = [this.kit[G.poss], this.kit[1 - G.poss]], E = (p, sd, x, y, o) => { const s = sd ? D : O, e = { p, sd, x, y, vx: 0, vy: 0, fx: rnd(0, 8), spr: manSprites(kit[sd], p.sk || 0, false, p.v3Look), face: sd ? -1 : 1, hx: x, hy: y, stun: 0, spd: 5.7 + s.e(p, 'spd') * .3, ag: s.e(p, 'agi'), sta: s.e(p, 'sta'), ...o }; this.ents.push(e); return e; };
    const luck = rnd(-1, 1), gap = rnd(6, W - 6); const men = [...O.lu.RB, ...O.lu.WR].filter(p => !p.rand), k = p => O.e(p, 'spd') + O.e(p, 'agi') - (p === O.rb.main ? 1.5 : 0) - (O.tr[p.id] || 0), man = men.sort((a, b) => k(b) - k(a))[0] || O.lu.RB[1];
    const c = this.rb = E(man, 0, x0, y0, { r: 'R' }), bl = [O.lu.TE[0], ...O.lu.WR, ...O.lu.RB].filter(p => p !== man).slice(0, 4); while (bl.length < 9) bl.push(randomGuy('TE', bl.length));
    bl.forEach((p, i) => E(p, 0, (i < 7 ? 41 + rnd(-RET.mess, RET.mess) : 33) + luck * RET.hang * .7, i < 7 ? 4 + i * 5.3 : MID + (i - 7.5) * 12, { r: 'E', rb: RET.block + luck * RET.luck + O.e(p, p.att.blk ? 'blk' : 'str') * .35, spd: 6.6 })); this.ol = [];
    const cv = [...D.lu.DB, ...D.lu.LB]; while (cv.length < RET.men) cv.push(randomGuy('LB', cv.length)); shuffle(cv).slice(0, RET.men).forEach((p, i) => E(p, 1, i < RET.men - 1 ? 49.5 + rnd(-.6, .6) + luck * RET.hang : 49.5 + RET.deep + luck * RET.hang, (y => i < RET.men - 1 ? clamp(y + Math.sign(y - gap) * Math.max(0, 7 - Math.abs(y - gap)) * RET.lane * (luck + 1) / 2, 1.5, W - 1.5) : clamp(gap + rnd(-5, 5), 6, W - 6))(2.6 + i * 34.8 / Math.max(1, RET.men - 2)), { r: p.pos, spd: (5.8 + D.e(p, 'spd') * .29) * this.D.spd * RET.spd, tk: D.e(p, 'tkl'), cv: D.e(p, 'cov'), rn: D.e(p, 'run'), pr: 4, delay: RET.wait + rnd(0, RET.late), deep: i === RET.men - 1 }));
    this.def = this.ents.filter(e => e.sd); this.elig = []; this.qb = { p: randomGuy('QB', 0), x: -20, y: MID, vx: 0, vy: 0 }; this.play = { n: 'return', side: 1, r: {} }; this.passing = false; this.handed = 1; this.scram = 0; this.moves = 0; this.carrier = c; this.st = 'pre'; this.lineT = 0; this.path = 0; this.hole = null;
    this.cam = this.camGoal(x0 + 6); this.camV = 0; this.camTo = this.cam; this.msg = { t: 'Kick return', big: .5 }; this.ui.hud(); this.ui.tip(L.seen < 14 ? 'He runs by himself. Swipe to juke or to stop and go.' : ''); SND.play('kick');
  },
  startReturn() { this.msg = null; this.st = 'live'; this.t = this.t0 = 0; this.pt = this.gotAt = 0; SND.play('catch'); this.ui.carrying(); },
  endReturn() {
    const G = this.G, r = this.res, c = this.rb.p, at = Math.round(clamp(this.los + r.y - 10, 1, 100)); this.ret = 0; this.ui.lastP = c.id; rec(G, c, 'kr'); rec(G, c, 'kry', r.y); rec(G, c, 'krlg', r.y); G.running = false; O_TIRE(G, c);
    if (r.td) { rec(G, c, 'krt'); addScore(G, G.poss, 6); G.sum.at(-1).x = `${nm(c)} ${r.y} yard kick return`; G.phase = 'pat'; if (G.q > 4 && G.otp >= 1 && G.sc[G.poss] > G.sc[1 - G.poss]) G.over = true; say(G, `${nm(c)} takes the kick all the way back, touchdown!`, 1); if (G.poss === this.ui.mine) unlock('krtd'); }
    else { G.yl = at; G.dn = 1; G.tg = Math.min(10, 100 - at); G.drive = { n: 0, y: at }; say(G, `${nm(c)} returns the kick to the ${spot(at)}`); checkClock(G); } this.reset();
  },
});
const RET = { wait: .3, late: 1.7, block: 6, hold: 2, spd: .95, men: 9, past: .92, mess: 1.5, luck: 2.5, hang: 17, deep: 15, lane: .8 }, O_TIRE = (G, p) => { const t = G.tm[G.poss].tr; t[p.id] = Math.min(1.8, (t[p.id] || 0) + .2); };
