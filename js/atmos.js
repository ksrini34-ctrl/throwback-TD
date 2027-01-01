// ---- game day atmosphere, and what makes a prime time game different ----
// It only draws and makes noise. Nothing here changes how a play turns out.
const ATM = { next: 0, st: '', game: null, msg: null, n: 0, beams: 0 };
const atmLvl = G => G?.bs?.lvl || 0;
// Which of your games is under the lights: the week's biggest game is Sunday night, the next one Monday night, a third
// sometimes Thursday. Every playoff game is. Worked out from the league, so a game picked up again looks the same.
function atmPrime(g) {
  if (!g || g.h === undefined || g.star) return null; const col = !!L.college, look = (big, lvl, tag) => ({ prime: 1, lvl, big, tag, sky: 'night', art: lvl > 1 ? 'cup' : 'star', c: lvl > 2 ? ['#101c3f', '#f5c451'] : ['#1c2f63', '#7fd0ff'] });
  if (L.phase === 'post') { const n = weekLabel().toUpperCase(); return look(n, col ? 3 : clamp(2 + (L.round || 0) - 1, 2, 4), 'Win or go home'); }
  if (L.phase !== 'reg') return null; const games = L.sched?.[L.week]; if (!games) return null;
  const heat = x => winPct(T(x.h)) + winPct(T(x.a)) + (teamRate(x.h) + teamRate(x.a)) / 60 + (isRival(x) ? .5 : 0) + spin(x.h * 64 + x.a, L.year * 40 + L.week) % 100 / 110;
  const rank = [...games].sort((a, b) => heat(b) - heat(a)).findIndex(x => x.h === g.h && x.a === g.a); if (rank < 0) return null;
  if (col) return rank < 2 || isRival(g) && rank < 8 ? look('SATURDAY NIGHT', 1, isRival(g) ? 'Rivalry under the lights' : 'Under the lights') : null;
  if (rank === 0) return look(L.week === 1 ? 'KICKOFF NIGHT' : 'SUNDAY NIGHT', 1, 'Under the lights'); if (rank === 1) return look('MONDAY NIGHT', 1, 'The whole league is watching'); return rank === 2 && L.week % 2 ? look('THURSDAY NIGHT', 1, 'Short week, big stage') : null;
}
// a crowd-volume sound that only plays when the stands are on
function atmPlay(k, x) { if (!POL.prefs.crowd || L.set.crowd === 0) return; const was = POL.channel; POL.channel = 'crowd'; try { SND.play(k, x); } finally { POL.channel = was; } }
const atmSay = (t, c, d = 2) => { ATM.msg = { t, c, until: performance.now() + d * 1000 }; };
const atmOrg = (s, list, step, d = .16, v = .06) => list.forEach((f, i) => f && s.organ(f, d, v, i * step));
Object.assign(SFX, {
  atcharge(s) { atmOrg(s, [392, 523, 659, 784, 0, 659, 784], .13); s.organ(784, .55, .06, .91); s.crowd(1.2, .13, 1.1); },
  atdef(s) { for (const b of [0, 1.1, 2.2]) { for (const [t, f] of [[0, 170], [.34, 130]]) { s.talk(.3, .22, f / 200, b + t, .05, 1300); s.noise(.26, .07, f * 4, b + t, .04, f * 3, 'bandpass', 2); } s.thud(.17, 55, b + .66); s.clap(.12, b + .66); s.thud(.17, 55, b + .88); s.clap(.12, b + .88); } },
  atclap(s) { [0, .45, .9, 1.15, 1.4, 1.85, 2.1, 2.35, 2.55].forEach((t, i) => { s.clap(.09 + i * .008, t); s.thud(.08, 60, t); }); },
  atorgan(s) { const p = [[[523, 587, 659, 523, 659, 784], .16], [[392, 392, 440, 392, 523, 494], .2], [[659, 622, 659, 622, 659, 494, 587, 523, 440], .14], [[330, 392, 440, 392, 330, 392, 440, 523], .15]]; const [a, q] = p[ATM.n++ % p.length]; atmOrg(s, a, q, q * 1.1, .045); a.forEach((f, i) => i % 2 || s.organ(f / 4, q * 1.8, .04, i * q)); },
  atfans(s) { for (let i = 0; i < 4; i++) s.woo(.022, Math.random() * 1.4); if (Math.random() < .5) { s.pan = .7; for (const t of [.2, .55]) s.tone(2100, .22, 'sine', .018, 2900, t, .05); } },
  atvendor(s) { s.pan = Math.random() < .5 ? -.75 : .75; for (const [t, f, to] of [[0, 300, 360], [.28, 400, 330], [.75, 300, 360], [1.03, 400, 300]]) { s.tone(f, .24, 'sawtooth', .012, to, t, .04); s.noise(.24, .02, f * 3, t, .04, to * 3, 'bandpass', 6); } },
  atband(s) { for (let i = 0; i < 16; i++) s.snare(i % 4 ? .035 : .07, i * .11); for (const t of [0, .44, .88, 1.32]) s.thud(.18, 60, t); [[523, 0], [523, .22], [659, .44], [784, .66], [659, 1.1], [784, 1.32]].forEach(([f, t], i) => { s.brass(f, i === 5 ? .5 : .18, .022, t); s.brass(f / 2, .18, .016, t); }); },
  atpa(s) { s.organ(880, .35, .05); s.organ(659, .6, .05, .25); },
  athorn(s) { s.horn(1.1, .032); },
  atintro(s) { for (let i = 0; i < 10; i++) s.thud(.08 + i * .022, 52, i * .13); s.noise(1.4, .09, 300, 0, 1.2, 6000, 'bandpass', 1.4); s.cymbal(.1, 2, 1.35); s.horn(.3, .03, 1.35); [[392, 1.35, .16], [392, 1.57, .16], [523, 1.79, .42], [466, 2.27, .16], [523, 2.49, .16], [784, 2.71, 1.4]].forEach(([f, t, d]) => { s.brass(f, d, .032, t); s.brass(f * .75, d, .022, t); s.brass(f / 4, d, .04, t); }); s.crowd(4, .2, 1.3); },
  atfire(s) { for (const t of [0, .22, .5, .68, .95]) { s.pan = Math.random() * 1.4 - .7; s.thud(.26, 42, t); s.noise(.5, .11, 900, t, .004, 120, 'lowpass'); s.noise(.6, .035, 5200, t + .08, .05, 2400, 'highpass'); } },
});
// Prime time is set up before the field is painted, so the sky, the boards and the grass all know.
{ const old = F.start; F.start = function (G, cv, ui) {
  try { if (G && !G.bs && !G.tut && !R23.ex && ui?.g) { const S = atmPrime(ui.g); if (S) { G.bs = S; G.sky = 'night'; } } } catch (e) { }
  ATM.game = null; ATM.msg = null; ATM.beams = 0; ATM.next = performance.now() + 9000; ATM.st = ''; return old.call(this, G, cv, ui);
}; }
// The opening of a prime time game: a title card over the field, the theme and fireworks. It never catches a tap.
function atmIntro(G) {
  const S = G.bs; document.querySelector('#atm-open')?.remove(); const el = document.createElement('div'); el.id = 'atm-open'; el.style.cssText = `--a:${S.c[0]};--b:${S.c[1]}`;
  el.innerHTML = `<div><small>${esc(S.tag || 'Prime time')}</small><b>${esc(S.big)}</b><span>${esc(T(G.a).ab)} at ${esc(T(G.h).ab)}</span></div>`; document.querySelector('#game')?.appendChild(el); setTimeout(() => el.remove(), 4200);
  SND.play('atintro'); ATM.beams = performance.now() + 5000; ATM.next = performance.now() + 14000;
}
function atmStep(f) {
  const G = f.G; if (!G || G.tut || f.rp || !$('#modal').hidden) return; const now = performance.now(), lvl = atmLvl(G), st = f.st, home = G.h, hc = T(home).c1;
  if (ATM.game !== G) { ATM.game = G; if (G.q === 1 && !G.drive?.n && !G.sc[0] && !G.sc[1]) { if (G.bs?.prime) atmIntro(G); else if (!G.bs) { atmPlay('atpa'); atmSay(`WELCOME TO ${T(home).city.toUpperCase()}`, hc, 3); } } }
  if (st === ATM.st) { // the quiet stretches: something is always going on somewhere in the building
    if (st === 'pre' && now > ATM.next) { ATM.next = now + (lvl ? 11000 : 16000) + Math.random() * 12000; atmPlay(pick(L.college ? ['atband', 'atclap', 'atfans', 'atband'] : ['atorgan', 'atorgan', 'atclap', 'atfans', 'atvendor'])); }
    return;
  }
  const was = ATM.st; ATM.st = st; const homeD = G.poss === 1;
  if (st === 'pre' && !f.ret) { if (homeD && G.dn >= 3 && now > (ATM.third || 0)) { ATM.third = now + 25000; ATM.next = now + 12000; atmPlay(ATM.n++ % 2 ? 'atdef' : L.college ? 'atband' : 'atcharge'); atmSay(G.dn === 4 ? 'FOURTH DOWN  GET LOUD' : 'DE-FENSE!', T(home).c1, 2.6); } }
  if ((st === 'dead' || st === 'kick' && f.K?.said) && was !== st) atmBig(f, G, lvl, home);
}
// after the whistle: the building answers what the home team just did
function atmBig(f, G, lvl, home) {
  const m = f.msg?.big || 0, c = T(home).c1; if (!m) return; const good = m > 0 ? G.poss === 0 : G.poss === 1, how = f.st === 'kick' ? 'kick' : f.how;
  if (!good) return; if (how === 'td') { setTimeout(() => atmPlay('athorn'), 900); atmSay(`TOUCHDOWN ${T(home).name.toUpperCase()}`, c, 3.2); if (lvl) { atmPlay('atfire'); ATM.beams = performance.now() + 4500; } }
  else if (how === 'int' || how === 'sack' || how === 'fum') { setTimeout(() => atmPlay('athorn'), 500); atmSay(how === 'sack' ? 'SACK!' : 'TAKEAWAY!', c); if (lvl) ATM.beams = performance.now() + 2500; }
}
{ const old = F.scene; F.scene = function () { old.call(this); try { atmStep(this); } catch (e) { } }; }
// the big board in the stands, and spotlights sweeping the building on a night that matters
{ const old = F.drawCrowd; F.drawCrowd = function () {
  old.call(this); const g = this.g, now = performance.now(), V = this.VW, H = this.standH; if (!g?.fillText) return;
  if (ATM.beams > now && POL.prefs.motion && !this.still) { g.save(); g.globalCompositeOperation = 'lighter'; for (let i = 0; i < 4; i++) { const x = V * (i + .5) / 4, to = x + Math.sin(now / 320 + i * 1.9) * V * .22; g.fillStyle = i % 2 ? 'rgba(255,244,200,.13)' : 'rgba(150,200,255,.13)'; g.beginPath(); g.moveTo(x - 3, H + 4); g.lineTo(to - 24, 0); g.lineTo(to + 24, 0); g.lineTo(x + 3, H + 4); g.closePath(); g.fill(); } g.restore(); }
  const M = ATM.msg; if (!M || M.until < now) return; g.save(); g.font = '18px "Jersey 15", "Arial Narrow", sans-serif'; g.textAlign = 'center'; const w = Math.min(V - 8, Math.ceil(g.measureText(M.t).width) + 22), x = Math.round((V - w) / 2), y = Math.max(2, H - 24), on = this.still || Math.floor(now / 220) % 2;
  g.fillStyle = '#05070f'; g.fillRect(x, y, w, 20); g.fillStyle = on ? '#ffffff' : '#ffd23f'; g.fillRect(x, y, w, 2); g.fillRect(x, y + 18, w, 2); g.fillStyle = M.c; g.fillRect(x, y, 4, 20); g.fillRect(x + w - 4, y, 4, 20); g.fillStyle = on ? '#ffffff' : '#ffd23f'; g.fillText(M.t, V / 2, y + 15, w - 12); g.restore();
}; }
