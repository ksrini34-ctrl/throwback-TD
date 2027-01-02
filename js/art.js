// All art is drawn in code: pixel players, helmets and faces, tinted with team colours.
const SKIN = ['#f0c39a', '#c98d5e', '#8d5a3a', '#5b3824', '#9299a2'];
const lum = c => { const n = parseInt(c.slice(1), 16); return ((n >> 16) * .299 + ((n >> 8) & 255) * .587 + (n & 255) * .114) / 255; };
const mix = (a, b, t) => { const x = parseInt(a.slice(1), 16), y = parseInt(b.slice(1), 16), f = s => Math.round(((x >> s) & 255) * (1 - t) + ((y >> s) & 255) * t); return '#' + ((1 << 24) + (f(16) << 16) + (f(8) << 8) + f(0)).toString(16).slice(1); };
const inkOn = c => lum(c) > .55 ? '#0b1f17' : '#ffffff';
function bake(rows, pal) { const c = document.createElement('canvas'); c.width = rows[0].length; c.height = rows.length; const g = c.getContext('2d'); rows.forEach((r, y) => [...r].forEach((ch, x) => { if (pal[ch]) { g.fillStyle = pal[ch]; g.fillRect(x, y, 1, 1); } })); return c; }
const flipX = c => { const o = document.createElement('canvas'); o.width = c.width; o.height = c.height; const g = o.getContext('2d'); g.translate(c.width, 0); g.scale(-1, 1); g.drawImage(c, 0, 0); return o; };
const ART = {};
// kit: {j: jersey, h: helmet, s: stripe, p: pants}
// Two-colour kits. Every part is picked to stand out from the shirt, the grass and the other team.
function kits(home, away) {
  const a = T(home), b = T(away), rgb = z => [1, 3, 5].map(i => parseInt(z.slice(i, i + 2), 16)), gap = (x, y) => { const p = rgb(x), q = rgb(y); return Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]); }, first = (list, ...from) => list.find(c => from.every(([x, d]) => gap(c, x) > d)) || list.reduce((m, c) => Math.min(...from.map(f => gap(c, f[0]))) > Math.min(...from.map(f => gap(m, f[0]))) ? c : m);
  const W1 = '#f4f4f0', DK = '#232a44', GR = '#2b8255', H = { j: a.c1, h: a.c1, s: a.c2 }; H.p = first([a.c2, W1, DK], [H.j, 105], [GR, 80]);
  const A = { j: gap(a.c1, W1) > 130 ? W1 : first([b.c1, b.c2, DK], [H.j, 130], [GR, 70]) }; A.p = first([b.c1, b.c2, DK, W1], [A.j, 105], [H.p, 80], [GR, 80]); A.h = first([b.c1, b.c2, DK, W1], [A.j, 90], [H.h, 110], [GR, 70]); A.s = first([b.c2, b.c1, W1], [A.h, 80]); return [H, A];
}
// Players on the field: a 20 by 22 unit frame facing right, drawn from joints so every frame lines up. Left-facing frames are mirrored.
// They are painted at R pixels to the unit (the field's own zoom), so limbs are round and turned poses stay clean. Each canvas
// carries w and h, its size in units: always draw it at that size. Light comes from above and a little behind.
const spline = (K, p) => { // smooth loop through [phase, x, y] keys
  const n = K.length, i = Math.max(0, K.findLastIndex(k => k[0] <= p)), at = j => { const k = K[(j + n * 2) % n]; return [k[0] + Math.floor(j / n), k[1], k[2]]; }, [a, b, c, d] = [at(i - 1), at(i), at(i + 1), at(i + 2)], h = c[0] - b[0], u = (p - b[0]) / h, u2 = u * u, u3 = u2 * u;
  return [1, 2].map(v => (2 * u3 - 3 * u2 + 1) * b[v] + (u3 - 2 * u2 + u) * h * (c[v] - a[v]) / (c[0] - a[0]) + (3 * u2 - 2 * u3) * c[v] + (u3 - u2) * h * (d[v] - b[v]) / (d[0] - b[0]));
};
// The ankle's path through one sprinting stride, measured from the hip: plant out front, drive back, heel up behind, knee through, reach.
const STRIDE = [[0, 3.1, 4.7], [.17, .5, 5.2], [.34, -2.7, 4.5], [.5, -3.9, 2.4], [.66, -1.2, 1.7], [.8, 2.6, 2.4], [.91, 4.1, 3.5]];
// Knee and ankle at angle t of the stride; the knee always bends forward.
const gait = t => { const [x, y] = spline(STRIDE, ((t / (Math.PI * 2)) % 1 + 1) % 1), d = Math.max(.1, Math.hypot(x, y)), L = 2.85, bend = Math.sqrt(Math.max(0, L * L - d * d / 4)); return [x / 2 + y / d * bend, y / 2 - x / d * bend, x, y]; };
// An arm bent at the elbow, swung th radians forward of straight down.
const pump = th => { const ex = Math.sin(th) * 2.2, ey = Math.cos(th) * 2.2; return [ex, ey, ex + Math.sin(th + 1.55) * 2.3, ey + Math.cos(th + 1.55) * 2.3]; };
const rgba = c => { const n = parseInt(c.slice(1), 16); return (0xff000000 | (n & 255) << 16 | n & 0xff00 | n >> 16) >>> 0; };
// A small painter for one frame. part() takes capsules [x, y, x2, y2, r, r2, colour, flat] in units and draws them as one body part:
// first a thin dark edge wherever it lies over what is already there, then the fill, lit on top and shaded underneath.
function painter(w, h, R, place) {
  const W = w * R, H = h * R, buf = new Uint32Array(W * H), tones = {}, edge = rgba('#141a30'); let bx0 = W, bx1 = 0, by0 = H, by1 = 0; // the corner of the sheet that has anything on it
  const tone = c => tones[c] || (tones[c] = [rgba(mix(c, '#000000', .24)), rgba(c), rgba(mix(c, '#ffffff', .24))]);
  // s: one capsule. c: its three tones, or nothing for the dark edge. This is the busiest loop of the whole game on a phone, so it is written out flat: no square roots, no calls inside.
  const pass = (s, grow, c) => {
    const [x1, y1] = place(s[0], s[1]), [x2, y2] = place(s[2], s[3]), r1 = s[4], r2 = s[5] ?? r1, m = Math.max(r1, r2) + grow, dx = x2 - x1, dy = y2 - y1, L = dx * dx + dy * dy, flat = s[7], dr = r2 - r1;
    const xa = Math.max(0, Math.floor((Math.min(x1, x2) - m) * R)), xb = Math.min(W, Math.ceil((Math.max(x1, x2) + m) * R)), yb = Math.min(H, Math.ceil((Math.max(y1, y2) + m) * R));
    const ya = Math.max(0, Math.floor((Math.min(y1, y2) - m) * R)); if (c) { bx0 = Math.min(bx0, xa); bx1 = Math.max(bx1, xb); by0 = Math.min(by0, ya); by1 = Math.max(by1, yb); }
    for (let y = ya; y < yb; y++) { const qy = (y + .5) / R - y1; for (let x = xa, i = y * W + xa; x < xb; x++, i++) {
      if (!c && !buf[i]) continue; const qx = (x + .5) / R - x1; let t = L ? (qx * dx + qy * dy) / L : 0; t = t < 0 ? 0 : t > 1 ? 1 : t; const ox = qx - dx * t, oy = qy - dy * t, r = r1 + dr * t, g = r + grow;
      if (ox * ox + oy * oy <= g * g) { if (!c) buf[i] = edge; else if (flat) buf[i] = c[1]; else { const lit = (-ox * .35 - oy * .94) / r; buf[i] = c[lit > .42 ? 2 : lit < -.34 ? 0 : 1]; } }
    } }
  };
  return {
    part(list, sep = 1) {
      if (sep) for (const s of list) pass(s, Math.max(.34, 1 / R));
      for (const s of list) pass(s, 0, tone(s[6]));
    },
    // sink: rows the picture has to move down so that its lowest pixel sits just above unit row `floor`. left: the same picture mirrored.
    done(floor, up = 0, left) {
      let shift = 0; if (floor !== undefined) { let i = W * H - 1; while (i >= W && !buf[i]) i--; shift = floor * R - 1 - Math.floor(i / W) - Math.round(up * R); }
      const c = document.createElement('canvas'); c.width = W; c.height = H; c.w = w; c.h = h; const g = c.getContext('2d'), D = g.createImageData(W, H), out = new Uint32Array(D.data.buffer);
      for (let y = 0; y < H; y++) { const v = y - shift; if (v >= 0 && v < H) { const row = buf.subarray(v * W, (v + 1) * W); out.set(left ? row.slice().reverse() : row, y * W); } }
      const line = rgba('#0d1226'), thick = Math.max(1, Math.round(R * .6));
      const xa = Math.max(0, (left ? W - bx1 : bx0) - thick), xb = Math.min(W, (left ? W - bx0 : bx1) + thick), ya = Math.max(0, by0 + shift - thick), yb = Math.min(H, by1 + shift + thick);
      for (let n = 0; n < thick; n++) { const was = out.slice(); for (let y = ya; y < yb; y++) for (let x = xa, i = y * W + xa; x < xb; x++, i++) if (!was[i] && (x && was[i - 1] || x < W - 1 && was[i + 1] || was[i - W] || was[i + W])) out[i] = line; }
      g.putImageData(D, 0, 0); return c;
    }
  };
}
// Frames are painted the first time they are drawn. lazy() is a list of n pictures that looks like an array of them.
const lazy = (n, make) => { const a = []; for (let i = 0; i < n; i++) Object.defineProperty(a, i, { configurable: true, enumerable: true, get() { const c = make(i); Object.defineProperty(a, i, { value: c, enumerable: true }); return c; } }); return a; };
// Only the kits seen last are kept, so an evening of games does not fill up a phone's memory. Men on the field hold on to their own.
const SPRITES = new Map(), SPRITE_SETS = 64;
function manSprites(k, sk, big, look, res) {
  const R = clamp(Math.round(res || (typeof F !== 'undefined' && F.z) || 3), 2, 4), id = ['m', k.j, k.h, k.s, k.p, sk, big ? 1 : 0, look?.sleeve || 0, look?.visor || 0, R].join(), had = SPRITES.get(id); if (had) { SPRITES.delete(id); SPRITES.set(id, had); return had; }
  const J = k.j, JS = mix(J, '#000000', .25), P = k.p, PS = mix(P, '#000000', .22), S = SKIN[sk], SS = mix(S, '#000000', .25), H = k.h, N = lum(J) > .6 ? mix(H, '#000000', .1) : '#ffffff', M = lum(H) > .5 ? '#39425c' : '#dfe4ee', b = big ? 1 : 0;
  const SOCK = lum(P) > .6 ? J : '#f4f4f0', TRIM = [k.s, H, '#ffffff'].find(c => Math.abs(lum(c) - lum(J)) > .18) || '#ffffff', PIPE = [k.s, J, H].find(c => Math.abs(lum(c) - lum(P)) > .22) || PS; // sleeve trim and the stripe down the pants, always visible
  const sleeve = look?.sleeve ? (look.sleeve === 1 ? '#f4f4f0' : '#191e29') : 0, visor = look?.visor ? (look.visor === 1 ? '#4f6a80' : '#131822') : 0;
  // o: l1, l2: knee and ankle offsets from the hip; a1, a2: elbow and hand offsets from the shoulder; q: lean; d: crouch; n: head down; b: the ball
  const body = (o, p) => {
    const q = o.q || 0, d = o.d || 0, hx = 9, hy = 14 + d, seg = (x, y, x2, y2, r, r2, c, flat) => [x, y, x2, y2, r, r2, c, flat];
    const leg = (l, dx, near) => {
      const x = hx + dx, kx = x + l[0], ky = hy + l[1], fx = x + l[2], fy = hy + l[3], mx = kx + (fx - kx) * .5, my = ky + (fy - ky) * .5;
      p.part([seg(x, hy, kx, ky, 1.5 + b * .25, 1.1, near ? P : PS), seg(kx, ky, mx, my, 1, .85, near ? S : SS), seg(mx, my, fx, fy, .85, .75, near ? SOCK : mix(SOCK, '#000000', .2)), seg(fx - .1, fy + .45, fx + 1.15, fy + .6, .75, .6, '#1b2030')], near);
      if (near) p.part([seg(x, hy - .2, kx, ky, .34, .34, PIPE, 1)], 0);
    };
    const arm = (m, dx, near) => {
      const x = 8 + q + dx, y = 9 + d, ex = x + m[0], ey = y + m[1], fx = x + m[2], fy = y + m[3], cx = x + (ex - x) * .72, cy = y + (ey - y) * .72;
      p.part([seg(x, y, cx, cy, 1.35 + b * .25, 1.05, near ? J : JS), seg(cx, cy, ex, ey, .9 + b * .15, .85, sleeve || (near ? S : SS)), seg(ex, ey, fx, fy, .85 + b * .15, .7, sleeve || (near ? S : SS)), seg(fx, fy, fx, fy, .8, .8, near ? S : SS)], near);
      p.part([seg(cx - (ey - y) * .34, cy + (ex - x) * .34, cx + (ey - y) * .34, cy - (ex - x) * .34, .33, .33, TRIM, 1)], 0);
    };
    arm(o.a2 || [0, 2, 1, 4], 2.2, 0); leg(o.l2 || [1, 2, 1, 5], 1, 0); leg(o.l1 || [-1, 2, -1, 5], -.1, 1);
    const cx = 9.4 + q, cy = 9 + d, wx = 9.4 + q * .4, wy = 13.4 + d;
    p.part([seg(wx - .1, wy - .4, wx + .1, wy + .5, 2.1 + b * .7, 2 + b * .7, P)]);
    p.part([seg(wx, wy - 1.5, cx, cy, 1.9 + b * .8, 2.45 + b * .85, J), seg(cx - 1.3 - b * .7, cy - .35, cx + 1.4 + b * .7, cy - .1, 1.75, 1.75, J)]);
    p.part([seg(wx - 1.6 - b * .6, wy - .9, wx + 1.7 + b * .6, wy - .9, .4, .4, mix(P, '#000000', .45), 1), seg(cx + .3, cy + .55, cx + .3, cy + 1.6, .42, .42, N, 1)], 0);
    const X = 9 + q * 1.4, Y = 3.9 + d + (o.n || 0); // helmet: shell, stripe over the top, ear hole and a cage in front of the face
    p.part([seg(X - .45, Y, X + .2, Y + .1, 2.85, 2.75, H)]);
    p.part([seg(X - 2.5, Y - 1.25, X - .7, Y - 2.45, .42, .42, k.s, 1), seg(X - .7, Y - 2.45, X + 1.5, Y - 1.85, .42, .42, k.s, 1), seg(X + .6, Y - 1.3, X + 1.4, Y - .9, .4, .4, mix(H, '#ffffff', .5), 1), seg(X - .5, Y + .7, X - .5, Y + .7, .55, .55, mix(H, '#000000', .6), 1)], 0);
    p.part([seg(X + 1.85, Y + .45, X + 1.9, Y + 1.25, 1.15, 1.05, S)]);
    p.part(visor ? [seg(X + 1.5, Y + .15, X + 2.85, Y + .25, .68, .68, visor)] : [seg(X + 2.3, Y + .3, X + 2.35, Y + .45, .38, .38, '#0d1226', 1)], 0);
    p.part([seg(X + 1.5, Y + 1.2, X + 3.45, Y + 1.05, .34, .34, M, 1), seg(X + .8, Y + 2.35, X + 3.2, Y + 2.15, .34, .34, M, 1), seg(X + 3.45, Y + 1.05, X + 3.2, Y + 2.15, .34, .34, M, 1), seg(X + 3.1, Y - .1, X + 3.45, Y + 1.05, .34, .34, M, 1)], 0);
    arm(o.a1 || [0, 2, 1, 4], -1.3, 1);
    if (o.b) { const [x, y] = o.b, bx = x + q + 2, by = y + d + 1.5; p.part([seg(bx - 1.1, by + .25, bx + 1.1, by - .25, 1.35, 1.35, '#a5592c')]); p.part([seg(bx - .6, by + .1, bx + .6, by - .2, .3, .3, '#ffffff', 1)], 0); }
  };
  const frame = (w, h, o, place, left, floor, up) => { const p = painter(w, h, R, place); body(o, p); return p.done(floor, up, left); };
  // A recipe for a picture: called with 1 it paints the man facing left.
  const man = o => left => frame(20, 22, o, (x, y) => [x, y], left);
  // One frame of a move (js/moves.js) on a 46 by 40 sheet: the body is turned about the hip, then set down so its lowest point touches the grass, row 33.
  const turned = (o, left) => {
    const a = o.rot * Math.PI / 180, ca = Math.cos(a), sa = Math.sin(a), c = frame(46, 40, o, (x, y) => [22.5 + (x - 9.5) * ca - (y - 13.5) * sa, 27.5 + (x - 9.5) * sa + (y - 13.5) * ca], left, 34, o.up); c.flat = Math.abs(o.rot) > 50; return c;
  };
  const many = (n, f) => Array.from({ length: n }, (_, i) => f(i / n * Math.PI * 2, i));
  const runs = o => many(16, t => man({ q: 1.15, d: Math.cos(t * 2 - .5) * .45, l1: gait(t), l2: gait(t + Math.PI), a1: pump(-Math.sin(t + .35) * .95), a2: pump(Math.sin(t + .35) * .95), ...o }));
  const tuck = { a1: [-1, 2, 2, 3], b: [9, 9] }, wideStep = { l1: [-2, 2, -3, 5], l2: [2, 2, 3, 5] }, breathe = o => many(12, t => { const s = (1 - Math.cos(t)) * .22; return man({ ...o, d: (o.d || 0) - s * .6, n: -s * .3, a1: o.a1.map((v, i) => v + (i > 1 ? s * .7 : 0)), a2: o.a2.map((v, i) => v + (i > 1 ? s * .7 : 0)) }); });
  const READY = { d: 1, q: 1, l1: [-1, 2, -2, 4], l2: [1, 2, 2, 4], a1: [0, 2, 2, 3], a2: [0, 2, 2, 3] }, STANCE = { d: 3, q: 3, l1: [1, 0, -1, 2], l2: [2, 0, 1, 2], a1: [1, 2, 2, 5], a2: [0, 2, 0, 3] };
  const set = { run: runs({}), ball: runs(tuck), stiff: runs({ ...tuck, a2: [2, 0, 5, 0] }), stand: man({}), ready: man(READY), idle: breathe(READY), set: breathe(STANCE), hold: man({ ...wideStep, a1: [1, 1, 3, 1], a2: [1, 1, 3, 1], b: [10, 7] }), aim: man({ ...wideStep, a1: [-2, -1, -2, -4], a2: [2, 0, 4, -1], b: [2, 2] }), thrown: man({ ...wideStep, q: 1, a1: [3, 0, 5, 1], a2: [0, 2, 1, 3] }), reach: man({ q: 1, l1: gait(1), l2: gait(4), a1: [2, -2, 4, -4], a2: [1, -2, 3, -4] }), cheer: man({ a1: [-2, -2, -3, -5], a2: [1, -2, 2, -5] }), kick: man({ q: -1, l1: [2, 1, 5, 1], l2: [0, 2, 0, 5], a1: [-2, 0, -3, 1], a2: [2, 0, 3, 1] }), kneel: man({ d: 3, q: 1, l1: [1, 1, -1, 2], l2: [2, 0, 2, 2], a1: [1, 2, 4, 3], a2: [1, 2, 4, 3] }),
    stance: man(STANCE),
    // driving into the man: feet chop while the hands punch and reset
    block: many(8, t => { const s = Math.sin(t), c = Math.cos(t); return man({ d: 1 + c * .25, q: 1.4 + s * .45, l1: [-1.5 + s * .5, 1.8 - Math.max(0, s) * .6, -3 + s * .9, 4.4 - Math.max(0, s) * 1.4], l2: [1.9 - s * .4, 1.8 - Math.max(0, -s) * .6, 2.9 - s * .9, 4.4 - Math.max(0, -s) * 1.4], a1: [2 + s * .35, -.1, 4.7 + s * .8, -.7], a2: [2 - s * .35, 0, 4.7 - s * .8, -.2] }); }),
    // after the whistle: arms wide and curled, a spike, a two-step, and hanging his head
    flex: [man({ ...wideStep, a1: [-3, 0, -3, -3], a2: [2, 0, 3, -3] }), man({ ...wideStep, d: 1, l1: [-2, 2, -3, 4], l2: [2, 2, 3, 4], a1: [-3, 1, -2, -2], a2: [2, 1, 2, -2] })],
    spike: [man({ a1: [0, -2, 0, -5], a2: [2, 1, 3, 0], b: [5, 0] }), man({ q: 1, d: 1, l1: [-1, 2, -2, 4], l2: [1, 2, 2, 4], a1: [2, 1, 4, 3], a2: [-1, 1, -2, 0] })],
    dance: [man({ l1: [-1, 2, -1, 5], l2: [2, 1, 1, 3], a1: [-2, -1, -3, -3], a2: [2, 2, 3, 3] }), man({ l1: [1, 1, 0, 3], l2: [1, 2, 1, 5], a1: [-2, 2, -3, 3], a2: [2, -1, 3, -3] })], sad: man({ q: 1, n: 1, a1: [-1, 2, 1, 3], a2: [1, 2, 0, 3] }) };
  // lying flat: the standing and the reaching pose tipped onto their faces
  const prone = o => left => frame(22, 14, o, (x, y) => [22 - y, x - 5], left); set.down = prone({}); set.dive = prone({ q: 1, l1: gait(1), l2: gait(4), a1: [2, -2, 4, -4], a2: [1, -2, 3, -4] });
  const side = left => { const o = {}; for (const n in set) if (Array.isArray(set[n])) o[n] = lazy(set[n].length, i => set[n][i](left)); else Object.defineProperty(o, n, { configurable: true, enumerable: true, get() { const c = set[n](left); Object.defineProperty(o, n, { value: c, enumerable: true }); return c; } }); return o; };
  const made = {}, move = (n, i, left) => { const q = n + i + (left ? 'l' : ''); return made[q] || (made[q] = (o => turned(o, !!left !== !!o.flip))(moveFrame(n, i))); }, all = { r: side(0), l: side(1), move };
  SPRITES.set(id, all); if (SPRITES.size > SPRITE_SETS) SPRITES.delete(SPRITES.keys().next().value); return all;
}
const HELMET = ['....KKKKKKK.....', '..KKLLLLHHHKK...', '.KLLLhhhhHHHHK..', '.KLHHHHhhhhHHHK.', 'KLHHHHHHHhhhHHK.', 'KHHHHHHHHHHhHHK.', 'KHHHHHHHHKKKKKK.', 'KHHHKKHHKSSSKFFF', 'KHHHKKHHKSSSK..F', 'KDHHHHHDKKKKFFFF', '.KDHHHHDK..F...F', '..KKDDDDKFFFFFFF', '....KKKK........'];
const helmetPal = t => ({ K: '#0b120e', H: t.c1, h: t.c2, L: mix(t.c1, '#ffffff', .22), D: mix(t.c1, '#000000', .25), S: '#23130c', F: lum(t.c2) > .3 ? t.c2 : '#cfd4d8' });
function helmetURL(t) { const id = 'h' + t.c1 + t.c2; return ART[id] || (ART[id] = bake(HELMET, helmetPal(t)).toDataURL()); }
const helmet = (t, z = 32) => `<img class="hm" src="${helmetURL(t)}" width="${z}" height="${Math.round(z * 13 / 16)}" alt="">`;
// Portraits, drawn from the waist up on a 26 by 27 grid: a small head on a neck, shoulders, arms and a numbered jersey.
// Linemen are built wider. Hair, beard, hair colour and skin come from the player's id, so a player always looks the same.
const HAIRC = ['#17110f', '#2b1a12', '#5a3519', '#8a5427', '#d2a24e', '#a8452a'];
const DIGIT = [[7, 5, 5, 5, 7], [2, 6, 2, 2, 7], [7, 1, 7, 4, 7], [7, 1, 7, 1, 7], [5, 5, 7, 1, 1], [7, 4, 7, 1, 7], [7, 4, 7, 5, 7], [7, 1, 2, 2, 2], [7, 5, 7, 5, 7], [7, 5, 7, 1, 7]]; // jersey numbers, 3 bits a row
const spin = (n, k) => { let x = Math.imul((n + 1) * 2654435761 ^ k * 40503, 1597334677); x ^= x >>> 15; x = Math.imul(x, 2246822519); return (x ^ x >>> 13) >>> 0; };
// o: { skin, hair, hs: hair style, bs: beard style, wide, c1, c2, num, coach, and small touches: paint (eye black), stud, sleeve, ink (tattoo), old, nose }
function portrait(o) {
  const c = document.createElement('canvas'), g = c.getContext('2d'), W = c.width = 26, H = c.height = 27, w = o.wide ? 1 : 0, sk = o.skin, sh = mix(sk, '#000000', .22), hr = o.hair, hi = mix(hr, '#ffffff', .14), dk = '#10132c', r = (f, x, y, a, b = 1) => { g.fillStyle = f; g.fillRect(x, y, a, b); }, m = (f, x, y, a, b = 1) => { r(f, x, y, a, b); r(f, W - x - a, y, a, b); }; // m draws both halves
  const j = o.c1, js = mix(j, '#000000', .25), tr = o.c2;
  if (o.hs === 5) { m(hr, 7 - w, 6, 2 + w, 12); m(hi, 7 - w, 8, 1, 9); } // long hair falls behind the shoulders
  if (o.hs === 6) { m(hr, 7 - w, 6, 2 + w, 9); m(hi, 7 - w, 9, 1, 1); m(hi, 8 - w, 12, 1, 1); m(hr, 7 - w, 15, 1, 2); }
  r(sh, 11 - w, 15, 4 + 2 * w, 3); // neck
  m(sk, 3 - w, 21, 3 + w, 6); m(sh, 5, 22, 1, 5); // arms
  r(j, 8 - w, 17, 10 + 2 * w, 1); r(j, 5 - w, 18, 16 + 2 * w, 1); r(j, 3 - w, 19, 20 + 2 * w, 2); m(j, 3 - w, 21, 3 + w, 1); m(tr, 3 - w, 21, 3 + w, 1); r(j, 7 - w, 21, 12 + 2 * w, 6); m(js, 7 - w, 21, 1, 6); m(mix(j, '#ffffff', .16), 6 - w, 18, 4, 1); m(mix(j, '#ffffff', .16), 4 - w, 19, 2, 1); // jersey
  if (o.sleeve) { r(o.sleeve, 3 - w, 22, 3 + w, 5); r(mix(o.sleeve, '#000000', .25), 5, 22, 1, 5); } if (o.ink) for (const [a, b, n] of [[0, 0, 2], [1, 1, 1], [0, 3, 2]]) r(mix(sk, '#101a34', .5), W - 5 + a, 22 + b, n);
  if (o.suit) { r('#f2f2ee', 11, 17, 4, 1); r('#f2f2ee', 12, 18, 2, 5); r(tr, 12, 18, 2, 7); m(js, 10, 18, 2, 3); m(js, 11, 21, 1, 3); r(js, 12, 25, 2, 2); m(j, 3 - w, 21, 3 + w, 6); m(js, 6 - w, 21, 1, 6); }
  else if (o.coach) { r('#ffffff', 11, 17, 4, 1); r('#ffffff', 12, 18, 2, 1); r(js, 13, 19, 1, 8); r(tr, 16, 20, 2, 2); }
  else { r(tr, 10 - w, 17, 6 + 2 * w, 1); r(tr, 12, 18, 2, 1); r(sk, 11, 17, 4, 1); if (o.num !== undefined) { const d = [...String(o.num)], x0 = 13 - Math.ceil((d.length * 4 - 1) / 2), ink = lum(j) > .6 ? dk : '#ffffff'; d.forEach((n, i) => DIGIT[n].forEach((b, y) => { for (let k = 0; k < 3; k++) if (b & (4 >> k)) r(ink, x0 + i * 4 + k, 20 + y, 1); })); } }
  // head
  const x = 9 - w, n = 8 + 2 * w; r(sk, x, 5, n, 9); r(sk, x + 1, 14, n - 2, 1); m(sh, x - 1, 9, 1, 2); r(sh, W - x - 1, 6, 1, 8); r(sh, x + 2, 15, n - 4, 1);
  m(mix(hr, '#000000', .1), 10 - w, 8, 2, 1); m('#ffffff', 10 - w, 9, 2, 1); r(dk, 11 - w, 9, 1); r(dk, 14 + w, 9, 1); r(sh, 13, 10, 1, 2); if (o.nose) r(sh, 12, 11, 1); r(mix(sk, '#ffffff', .14), x + 1, 6, 2, 1); if (o.old) { r(mix(sk, sh, .7), x + 2, 6, n - 4, 1); m(mix(sk, sh, .7), x, 10, 1, 1); } if (o.paint) m('#15172a', 10 - w, 11, 2, 1); if (o.stud) r('#ffe58a', x - 1, 11, 1);
  const B = o.bs, bc = mix(hr, sk, B === 1 ? .62 : .12); // 1 stubble, 2 goatee, 3 full, 4 moustache, 5 chin strap, 6 long beard
  if (B === 1 || B === 3 || B === 6) { r(bc, x, 11, 1, 3); r(bc, W - x - 1, 11, 1, 3); r(bc, x + 1, 12, n - 2, 2); r(bc, x + 1, 14, n - 2, 1); } if (B === 6) { r(bc, x + 1, 15, n - 2, 1); r(bc, x + 2, 16, n - 4, 1); }
  if (B === 2) { r(bc, 11, 12, 4, 2); r(bc, 11, 14, 4, 1); } if (B === 4) r(bc, 11 - w, 12, 4 + 2 * w, 1); if (B === 5) { m(bc, x, 10, 1, 4); r(bc, x + 1, 14, n - 2, 1); }
  r(mix(sk, '#a02838', .55), 12, 13, 2, 1); if (o.smile) r('#ffffff', 11, 13, 4, 1);
  // hair on top: 0 bald, 1 buzz, 2 short, 3 flat top, 4 afro, 5 long, 6 locs, 7 mohawk, 8 curls, 9 side part, 10 headband, 11 bun
  const T0 = (y, h) => r(hr, x, y, n, h), side = h => m(hr, x, 5, 1, h);
  switch (o.hs) {
    case 0: r(mix(sk, '#ffffff', .35), x + 2, 5, 2, 1); r(sk, x + 1, 4, n - 2, 1); break;
    case 1: r(mix(hr, sk, .35), x + 1, 4, n - 2, 1); r(mix(hr, sk, .35), x, 5, n, 1); m(mix(hr, sk, .5), x, 6, 1, 1); break;
    case 2: T0(4, 2); r(hr, x + 1, 3, n - 2, 1); side(4); r(hi, x + 2, 4, 3, 1); break;
    case 3: T0(1, 5); r(hi, x + 1, 1, n - 2, 1); side(3); break;
    case 4: r(hr, x + 1, 1, n - 2, 1); r(hr, x - 1, 2, n + 2, 4); m(hr, x - 2, 3, 2, 6); m(hr, x, 5, 1, 2); r(hi, x + 1, 2, 2, 1); r(hi, x + 5, 3, 2, 1); break;
    case 5: r(hr, x + 1, 3, n - 2, 1); r(hr, x - 1, 4, n + 2, 2); m(hr, x - 1, 6, 1, 3); m(hr, x, 6, 1, 2); r(hi, x + 3, 4, 3, 1); r(sk, 13, 5, 2, 1); break;
    case 6: r(hr, x + 1, 2, n - 2, 1); r(hr, x - 1, 3, n + 2, 3); m(hr, x - 1, 6, 1, 3); for (let i = 0; i < n; i += 2) r(hi, x + i, 4, 1, 1); break;
    case 7: r(hr, 12, 1, 2, 5); r(hr, 11, 3, 4, 3); m(mix(hr, sk, .7), x, 5, 2, 1); break;
    case 8: T0(3, 3); side(3); for (let i = 0; i < n; i += 2) r(hr, x + i, 2, 1, 1); for (let i = 1; i < n; i += 2) r(hi, x + i, 4, 1, 1); break;
    case 9: T0(3, 2); r(hr, x, 5, 5 + w, 1); r(hr, W - x - 1, 5, 1, 2); r(hr, x, 5, 1, 3); r(hi, x + 1, 3, 4, 1); break;
    case 10: T0(3, 2); r(hr, x + 1, 2, n - 2, 1); r(lum(tr) < .25 ? '#ffffff' : tr, x, 5, n, 2); break;
    case 11: r(hr, 11, 0, 4, 3); r(hr, x + 1, 3, n - 2, 1); T0(4, 1); side(3); r(hi, 12, 1, 2, 1); break;
    case 12: r(mix(hr, sk, .2), x + 1, 4, n - 2, 1); r(mix(hr, sk, .2), x, 5, n, 1); m(mix(hr, sk, .5), x, 6, 1, 2); r(mix(hr, sk, .7), x + 1, 5, 2, 1); break; // buzz with a line cut in
    case 13: r(hr, x, 0, n, 2); r(hr, x - 1, 2, n + 2, 3); T0(5, 1); m(mix(hr, sk, .45), x, 6, 1, 2); for (let i = 0; i < n; i += 3) r(hi, x + i, 2, 1, 1); break; // tall curls, faded sides
    case 14: T0(3, 3); for (let i = 0; i < n; i += 2) r(hr, x + i, 1, 1, 2); m(hr, x - 1, 4, 1, 4); r(hi, x + 1, 3, 1, 1); r(hi, x + 5, 3, 1, 1); break; // short locs
    case 15: T0(4, 2); r(hr, x + 1, 3, n - 2, 1); for (let i = 1; i < n; i += 2) r(mix(hr, sk, .55), x + i, 3, 1, 3); m(hr, x, 6, 1, 1); break; // cornrows
    case 16: T0(3, 3); r(hr, x + 1, 2, 2, 1); r(hr, x + 4, 2, 1, 1); r(hr, x + n - 2, 1, 1, 2); side(3); r(hi, x + 2, 3, 2, 1); break; // messy
    case 17: T0(3, 2); r(hr, x + 1, 2, n - 2, 1); m(hr, x - 1, 5, 1, 8); m(hr, x, 5, 1, 2); r(hi, x + 2, 3, 3, 1); break; // mullet
    case 18: T0(3, 2); r(hr, x + 1, 2, n - 1, 1); r(hi, x + 1, 2, 5, 1); side(4); break; // combed back
    case 20: r(j, x + 1, 2, n - 2, 1); r(j, x, 3, n, 3); r(tr, 12, 3, 2, 2); r(js, x - 1, 6, n + 2, 1); m('#20242a', x - 1, 8, 1, 4); r('#20242a', x, 12, 3, 1); m(hr, x, 7, 1, 2); break; // coach's cap and headset
  }
  // a dark line around everything
  const d = g.getImageData(0, 0, W, H), on = (a, b) => a >= 0 && a < W && b >= 0 && b < H && d.data[(b * W + a) * 4 + 3] > 0; g.fillStyle = dk; for (let y = 0; y < H; y++) for (let i = 0; i < W; i++) if (!on(i, y) && (on(i - 1, y) || on(i + 1, y) || on(i, y - 1) || on(i, y + 1))) g.fillRect(i, y, 1, 1);
  return c.toDataURL();
}
const BEARDS = [0, 0, 0, 1, 1, 2, 2, 3, 3, 3, 4, 5, 6], WIDE = ['OT', 'IOL', 'DL'];
function faceURL(p) { const t = p.tid >= 0 ? T(p.tid) : { c1: '#6c7690', c2: '#e6eaf5' }, dark = p.sk > 1, hs = (dark ? [0, 1, 12, 2, 3, 4, 13, 6, 14, 7, 8, 15, 10, 11] : [0, 1, 2, 16, 5, 17, 7, 8, 9, 18, 10, 11]), h = hs[spin(p.id, 1) % hs.length], b = BEARDS[spin(p.id, 2) % (p.age < 23 ? 7 : 13)], hc = HAIRC[dark ? spin(p.id, 3) % 2 : spin(p.id, 3) % 6], w = WIDE.includes(p.pos), sm = spin(p.id, 4) % 4 === 0, n = p.tid >= 0 ? p.num : undefined, z = k => spin(p.id, k) % 100, own = p.tid >= 0, x = { paint: own && p.pos !== 'K' && p.pos !== 'QB' && z(5) < 22, stud: z(6) < 18, sleeve: own && z(7) < 24 ? z(8) < 50 ? '#1b2030' : lum(t.c2) > .15 ? t.c2 : '#f4f4f0' : 0, ink: z(9) < 26, old: p.age > 31, nose: z(10) < 45 }, id = 'f' + [t.c1, t.c2, p.sk, h, b, hc, w, sm, n, ...Object.values(x).map(v => v === true ? 1 : v || 0)].join(); return ART[id] || (ART[id] = portrait({ skin: SKIN[p.sk], hair: hc, hs: h, bs: b, wide: w, smile: sm, c1: t.c1, c2: t.c2, num: n, ...x })); }
const face = p => {const src=faceURL(p),fallback=src.startsWith("https:")&&typeof oldFace250!=="undefined"?oldFace250(p):"";return `<img class="fc" src="${esc(src)}" ${fallback?'data-fallback="'+esc(fallback)+'" onerror="this.onerror=null;this.src=this.dataset.fallback"':''} alt="">`};
function coachFace(c, t = T(me())) { const n = [...(c.fn + c.ln)].reduce((a, x) => a * 31 + x.charCodeAt(0) | 0, 7), id = 'c' + [t.c1, t.c2, n, c.age > 50].join(); return `<img class="fc" src="${ART[id] || (ART[id] = portrait({ skin: SKIN[spin(n, 1) % 4], hair: c.age > 50 ? '#c3c7d2' : HAIRC[spin(n, 2) % 3], hs: 20, bs: BEARDS[spin(n, 3) % 13], wide: spin(n, 4) % 3 === 0, c1: t.c1, c2: t.c2, coach: 1 }))}" alt="">`; }

const buzz = n => { try { navigator.vibrate?.(n); } catch (e) { } };
// ---- pixel icons, 12 by 12. W white, Y yellow, B blue shade, R red, G green, K dark ----
const ICONS = {
  home: ['............', '.....WW.....', '....WWWW....', '...WWWWWW...', '..WWWWWWWW..', '.WWWWWWWWWW.', '..WWWWWWWW..', '..WWBBWWWW..', '..WWBBWYYW..', '..WWWWWYYW..', '..WWWWWYYW..', '............'],
  roster: ['............', '...WWWWWW...', '..WWWYYWWW..', '.WWWWYYYWWW.', '.WWWWWWYYWW.', '.WWWWWWWWWW.', '.WWBBWWBBBBB', '.WWBBWWB..B.', '.WWWWWWBBBBB', '..WWWWWB..B.', '...WWWW.BBB.', '............'],
  trade: ['............', '.......G....', '.......GG...', '.GGGGGGGGG..', '.GGGGGGGGGG.', '.......GG...', '...Y...G....', '..YY........', '.YYYYYYYYYY.', '..YYYYYYYYY.', '...YY.......', '....Y.......'],
  fa: ['............', '.WWWWWWWW...', '.WBBBBBWWW..', '.WWWWWWWWW..', '.WBBBBBBBW..', '.WWWWWWWYYY.', '.WBBBBWYYYY.', '.WWWWWYYYK..', '.WWWWYYYKW..', '.WWWWKKWWW..', '.WWWWWWWWW..', '............'],
  draft: ['............', '.....YY.....', '.....YY.....', '....YYYY....', '.YYYYYYYYYY.', '..YYYYYYYY..', '...YYYYYY...', '...YYYYYY...', '..YYYYYYYY..', '..YYY..YYY..', '..Y......Y..', '............'],
  league: ['............', '..YYYYYYYY..', 'YYYYYYYYYYYY', 'Y.YYYYYYYY.Y', 'YYYYYYYYYYYY', '...YYYYYY...', '....YYYY....', '.....YY.....', '.....YY.....', '....BBBB....', '...BBBBBB...', '............'],
  coach: ['............', '...KKKKKK...', '..K......K..', '..K.WWWW.K..', '.RR.WWWW.RR.', '.RR.WWWW.RR.', '.RR.WWWW....', '....WWWWK...', '.....KKKK...', '...BBBBBB...', '..BBBBBBBB..', '............'],
  more: ['............', '....WWWW....', '.WW.WWWW.WW.', '.WWWWWWWWWW.', '..WWWBBWWW..', '.WWWB..BWWW.', '.WWWB..BWWW.', '..WWWBBWWW..', '.WWWWWWWWWW.', '.WW.WWWW.WW.', '....WWWW....', '............'],
};
const icon = (k, z = 36) => { const id = 'i' + k; if (!ART[id]) ART[id] = bake(ICONS[k], { W: '#ffffff', Y: '#ffd23f', B: '#7f9bff', R: '#ff5a4f', G: '#5fe07a', K: '#aab6e8' }).toDataURL(); return `<img src="${ART[id]}" width="${z}" height="${z}" alt="">`; };
ICONS.left = ['............', '.......WW...', '......WWW...', '.....WWWW...', '....WWWWW...', '...WWWWWW...', '...WWWWWW...', '....WWWWW...', '.....WWWW...', '......WWW...', '.......WW...', '............']; ICONS.right = ICONS.left.map(r => [...r].reverse().join(''));
ICONS.back = ['............', '.....WW.....', '....WWW.....', '...WWWW.....', '..WWWWWWWWW.', '.WWWWWWWWWW.', '.WWWWWWWWWW.', '..WWWWWWWWW.', '...WWWW.....', '....WWW.....', '.....WW.....', '............'];
// Rating stars, one tile each, repeated by the .stars background in style.css.
const STAR = ['....Y.....', '....Y.....', '...YYY....', 'YYYYYYYYY.', '.YYYYYYY..', '..YYYYY...', '..YYYYY...', '.YYY.YYY..', '.Y.....Y..'];
for (const [k, c] of [['--sf', '#ffd23f'], ['--se', '#3f6b61'], ['--sh', '#a08a3c']]) document.documentElement.style.setProperty(k, `url(${bake(STAR, { Y: c }).toDataURL()})`);
const MOOD = [['..KKKKK..', '.KCCCCCK.', 'KCCCCCCCK', 'KCKCCCKCK', 'KCCCCCCCK'], { good: ['KCKCCCKCK', 'KCCKKKCCK'], ok: ['KCCCCCCCK', 'KCKKKKKCK'], bad: ['KCCKKKCCK', 'KCKCCCKCK'] }, ['.KCCCCCK.', '..KKKKK..']];
const moodFace = (m, z = 27) => { const k = m >= 62 ? 'good' : m >= 40 ? 'ok' : 'bad', id = 'm' + k; if (!ART[id]) ART[id] = bake([...MOOD[0], ...MOOD[1][k], ...MOOD[2]], { K: '#10163a', C: { good: '#5fe07a', ok: '#ffd23f', bad: '#ff5a4f' }[k] }).toDataURL(); return `<img src="${ART[id]}" width="${z}" height="${z}" alt="${moodW(m)}" title="${moodW(m)}">`; };

// People on the sideline: no helmets. kind: coach, camera, chain or staff.
function crewSprite(kind, sk, top, l) {
  const c = document.createElement('canvas'); c.width = 20; c.height = 24; const g = c.getContext('2d'), R = (k, x, y, w, h) => { g.fillStyle = k; g.fillRect(x, y, w, h); }, dk = '#0d1226'; if (l) { g.translate(20, 0); g.scale(-1, 1); }
  R(dk, 6, 3, 8, 19); R(dk, 5, 9, 10, 8); R(SKIN[sk], 8, 5, 5, 4); R(kind === 'coach' ? top : pick(['#2b1c12', '#5a3a1e', '#c9a14a', '#1b1b22']), 7, 3, 6, 2); if (kind === 'coach') R(top, 12, 4, 3, 1); R(top, 7, 9, 6, 6); R(mix(top, '#000000', .25), 6, 10, 1, 5); R(SKIN[sk], 13, 12, 1, 2); R('#3b4157', 7, 15, 6, 5); R(dk, 9, 17, 1, 4); R('#15151c', 7, 20, 2, 1); R('#15151c', 11, 20, 2, 1);
  if (kind === 'camera') { R(dk, 11, 5, 8, 6); R('#50586e', 12, 6, 4, 4); R('#9fd3ff', 16, 7, 2, 2); } if (kind === 'chain') { R(dk, 15, 0, 3, 22); R('#ff8a2a', 16, 1, 1, 20); R('#ff8a2a', 14, 0, 5, 3); } if (kind === 'coach') { R('#ffffff', 13, 11, 4, 4); R('#8fa0c8', 14, 12, 2, 1); } return c;
}
