// ---- fourth down: go for it, kick or punt ----
// Every coach in the game decides here: yours in My Career, the "Coach's pick" label, and every computer team.
// Each choice is worth the chance to win the game after it, so distance, spot, score, clock and the kicker all count.
// That chance comes from a table worked out backwards from the final whistle, drive by drive.
// All times here are seconds of a full-length game, so short quarters are judged like the few drives they really hold.
// DRIVES: what a drive does from 11 spots, measured in this game's own simulator. Each row: touchdown %, field goal %, where they get
// the ball otherwise, then how long it takes (quick, usual, slow) for a touchdown, a field goal and a stop.
// four: goes for it on every fourth down. kick: the same, but takes the field goal once it is a good one. milk: running out the clock.
const FD_Y = [2, 10, 20, 30, 40, 50, 60, 70, 80, 90, 97], FD_KO = 28;
const DRIVES = {
  normal: [[10,9,41,217,310,396,229,297,388,70,126,212],[12,10,38,199,284,369,209,281,358,69,115,198],[17,11,33,186,259,333,190,256,326,68,101,178],[20,15,27,162,228,298,163,227,289,63,95,168],[23,19,23,137,198,270,142,193,261,59,90,151],[28,24,22,115,172,230,117,164,218,55,84,136],[37,30,26,89,145,198,85,132,183,52,75,116],[45,38,28,68,113,161,63,92,145,46,70,103],[55,35,21,54,86,121,53,77,118,38,67,95],[64,31,15,29,56,81,51,70,88,29,54,80],[87,11,13,26,31,59,55,71,89,27,39,79]],
  milk: [[9,9,41,318,459,582,343,458,574,97,178,305],[9,10,37,290,426,560,310,402,517,93,161,281],[14,12,31,252,376,494,276,378,486,90,143,262],[17,16,26,236,338,453,240,345,436,89,128,246],[24,20,22,197,304,401,213,299,383,88,123,219],[28,27,22,163,254,349,175,247,323,84,116,194],[36,35,27,136,217,294,126,191,271,80,114,173],[43,41,28,107,180,240,90,133,214,73,108,148],[54,38,19,74,138,182,85,114,184,50,88,132],[63,33,13,40,75,110,83,108,117,37,73,113],[90,9,7,34,41,78,87,110,118,37,56,106]],
  four: [[20,0,63,133,180,225,0,0,0,48,96,164],[24,0,60,117,166,210,0,0,0,46,86,153],[29,0,53,109,151,190,0,0,0,46,83,145],[30,0,48,96,132,172,0,0,0,45,76,129],[34,0,41,78,113,152,0,0,0,44,72,121],[41,0,35,67,98,133,0,0,0,43,65,108],[49,0,28,53,81,113,0,0,0,43,59,97],[57,0,22,40,64,92,0,0,0,39,54,85],[66,0,16,30,48,70,0,0,0,36,51,71],[76,0,11,16,31,47,0,0,0,29,47,56],[90,0,11,14,17,34,0,0,0,20,45,55]],
  kick: [[15,12,67,127,170,215,126,171,219,46,88,147],[19,12,65,109,157,205,125,164,200,47,81,133],[21,15,60,100,140,180,107,149,182,45,74,123],[24,18,53,89,125,160,95,128,164,44,67,112],[28,20,47,72,105,139,82,109,143,42,60,98],[33,24,41,62,90,121,68,92,122,40,55,85],[37,28,35,48,74,101,52,76,101,37,50,70],[44,33,30,33,57,80,39,51,77,26,43,58],[55,33,22,28,43,62,38,45,66,19,37,50],[65,28,18,15,29,40,37,43,48,15,25,39],[85,11,17,14,17,32,37,43,49,15,23,37]],
};
const FD_STEP = 10, FD_MAX = 28, FD_L = FD_MAX * 2 + 1, FD_N = FD_Y.length;
const fdSpot = y => { y = clamp(y, 2, 97); let i = 0; while (i < FD_N - 2 && FD_Y[i + 1] < y) i++; return [i, (y - FD_Y[i]) / (FD_Y[i + 1] - FD_Y[i])]; };
const fdKick = d => d > 57 ? .02 : clamp(1.06 - Math.pow(Math.max(0, d - 18) / 62, 1.7) * 1.5, .05, .99); // an average kicker
// One table: V[time][lead][spot], the chance to win for the team with a first down. ends[e](lead) is what the last whistle is worth to it.
// Before halftime there are two tables, one for each team that can receive the second half, and a change of possession swaps them.
function fdBuild(T, ends, two) {
  const nT = Math.ceil(T / FD_STEP) + 1, row = FD_L * FD_N, tabs = ends.map(() => new Float32Array(nT * row));
  const at = (V, t, l, i, f) => { const o = t * row + ((l > FD_MAX ? FD_MAX : l < -FD_MAX ? -FD_MAX : l) + FD_MAX) * FD_N + i; return V[o] * (1 - f) + V[o + 1] * f; };
  const [ki, kf] = fdSpot(FD_KO), [oi, of] = fdSpot(47), [si, sf] = fdSpot(55), ms = two ? ['normal', 'milk', 'four', 'kick'] : ['normal', 'four', 'kick'];
  // Each drive once: odds, how many steps every ending takes, and where the other team starts.
  const drives = FD_Y.map((_, i) => ms.map(m => { const r = DRIVES[m][i], [xi, xf] = fdSpot(r[2]); return { milk: m === 'milk', a: r[0] / 100, b: r[1] / 100, n: [3, 6, 9].flatMap(j => [0, 1, 2].flatMap(q => [.82, 1.18].map(w => Math.max(1, Math.round(r[j + q] * w / FD_STEP))))), xi, xf }; }));
  const kicks = FD_Y.map(y => [fdKick(117 - y), ...fdSpot(Math.max(20, 107 - y))]);
  // after: what it is worth to have just scored with u steps left. They get the kickoff, or it is an onside kick when time is short.
  // Every score's worth is kept in A (a field goal) and S (a touchdown and its point after), so it is worked out once.
  const A = tabs.map(() => new Float32Array(nT * (FD_L + 20))), W = FD_L + 20, B = FD_MAX + 10, S = tabs.map(() => new Float32Array(nT * W));
  const after = (e, u, l) => A[e][u * W + (l > B ? B : l < -B ? -B : l) + B];
  for (let t = 0; t < nT; t++) {
    for (let e = 0; e < tabs.length; e++) for (let l = -FD_MAX; l <= FD_MAX; l++) for (let i = 0; i < FD_N; i++) {
      const V = tabs[e], O = tabs[tabs.length > 1 ? 1 - e : e], end = t ? 0 : ends[e](l), o = t * row + (l + FD_MAX) * FD_N + i; if (!t) { V[o] = end; continue; }
      const stay = V[(l + FD_MAX) * FD_N]; let best = 0;
      for (const D of drives[i]) {
        if (D.milk && l <= 0) continue; const n = D.n, c = 1 - D.a - D.b; let v = 0;
        for (let q = 0; q < 6; q++) { const ut = t - n[q], uk = t - n[6 + q], ux = t - n[12 + q]; v += D.a * (ut < 0 ? stay : S[e][ut * W + l + 6 + B]) + D.b * (uk < 0 ? stay : after(e, uk, l + 3)) + c * (ux <= 0 ? stay : 1 - at(O, ux, -l, D.xi, D.xf)); }
        if (v / 6 > best) best = v / 6;
      }
      if (t * FD_STEP <= 60 && FD_Y[i] >= 60) { const [p, mi, mf] = kicks[i], u = t - 1, v = p * after(e, u, l + 3) + (1 - p) * (u <= 0 ? stay : 1 - at(O, u, -l, mi, mf)); if (v > best) best = v; }
      V[o] = best;
    }
    for (let e = 0; e < tabs.length; e++) {
      const V = tabs[e], O = tabs[tabs.length > 1 ? 1 - e : e], short = two && t * FD_STEP < 110;
      for (let l = -B; l <= B; l++) A[e][t * W + l + B] = !t ? ends[e](l) : short && l < 0 && l > -17 ? .15 * at(V, t, l, oi, of) + .85 * (1 - at(O, t, -l, si, sf)) : 1 - at(O, t, -l, ki, kf);
      for (let l = -B; l <= B; l++) S[e][t * W + l + B] = two && t * FD_STEP < 760 && [-10, -5, -2, 1, 5, 12].includes(l) ? .47 * after(e, t, l + 2) + .53 * after(e, t, l) : .95 * after(e, t, l + 1) + .05 * after(e, t, l);
    }
  }
  return tabs.map(V => (sec, l, y) => { const x = clamp(sec / FD_STEP, 0, nT - 1), t = Math.min(nT - 2, Math.floor(x)), f = x - t, [i, g] = fdSpot(y); l = Math.round(l); return at(V, t, l, i, g) * (1 - f) + at(V, t + 1, l, i, g) * f; });
}
const fdEnd = l => l > 0 ? 1 : l < 0 ? 0 : .5, FOURTH_TABS = new Map();
const fdMemo = (k, make) => { if (!FOURTH_TABS.has(k)) { if (FOURTH_TABS.size > 9) FOURTH_TABS.clear(); FOURTH_TABS.set(k, make()); } return FOURTH_TABS.get(k); };
const fdSecond = H => fdMemo('b' + H, () => fdBuild(H, [fdEnd], true)[0]);
// Before halftime the last whistle is worth the start of the second half. The first table is for the team that receives then.
const fdFirst = H => fdMemo('a' + H, () => { const V = fdSecond(H); return fdBuild(H, [l => V(H, l, FD_KO), l => 1 - V(H, -l, FD_KO)], false); });
// Overtime once both teams have had the ball: the next score wins. S is the chance to get it from each spot.
const fdSudden = () => fdMemo('ot', () => { const D = DRIVES.kick, S = D.map(() => .5), at = y => { const [i, f] = fdSpot(y); return S[i] * (1 - f) + S[i + 1] * f; }; for (let n = 0; n < 40; n++) D.forEach((r, i) => { const s = (r[0] + r[1]) / 100; S[i] = s + (1 - s) * (1 - at(r[2])); }); return at; });
const fdMix = (y, f) => { const [i, k] = fdSpot(y); return f(i) * (1 - k) + f(i + 1) * k; };
// Chance to make it on one play by yards to go, in the open field and with the goal line right behind them.
const FD_TG = [1, 2, 3, 4, 5, 7, 10, 15, 20, 30], FD_OPEN = [.76, .71, .59, .535, .47, .39, .26, .14, .07, .02], FD_GOAL = [.7, .59, .54, .48, .43, .36, .28, .15, .07, .02];
function fdMake(G) {
  const O = G.tm[G.poss], D = G.tm[1 - G.poss], tg = clamp(G.tg, 1, 30); let i = 0; while (i < FD_TG.length - 2 && FD_TG[i + 1] < tg) i++;
  const f = (tg - FD_TG[i]) / (FD_TG[i + 1] - FD_TG[i]), a = G.yl + G.tg >= 99.5 ? FD_GOAL : FD_OPEN, p = a[i] * (1 - f) + a[i + 1] * f, run = O.rbk - D.runD, pass = (O.pb - D.rush) * .6 + (O.own(O.lu.QB[0], 'acc') - accMid()) * .6 - (D.cov - 6) * .4, w = tg <= 2 ? .65 : .2;
  const edge = O.adv - D.adv + (G.played && G.my >= 0 ? G.poss === G.my ? SIM_REST[L.diff] : DIFF[L.diff].atk : G.lv ? simLv() * (G.poss === G.my ? 1 : -1) : 0);
  return clamp(1 / (1 + (1 - p) / p * Math.exp(-(clamp(run * w + pass * (1 - w), -3, 3) * .1 + clamp(edge, -1.2, 1.2) * .25))), .01, .9);
}
// The chance to win after each choice: { go, fg, punt }. fg is null out of range.
function fourthOdds(G) {
  const k = G.spp / 28, Q = G.Q / k, l = G.sc[G.poss] - G.sc[1 - G.poss], y = G.yl, t = Math.max(0, G.t / k), o = G.tm[G.poss], d = fgDist(G), pr = fgProb(o, d), can = pr > .04, p = fdMake(G), gain = Math.min(97, y + G.tg + 4), td = y + G.tg >= 99.5, miss = Math.max(20, 107 - y);
  let to = 100 - y - Math.min(99.5 - y, 38 + o.e(o.lu.K[0], 'pnt') * 1.1); to = to < 7 ? 14 : to + 4; // where a punt puts them
  if (G.q > 4 && G.otp >= 1 && l < 0) { // overtime, and only a score keeps it alive
    const S = fdSudden(), tie = 1 - S(FD_KO), three = l > -3 ? 1 : l === -3 ? tie : 0, six = l > -6 ? 1 : l === -6 ? .95 : .47 * tie, D = three ? DRIVES.kick : DRIVES.four;
    return { go: p * (td ? six : fdMix(gain, i => (D[i][0] * six + D[i][1] * three) / 100)), fg: can ? pr * three : null, punt: 0 };
  }
  const used = clamp(28 * (l < 0 && t < 240 ? .55 : 1), 8, 28);
  if (G.q > 4 && (G.po || t > 130 || G.otp < 1)) {
    const S = fdSudden(), first = G.otp < 1, six = first ? .82 : 1, three = first ? .62 : 1, from = x => fdMix(x, i => { const r = DRIVES.kick[i], a = r[0] / 100, b = r[1] / 100; return a * six + b * three + (1 - a - b) * (1 - S(r[2])); });
    return { go: p * (td ? six : from(gain)) + (1 - p) * (1 - S(100 - y)), fg: can ? pr * three + (1 - pr) * (1 - S(miss)) : null, punt: 1 - S(to) };
  }
  // left: seconds in this half. mine and theirs: the table when we have the ball and when they do.
  const late = G.q > 2, H = Math.round(2 * Q / FD_STEP) * FD_STEP, left = (G.q === 1 || G.q === 3 ? Q : 0) + t, tabs = late ? [fdSecond(H)] : fdFirst(H), rec2 = 1 - G.first === G.poss ? 0 : 1, mine = tabs[late ? 0 : rec2], theirs = tabs[late ? 0 : 1 - rec2];
  const end = late ? fdEnd : x => rec2 ? 1 - fdSecond(H)(H, -x, FD_KO) : fdSecond(H)(H, x, FD_KO), has = (s, x, at) => s <= 0 ? end(x) : mine(s, x, at), gives = (s, x, at) => s <= 0 ? end(x) : 1 - theirs(s, -x, at);
  // Timeouts give the team that is behind some of the clock back. Only games played on the field have them on defense.
  const stops = s => G.played && G.q === 4 && t < 300 ? 25 * (G.to[s] || 0) : 0, save = l < 0 ? stops(G.poss) : 0, lose = l > 0 && l < 17 ? stops(1 - G.poss) : 0;
  const scored = (s, x, n) => n === 3 ? gives(s, x + 3, FD_KO) : .95 * gives(s, x + 7, FD_KO) + .05 * gives(s, x + 6, FD_KO);
  return { go: p * (td ? scored(left - 6, l, 6) : has(left - used + lose, l, gain)) + (1 - p) * gives(left - 8 + save, l, 100 - y), fg: can ? pr * scored(left - 5, l, 3) + (1 - pr) * gives(left - 5, l, miss) : null, punt: gives(left - 8 + save, l, to) };
}
// What the coach thinks of each choice, in chance to win, with { go4, fg, punt } as the keys. A coach needs a clear edge to gamble, more
// of one the closer he is to his own goal line, and never gambles for show in a game that is already won.
function fourthScores(G) {
  const o = fourthOdds(G), l = G.sc[G.poss] - G.sc[1 - G.poss], t = G.t / (G.spp / 28), fg = o.fg ?? -1, kick = fg >= o.punt, safe = kick ? fg : o.punt, end = G.q > 3 && l < 0 && !(G.q > 4 && G.otp < 1);
  if (end && Math.max(o.go, safe) < .004) { const c = l >= -3 && kick && t < 60 ? 'fg' : t < 240 || G.tg <= (G.yl > 35 ? 12 : 4) ? 'go4' : kick ? 'fg' : 'punt'; return { go4: o.go, fg, punt: o.punt, [c]: .01 }; } // all but lost: they play for a score, but not blindly
  // Deep in his own end, on long yardage and with a good kick in hand he wants more of an edge, and he takes the kick that ties it or wins it late.
  const near = G.yl < 45 ? (45 - G.yl) * .002 + Math.max(0, 25 - G.yl) * .008 : 0, long = Math.max(0, Math.min(G.tg, 12) - 5) * .008 + (kick ? clamp(G.tg - 2, 0, 4) * .01 : 0), points = kick && l <= 0 && l >= -3 && G.q > 3 && t < 240 && fgProb(G.tm[G.poss], fgDist(G)) > .6 ? .04 : 0;
  const care = points + (.02 + near + long) * (end ? clamp(4 * safe * (1 - safe), t > 240 ? .3 : .02, 1) : 1);
  return { go4: o.go - care, fg, punt: o.punt };
}
// The call itself: 'go4', 'fg' or 'punt'. nudge: how bold this coach feels today, in chance to win.
function fourthPick(G, nudge = 0) { const s = fourthScores(G); return s.go4 + nudge > Math.max(s.fg, s.punt) ? 'go4' : s.fg >= s.punt ? 'fg' : 'punt'; }
// What your coach does, or suggests with the "Coach's pick" label.
function fourthAdvice(G) { return fourthPick(G); }
// What a computer team does in a simulated drive. Its coaches differ a little in how bold they are.
function fourthCall(G) { const c = fourthPick(G, G.q > 3 && G.t / (G.spp / 28) < 300 ? 0 : clamp(gauss(0, .005), -.01, .01)); return c === 'go4' ? 'go' : c; }
