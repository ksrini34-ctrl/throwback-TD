// Injured reserve: on the roster and under contract, but not one of the 24 and not one of the 5 reserves, until free agency opens after the
// season. p.ir is that season. The real players below are out for all of it (irYear). Whoever a team puts there itself (js/ir.js) has p.irg as
// well, the games he still has to sit out, and stays there until the team brings him back, also when he is healthy.
const onIR = p => !!p.ir && p.ir === L.year && (!!p.inj || p.irg !== undefined) && !(L.phase === 'off' && STAGES.indexOf(L.stage) >= STAGES.indexOf('fa1'));
const benchN = tid => roster(tid).filter(p => p.res && !onIR(p)).length, irN = tid => roster(tid).filter(onIR).length;
const irYear = p => onIR(p) && p.irg === undefined;
const outT = p => irYear(p) ? 'Out for year' : onIR(p) ? 'On IR' : `Out ${p.inj.w}w`, outW = p => irYear(p) ? 'out for the year' : wks(p.inj.w), irNote = tid => irN(tid) ? `, ${irN(tid)} of ${IR_MAX} on IR` : '';
{ const old = healWeek; healWeek = function (p) { if (irYear(p) && p.inj.w < 3) p.inj.w = 3; return old(p); }; }

// The real ones: NFL_OUT holds everybody who ended up on a season-ending list in 2026 and is good enough to matter.
function nflOutAdd(fresh) {
  if (!L.realRoster || L.college || L.year !== 2026 || L.phase === 'off' || L.fan || L.fd || L.nflOut) return; L.nflOut = 1;
  const have = new Set(Object.values(L.pl).map(p => p.nflRef)), by = {}; for (const x of NFL_OUT) if (!have.has(x.bio.i)) (by[x.bio.team] ||= []).push(x);
  TEAM_SETS.nfl.forEach((d, tid) => {
    const a = by[d[2]] || [], pay = x => x.con ? Math.max(.01, Math.round(x.con[0] * 185 / 301.2 / 10000) / 100) : .7, all = sum(a, pay); if (!a.length || !L.teams[tid]) return;
    const f = fresh ? 1 : clamp(capRoom(tid) * .5 / all, 0, 1); // a league that is under way: nobody goes over the cap, and half of the room stays
    for (const { bio: b, con, inj } of a) {
      const [pos, spot] = nfl250Role(b), p = makePlayer(pos, nfl250Grade(b), b.age, undefined, spot); p.tid = tid; L.pl[p.id] = p; nflApply(p, b, nfl250Chart(b)); p.nflStatus = 'Injured reserve'; p.nflRank = 9; p.res = true; p.cond = 100;
      p.con = { sal: Math.max(.01, Math.floor(pay({ con }) * f * 100) / 100), yrs: con ? Math.max(1, con[1] - 2025) : 1 }; p.ttNFLContract = con ? { cap: con[0], expires: con[1], source: 'Average salary, Over The Cap via nflverse' } : { source: 'Unverified estimate' };
      p.ir = L.year; p.inj = { n: /ill/.test(inj) ? 'season-ending illness' : `season-ending ${inj ? inj + ' ' : ''}injury`, w: 24, t: 10, r: 1, fresh: 1 };
      const same = roster(tid).find(q => q !== p && q.num === p.num); // two men with one number: the lesser one takes another
      if (same) { const q = raw(same) < raw(p) && !same.career && !inMe(same) ? same : p, used = new Set(roster(tid).map(x => x.num)); let n = 0; while (used.has(q.num) && n++ < 90) q.num = n > 60 ? n - 60 : jersey(q.pos); }
    }
  });
}
// The real depth charts are from the last week of the season, so a star who was hurt that week sat behind his backup in a healthy league too.
// A reserve who is clearly better than a starter at the same spot starts. Whoever is hurt today is moved back when the injuries come in.
function nflBestStart() {
  for (const t of L.teams) for (const pos of POS) for (let n = 0; n < LIMIT[pos]; n++) {
    const a = roster(t.id).filter(p => p.pos === pos && !p.ir && !tt305Fullback(p)), up = a.filter(p => p.res && healthy(p)).sort((x, y) => raw(y) - raw(x)).map(p => [p, a.filter(q => !q.res && (pos !== 'DL' && pos !== 'DB' || q.spot === p.spot)).sort((x, y) => raw(x) - raw(y))[0]]).find(([p, q]) => q && raw(p) > raw(q) + .4); if (!up) break;
    const [p, q] = up; p.res = false; q.res = true; const k = q.nflRank, lane = q.nflLane; q.nflRank = Math.max(2, p.nflRank || 2); p.nflRank = Math.min(k || 1, 1); if (pos !== 'DL' && pos !== 'DB') { q.nflLane = p.nflLane; p.nflLane = lane; } else if (p.spot === 'IDL' || p.spot === 'EDGE') p.nflLane = lane;
  }
}
{ const old = release; release = function (p) { const r = old(p); if (p.ir && p.inj) p.res = false; return r; }; }
{ const old = signTo; signTo = function (p, ...a) { const r = old(p, ...a); if (onIR(p)) p.res = true; return r; }; }

// Real backups are far behind real starters, so the men nobody has signed are behind the backups. Free agents in a real league are 60 to 70.
const realPool = () => !!L?.realRoster && !L.college && !!L.lvl, poolLow = () => realPool() ? .5 : 1.2;
function nflPoolDown() { // once, when a league gets these ratings: the made-up free agents come down with the real players
  if (!L.realRoster || L.college || L.lvl) return; L.lvl = 1;
  for (const p of faPool()) if (p.nflRef === undefined && !p.um && !p.career) { const v = clamp(.75 + (raw(p) - 1.35) * .5, .55, 1.6); if (v < raw(p)) { const d = raw(p) - v; setSkill(p, v); p.pot = clamp((p.pot || v) - d, raw(p), 5); } }
  L.lvl = Math.round(avg(Object.values(L.pl).filter(p => p.tid >= 0 && !p.career), raw) * 1000) / 1000;
}
{ const old = stockPool; stockPool = function (n) { const was = new Set(Object.keys(L.pl)), r = old(n); if (realPool()) for (const p of Object.values(L.pl)) if (!was.has(String(p.id)) && p.tid === -1) { setSkill(p, clamp(gauss(.95, .25), .6, 1.6)); p.pot = raw(p); } return r; }; }
// The gap has to last. Draft classes in a real league have weaker late picks, and once a year the league gives back what it has climbed past its
// starting level. The best players lose nothing, the end of the bench the most, and your own players lose no more than anybody else's.
const classDown = () => L.cls.forEach((id, i) => { const p = P(id), d = .75 * Math.pow(i / L.cls.length, .6), r = raw(p), v = Math.max(.6, r - d); setSkill(p, v); p.pot = clamp(p.pot - d * .8, raw(p), 5); });
{ const old = makeClass; makeClass = function () {
  old(); if (!realPool()) return; if (L.mode !== 'player' && !L.qbPast) classDown(); // My Career has rookies of its own (setRookies)
  if (L.phase !== 'pre' || !L.hist.length) return;
  const a = Object.values(L.pl).filter(p => p.tid >= 0 && !p.career), up = avg(a, raw) - L.lvl - .03; if (up <= 0) return;
  for (const p of a) if (p.exp > 0) { const cut = Math.min(.2, up) * clamp((4.3 - raw(p)) / 1.6, 0, 1.3), r = raw(p); if (cut < .01) continue; setSkill(p, Math.max(.5, r - cut)); p.pot = clamp(p.pot - cut, raw(p), 5); }
}; }
