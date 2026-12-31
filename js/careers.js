// What veterans did before your franchise began: a season line for every year since they came in, so nobody but a rookie starts blank.
// Also the quarterback Washington always starts with. No screens here: the player pages read p.car like any other season.
// Each stat: [name, per game for a 3-star starter, change per star, spread from year to year, the stat it is a share of].
// The numbers were measured from simmed seasons, so a career looks like what the game itself produces. LONG holds season bests.
const RUSH = [['ry', 3.82, .11, .1, 'ra'], ['ryc', .394, .01, .08, 'ry'], ['rtd', .0062, .1, .4, 'ry'], ['r10s', .0142, .07, .2, 'ry'], ['brk', .153, .17, .12, 'ra'], ['fum', .0078, -.1, .5, 'ra']];
const CATCH = (tg, b, rc, ypc, yac, td, big, drp) => [['tg', tg, b, .15], ['rc', rc, .06, .05, 'tg'], ['rcy', ypc, .03, .07, 'rc'], ['yac', yac, .04, .12, 'rcy'], ['rctd', td, 0, .4, 'rcy'], ['r20s', big, .05, .2, 'rcy'], ['drp', drp, -.35, .6, 'tg']];
const LINE = [['pbs', 40.1, 0, .06], ['rbs', 32.7, .01, .08], ['pra', .048, -.26, .22, 'pbs'], ['ska', .247, 0, .3, 'pra'], ['pan', .0505, .14, .22, 'rbs']];
const COVER = (tga, sd, cma, ypc) => [['tga', tga, .1, sd], ['cma', cma, -.05, .06, 'tga'], ['yda', ypc, 0, .1, 'cma'], ['tda', .085, -.05, .3, 'cma']];
const SEASON = {
  QB: [['pa', 37.7, .02, .08], ['pc', .671, .04, .03, 'pa'], ['py', 9.09, .01, .05, 'pc'], ['ptd', .0051, .12, .2, 'py'], ['pin', .0195, -.24, .16, 'pa'], ['psk', 2.44, -.25, .22], ['p20s', .0105, .02, .12, 'py'], ['ra', 3.17, .6, .45], ['ry', 5.3, .15, .2, 'ra'], ['ryc', .167, 0, .2, 'ry'], ['rtd', .006, .1, .4, 'ry'], ['r10s', .0225, .2, .25, 'ry'], ['brk', .079, 0, .3, 'ra'], ['fum', .08, 0, .8]],
  RB1: [['ra', 16, .14, .14], ...RUSH, ...CATCH(4.33, .17, .71, 5.1, .67, .0037, .0036, .021)], RB2: [['ra', 13.3, .1, .17], ...RUSH, ...CATCH(4.13, .19, .72, 5, .67, .004, .0036, .017)],
  WR: [...CATCH(7.5, .23, .663, 10.3, .286, .0051, .0114, .018), ['brk', .119, 0, .25, 'rc']], TE: [...CATCH(6.76, .14, .652, 10.3, .275, .0054, .0111, .02), ['brk', .122, 0, .25, 'rc']], OT: LINE, IOL: LINE,
  EDGE: [['tk', 3.37, .21, .16], ['prs', 2.36, .34, .22], ['sk', .247, -.01, .25, 'prs'], ['tfl', .3, .07, .2, 'tk'], ['mtk', .107, 0, .3, 'tk'], ['ff', .03, .23, 1]],
  IDL: [['tk', 3.14, .21, .16], ['prs', 1.46, .38, .25], ['sk', .245, 0, .3, 'prs'], ['tfl', .25, .06, .2, 'tk'], ['mtk', .116, 0, .3, 'tk'], ['ff', .026, .32, 1]],
  LB: [['tk', 7.34, .15, .14], ['tfl', .085, .1, .25, 'tk'], ['mtk', .126, 0, .22, 'tk'], ['prs', .596, .35, .35], ['sk', .25, 0, .4, 'prs'], ...COVER(4.03, .25, .7, 6.67), ['pbu', .095, .15, .3, 'tga'], ['int', .012, .2, .5, 'tga'], ['ff', .036, .21, 1], ['dtd', .007, .3, 1]],
  CB: [['tk', 5.1, .14, .15], ['mtk', .127, 0, .25, 'tk'], ...COVER(7.7, .11, .665, 10.3), ['pbu', .106, .1, .25, 'tga'], ['int', .0235, .11, .35, 'tga'], ['tfl', .09, .2, .5], ['ff', .015, .14, 1], ['dtd', .013, .2, 1]],
  S: [['tk', 6.8, .14, .15], ['mtk', .126, 0, .25, 'tk'], ...COVER(5.1, .15, .667, 10.3), ['pbu', .106, .1, .25, 'tga'], ['int', .0215, .11, .35, 'tga'], ['tfl', .15, .2, .5], ['ff', .022, .14, 1], ['dtd', .013, .2, 1]],
  K: [['fga', 2.32, .03, .13], ['fgm', .806, .03, .04, 'fga'], ['xpa', 1.97, 0, .2], ['xpm', .965, .01, .02, 'xpa'], ['pn', 6.6, 0, .11], ['pny', 44.4, .03, .02, 'pn'], ['p20', .323, .03, .1, 'pn']],
};
const LONG = { QB: { plg: 52, rlg: 16 }, RB: { rlg: 46, rclg: 27 }, WR: { rclg: 37 }, TE: { rclg: 35 }, K: { fgl: 52 } }, NEVER_OVER = { pc: 'pa', rc: 'tg', fgm: 'fga', xpm: 'xpa', cma: 'tga', tda: 'cma', rctd: 'rc', yac: 'rcy' };
const fewOf = m => { let n = 0, p = Math.random(); const e = Math.exp(-m); while (p > e) { n++; p *= Math.random(); } return n; };
const swing = sd => Math.exp(gauss(0, sd) - sd * sd / 2);
// One season at a given star level.
function pastSeason(p, r, gp) {
  const g = p.pos === 'RB' ? chance(clamp(.5 + (r - 3) * .45, .1, .95)) ? 'RB1' : 'RB2' : ['DL', 'DB'].includes(p.pos) ? p.nat : p.pos, s = { gp };
  for (const [k, m, b, sd, of] of SEASON[g]) {
    const x = (of ? s[of] || 0 : gp) * m * clamp(1 + b * (r - 3), .15, 2.2); let v = x < 5 ? fewOf(x) : Math.round(x * swing(sd)); // rare things come by luck, the rest varies around his level
    if (NEVER_OVER[k]) v = Math.min(v, s[NEVER_OVER[k]] || 0); if (v > 0) s[k] = v;
  }
  if (s.tga) { s.int = Math.min(s.int || 0, s.tga - (s.cma || 0)); s.pbu = Math.min(s.pbu || 0, s.tga - (s.cma || 0) - s.int); if (s.dtd) s.dtd = Math.min(s.dtd, s.int + (s.ff || 0)); for (const k of ['int', 'pbu', 'dtd']) if (!s[k]) delete s[k]; }
  for (const [k, m] of Object.entries(LONG[p.pos] || {})) { const [n, y] = { plg: ['pc', 'py'], rlg: ['ra', 'ry'], rclg: ['rc', 'rcy'], fgl: ['fgm'] }[k]; if (s[n]) s[k] = Math.round(k === 'fgl' ? clamp(gauss(m + (r - 3) * 2, 2.5), 38, 66) : Math.min(s[y] || 1, clamp(Math.max((s[y] || 0) / s[n] + 3, m * swing(.24) * Math.min(1, .55 + gp * .03)), 1, 99))); }
  return s;
}
// How good he was k years ago: young men were still learning, old ones used to be better.
function levelAgo(p, k) { const a = p.age - k, top = DECLINE[p.pos]; return clamp(raw(p) - Math.max(0, Math.min(27, p.age) - a) * .13 + Math.max(0, p.age - Math.max(top, a)) * .13 + gauss(0, .25), .8, 5); }
// Fills in every season from his first one up to, but not including, the year `to`. Marked e: they do not count as years with you.
function addPast(p, to) {
  const done = L.phase === 'off' && !['review', 'coach'].includes(L.stage) ? 1 : 0, now = L.year + done, first = now - p.exp, rows = []; if (first >= to || p.tid < -1) return;
  let t = p.tid >= 0 ? p.tid : p.lastTid >= 0 ? p.lastTid : ri(0, 31); const known = p.car.find(c => c.y && c.t >= 0); if (known) t = known.t; const stay = p.con?.rk || p.sach ? 1 : .8;
  for (let y = to - 1; y >= first; y--) {
    const r = p.sach ? Math.max(3.6, levelAgo(p, now - y)) : levelAgo(p, now - y), few = p.pos !== 'K' && !p.sach && chance((y === first ? .3 : 0) + (r < 2.2 ? .35 : 0));
    const gp = few ? ri(3, 10) : chance(.6) ? 17 : clamp(17 - Math.round(expo(2.6)), p.sach ? 13 : 5, 17); let s = pastSeason(p, r, gp); if (p.sach) for (let i = 0; i < 60 && (s.py < 3600 || s.ptd < 22 || s.pin > 13); i++) s = pastSeason(p, r, gp); rows.unshift({ y, t, s, e: 1 });
    if (gp > 9 && r > 3.1) p.cw = Math.round(((p.cw || 0) + (r - 3.1) * .6) * 100) / 100; if (gp > 11 && r >= 4.1 && chance(.35 + (r - 4.1) * .5)) p.as = (p.as || 0) + 1; // what the Hall of Fame voters look at
    if (!chance(stay)) t = ri(0, 31);
  }
  p.tms = [...new Set([...rows.map(c => c.t), ...(p.tms || [])])]; p.car.unshift(...rows); trimCar(p);
}
const pastCareers = to => { for (const p of Object.values(L.pl)) if (p.exp > 0) addPast(p, to); L.past = 1; };
// Saves from before this existed: everything up to the first season the save knows about.
function pastForOld() { let y0 = L.year; for (const x of [...L.hist, ...L.legacy]) if (x.y) y0 = Math.min(y0, x.y); for (const p of Object.values(L.pl)) for (const c of p.car) if (c.y) y0 = Math.min(y0, c.y); pastCareers(y0); }

// ---- Washington's quarterback ----
const isWash = tid => T(tid)?.city === 'Washington';
function sachin(p) { p.fn = 'Sachin'; p.ln = 'Srinivasan'; p.sach = 1; return p; }
// A save that starts after a simmed season: he may have been traded or let go in it, so he is put back in charge.
function sachinHome() {
  const w = L.teams.find(t => isWash(t.id)); if (!w) return; let q = Object.values(L.pl).find(p => p.sach); const cur = roster(w.id).filter(p => p.pos === 'QB' && p !== q).sort((a, b) => a.res - b.res || raw(b) - raw(a))[0];
  if (!q) { if (cur) { q = sachin(cur); } else { q = sachin(makePlayer('QB', 4.1, 27, 4.3)); q.tid = -1; L.pl[q.id] = q; addPast(q, L.year + 1); } }
  if (q.tid !== w.id) { const at = q.tid, con = q.con; q.tid = w.id; q.con = cur?.con || { sal: Math.round(market(q) * 10) / 10, yrs: 3 }; q.res = false; if (cur) { if (at >= 0) { cur.tid = at; cur.con = con; cur.res = false; } else release(cur); } }
  else if (q.res) { q.res = false; if (cur && !cur.res) cur.res = true; }
  q.con.yrs = Math.max(2, q.con.yrs); q.lastTid = w.id; delete q.inj; delete q.susp;
}
