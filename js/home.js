// The screens before a career is open: the title page, the NFL and college menus, Single or Online, and the lists of saves.
// Only the look lives here. Every button keeps the action it always had, and whatever other files add to the title page is carried over.

const HS_ICON = { // 11 by 11 pixels, in the color of the text beside them
  paste: '....###.... ....###.... ....###.... ..#######.. ...#####... ....###.... .....#..... ##.......## ##.......## ########### ###########',
  polmanage: '.#########. ########### ##.......## ##.......## ########### ########### ###.....### ###.###.### ###.###.### ###.....### ###########',
  v3clips: '########### #.#.#.#.#.# ########### ###..###### ###....#### ###......## ###....#### ###..###### ########### #.#.#.#.#.# ###########',
  back: '.....#..... ....##..... ...###..... ..######### .########## ########### .########## ..######### ...###..... ....##..... .....#.....',
  go: '..##....... ..###...... ..####..... ..#####.... ..######... ..#######.. ..######... ..#####.... ..####..... ..###...... ..##.......',
  plus: '....###.... ....###.... ....###.... ....###.... ########### ########### ########### ....###.... ....###.... ....###.... ....###....',
};
const hsIcon = k => MC_ART[k] ? mcIcon(k) : `<svg class="mcicon" viewBox="0 0 11 11" shape-rendering="crispEdges" aria-hidden="true"><path fill="currentColor" d="${HS_ICON[k].split(' ').map((r, y) => [...r.matchAll(/#+/g)].map(m => `M${m.index} ${y}h${m[0].length}v1h-${m[0].length}z`).join('')).join('')}"/></svg>`;

// ---- the pictures ----
// Everything is drawn by the game's own art code on a small canvas and blown up, so one pixel of art is always a whole block on screen.
const HS = {
  seed: Math.floor(Math.random() * 1e6), timer: 0,
  rnd(n) { let s = n * 9301 + 49297 | 0; return () => (s = Math.imul(s, 48271) + 11 >>> 0) / 4294967296; },
  css: k => { const v = getComputedStyle(document.documentElement).getPropertyValue(k).trim(); return /^#[0-9a-f]{3}$/i.test(v) ? '#' + [...v.slice(1)].map(c => c + c).join('') : /^#[0-9a-f]{6}$/i.test(v) ? v : '#101e23'; },
  // Your last team plays at home on the title page. Without a career it is a different game every time.
  sides() {
    const t = i => ({ c1: TEAM_DATA[i][3], c2: TEAM_DATA[i][4] }), s = saves().find(x => !x.bad), a = s ? { c1: s.c1, c2: s.c2 } : t(this.seed % 32), far = (x, y) => [1, 3, 5].reduce((n, i) => n + Math.abs(parseInt(x.slice(i, i + 2), 16) - parseInt(y.slice(i, i + 2), 16)), 0);
    let b = t((this.seed >> 5) % 32); for (let i = 1; i < 32 && far(a.c1, b.c1) < 220; i++) b = t(((this.seed >> 5) + i) % 32); return [a, b];
  },
  kit: (t, road) => { const pale = lum(t.c1) > .7; return road ? { j: '#f4f4f0', h: t.c1, s: t.c2, p: pale ? '#39435f' : t.c1 } : { j: t.c1, h: t.c1, s: t.c2, p: pale ? '#39435f' : '#f2f2ee' }; },
  man(g, k, sk, f, x, y, z = 1, left, step = 0) { const m = manSprites(k, sk)[left ? 'l' : 'r'][f], q = Array.isArray(m) ? m[step % m.length] : m; g.fillStyle = 'rgba(0,0,0,.28)'; g.fillRect(Math.round(x + 4 * z), Math.round(y - 1), 13 * z, z + 1); g.drawImage(q, Math.round(x), Math.round(y - q.height * z), q.width * z, q.height * z); },
  hat(g, t, x, y, z, left) { const c = bake(HELMET, helmetPal(t)); g.drawImage(left ? flipX(c) : c, Math.round(x), Math.round(y), 16 * z, 13 * z); },
  ball(g, x, y) { x = Math.round(x); y = Math.round(y); g.fillStyle = '#3d1c0c'; g.fillRect(x, y, 7, 4); g.fillStyle = '#b2622f'; g.fillRect(x + 1, y, 5, 3); g.fillStyle = '#fff'; g.fillRect(x + 2, y + 1, 3, 1); },
  // bands of sky, darkest at the top; stars at night, clouds by day
  sky(g, w, h, top, low, night, r) {
    const n = 6; for (let i = 0; i < n; i++) { g.fillStyle = mix(top, low, i / (n - 1)); g.fillRect(0, Math.floor(h * i / n), w, Math.ceil(h / n) + 1); if (i) for (let x = i % 2; x < w; x += 2) g.fillRect(x, Math.floor(h * i / n) - 1, 1, 1); }
    if (night) for (let i = 0; i < w * h / 260; i++) { g.fillStyle = mix(low, '#ffffff', .3 + r() * .4); g.fillRect(r() * w | 0, r() * h * .8 | 0, 1, 1); }
    else for (let i = 0; i < w / 60; i++) { const x = r() * w | 0, y = h * (.3 + r() * .45) | 0, a = 12 + r() * 14 | 0; g.fillStyle = mix(low, '#ffffff', .55); g.fillRect(x, y, a, 2); g.fillRect(x + 3, y - 2, a - 8, 2); }
  },
  // rows of fans in both teams' colors; up: 0 sitting, 1 arms in the air
  crowd(g, w, y, h, a, b, r, night, up = 0) {
    g.fillStyle = night ? '#0c1028' : '#27304f'; g.fillRect(0, y, w, h); const dark = night ? .3 : .08, rows = Math.floor(h / 6);
    for (let j = 0; j < rows; j++) for (let x = j % 2 ? 3 : 0; x < w; x += 6) { const c = r(), s = SKIN[r() * 4 | 0], e = r(), Y = y + 1 + j * 6, sh = k => mix(k, '#0c1028', dark + (rows - 1 - j) / rows * .3); if (e < .06 || x % 96 < 5) continue; const col = sh(c < .6 ? a.c1 : c < .74 ? a.c2 : c < .86 ? b.c1 : '#8b93a8'), hop = up && e > .25 ? 1 : 0; g.fillStyle = col; g.fillRect(x, Y + 3 - hop, 4, 3 + hop); g.fillStyle = sh(s); g.fillRect(x + 1, Y + 1 - hop, 2, 2); if (hop && e > .45) { g.fillRect(x, Y - 1, 1, 3); g.fillRect(x + 3, Y - 1, 1, 3); } }
  },
  towers(g, xs, y, h) { for (const x of xs) { g.fillStyle = '#3a4668'; g.fillRect(x, y, 2, h); g.fillStyle = '#26304f'; g.fillRect(x - 9, y - 7, 20, 9); g.fillStyle = '#fff7d6'; for (let i = 0; i < 4; i++) for (let j = 0; j < 2; j++) g.fillRect(x - 8 + i * 5, y - 6 + j * 4, 3, 3); } },
  grass(g, w, y, h, night, gap = 34, off = 0) { const c = night ? ['#256f4a', '#2b7a52'] : ['#3a9a5c', '#43a766']; for (let i = -1; i * gap < w + gap; i++) { const x = i * gap + off; g.fillStyle = c[(i + 10) % 2]; g.fillRect(x, y, gap, h); g.fillStyle = 'rgba(255,255,255,.62)'; g.fillRect(x, y, 1, h); for (let k = 1; k < 5; k++) { g.fillStyle = 'rgba(255,255,255,.4)'; g.fillRect(x + k * gap / 5 | 0, y + 3, 1, 2); g.fillRect(x + k * gap / 5 | 0, y + h - 6, 1, 2); } } },
  wall(g, w, y, t) { g.fillStyle = t.c1; g.fillRect(0, y, w, 5); g.fillStyle = mix(t.c1, '#ffffff', .25); g.fillRect(0, y, w, 1); g.fillStyle = lum(t.c2) > .15 ? t.c2 : '#f4f4f0'; for (let x = 10; x < w; x += 46) g.fillRect(x, y + 2, 14, 1); },
};

// The title page: a deep ball, over and over. The sky takes the theme's own background, so the name on it always reads.
HS.title = function (c, w, h, free) { // free: rows of sky the name needs
  const g = c.getContext('2d'), bg = this.css('--bg'), night = lum(bg) < .5, [a, b] = this.sides(), rest = h - free, field = clamp(Math.round(h * .3), 24, Math.max(24, rest - 12)), stand = clamp(Math.round(h * .17 / 6) * 6 + 1, 7, Math.max(7, Math.floor((rest - field - 6) / 6) * 6 + 1)), gy = h - field, sy = gy - 5 - stand, line = this.css('--line'), back = [0, 1].map(up => { const o = document.createElement('canvas'); o.width = w; o.height = h; const q = o.getContext('2d'), r = this.rnd(7); this.sky(q, w, sy, bg, mix(bg, night ? line : '#8fc3dc', !night ? .6 : lum(line) > .5 ? .16 : .75), night, r); this.towers(q, w > 200 ? [w * .7 | 0, w * .95 | 0] : [w * .9 | 0], sy - (w > 200 ? 26 : 16), 26); q.fillStyle = night ? '#1b2340' : '#59658a'; q.fillRect(0, sy - 2, w, 2); this.crowd(q, w, sy, stand, a, b, this.rnd(31), night, up); this.wall(q, w, gy - 5, a); this.grass(q, w, gy, field, night, 40, 12); return o; });
  const A = this.kit(a), B = this.kit(b, 1), y = gy + field * .72, qb = w * (w > 200 ? .2 : .1), end = w * .8 - 10;
  return t => { // seconds
    const T = t % 7.5, step = Math.floor(t * 11), air = clamp((T - 1.7) / 1.9, 0, 1), wr = T < 3.6 ? qb + 46 + (end - qb - 46) * clamp(T / 3.6, 0, 1) : end + (T - 3.6) * 46, joy = T > 3.5 && T < 6.6; g.imageSmoothingEnabled = false;
    g.drawImage(back[0], 0, 0); if (joy) for (let x = 0; x < w; x += 30) if (spin(x, Math.floor(t * 6)) % 3) g.drawImage(back[1], x, sy - 2, 30, stand + 2, x, sy - 2, 30, stand + 2);
    if (night && joy) { g.fillStyle = '#fff'; for (let i = 0; i < 3; i++) { const k = Math.floor(t * 12), X = spin(k, i) % w, Y = sy + 2 + spin(k, i + 9) % (stand - 6); g.fillRect(X, Y, 2, 2); g.fillRect(X - 1, Y, 4, 1); } }
    const seen = X => X > -24 && X < w + 4, put = (...p) => seen(p[3]) && this.man(g, ...p), beat = Math.floor(t * 5) % 2;
    put(B, 2, joy ? 'sad' : 'run', wr - (T < 3.6 ? 20 : 26 + (T - 3.6) * 20), y - 9, 1, 0, step + 3);
    for (const [i, x] of [[0, 26], [1, 34], [2, 24]].entries()) { const yy = gy + field * (.42 + i * .22); put(A, i + 1, joy ? beat ? 'cheer' : 'stand' : 'block', qb + x[1], yy, 1, 0, step >> 2); put(B, 3 - i, joy ? 'stand' : 'block', qb + x[1] + 15, yy, 1, 1, (step >> 2) + 1); }
    put(A, 1, T < 1.3 ? 'hold' : T < 1.7 ? 'aim' : T < 2.3 ? 'thrown' : joy ? beat ? 'cheer' : 'stand' : 'stand', qb - (T < 1 ? T * 8 : 8), y);
    put(A, 3, T < 3.3 ? 'run' : T < 3.6 ? 'reach' : 'ball', wr, y - 2, 1, 0, step);
    if (T > 1.7 && T < 3.6) { const x0 = qb + 6, X = x0 + (end + 13 - x0) * air, top = Math.min(field + stand * .8, h * .5); this.ball(g, X, y - 17 - Math.sin(air * Math.PI) * top); }
  };
};
HS.night = function (g, w, h, a, b, line, r, night = true) { const top = night ? '#0b1330' : '#6fb4dc', low = night ? '#27335f' : '#bfe2ee', st = Math.round(line * .42 / 6) * 6 + 1; this.sky(g, w, line, top, low, night, r); if (night) this.towers(g, [w * .14 | 0, w * .86 | 0], Math.max(9, line - st - 16), 18); this.crowd(g, w, line - st - 4, st, a, b, r, night); this.wall(g, w, line - 4, a); this.grass(g, w, line, h - line, night, 36, 8); };
const HS_PICS = {
  nfl(g, w, h, r) { const [a, b] = HS.sides(), L1 = Math.round(h * .5), z = h > 74 ? 2 : 1; HS.night(g, w, h, a, b, L1, r); const m = w / 2, A = HS.kit(a), B = HS.kit(b, 1), y = h - Math.round(h * .08); for (const [i, d] of [[0, .24], [1, .12], [2, 0]]) { const Y = y - h * d; HS.man(g, A, i + 1, 'stance', m - 21 * z - i * 2, Y, z); HS.man(g, B, 3 - i, 'stance', m + 2 * z + i * 2, Y, z, 1); } HS.man(g, A, 1, 'ready', m - 46 * z, y - h * .1, z); HS.man(g, B, 2, 'ready', m + 28 * z, y - h * .1, z, 1); },
  college(g, w, h, r) {
    const a = { c1: '#7a1f2b', c2: '#f0c75e' }, b = { c1: '#1f4a7a', c2: '#ffffff' }, L1 = Math.round(h * (h < 74 ? .6 : .55)), st = h < 74 ? 7 : 19, z = h > 74 ? 2 : 1; HS.sky(g, w, L1, '#6fb4dc', '#cfe9ee', false, r);
    const tx = w * .74 | 0, ty = Math.max(1, L1 - st - 46); g.fillStyle = '#9c5138'; g.fillRect(tx - 34, L1 - st - 17, 80, 32); g.fillStyle = '#6d3526'; g.fillRect(tx - 36, L1 - st - 20, 84, 3); for (let x = tx - 30; x < tx + 44; x += 8) { g.fillStyle = '#f2dca4'; g.fillRect(x, L1 - st - 14, 4, 6); } g.fillStyle = '#b0604a'; g.fillRect(tx, ty + 9, 13, L1 - ty); g.fillStyle = '#5a4a55'; g.fillRect(tx - 1, ty + 7, 15, 2); g.fillRect(tx + 2, ty + 4, 9, 3); g.fillRect(tx + 5, ty, 3, 4); g.fillStyle = '#fff6de'; g.fillRect(tx + 3, ty + 12, 7, 7); g.fillStyle = '#2a2230'; g.fillRect(tx + 6, ty + 13, 1, 3); g.fillRect(tx + 6, ty + 15, 3, 1);
    for (let x = 4; x < w; x += 19) { if (x > tx - 14 && x < tx + 16) continue; const q = L1 - st - 9 - (r() * 5 | 0); g.fillStyle = '#5b3a24'; g.fillRect(x + 5, q + 6, 2, 14); g.fillStyle = ['#d9852f', '#c4572a', '#7f9a3e'][r() * 3 | 0]; g.fillRect(x, q, 12, 9); g.fillRect(x + 2, q - 3, 8, 3); }
    HS.crowd(g, w, L1 - st - 4, st, a, b, r, false, 1); HS.wall(g, w, L1 - 4, a); HS.grass(g, w, L1, h - L1, false, 36, 20); const y = h - Math.round(h * .1); HS.man(g, HS.kit(b, 1), 2, 'run', w * .5 - 34 * z, y - h * .1, z, 0, 2); HS.man(g, HS.kit(b, 1), 0, 'dive', w * .5 - 4 * z - 40 * z, y, z); HS.man(g, HS.kit(a), 3, 'stiff', w * .5 - 4 * z, y - 1, z, 0, 1);
  },
  franchise(g, w, h, r) { // the office above the field
    const [a, b] = HS.sides(), z = h > 96 ? 3 : 2, fl = h - Math.round(h * .22); g.fillStyle = '#2a2f45'; g.fillRect(0, 0, w, h); const wx = 7, ww = w - 14, wh = Math.round(h * .6), v = document.createElement('canvas'); v.width = ww; v.height = wh; HS.night(v.getContext('2d'), ww, wh, a, b, Math.round(wh * .7), r); g.fillStyle = '#151a2c'; g.fillRect(wx - 3, 5, ww + 6, wh + 6); g.drawImage(v, wx, 8); g.fillStyle = '#151a2c'; g.fillRect(w * .33 | 0, 8, 2, wh); g.fillRect(w * .67 | 0, 8, 2, wh);
    const im = HS.face({ skin: SKIN[1], hair: '#5a3519', hs: 9, bs: 0, suit: 1, c1: '#33405f', c2: a.c1 }); if (im) g.drawImage(im, Math.round(w / 2 - 13 * z), fl - 26 * z + 6, 26 * z, 27 * z); g.fillStyle = '#6b4326'; g.fillRect(0, fl, w, h - fl); g.fillStyle = '#8f5c36'; g.fillRect(0, fl, w, 3); g.fillStyle = '#4d2f1a'; for (let x = w * .12; x < w; x += w * .38) g.fillRect(x | 0, fl + 8, w * .28 | 0, 1);
    HS.hat(g, a, w * .06, fl - 22, 2); const X = w * .8 | 0; g.fillStyle = '#e9c24e'; g.fillRect(X + 3, fl - 20, 8, 6); g.fillRect(X + 5, fl - 14, 4, 6); g.fillRect(X + 2, fl - 8, 10, 3); g.fillStyle = '#fff1b0'; g.fillRect(X + 4, fl - 19, 2, 4); g.fillStyle = '#3a2418'; g.fillRect(X + 1, fl - 5, 12, 5);
  },
  player(g, w, h, r) { const [a, b] = HS.sides(), L1 = Math.round(h * .56), z = h > 96 ? 3 : 2; HS.night(g, w, h, a, b, L1, r); const y = h - Math.round(h * .08); HS.man(g, HS.kit(b, 1), 2, 'run', w * .84, y - h * .17, 1, 1, 2); HS.man(g, HS.kit(a), 3, 'block', w * .68, y - h * .17, 1, 0, 0); HS.man(g, HS.kit(a), 1, 'aim', w / 2 - 11 * z, y, z); },
  coach(g, w, h, r) { // the board in the film room
    const [a] = HS.sides(), z = h > 96 ? 3 : 2; g.fillStyle = '#4a3a34'; g.fillRect(0, 0, w, h); g.fillStyle = '#8f5c36'; g.fillRect(5, 5, w - 10, h * .74); g.fillStyle = '#1f4a3e'; g.fillRect(8, 8, w - 16, h * .74 - 6); const P = (c, x, y, q = 1, u = 1) => { g.fillStyle = c; g.fillRect(Math.round(x), Math.round(y), q, u); }, O = (x, y) => { P('#eef4e6', x + 1, y, 3); P('#eef4e6', x + 1, y + 4, 3); P('#eef4e6', x, y + 1, 1, 3); P('#eef4e6', x + 4, y + 1, 1, 3); }, X = (x, y) => { for (let i = 0; i < 5; i++) { P('#f0a58c', x + i, y + i); P('#f0a58c', x + 4 - i, y + i); } };
    const m = h * .3; for (let x = 12; x < w - 14; x += 4) P('#5d8577', x, m + 9, 2); for (const f of [.12, .28, .44, .6, .78]) { O(w * f, m + 13); X(w * f + 2, m - 2); } for (let i = 0; i < 20; i++) { P('#ffe08a', w * .13 + 2, m + 10 - i); } for (let i = 0; i < 14; i++) P('#ffe08a', w * .13 + 3 + i, m - 10); P('#ffe08a', w * .13 + 14, m - 12, 1, 5); for (let i = 0; i < 16; i++) P('#ffe08a', w * .8 + (i < 8 ? 0 : i - 8), m + 10 - i, 1, 2);
    const im = HS.face({ skin: SKIN[2], hair: '#2b1a12', hs: 20, bs: 2, c1: a.c1, c2: lum(a.c2) > .15 ? a.c2 : '#f4f4f0', coach: 1 }); if (im) g.drawImage(im, Math.round(w / 2 - 13 * z), h - 27 * z + z, 26 * z, 27 * z);
  },
  exhibition(g, w, h, r) { const [a, b] = HS.sides(), L1 = Math.round(h * .5), z = Math.max(2, Math.floor(Math.min(w / 2.2 / 16, h * .62 / 13))); HS.night(g, w, h, a, b, L1, r); const y = h * .64 - 6.5 * z; g.fillStyle = 'rgba(0,0,0,.3)'; g.fillRect(w / 2 - 17 * z, y + 12 * z, 14 * z, 3); g.fillRect(w / 2 + 3 * z, y + 12 * z, 14 * z, 3); HS.hat(g, a, w / 2 - 17 * z, y, z); HS.hat(g, b, w / 2 + z, y, z, 1); },
  dynasty(g, w, h, r) { // the trophy and the banners
    const a = { c1: '#7a1f2b', c2: '#f0c75e' }; g.fillStyle = '#3b2430'; g.fillRect(0, 0, w, h); for (let x = 0; x < w; x += 12) { g.fillStyle = '#442a37'; g.fillRect(x, 0, 6, h); } for (let i = 0, n = Math.floor((w - 6) / 24); i < n; i++) { const x = Math.round((w - n * 24) / 2 + i * 24 + 3), l = 24 + (i % 2) * 5, c = i % 2 ? a.c2 : '#a8323f'; g.fillStyle = c; g.fillRect(x, 0, 18, l); for (let k = 0; k < 8; k++) { g.fillRect(x + k, l + k, 18 - k * 2, 1); } g.fillStyle = i % 2 ? '#7a1f2b' : '#f7e3a6'; g.fillRect(x + 6, 8, 6, 2); g.fillRect(x + 8, 10, 2, 7); g.fillRect(x + 6, 17, 6, 2); }
    const m = w / 2 | 0, z = h > 104 ? 3 : h > 76 ? 2 : 1; const R = (c, x, q, ww, hh) => { g.fillStyle = c; g.fillRect(Math.round(m + x * z), Math.round(h - 40 * z + 12 * z + q * z), ww * z, hh * z); };
    R('#3a2418', -11, 20, 22, 12); R('#5d3a26', -11, 20, 22, 2); R('#d9b04a', -5, 24, 10, 4); R('#c99a34', -6, 17, 12, 3); R('#e9c24e', -2, 11, 4, 6); R('#e9c24e', -8, -3, 16, 9); R('#e9c24e', -6, 6, 12, 3); R('#e9c24e', -4, 9, 8, 2); R('#fff1b0', -6, -2, 3, 7); R('#c99a34', 5, -2, 2, 8); R('#c99a34', -11, -1, 3, 1); R('#c99a34', -11, 0, 1, 5); R('#c99a34', -10, 5, 3, 1); R('#c99a34', 8, -1, 3, 1); R('#c99a34', 10, 0, 1, 5); R('#c99a34', 7, 5, 3, 1);
    for (let i = 0; i < w / 5; i++) { g.fillStyle = ['#f0c75e', '#e86a5a', '#ffffff', '#7fb4e0'][i % 4]; g.fillRect(r() * w | 0, 26 + r() * (h - 30) | 0, z > 1 ? 2 : 1, i % 3 ? 1 : 2); }
  },
  recruit(g, w, h) { // a freshman at his locker
    const z = h > 96 ? 3 : 2, a = { c1: '#1f5a48', c2: '#f0c75e' }; g.fillStyle = '#274437'; g.fillRect(0, 0, w, h); const n = Math.max(3, Math.round(w / 36)) | 1, lw = w / n; for (let i = 0; i < n; i++) { const x = Math.round(i * lw); g.fillStyle = i === n >> 1 ? '#13261f' : '#356351'; g.fillRect(x + 1, 6, lw - 2, h - 12); if (i === n >> 1) { g.fillStyle = '#ffe9b0'; g.fillRect(x + 4, 7, lw - 8, 2); continue; } g.fillStyle = '#417a63'; g.fillRect(x + 1, 6, lw - 2, 2); g.fillStyle = '#1d392e'; for (let k = 0; k < 4; k++) g.fillRect(x + 7, 14 + k * 4, lw - 14, 1); g.fillStyle = '#f0c75e'; g.fillRect(x + lw - 7 | 0, h * .5 | 0, 2, 6); }
    HS.hat(g, a, w * .06, h - 30, 2); g.fillStyle = '#7a5230'; g.fillRect(0, h - 5, w, 5); const im = HS.face({ skin: SKIN[2], hair: '#17110f', hs: 13, bs: 0, c1: a.c1, c2: a.c2, num: 7, smile: 1 }); if (im) g.drawImage(im, Math.round(w / 2 - 13 * z), h - 27 * z + z, 26 * z, 27 * z);
  },
  tv(g, w, h, r, x, y, tw, th, a, b, day) { g.fillStyle = '#17131c'; g.fillRect(x - 1, y - 1, tw + 2, th + 2); g.fillStyle = '#6a4a38'; g.fillRect(x, y, tw, th); g.fillStyle = '#87604a'; g.fillRect(x, y, tw, 2); g.fillStyle = '#17131c'; g.fillRect(x + 4, y + 5, tw - 20, th - 10); const v = document.createElement('canvas'), W = v.width = tw - 24, H = v.height = th - 14, q = v.getContext('2d'); q.imageSmoothingEnabled = false; HS.night(q, W, H, a, b, Math.round(H * .55), r, !day); const z = H > 80 && W > 90 ? 2 : 1; HS.man(q, HS.kit(a), 1, 'thrown', W * .1, H - 4, z); HS.man(q, HS.kit(b, 1), 2, 'run', W * .5, H - 8, z); HS.man(q, HS.kit(a), 2, 'reach', W * .7, H - 4, z); HS.ball(q, W * .5, H * .34); g.drawImage(v, x + 6, y + 7); g.fillStyle = '#e8cf9c'; g.fillRect(x + tw - 11, y + 9, 6, 6); g.fillRect(x + tw - 11, y + 19, 6, 6); g.fillStyle = '#3a2a22'; for (let k = 0; k < 4; k++) g.fillRect(x + tw - 12, y + 29 + k * 3, 8, 1); g.fillStyle = '#9aa2b4'; for (let k = 0; k < 9; k++) { g.fillRect(x + tw / 2 - 2 - k, y - 2 - k, 1, 1); g.fillRect(x + tw / 2 + 2 + k, y - 2 - k, 1, 1); } },
  room(g, w, h, c) { g.fillStyle = c; g.fillRect(0, 0, w, h); g.fillStyle = mix(c, '#ffffff', .06); for (let x = 0; x < w; x += 16) g.fillRect(x, 0, 8, h); g.fillStyle = '#5a3a28'; g.fillRect(0, h - 14, w, 14); g.fillStyle = '#79503a'; g.fillRect(0, h - 14, w, 2); },
  single(g, w, h, r) { const [a, b] = HS.sides(), tw = Math.min(w - 30, Math.round((h - 34) * 1.4)), th = Math.min(h - 34, Math.round(tw * .8)); HS_PICS.room(g, w, h, '#3a3550'); HS_PICS.tv(g, w, h, r, Math.round((w - tw) / 2), h - 16 - th, tw, th, a, b); },
  online(g, w, h, r) { const [a, b] = HS.sides(), tw = Math.floor(w / 2 - 20), th = Math.min(h - 34, Math.max(44, Math.round(tw * .72))), y = h - 16 - th; HS_PICS.room(g, w, h, '#24465a'); HS_PICS.tv(g, w, h, r, 10, y, tw, th, a, b); HS_PICS.tv(g, w, h, r, w - 10 - tw, y, tw, th, b, a); g.fillStyle = '#ffe08a'; const x0 = 10 + tw / 2, x1 = w - 10 - tw / 2; for (let i = 0; i <= 14; i++) { const k = i / 14; g.fillRect(Math.round(x0 + (x1 - x0) * k) - 1, Math.round(y - 14 - Math.sin(k * Math.PI) * Math.min(14, y - 18)), 3, 2); } },
};
// Portraits come back as a picture address, which needs a moment to load. The page is painted again once they are ready.
HS.face = function (o) { const id = JSON.stringify(o), k = this.faces ||= {}; if (k[id]) return k[id].complete && k[id].naturalWidth ? k[id] : null; const im = k[id] = new Image(); im.onload = () => this.paint(); im.src = portrait(o); return im.complete && im.naturalWidth ? im : null; };
HS.still = () => !POL.prefs.motion || matchMedia('(prefers-reduced-motion: reduce)').matches;
HS.paint = function () {
  clearInterval(this.timer); let play = null;
  for (const c of document.querySelectorAll('#hs canvas[data-pic]')) {
    const k = c.dataset.pic, b = c.getBoundingClientRect(); if (b.width < 2 || b.height < 2) continue; const px = k === 'title' ? b.width > 700 && b.height > 270 ? 4 : 3 : b.width > 330 ? 3 : b.height > 230 ? 3 : 2, w = Math.ceil(b.width / px), h = Math.ceil(b.height / px); c.width = w; c.height = h;
    // whole blocks: the canvas may hang over its frame by less than one block, never stretch
    c.style.width = w * px + 'px'; c.style.height = h * px + 'px';
    if (k === 'title') { const name = [...document.querySelectorAll('.hshero h1,.hshero small')].reduce((m, e) => Math.max(m, e.getBoundingClientRect().bottom), b.top); play = this.title(c, w, h, Math.ceil((name - b.top) / px) + 3); play(this.still() ? 3 : performance.now() / 1000); if (!this.still()) this.timer = setInterval(() => { if (!c.isConnected) return clearInterval(this.timer); if (!document.hidden && $('#modal').hidden) play(performance.now() / 1000); }, 80); }
    else { const g = c.getContext('2d'); g.imageSmoothingEnabled = false; HS_PICS[k](g, w, h, this.rnd(k.length * 77 + 5)); }
    c.style.width = c.style.height = '';
    c.style.setProperty('--w', w * px + 'px'); c.style.setProperty('--h', h * px + 'px');
  }
};

// ---- the pages ----
const hsPic = k => `<span class="hspic"><canvas data-pic="${k}" aria-hidden="true"></canvas></span>`;
const hsTile = (act, pic, t, d, n = 0) => `<button class="hstile" data-a="${act}">${hsPic(pic)}<span class="hscopy"><b>${t}</b><em>${d}</em>${n ? `<i>${n} saved</i>` : ''}</span></button>`;
const hsName = s => s.custom || s.who || savedName(s);
const hsWhere = s => [hsName(s) === savedName(s) ? '' : savedName(s), v2ModeTitle(s.mode)].filter(Boolean).join(' · ');
const hsGo = s => s ? `<button class="hsgo" data-a="load|${s.k}" style="--tc:${esc(s.c1)};--tc2:${esc(s.c2)}">${helmet(s, 96)}<span><small>Continue</small><b>${esc(hsName(s))}</b><em>${esc(hsWhere(s))}</em><em>${esc(s.bad ? 'Cannot be opened' : cldWhen(s))}</em></span>${hsIcon('go')}</button>` : '';
const HS_TOOLS = { paste: 'paste', polmanage: 'polmanage', polsettings: 'settings', v3clips: 'v3clips' };
// Buttons other files put at the foot of the old page: the known ones get their icon, the account sits at the top, anything new still shows.
function hsFrame(old, o) {
  const src = mcParse(old), foot = src?.querySelector?.('.v2foot'); if (!foot) return old; const all = [...foot.querySelectorAll('[data-a]')], acc = all.find(b => b.dataset.a === 'cloud'), away = src.querySelector('.cld-away')?.outerHTML || '', back = o.back;
  const one = b => { const k = HS_TOOLS[b.dataset.a.split('|')[0]]; return `<button class="${b.classList.contains('v2primary') ? 'hsmain' : ''}" data-a="${esc(b.dataset.a)}">${k ? hsIcon(k) : b.classList.contains('v2primary') ? hsIcon('plus') : ''}<span>${esc(b.textContent)}</span></button>`; }, rest = all.filter(b => b !== acc && b.dataset.a !== back), isMain = b => !!o.side && b.classList.contains('v2primary'), main = rest.filter(isMain).map(one).join(''), tools = rest.filter(b => !isMain(b)).map(one).join('');
  if (acc) acc.className = 'hsacc' + (acc.classList.contains('cld-look') ? ' hslook' : '');
  return `<div class="v2shell ${o.cl || ''}" id="hs">${o.top ? o.top(acc?.outerHTML || '') : `<header class="hshead ${o.mid ? 'hstabs' : ''}">${back ? `<button class="hsback" data-a="${back}" aria-label="Back">${hsIcon('back')}</button>` : ''}<h1>${o.t}</h1>${o.mid || ''}${acc?.outerHTML || ''}</header>`}<main class="v2body">${o.side ? `<div class="hsside">${hsPic(o.side)}${main}</div><div class="hsmine">${o.body}${away}</div>` : o.body + away}</main>${tools ? `<footer class="hsfoot">${tools}</footer>` : ''}</div>`;
}
const HS_MODES = { franchise: ['franchise', 'Franchise', 'Manage a team'], player: ['player', 'My Career', 'Play as a QB'], coach: ['coach', 'Coach Career', 'Build a coaching career'], college: ['dynasty', 'Dynasty', 'Build your program'], collegePlayer: ['recruit', 'My Career', 'From recruit to pro'], exhibition: ['exhibition', 'Exhibition', 'Play a single game'] };
{ const old = v2ModePage; v2ModePage = function () {
  const h = old(), a = saves(), k = UI.c271League;
  if (!C271_LEAGUES[k]) return hsFrame(h, { cl: 'hstitle', top: acc => `<header class="hshero">${hsPic('title')}<div><h1>Throwback <span>TD</span></h1><small>Version ${R23.version}</small></div>${acc}</header>`, body: `<div class="hsrow ${a.length ? 'has' : ''}">${hsGo(a[0])}${hsTile('c271league|nfl', 'nfl', 'NFL', 'Franchise, My Career, Coach Career, Exhibition')}${hsTile('c271league|college', 'college', 'College', 'Dynasty, My Career, Exhibition')}</div>` });
  const ids = c271LevelModes(k), last = a.find(s => ids.includes(s.mode || 'franchise')), today = h.includes('data-a="tt303today"');
  return hsFrame(h, { cl: 'hsmodes', t: C271_LEAGUES[k].title === 'NFL' ? 'NFL' : 'College', back: 'c271leaguehome', mid: `<nav class="hsswitch" aria-label="League">${['nfl', 'college'].map(x => `<button data-a="c271league|${x}" ${x === k ? 'class="on" aria-current="page"' : ''}>${x === 'nfl' ? 'NFL' : 'College'}</button>`).join('')}</nav>`, body: `${last || today ? `<div class="hsbands">${hsGo(last)}${today ? `<button class="hsgo hstoday" data-a="tt303today"><span class="hsweek"><small>Week</small>16</span><span><small>Franchise</small><b>Jump into today</b><em>Real records, stats and injuries so far</em></span>${hsIcon('go')}</button>` : ''}</div>` : ''}<div class="hsrow n${ids.length}">${ids.map(id => { const [pic, t, d] = HS_MODES[id]; return hsTile('v2mode|' + id, pic, t, d, a.filter(s => (s.mode || 'franchise') === id).length); }).join('')}</div>` });
}; }
if (typeof lvAsk === 'function') { const old = lvAsk; lvAsk = function () { const ex = UI.olAsk === 'exhibition'; return hsFrame(old(), { cl: 'hsask', t: ex ? 'Exhibition' : 'Franchise', back: 'lvhub', body: `<div class="hsrow n2">${hsTile('lvsingle', 'single', 'Single', ex ? 'Against the computer, or two players on this device' : 'Your own franchise on this device')}${hsTile('lvonline', 'online', 'Online', ex ? 'A live game against a friend on their own device' : 'One league with your friends, everybody runs a team')}</div>` }); }; }
// Saves, on their team's color. Shared by the list of one mode and by Manage saves.
polSaveCards = function (a, manage) { return a.length ? `<div class="hssaves">${a.map(s => { const n = x => x === undefined ? 0 : x, facts = s.bad ? 'Cannot be opened' : [cldWhen(s), n(s.seasons) ? s.seasons + (s.seasons === 1 ? ' season' : ' seasons') : '', n(s.titles) ? s.titles + (s.titles === 1 ? ' title' : ' titles') : '', s.gm].filter(Boolean).join(' · '); return `<div class="hssave" style="--tc:${esc(s.c1)};--tc2:${esc(s.c2)}"><button data-a="${manage ? 'polrename|' : 'load|'}${s.k}">${helmet(s, 80)}<span><b>${esc(hsName(s))}</b><em>${esc(hsWhere(s))}</em><em>${esc(facts)}</em>${manage ? `<small>Created ${esc(polDate(s.created))}</small>` : ''}</span>${manage ? '' : hsIcon('go')}</button>${manage ? polBtn('poldelete|' + s.k, 'Delete', 'pol-danger') : ''}</div>`; }).join('')}</div>` : '<p class="v2muted">No saves yet.</p>'; };
{ const old = v2SavePage; v2SavePage = function (mode) { return hsFrame(old(mode), { cl: 'hslist', t: v2ModeTitle(mode) + (mode === 'college' ? '' : ' saves'), back: 'v2hub', side: HS_MODES[mode]?.[0], body: polSaveCards(saves().filter(s => (s.mode || 'franchise') === mode), false) }); }; }
{ const old = ACT.polmanage; ACT.polmanage = () => { old(); const draw = UI.scr; if (!draw) return; screen(() => { // the saves first, the technical part under them
  const h = draw(), t = mcParse(h), m = t?.querySelector?.('.v2body'), s = m?.querySelector('.hssaves'); if (!s) return h; m.prepend(s); m.parentElement.classList.add('hsmanage'); const o = document.createElement('div'); o.append(t); return o.innerHTML; }); }; }

{ const old = titleScreen; titleScreen = function () { old(); if (!L) HS.paint(); }; }
if (typeof addEventListener === 'function' && typeof ResizeObserver === 'function') {
  let t = 0; addEventListener('resize', () => { clearTimeout(t); t = setTimeout(() => { if (!L) HS.paint(); }, 90); });
  const look = () => ['theme', 'motion', 'text'].map(k => document.documentElement.getAttribute('data-td-' + k)).join(); let was = look();
  new MutationObserver(() => { const n = look(); if (n === was) return; was = n; if (!L) HS.paint(); }).observe(document.documentElement, { attributes: true, attributeFilter: ['data-td-theme', 'data-td-motion', 'data-td-text'] });
  if (!L && $('#game').hidden) titleScreen();
}
