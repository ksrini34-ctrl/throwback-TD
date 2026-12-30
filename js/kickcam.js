// Field goals and extra points, seen from behind the kicker. Only the picture lives here: power, aim, wind and the result are worked out in js/field.js.
// The camera stands behind the ball and looks at the posts, then follows the kick toward them. Punts keep the side view.
// On this view the kicker's left is the side with the higher y, so a kick with K.off above 0 goes left.
const KC = { back: 20, end: 34, h: 5.2, wall: 131, side: 8, bar: 3.33, top: 13.3, roof: 18, fan: 10 }; // yards: camera behind the ball, how close it gets to the posts, its height, the stands, the posts. fan: crowd pixels per yard
const kcWide = K => Math.max(.75, K.d / 38); // how far the aim is stretched at the posts on a kick this long (the same sum as kickTap)

// A player from behind (or from the front), 26 by 38, drawn once per kit and pose. His feet stand on row 36.
function kcMan(k, sk, pose, front, num) {
  const id = ['kc', k.j, k.h, k.s, k.p, sk, pose, front ? 1 : 0, num].join(); if (ART[id]) return ART[id];
  const c = document.createElement('canvas'), o = document.createElement('canvas'); c.width = o.width = 26; c.height = o.height = 38; const g = c.getContext('2d'), R = (f, x, y, w, h) => { g.fillStyle = f; g.fillRect(x, y, w, h); }, dark = (a, t = .25) => mix(a, '#000000', t), lite = (a, t = .2) => mix(a, '#ffffff', t);
  const S = SKIN[sk] || SKIN[0], sock = lum(k.p) > .6 ? k.j : '#f4f4f0', ref = k.ref, d = { stance: 9, block: 3, kneel: 11, leap: -2 }[pose] || 0;
  // legs: x of the hip, how far the foot is out, how much shorter the leg looks (it is swung toward or away from us)
  const leg = (x, out, cut) => { const n = 14 - d - cut, y = 22 + d; R(k.p, x, y, 5, Math.ceil(n * .55)); R(dark(k.p, .18), x + (x < 13 ? 0 : 4), y, 1, Math.ceil(n * .55)); R(sock, x + out, y + Math.ceil(n * .55), 4, Math.max(1, n - Math.ceil(n * .55) - 2)); R('#1b2030', x + out - (out < 0 ? 1 : 0), y + n - 2, 5, 2); };
  const [L1, L2] = { runa: [[7, 0, 0], [14, 0, 5]], runb: [[7, 0, 5], [14, 0, 0]], wind: [[7, 0, 0], [15, 2, 6]], strike: [[7, 0, 0], [12, -3, 4]], stance: [[5, -1, 0], [16, 2, 0]], block: [[6, -1, 0], [15, 2, 0]], leap: [[7, 0, 3], [14, 0, 1]], kneel: [[6, -1, 0], [15, 1, 1]] }[pose] || [[7, 0, 0], [14, 0, 0]]; leg(...L1); leg(...L2);
  R(k.p, 7, 20 + d, 12, 4); R(ref ? '#15181f' : dark(k.p, .3), 7, 20 + d, 12, 1); // hips and belt
  R(k.j, 7, 12 + d, 12, 9); R(k.j, 5, 11 + d, 16, 4); R(lite(k.j), 6, 11 + d, 14, 1); R(dark(k.j), 7, 15 + d, 1, 5); R(dark(k.j), 18, 15 + d, 1, 5);
  if (ref) for (let x = 6; x < 21; x += 4) R('#15181f', x, 11 + d, 2, 9); else if (num !== undefined) { const a = String(num), ink = lum(k.j) > .6 ? dark(k.h, .15) : '#ffffff', x0 = 13 - (a.length * 4 - 1 >> 1); [...a].forEach((q, i) => DIGIT[q].forEach((b, y) => { for (let x = 0; x < 3; x++) if (b >> 2 - x & 1) R(ink, x0 + i * 4 + x, 14 + d + y, 1, 1); })); }
  const arm = (s, up) => { const x = s < 0 ? 4 : 19; if (up === 2) { R(k.j, x, 7 + d, 3, 6); R(S, x, 1 + d, 3, 6); } else if (up === 1) { R(k.j, s < 0 ? 2 : 20, 12 + d, 4, 3); R(S, s < 0 ? -1 : 23, 11 + d, 4, 3); } else { R(k.j, x, 12 + d, 3, 5); R(k.s, x, 16 + d, 3, 1); R(S, x, 17 + d, 3, pose === 'stance' ? 8 : 5); } }, [A, B] = { cheer: [2, 2], leap: [2, 2], strike: [1, 1], wind: [1, 0], block: [1, 1] }[pose] || [0, 0]; arm(-1, A); arm(1, B);
  const y = 2 + d; if (ref) { R(S, 9, y + 3, 8, 7); R('#15181f', 9, y + 1, 8, 3); if (front) R('#15181f', 8, y + 4, 10, 1); } else { // helmet
    R(k.h, 9, y, 8, 10); R(k.h, 8, y + 2, 10, 7); R(lite(k.h, .32), 10, y + 1, 2, 2); R(dark(k.h), 8, y + 8, 10, 1); R(k.s, 12, y, 2, front ? 4 : 9); if (front) { R(S, 10, y + 4, 6, 4); R('#cfd4d8', 9, y + 6, 8, 1); R('#cfd4d8', 9, y + 8, 8, 1); R('#cfd4d8', 12, y + 5, 1, 4); }
  }
  const O = o.getContext('2d'), s = document.createElement('canvas'); s.width = 26; s.height = 38; const q = s.getContext('2d'); q.drawImage(c, 0, 0); q.globalCompositeOperation = 'source-in'; q.fillStyle = '#0d1226'; q.fillRect(0, 0, 26, 38); for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) O.drawImage(s, a, b); O.drawImage(c, 0, 0); return ART[id] = o;
}
const KC_REF = { j: '#f4f4f0', h: '#15181f', s: '#15181f', p: '#20242e', ref: 1 };

Object.assign(F, {
  // Where a spot on the field (x, y) and a height z in yards land on the screen: [x, y, pixels per yard there].
  kcAt(x, y, z = 0) { const c = this.kc, s = c.f / Math.max(.6, x - c.x); return [this.VW / 2 - (y - MID) * s, c.hy + (KC.h - z) * s, s]; },
  // Where the ball is, q being the share of the way to the posts (1 is there).
  kcBall(q) {
    const K = this.K, land = K.short ? (K.end - K.x) / K.d : 1.25, over = 6.6 - K.d * .02, c = K.short ? 40 / land ** 2 : over / (land - 1), blow = K.wind * .2 * kcWide(K), post = !K.short && Math.abs(K.off) >= POST && Math.abs(K.off) < POST + .45, s = Math.min(q, land), z = Math.max(.12, c * s * (land - s));
    let x = K.x + K.d * s, y = MID + (K.off - blow) * s + blow * s * s; if (post) { const e = Math.sign(K.off) * (POST + .1); y += (MID + e - y) * clamp((s - .8) / .2, 0, 1); if (s > 1) { x = 120 - (s - 1) * 26; y = MID + e + Math.sign(K.off) * (s - 1) * 14; } } // off the post and back
    return [Math.min(x, KC.wall - .8), y, z];
  },
  kcDraw() {
    const g = this.g, K = this.K, VW = this.VW, fly = K.ph === 2 ? Math.max(0, K.t - KICK_T) : 0, q = fly ? fly / K.dur * (122 - K.x) / K.d : 0, e = clamp(q, 0, 1); if (!this.field) this.paintField();
    const x0 = K.x - KC.back, x1 = K.d < 37 ? K.x - 8 : 120 - KC.end; /* on a short kick it stays behind the men, on a long one it flies over them */ this.kc = { x: x0 + (x1 - x0) * e * e * (3 - 2 * e), f: VH * 1.44, hy: Math.round(VH * .42) };
    this.kcStands(); this.kcGrass(); if (K.ph < 2) this.kcAim(0);
    const ball = K.ph === 2 && fly > 0 ? this.kcBall(q) : [K.x, MID, .3], all = []; // everything that stands up, far to near
    const men = this.ents.map(m => [m.x, () => this.kcBody(m)]); all.push([120, () => this.kcPosts()], [ball[0], () => this.kcFlight(q, ball, fly)], ...men);
    for (const s of [-1, 1]) all.push([120.6, () => this.kcSprite(kcMan(KC_REF, 0, K.said && K.good && !K.short ? 'cheer' : 'stand', 1), 120.6, MID + s * (POST + 1.6), 0)]);
    all.sort((a, b) => b[0] - a[0]).forEach(a => a[1]()); if (K.ph < 2) this.kcAim(1);
    this.kcWords();
  },
  // ---- the building ----
  kcStands() {
    const g = this.g, c = this.kc, VW = this.VW, mid = VW / 2, sky = this.sky, D = KC.wall - c.x, s = c.f / D, edge = MID + KC.side, H = this.standH, tier = H / KC.fan, n = Math.ceil((KC.roof - 1.3) / tier), wall = T(this.G.h).c1, still = this.still || !POL.prefs.motion;
    const cols = this.G.wx !== 'clear' ? ['#5d6b80', '#7d8a9c', '#98a3b1'] : { night: ['#070b1f', '#0e1534', '#18224a'], dusk: ['#3a3568', '#b0587a', '#f0965a'] }[sky] || ['#4d9fe0', '#7dbdec', '#b4dcf4']; cols.forEach((k, i) => { g.fillStyle = k; g.fillRect(0, Math.round(i * c.hy / 3), VW, Math.ceil(c.hy / 3) + 1); });
    const Y = (z, s) => Math.round(c.hy + (KC.h - z) * s), fan = (i, t) => { const r = spin(i * 7 + t, Math.floor(this.t * (this.hype > .55 ? 6 : 2.2) + i * .37 + t * .6)) % 100 / 100; return still ? this.hype > .7 ? 2 : 0 : this.hype > .55 ? r < this.hype * .75 ? 2 : 1 : r < this.hype * .5 ? 1 : 0; }, shade = t => `rgba(8,12,34,${(sky === 'night' ? .12 : .04) + t * .05})`, C = this.crowd, full = C[0].width, sets = Math.floor(full / SECT / 3) * 2, seat = i => { const j = (i % sets + sets) % sets; return (Math.floor(j / 2) * 3 + 1 + j % 2) * SECT; }; // seat: a block of fans with no aisle in it
    // behind the posts
    const wide = Math.min(mid, edge * s), left = Math.floor(mid - wide), right = Math.ceil(mid + wide), bw = SECT * s / KC.fan;
    for (let t = n - 1; t >= 0; t--) { const y1 = Y(1.3 + t * tier, s), y0 = Y(1.3 + (t + 1) * tier, s); if (y1 < 0) continue; for (let i = Math.floor((left - mid) / bw); mid + i * bw < right; i++) { const u = seat(i + 9 + t * 5), w = Math.min(SECT, full - u), X = Math.round(mid + i * bw); g.drawImage(C[fan(i + 40, t)], u, 0, w, H, X, y0, Math.round(mid + (i + 1) * bw) - X, y1 - y0); } g.fillStyle = shade(t); g.fillRect(left, y0, right - left, y1 - y0); g.fillStyle = 'rgba(10,14,34,.55)'; g.fillRect(left, y1 - 1, right - left, 1); }
    g.fillStyle = wall; g.fillRect(left, Y(1.3, s), right - left, Y(0, s) - Y(1.3, s) + 1); g.fillStyle = '#c3cad6'; g.fillRect(left, Y(1.3, s), right - left, 1); for (let y = -edge; y < edge; y += 4) { g.fillStyle = 'rgba(0,0,0,.3)'; g.fillRect(Math.round(mid + y * s), Y(1.3, s) + 1, 1, Y(0, s) - Y(1.3, s)); }
    // down both sidelines, three pixels at a time
    for (let o = Math.floor(edge * s); o < mid + 3; o += 3) { const p = (o + 1.5) / edge, x = c.x + c.f / p, v = x * KC.fan + 960, u = Math.floor(seat(Math.floor(v / SECT)) + v % SECT), sw = clamp(Math.round(KC.fan * (c.f / p - c.f / ((o + 4.5) / edge))), 1, SECT - Math.floor(v % SECT)); for (const d of [-1, 1]) { const X = Math.round(d < 0 ? mid - o - 3 : mid + o); for (let t = n - 1; t >= 0; t--) { const y1 = Y(1.3 + t * tier, p), y0 = Y(1.3 + (t + 1) * tier, p); if (y1 < 0) continue; g.drawImage(C[fan(Math.floor(u / SECT) + (d > 0 ? 9 : 0), t)], u, 0, sw, H, X, y0, 3, y1 - y0); g.fillStyle = shade(t + 1.5); g.fillRect(X, y0, 3, y1 - y0); } g.fillStyle = mix(wall, '#000000', .2); g.fillRect(X, Y(1.3, p), 3, Y(0, p) - Y(1.3, p) + 1); g.fillStyle = '#c3cad6'; g.fillRect(X, Y(1.3, p), 3, 1); } }
    // the light towers
    if (!T(this.G.h).dome) for (const d of [-1, 1]) { const X = Math.round(mid + d * 19 * s), y = Y(KC.roof + 5, s), w = Math.round(5 * s), h = Math.round(2 * s); if (y < -h) continue; g.fillStyle = '#2a3150'; g.fillRect(X - 1, y, 3, Y(KC.roof - 1, s) - y); g.fillRect(X - (w >> 1), y, w, h); g.fillStyle = sky === 'day' ? '#dfe6ee' : '#fff8d8'; for (let j = 0; j < 2; j++) for (let i = 0; i < 5; i++) g.fillRect(Math.round(X - w / 2 + 2 + i * (w - 3) / 5), y + 2 + Math.round(j * h / 2), Math.max(1, Math.round(w / 5) - 2), Math.max(1, (h >> 1) - 2)); }
    if (sky === 'night' && !still) { const k = Math.floor(this.t * 14); g.fillStyle = '#ffffff'; for (let i = 0; i < 4; i++) { const X = spin(k, i) % VW, y = Y(3, s) - spin(k, i + 9) % Math.max(5, Math.round(12 * s)); if (y > 0) { g.fillRect(X, y, 2, 2); g.fillRect(X - 1, y, 4, 1); } } } // cameras going off
  },
  // ---- the ground: the same painted field, turned to face upfield and laid down a row at a time ----
  kcGrass() {
    const g = this.g, c = this.kc, VW = this.VW, X9 = 129, h = TOP + FIELD_H + 6; if (this.kcOf !== this.field) { const o = document.createElement('canvas'); o.width = VH; o.height = Math.min(this.field.width, 104 * PXX); const q = o.getContext('2d'); q.translate(VH, 0); q.rotate(Math.PI / 2); q.drawImage(this.field, 0, 0); this.kcOf = this.field; this.kcTex = o; }
    const tex = this.kcTex, a0 = VH - h, aw = h - TOP + 4, y0 = Math.floor(c.hy + KC.h * c.f / (KC.wall - c.x)); g.imageSmoothingEnabled = true;
    for (let Y = y0; Y < VH; Y++) {
      const s = (Y + .5 - c.hy) / KC.h, x = c.x + c.f / s, u = clamp((X9 - x) * PXX, 0, tex.height - 1), n = clamp((c.f / ((Y - c.hy) / KC.h) - c.f / ((Y + 1 - c.hy) / KC.h)) * PXX, 1, tex.height - u), X = VW / 2 + (MID - (VH - a0 - TOP) / PXY) * s, w = aw / PXY * s;
      if (X > 0) g.drawImage(tex, a0, u, 1, n, 0, Y, Math.ceil(X), 1); if (X + w < VW) g.drawImage(tex, a0, u, 1, n, Math.floor(X + w), Y, Math.ceil(VW - X - w), 1); g.drawImage(tex, a0, u, aw, n, X, Y, w, 1);
    }
    g.imageSmoothingEnabled = false;
  },
  // ---- the men ----
  kcSprite(f, x, y, up) { const g = this.g, [X, Y, s] = this.kcAt(x, y), k = s / 15.5; const near = clamp((x - this.kc.x - 9) / 5, 0, 1); if (!near) return; g.globalAlpha = near; const w = Math.round(26 * k), h = Math.round(38 * k); g.fillStyle = 'rgba(0,0,0,.28)'; g.fillRect(Math.round(X - 9 * k), Math.round(Y - k), Math.round(18 * k), Math.max(2, Math.round(2.4 * k))); g.drawImage(f, Math.round(X - w / 2), Math.round(Y - 36 * k - up * s), w, h); g.globalAlpha = 1; }, // men the camera passes fade out
  kcBody(m) {
    const K = this.K, on = K.ph === 2, t = K.t, kit = this.kit[m.sd ? 1 - this.G.poss : this.G.poss], won = K.said && K.good, beat = Math.floor(this.t * 5 + m.hy) % 2; let pose = 'stand', up = 0;
    if (m.r === 'K') pose = !on ? 'stand' : t < KICK_T * .7 ? Math.floor(t * 11) % 2 ? 'runa' : 'runb' : t < KICK_T ? 'wind' : t < KICK_T + .5 ? 'strike' : won && beat ? 'cheer' : 'stand'; else if (m.r === 'H') pose = won && beat ? 'cheer' : won ? 'stand' : 'kneel'; else if (!on || t < KICK_T - .12) pose = 'stance';
    else if (!m.sd) pose = won ? beat ? 'cheer' : 'stand' : 'block'; else { const l = (t - KICK_T + .1 - Math.abs(m.hy * 7 % 3) * .05) / .62; pose = l > 0 && l < 1 ? 'leap' : 'block'; if (pose === 'leap') up = Math.sin(l * Math.PI) * .9; if (K.said) pose = K.good ? 'stand' : 'cheer'; }
    if (won && pose === 'cheer') up = .12; this.kcSprite(kcMan(kit, m.p?.sk || 0, pose, m.sd, m.p?.num ?? spin(m.p?.id || 0, 4) % 89 + 10), m.x, m.y, up);
  },
  // ---- the posts: a padded base behind the end line, a neck that reaches forward, the crossbar and two uprights with ribbons ----
  kcPosts() {
    const g = this.g, K = this.K, win = POL.prefs.motion && K.said && K.good && Math.floor(this.t * 8) % 2, y0 = win ? '#fff6b8' : '#ffd23f', [L, B, s] = this.kcAt(120, MID + POST, KC.bar), [R] = this.kcAt(120, MID - POST), U = Math.round(this.kcAt(120, MID, KC.top)[1]), [bx, by, bs] = this.kcAt(122, MID), w = Math.max(3, Math.round(s * .3)), b = Math.round(B), l = Math.round(L), r = Math.round(R), m = Math.round(bx), hc = T(this.G.h).c1;
    const pole = (x, y, w, h, up) => { g.fillStyle = '#4a3300'; g.fillRect(x - 1, y - 1, w + 2, h + 2); g.fillStyle = '#c98f14'; g.fillRect(x, y, w, h); g.fillStyle = y0; if (up) g.fillRect(x, y, Math.ceil(w / 2), h); else g.fillRect(x, y, w, Math.ceil(h / 2)); };
    g.fillStyle = 'rgba(0,0,0,.3)'; g.fillRect(m - Math.round(bs), Math.round(by) - 1, Math.round(bs * 2), 3); pole(m - (w >> 1), b, w, Math.round(by) - b, 1); const pad = Math.round(bs * 2), pw = Math.round(bs * .9); g.fillStyle = '#0a1030'; g.fillRect(m - (pw >> 1) - 1, Math.round(by) - pad - 1, pw + 2, pad + 2); g.fillStyle = hc; g.fillRect(m - (pw >> 1), Math.round(by) - pad, pw, pad); g.fillStyle = 'rgba(255,255,255,.3)'; g.fillRect(m - (pw >> 1), Math.round(by) - pad, Math.max(1, pw >> 2), pad);
    for (const x of [l - w, r]) { pole(x, U, w, b - U, 1); g.fillStyle = '#ff6b2c'; const blow = K.wind > 0 ? -1 : 1, n = Math.max(3, Math.round(s * .7)), f = Math.round(Math.sin(this.t * 5 + x)); g.fillRect(blow > 0 ? x + w : x - n, U + 1, n, 2); g.fillRect(blow > 0 ? x + w + n : x - n * 2, U + 1 + f, n, 2); }
    pole(l - w, b - (w >> 1), r - l + w * 2, w, 0);
  },
  // ---- the ball ----
  kcFlight(q, [x, y, z], fly) {
    const g = this.g, K = this.K, [X, Y, s] = this.kcAt(x, y, z), [, G0] = this.kcAt(x, y), r = Math.max(2, Math.round(s * .3)); if (fly > 0) { for (let i = 14; i > 0; i--) { const p = q - i * .018; if (p < 0 || q > 1.02) continue; const [a, b] = this.kcAt(...this.kcBall(p)); g.fillStyle = `rgba(255,255,255,${.75 - i * .05})`; g.fillRect(Math.round(a) - 1, Math.round(b) - 1, 3, 3); } }
    g.fillStyle = 'rgba(0,0,0,.32)'; g.fillRect(Math.round(X) - r, Math.round(G0), r * 2 + 1, 2); const down = z < .2 && fly > 0; this.drawKicked(Math.round(X), Math.round(Y), fly > 0 && !down ? Math.min(q, 1.3) * (4 + K.d * .06) : .25, 0, clamp(Math.round(s * .3) - 4, 2, 3));
    if (fly > 0 && fly < .3) for (let i = 0; i < 12; i++) { const a = i * 2.4, v = (1.5 + i % 4) * fly * 14, [bx, by] = this.kcAt(K.x, MID); g.fillStyle = i % 3 ? this.wx === 'snow' ? '#ffffff' : ['#3d7f35', '#8cc872', '#a08c5b'][i % 3] : '#ffffff'; g.fillRect(Math.round(bx + Math.cos(a) * v), Math.round(by - Math.abs(Math.sin(a)) * v + fly * fly * 200), 2, 2); } // turf
  },
  // ---- aiming: the lane to the posts on the grass, then a line to where the kick is pointed ----
  kcAim(top) {
    const g = this.g, K = this.K, [X, Y] = this.kcAt(K.x, MID); if (!top) { const [l, y] = this.kcAt(120, MID + POST), [r] = this.kcAt(120, MID - POST); g.fillStyle = 'rgba(255,255,255,.15)'; g.beginPath(); g.moveTo(X, Y); g.lineTo(l, y); g.lineTo(r, y); g.fill(); return; } if (K.ph !== 1) return;
    const k = kcWide(K), at = K.a * k, [tx, ty] = this.kcAt(120, MID + at, 6.6 - K.d * .02); for (let i = 1; i < 18; i++) { const q = i / 18, x = X + (tx - X) * q, y = Y - 6 + (ty - Y + 6) * q, z = q < .4 ? 4 : 3; g.fillStyle = 'rgba(6,14,10,.6)'; g.fillRect(Math.round(x) - 2, Math.round(y) - 1, z + 2, z + 2); g.fillStyle = '#ffd23f'; g.fillRect(Math.round(x) - 1, Math.round(y), z, z); }
    const spot = (y, col, r) => { const [a, b] = this.kcAt(120, y, 6.6 - K.d * .02), x = Math.round(a), v = Math.round(b); for (const [q, o] of [['#0a1030', 1], [col, 0]]) { g.fillStyle = q; g.fillRect(x - r - o, v - 1 - o, r * 2 + 2 + o * 2, 2 + o * 2); g.fillRect(x - 1 - o, v - r - o, 2 + o * 2, r * 2 + 2 + o * 2); } };
    if (K.wind && (dLv() < .5 || this.G.tut)) spot(MID - K.wind * .2 * k, '#7af095', 4); spot(MID + at, '#ffd23f', 7); // green, on Rookie: where to aim in this wind
  },
  kcWords() {
    const g = this.g, K = this.K, VW = this.VW, hy = this.kc.hy; this.named(K.k || this.kicker?.p, this.kicker); if (K.ph === 2) return; const y = innerHeight > innerWidth ? 38 : Math.max(54, hy - 116);
    this.text(K.kind === 'xp' ? 'EXTRA POINT' : K.d + ' YARD FIELD GOAL', VW / 2, y, '#fff', 24); if (K.auto) return; this.text(K.wind ? `WIND ${K.wind > 0 ? '←' : '→'} ${wxMph(K.wind)} MPH` : 'NO WIND', VW / 2, y + 19, '#ffd23f', 17);
    const w = Math.min(190, VW * .5), x = VW - w - 16, v = VH - 28, need = clamp((K.d / K.rng - .45) / .6, 0, 1); g.fillStyle = '#0a1030'; g.fillRect(x - 3, v - 3, w + 6, 18); g.fillStyle = '#ffffff'; g.fillRect(x - 2, v - 2, w + 4, 16); g.fillStyle = '#0a1030'; g.fillRect(x, v, w, 12); g.fillStyle = '#ffd23f'; g.fillRect(x, v, w * K.p, 12); g.fillStyle = '#ff6b57'; g.fillRect(Math.round(x + w * need) - 1, v - 5, 3, 22);
    this.text(K.ph ? 'TAP TO AIM' : 'TAP FOR POWER', x + w / 2, v - 9, '#fff', 17);
  },
});
{ const old = F.draw; F.draw = function () {
  if (this.st !== 'kick' || !this.K || this.K.kind === 'punt' || this.rp) return old.call(this); const g = this.g; if (!this.VW) return;
  this.cx = Math.round(this.cam * PXX); this.scene(); this.parts = []; g.save(); if (this.shake > .3) g.translate(Math.round(rnd(-this.shake, this.shake)), Math.round(rnd(-this.shake, this.shake))); this.kcDraw(); this.weather(); g.restore(); if (this.msg) this.banner();
}; }
