// Saved highlights. A play is written down while it runs (F.film in extras.js) and kept on this device as numbers: where everybody was, who
// had the ball and which move each man made. Watching one draws it again with the players, stadium and weather of the game itself, so
// changes to how a game looks show up here too. A video for friends is recorded from that picture on this device. Nothing is uploaded.
//
// A clip: frames are [ms, carrier, ball x, ball y, x and y of every man], in tenths of a yard. x is the rest of the picture:
//   g  the game (sky, weather, teams, who has the ball)     m  each man: skin, big, spot, sleeve, visor
//   s  [ms, state, carrier, handed, passing, scrambling]    f  [ms, man, bits]: 1 down, 2 fooled, 4 blocking, 8 facing upfield
//   a  [start, man, move, end]: moves from moves.js         b  the throw        h  stop and go        c  cuts        e  how it ended
// Clips saved before 3.3 have no x. hlOld() works one out from the positions.
const HL_MAX = 20, HL_TAIL = 900, HL_LEAD = 450, HL_VH = 360, HL_VW = 640; // the picture is 640 by 360, drawn at twice that size
const HL_END = { inc: 'inc', int: 'int', sack: 'sack' };

// ---- writing a play down ----
function v3ClipOwner() { return R23.ex ? 'Exhibition' : L ? String(L.v3HighlightId || L.created || slot || 'career') : 'Exhibition'; }
function v3ClipCapture(F, whole) { // whole: the play is over and the film has the tackle or the celebration on it too
  const G = F.G, r = F.res, f = F.reel?.f; if (!G || !r || !f || f.length < 5 || Tut.on || G.tut || !L || !F.ents?.length) return null;
  const q = n => Math.round(Number.isFinite(n) ? n * 10 : 0), first = f[0].t, ms = t => Math.round((t - first) * 1000), step = Math.max(2, Math.ceil(f.length / 200)), taken = f.filter((_, i) => i % step === 0 || i === f.length - 1), off = G.poss === 0 ? G.h : G.a, def = G.poss === 0 ? G.a : G.h, pt = T(off), dt = T(def);
  const who = r.car || r.tgt || r.by || F.carrier?.p || F.qb?.p, what = r.dtd ? 'Pick six' : r.td ? (F.two ? 'Two-point conversion' : 'Touchdown') : r.k === 'inc' ? 'Incomplete pass' : r.k === 'int' ? 'Interception' : r.k === 'fum' ? 'Fumble' : r.k === 'sack' ? 'Sack' : r.k === 'ret' ? 'Kick return' : r.k === 'pass' ? 'Completion' : 'Run', yards = Number.isFinite(r.y) ? Math.round(r.y) : 0;
  const star = r.k === 'int' ? r.by : r.k === 'sack' ? r.tack : who, players = F.ents.map(e => [+!!e.sd, +e.p?.num || 0, String(e.p ? nm(e.p) : 'Player').slice(0, 32)]);
  const frames = taken.map(a => { const ball = a.b && a.st === 'air' ? a.b : null, pos = a.e[a.c]; return [ms(a.t), a.c, ball ? q(ball.x) : pos ? q(pos[0]) : -999, ball ? q(ball.y) : pos ? q(pos[1]) : -999, ...a.e.flatMap(e => [q(e[0]), q(e[1])])]; });
  if (!whole) { const c = F.ents.indexOf(F.carrier), m = F.ents[c]; frames.push([frames.at(-1)[0] + 40, c, m ? q(m.x) : -999, m ? q(m.y) : -999, ...F.ents.flatMap(e => [q(e.x), q(e.y)])]); }
  return { id: Date.now().toString(36) + '-' + (++V3.clipSeq).toString(36), owner: v3ClipOwner(), title: what + (yards && !['inc', 'int'].includes(r.k) && !F.two ? `, ${yards} yard${Math.abs(yards) === 1 ? '' : 's'}` : ''), player: star ? full(star) : '', match: pt.ab + ' vs ' + dt.ab, year: L.year, week: R23.ex ? 'Exhibition' : weekLabel(), q: G.q, t: Math.ceil(G.t), td: !!r.td, kind: r.k, y: yards, colors: [pt.c1, dt.c1], abbr: [pt.ab, dt.ab], los: q(F.los), togo: q(F.togo), w: q(W), players, frames, x: hlDetail(F, f, ms) };
}
function hlDetail(F, f, ms) {
  const G = F.G, r = F.res, n2 = v => Math.round(v * 100) / 100, s = [], fl = [], a = [], h = [], c = [], bits = [], now = [], team = t => ({ id: t.id, ab: t.ab, city: t.city, name: t.name, c1: t.c1, c2: t.c2 }); let b = null, key = '', hes = null, cut = null, toss = null;
  for (const q of f) {
    const t = ms(q.t), k = [q.st, q.c, +!!q.hd, +!!q.ps, +!!q.sc]; if (k.join() !== key) { key = k.join(); s.push([t, ...k]); } if (toss === null && q.st === 'live' && !q.hd && !q.ps) toss = t;
    if (q.st === 'air' && q.b) { if (!b) b = { t: t - Math.round((q.b.t || 0) * 1000), sx: n2(q.b.sx), sy: n2(q.b.sy), T: n2(q.b.T), peak: n2(q.b.peak), d: n2(q.b.d), to: q.tg }; b.tx = n2(q.b.tx); b.ty = n2(q.b.ty); }
    if (q.h && !hes) h.push(hes = [t - Math.round(q.h.t * 1000), n2(q.h.stop), n2(q.h.hold), n2(q.h.go), t]); if (q.h) hes[4] = t; else hes = null;
    if (q.cut > 0 && !cut) c.push(cut = [t, t]); if (q.cut > 0) cut[1] = t; else cut = null;
    q.e.forEach((e, i) => {
      const v = (e[6] > .45 ? 1 : 0) | (e[7] > 0 ? 2 : 0) | (e[8] ? 4 : 0) | (e[5] > 0 ? 8 : 0), an = e[10], was = now[i]; if (v !== bits[i]) { bits[i] = v; fl.push([t, i, v]); }
      if (was && (!an || an.n !== was.n || an.t < was.at - .001)) { was.row[3] = t; now[i] = null; }
      if (an) { if (!now[i]) { const { t: at, n, ...o } = an, m = { n }; for (const z in o) if (typeof o[z] === 'number') m[z] = n2(o[z]); else if (Array.isArray(o[z])) m[z] = o[z].map(n2); now[i] = { n, row: [t - Math.round(at * 1000), i, m, 1e6] }; a.push(now[i].row); } now[i].at = an.t; }
    });
  }
  const S = G.bs, bs = S && S.lvl ? { lvl: S.lvl, c: S.c, big: S.big, bits: S.bits, white: S.white, neutral: S.neutral } : undefined;
  return { v: 1, g: { h: team(T(G.h)), a: team(T(G.a)), poss: G.poss, wx: F.wx || 'clear', sky: skyFor(G), ph: L.phase, wk: L.week, col: +!!L.college, me: G.h === me() ? 0 : G.a === me() ? 1 : -1, kit: L.r23kit, ret: +!!F.ret, bs }, m: F.ents.map(e => { const p = e.p || {}; return [p.sk || 0, +(['OT', 'IOL', 'DL'].includes(p.pos)), e.r || '', p.v3Look?.sleeve || 0, p.v3Look?.visor || 0]; }), s, f: fl, a, b, h, c, toss, give: n2(F.giveAt || 0), e: { how: F.how, tack: F.ents.findIndex(e => r.tack && e.p === r.tack), k: r.k } };
}
function v3RememberClip(F) {
  V3.lastClip = V3.open = null; const clip = v3ClipCapture(F); if (!clip) return; V3.lastClip = clip; V3.open = { clip, reel: F.reel };
  const score = c => (c.td ? 35 : 0) + (c.kind === 'int' ? 25 : 0) + Math.max(0, c.y); if ((clip.td || clip.y >= 20 || clip.kind === 'int') && !(V3.bestClip && score(V3.bestClip) > score(clip))) V3.bestClip = clip;
}
// The whistle is where a clip can be saved, but the tackle and the celebration come after it. They are added when the play is put away.
function hlFinish(F) {
  const o = V3.open; V3.open = null; if (!o || F.reel !== o.reel) return; const c = v3ClipCapture(F, 1); if (!c) return; o.clip.frames = c.frames; o.clip.x = c.x;
  const list = v3Clips(), i = list.findIndex(x => x.id === o.clip.id); if (i >= 0) { list[i] = o.clip; hlKeep(list); }
}
{ const old = F.dead; F.dead = function (...a) { const was = this.st === 'dead', out = old.apply(this, a); if (!was) v3RememberClip(this); return out; }; }
{ const old = F.finish; F.finish = function (...a) { try { hlFinish(this); } catch (e) { console.warn('Highlight', e); } return old.apply(this, a); }; }
{ const old = Game.start; Game.start = function (...a) { V3.lastClip = V3.bestClip = V3.open = null; return old.apply(this, a); }; }

// ---- keeping them ----
function v3Clips() { try { const a = JSON.parse(ttSaveDecode(localStorage.getItem(V3.clipKey)) || '[]'); return Array.isArray(a) ? a.filter(v3ValidClip) : []; } catch { return []; } }
function v3ValidClip(c) { return !!(c && typeof c.id === 'string' && typeof c.title === 'string' && typeof c.match === 'string' && Array.isArray(c.players) && c.players.length > 0 && c.players.length <= 33 && c.players.every(p => Array.isArray(p) && p.length === 3) && Array.isArray(c.frames) && c.frames.length >= 2 && c.frames.length <= 210 && c.frames.every(f => Array.isArray(f) && f.length === 4 + c.players.length * 2 && f.every(Number.isFinite)) && Array.isArray(c.colors) && c.colors.length === 2 && Array.isArray(c.abbr) && c.abbr.length === 2 && Number.isFinite(c.w) && c.w > 0); }
function hlKeep(list) { try { localStorage.setItem(V3.clipKey, ttSaveEncode(JSON.stringify(list))); return true; } catch { return false; } }
function v3StoreClip(c) {
  if (!v3ValidClip(c)) return 'No recorded play available.'; const list = v3Clips(); if (list.some(x => x.id === c.id)) return 'Already saved.'; if (list.length >= HL_MAX) return `All ${HL_MAX} highlight slots are used. Delete a clip first.`;
  return hlKeep([c, ...list]) ? 'Highlight saved.' : 'Storage is full. Delete a highlight or export a career backup.';
}
ACT.v3saveClip = k => {
  const r = v3StoreClip(k === 'best' ? V3.bestClip : V3.lastClip), ok = r === 'Highlight saved.'; toast(ok ? 'Highlight saved. Open Highlights to watch or share it.' : r);
  if (ok || r === 'Already saved.') for (const b of document.querySelectorAll('#pre [data-a="v3saveClip|last"]')) { b.textContent = 'Saved ✓'; b.disabled = true; }
};

// ---- a clip from before 3.3: the same fields, worked out from where everybody was ----
const hlTeams = () => [L?.teams || [], ...(typeof C260_TEAMS === 'object' ? [C260_TEAMS] : []), ...[...TEAM_DATA, ...TEAM_SETS.original].map(([city, name, ab, c1, c2], id) => ({ id, city, name, ab, c1, c2 }))].flat();
function hlTeam(ab, c1) { const all = hlTeams().filter(t => t?.ab === ab), t = all.find(t => t.c1 === c1) || all[0]; return t ? { id: t.id, ab, city: t.city, name: t.name, c1: v3Hex(c1, t.c1), c2: t.c2 } : { id: 0, ab, city: ab, name: ab, c1: v3Hex(c1), c2: '#f4f4f0' }; }
function hlOld(c) {
  const f = c.frames, full = c.players.length === 22 && c.kind !== 'ret', spot = i => !full ? '' : i < 5 ? 'OL' : i < 11 ? ['QB', 'R', 'E', 'A', 'B', 'S'][i - 5] : i < 15 ? 'DL' : i < 18 ? 'LB' : 'DB', end = f.at(-1), at = q => q[1] >= 0 ? [q[4 + q[1] * 2], q[5 + q[1] * 2]] : [NaN, NaN];
  const air = f.map(q => q[2] > -900 && !(Math.abs(q[2] - at(q)[0]) < 2 && Math.abs(q[3] - at(q)[1]) < 2)), i0 = ['ret', 'run', 'sack'].includes(c.kind) ? -1 : air.indexOf(true), i1 = i0 < 0 ? -1 : air.lastIndexOf(true), how = c.td ? 'td' : HL_END[c.kind] || 'tackle', s = [], a = []; let b = null, key = '';
  if (i0 >= 0) { const p = f[Math.max(0, i0 - 1)], q = f[i1], from = at(p)[0] > 0 ? at(p) : [f[i0][2], f[i0][3]], d = Math.hypot(q[2] - from[0], q[3] - from[1]) / 10, near = f[Math.min(f.length - 1, i1 + 1)]; let to = near[1], m = 40; if (!(to >= 0) || c.players[to][0]) for (let i = to = 0; i < c.players.length; i++) { const z = Math.hypot(q[4 + i * 2] - q[2], q[5 + i * 2] - q[3]); if (!c.players[i][0] && z < m) { m = z; to = i; } } b = { t: p[0], sx: from[0] / 10, sy: from[1] / 10, tx: q[2] / 10, ty: q[3] / 10, T: Math.max(.2, (q[0] - p[0]) / 1000), peak: 1 + d * .09, d, to }; }
  f.forEach((q, i) => { const last = i === f.length - 1, st = last ? 'dead' : i >= i0 && i <= i1 && i0 >= 0 ? 'air' : 'live', pass = +(i0 >= 0 && i < i0 || c.kind === 'sack'), k = [st, st === 'air' ? -1 : q[1], +!pass, pass, 0]; if (k.join() !== key) { key = k.join(); s.push([q[0], ...k]); } });
  const man = end[1]; let tack = -1; if (man >= 0 && (how === 'tackle' || how === 'sack')) { let m = 35; c.players.forEach((p, i) => { const z = Math.hypot(end[4 + i * 2] - at(end)[0], end[5 + i * 2] - at(end)[1]); if (p[0] !== c.players[man][0] && z < m) { m = z; tack = i; } }); if (tack >= 0) a.push([end[0], man, { n: 'wrapped', T: .5, hold: 1 }, 1e6], [end[0], tack, { n: 'wrap', T: .5, hold: how === 'sack' ? 0 : 1 }, 1e6]); }
  const skin = i => spin([...String(c.players[i][2])].reduce((n, x) => n * 31 + x.charCodeAt(0) | 0, 7), 3) % 4;
  return { v: 0, g: { h: hlTeam(c.abbr[0], c.colors[0]), a: hlTeam(c.abbr[1], c.colors[1]), poss: 0, wx: 'clear', sky: ['day', 'dusk', 'night'][spin(c.t || 0, c.q || 0) % 3], ph: 'reg', wk: 1, col: 0, me: -1, ret: +(c.kind === 'ret') }, m: c.players.map((p, i) => [skin(i), +(full && (i < 5 || i > 10 && i < 15)), spot(i), 0, 0]), s, f: [], a, b, h: [], c: [], toss: null, give: 0, e: { how, tack, k: c.kind } };
}

const hlName = c => c.title.replace(' · ', ', ').replace(/(-?\d+) yd$/, '$1 yards');

// ---- playing one back ----
// The stage is the game's own field object with a play of its own on it, so every drawing routine is the one the game uses.
const HL_QUIET = {
  rp: { film: 1 }, ui: {},
  zoomIn() { const [X, Y, z] = this.eye, w = HL_VW / z / 2, h = HL_VH / z / 2, g = this.g; g.translate(HL_VW / 2, HL_VH / 2); g.scale(z, z); g.translate(-clamp(Math.round(X), w, HL_VW - w), -clamp(Math.round(Y), h, HL_VH - h)); }, // closer in as the play is decided
  canMove: () => false, canGive: () => false, ready: () => false, named() { }, gas() { }, elite() { }, mark() { }, banner() { },
  loop2(X, Y, rx, ry, c, w) { if (c !== '#ff5a4a' && c !== '#ffb347') F.loop2.call(this, X, Y, rx, ry, c, w); }, // no warning ring: nobody has to throw this one
  scene() { const d = this.st === 'dead', big = this.end.big; this.joy = d && big ? big > 0 ? this.G.poss : 1 - this.G.poss : null; const to = this.st === 'air' ? .45 : !d ? .3 : this.joy === 0 ? 1 : this.joy === 1 ? .06 : .3; this.hype += (to - this.hype) * Math.min(1, this.dt * (to > this.hype ? 5 : 1.2)); },
  replaySign() { hlSign(this); },
};
// Runs f with the sizes and the league of the clip, then puts the ones of the open career back.
function hlIn(o, f) { const keep = [L, VH, TOP, PXY, FIELD_H]; L = o.L; VH = HL_VH; TOP = 60; PXY = 7; FIELD_H = Math.round(W * PXY); try { return f(); } finally { [L, VH, TOP, PXY, FIELD_H] = keep; } }
function hlStage(c, cv, z = 2) {
  let x = c.x && c.x.v === 1 && c.x.g && Array.isArray(c.x.s) && c.x.m?.length === c.players.length ? c.x : hlOld(c); const end = c.frames.at(-1); if (!x.s.some(s => s[1] === 'dead')) x = { ...x, s: [...x.s, [end[0], 'dead', end[1], 1, 0, 0]] }; // saved at the whistle and never put away
  const g = x.g, fix = t => ({ ...t, c1: v3Hex(t.c1), c2: v3Hex(t.c2, '#f4f4f0') }), teams = [fix(g.h), fix(g.a)], last = end[0], down = x.s.find(s => s[1] === 'dead')[0], how = x.e.how;
  const o = Object.assign(Object.create(F), HL_QUIET, {
    c, x, cv, g: cv.getContext('2d'), z, VW: HL_VW, sc: 1, L: { teams, phase: g.ph, week: g.wk, college: g.col ? {} : null, me: g.me, r23kit: g.kit, set: {}, pl: {} }, G: { h: 0, a: 1, poss: g.poss, my: 0, sc: [0, 0], dn: 1, tg: 10, q: c.q, t: c.t, wx: g.wx, sky: g.sky, bs: g.bs }, wx: g.wx,
    los: c.los / 10, togo: c.togo / 10, ret: g.ret, two: false, field: null, parts: [], ghosts: [], msg: null, aim: null, path: 0, shake: 0, hype: .3, joy: null, ball: null, hes: null, wonAt: null, layAt: null, cutT: 0, t: 0, dt: 0, cam: 0, camTo: undefined, camV: 0, c272Zoom: 1, K: null, play: null, down, last, len: Math.max(last, down + (how === 'td' ? 2000 : HL_TAIL)) + HL_LEAD, at: -1, i: 0, how: undefined, carrier: null, st: 'live', giveAt: x.give,
    end: { how, big: how === 'td' ? 1 : how === 'int' || how === 'sack' || x.e.k === 'fum' ? -1 : c.y >= 15 ? 1 : 0 },
  });
  hlIn(o, () => {
    o.kit = kits(0, 1); const kit = [o.kit[g.poss], o.kit[1 - g.poss]], f = c.frames[0]; o.ents = c.players.map(([sd, num, name], i) => { const [sk, big, r, sleeve, visor] = x.m[i], look = sleeve || visor ? { sleeve, visor } : undefined, p = { rand: 1, id: i, num, fn: '', ln: name, att: {}, pos: '', sk }; return { p, sd: sd ? 1 : 0, r, x: f[4 + i * 2] / 10, y: f[5 + i * 2] / 10, vx: 0, vy: 0, fx: i * 3 % 8, stun: 0, bite: 0, eng: null, an: null, face: sd ? -1 : 1, spr: manSprites(kit[sd ? 1 : 0], clamp(sk | 0, 0, 3), !!big, look) }; });
    const by = r => o.ents.find(e => e.r === r), none = { p: {}, x: -40, y: MID, vx: 0, vy: 0 }; o.qb = by('QB') || none; o.rb = by('R') || none; o.te = by('E'); o.wa = by('A'); o.wb = by('B'); o.ws = by('S'); o.def = o.ents.filter(e => e.sd); o.ol = o.ents.filter(e => e.r === 'OL'); o.elig = [o.wa, o.te, o.wb, o.rb, o.ws].filter(e => e && e !== none); if (!o.elig.length) o.elig = [o.ents[0]]; o.res = { k: x.e.k, y: c.y, td: c.td, tack: o.ents[x.e.tack]?.p };
    // the camera runs through the play once, the way it does in a game, so moving the slider always shows the same picture
    o.cam = o.camGoal(o.los - 1); o.cams = []; let ex = o.qb === none ? o.los : o.qb.x, ey = MID, ez = 1.12; for (let t = 0; t <= o.len; t += 40) {
      hlPose(o, t); o.pan(.04); const b = o.st === 'air' ? o.ball : o.carrier, thrown = o.passing && o.carrier === o.qb, to = o.st === 'dead' ? 1.75 : o.st === 'air' ? 1.2 : thrown ? 1.12 : 1.45, near = o.st === 'air' || thrown ? .12 : .2; if (b) { ex += (b.x - ex) * near; ey += ((thrown ? MID : b.y) - ey) * near; } ez += (to - ez) * .07; o.cams.push([o.cam, ex, ey, ez]);
    }
  });
  return o;
}
function hlPose(o, clock) { // clock: ms since the clip began, with the moment before the snap in it
  const { c, x } = o, f = c.frames, t = Math.max(0, clock - HL_LEAD), now = list => { let r = null; for (const e of list) if (e[0] <= t) r = e; else break; return r; };
  let i = o.i < f.length && f[o.i][0] <= t ? o.i : 0; while (i < f.length - 2 && f[i + 1][0] <= t) i++; o.i = i; const a = f[i], b = f[i + 1], k = clamp((t - a[0]) / (b[0] - a[0] || 1), 0, 1), p = f[Math.max(0, i - 1)], n = f[Math.min(f.length - 1, i + 2)], still = t <= 0 || t >= o.last, s = now(x.s) || x.s[0];
  [, o.st, , o.handed, o.passing, o.scram] = s; o.carrier = o.ents[s[2]] || null; o.how = o.st === 'dead' ? x.e.how : undefined; o.t0 = t / 1000; if (x.toss != null) o.giveAt = x.toss / 1000; o.pt = t / 1000; o.deadT = 2 - (t - o.down) / 1000;
  o.ents.forEach((e, j) => { const X = 4 + j * 2, w = (n[0] - p[0]) / 1000 || 1; e.x = (a[X] + (b[X] - a[X]) * k) / 10; e.y = (a[X + 1] + (b[X + 1] - a[X + 1]) * k) / 10; e.vx = still ? 0 : (n[X] - p[X]) / 10 / w; e.vy = still ? 0 : (n[X + 1] - p[X + 1]) / 10 / w; e.stun = e.bite = 0; e.eng = null; e.zy = undefined; e.an = null; e.ttFight = t / 1000 + j * .13; });
  for (const [at, j, v] of x.f) { if (at > t) break; const e = o.ents[j]; if (!e) continue; e.stun = v & 1 ? 1 : 0; e.bite = v & 2 ? 1 : 0; e.eng = v & 4 && o.st !== 'dead' ? e : null; e.face = v & 8 ? 1 : -1; e.ft = 0; }
  for (const [at, j, m, stop] of x.a) { const e = o.ents[j], u = (t - at) / 1000; if (!e || u < 0 || t >= stop && !(stop >= o.last && m.hold) || !m.hold && u >= m.T || !MOVES[m.n] && m.n !== 'tuck') continue; e.an = { ...m, t: u }; }
  const h = x.h.find(h => h[0] <= t && t <= h[4]); o.hes = h ? { t: (t - h[0]) / 1000, stop: h[1], hold: h[2], go: h[3] } : null; o.cutT = x.c.some(c => c[0] <= t && t <= c[1]) ? .1 : 0; if (!o.cutT) o.ghosts = [];
  if (x.b) { const B = o.ball = { ...x.b, tgt: o.ents[x.b.to], t: clamp((t - x.b.t) / 1000, 0, x.b.T) }, u = B.t / B.T; B.x = B.sx + (B.tx - B.sx) * u; B.y = B.sy + (B.ty - B.sy) * u; B.h = o.lift(u); } else { o.ball = null; if (o.st === 'air') o.st = 'live'; }
}
// Draws the clip at one moment. dt is how much time went by since the last picture, 0 for a still one.
function hlDraw(o, clock, dt = 0) {
  hlIn(o, () => {
    clock = clamp(clock, 0, o.len); const was = o.at; hlPose(o, clock); o.dt = dt; o.t += dt; const i = clock / 40, a = o.cams[Math.floor(i)] ?? o.cams.at(-1), b = o.cams[Math.ceil(i)] ?? a; const [cam, ex, ey, ez] = a.map((v, n) => v + (b[n] - v) * (i % 1)); o.cam = cam; o.cx = Math.round(cam * PXX); o.eye = [o.sx(ex), o.sy(ey) - 10, ez]; o.at = clock;
    if (!dt || clock < was) o.parts = []; for (const p of o.parts) { p.l -= dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += (p.g || 0) * dt; } o.parts = o.parts.filter(p => p.l > 0);
    if (dt && POL.prefs.motion && was - HL_LEAD < o.down && clock - HL_LEAD >= o.down) { const c = o.carrier; if (o.how === 'td') { L.me = o.G.poss; o.confetti(); L.me = o.x.g.me; } else if (c && ['tackle', 'sack', 'int'].includes(o.how)) o.dust(c, 10); }
    const g = o.g; g.setTransform(o.z, 0, 0, o.z, 0, 0); g.imageSmoothingEnabled = false; g.globalAlpha = 1; o.draw();
  });
}
// Teams and clock at the top. Whose play it is and what he did, as it starts and again when it is over.
function hlSign(o) {
  const g = o.g, c = o.c, t = o.at - HL_LEAD, box = (k, x, y, w, h) => { g.fillStyle = k; g.fillRect(x, y, w, h); }, put = (s, x, y, z, k, al = 'left') => { g.font = `${z}px "Jersey 15", monospace`; g.textAlign = al; g.fillStyle = k; g.fillText(s, x, y); }, teams = o.L.teams, off = o.x.g.poss, two = [teams[off], teams[1 - off]];
  let x = 12; for (const [i, tm] of two.entries()) { g.font = '20px "Jersey 15", monospace'; const w = Math.ceil(g.measureText(tm.ab)?.width || 30) + 16; box(tm.c1, x, 8, w, 22); put(tm.ab, x + 8, 25, 20, inkOn(tm.c1)); x += w; if (!i) { box('#0a1030', x, 8, 24, 22); put('vs', x + 12, 24, 16, '#c9d3e6', 'center'); x += 24; } }
  const s = Math.max(0, c.t | 0), clock = `${c.q > 4 ? 'OT' : 'Q' + c.q}  ${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; box('#0a1030', x, 8, 74, 22); put(clock, x + 37, 24, 17, '#ffffff', 'center'); box('#0a1030', HL_VW - 124, 8, 112, 22); put('THROWBACK TD', HL_VW - 68, 24, 17, '#ffe14d', 'center');
  const intro = clamp(Math.min((o.at + 1) / 160, (1900 - o.at) / 220), 0, 1), out = clamp((t - o.down - 120) / 200, 0, 1), k = Math.max(intro, out); if (k <= 0) return;
  const who = c.player || c.match, title = out ? hlName(c) : who, name = out ? who : `${c.match}, ${c.week}`, mine = c.kind === 'int' || c.kind === 'sack' ? two[1] : two[0], wide = (s, z) => { g.font = `${z}px "Jersey 15", monospace`; return g.measureText(s)?.width || 150; };
  const w = Math.min(HL_VW - 24, Math.ceil(Math.max(wide(title, 34), wide(name, 21), 120)) + 90), X = Math.round(HL_VW - 12 - w + (1 - k) * (w + 20)), [ex, ey, z] = o.eye, half = HL_VH / z / 2, low = out && (o.sy(o.carrier?.y ?? MID) - clamp(ey, half, HL_VH - half)) * z > 70 ? 40 : HL_VH - 70; // it moves up when the play ended down there
  g.save(); box('#0a1030', X, low, w, 60); box(mine.c1, X, low, 62, 60); box(mine.c2, X + 62, low, 4, 60); g.imageSmoothingEnabled = false; g.drawImage(bake(HELMET, helmetPal(mine)), X + 7, low + 10, 48, 39); put(title, X + 78, low + 30, 34, '#ffffff'); put(name, X + 78, low + 51, 21, '#ffe14d'); g.restore();
}

// ---- the pages ----
const hlDay = c => `${c.year}, ${esc(c.week)}`, hlTitle = c => esc(hlName(c));
function v3ClipScreen() {
  const a = v3Clips(); return v2Shell('Saved highlights', `${a.length} of ${HL_MAX} saved on this device`, a.length ? `<div class="hllist">${a.map(c => `<button class="hlcard" data-a="v3watch|${esc(c.id)}"><canvas data-clip="${esc(c.id)}" width="${HL_VW}" height="${HL_VH}" aria-hidden="true"></canvas><b>${hlTitle(c)}</b><span>${esc(c.player || c.match)}</span><small>${esc(c.match)}, ${hlDay(c)}</small></button>`).join('')}</div>` : '<p class="v2muted">After a play, tap Save highlight. It shows up here, and you can watch it again or make a video of it for your friends.</p>', polBtn('close', 'Back'));
}
const HLP = { id: null, o: null, t: 0, on: false, slow: false, raf: 0, last: 0, rec: null, out: null, thumbs: new Map(), job: 0 };
const hlIcon = on => on ? 'Pause' : 'Play', hlClip = () => v3Clips().find(c => c.id === HLP.id);
function v3WatchScreen() {
  const c = hlClip(); if (!c) return v3ClipScreen();
  return v2Shell(hlTitle(c), `${esc(c.player || c.match)}, ${esc(c.match)}, ${hlDay(c)}`, `<div class="hlwatch"><canvas id="hl-cv" width="${HL_VW * 2}" height="${HL_VH * 2}" role="img" aria-label="${hlTitle(c)}, ${esc(c.player || c.match)}"></canvas><div class="hlbar">${polBtn('hlplay', 'Pause', 'v2primary')}<input type="range" id="hl-scrub" aria-label="Position in the clip" min="0" max="1000" value="0">${polBtn('hlslow', 'Slow motion', HLP.slow ? 'selected' : '')}</div><div class="hlshare" id="hl-share">${hlShare()}</div></div>`, polBtn('v3clips', 'Back') + polBtn('v3deleteClip|' + c.id, 'Delete'));
}
function hlShare() {
  const r = HLP.rec, f = HLP.out; if (r) return `<p>Recording the video while it plays. Keep this page open.</p><div class="hlmeter"><i id="hl-meter"></i></div>${polBtn('hlstop', 'Cancel')}`;
  if (f) return `<p>Your video is ready (${(f.file.size / 1048576).toFixed(1)} MB, no sound).</p><div class="v2row">${f.send ? polBtn('hlsend', 'Send to a friend', 'v2primary') : ''}${polBtn('hlsave', 'Save the video', f.send ? '' : 'v2primary')}</div>`;
  return hlFormat() ? `<p>Make a video of this play to send to your friends.</p>${polBtn('hlmake', 'Make a video')}` : '<p>This browser cannot make videos. Chrome, Edge and Safari can.</p>';
}
const hlShow = () => { const e = $('#hl-share'); if (e) e.innerHTML = hlShare(); const b = $('#sheet [data-a="hlplay"]'), s = $('#hl-scrub'), z = $('#sheet [data-a="hlslow"]'); if (b) { b.textContent = hlIcon(HLP.on); b.disabled = !!HLP.rec; } if (s) s.disabled = !!HLP.rec; if (z) { z.disabled = !!HLP.rec; z.classList.toggle('selected', HLP.slow); z.setAttribute('aria-pressed', HLP.slow); } };
function hlPaint(dt) { // false once the page is gone
  const cv = $('#hl-cv'), o = HLP.o; if (!cv || !o || $('#modal').hidden || UI.scr !== v3WatchScreen) return false; if (o.cv !== cv) cv.replaceWith(o.cv); // the page was drawn again: keep the picture that may be recording
  hlDraw(o, HLP.t, dt); const s = $('#hl-scrub'); if (s) s.value = Math.round(HLP.t / o.len * 1000); return true;
}
function hlRun(on) {
  cancelAnimationFrame(HLP.raf); HLP.raf = 0; HLP.on = on; if (on && HLP.o && HLP.t >= HLP.o.len) HLP.t = 0; HLP.last = 0; hlShow(); if (!on) return;
  const tick = now => {
    HLP.raf = 0; const dt = HLP.last ? Math.min(.05, (now - HLP.last) / 1000) : 0; HLP.last = now; HLP.t = Math.min(HLP.o.len, HLP.t + dt * 1000 * (HLP.slow && !HLP.rec ? .4 : 1));
    if (!hlPaint(dt * (HLP.slow && !HLP.rec ? .4 : 1))) { HLP.on = false; hlCancel(); return; } const m = $('#hl-meter'); if (m) m.style.width = HLP.t / HLP.o.len * 100 + '%';
    if (HLP.t >= HLP.o.len) { HLP.on = false; hlShow(); if (HLP.rec) hlDone(); return; } HLP.raf = requestAnimationFrame(tick);
  }; HLP.raf = requestAnimationFrame(tick);
}
function hlLeave() { hlRun(false); hlCancel(); if (HLP.out) URL.revokeObjectURL(HLP.out.url); HLP.out = null; }
ACT.v3clips = () => { hlLeave(); HLP.o = null; screen(v3ClipScreen); hlThumbs(); };
ACT.v3watch = id => {
  const c = v3Clips().find(x => x.id === id); if (!c) return; hlLeave(); HLP.id = id; HLP.t = 0; screen(v3WatchScreen); const cv = $('#hl-cv'); if (!cv) return;
  try { HLP.o = hlStage(c, cv); hlDraw(HLP.o, 0); } catch (e) { console.warn('Highlight', e); HLP.o = null; nope('This highlight could not be opened.'); return; } hlRun(true);
};
ACT.hlplay = () => { if (HLP.o && !HLP.rec) hlRun(!HLP.on); };
ACT.hlslow = () => { HLP.slow = !HLP.slow; hlShow(); };
ACT.v3deleteClip = id => { const c = v3Clips().find(c => c.id === id); if (!c) return; hlLeave(); modal(`<h2>Delete this highlight?</h2><p>${hlTitle(c)}, ${esc(c.player || c.match)}. It cannot be brought back.</p><div class="row end">${polBtn('v3watch|' + id, 'Keep it')}${polBtn('v3removeClip|' + id, 'Delete', 'pol-danger')}</div>`); };
ACT.v3removeClip = id => { if (!hlKeep(v3Clips().filter(c => c.id !== id))) return nope('Could not delete highlight.'); HLP.thumbs.delete(id); ACT.v3clips(); };
document.addEventListener('input', e => { if (e.target.id !== 'hl-scrub' || !HLP.o || HLP.rec) return; hlRun(false); HLP.t = +e.target.value / 1000 * HLP.o.len; hlPaint(0); });
addEventListener('resize', () => setTimeout(() => { if ($('#modal').hidden) return; if (UI.scr === v3WatchScreen && HLP.o && !HLP.on) { hlPaint(0); hlShow(); } else if (UI.scr === v3WatchScreen) hlShow(); else if (UI.scr === v3ClipScreen) hlThumbs(); }, 200)); // turning a phone draws the page again
// The pictures on the list, one at a time so the page opens at once. Each is the best moment of its play.
function hlThumbs() {
  cancelAnimationFrame(HLP.job); const next = () => {
    const cv = [...document.querySelectorAll('#sheet canvas[data-clip]')].find(e => !e.dataset.done); if (!cv || UI.scr !== v3ClipScreen) return; cv.dataset.done = 1; const id = cv.dataset.clip; let pic = HLP.thumbs.get(id);
    if (!pic) { const c = v3Clips().find(c => c.id === id); if (c) try { pic = document.createElement('canvas'); pic.width = HL_VW; pic.height = HL_VH; const o = hlStage(c, pic, 1); o.replaySign = () => { }; hlDraw(o, HL_LEAD + (c.td ? o.down + 500 : c.kind === 'pass' && o.x.b ? o.x.b.t + o.x.b.T * 1000 + 120 : o.down - 60)); HLP.thumbs.set(id, pic); } catch (e) { console.warn('Highlight', e); pic = null; } }
    if (pic) cv.getContext('2d').drawImage(pic, 0, 0); HLP.job = requestAnimationFrame(next);
  }; HLP.job = requestAnimationFrame(next);
}

// ---- a video of it ----
// Recorded from the picture on the page as it plays through once. MP4 where the browser can write it, because every phone and chat app opens it.
function hlFormat() { if (typeof MediaRecorder !== 'function' || typeof HTMLCanvasElement !== 'function' || !HTMLCanvasElement.prototype.captureStream) return ''; return ['video/mp4;codecs=avc1.640028', 'video/mp4;codecs=avc1.4D0028', 'video/mp4', 'video/webm;codecs=vp9', 'video/webm;codecs=vp8', 'video/webm'].find(t => MediaRecorder.isTypeSupported(t)) || ''; }
ACT.hlmake = () => {
  const cv = $('#hl-cv'), type = hlFormat(); if (!cv || !HLP.o || HLP.rec || !type) return; let rec; const parts = [], c = HLP.o.c;
  try { rec = new MediaRecorder(cv.captureStream(30), { mimeType: type, videoBitsPerSecond: 8e6 }); rec.ondataavailable = e => { if (e.data?.size) parts.push(e.data); }; rec.onerror = () => { if (HLP.rec === rec) { hlCancel(); hlRun(false); nope('The video could not be made.'); } }; } catch (e) { console.warn('Highlight', e); return nope('The video could not be made.'); }
  rec.onstop = () => {
    for (const t of rec.stream.getTracks()) t.stop(); if (HLP.rec !== rec) return; HLP.rec = null; const kind = type.split(';')[0], name = ['throwback-td', c.player, c.title.split(/,| · /)[0]].join(' ').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') + (kind === 'video/mp4' ? '.mp4' : '.webm'), file = new File(parts, name, { type: kind });
    if (!file.size) { hlShow(); return nope('The video could not be made.'); } let send = false; try { send = !!navigator.canShare?.({ files: [file] }); } catch { } HLP.out = { file, send, url: URL.createObjectURL(file) }; hlShow();
  };
  hlRun(false); HLP.rec = rec; HLP.t = 0; HLP.o.at = -1; HLP.o.ghosts = []; hlPaint(0); rec.start(500); hlRun(true);
};
function hlDone() { const r = HLP.rec; setTimeout(() => { if (HLP.rec === r && r.state !== 'inactive') r.stop(); }, 150); } // the last picture has to reach the recorder
function hlCancel() { const r = HLP.rec; HLP.rec = null; if (r && r.state !== 'inactive') try { r.stop(); } catch { } }
ACT.hlstop = () => { hlCancel(); hlRun(false); };
ACT.hlsave = () => { const f = HLP.out; if (!f) return; const a = document.createElement('a'); a.href = f.url; a.download = f.file.name; a.click(); toast('Video saved to your downloads.'); };
ACT.hlsend = async () => { const f = HLP.out; if (!f) return; try { await navigator.share({ files: [f.file], title: HLP.o ? hlName(HLP.o.c) : 'Throwback TD' }); } catch (e) { if (e?.name !== 'AbortError') nope('Sharing did not work. Save the video and send it yourself.'); } };
document.addEventListener('visibilitychange', () => { const r = HLP.rec; if (!r) return; try { if (document.hidden && r.state === 'recording') r.pause(); else if (!document.hidden && r.state === 'paused') { HLP.last = 0; r.resume(); } } catch { } }); // nothing is drawn while the page is hidden

// ---- where they are saved from ----
{ const old = Game.act.menu; Game.act.menu = function () { old.call(this); if (Tut.on) return; const box = $('#sheet .gmn'); if (box && V3.lastClip) box.insertAdjacentHTML('beforeend', polBtn('v3saveClip|last', 'Save last play') + (V3.bestClip && V3.bestClip.id !== V3.lastClip.id ? polBtn('v3saveClip|best', 'Save recent big play') : '')); }; }
{ const old = boxCard; boxCard = function (B, ...a) { const out = old(B, ...a), el = $('#sheet .bxh')?.parentElement; if (el && !B.live && V3.lastClip && Game.G?.h === B.h && Game.G?.a === B.a && B.sc?.every((n, i) => n === Game.G.sc[i])) el.insertAdjacentHTML('beforeend', polBtn('v3saveClip|' + (V3.bestClip ? 'best' : 'last'), 'Save highlight')); return out; }; }
{ const old = v2ModePage; v2ModePage = function () { return old().replace('</footer>', polBtn('v3clips', 'Highlights') + '</footer>'); }; }
