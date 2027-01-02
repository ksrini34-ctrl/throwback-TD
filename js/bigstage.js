// 3.1: exhibitions as big occasions, exhibition challenges and the playoff run.
// Everything here lives inside an exhibition. It reads rosters and the engine but never writes a career; progress has its own small storage key.
const BS = { key: 'td31-exhibition', cx: null, last: null, res: null, toss: null, rank: null, store: { c: {}, me: {}, diff: 1, run: {}, titles: {}, day: {}, own: '' } };
try { const d = JSON.parse(localStorage.getItem(BS.key) || 'null'); if (d && typeof d === 'object') for (const k in BS.store) if (typeof d[k] === typeof BS.store[k] && d[k] !== null) BS.store[k] = d[k]; } catch { }
BS.store.diff = clamp(Math.round(BS.store.diff) || 0, 0, DIFF.length - 1);
function bsKeep() { try { localStorage.setItem(BS.key, JSON.stringify(BS.store)); } catch { } }
const bsLeague = () => UI.r23ex?.src === 'college' || UI.c271League === 'college' ? 'college' : 'nfl';
const bsTeams = l => r23ExTeams({ src: l });
const bsTid = (l, ab) => bsTeams(l).findIndex(t => t.ab === ab);
const bsName = t => t ? t.city === t.name ? t.city : t.city + ' ' + t.name : '';
const bsPlace = (ch, o) => ch.big ? ch.big.toLowerCase().replace(/(^|[ ·])([a-z])/g, (m, a, b) => a + b.toUpperCase()).replace(/\b[ivxl]+$/i, r => r.toUpperCase()) : o.lvl ? o.n : 'Regular game';
const bsOcc = (l, id) => BS_OCC[l].find(o => o.id === id) || BS_OCC[l][0];
const bsChs = l => BS_CH[l];
const bsStars = id => { const b = BS.store.c[id]?.s || 0; return (b & 1) + (b >> 1 & 1) + (b >> 2 & 1); };
const bsStarRow = b => `<span class="bs-stars" aria-label="${(b & 1) + (b >> 1 & 1) + (b >> 2 & 1)} of 3 stars">${[1, 2, 4].map(k => `<i class="${b & k ? 'on' : ''}">★</i>`).join('')}</span>`;

// ---- drawing: one emblem per occasion, made here, used on screens and painted at midfield ----
function bsIcon(g, k, x, y, r, c, d) {
  const poly = (n, a, b, o = -Math.PI / 2) => { g.beginPath(); for (let i = 0; i < n * 2; i++) { const q = o + i * Math.PI / n, z = i % 2 ? b : a; g.lineTo(x + Math.cos(q) * z, y + Math.sin(q) * z); } g.closePath(); g.fill(); }, dot = (a, b, z) => { g.beginPath(); g.arc(a, b, z, 0, 7); g.fill(); };
  g.fillStyle = c;
  if (k === 'star') return poly(5, r, r * .42);
  if (k === 'sun') { poly(10, r, r * .66); g.fillStyle = d; dot(x, y, r * .52); g.fillStyle = c; return dot(x, y, r * .4); }
  if (k === 'rose') { for (let i = 0; i < 6; i++) dot(x + Math.cos(i * 1.047) * r * .52, y + Math.sin(i * 1.047) * r * .52, r * .46); g.fillStyle = d; dot(x, y, r * .45); g.fillStyle = c; dot(x, y, r * .28); return; }
  if (k === 'peach') { dot(x - r * .28, y + r * .15, r * .66); dot(x + r * .28, y + r * .15, r * .66); g.fillStyle = d; g.fillRect(x - 1, y - r * .4, 2, r * .8); g.fillStyle = c; g.fillRect(x - 1, y - r, 3, r * .5); return dot(x + r * .4, y - r * .75, r * .22); }
  if (k === 'leaf') { poly(5, r, r * .5); g.fillRect(x - 1, y, 3, r * 1.1); return; }
  if (k === 'shield') { g.beginPath(); g.moveTo(x - r * .8, y - r * .8); g.lineTo(x + r * .8, y - r * .8); g.lineTo(x + r * .8, y + r * .15); g.lineTo(x, y + r); g.lineTo(x - r * .8, y + r * .15); g.closePath(); g.fill(); g.fillStyle = d; return poly(5, r * .5, r * .2); }
  g.fillRect(x - r * .62, y - r * .85, r * 1.24, r * .34); g.beginPath(); g.moveTo(x - r * .55, y - r * .6); g.lineTo(x + r * .55, y - r * .6); g.lineTo(x + r * .16, y + r * .35); g.lineTo(x - r * .16, y + r * .35); g.closePath(); g.fill(); g.fillRect(x - r * .12, y + r * .3, r * .24, r * .3); g.fillRect(x - r * .55, y + r * .58, r * 1.1, r * .3); // the cup
}
function bsEmblem(S, z = 96) {
  const id = 'bs' + [S.art, ...S.c].join(); if (!ART[id]) { const c = document.createElement('canvas'); c.width = c.height = 48; const g = c.getContext('2d'); bsDisc(g, S, 24, 24, 23); ART[id] = c.toDataURL(); }
  return `<img class="bs-emblem" src="${ART[id]}" width="${z}" height="${z}" alt="">`;
}
function bsDisc(g, S, x, y, r) { const d = (z, k) => { g.fillStyle = k; g.beginPath(); g.arc(x, y, z, 0, 7); g.fill(); }; d(r, S.c[1]); d(r * .9, S.c[0]); d(r * .8, S.c[1]); d(r * .75, S.c[0]); bsIcon(g, S.art, x, y, r * .52, S.c[1], S.c[0]); }

// ---- setting up a game ----
// The occasion with everything decided: which bowl, what sky, what weather and any words a challenge brings along.
const BS_COLD = ['MICH', 'OSU', 'PSU', 'WIS', 'MINN', 'IOWA', 'ND', 'NEB', 'MSU', 'IND', 'ILL', 'NW', 'PUR', 'SYR', 'PITT', 'UTAH', 'BSU', 'CU', 'WVU', 'ISU', 'WYO', 'NDSU', 'BUF', 'BC', 'ORE', 'WSU'];
function bsStage(l, id, over = {}, home) {
  const o = bsOcc(l, id), S = { ...o }; S.eyebrow = o.n;
  if (o.bowls) { const b = o.bowls.find(b => b.n === over.bowl) || pick(o.bowls); Object.assign(S, { c: b.c, art: b.art, sky: b.sky, big: b.n.toUpperCase(), eyebrow: o.big, tag: b.at }); }
  for (const k of ['big', 'tag', 'sky', 'wx', 'title', 'cold']) if (over[k] !== undefined) S[k] = over[k]; if (over.cat === 'moment') { S.eyebrow = 'Famous finish'; S.tag = over.tag ? over.tag + ' · today’s players' : over.big ? 'Played by today’s teams' : S.tag; }
  if (!S.lvl) Object.assign(S, { c: ['#214941', '#e8ba57'], art: 'star', big: S.big || 'EXHIBITION', tag: S.tag || '', eyebrow: 'Exhibition' });
  if (!S.wx) { const cold = l === 'college' ? BS_COLD : COLD; S.wx = S.cold && cold.includes(home) ? chance(.4) ? 'snow' : 'clear' : chance(.05) ? 'rain' : 'clear'; }
  S.wind ??= wxRoll(Math.random, 0).w; if (over.wx && Math.abs(S.wind) > 12) S.wind = Math.sign(S.wind) * 12; S.sky ||= pick(['day', 'dusk', 'night']); return S;
}
function bsLaunch({ x, occ, ch, run, back }) {
  if (R23.ex) return; const prior = { L, id: NEXT_ID, slot };
  try {
    R23.ex = prior; const g = r23ExBuild(x); if (ch) L.set.rep = 0; const S = bsStage(L.college ? 'college' : 'nfl', occ, ch || {}, T(g.h).ab);
    UI.r23ex = x; BS.last = { x, occ, ch, run, back }; BS.res = null; BS.toss = ch?.at || x.local ? null : { s: 'call' }; BS.cx = { S, ch, run, g, x, first: null, on: 0 }; SND.init(); UI.onClose = null; screen(bsIntro); SND.play(S.music === 'super' ? 'bssuper' : S.music === 'band' ? 'bsband' : 'bspro');
  } catch (e) { L = prior.L; NEXT_ID = prior.id; slot = prior.slot; R23.ex = null; BS.cx = null; nope(e.message || 'Exhibition could not start.'); }
}
// The score so far, shared out over the quarters already played, so the box score adds up.
function bsLine(n, q, ot) { const a = [0, 0, 0, 0], k = Math.min(q, 4) - (q > 4 ? 0 : 1); if (ot) a[4] = ot; let left = n - (ot || 0), i = 0; while (left > 0) { const v = left === 8 ? 8 : left % 7 === 0 || left >= 10 ? 7 : left >= 6 ? 6 : left >= 3 ? 3 : left; a[k > 0 ? i++ % k : 0] += v; left -= v; } return a; }
function bsSetup(G, m) {
  const c = BS.cx, S = c.S, at = c.ch?.at; G.bs = S; G.wx = S.wx; G.wind = S.wind; G.sky = S.sky; if (S.po || c.ch || c.run) G.po = true; if (S.neutral) G.tm[0].adv = 0;
  if (at) {
    const [q, t] = at, [us, them] = c.ch.sc, [yl, dn, tg] = c.ch.ball, o = 1 - m; Object.assign(G, { q, t, poss: m, first: m, yl, dn, tg, phase: 'play', drive: { n: 0, y: yl, kr: 0 }, otp: q > 4 ? c.ch.otp || 0 : 0, toss: 0, newQ: false });
    const late = q > 4 && us !== them ? Math.abs(us - them) : 0; G.sc[m] = us; G.sc[o] = them; G.line[m] = bsLine(us, q, us > them ? late : 0); G.line[o] = bsLine(them, q, them > us ? late : 0); G.to[m] = c.ch.to[0]; G.to[o] = c.ch.to[1];
  } else if (c.first !== null) G.poss = G.first = c.first;
  G.running = false; c.m = m; c.q0 = G.q; c.sc0 = [G.sc[m], G.sc[1 - m]];
}
{ const old = F.start; F.start = function (G, cv, ui) { if (BS.cx && R23.ex && !R23.ex.tournament && !BS.cx.on) { BS.cx.on = 1; bsSetup(G, ui.mine); } return old.call(this, G, cv, ui); }; }
{ const old = Game.start; Game.start = function (g, restore) { const out = old.call(this, g, restore), S = R23.ex && this.G?.bs; if (S && S.lvl) { toast(S.big + ' · ' + T(g.a).ab + (S.neutral ? ' vs ' : ' at ') + T(g.h).ab); SND.play('cheer'); } return out; }; }

// ---- what your side has done, for the goals ----
function bsFacts(G, m) {
  const c = BS.cx || {}, me1 = G.tm[m].tid, f = { py: 0, ptd: 0, pin: 0, pa: 0, pc: 0, ry: 0, rtd: 0, rc: 0, qr: 0, qrtd: 0, punts: 0, fg: 0, two: 0, tds: 0, last: 9999, winTd: false }, [us0, them0] = c.sc0 || [0, 0];
  for (const id in G.box) { const p = P(id), b = G.box[id], v = k => b[k] || 0; if (!p || p.tid !== me1) continue; for (const k of ['py', 'ptd', 'pin', 'pa', 'pc', 'ry', 'rtd']) f[k] += v(k); f.punts += v('pn'); f.rc = Math.max(f.rc, v('rcy')); if (p.pos === 'QB') { f.qr += v('ry'); f.qrtd += v('rtd'); } }
  let lead = us0 - them0; f.best = lead;
  for (const s of G.sum || []) { const now = s.sc[m] - s.sc[1 - m]; if (s.s === m) { if (s.n === 6) f.tds++; if (s.n === 3) f.fg++; if (s.pat === 2) f.two++; if (lead <= 0 && now > 0) { f.last = s.q >= 4 ? s.t : 9999; f.winTd = s.n === 6; } } lead = now; f.best = Math.max(f.best, now); }
  return Object.assign(f, { us: G.sc[m], them: G.sc[1 - m], us0, them0, by: G.sc[m] - G.sc[1 - m], won: G.over && G.sc[m] > G.sc[1 - m], ot: G.q > 4, to: G.tot[m].to || 0, take: G.tot[1 - m].to || 0 });
}
// Goals after the first only count when the first one is met.
function bsScore(ch, f) { const ok = ch.goals.map(g => !!g[1](f)); return { ok, bits: ok[0] ? 1 | (ok[1] ? 2 : 0) | (ok[2] ? 4 : 0) : 0 }; }

// Your best final score on a challenge: more stars first, then the bigger win.
const exBestOf = (k, bits, f) => { const b = [f.us, f.them, (bits & 1) + (bits >> 1 & 1) + (bits >> 2 & 1)], w = k?.b; return { b: w && (w[2] > b[2] || w[2] === b[2] && w[0] - w[1] >= b[0] - b[1]) ? w : b }; };

// ---- during the game ----
{ const old = Game.next; Game.next = function () { const c = BS.cx, G = this.G; if (c?.ch?.one && G && !Tut.on && R23.ex && !G.over && (G.poss !== this.mine || G.q > c.q0)) G.over = true; return old.call(this); }; }
// A challenge is won on the field, so nothing that plays your offense for you is offered.
{ const no = () => { if (!BS.cx?.ch || !R23.ex) return false; nope('Challenges are played on the field.'); return true; };
  const a = Game.act.simrest; Game.act.simrest = function (...x) { if (!no()) return a.apply(this, x); }; const b = ACT.pollivesim; if (b) ACT.pollivesim = (...x) => { if (!no()) return b(...x); };
  const m = Game.act.menu; Game.act.menu = function (...x) { m.apply(this, x); if (!BS.cx?.ch || !R23.ex) return; const d = $('#sheet .dlg'); for (const e of d?.querySelectorAll?.('[data-a="simrest"],[data-a^="pollivesim"],h3') || []) e.remove?.(); d?.insertAdjacentHTML?.('beforeend', bsGoals(BS.cx.ch, BS.cx.on ? bsFacts(Game.G, BS.cx.m) : null)); }; }
{ const old = Game.hud; Game.hud = function () {
  old.call(this); const G = this.G, S = G?.bs, c = BS.cx, el = $('#sb'); if (!S || !R23.ex || Tut.on || typeof el?.innerHTML !== 'string') return; el.querySelectorAll?.('.c270-gamebadge').forEach?.(e => { if (!R23.ex.local) e.remove(); });
  const live = c?.ch && c.on ? c.ch.goals.map(g => g[2] && g[2](bsFacts(G, c.m))).find(Boolean) : ''; if (R23.ex.local && !S.lvl) return;
  el.insertAdjacentHTML?.('beforeend', `<div class="bs-badge" style="--a:${S.c[0]};--b:${S.c[1]}">${esc(c?.ch ? c.ch.n : S.big)}${live ? `<b>${esc(live)}</b>` : ''}</div>`);
}; }
{ const old = Game.halftime; Game.halftime = function () { old.call(this); const S = this.G?.bs; if (!S?.half || !R23.ex || !POL.prefs.cinema) return; $('#panel .drive')?.insertAdjacentHTML?.('afterbegin', `<div class="bs-half" style="--a:${S.c[0]};--b:${S.c[1]}">${'<i></i>'.repeat(9)}<b>The halftime show</b></div>`); SND.play('bshalf'); }; }

// ---- the building ----
const bsOn = G => !!G?.bs?.lvl && !!POL.prefs.stadium;
{ const old = F.paintCrowd; F.paintCrowd = function (w, h) {
  const G = this.G, S = G?.bs; if (!bsOn(G)) return old.call(this, w, h); let a;
  if (S.white) { const t = T(G.h), k = [t.c1, t.c2]; t.c1 = '#f6f7f4'; t.c2 = '#dbe4ec'; try { a = old.call(this, w, h); } finally { [t.c1, t.c2] = k; } } else a = old.call(this, w, h);
  if (S.neutral) { this.G = { ...G, h: G.a, a: G.h }; let b; try { b = old.call(this, w, h); } finally { this.G = G; } a.forEach((c, i) => c.getContext('2d').drawImage(b[i], w >> 1, 0, w - (w >> 1), h, w >> 1, 0, w - (w >> 1), h)); } // half the building each
  for (const c of a) { // video boards along the front of the stands
    const g = c.getContext('2d'), bh = Math.min(15, h - 4), y = h - bh - 1; g.font = '14px "Jersey 15", "Arial Narrow", sans-serif'; g.textAlign = 'center'; const tw = Math.ceil((g.measureText?.(S.big)?.width || S.big.length * 7) + 14);
    for (let x = 60; x < w - tw; x += 430) { g.fillStyle = S.c[1]; g.fillRect(x - 1, y - 1, tw + 2, bh + 2); g.fillStyle = '#080c16'; g.fillRect(x, y, tw, bh); g.fillStyle = S.c[1]; g.fillText(S.big, x + tw / 2, y + bh - 4); }
    g.fillStyle = S.c[1]; g.fillRect(0, 0, w, 2);
  } return a;
}; }
{ const old = F.drawCrowd; F.drawCrowd = function () {
  const S = this.G?.bs; if (!bsOn(this.G)) return old.call(this); const g = this.g, x0 = this.VW + this.cx - this.fx0, H = this.standH, C = this.crowd, still = this.still || !POL.prefs.motion, full = C[0].width, n = Math.ceil(full / SECT);
  if (!S.neutral) old.call(this); else for (let i = Math.max(0, Math.floor(-x0 / SECT)); i < Math.min(n, Math.ceil((this.VW - x0) / SECT)); i++) { // two crowds that never cheer for the same thing
    const side = i * SECT < full / 2 ? 0 : 1, hy = this.joy === side ? .95 : this.joy === 1 - side ? .06 : Math.max(this.hype, .22), r = spin(i, Math.floor(this.t * (hy > .55 ? 6 : 2.2) + i * .37)) % 100 / 100; let f = hy > .55 ? r < hy * .75 ? 2 : 1 : r < hy * .5 ? 1 : 0; if (still) f = hy > .7 ? 2 : 0; const w = Math.min(SECT, full - i * SECT); if (w > 0) g.drawImage(C[f], i * SECT, 0, w, H, x0 + i * SECT, 0, w, H); }
  const k = Math.floor(this.t * 9); for (let x = Math.floor(x0 % 15) - 15, i = Math.floor(-x0 / 15); x < this.VW; x += 15, i++) { g.fillStyle = (still ? i : i + k) % 6 === 0 ? '#ffffff' : (still ? i : i + k) % 3 === 0 ? S.c[1] : S.c[0]; g.fillRect(x, H + 1, 13, WALL - 2); } // the ribbon board on the wall
  if (still) return;
  const own = i => S.white ? ['#ffffff', '#ffffff'] : [T(S.neutral && i > n / 2 ? this.G.a : this.G.h)].map(t => [t.c2, '#ffffff'])[0], on = this.hype > .5 ? 26 : this.st === 'pre' && S.lvl > 2 ? 9 : 0;
  for (let j = 0; j < on; j++) { const wx = spin(j, 31) % full, X = x0 + wx, side = wx < full / 2 ? 0 : 1; if (X < 0 || X > this.VW || S.neutral && this.joy === 1 - side) continue; const y = 5 + spin(j, 7) % Math.max(4, H - 14), sw = Math.floor(this.t * 9 + j) % 2; g.fillStyle = own(wx / SECT)[j % 2]; g.fillRect(X - (sw ? 5 : 0), y - 2, 6, 3); } // towels
  if (S.lvl > 2 && (this.st === 'pre' && this.lineT > .4 || this.st === 'kick' || this.hype > .5)) { const q = Math.floor(this.t * 12); g.fillStyle = '#ffffff'; for (let i = 0; i < S.lvl; i++) { const X = spin(q, i + 40) % this.VW, Y = 2 + spin(q, i + 49) % (H - 5); g.fillRect(X, Y, 2, 2); g.fillRect(X - 1, Y, 4, 1); } } // phones and cameras
}; }
{ const old = F.scene; F.scene = function () { old.call(this); const S = this.G?.bs; if (bsOn(this.G) && !this.rp) this.hype = clamp(this.hype + .05 * S.lvl * this.dt, 0, 1); }; }
// On the grass: a midfield emblem, the name of the game at both 25s and, at a neutral site, an end zone for each team.
{ const old = F.glow; F.glow = function (g, wd, y0) { if (bsOn(this.G)) bsPaint(this, g); return old.call(this, g, wd, y0); }; }
function bsPaint(f, g) {
  const G = f.G, S = G.bs, at = x => Math.round((129 - x) * PXX), snow = f.wx === 'snow', mid = TOP + FIELD_H / 2, line = snow ? '#8fa8b5' : '#e8f2e2', font = z => g.font = `${z}px "Jersey 15", "Arial Narrow", sans-serif`; g.textAlign = 'center';
  if (S.neutral) for (const [z, t] of [[110, T(f.mine ? G.a : G.h)], [0, T(f.mine ? G.h : G.a)]]) { // yours is the one you score in
    g.fillStyle = t.c1; g.fillRect(at(z + 10), TOP, 10 * PXX, FIELD_H); g.save(); g.beginPath(); g.rect(at(z + 10), TOP, 10 * PXX, FIELD_H); g.clip(); g.globalAlpha = .1; g.fillStyle = lum(t.c1) > .5 ? '#000000' : '#ffffff'; for (let i = 0; i < FIELD_H + 10 * PXX; i += 24) for (let j = 0; j < 10 * PXX; j += 2) g.fillRect(at(z + 10) + j, TOP + i - j, 2, 12); g.globalAlpha = 1;
    g.translate(at(z + 5), mid); g.rotate(z ? -Math.PI / 2 : Math.PI / 2); font(78); g.fillStyle = Math.abs(lum(t.c1) - lum(t.c2)) > .2 ? t.c2 : inkOn(t.c1); g.fillText((L.college ? t.city : t.name).toUpperCase(), 0, 26, FIELD_H - 24); g.restore();
  }
  if (S.lvl > 1) {
    g.fillStyle = snow ? '#cddcd1' : f.wx === 'rain' ? '#266f4c' : '#2b8255'; g.beginPath(); g.arc(at(60), mid, 47, 0, 7); g.fill(); g.globalAlpha = snow ? .45 : .72; bsDisc(g, S, at(60), mid, 42); g.globalAlpha = 1; g.fillStyle = line; g.globalAlpha = .5; g.fillRect(at(60), mid - 47, 2, 94); g.globalAlpha = 1;
    font(30); g.globalAlpha = snow ? .4 : .34; g.fillStyle = snow ? '#50697a' : '#ffffff'; for (const x of [35, 85]) g.fillText(S.big, at(x), mid + 9, 24 * PXX); g.globalAlpha = 1;
  }
  g.fillStyle = S.c[1]; for (const x of [10, 110]) g.fillRect(at(x) - 1, TOP, 3, FIELD_H); // gold goal lines
}
// Touchdowns set off fireworks over the stands, and Thanksgiving gets its leaves.
{ const old = F.confetti; F.confetti = function () { old.call(this); const S = this.G?.bs; if (!bsOn(this.G) || this.still || !POL.prefs.motion) return; const w = this.wide(); for (let b = 0; b < S.lvl + 1; b++) { const x = this.cam + rnd(w * .1, w * .9), y = rnd(-6, -2), k = pick([S.c[1], '#ffffff', T(me()).c1, T(me()).c2]); for (let i = 0; i < 22; i++) { const a = i / 22 * 6.283, v = rnd(4, 7); this.parts.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, g: 3, l: rnd(.7, 1.3), k, z: 2 }); } } SND.play('bsboom'); }; }
{ const old = F.weather; F.weather = function () { old.call(this); const S = this.G?.bs; if (!S?.bits || this.wx !== 'clear' || !bsOn(this.G) || this.still || !POL.prefs.motion) return; const g = this.g, V = this.VW; for (let i = 0; i < 16; i++) { const r = spin(i, 3), y = (r % VH + this.t * (14 + i % 4 * 5)) % VH, x = ((r >>> 10) % V + this.t * 9 + Math.sin(this.t + i) * 12) % V; g.fillStyle = S.bits[i % S.bits.length]; g.fillRect(x | 0, y | 0, 3, 2); g.fillRect((x | 0) + 1, (y | 0) - 1, 1, 4); } }; }

// ---- music, written here like every other sound ----
Object.assign(SFX, {
  bsdrums(s, n = 1) { for (let b = 0; b < n; b++) for (const [t, v] of [[0, .22], [.3, .12], [.45, .12], [.6, .22], [.9, .14]]) { s.noise(.1, v, 210, b * 1.2 + t, .003, 90, 'lowpass'); } },
  bspro(s) { SFX.bsdrums(s, 2); const a = [392, 0, 392, 523, 0, 659, 784], b = [659, 784, 880, 1046]; s.notes(a, .16, .24, 'sawtooth', .03, .1); s.notes(b, .2, .42, 'sawtooth', .032, 1.3); s.notes([131, 131, 175, 196, 196, 262], .36, .4, 'triangle', .07, .1); s.crowd(3, .13, .2); },
  bsband(s) { for (const t of [0, .15, .3, .4, .5, .6, .8]) s.noise(.07, .16, 1500, t, .002, 700, 'bandpass', 1.6); const a = [523, 523, 659, 784, 784, 659, 784, 1046]; s.notes(a, .19, .2, 'square', .03, .95); s.notes([262, 392, 262, 392, 262, 392, 523], .19, .18, 'triangle', .07, .95); s.crowd(3, .16, .6); },
  bssuper(s) { for (let i = 0; i < 6; i++) s.noise(.14, .08 + i * .03, 150, i * .1, .004, 70, 'lowpass'); for (const [f, t, d] of [[262, .7, .5], [392, .7, .5], [349, 1.25, .5], [523, 1.25, .5], [392, 1.8, .4], [659, 1.8, .4], [523, 2.25, 1.6], [784, 2.25, 1.6], [1046, 2.25, 1.6]]) s.tone(f, d, 'sawtooth', .03, null, t, .03); for (const [f, t] of [[65, .7], [87, 1.25], [98, 1.8], [131, 2.25]]) s.tone(f, .6, 'triangle', .13, null, t, .02); s.crowd(4, .2, .5); },
  bshalf(s) { for (let i = 0; i < 6; i++) { s.noise(.09, .2, 130, i * .5, .003, 60, 'lowpass'); s.noise(.05, .07, 5200, i * .5 + .25, .002, null, 'highpass'); } s.notes([220, 0, 262, 330, 0, 294, 262, 0, 220, 262, 330, 392], .25, .2, 'square', .03); s.crowd(3, .12); },
  bsboom(s) { for (const t of [0, .28, .5]) { s.noise(.35, .22, 260, t, .004, 60, 'lowpass'); s.noise(.4, .04, 4200, t + .06, .02, 1800); } },
  bscoin(s) { for (let i = 0; i < 6; i++) s.tone(1800 + i % 2 * 260, .05, 'triangle', .05, null, i * .13); s.tone(1320, .3, 'triangle', .07, 1200, .86); },
});

// ---- the broadcast: matchup, coin toss, kickoff ----
const bsWrap = (S, cls, body, foot) => `<div class="bs-show bs-l${S.lvl} ${cls}" style="--a:${S.c[0]};--b:${S.c[1]}"><div class="bs-beams" aria-hidden="true"><i></i><i></i><i></i></div><div class="bs-in">${body}</div><footer class="v2foot">${foot}</footer></div>`;
function bsKey(tid) { const l = lineup(tid); return [l.QB[0], ...[...l.RB, ...l.WR, ...l.TE, ...l.DL, ...l.LB, ...l.DB].filter(p => p && !p.rand).sort((a, b) => raw(b) - raw(a)).slice(0, 2)].filter(Boolean); }
function bsGoals(ch, f) { const r = f && bsScore(ch, f); return `<div class="bs-goals">${ch.goals.map((g, i) => `<div class="${r && r.ok[i] && (i === 0 || r.ok[0]) ? 'on' : ''}"><i>★</i><span>${esc(g[0])}</span>${f && g[2] ? `<small>${esc(g[2](f))}</small>` : ''}</div>`).join('')}</div>`; }
function bsSituation(ch) { if (!ch.at) return 'Full game, from the opening kickoff'; const [q, t] = ch.at, [yl, dn, tg] = ch.ball, d = ch.sc[0] - ch.sc[1]; return `${q > 4 ? 'Overtime' : 'Q' + q} ${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')} · ${d ? (d > 0 ? 'Up ' : 'Down ') + Math.abs(d) + ', ' : 'Tied '}${ch.sc[0]}-${ch.sc[1]} · ${['', '1st', '2nd', '3rd', '4th'][dn]} and ${100 - yl <= tg ? 'goal' : tg} at ${yl === 50 ? 'midfield' : yl < 50 ? 'your ' + yl : 'their ' + (100 - yl)} · ${ch.to[0]} timeout${ch.to[0] === 1 ? '' : 's'}`; }
function bsIntro() {
  const c = BS.cx, S = c.S, g = c.g, num = v => ovrOf(v), card = (tid, mine) => { const t = T(tid); return `<section class="bs-team" style="--tc:${t.c1};--tk:${t.c2}">${helmet(t, 132)}<h2><small>${esc(t.city === t.name ? '' : t.city)}</small>${esc(t.name)}</h2><p>${mine && !c.x.local ? '<b>You</b>' : ''}<span>Offense ${num(offRate(tid))}</span><span>Defense ${num(defRate(tid))}</span></p><ul>${bsKey(tid).map(p => `<li>${face(p)}<span>${esc(nm(p))}<small>${p.pos}</small></span></li>`).join('')}</ul></section>`; };
  const t = BS.toss, foot = polBtn('bsback', 'Back') + (t ? polBtn('bstoss', 'Coin toss', '') : '') + polBtn('bskick', 'Kick off', 'v2primary');
  const wx = S.wx === 'snow' ? 'Snow' : S.wx === 'rain' ? 'Rain' : { day: 'Clear day', dusk: 'Clear at dusk', night: 'Clear night' }[S.sky], wind = Math.abs(S.wind || 0) >= WX_CALM ? `Wind ${Math.abs(S.wind)} mph` : '';
  return bsWrap(S, 'bs-intro', `<header><small>${esc(c.run ? 'Playoff run · Round ' + (c.run.round + 1) : S.eyebrow)}</small><h1>${esc(S.big)}</h1><p>${esc([S.tag, wx, wind].filter(Boolean).join(' · '))}</p></header><div class="bs-vs">${card(g.a, g.a === me())}<div class="bs-mid">${bsEmblem(S, 120)}<b>${S.neutral ? 'VS' : 'AT'}</b></div>${card(g.h, g.h === me())}</div>${c.ch ? `<section class="bs-brief"><h3>${esc(c.ch.n)}</h3><p>${esc(c.ch.d)}</p><p class="bs-sit">${bsSituation(c.ch)}</p>${bsGoals(c.ch)}</section>` : ''}`, foot);
}
function bsTossPage() {
  const c = BS.cx, S = c.S, t = BS.toss, o = T(c.g.h === me() ? c.g.a : c.g.h); let body, foot = '';
  if (t.s === 'call') { body = '<p>The captains are at midfield. Call it in the air.</p><div class="bs-pick">' + polBtn('bscall|Heads', 'Heads', 'v2primary') + polBtn('bscall|Tails', 'Tails', 'v2primary') + '</div>'; foot = polBtn('bsintro', 'Back'); }
  else if (t.s === 'air') body = `<p>You called ${t.call.toLowerCase()}...</p>`;
  else { body = `<p><b>${t.res}.</b> ${t.won ? 'You won the toss.' : esc(tname(o.id)) + ' won the toss and will ' + (c.first === t.m ? 'kick off to you.' : 'take the ball.')}</p>` + (t.won ? '<div class="bs-pick">' + polBtn('bsball|1', 'Take the ball', 'v2primary') + polBtn('bsball|0', 'Defer to the second half', 'v2primary') + '</div>' : ''); if (!t.won) foot = polBtn('bskick', 'Kick off', 'v2primary'); }
  return bsWrap(S, 'bs-toss', `<header><small>${esc(S.big)}</small><h1>Coin toss</h1></header><div class="bs-coin ${t.s} ${t.res === 'Tails' ? 'tails' : ''}"><b>${t.s === 'done' ? t.res[0] : '?'}</b></div>${body}`, foot);
}
Object.assign(ACT, {
  bsintro() { if (BS.cx) screen(bsIntro); },
  bstoss() { if (BS.cx && BS.toss) { BS.toss = { s: 'call' }; screen(bsTossPage); } },
  bscall(k) { const c = BS.cx, t = BS.toss; if (!c || t?.s !== 'call') return; t.s = 'air'; t.call = k; t.m = c.g.h === me() ? 0 : 1; t.res = chance(.5) ? 'Heads' : 'Tails'; t.won = t.res === k; if (!t.won) c.first = chance(.6) ? t.m : 1 - t.m; SND.play('bscoin'); screen(bsTossPage); setTimeout(() => { if (BS.toss !== t || BS.cx !== c || c.on) return; t.s = 'done'; screen(bsTossPage); }, POL.prefs.motion ? 1100 : 60); },
  bsball(v) { const c = BS.cx, t = BS.toss; if (!c || t?.s !== 'done' || !t.won) return; c.first = +v ? t.m : 1 - t.m; ACT.bskick(); },
  bskick() { const c = BS.cx; if (!c || c.on || !R23.ex) return; UI.onClose = null; closeModal(); SND.init(); try { Game.start(c.g); } catch (e) { r23ExExit(); nope(e.message || 'Exhibition could not start.'); } },
  bsback() { const b = BS.last; r23ExExit(); bsReturn(b); },
  bsbox() { const r = BS.res; if (!r) return; boxCard(r.box, 2); UI.onClose = () => screen(bsFinale); },
  bsdone() { const b = BS.last; r23ExExit(); bsReturn(b); },
  bsretry() { const b = BS.last; r23ExExit(); if (b) bsLaunch(b); },
  bsnext() { const b = BS.last; r23ExExit(); if (!b?.ch) return; const l = bsChs(b.ch.l), i = l.findIndex(c => c.id === b.ch.id), n = [...l.slice(i + 1), ...l.slice(0, i + 1)].find(c => bsStars(c.id) < 3); UI.r23ex = { ...b.x, depth: {} }; n ? ACT.bsch(n.id) : ACT.bstab('challenges'); },
});
function bsReturn(b) { if (!b) return ACT.r23ex(); UI.r23ex = { ...b.x, occ: b.ch || b.run ? 'reg' : b.occ }; if (b.run) ACT.bstab('run'); else if (b.ch) ACT.bstab('challenges'); else ACT.r23ex(); }
{ const old = r23ExExit; r23ExExit = function () { BS.cx = null; BS.toss = null; $('#toast')?.classList?.remove('show'); old(); }; const a = ACT.r23exexit; ACT.r23exexit = () => R23.ex?.tournament ? a() : r23ExExit(); }

// ---- the end: trophy, star of the game, stars earned ----
// Who a big game's MVP vote leans to when the stat lines are close.
const BS_MVP = { QB: 1.25, RB: 1.1, WR: 1, TE: 1, DL: .9, LB: .85, DB: .9 };
{ const old = Game.end; Game.end = function () {
  const c = BS.cx; if (!c || !R23.ex || R23.ex.tournament) return old.call(this); clearTimeout(this.tm); F.stop(); $('#toast').classList?.remove('show'); $('#game').hidden = true; document.body.style.overflow = ''; const G = this.G, m = c.m ?? this.mine;
  if (!c.ch?.one && G.sc[0] === G.sc[1] && G.po) { if (L.college) collegeResolveTie(G); else v3Overtime(G); } G.over = true;
  const f = bsFacts(G, m), tie = G.sc[0] === G.sc[1], w = tie ? -1 : G.sc[0] > G.sc[1] ? 0 : 1, star = w < 0 ? null : Object.keys(G.box).map(id => P(id)).filter(p => p && p.tid === G.tm[w].tid && !p.rand && BS_MVP[p.pos]).map(p => [p, gameScore(p.pos, G.box[p.id]) * BS_MVP[p.pos]]).sort((a, b) => b[1] - a[1])[0]?.[0], r = BS.res = { S: c.S, G, w, m, f, star, line: star && dayLine(star.pos, G.box[star.id]), local: !!R23.ex.local, box: { h: G.h, a: G.a, sc: [...G.sc], line: G.line, x: c.S.big + ' final', ...boxLines(G) } };
  if (c.ch) { const s = bsScore(c.ch, f), k = c.ch.id === 'day' ? null : BS.store.c[c.ch.id], was = c.ch.id === 'day' ? BS.store.day[c.ch.l]?.d === bsToday() ? BS.store.day[c.ch.l].s || 0 : 0 : k?.s || 0; Object.assign(r, { ch: c.ch, ok: s.ok, bits: s.bits, fresh: s.bits & ~was }); if (c.ch.id === 'day') { if (s.bits) BS.store.day[c.ch.l] = { d: bsToday(), s: was | s.bits }; } else BS.store.c[c.ch.id] = { s: was | s.bits, d: s.bits ? Math.max(k?.d ?? -1, L.diff) : k?.d ?? -1, n: (k?.n || 0) + 1, ...exBestOf(k, s.bits, f) }; bsKeep(); }
  if (c.run) { const run = c.run; run.res.push([f.us, f.them]); if (!f.won) run.end = -1; else if (++run.round >= bsPath(run.l).length) { run.end = 1; const k = run.l + ':' + T(me()).ab; BS.store.titles[k] = (BS.store.titles[k] || 0) + 1; } r.run = run; bsKeep(); }
  const good = r.local || (c.ch ? r.bits : f.won); SND.play(good ? c.S.title || c.ch ? 'champ' : 'win' : tie ? 'quarter' : 'lose'); UI.onClose = null; screen(bsFinale);
}; }
function bsFinale() {
  const r = BS.res; if (!r) return bsWrap(bsStage('nfl', 'reg'), '', '', polBtn('bsdone', 'Back')); const S = r.S, G = r.G, tm = i => T(i ? G.a : G.h), W = r.w < 0 ? null : tm(r.w), good = r.local || (r.ch ? r.bits > 0 : r.f.won), one = r.ch?.one, party = good && r.w >= 0 || good && one;
  const crown = !one && S.title && W, head = r.ch ? r.bits ? r.bits === 7 ? 'Perfect. Three stars.' : 'Challenge complete' : 'Not this time' : crown ? S.title : r.w < 0 ? 'It ends in a tie' : r.local ? bsName(W) + ' win' : r.f.won ? 'You win' : 'You lose', C = one ? tm(r.m) : W;
  const bits = party && POL.prefs.motion ? `<div class="bs-conf" aria-hidden="true">${Array.from({ length: 46 }, (_, i) => `<i style="left:${spin(i, 5) % 100}%;background:${[C.c1, C.c2, S.c[1], '#ffffff'][i % 4]};animation-delay:${-(spin(i, 9) % 50) / 10}s;animation-duration:${3 + spin(i, 2) % 30 / 10}s"></i>`).join('')}</div>` : '';
  const score = [1, 0].map(i => `<div class="${r.w === i ? 'won' : ''}">${helmet(tm(i), 58)}<span>${esc(bsName(tm(i)))}</span><b>${G.sc[i]}</b></div>`).join('');
  const run = r.run, next = run && !run.end;
  const foot = polBtn('bsdone', r.ch ? 'Back to challenges' : run ? 'Back to the bracket' : 'Back to exhibition') + polBtn('bsbox', 'Box score') + (r.ch ? polBtn('bsretry', r.bits === 7 ? 'Play again' : 'Try again', r.bits ? '' : 'v2primary') + (r.bits && r.ch.id !== 'day' ? polBtn('bsnext', 'Next challenge', 'v2primary') : '') : run ? next ? polBtn('bsrunplay', 'Next round', 'v2primary') : '' : polBtn('bsretry', 'Rematch', 'v2primary'));
  return bsWrap(S, 'bs-final ' + (good ? 'good' : 'bad'), `${bits}<header><small>${esc(r.ch ? r.ch.n : S.big)}</small><h1>${esc(head)}</h1>${crown ? `<p>${esc(r.ch ? S.title + ': ' + bsName(W) : bsName(W))}</p>` : ''}</header>${crown ? `<div class="bs-trophy">${trophy('cup', W)}</div>` : ''}${r.ch ? `<div class="bs-big">${bsStarRow(r.bits)}</div>` : ''}<div class="bs-score">${score}</div>${r.ch ? `<div class="bs-goals">${r.ch.goals.map((g, i) => `<div class="${r.ok[i] && (i === 0 || r.ok[0]) ? 'on' : ''}"><i>★</i><span>${esc(g[0])}</span>${g[2] ? `<small>${esc(g[2](r.f))}</small>` : r.fresh & 1 << i ? '<small>New</small>' : ''}</div>`).join('')}</div>` : ''}${r.star && !one ? `<div class="bs-mvp">${face(r.star)}<div><small>${crown ? 'Most valuable player' : 'Player of the game'}</small><b>${esc(full(r.star))}</b><span>${r.star.pos} · ${esc(r.line)}</span></div></div>` : ''}${run?.end === 1 ? '<p class="bs-note">Four wins in a row. The trophy goes in your case on the playoff run page.</p>' : run?.end === -1 ? '<p class="bs-note">The run ends here. Start another one any time.</p>' : ''}`, foot);
}

// ---- pages: play, challenges, playoff run ----
const bsTabs = cur => `<nav class="bs-tabs" aria-label="Exhibition">${[['play', 'Play a game'], ['challenges', 'Challenges'], ['run', 'Playoff run'], ['tour', 'Tournament']].map(([k, n]) => `<button class="v2btn ${k === cur ? 'selected' : ''}" data-a="bstab|${k}" aria-pressed="${k === cur}">${n}</button>`).join('')}</nav>`;
ACT.bstab = k => { if (R23.ex || !UI.r23ex) return; if (k === 'challenges') screen(bsChallenges); else if (k === 'run') screen(bsRunPage); else if (k === 'tour') V3.tour && !V3.tour.champion && V3.tour.champion !== 0 ? ACT.v3tourResume() : ACT.v3tourNew(); else ACT.r23ex(); };
ACT.bsocc = s231Position(id => { if (UI.r23ex) { UI.r23ex.occ = id; ACT.r23ex(); } });
{ const old = r23ExScreen; r23ExScreen = function () {
  const x = UI.r23ex, l = bsLeague(), o = bsOcc(l, x.occ); let h = old(); h = h.replace(/<div class="v2row"><button[^>]*data-a="v3tourNew"[\s\S]*?<\/div>(?=<\/main>)/, '');
  const cards = BS_OCC[l].map(k => `<button class="bs-occ ${k.id === o.id ? 'selected' : ''}" data-a="bsocc|${k.id}" aria-pressed="${k.id === o.id}" style="--a:${k.c?.[0] || '#214941'};--b:${k.c?.[1] || '#e8ba57'}">${bsEmblem({ art: k.art || 'star', c: k.c || ['#214941', '#9fb8ae'] }, 46)}<span><b>${esc(k.n)}</b><small>${esc(k.s)}</small></span></button>`).join('');
  if (o.neutral) { const re = /(?:<button[^>]*data-a="r23exset\|home\|\d"[^>]*>[^<]*<\/button>)+/; h = h.replace(re, '<span class="bs-neutral">Neutral site</span>'); }
  h = h.replace('<main class="v2body">', '<main class="v2body">' + bsTabs('play') + polPanel('The occasion', '<div class="bs-occs">' + cards + '</div>'));
  const t = typeof mcParse === 'function' && mcParse(h), ps = t && t.querySelectorAll ? [...t.querySelectorAll('.v2body>.v2panel')] : [], m = ps.find(p => p.querySelector('.r23-match,[data-r23-ex="mine"],[data-a^="c271exschool"]')); if (!m || ps[0] === m) return h; ps[0].before(m); const box = document.createElement('div'); box.append(t); return box.innerHTML; // the teams come first
}; }
{ const old = ACT.r23exstart; ACT.r23exstart = () => { const x = UI.r23ex; if (!x) return; const o = bsOcc(bsLeague(), x.occ); return o.lvl ? bsLaunch({ x: { ...x }, occ: o.id }) : old(); }; }

const bsToday = (d = new Date()) => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
// The same date gives everyone the same teams, setting and task.
function bsDaily(l) {
  let h = c271Hash(l + bsToday()); const roll = n => { h = Math.imul(h ^ h >>> 15, 2246822519) + 374761393 >>> 0; return (h >>> 8) % n; }, list = BS_CH[l].filter(c => !c.me && !c.opp && !c.me0 && c.cat !== 'test'), t = list[roll(list.length)], ts = bsTeams(l).filter(t => l === 'nfl' || t.tier > 3), a = ts[roll(ts.length)]; let b = ts[roll(ts.length)]; if (b.id === a.id) b = ts[(ts.indexOf(a) + 1) % ts.length]; const os = BS_OCC[l].slice(1);
  return { ...t, id: 'day', l, n: 'Today: ' + t.n, me: a.ab, opp: b.ab, occ: os[roll(os.length)].id };
}
// Best to worst by rating. It takes a moment, so it is worked out once.
function bsRank() {
  if (BS.rank) return BS.rank; const prior = { L, id: NEXT_ID, slot }; try { R23.ex = prior; r23ExBuild({ src: 'nfl', mine: 0, opp: 1, home: 1, q: 180, kit: 'home', diff: 1, style: 'realistic', depth: {} }); BS.rank = L.teams.map(t => [t.id, teamRate(t.id)]).sort((a, b) => b[1] - a[1]).map(x => x[0]); } finally { L = prior.L; NEXT_ID = prior.id; slot = prior.slot; R23.ex = null; } return BS.rank;
}
function bsMine(l) { const n = bsTeams(l).length, k = BS.store.me[l]; return Number.isInteger(k) && k >= 0 && k < n ? k : l === 'nfl' ? R23.opts.favorite >= 0 ? R23.opts.favorite : 18 : bsTid('college', 'ND'); }
// Which two teams play: fixed by the challenge, or your team against someone good.
function bsMatch(ch) {
  const l = ch.l, fix = k => !k ? null : k === 'top' ? bsRank()[0] : k === 'low' ? bsRank().at(-1) : bsTid(l, k), P0 = UI.bsPick?.id === ch.id ? UI.bsPick : {}; let me1 = fix(ch.me) ?? P0.me ?? fix(ch.me0) ?? bsMine(l), opp = fix(ch.opp) ?? P0.opp ?? fix(ch.opp0);
  if (opp === null || opp === undefined) { const ts = bsTeams(l).filter(t => l === 'nfl' || t.tier > 3); opp = ts[c271Hash(ch.id) % ts.length].id; } if (opp === me1) { if (ch.opp === 'top') opp = bsRank()[1]; else if (ch.opp && !ch.me) me1 = bsTeams(l).find(t => t.id !== opp && (l === 'nfl' || t.tier > 4)).id; else opp = bsTeams(l).find(t => t.id !== me1 && (l === 'nfl' || t.tier > 4)).id; } return [me1, opp];
}
const bsFind = (l, id) => id === 'day' ? bsDaily(l) : BS_CH[l].find(c => c.id === id);
function bsCard(ch) {
  const o = bsOcc(ch.l, ch.occ), s = ch.id === 'day' ? BS.store.day[ch.l]?.d === bsToday() ? BS.store.day[ch.l].s : 0 : BS.store.c[ch.id]?.s || 0, d = BS.store.c[ch.id]?.d, ts = bsTeams(ch.l), side = k => k && ts.find(t => t.ab === k), a = side(ch.me), b = side(ch.opp);
  return `<button class="bs-card ${s === 7 ? 'full' : ''}" data-a="bsch|${ch.id}" style="--a:${o.c?.[0] || '#214941'};--b:${o.c?.[1] || '#e8ba57'}"><span class="bs-top">${a ? helmet(a, 40) : ''}${b ? helmet(b, 40) : ''}${!a && !b ? bsEmblem({ art: o.art || 'star', c: o.c || ['#214941', '#9fb8ae'] }, 40) : ''}<em>${esc(bsPlace(ch, o))}</em></span><b>${esc(ch.n)}</b><small>${esc(ch.d)}</small><span class="bs-row">${bsStarRow(s)}${s && d >= 0 ? `<i>${DIFF[d].n}</i>` : ''}</span></button>`;
}
function bsChallenges() {
  const l = bsLeague(), all = BS_CH[l], got = all.reduce((n, c) => n + bsStars(c.id), 0), cat = BS_CATS[UI.bsCat] ? UI.bsCat : 'all', show = cat === 'all' ? Object.keys(BS_CATS) : [cat], n = k => all.filter(c => c.cat === k);
  return v2Shell(l === 'nfl' ? 'NFL challenges' : 'College challenges', `${all.length} challenges. Finish the first goal for a star, then go back for the other two.`,
    bsTabs('challenges') + `<div class="bs-prog"><span><b>${got}</b> of ${all.length * 3} stars</span><div class="v2meter"><i style="width:${got / all.length / 3 * 100}%"></i></div></div>` + `<div class="bs-day">${bsCard(bsDaily(l))}</div>` +
    '<nav class="bs-cats">' + [['all', 'All'], ...Object.entries(BS_CATS)].map(([k, t]) => polBtn('bscat|' + k, t, k === cat ? 'selected' : '')).join('') + '</nav>' + show.map(k => `<section class="bs-sec"><h2>${BS_CATS[k]} <small>${n(k).reduce((s, c) => s + bsStars(c.id), 0)}/${n(k).length * 3}</small></h2><div class="bs-grid">${n(k).map(bsCard).join('')}</div></section>`).join(''), polBtn('close', 'Back'));
}
ACT.bscat = s231Position(k => { UI.bsCat = k; screen(bsChallenges); });
const bsOptions = (l, on) => { const o = t => `<option value="${t.id}" ${t.id === on ? 'selected' : ''}>${esc(bsName(t))}</option>`, ts = bsTeams(l); return l === 'nfl' ? ts.map(o).join('') : C260_CONF.map((n, i) => `<optgroup label="${esc(n)}">${ts.filter(t => t.conf === i).map(o).join('')}</optgroup>`).join(''); };
function bsDetail() {
  const l = bsLeague(), ch = bsFind(l, UI.bsCh); if (!ch) return bsChallenges(); const [a, b] = bsMatch(ch), ts = bsTeams(l), o = bsOcc(l, ch.occ), diff = ch.diff ?? BS.store.diff, rec1 = BS.store.c[ch.id], role = { top: 'The best team in the league', low: 'The lowest-rated team in the league' };
  const team = (k, id, name) => `<div class="bs-pt"><small>${name}</small>${helmet(ts[id], 84)}${ch[k] ? `<b>${esc(bsName(ts[id]))}</b>${role[ch[k]] ? `<small>${role[ch[k]]}</small>` : ''}` : `<select data-bs-team="${k}" aria-label="${name}">${bsOptions(l, id)}</select>`}</div>`;
  return v2Shell(esc(ch.n), esc(ch.d), polPanel('', `<div class="bs-pts">${team('me', a, 'Your team')}<div class="bs-mid">${bsEmblem({ art: o.art || 'star', c: o.c || ['#214941', '#9fb8ae'] }, 74)}<b>${esc(bsPlace(ch, o))}</b></div>${team('opp', b, 'Opponent')}</div><p class="bs-sit">${bsSituation(ch)}</p>`) + polPanel('Goals', bsGoals(ch) + '<p class="v2muted">The second and third stars only count when you also reach the first goal. Stars you earn stay earned.</p>') + polPanel('Difficulty', ch.diff !== undefined ? '<p>This one is always on ' + DIFF[ch.diff].n + '.</p>' : s231Choices('bsdiff', DIFF.map((d, i) => [i, d.n]), diff) + '<p class="v2muted">' + esc(DIFF[diff].d) + '</p>') + (rec1 ? polPanel('Your record', polRow('Stars', bsStarRow(rec1.s)) + (rec1.d >= 0 ? polRow('Best difficulty', DIFF[rec1.d].n) : '') + polRow('Attempts', rec1.n)) : ''), polBtn('bstab|challenges', 'Back') + polBtn('bsgo', 'Start', 'v2primary'));
}
ACT.bsch = id => { const l = bsLeague(); if (R23.ex || !bsFind(l, id)) return; UI.bsCh = id; UI.bsPick = null; screen(bsDetail); $('#sheet').scrollTop = 0; };
ACT.bsdiff = s231Position(v => { BS.store.diff = clamp(+v || 0, 0, DIFF.length - 1); bsKeep(); screen(UI.scr === bsRunPage ? bsRunPage : bsDetail); });
ACT.bsgo = () => {
  const l = bsLeague(), ch = bsFind(l, UI.bsCh); if (!ch || R23.ex) return; const [mine, opp] = bsMatch(ch); if (!ch.me && !ch.me0) { BS.store.me[l] = mine; bsKeep(); }
  bsLaunch({ x: { src: l, mine, opp, home: ch.home ?? 1, q: ch.q || 180, kit: 'home', diff: ch.diff ?? BS.store.diff, style: 'realistic', local: 0, depth: {} }, occ: ch.occ || 'reg', ch });
};
document.addEventListener('change', e => { const d = e.target.dataset || {}; if (d.bsTeam && UI.bsCh) { const v = +e.target.value, ch = bsFind(bsLeague(), UI.bsCh), [a, b] = bsMatch(ch), p = { id: UI.bsCh, me: a, opp: b }; if (d.bsTeam === 'me') { if (v === p.opp) p.opp = a; p.me = v; } else { if (v === p.me) p.me = b; p.opp = v; } UI.bsPick = p; screen(bsDetail); } if (d.bsRun !== undefined) { BS.store.me[bsLeague()] = +e.target.value; bsKeep(); screen(bsRunPage); } });

// The playoff run: four wins in a row, each round against a better team. One loss ends it.
const bsPath = l => l === 'nfl' ? ['wild', 'div', 'conf', 'sb'] : ['cfp1', 'cfpq', 'cfps', 'natty'];
function bsRunNew(l, me1, diff) {
  let opps; if (l === 'nfl') { const conf = me1 >> 4, own = bsRank().filter(i => i !== me1 && i >> 4 === conf), far = bsRank().filter(i => i >> 4 !== conf), one = (a, i, j) => pick(a.slice(i, j)); opps = [one(own, 5, 8), one(own, 2, 5), one(own, 0, 2), one(far, 0, 3)]; }
  else { const used = new Set([me1]); opps = [4, 4, 5, 5].map(t => { const p = pick(bsTeams(l).filter(x => x.tier === t && !used.has(x.id))); used.add(p.id); return p.id; }); }
  return { l, me: me1, diff, q: 180, round: 0, opps, res: [], end: 0 };
}
const bsRunOk = r => r && Number.isInteger(r.me) && Array.isArray(r.opps) && r.opps.length === 4 && Array.isArray(r.res) && Number.isInteger(r.round) && r.round >= 0 && r.round <= 4 && !!DIFF[r.diff] && [r.me, ...r.opps].every(i => bsTeams(r.l)[i]);
function bsRunPage() {
  const l = bsLeague(), r = bsRunOk(BS.store.run[l]) ? BS.store.run[l] : null, ts = bsTeams(l), path = bsPath(l), mine = r ? r.me : bsMine(l), cup = Object.entries(BS.store.titles).filter(([k]) => k.startsWith(l + ':'));
  const steps = path.map((id, i) => { const o = bsOcc(l, id), op = r && ts[r.opps[i]], s = r?.res[i], now = r && !r.end && r.round === i; return `<div class="bs-step ${s ? s[0] > s[1] ? 'won' : 'lost' : now ? 'now' : ''}" style="--a:${o.c[0]};--b:${o.c[1]}">${bsEmblem(o, 60)}<h3>${esc(o.n)}</h3>${op && (s || now) ? `<p>${helmet(op, 34)}<span>${esc(bsName(op))}</span></p>` : '<p><span>Opponent to come</span></p>'}<b>${s ? (s[0] > s[1] ? 'Won ' : 'Lost ') + s[0] + '-' + s[1] : now ? 'Up next' : ''}</b></div>`; }).join('');
  const body = (r ? `<div class="bs-runhead">${helmet(ts[r.me], 72)}<div><h2>${esc(bsName(ts[r.me]))}</h2><p>${DIFF[r.diff].n} · ${r.end === 1 ? 'Champions' : r.end === -1 ? 'Knocked out' : 'Round ' + (r.round + 1) + ' of 4'}</p></div></div>` : `<label class="bs-lab">Your team<select data-bs-run="1">${bsOptions(l, mine)}</select></label><div class="bs-lab">Difficulty${s231Choices('bsdiff', DIFF.map((d, i) => [i, d.n]), BS.store.diff)}</div>`) + `<div class="bs-path">${steps}</div>`;
  return v2Shell(l === 'nfl' ? 'Road to the Super Bowl' : 'Road to the national title', 'Four rounds, four better opponents. Lose once and it is over.', bsTabs('run') + polPanel('', body) + (cup.length ? polPanel('Trophy case', '<div class="bs-case">' + cup.map(([k, n]) => { const t = ts.find(t => t.ab === k.split(':')[1]); return t ? `<div>${trophy('cup', t)}<b>${esc(bsName(t))}</b><small>${n} title${n > 1 ? 's' : ''}</small></div>` : ''; }).join('') + '</div>') : ''), polBtn('close', 'Back') + (r && !r.end ? polBtn('bsrunquit', 'Give up this run') : '') + (r && !r.end ? polBtn('bsrunplay', 'Play ' + bsOcc(l, path[r.round]).n, 'v2primary') : polBtn(r ? 'bsrunclear' : 'bsrunstart', r ? 'New run' : 'Start the run', 'v2primary')));
}
Object.assign(ACT, {
  bsrunstart() { const l = bsLeague(); if (R23.ex) return; BS.store.run[l] = bsRunNew(l, bsMine(l), BS.store.diff); bsKeep(); screen(bsRunPage); },
  bsrunclear() { delete BS.store.run[bsLeague()]; bsKeep(); screen(bsRunPage); }, bsrunquit() { modal('<h2>Give up this run?</h2><p>The rounds you won are cleared. Trophies in your case stay.</p><div class="row end">' + polBtn('bstab|run', 'Keep playing', 'v2primary') + polBtn('bsrunclear', 'Give up') + '</div>'); },
  bsrunplay() { const l = bsLeague(); if (R23.ex) r23ExExit(); const r = BS.store.run[l]; if (!bsRunOk(r) || r.end) return; const o = bsOcc(l, bsPath(l)[r.round]); bsLaunch({ x: { src: l, mine: r.me, opp: r.opps[r.round], home: r.round < 2 ? 1 : l === 'nfl' && r.round === 2 ? 0 : 1, q: r.q, kit: 'home', diff: r.diff, style: 'realistic', local: 0, depth: {} }, occ: o.id, run: r }); },
});
if (!L) render();
