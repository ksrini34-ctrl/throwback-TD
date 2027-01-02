// How the pictures of a live play get from the device that runs it to the screens that watch it, and how they are played back.
// The channel loses things: a message can go missing, the connection can drop, and somebody can come in during a play. So:
//  - every batch repeats the one before it and carries the current formation, and each picture has a number, so a lost batch is made up
//    by the next one and a newcomer has players on the field at once;
//  - the watching screen runs on a clock of its own, a moment behind: it waits when pictures are late and hurries a little to catch up;
//  - where pictures are missing for good, players glide to where they are now and do not jump.
// Loads right after js/live.js, which has the channel and the pictures themselves.
const LV_MOVING = ['live', 'air', 'kick'];
Object.assign(LV, {
  // ==== the side that plays ====
  emit(m) {
    if (this.fan || !this.live && !this.crowd.length) return; m.c = lvN(m.c ?? this.now(), 1000); m.i = this.num = (this.num || 0) + 1; this.out.push(m); if (m.k === 'set') this.form = m;
    if (this.out.length > 60) this.out.splice(0, this.out.length - 60); // no connection: only the newest are worth sending
  },
  flush() {
    if (!this.out.length || !this.joined) return; const m = [...new Set([...(!this.watching && this.form ? [this.form] : []), ...(this.prev || []), ...this.out])]; this.prev = this.out; this.out = []; this.say({ u: this.me, m });
  },
  film(dt) {
    if (F.ents !== this.fe) { this.fe = F.ents; this.fst = null; this.form = null; if (F.ents.length) this.emit(this.scene()); } const slow = F.st === 'pre' || F.st === 'idle'; this.fa = (this.fa || 0) + dt; if (F.st === this.fst && this.fa < (slow ? .5 : .055)) return; this.fa = 0; this.fst = F.st; if (F.ents.length) this.emit(this.frame());
  },
  // ==== the side that watches ====
  heard(d) {
    if (!d || d.u === this.me || !Array.isArray(d.m) || !this.on) return; const t = this.now(); if (this.fan && !d.m.some(m => m && ['set', 'f', 's', 'st', 'say'].includes(m.k))) return; // only the side that plays matters to a fan
    this.heardAt = t; const known = (this.seen ||= new Map()).get(d.u) || this.seen.set(d.u, new Set()).get(d.u), fresh = d.m.filter(m => m && typeof m.c === 'number' && !(m.i && known.has(m.i))); for (const m of fresh) if (m.i) known.add(m.i); if (known.size > 600) for (const i of [...known].slice(0, 300)) known.delete(i); if (!fresh.length) return;
    const first = d.u !== this.peer;
    if (first && this.fan && this.peer && !fresh.some(m => m.k === 'f' || m.k === 'set')) { // a last word from the side that has just stopped playing must not take the clock back
      for (const m of fresh) if (m.k === 'st') this.get(); else if (m.k === 'say') toast(String(m.x).slice(0, 160)); return;
    }
    if (first) { // somebody else has the ball now, on a clock of their own: what still waits to be shown keeps its time
      const was = this.off, now = Math.min(...fresh.map(m => t - m.c)); this.peer = d.u; this.off = now; this.jit = .3; this.away2 = false;
      if (!this.fan || was == null) { this.q = []; this.head = this.cur = this.before = null; } // the old picture's time means nothing on the new clock (a reload starts it at zero)
      else { for (const m of new Set([...this.q, this.cur, this.before])) if (m) m.c += was - now; if (this.head != null) this.head += was - now; }
    }
    let need = 0;
    for (const m of fresh) {
      const lag = t - m.c; if (lag < this.off) this.off = lag; else if (m.k === 'hi') this.off += Math.min(.02, (lag - this.off) * .1); // their clock against ours, from the quickest message so far
      if (m.k === 'hi') { this.away2 = !!m.z; continue; }
      if (m.k === 'to') { if (this.fan) { if (typeof m.n === 'number') Game.G.to[1 - Game.G.poss] = clamp(m.n, 0, 3); Game.hud(); } else if (!this.watching) { this.wantTO = true; this.stopClock(); } else if (typeof m.n === 'number') { Game.G.to[this.seat] = clamp(m.n, 0, 3); Game.pre(); Game.hud(); } continue; }
      if (m.k === 'st') this.get(); else if (m.k === 'f') need = Math.max(need, lag - this.off);
      if (this.watching ? !((m.k === 'f' || m.k === 'set') && this.cur && m.c < this.cur.c) : m.k === 'st' || m.k === 'say') this.q.push(m); // a picture older than the one on screen is of no use
    }
    if (!first && need) { need = Math.min(need, 1.1); this.jit = need > this.jit ? need : this.jit + (need - this.jit) * .03; this.want = clamp(this.jit + .12, .45, 1.2); } // an uneven connection gets a longer head start
    this.q.sort((a, b) => a.c - b.c); if (this.q.length > 900) this.q = this.q.filter(m => m.k !== 'f' && m.k !== 's');
  },
  // Where the playback stands, on the other side's clock. It never runs past the pictures it has while a play is going.
  clock(dt) {
    const to = this.now() - (this.off ?? 0) - this.LATE; if (this.head == null || to - this.head > 2.5 || this.head - to > 1) return this.head = to; // just arrived, or away too long: go to now
    let h = this.head + dt * clamp(1 + (to - this.head) * 1.5, .6, 1.5);
    if (LV_MOVING.includes(F.st)) { const last = this.q.findLast(m => m.k === 'f') || this.cur; if (last && h > last.c + .12) h = Math.max(this.head, last.c + .12); }
    return this.head = h;
  },
  play(dt) { // draws the other side's play a moment behind them
    this.LATE += clamp(this.want - this.LATE, -.04 * dt, .3 * dt);
    F.t += dt; F.pt = (F.pt || 0) + dt; F.shake = F.shake > .3 ? F.shake * Math.pow(.002, dt) : 0; F.parts = F.parts.filter(p => (p.l -= dt) > 0); for (const p of F.parts) { p.x += p.vx * dt; p.y += p.vy * dt; p.vy += (p.g || 0) * dt; } if (F.st === 'pre') F.lineT += dt; if (F.st === 'dead') F.deadT -= dt;
    const at = this.clock(dt), q = this.q;
    while (q.length && q[0].c <= at) { const m = q.shift(); if ((m.k === 's' || m.k === 'say') && at - m.c > 1.5) continue; this.show(m); if (!this.watching) return; } // no burst of old sounds and notes after a gap
    const a = this.cur, n = q.findIndex(m => m.k === 'f' || m.k === 'set'), b = n >= 0 && q[n].k === 'f' && a && q[n].c - a.c < 1.2 ? q[n] : null; if (a && F.ents.length) { this.pose(a, b, b ? clamp((at - a.c) / (b.c - a.c || 1), 0, 1) : 0, dt, this.before, b && q[n + 1]?.k === 'f' ? q[n + 1] : null, at - a.c); this.glide(dt); } F.pan(dt);
  },
  glide(dt) { // a sudden step, after pictures went missing, is taken over a few moments
    const keep = Math.exp(-6 * dt);
    for (const e of F.ents) {
      const x = e.x, y = e.y; let dx = (e.dx || 0) * keep, dy = (e.dy || 0) * keep;
      if (e.tx !== undefined && Math.hypot(x - e.tx, y - e.ty) > Math.max(.7, 16 * dt)) { dx += e.tx - x; dy += e.ty - y; if (Math.hypot(dx, dy) > 15) dx = dy = 0; }
      e.tx = x; e.ty = y; e.dx = dx; e.dy = dy; e.x = x + dx; e.y = y + dy;
    }
  },
  // ==== the connection ====
  // Called with the other checks twice a second: a channel that has gone quiet without closing is opened again.
  rewire(t) { if (this.watching && this.live && this.joined && this.heardAt != null && t - this.heardAt > 12 && this.away() < 15 && !(this.rewired > t - 20)) { this.rewired = t; this.hang(); this.connect(); } },
});
// Each side starts with nothing left over from before.
{ const old = LV.watch; LV.watch = function () { this.prev = []; this.out = this.out.filter(m => m.k === 'st' || m.k === 'say'); this.flush(); this.prev = []; this.form = null; this.head = null; return old.call(this); }; }
{ const old = LV.open; LV.open = function (...a) { if (!this.id) { this.seen = new Map(); this.prev = []; this.form = this.head = this.rewired = null; this.num = 0; this.away2 = false; this.jit = .3; } return old.apply(this, a); }; }
{ const old = LV.tick; LV.tick = function () { old.call(this); if (this.id && this.on) this.rewire(this.now()); }; }
{ const old = LV.tips; LV.tips = function (x) { if (!x && this.on && !this.ended && !this.over && this.watching && this.away2 && !this.err && this.here()) { const el = $('#tip'), t = `${this.other()} has stepped away from the game for a moment.`; this.said = true; if (el.textContent !== t) el.textContent = t; return; } return old.call(this, x); }; }
// A browser stops drawing a page that is not on screen, so the play stands still there. The others are told why.
document.addEventListener('visibilitychange', () => { if (!LV.on || LV.watching || LV.over) return; LV.emit({ k: 'hi', z: document.hidden ? 1 : 0 }); LV.flush(); });
