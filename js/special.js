// The moments between plays: punts you kick yourself, the coach's advice, halftime, and the overtime toss.
Object.assign(F, {
  // ---- punts: the same two taps as a field goal. The first sets how far, the second where it comes down ----
  // Down the middle he can return it. Near a sideline he can't, but aim past the line and the ball goes out early.
  punt() {
    const G = this.G, o = G.tm[G.poss], D = G.tm[1 - G.poss], k = o.lu.K[0], los = 10 + G.yl, x = Math.max(1.5, los - 13), v = this.wide(), r = o.e(k, 'pnt'), ks = this.kit[G.poss], kd = this.kit[1 - G.poss];
    this.K = { kind: 'punt', k, x, los, r, max: 39 + r * 1.4 - (this.wx === 'snow' ? 3 : 0), wind: +(gauss(0, kickLv() + 1) * 2).toFixed(0), ph: 0, a: 0, p: 0, t: 0, pt: 0, cam: clamp(x - v * .2, -5, 125 - v) };
    const M = (p, sd, x, y, r, o) => ({ p, sd, x, y, hx: x, hy: y, vx: 0, vy: 0, fx: rnd(0, 8), stun: 0, r, face: sd ? -1 : 1, spr: manSprites(sd ? kd : ks, p.sk || 0, r === 'OL' || r === 'DL'), ...o });
    this.ents = [...[...o.ol, o.lu.TE[0], ...o.lu.RB].map((p, i) => M(p, 0, los - 1, MID + (i - 3.5) * 1.8, 'OL')), ...[...D.lu.DL, ...D.lu.LB].map((p, i) => M(p, 1, los + 1, MID + (i - 3) * 2, 'DL')), M(o.lu.WR[0], 0, los - .5, 4, 'G'), M(o.lu.WR[1], 0, los - .5, W - 4, 'G'), M(D.lu.DB[0], 1, Math.min(los + 44, 104), MID, 'PR'), M(k, 0, x - 1.6, MID, 'K')]; this.kicker = this.ents.at(-1);
    this.carrier = null; this.play = null; this.ball = null; this.st = 'kick'; this.msg = null; if (Math.abs(this.cam - this.K.cam) > 45) this.cam = this.K.cam; this.ui.hud();
  },
  puntAt(p) { const K = this.K; return K.los + K.max * (.4 + .6 * p); }, // where the bar says it lands, before any error
  puntTap() {
    const K = this.K; if (this.st !== 'kick' || K.t < .35) return; if (K.ph === 0) { K.ph = 1; K.t = .1; SND.play('power'); K.cam = Math.max(K.cam, clamp(this.puntAt(K.p) + 8 - this.wide(), -5, 125 - this.wide())); return; }
    if (K.ph !== 1) return; K.ph = 2; K.t = 0; this.toKicker();
    const off = K.a + K.wind * .3 + gauss(0, (11 - K.r) * .22), far = Math.max(K.los + 15, this.puntAt(K.p) + gauss(0, 2.8 - K.r * .15)), out = Math.abs(off) > MID, s = out ? MID / Math.abs(off) : 1, x = K.x + (far - K.x) * s, left = 110 - x, side = Math.abs(off) > MID - 6.5; // left: yards from their goal line
    let opp = left, ret = 0, tb = 0, how; if (left <= 0) tb = 1; else if (out) how = 'out'; else if (side) { opp = left - rnd(0, 4); how = 'out'; } else if (left <= 10) { if (chance(clamp(.62 - K.r * .035 - left * .03, .05, .6))) tb = 1; else { opp = left - rnd(0, 2); how = 'down'; } } else if (left <= 22 && chance(.65)) how = 'fair'; else { ret = Math.min(35, Math.round(expo(4.2 + Math.max(0, far - K.los - 46) * .35))); how = 'ret'; }
    opp = tb ? 20 : Math.round(clamp(opp + ret, 1, 99)); const at = opp > 50 ? `our ${100 - opp}` : `their ${opp}`; K.ex = tb ? Math.max(x, 111) : x; K.ey = clamp(MID + off * s, 0, W); K.ret = ret; K.pin = !tb && opp <= 20; K.dur = .9 + (x - K.x) * .017; K.end = K.dur + KICK_T + (ret ? .5 + ret * .06 : 0);
    K.say = tb ? 'Touchback' : opp <= 10 ? `Pinned at the ${opp}!` : how === 'out' ? `Out at ${at}` : how === 'down' ? `Downed at ${at}` : how === 'fair' || !ret ? `Fair catch at ${at}` : `Returned ${ret} to ${at}`; K.u = { net: Math.min(x, 110) - K.los, opp, tb, x: tb ? ', touchback' : how === 'out' ? `, out at ${at}` : ret ? `, returned ${ret}` : `, down at ${at}` };
  },
  puntUpdate(dt) {
    const K = this.K; K.t += dt; if (K.ph === 0) { K.pt += dt * (1.05 + kickLv() * .12); const c = K.pt % 2; K.p = c < 1 ? c : 2 - c; } if (K.ph === 1) K.a = Math.sin(K.t * (1.9 - K.r * .04 + kickLv() * .15)) * 25; if (K.ph < 2) return;
    const v = this.wide(), k = clamp((K.t - KICK_T) / K.dur, 0, 1), down = K.t - KICK_T - K.dur; this.struck(1); K.cam = Math.max(K.cam, clamp(K.x + (K.ex - K.x) * k - v * .45, -5, 125 - v)); if (k >= 1) K.cam = clamp(K.ex - K.ret * .5 - v * .5, -5, 125 - v);
    const back = K.ret && down > 0 ? Math.min(K.ret, down / .06) : 0, tx = K.ex - back; for (const e of this.ents) {
      const x0 = e.x, y0 = e.y, to = (x, y, s) => { const a = x - e.x, b = y - e.y, d = Math.hypot(a, b) || 1, m = Math.min(d, s * dt); e.x += a / d * m; e.y += b / d * m; };
      if (e.r === 'K') { if (K.t < KICK_T) e.x += 2.4 * dt; } else if (e.r === 'PR') { if (back) { e.x = tx + .3; e.y = K.ey; } else to(Math.min(K.ex + .3, 109), clamp(K.ey, 1, W - 1), 9); } else if (e.r === 'G') to(tx - 1.4, clamp(K.ey + (e.hy < MID ? -1.6 : 1.6), 1, W - 1), 15); else if (e.sd) to(e.hx - 4, e.hy, 1.5); else if (K.t > KICK_T + .3) to(tx - 14, e.hy, 6);
      e.vx = (e.x - x0) / (dt || 1); e.vy = (e.y - y0) / (dt || 1);
    }
    if (K.t > K.end && !K.said) { K.said = 1; this.msg = { t: K.say, big: K.pin ? 1 : K.u.tb ? -1 : .5 }; SND.play(K.pin ? 'good' : K.u.tb ? 'miss' : 'whistle'); }
    if (K.t > K.end + 1.15) { const G = this.G; this.st = 'idle'; doPunt(G, K.u); G.running = false; this.msg = null; this.ents = []; this.reset(); }
  },
  drawPunt(air) {
    const g = this.g, K = this.K, X = this.sx(K.x), Y = this.sy(MID); if (!air) { if (K.ph === 1) { const x = Math.min(this.puntAt(K.p), 118), y = clamp(MID + K.a, -1.5, W + 1.5), wide = Math.abs(K.a) > MID, c = wide ? '#ff9a8a' : '#ffd23f'; for (let i = 1; i < 26; i++) { g.fillStyle = c; g.fillRect(this.sx(K.x + (x - K.x) * i / 26) - 1, this.sy(MID + (y - MID) * i / 26) - 1, 3, 2); } this.mark(x, y, c, 6); } return; }
    if (K.ph === 2 && K.t >= KICK_T) { const k = Math.min(1, (K.t - KICK_T) / K.dur); if (k < 1) this.drawFlight(k, q => [K.x + (K.ex - K.x) * q, MID + (K.ey - MID) * q, Math.sin(q * Math.PI) * 95 + 8 * (1 - q)], 0, 1, 95); else { const r = this.ents.find(e => e.r === 'PR'); if (K.ret) this.drawBall(this.sx(r.x) - 4, this.sy(r.y) - 10); else this.drawBall(this.sx(K.ex), this.sy(K.ey)); } }
    if (K.ph > 1) return; const w = Math.min(190, this.VW * .5), x = this.VW - w - 16, y = VH - 28, at = q => clamp(((q - K.los) / K.max - .4) / .6, 0, 1), far = at(110), near = Math.min(at(90), .88), box = (c, a, b) => { g.fillStyle = c; g.fillRect(Math.round(x + w * (1 - b)), y, Math.round(w * (b - a)), 12); };
    g.fillStyle = '#0a1030'; g.fillRect(x - 3, y - 3, w + 6, 18); g.fillStyle = '#ffffff'; g.fillRect(x - 2, y - 2, w + 4, 16); g.fillStyle = '#0a1030'; g.fillRect(x, y, w, 12); box('#2f8a4e', Math.min(near, far), far); box('#a33a2c', far, 1); g.fillStyle = '#ffd23f'; g.fillRect(x + w * (1 - K.p), y + 3, w * K.p, 6); g.fillStyle = '#ffffff'; g.fillRect(Math.round(x + w * (1 - K.p)) - 1, y - 3, 3, 18);
    this.text(`PUNT FROM ${spot(this.G.yl).toUpperCase()}`, this.VW / 2, 92, '#fff', 24); this.text(K.wind ? `WIND ${K.wind > 0 ? '↓' : '↑'} ${Math.abs(K.wind)}` : 'NO WIND', this.VW / 2, 112, '#ffd23f', 17); this.text(K.ph ? Math.abs(K.a) > MID ? 'TOO WIDE' : Math.abs(K.a) > MID - 6.5 ? 'NO RETURN HERE' : 'TAP TO AIM' : 'TAP FOR DISTANCE', this.VW / 2, VH - 44, '#fff', 17);
  },
});
// What the coach would do on fourth down: compares what each choice is worth in points, and near the end only what can still win.
// drivePts is what a drive starting at yard line y is worth on average.
const drivePts = y => -.7 + .062 * y;
function fourthAdvice(G) {
  const y = G.yl, d = G.sc[G.poss] - G.sc[1 - G.poss], dist = fgDist(G), pr = dist <= 68 ? fgProb(G.tm[G.poss], dist) : 0, made = clamp(.72 - .045 * G.tg, .12, .7), short = G.q > 3 && G.t < 60, last = G.q > 4 && G.otp === 1 && d < 0;
  if (last || (G.q > 3 && G.t < 50 && d < 0)) return d >= -3 && pr > .35 ? 'fg' : 'go4'; if (G.q === 4 && d < 0 && G.t < 100) return d >= -11 && (d < -8 || d > -4) && pr > .5 ? 'fg' : 'go4'; if (G.q === 2 && G.t < 8) return pr > .2 ? 'fg' : 'go4'; if (short && d === 0 && pr > .35) return 'fg'; if (short && d > 0) return pr > .6 && d < 9 ? 'fg' : y > 68 && G.tg > 2 && pr > .5 ? 'fg' : 'punt';
  const go = made * (y + G.tg >= 100 ? 6.5 : drivePts(y + G.tg)) - (1 - made) * drivePts(100 - y), fg = pr ? pr * 2.1 - (1 - pr) * drivePts(Math.max(20, 107 - y)) : -9, punt = -drivePts(clamp(60 - y, 13, 99)); return go > fg && go > punt + .15 ? 'go4' : fg > punt ? 'fg' : 'punt';
}
const twoAdvice = G => { const d = G.sc[G.poss] - G.sc[1 - G.poss]; return G.q === 4 && [-10, -5, -2, 1, 5, 12].includes(d) ? 'two' : 'xp'; };
// The team numbers side by side, used at halftime and in the box score. l and r are the two teams' places in G.tot.
function teamCmp(tot, l, r) {
  const a = tot[l], b = tot[r], row = (n, f) => `<div><b>${f(a)}</b><small>${n}</small><b>${f(b)}</b></div>`, more = a.fd !== undefined || b.fd !== undefined, mm = s => { s = Math.round(s || 0); return `${s / 60 | 0}:${String(s % 60).padStart(2, '0')}`; };
  return row('Total yards', t => t.p + t.r) + row('Passing', t => t.p) + row('Rushing', t => t.r) + (more ? row('First downs', t => t.fd || 0) + row('Third downs', t => `${t.c3 || 0}/${t.t3 || 0}`) : '') + row('Turnovers', t => t.to) + (more ? row('Time with ball', t => mm(t.top)) : '');
}
Object.assign(Game, {
  choices(a, x = '', head = '') { this.panel(`<div class="calls">${head && `<p>${head}</p>`}${a.map(([k, t, n, c]) => `<button class="call ${c ? 'cp' : ''}" data-a="${k}"><h3>${t}</h3><small>${n}</small>${c ? '<em>Coach\'s pick</em>' : ''}</button>`).join('')}${x}</div>`); },
  fourth() { const G = this.G; this.clock(); this.paid = 1; if (G.over) return this.next(); this.hud(); this.show(10 + G.yl); F.setup(F.autoPlay()); F.st = 'idle'; F.carrier = null; this.pre(); this.fourthCalls(); },
  fourthCalls() {
    const G = this.G, d = fgDist(G), pr = fgProb(G.tm[this.mine], d), c = fourthAdvice(G), end = G.q > 4 && G.otp === 1 && G.sc[this.mine] < G.sc[1 - this.mine];
    this.choices([['go4', 'Go for it', `4th and ${100 - G.yl <= G.tg + .05 ? 'goal' : Math.max(1, Math.round(G.tg))}`, c === 'go4'], ...(d <= 68 ? [['fg', `Kick ${d}`, pr > .8 ? 'Good chance' : pr > .5 ? 'A real test' : 'Long shot', c === 'fg']] : []), ...(G.yl>=75?[['simfg', 'Sim field goal', `${d}-yard attempt`]]:[['punt', 'Punt', end ? 'This ends the game' : `From ${spot(G.yl)}`, c === 'punt']])], G.ro > 0 && G.to[this.mine] > 0 && G.t < 90 && (G.q === 2 || G.q > 3) ? this.toBtn(1) : '');
  },
  pat() { const G = this.G, D = G.drive, c = twoAdvice(G); this.show(106); this.choices([['xp', 'Kick extra point', '1 point'], ['simxp', 'Sim extra point', '1 point', c === 'xp'], ['two', 'Go for two', 'One play from the 2', c === 'two']], '', D.n ? `Touchdown drive: ${D.n} play${D.n === 1 ? '' : 's'}, ${100 - D.y} yards` : ''); },
  // Overtime starts with a coin toss. Going second means you know what you need.
  toss() {
    const G = this.G, o = T(this.mine ? G.h : G.a); if (G.toss === 2) { G.toss = 0; toast(`Overtime. ${tname(o)} ${does(o, 'win')} the toss and ${G.poss === this.mine ? 'will defend first' : 'will take the ball'}.`); return this.next(); }
    this.show(60); this.choices([['toss1', 'Take the ball', 'Next score wins if both teams match'], ['toss2', 'Defend first', 'You will know what you need']], '', 'You won the toss. Each team gets the ball once, then the next score wins.');
  },
  halftime() {
    const G = this.G, m = this.mine, o = 1 - m, best = i => { const s = G.tm[i]; return POS.flatMap(k => s.lu[k]).filter(p => !p.rand && G.box[p.id] && p.pos !== 'OT' && p.pos !== 'IOL').map(p => [p, gameScore(p.pos, G.box[p.id])]).sort((a, b) => b[1] - a[1]).slice(0, innerHeight > innerWidth ? 2 : 3).map(([p, v]) => `<div><span>${esc(nm(p))} <small>${spotOf(p)}</small></span><b>${v.toFixed(1)}</b><small>${dayLine(p.pos, G.box[p.id])}</small></div>`).join(''); }, t = i => T(i ? G.a : G.h), d = G.sc[m] - G.sc[o]; F.ents = []; this.show(60);
    this.panel(`<div class="drive ht"><div class="row sp"><h3>Halftime: ${d > 0 ? 'you lead' : d < 0 ? 'you trail' : 'tied'} ${Math.max(...G.sc)}-${Math.min(...G.sc)}</h3><button class="call" data-a="half"><h3>Second half</h3><small></small></button></div><div class="hg"><div class="dt"><h4>${esc(t(m).ab)}, your best</h4>${best(m)}</div><div class="dt cm2"><h4><span>${esc(t(m).ab)}</span><span>${esc(t(o).ab)}</span></h4>${teamCmp(G.tot, m, o)}</div><div class="dt"><h4>${esc(t(o).ab)}, their best</h4>${best(o)}</div></div><p class="ds">${G.poss === m ? 'You get the ball to start the second half.' : 'They get the ball to start the second half.'} Both teams have three timeouts again.</p></div>`); this.auto(6);
  },
});
Object.assign(Game.act, {
  simfg() { const G=Game.G; if(!G||G.over||G.dn!==4||G.yl<75||G.poss!==Game.mine||F.st!=='idle'||Tut.on)return;const d=fgDist(G),good=chance(fgProb(G.tm[G.poss],d));doFg(G,good,d);toast(good?'Field goal good':'Field goal missed');SND.play(good?'good':'miss');Game.next(); },
  simxp() { const G=Game.G; if(!G||G.over||G.phase!=='pat'||G.poss!==Game.mine||F.st!=='idle'||Tut.on)return; const good=simExtraPoint(G); toast(good?'Extra point good':'Extra point missed'); SND.play(good?'good':'miss'); Game.next(); },
  half() { clearTimeout(Game.tm); Game.G.ht = 0; Game.next(); }, toss1() { Game.G.toss = 0; Game.next(); }, toss2() { const G = Game.G; if (G.toss) { G.toss = 0; G.poss = 1 - Game.mine; } Game.next(); },
  livebox() { const G = Game.G; boxCard({ h: G.h, a: G.a, sc: G.sc, line: G.line, x: `${G.q > 4 ? 'Overtime' : 'Quarter ' + G.q}, ${clockStr(G)} left`, live: 1, ...boxLines(G, id => G.tm[POS.some(k => G.tm[1].lu[k].some(p => String(p.id) === String(id))) ? 1 : 0].tid) }); },
});
// 1, 2 and 3 pick a choice; space or Enter moves on when there is only one.
addEventListener('keydown', e => { if (!F.on || e.repeat || !$('#modal').hidden || $('#game').hidden) return; const a = [...document.querySelectorAll('#panel .call')], b = a[+e.key - 1] || (a.length === 1 && (e.key === ' ' || e.key === 'Enter') && a[0]); if (b) { e.preventDefault(); b.click(); } });
for (const k of ['half', 'toss1', 'toss2', 'livebox', 'tutnext']) UISND[k] = k === 'livebox' ? 'open' : 'tab';
