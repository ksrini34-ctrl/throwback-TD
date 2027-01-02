// Everything around the play: the stands, the sidelines, the light, the weather and the marks left on the grass.
// It only draws and listens. Nothing in here changes how a play turns out.
const WALL = 5, SECT = 48; // the padded wall, and how wide a block of fans is (they move a block at a time)
// Which kind of day it is comes from the game itself, so a game picked up again looks the same.
const skyFor = G => G.sky ? G.sky : G.tut ? 'day' : L.phase === 'post' ? spin(G.h * 40 + G.a, 5) % 3 ? 'night' : 'dusk' : ['day', 'day', 'dusk', 'night'][spin(G.h * 40 + G.a, L.week || 0) % 4];
Object.assign(F, {
  dt: 0, hype: .2, joy: null, engs: 0,
  // ---- the mood in the building, once per frame ----
  scene() {
    this.dt = clamp(this.t - (this.tWas ?? this.t), 0, .05); this.tWas = this.t; const G = this.G, st = this.st, c = this.carrier, off = G.poss, home = off === 0, m = this.msg?.big || 0, K = st === 'kick' && this.K; let to = .16, joy = null;
    if (st === 'pre') to = !home && !this.ret && G.dn >= 3 ? .5 : home && G.dn >= 3 ? .1 : .2;
    else if (st === 'air') to = this.ball.d > 14 ? .5 : .3;
    else if (st === 'live') to = !this.passing && c && !c.sd && home ? clamp(.25 + (c.x - this.los - 5) * .025, .25, .85) : .28;
    else if (st === 'dead') { if (m) joy = m > 0 ? off : 1 - off; to = joy === 0 ? this.how === 'td' ? 1 : .8 : joy === 1 ? .06 : .25; }
    else if (K && K.said) { joy = K.good ? off : K.kind === 'punt' ? null : 1 - off; to = joy === 0 ? .85 : joy === 1 ? .06 : .3; }
    this.joy = joy; this.hype += (to - this.hype) * Math.min(1, this.dt * (to > this.hype ? 5 : .9)); SND.bed(this.rp ? .12 : this.hype, this.wx);
    let n = 0; if (st === 'live') for (const e of this.def || []) if (e.eng) n++; if (n > this.engs && !this.rp) SND.play('pads'); this.engs = n;
    if (st === 'pre' && !home && !this.ret && G.dn >= 3 && !this.rp && this.lineT > .5) { if (!this.clapped) SND.play('stomp'); this.clapped = 1; } else if (st !== 'pre') this.clapped = 0;
  },
  // ---- what a man does after the whistle: { f: frame, y: how high he jumps } ----
  party(e, S) {
    const kick = this.st === 'kick' && this.K.said && this.K.good; if (this.st !== 'dead' && !kick) return {}; const r = this.res || {}, id = [...String(e.p?.id ?? 0)].reduce((a, x) => a * 7 + x.charCodeAt(0), 0), beat = Math.floor(this.t * 5 + id * .37) % 2;
    if (kick) return e.sd || this.K.kind === 'punt' ? {} : { f: beat ? S.cheer : S.stand, y: beat * 2 };
    if (this.how === 'td') {
      if (e.sd) return { f: S.sad }; if (e !== this.carrier) return { f: beat ? S.cheer : S.stand, y: beat * 2 };
      const a = 2 - this.deadT, k = id % 4; if (k === 0) return a < .55 ? { f: S.spike[a < .32 ? 0 : 1] } : { f: S.flex[beat] }; return k === 1 ? { f: S.flex[beat] } : k === 2 ? { f: S.dance[beat] } : { f: S.cheer, y: Math.round(Math.abs(Math.sin(this.t * 7)) * 6) };
    }
    if (this.how === 'sack') return e.sd && e.p === r.tack ? { f: S.flex[beat] } : {}; if (this.how === 'int' && e.sd && e !== this.carrier && Math.hypot(e.vx, e.vy) < 2) return { f: beat ? S.cheer : S.stand, y: beat }; return {};
  },
  // A foot lands: a print in the snow, a splash in the wet, and a soft thud for the man with the ball.
  stepped(e, ball) {
    if (this.rp) return; if (this.wx === 'snow') this.scar(e.x, e.y, 3, 'rgba(120,150,168,.5)'); else if (this.wx === 'rain') { this.scar(e.x, e.y, 3, 'rgba(58,66,38,.22)'); if (this.parts.length < 90) for (const s of [-1, 1]) this.parts.push({ x: e.x + s * .15, y: e.y, vx: s * 1.6, vy: -2.4, g: 14, l: .2, k: '#bfe0f5' }); } if (ball) SND.play('step', this.wx === 'snow' ? 2 : this.wx === 'rain' ? 1 : 0);
  },
  scar(x, y, w, c) { const f = this.field; if (!f) return; const g = f.getContext('2d'); g.fillStyle = c; g.fillRect(Math.round(this.fx0 - x * PXX) - (w >> 1), this.sy(y), w, 1); },
  // One shadow by day, a long one at dusk, and a crossed pair under the lights.
  shade(X, Y, r) {
    const g = this.g; g.fillStyle = 'rgba(0,0,0,.26)'; g.fillRect(X - r, Y - 1, r * 2, 3); if (r > 6 || this.wx !== 'clear') return;
    if (this.sky === 'dusk') { g.fillStyle = 'rgba(10,14,50,.2)'; g.fillRect(X + 2, Y, 13, 2); g.fillRect(X + 9, Y - 1, 9, 2); } else if (this.sky === 'night') { g.fillStyle = 'rgba(4,8,30,.17)'; g.fillRect(X - 11, Y, 8, 2); g.fillRect(X + 3, Y, 8, 2); }
  },
  // ---- the stands ----
  // Fans are painted three times: sitting, up on their toes and arms in the air. Each block of seats then shows one of the three.
  paintCrowd(wd, H) {
    const h = T(this.G.h), a = T(this.G.a), night = this.sky === 'night', all = [], at = x => (129 - x) * PXX, rows = Math.max(3, Math.floor((H - 1) / 7)), odd = this.wx === 'snow' ? ['#e8edf2', '#b8c4d4'] : this.wx === 'rain' ? ['#e8d24a', '#6b86b8'] : ['#d9d9d9', '#7a7f97'];
    for (let r = 0; r < rows; r++) for (let x = r % 2 ? 3 : 0; x < wd; x += 7) { if (x % (SECT * 3) < 7 || chance(.05)) continue; const away = x > at(118) && x < at(101); all.push({ x, y: H - 7 * (rows - r), c: chance(.72) ? away ? a.c1 : h.c1 : pick([away ? a.c2 : h.c2, ...odd]), s: pick(SKIN), hr: chance(.4) ? away ? a.c2 : h.c2 : pick(['#17110f', '#3a2416', '#8a5427', '#c9a14a', '#d8dbe4']), far: (rows - 1 - r) / rows * (night ? .5 : .3), arms: chance(.8), sign: chance(.02) }); }
    return [0, 1, 2].map(f => { const c = document.createElement('canvas'); c.width = wd; c.height = H; const g = c.getContext('2d'), R = (k, x, y, w, q) => { g.fillStyle = k; g.fillRect(x, y, w, q); }; R(night ? '#0c1028' : '#1a2140', 0, 0, wd, H); for (let x = 0; x < wd; x += SECT * 3) { R(night ? '#232b4e' : '#465078', x, 0, 6, H); for (let y = 0; y < H; y += 3) R(night ? '#161c38' : '#303963', x, y, 6, 1); }
      for (const p of all) { const q = k => mix(k, '#0c1028', p.far), y = p.y - (f === 0 ? 0 : p.arms ? f : 1), up = f === 2 && p.arms; R(q(p.c), p.x + 1, y + 4, 5, 6); R(q(mix(p.c, '#000000', .22)), p.x + 5, y + 4, 1, 6); R(q(p.s), p.x + 2, y + 1, 3, 3); R(q(p.hr), p.x + 2, y, 3, 1); if (up) { R(q(p.s), p.x, y - 1, 1, 4); R(q(p.s), p.x + 6, y - 1, 1, 4); R(q(p.c), p.x, y + 3, 1, 2); R(q(p.c), p.x + 6, y + 3, 1, 2); } if (p.sign && f) { R('#f4f4f0', p.x - 3, y - 4, 13, 6); R(h.c1, p.x - 1, y - 2, 9, 2); } } return c; });
  },
  drawCrowd() {
    const g = this.g, x0 = this.VW + this.cx - this.fx0, H = this.standH, still = this.still, C = this.crowd, a = Math.max(0, Math.floor(-x0 / SECT)), b = Math.min(Math.ceil(C[0].width / SECT), Math.ceil((this.VW - x0) / SECT)), wave = this.st === 'idle' && this.G.sc[0] >= this.G.sc[1] ? (this.t * 7) % 90 : -9;
    for (let i = a; i < b; i++) { const X = i * SECT + SECT / 2, away = X > 11 * PXX && X < 28 * PXX, hy = away ? this.joy === 1 ? .9 : Math.min(.3, this.hype) : this.hype, r = spin(i, Math.floor(this.t * (hy > .55 ? 6 : 2.2) + i * .37)) % 100 / 100; let f = hy > .55 ? r < hy * .75 ? 2 : 1 : r < hy * .5 ? 1 : r > .985 ? 2 : 0; if (Math.abs(i - wave) < 1.5) f = 2; if (still) f = hy > .7 ? 2 : 0; const w = Math.min(SECT, C[0].width - i * SECT); if (w > 0) g.drawImage(C[f], i * SECT, 0, w, H, x0 + i * SECT, 0, w, H); }
    if (this.sky === 'night' && !still && (this.st === 'air' || this.st === 'kick' || this.hype > .5)) { const k = Math.floor(this.t * 14); g.fillStyle = '#ffffff'; for (let i = 0; i < 3; i++) { const X = spin(k, i) % this.VW, Y = 2 + spin(k, i + 9) % (H - 5); g.fillRect(X, Y, 2, 2); g.fillRect(X - 1, Y, 4, 1); } } // cameras going off
  },
  // Players and coaches on the sideline. The ones whose team just did something good jump up and down.
  drawBench() {
    const g = this.g, x0 = this.VW + this.cx - this.fx0, still = this.still; for (const p of this.bench) { const X = x0 + p.x; if (X < -14 || X > this.VW + 14) continue; let s = p.f, y = 0; if (p.sd === this.joy && p.up) { const b = Math.floor(this.t * 6 + p.x) % 2; s = still || b ? p.up : p.f; y = !still && b ? 2 : 0; } g.drawImage(s, X - 10, p.y - s.h + 2 - y, s.w, s.h); }
  },
  // ---- the ground: painted once, then slid along, which keeps play smooth on phones ----
  paintField() {
    const X = 9, c = this.field = document.createElement('canvas'), wd = (120 + X * 2) * PXX; c.width = wd; c.height = VH; const g = c.getContext('2d'), h = T(this.G.h), aw = T(this.G.a), snow = this.wx === 'snow', rain = this.wx === 'rain', at = x => Math.round((120 + X - x) * PXX), B = TOP + FIELD_H, R = (k, x, y, w, q) => { g.fillStyle = k; g.fillRect(Math.round(x), Math.round(y), w, q); }, big = z => g.font = `${z}px "Jersey 15", "Arial Narrow", sans-serif`;
    this.sky = skyFor(this.G); this.still = this.still; this.fx0 = (120 + X) * PXX; const S = Math.max(0, Math.round((TOP - 54) * .8)), H = this.standH = 21 + S, G0 = H + WALL; this.crowd = this.paintCrowd(wd, H);
    const G1 = snow ? '#d3e2d7' : rain ? '#2a7d55' : '#2f8a5b', G2 = snow ? '#c7d8cc' : rain ? '#236e49' : '#277a4f', G3 = snow ? '#e6efe8' : '#3a9868', G4 = snow ? '#b7cbbd' : '#226e46';
    // the wall in front of the stands, in padded panels
    const wall = Math.abs(lum(h.c1) - .35) > .3 ? mix(h.c1, '#5a6480', .35) : h.c1; for (let x = 0; x < wd; x += 28) { R(wall, x, H, 27, WALL); R(mix(wall, '#000000', .35), x + 27, H, 1, WALL); } R('#c3cad6', 0, H, wd, 1); R(mix(wall, '#000000', .4), 0, H + WALL - 1, wd, 1);
    // grass, one shade every ten yards, thinner between the hashes where most of the play is
    R(G1, 0, G0, wd, VH - G0); for (let x = -10; x < 130; x += 20) R(G2, at(x + 10), G0, 10 * PXX, VH - G0); for (let i = 0; i < wd * 1.3; i++) R(chance(.5) ? G3 : G4, rnd(0, wd), rnd(G0, VH), 2, 1);
    g.globalAlpha = snow ? .16 : .22; for (let i = 0; i < wd * .8; i++) R(chance(.6) ? '#b9b46a' : '#7d8a4a', at(60 + gauss(0, 24)), TOP + FIELD_H * (.5 + gauss(0, .11)), ri(1, 3), 1); g.globalAlpha = 1;
    if (rain) { g.globalAlpha = .16; for (let i = 0; i < 90; i++) { const x = rnd(0, wd), y = rnd(TOP, B), w = ri(10, 34); R('#0d3a44', x, y, w, 3); R('#cfeaf5', x + 3, y, w >> 1, 1); } g.globalAlpha = 1; }
    if (snow) for (const y of [G0, VH - 5]) for (let x = 0; x < wd; x += 6) R('#f4f8fa', x, y, 6, ri(1, 4)); // swept up against the wall
    for (const y of [TOP - 10, B + 12]) for (let x = 0; x < wd; x += 16) R('#e0c02c', x, y, 11, 2);
    // the benches, coaches and photographers: shadows here, the people are drawn live
    const kh = kits(this.G.h, this.G.a), put = (x, y, f, sd, up) => { R('rgba(0,0,0,.25)', x - 5, y - 1, 10, 3); this.bench.push({ x: Math.round(x), y, f, sd, up }); }; this.bench = [];
    for (const [k, x0, sd] of [[kh[0], 66, 0], [kh[1], 26, 1]]) { R('#2f6fd6', at(x0 + 20), 35 + S, 20 * PXX - 30, 6); R('#9cc4ff', at(x0 + 20), 34 + S, 20 * PXX - 30, 2); for (let i = 0; i < 24; i++) { const m = manSprites(k, ri(0, 3))[chance(.5) ? 'l' : 'r']; put(at(x0 + 1 + i * .74 + rnd(0, .4)), ri(43, 49) + S, chance(.2) ? m.ready : m.stand, sd, m.cheer); } R('#f08a24', at(x0 + 8), 36 + S, 16, 12); R('#c8650f', at(x0 + 8) + 13, 36 + S, 3, 12); R('#ffffff', at(x0 + 8) + 1, 40 + S, 14, 2); }
    for (let x = -4; x < 124; x += rnd(1.4, 3.4)) if (!((x > 25 && x < 46) || (x > 65 && x < 86))) { const kind = chance(.2) ? 'camera' : chance(.12) ? 'chain' : chance(.25) ? 'coach' : 'staff'; put(at(x), ri(42, 49) + S, crewSprite(kind, ri(0, 3), kind === 'coach' ? pick([h.c1, aw.c1]) : pick(['#d9dde6', '#3b425e', '#e0662a', '#7a2f3d', h.c1]), chance(.5))); }
    this.bench.sort((p, q) => p.y - q.y); for (let x = 10; x <= 110; x += 10) for (const y of [TOP - 14, B + 6]) { R('#7a3208', at(x) - 4, y, 9, 8); R('#ff8a2a', at(x) - 3, y, 7, 6); R('#ffc08a', at(x) - 3, y, 7, 1); }
    // end zones, with a faint slant woven into the paint
    for (const z of [0, 110]) { R(h.c1, at(z + 10), TOP, 10 * PXX, FIELD_H); g.save(); g.beginPath(); g.rect(at(z + 10), TOP, 10 * PXX, FIELD_H); g.clip(); g.globalAlpha = .09; for (let i = 0; i < FIELD_H + 10 * PXX; i += 24) for (let j = 0; j < 10 * PXX; j += 2) R(lum(h.c1) > .5 ? '#000000' : '#ffffff', at(z + 10) + j, TOP + i - j, 2, 12); g.restore(); g.globalAlpha = .12; for (let i = 0; i < 700; i++) R(chance(.5) ? '#ffffff' : '#000000', at(z + 10) + rnd(0, 10 * PXX), rnd(TOP, B), 2, 1); g.globalAlpha = snow ? .6 : 1; g.save(); g.translate(at(z + 5), TOP + FIELD_H / 2); g.rotate(z ? -Math.PI / 2 : Math.PI / 2); big(78); g.textAlign = 'center'; g.fillStyle = Math.abs(lum(h.c1) - lum(h.c2)) > .2 ? h.c2 : inkOn(h.c1); g.fillText((z ? h.name : h.city).toUpperCase(), 0, 26, FIELD_H - 24); g.restore(); g.globalAlpha = 1; }
    // the home team's helmet, painted at midfield
    const lid = flipX(bake(HELMET, helmetPal(h))), z = 4; g.imageSmoothingEnabled = false; g.globalAlpha = snow ? .28 : .42; g.drawImage(lid, at(60) - lid.width * z / 2, TOP + FIELD_H / 2 - lid.height * z / 2, lid.width * z, lid.height * z); g.globalAlpha = 1;
    // lines and numbers; the far numbers face the far stands
    const w = snow ? '#8fa8b5' : '#e8f2e2'; for (let x = 10; x <= 110; x += 5) R(w, at(x) - (x % 100 === 10 ? 1 : 0), TOP, x % 10 ? 1 : 2, FIELD_H); for (let x = 11; x < 110; x++) if (x % 5) for (const y of [0, .4 * W - .3, .6 * W - .3, W - .6]) R(w, at(x), TOP + y * PXY, 1, 4);
    g.textAlign = 'center'; big(30); for (let x = 20; x <= 100; x += 10) { const n = String(x <= 60 ? x - 10 : 110 - x), a = x === 60 ? 0 : x > 60 ? -1 : 1; for (const far of [1, 0]) { g.save(); g.translate(at(x), TOP + (far ? .2 : .8) * FIELD_H); if (far) g.rotate(Math.PI); g.fillStyle = w; const s = far ? -1 : 1; g.fillText(n[0], -10, 10); g.fillText(n[1], 12, 10); g.fillText(n[0], -9, 10); g.fillText(n[1], 13, 10); if (a) { const q = -a * s * -27; for (let i = 0; i < 4; i++) g.fillRect(q + Math.sign(q) * i, -4 + i, 1, 8 - i * 2); } g.restore(); } }
    R(w, at(120) - 4, TOP - 4, 120 * PXX + 8, 4); R(w, at(120) - 4, B, 120 * PXX + 8, 4); R(w, at(120) - 4, TOP, 4, FIELD_H); R(w, at(0), TOP, 4, FIELD_H);
    for (const x of [0, 10, 110, 120]) for (const y of [TOP - 6, B - 2]) R('#ff7a1a', at(x) - 1, y, 3, 6); this.glow(g, wd, G0);
  },
  // Light over the finished field. Kept faint, because reading the play comes first.
  glow(g, wd, y0) {
    const h = VH - y0; if (this.sky === 'dusk' && this.wx === 'clear') { g.fillStyle = 'rgba(255,140,50,.1)'; g.fillRect(0, y0, wd, h); g.fillStyle = 'rgba(12,16,60,.17)'; for (let x = 0; x < wd; x += 2) { const e = TOP + FIELD_H * (.3 + .05 * (Math.floor(x / 210) % 3)); g.fillRect(x, y0, 2, Math.round(e - y0)); } } // the stand's shadow
    if (this.sky === 'night') { g.fillStyle = `rgba(6,10,52,${this.wx === 'snow' ? .13 : .24})`; g.fillRect(0, y0, wd, h); for (let x = 7 * PXX; x < wd; x += 25 * PXX) for (const [r, a] of [[230, .035], [165, .04], [100, .045]]) { g.fillStyle = `rgba(255,250,214,${a})`; const m = Math.round(TOP + FIELD_H / 2); for (let Y = Math.max(y0, m - Math.round(r * .8)); Y < Math.min(VH, m + r * .8); Y += 2) { const s = Math.round(Math.sqrt(Math.max(0, r * r - ((Y - m) / .8) ** 2)) / 2) * 2; g.fillRect(x - s, Y, s * 2, 2); } } }
    else if (this.wx !== 'clear') { g.fillStyle = 'rgba(30,44,84,.09)'; g.fillRect(0, y0, wd, h); }
  },
  drawField() {
    const g = this.g; if (!this.field) this.paintField(); g.fillStyle = '#141a33'; g.fillRect(0, 0, this.VW, VH); g.drawImage(this.field, this.VW + this.cx - this.fx0, 0); this.drawCrowd(); this.drawBench();
    if (this.ents.length && this.st !== 'idle' && this.st !== 'kick' && !this.ret) { for (const [x,c] of [[this.los,'#78c8ff'],[this.los+this.togo,'#ffdc49']]) { if(x>=109.5&&x!==this.los) continue; const px=this.sx(x); g.fillStyle='rgba(0,0,0,.55)'; g.fillRect(px-2,TOP,7,FIELD_H);g.fillStyle=c; g.fillRect(px,TOP,3,FIELD_H); } }
    this.drawPosts();
  },
  // ---- weather: three depths, so near drops fall faster and look bigger ----
  weather() {
    if (this.wx === 'clear') return; const g = this.g, snow = this.wx === 'snow', V = this.VW, n = Math.round(clamp(V * VH / (snow ? 1900 : 1500), 60, 230)), t = this.still ? 0 : this.t, wrap = (a, m) => (a % m + m) % m;
    for (let i = 0; i < n; i++) {
      const d = i % 3, r = spin(i, 3), x0 = r % V, y0 = (r >>> 12) % VH;
      if (snow) { const y = wrap(y0 + t * (16 + d * 13), VH), x = wrap(x0 + t * (8 + d * 7) + Math.sin(i + t * 1.3) * 7, V); if (y > this.standH + WALL && d) { g.fillStyle = 'rgba(70,100,125,.4)'; g.fillRect(x | 0, (y | 0) + 1, d + 1, d); } g.fillStyle = '#ffffff'; g.fillRect(x | 0, y | 0, d ? 2 : 1, d ? 2 : 1); if (d === 2) g.fillRect(x | 0, (y | 0) - 1, 1, 1); }
      else { const s = 250 + d * 90, y = wrap(y0 + t * s, VH + 12) - 12, x = wrap(x0 - t * s * .22, V); g.fillStyle = `rgba(205,228,255,${.22 + d * .14})`; g.fillRect((x | 0) + 1, y | 0, 1, 3 + d); g.fillRect(x | 0, (y | 0) + 3 + d, 1, 3 + d); }
    }
    if (!snow && t) { const k = Math.floor(t * 11); g.fillStyle = 'rgba(225,240,255,.5)'; for (let i = 0; i < V / 22; i++) { const s = spin(k + i * 7, i), x = s % V, y = TOP - 20 + (s >>> 11) % (VH - TOP + 20), o = (k + i) % 2 + 1; g.fillRect(x - o - 1, y, 2, 1); g.fillRect(x + o, y, 2, 1); if (o === 1) g.fillRect(x, y - 2, 1, 2); } }
  },
});
