// Game day extras: "play hurt or sit" when one of your men goes down, and the report after a game you played
// (player of the game, key plays and grades). Loaded last, so it sits on top of the other changes to Game.

// ==== play hurt or sit ====
// Who gets to decide: whoever picks the lineup. In My Career your own quarterback already has his card (qbsay.js).
const hurtBoss = () => runsTeam() || L.mode === 'coach' && v2Career()?.role === 'hc';
const hurtSide = G => !G || !G.played || G.my < 0 || G.tut || LV.on || R23.ex?.local || !hurtBoss() ? -1 : G.my;
{ const old = hurtPlay; hurtPlay = function (G, r) {
  const n = G.out?.length || 0, told = G.told?.length || 0; old(G, r); const i = hurtSide(G); if (i < 0) return;
  for (const id of (G.out || []).slice(n)) { const p = P(id); if (!p?.inj || p.tid !== G.tm[i].tid || !injOf(p)?.[5] || p.inj.play || p === yourQB()) continue; (G.ask ||= []).push(id); if (G.told) G.told = G.told.filter((x, k) => k < told || !x.startsWith(nm(p) + ' is hurt')); }
}; }
const hurtNext = G => { while (G?.ask?.length) { const p = P(G.ask[0]); if (!G.over && p?.inj && !p.inj.play && hurtSide(G) >= 0) return p; G.ask.shift(); } return null; };
function hurtCard(p, go) {
  const G = Game.G, i = G.my, j = p.inj, next = G.tm[i].lu[p.pos]?.find(q => q !== p), name = j.n[0].toUpperCase() + j.n.slice(1);
  Game.hurtGo = go; F.msg = null; SND.play('miss');
  modal(`<div class="moment v2event hurtcard"><small class="moment-kicker">INJURY</small><div class="hurtman">${face(p)}<div><h2>${esc(full(p))}</h2><p>${spotOf(p)} · ${name} · about ${wks(j.w)}</p></div></div><div class="v2eventchoices"><button data-a="hurtpick|1"><b>Play hurt</b><small>He stays in, but weaker today. Another hit is much more likely and would make it worse.</small></button><button data-a="hurtpick|0"><b>Sit him</b><small>${next && !next.rand ? esc(full(next)) : 'A backup'} takes his place and the injury gets no worse.</small></button></div></div>`);
  UI.onClose = () => hurtDone(0);
}
function hurtDone(yes) {
  const G = Game.G, go = Game.hurtGo, p = G && P(G.ask?.shift()); Game.hurtGo = null; if (!go) return;
  if (p?.inj) { if (yes) { p.inj.play = 1; (G.gutted ||= []).push(p.id); subOut(G, G.my); say(G, `${nm(p)} tapes it up and stays in`); } else say(G, `${nm(p)} sits with ${/(ribs|spasms)$/.test(p.inj.n) ? '' : /^[aeiou]/.test(p.inj.n) ? 'an ' : 'a '}${p.inj.n}`); }
  go();
}
ACT.hurtpick = v => { UI.onClose = null; closeModal(); hurtDone(+v); };
for (const k of ['next', 'oppStep']) { const old = Game[k]; Game[k] = function (...a) {
  const p = !Tut.on && hurtNext(this.G); if (!p) return old.apply(this, a); clearTimeout(this.tm); this.hud(); if (k === 'next') this.panel(''); hurtCard(p, () => this[k](...a));
}; }

// ==== the report after the game ====
const PG = { next: null, last: null };
// The doctors decide again about next week for anyone who played through it.
{ const old = Game.end; Game.end = function (...a) {
  const G = this.G; for (const id of G?.gutted || []) { const p = P(id); if (p?.inj) p.inj.play = 0; } if (G) { G.gutted = []; G.ask = []; }
  PG.next = G && !G.tut && !POL.batch ? { sc: [...G.sc], log: [...G.log], mine: this.mine } : null; PG.last = null; const r = old.apply(this, a);
  // a finish with a screen of its own (exhibition, challenges) keeps it and gets a button to the report
  if (PG.next && !LV.on && L) { const x = PG.next; PG.next = null; PG.last = { ...x, B: { h: G.h, a: G.a, sc: [...G.sc], line: G.line, x: 'Final', ...boxLines(G, id => G.tm[POS.some(k => G.tm[1].lu[k].some(p => String(p.id) === String(id))) ? 1 : 0].tid) } }; const at = $('#sheet footer.v2foot') || $('#sheet .dlg .row'); at?.insertAdjacentHTML?.('beforeend', '<button class="v2btn" data-a="pgreport|back">Game report</button>'); }
  return r;
}; }
const realBox = boxCard;
boxCard = function (B, side) { const x = PG.next; if (!x || B.live || B.sc[0] !== x.sc[0] || B.sc[1] !== x.sc[1]) return realBox(B, side); PG.next = null; PG.last = { ...x, B }; UI.box = B; pgDraw(); };

const PG_LETTERS = [[9.3, 'A+'], [8.5, 'A'], [7.8, 'A-'], [7.1, 'B+'], [6.4, 'B'], [5.7, 'B-'], [5, 'C+'], [4.3, 'C'], [3.6, 'C-'], [2.6, 'D'], [-99, 'F']];
const pgMark = v => v === null ? '<b class="gmrl">-</b>' : `<b class="gmrl ${v >= 7.1 ? 'hi' : v >= 5.7 ? 'ok' : v >= 3.6 ? '' : 'lo'}">${PG_LETTERS.find(x => v >= x[0])[1]}</b>`;
// One side's units, each from 0 to 10, worked out from the game's own numbers. null: too little to judge.
function pgUnits(B, i) {
  const men = tid => Object.keys(B.box).filter(id => B.ps[id]?.[2] === tid).map(id => B.box[id]), tids = [B.h, B.a];
  const total = (k, f) => men(tids[k]).reduce((s, x) => s + (x[f] || 0), 0), score = v => clamp(v, 0, 10);
  const pass = k => { const pa = total(k, 'pa'); return pa < 5 ? null : score((passerRate({ pa, pc: total(k, 'pc'), py: total(k, 'py'), ptd: total(k, 'ptd'), pin: total(k, 'pin') }) - 45) / 9 + 2); };
  const run = k => { const ra = total(k, 'ra'); return ra < 6 ? null : score((total(k, 'ry') / ra - 2) * 2.1 + 2.5); };
  const guard = k => { const n = total(k, 'pa') + (B.tot?.[k]?.sk || 0); return n < 8 ? null : score(9.5 - (B.tot?.[k]?.sk || 0) / n * 55); };
  const o = 1 - i, flip = v => v === null ? null : score(11.5 - v), to = (B.tot?.[o]?.to || 0) - (B.tot?.[i]?.to || 0), kicks = total(i, 'fga') + total(i, 'pn');
  return [['Passing', pass(i)], ['Running', run(i)], ['Pass protection', guard(i)], ['Pass rush', flip(guard(o))], ['Run defense', flip(run(o))], ['Coverage', flip(pass(o))],
    ['Ball security', score(6 + to * 1.6)], ['Kicking', kicks ? score(6 + total(i, 'fgm') - (total(i, 'fga') - total(i, 'fgm')) * 2.5 + total(i, 'p20') * .7) : null]];
}
// The plays that decided it: lead changes, late scores, turnovers, fourth down stops and long gains.
function pgPlays(log) {
  let was = [0, 0];
  const all = log.map((l, n) => {
    const sc = l.sc || was, pts = sc[0] + sc[1] - was[0] - was[1], lead = s => Math.sign(s[0] - s[1]), flips = pts > 0 && lead(sc) !== lead(was), yd = +(l.x.match(/ for (\d+)/)?.[1] || 0), late = l.q >= 4; was = sc;
    let v = 0; if (pts >= 3) v += 3 + (flips ? 3 : 0) + (late ? 2 : 0); if (/intercept|picked off|strips|fumbles/.test(l.x)) v += 4 + (late ? 2 : 0); if (/Turnover on downs|Goal line stand|Safety/.test(l.x)) v += 3.5 + (late ? 2 : 0); if (yd >= 20) v += 1 + yd / 20; if (/sacks /.test(l.x)) v += 1 + (late ? 1 : 0);
    return { ...l, sc, v, n };
  });
  return all.filter(l => l.v >= 2).sort((a, b) => b.v - a.v).slice(0, 6).sort((a, b) => a.n - b.n);
}
function pgDraw() {
  const R = PG.last; if (!R) return; const B = R.B, every = Object.keys(B.box).filter(i => B.ps[i]).map(i => ({ id: i, n: B.ps[i][0], pos: B.ps[i][1], tid: B.ps[i][2], s: B.box[i], v: gameScore(B.ps[i][1], B.box[i]) }));
  const win = B.sc[0] === B.sc[1] ? null : B.sc[0] > B.sc[1] ? B.h : B.a, star = every.filter(x => (win === null || x.tid === win) && x.pos !== 'OT' && x.pos !== 'IOL').sort((a, b) => b.v - a.v || Math.abs(impact({ pos: b.pos }, b.s)) - Math.abs(impact({ pos: a.pos }, a.s)))[0];
  const me0 = R.mine === 1 ? 1 : 0, sides = [me0, 1 - me0], team = k => T(k ? B.a : B.h), ot = B.line.some(l => l[4] !== undefined);
  const score = [1, 0].map(k => `<div class="${B.sc[k] > B.sc[1 - k] ? 'won' : ''}" style="--tc:${team(k).c1}">${helmet(team(k), 54)}<span>${esc(team(k).name)}</span><b>${B.sc[k]}</b></div>`).join('');
  const p = star && P(star.id), potg = star ? `<section class="gmrstar" style="--tc:${T(star.tid).c1}">${p ? face(p) : ''}<div><small>Player of the game</small><h3>${esc(star.n)} <i>${spotOf({ pos: star.pos, spot: p?.spot })} · ${esc(T(star.tid).ab)}</i></h3><p>${boxLine(star.pos, { ...star.s, kr: 0, kry: 0 })}</p></div>${pgMark(star.v)}</section>` : '';
  const plays = pgPlays(R.log).map(l => `<li><small>${l.q > 4 ? 'OT' : 'Q' + l.q} ${clockStr(l)}</small><span>${esc(l.x)}</span><b>${l.sc[1]}-${l.sc[0]}</b></li>`).join('') || '<li><span>A quiet one. Nothing broke it open.</span></li>';
  const u = sides.map(k => pgUnits(B, k)), overall = a => { const v = a.map(x => x[1]).filter(x => x !== null); return v.length ? sum(v, x => x) / v.length : null; };
  const grades = `<div class="gmrgr"><span></span>${sides.map(k => `<em>${esc(team(k).ab)}</em>`).join('')}<span><strong>Overall</strong></span>${u.map(a => pgMark(overall(a))).join('')}${u[0].map((x, n) => `<span>${x[0]}</span>${pgMark(x[1])}${pgMark(u[1][n][1])}`).join('')}</div>`;
  const mine = team(me0), men = every.filter(x => x.tid === (me0 ? B.a : B.h) && (x.pos !== 'K' || x.s.fga)).sort((a, b) => b.v - a.v);
  const line = x => `<div class="gmrman">${pgMark(x.v)}<span>${esc(x.n)} <i>${spotOf({ pos: x.pos, spot: P(x.id)?.spot })}</i><small>${boxLine(x.pos, { ...x.s, kr: 0, kry: 0 })}</small></span></div>`;
  const best = men.slice(0, 5), worst = men.slice(5).slice(-3).reverse();
  const done = R.back ? btn('pgback', 'Back', 'go') : B.tournament ? btn('v3tourReturn', 'Back to bracket', 'go') : B.online ? btn('close', 'Continue', 'go') : B.exhibition ? btn('r23exagain', 'Play another', 'go') + btn('r23exexit', 'Main menu') : btn('close', 'Continue', 'go');
  modal(`<div class="gmrr"><div class="gmrh"><small>${esc(R.back ? 'Final' : B.x)}${ot ? ' · Overtime' : ''}</small><h2>Game report</h2></div><div class="gmrsc">${score}</div>${potg}<div class="gmrcols"><section><h3>Key plays</h3><ol class="gmrplays">${plays}</ol></section><section><h3>Team grades</h3>${grades}</section><section><h3>Best for ${esc(mine.name)}</h3>${best.map(line).join('')}</section>${worst.length ? `<section><h3>Rough day</h3>${worst.map(line).join('')}</section>` : ''}</div><div class="row end">${btn('pgbox', 'Box score')}${done}</div></div>`);
}
ACT.pgreport = back => { const R = PG.last; if (!R) return; if (back) { const was = [...$('#sheet').childNodes], on = UI.onClose; PG.back = { was, on }; R.back = 1; UI.onClose = null; } pgDraw(); };
ACT.pgback = () => { const b = PG.back; if (!b) return closeModal(); PG.back = null; if (PG.last) PG.last.back = 0; $('#sheet').replaceChildren(...b.was); UI.onClose = b.on; };
// The box score opened from the report keeps whatever the report's own button would have done.
ACT.pgbox = () => { const R = PG.last; if (!R) return; if (R.back) { realBox({ ...R.B, live: 1 }, 2); const x = $('#sheet .dlg [data-a=close]'); if (x) x.dataset.a = 'pgreport'; return; } realBox(R.B, 2); };
