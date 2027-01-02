// Finishing touches on the field: round shadows, a spinning ball, turf kicked up by cuts and falls, and depth in the grass.
// Loads after moves.js and kickcam.js. Pictures only: nothing here changes how a play turns out or uses random numbers.
const BALLS = {};
// The ball at angle step a (16 to the half turn), with the laces at spin step s.
function ballSprite(a, s, R) {
  const id = [a, s, R].join(); if (BALLS[id]) return BALLS[id]; const t = a / 16 * Math.PI, c = Math.cos(t), n = Math.sin(t), p = painter(14, 14, R, (x, y) => [7 + x * c - y * n, 7 + x * n + y * c]), lace = [-.7, 0, .7][s];
  p.part([[-3, 0, 0, 0, .7, 2.5, '#a9572a'], [0, 0, 3, 0, 2.5, .7, '#a9572a']], 0); p.part([[-2.7, -.9, -2.7, .9, .35, .35, '#f4f4f0', 1], [2.7, -.9, 2.7, .9, .35, .35, '#f4f4f0', 1]], 0); p.part([[-1.2, lace, 1.2, lace, .38, .38, '#ffffff', 1]], 0); return BALLS[id] = p.done();
}
Object.assign(F, {
  drawBall(x, y) {
    let a = 0, s = 1; const b = this.ball; if (this.st === 'air' && b) { const k = clamp(b.t / b.T, 0, 1), dx = this.sx(b.tx) - this.sx(b.sx), dy = this.sy(b.ty) - this.sy(b.sy) - Math.cos(k * Math.PI) * Math.PI * (b.peak || 0) * PXY; a = (Math.round(Math.atan2(dy, dx) / Math.PI * 16) % 16 + 16) % 16; s = Math.floor(this.t * 18) % 3; }
    const f = ballSprite(a, s, clamp(Math.round(this.z || 3), 2, 4)); this.g.drawImage(f, x - 7, y - 7, 14, 14);
  },
  // A soft oval under each man by day; longer at dusk, and a crossed pair under the lights.
  shade(X, Y, r) {
    const g = this.g, oval = (x, y, w, h, c) => { g.fillStyle = c; g.beginPath(); g.ellipse(x, y, w, h, 0, 0, Math.PI * 2); g.fill(); };
    oval(X, Y, r + 2, 2.8, 'rgba(0,14,10,.16)'); oval(X, Y, r, 1.9, 'rgba(0,14,10,.22)'); if (r > 6 || this.wx !== 'clear') return;
    if (this.sky === 'dusk') oval(X + 9, Y, 10, 2, 'rgba(10,14,50,.2)'); else if (this.sky === 'night') { oval(X - 7, Y, 6, 1.6, 'rgba(4,8,30,.18)'); oval(X + 7, Y, 6, 1.6, 'rgba(4,8,30,.18)'); }
  },
  // Blades of turf, clumps of snow or a splash, thrown out from a spot.
  turf(x, y, n, way = 0) {
    const c = this.wx === 'snow' ? ['#ffffff', '#cfdde0'] : this.wx === 'rain' ? ['#bfe0f5', '#46603a'] : ['#6fb56a', '#5d4a2c'];
    for (let i = 0; i < n && this.parts.length < 140; i++) { const k = (i * .618) % 1, side = i % 2 ? 1 : -1; this.parts.push({ x: x + side * k * .7, y: y + (k - .5) * .5, vx: side * (.8 + k * 2.4) + way * 2, vy: -1.5 - ((i * .37) % 1) * 2.6, g: 13, l: .22 + k * .22, k: c[i % 3 === 0 ? 1 : 0], z: i % 4 === 0 ? 2 : 1 }); }
  }
});
{ const FALLS = { wrapped: [.68, 8], tripped: [.66, 9], blasted: [.62, 14], spun: [.74, 8], dragged: [.8, 9], lunge: [.5, 8], floored: [.72, 12], dive: [.62, 11], stretch: [.62, 8], layout: [.55, 10] }, old = F.moving;
  F.moving = function (e, ...a) {
    const pic = old.call(this, e, ...a), A = e.an; if (A && pic && !this.rp) { const f = FALLS[A.n]; if (f && !A.dust && A.t >= A.T * f[0]) { A.dust = 1; this.turf(e.x, e.y, f[1]); } else if ((A.n === 'cutup' || A.n === 'cutdown' || A.n === 'truck') && !A.dust) { A.dust = 1; this.turf(e.x, e.y, 7, e.vx > 0 ? -1 : 1); } } return pic;
  };
}
// Depth in the painted ground: the wall throws a shadow, the near and far edges fall off, and at night the middle sits in pools of light.
{ const old = F.paintField; F.paintField = function () {
  old.call(this); const c = this.field, g = c.getContext('2d'), top = this.standH + WALL, fade = (y0, y1, a, b) => { const q = g.createLinearGradient(0, y0, 0, y1); q.addColorStop(0, a); q.addColorStop(1, b); g.fillStyle = q; g.fillRect(0, y0, c.width, y1 - y0); };
  fade(top, top + 16, 'rgba(2,16,20,.34)', 'rgba(2,16,20,0)'); fade(VH - 46, VH, 'rgba(2,16,20,0)', 'rgba(2,16,20,.24)'); fade(top + 16, TOP + FIELD_H * .5, 'rgba(255,255,220,0)', 'rgba(255,255,220,.06)'); fade(TOP + FIELD_H * .5, VH - 46, 'rgba(255,255,220,.06)', 'rgba(255,255,220,0)');
  if (this.sky === 'night' || this.sky === 'dusk') { const night = this.sky === 'night'; if (!night) fade(top, VH, 'rgba(255,140,60,.12)', 'rgba(255,140,60,.04)'); else { fade(top, VH, 'rgba(6,10,44,.16)', 'rgba(6,10,44,.16)'); for (let x = 140; x < c.width; x += 420) { const q = g.createRadialGradient(x, TOP + FIELD_H / 2, 20, x, TOP + FIELD_H / 2, 230); q.addColorStop(0, 'rgba(235,245,255,.17)'); q.addColorStop(1, 'rgba(235,245,255,0)'); g.fillStyle = q; g.fillRect(x - 230, top, 460, VH - top); } } }
}; }
