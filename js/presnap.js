// What you read on the field before the snap: receiver names that stay clear of everything else, and the play's main target.
// Which route each play is built around: N, F, S, E or R as in PLAYS (field.js). It is only a hint. You can throw to anyone.
const TARGET = {
  slants: 'N', digs: 'N', verticals: 'E', mesh: 'N', steps: 'E', highlow: 'F', flood: 'E', outs: 'F', crosses: 'F', smash: 'S', drive: 'N', dagger: 'F',
  jets: 'N', shallows: 'F', speedouts: 'N', fourgo: 'E', postwheel: 'F', shot: 'N', boot: 'E', popseam: 'S', stick: 'E', spacing: 'S', ladder: 'F',
  slantflat: 'N', levels: 'E', texas: 'R', ycross: 'E', stairs: 'F', pinch: 'S', divide: 'F', leak: 'E',
  snag: 'N', tristick: 'E', fly: 'S', sail: 'S', spotdig: 'N', backside: 'F', tripverts: 'F', scissors: 'S',
  rub: 'N', quickouts: 'F', curtain: 'N', waggle: 'F', yankee: 'F', outgo: 'S',
};
Object.assign(F, {
  // The receiver this play is meant for. A play can name its own (main); one that is not listed gets the route closest to its usual depth.
  target() {
    const p = this.play; if (!p || !this.elig) return null; const k = p.main || TARGET[p.n], side = p.side > 0;
    const at = { N: side ? this.wa : this.wb, F: side ? this.wb : this.wa, S: this.ws, E: this.te, R: this.rb }[k]; if (at) return at;
    const far = e => Math.abs(Math.max(...e.route.map(q => q[0])) - this.los - [4, 8, 11][p.d ?? 1]); return this.elig.filter(e => e.r !== 'R' && e.route?.length).sort((a, b) => far(a) - far(b))[0] || null;
  },
  // Where each name goes: beside, under or over the man, whichever spot covers the fewest men, routes and other names.
  // It is worked out from where everybody lines up, so names do not jump around while the men shift.
  nameSpots(names) {
    const g = this.g, box = (x, y, w, h) => [x, y, x + w, y + h], over = (a, b) => Math.max(0, Math.min(a[2], b[2]) - Math.max(a[0], b[0])) * Math.max(0, Math.min(a[3], b[3]) - Math.max(a[1], b[1]));
    const X = e => this.sx(e.hx ?? e.x), Y = e => this.sy(e.hy ?? e.y), men = this.ents.map(e => box(X(e) - 9, Y(e) - 31, 18, 33)), lines = [], done = [];
    for (const e of this.elig) for (const r of e === this.rb ? [e.route, e.run] : [e.route]) { const P = [[X(e), Y(e)], ...r.map(q => [this.sx(Math.min(q[0], 118)), this.sy(q[1])])]; for (let i = 1; i < P.length; i++) { const [a, b] = [P[i - 1], P[i]], n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 8)); for (let j = 0; j <= n; j++) lines.push(box(a[0] + (b[0] - a[0]) * j / n - 4, a[1] + (b[1] - a[1]) * j / n - 4, 8, 8)); } }
    g.font = '15px "Jersey 15", monospace';
    return names.map(([e, t]) => {
      const w = Math.ceil(g.measureText(t).width) + 4, x = X(e), y = Y(e); let best = null;
      [[12, -20], [12, -32], [12, -6], [-w / 2, 4], [-w / 2, -48], [-w - 12, -20], [26, -14], [26, -26]].forEach(([dx, dy], i) => {
        const b = box(x + dx, y + dy, w, 14), c = i * 6 + men.reduce((s, m) => s + over(b, m) * 12, 0) + lines.reduce((s, m) => s + over(b, m), 0) + done.reduce((s, m) => s + over(b, m) * 6, 0) + (b[0] < 2 || b[2] > this.VW - 2 || b[1] < TOP - 6 || b[3] > VH - 2 ? 900 : 0);
        if (!best || c < best.c) best = { c, b, dx, dy };
      }); done.push(best.b); return { e, t, dx: best.dx, dy: best.dy };
    });
  },
  // Names before the snap. The target's is gold. While a man has something to say (his new route), that shows in place of his name.
  tags() {
    const main = this.target(), on = typeof POL === 'undefined' || POL.prefs.names, says = e => e.say && this.t - e.say.at < 1.1;
    const men = this.elig.filter(e => says(e) || on && !e.p.rand && e.r !== 'R').map(e => [e, says(e) ? e.say.t : this.elig.some(o => o !== e && o.r !== 'R' && o.p.ln === e.p.ln) ? nm(e.p) : e.p.ln]); // two men with the same last name get an initial
    for (const s of this.nameSpots(men)) this.text(s.t, this.sx(s.e.x) + s.dx + 2, this.sy(s.e.y) + s.dy + 12, says(s.e) ? s.e.say.c : s.e === main ? '#ffe14d' : '#ffffff', 15, 'left');
  },
});
