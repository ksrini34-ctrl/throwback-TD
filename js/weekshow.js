// The weekly highlights show: after a week, a short recap of the upsets, the best players and the playoff race. NFL and college, not online.
// L.wk collects the week while its games are booked, L.show is the finished recap of the last week. The show can be skipped and switched
// off, never opens in the middle of a longer sim, and the last one stays under League.

const WS = { off: () => !L || L.online || typeof R23 !== 'undefined' && R23.ex, key: () => [L.year, L.phase, L.week, L.round, L.college?.stage || ''].join(':'), segs: [['up', 'Upsets'], ['best', 'Best players'], ['race', 'Playoff race']], gap: 1.1 };
const wsNum = n => n + sfx(n), wsCopy = f => f && f.map(x => Array.isArray(x) ? [...x] : x);

// Who would be in the playoffs today. NFL: seven ids for each conference. College: twelve ids, picked the way the real field is.
function wsField() {
  if (!L.college) return L.phase === 'post' ? wsCopy(L.seeds) : slOn() ? [0, 1].map(c => standings(c).seeds.slice(0, 7).map(t => t.id)) : null;
  const c = L.college; if (c.seeds.length) return [...c.seeds]; if (!slOn()) return null;
  const all = collegeRank(), first = C260_CONF.slice(0, -1).map((_, i) => collegeConfRank(i)[0]).filter(Boolean), must = first.filter(t => [1, 2, 3, 8].includes(t.conf)), small = all.find(t => [0, 4, 5, 6, 7, 9].includes(t.conf)); if (small) must.push(small);
  const nd = all.slice(0, 12).find(t => t.ab === 'ND'); if (nd) must.push(nd); return collegeRank([...must, ...all.filter(t => !must.includes(t)).slice(0, 12 - must.length)]).map(t => t.id);
}
// How strong every team looked before the week's first game: the order of the power rankings, in the NFL also the number behind it.
function wsOpen() {
  const k = WS.key(); if (L.wk?.k === k) return L.wk; const a = L.college ? collegeRank() : power(), v = L.college ? 0 : L.teams.map(t => r2(teamRate(t.id) * 1.4 + winPct(t) * 2.4 + (t.pf - t.pa) / Math.max(1, t.w + t.l + t.t) * .07));
  return L.wk = { k, r: a.map(t => t.id), v, f: wsField(), g: [], s: {} };
}
function wsMan(G, id, won) {
  const p = P(+id), b = G.box[id]; if (!p || p.rand || !(p.tid >= 0)) return null; const side = p.tid === G.h ? 0 : 1; if (p.tid !== [G.h, G.a][side]) return null;
  return { id: p.id, n: full(p), t: p.tid, o: side ? G.h : G.a, pos: p.pos, l: dayLine(p.pos, b), s: gameScore(p.pos, b), i: impact(p, b) + (won === side ? 3 : 0), y: L.college ? p.cy === 1 : p.exp === 0 };
}
function wsBook(w, g, G) { // one game is over
  w.g.push([g.h, g.a, g.hs, g.as, g.ot ? 1 : 0]); const won = g.hs > g.as ? 0 : g.as > g.hs ? 1 : -1, put = (k, m, x = m.i) => { if (!w.s[k] || x > w.s[k].x) w.s[k] = { ...m, x }; }, qb = L.career?.pid ?? L.collegeCareer?.pid;
  for (const id of Object.keys(G.box)) {
    const m = wsMan(G, id, won); if (!m) continue; const off = ['QB', 'RB', 'WR', 'TE'].includes(m.pos), def = DEF_POS.includes(m.pos); if (!off && !def) continue;
    put(off ? 'o' : 'd', m); if (m.y) put('r', m, m.i * (def ? 1.3 : 1)); if (m.t === me() && (qb === undefined || L.mode === 'coach' || m.id === qb)) put('m', m, m.i * (def ? 1.3 : 1));
  }
}
function wsUpset(w, [h, a, x, y]) { // how big a surprise it was, 0 when it was none
  if (x === y) return 0; const win = x > y ? h : a, lose = x > y ? a : h, i = w.r.indexOf(win), j = w.r.indexOf(lose); if (i <= j) return 0;
  if (L.college) return j < 40 && i - j >= 15 ? Math.log2((i + 1) / (j + 1)) + (40 - j) / 40 : 0;
  const d = w.v[lose] - w.v[win] + (win === a ? .25 : 0); return d >= WS.gap && i - j >= 8 ? d : 0;
}
function wsDone(w, label) { // the week is over
  const up = w.g.map(g => [g, wsUpset(w, g)]).filter(x => x[1]).sort((a, b) => b[1] - a[1]).slice(0, 3).map(x => x[0]), rank = id => w.r.indexOf(id), mine = g => g[0] === me() || g[1] === me();
  const near = [...w.g].sort((a, b) => Math.abs(a[2] - a[3]) + (rank(a[0]) + rank(a[1])) / 20 - Math.abs(b[2] - b[3]) - (rank(b[0]) + rank(b[1])) / 20)[0], add = g => [...g, rank(g[0]) + 1, rank(g[1]) + 1];
  const list = [...w.g].sort((a, b) => mine(b) - mine(a) || Math.min(rank(a[0]), rank(a[1])) - Math.min(rank(b[0]), rank(b[1]))).slice(0, 20); for (const k in w.s) { delete w.s[k].x; delete w.s[k].i; }
  L.show = { y: L.year, w: label, up: up.map(add), near: near && add(near), g: list, s: w.s, b: w.f, f: wsField(), n: typeof POL !== 'undefined' && POL.batch ? 0 : 1 };
}
function wsWeek(go) { // around the step that ends a week
  const off = WS.off(), k = off ? '' : WS.key(), label = weekLabel(), year = L?.year, out = go(); if (off || !L) return out; const w = L.wk?.k === k ? L.wk : null; // on a bye week the games are only booked in here
  if (L.phase === 'off' || L.year !== year) { delete L.wk; delete L.show; } else if (w?.g.length && WS.key() !== k) { try { wsDone(w, label); } catch (e) { console.error(e); delete L.show; } delete L.wk; } return out;
}
{ const old = bookResult; bookResult = function (g, G) { const w = !WS.off() && g.h < 32 && g.a < 32 && L.phase !== 'off' ? wsOpen() : null, out = old(g, G); if (w) wsBook(w, g, G); return out; }; }
{ const old = collegeBook; collegeBook = function (g, G) { const w = WS.off() ? null : wsOpen(), out = old(g, G); if (w) wsBook(w, g, G); return out; }; }
{ const old = finishWeek; finishWeek = function (...a) { return wsWeek(() => old(...a)); }; }
{ const old = collegeNextStage; collegeNextStage = function (...a) { return wsWeek(() => old(...a)); }; }

// ---- the pages ----
const wsRanked = (id, n) => L.college ? n <= 25 ? `No. ${n}` : 'Unranked' : `${wsNum(n)} in the power rankings`;
function wsGame([h, a, x, y, ot, rh, ra], big) { // the winner on the left
  const f = x >= y, w = T(f ? h : a), l = T(f ? a : h), rw = f ? rh : ra, rl = f ? ra : rh, side = (t, r) => `<div class="wsteam ${t.id === me() ? 'wsown' : ''}">${helmet(t, big ? 96 : 52)}<span><b>${slName(t)}</b><small>${wsRanked(t.id, r)}</small></span></div>`;
  return `<div class="wsgame ${big ? 'wsbig' : ''}" style="--tc:${w.c1};--oc:${l.c1}">${side(w, rw)}<div class="wssc"><strong>${Math.max(x, y)}-${Math.min(x, y)}</strong>${ot ? '<small>Overtime</small>' : ''}</div>${side(l, rl)}</div>`;
}
function wsUps(S) {
  const near = S.near && !S.up.some(g => g[0] === S.near[0] && g[1] === S.near[1]) ? S.near : null;
  if (S.up.length) return `<h3>${S.up.length > 1 ? 'The biggest upsets' : 'The biggest upset'}</h3>${S.up.map((g, i) => wsGame(g, !i)).join('')}${S.up.length < 3 && near ? `<h3>Game of the week</h3>${wsGame(near)}` : ''}`;
  return `<h3>No big upsets</h3><p class="wsnote">The favorites took care of business. This was the best game.</p>${S.near ? wsGame(S.near, 1) : ''}`;
}
function wsBest(S) {
  const seen = new Set(), card = (k, title) => { const m = S.s[k]; if (!m || seen.has(m.id)) return ''; seen.add(m.id); const p = P(m.id), t = T(m.t), you = (L.career?.pid ?? L.collegeCareer?.pid) === m.id && L.mode !== 'coach'; return `<li class="wsman ${m.t === me() ? 'wsown' : ''}" style="--tc:${t.c1}">${p ? face(p) : helmet(t, 60)}<div><small>${you && k === 'm' ? 'Your game' : title}: ${m.pos}, ${esc(tname(m.t))}, against ${esc(theT(m.o))}</small><b>${esc(m.n)}</b><em>${esc(m.l)}</em></div><strong>${m.s === 10 ? 10 : m.s.toFixed(1)}<small>of 10</small></strong></li>`; };
  return `<h3>Players of the week</h3><ol class="wsmen">${card('o', 'On offense')}${card('d', 'On defense')}${card('r', L.college ? 'Best freshman' : 'Best rookie')}${card('m', 'Best on your team')}</ol>`;
}
function wsSeeds(ids, was, no = 0) {
  return `<ol class="wsseeds" start="${no + 1}">${ids.map((id, i) => { const t = T(id), j = was ? was.indexOf(id) : -2, d = j - i - no, mark = j === -1 ? '<i class="wsup">New</i>' : j >= 0 && d ? `<i class="${d > 0 ? 'wsup' : 'wsdn'}" aria-label="${d > 0 ? 'Up' : 'Down'} ${Math.abs(d)}">${d > 0 ? '▲' : '▼'}${Math.abs(d)}</i>` : '<i></i>'; return `<li class="${id === me() ? 'wsown' : ''}" style="--tc:${t.c1}"><em>${i + no + 1}</em>${helmet(t, 32)}<b>${slName(t)}</b>${mark}<strong>${recStr(t)}</strong></li>`; }).join('')}</ol>`;
}
const wsNames = ids => esc(andList(ids.map(id => L.college ? T(id).city : tname(id))));
function wsWay(S) { // where you stand
  const t = T(me()), us = runsTeam() ? 'You are' : 'Your team is';
  if (L.college) { const n = S.f.indexOf(me()) + 1, r = collegeRank().indexOf(t) + 1; return n ? `${us} in the field as the No. ${n} seed.` : `${us} ranked ${wsNum(r)}, outside the field.`; }
  const a = standings(t.conf).seeds, i = a.indexOf(t), back = i > 6 ? slBack(a[6], t) : ''; return i < 7 ? `${us} in, as the No. ${i + 1} seed in the ${esc(CONFS[t.conf])}.` : `${us} ${wsNum(i + 1)} in the ${esc(CONFS[t.conf])}, ${back === '-' ? 'level on record with' : back + (back === '1' ? ' game' : ' games') + ' behind'} the last playoff spot.`;
}
function wsRace(S) {
  const started = L.college ? !['regular', 'conference', 'bowl'].includes(L.college.stage) : L.phase === 'post' && L.round > 0;
  if (started) { // the games that are left
    const g = L.bracket || [], alive = g.some(x => x.h === me() || x.a === me()), rest = !L.college && L.alive?.flat().includes(me()); return `<h3>Next: ${esc(weekLabel())}</h3><p class="wsnote">${alive || rest ? 'You are still in it.' : 'Your season is over, and these teams play on.'}</p><div class="wsnext">${g.map(x => `<div class="wsgame" style="--tc:${T(x.a).c1};--oc:${T(x.h).c1}">${[x.a, x.h].map((id, i) => `<div class="wsteam ${id === me() ? 'wsown' : ''}">${helmet(T(id), 46)}<span><b>${slName(T(id))}</b><small>${recStr(T(id))}</small></span></div>`).join('<div class="wssc"><strong>at</strong></div>')}</div>`).join('')}</div>`;
  }
  if (!S.f) return '<h3>Playoff race</h3><p class="wsnote">It opens after the first games.</p>';
  const set = L.college ? L.college.seeds.length : L.phase === 'post', head = set ? 'The field is set' : 'If the season ended today';
  if (L.college) { const out = S.b ? S.b.filter(id => !S.f.includes(id)) : []; return `<h3>${head}</h3><p class="wsnote">${wsWay(S)}${out.length ? ` Out this week: ${wsNames(out)}.` : ''}</p><div class="wsconfs">${wsSeeds(S.f.slice(0, 6), S.b)}${wsSeeds(S.f.slice(6), S.b, 6)}</div>`; }
  return `<h3>${head}</h3><p class="wsnote">${wsWay(S)}</p><div class="wsconfs">${[0, 1].map(c => { const out = S.b ? S.b[c].filter(id => !S.f[c].includes(id)) : []; return `<div><h4>${esc(CONFS[c])}</h4>${wsSeeds(S.f[c], S.b?.[c])}${out.length ? `<p class="wsnote">Out this week: ${wsNames(out)}</p>` : ''}</div>`; }).join('')}</div>`;
}
function wsBody() {
  const S = L.show, k = UI.ws || 'up', i = WS.segs.findIndex(x => x[0] === k), last = i === WS.segs.length - 1;
  return `<div class="wshow"><header><small>${esc(S.w)}, ${S.y}</small><h2>Weekly highlights</h2><nav aria-label="Parts of the show">${WS.segs.map(([x, n], j) => `<button class="plain ${x === k ? 'wson' : ''}" ${x === k ? 'aria-current="step"' : ''} data-a="wsseg|${x}"><em>${j + 1}</em>${n}</button>`).join('')}</nav></header><section class="wsmain" tabindex="-1">${{ up: wsUps, best: wsBest, race: wsRace }[k](S)}</section>
<div class="wstick" tabindex="0" role="group" aria-label="Scores">${S.g.map(([h, a, x, y]) => `<span class="${h === me() || a === me() ? 'wsown' : ''}"><i class="${y > x ? 'wsw' : ''}">${esc(T(a).ab)} ${y}</i><i class="${x > y ? 'wsw' : ''}">${esc(T(h).ab)} ${x}</i></span>`).join('')}</div>
<footer>${POL.prefs.recap ? '<button class="plain wsquiet" data-a="wsoff">Stop showing this every week</button>' : ''}${last ? '' : btn('close', 'Skip')}${last ? btn('close', 'Done', 'go') : btn('wsseg|' + WS.segs[i + 1][0], 'Next: ' + WS.segs[i + 1][1].toLowerCase(), 'go')}</footer></div>`;
}
function wsShow(k = 'up') { UI.ws = k; modal(wsBody()); $('#sheet .wshow .go')?.focus({ preventScroll: true }); }
ACT.wsseg = k => { if (L?.show && WS.segs.some(x => x[0] === k)) wsShow(k); };
ACT.wsopen = () => { if (!L || L.online) return; if (!L.show) return nope('The first show comes after the next week of games.'); L.show.n = 0; wsShow(); };
ACT.wsoff = () => { polSet('recap', 0); closeModal(); toast('The show will not open by itself anymore. It stays under League, and Settings, Presentation turns it back on.'); };

// It opens once, when nothing else is waiting for an answer.
let wsTimer;
const wsFree = () => L?.show?.n && !WS.off() && POL.prefs.recap && !POL.batch && !L.auto && !L.live && !collegeBusy && !Tut.on && $('#modal').hidden && $('#game').hidden && !pendingMoment();
function wsSoon() { if (!L?.show?.n) return; clearTimeout(wsTimer); wsTimer = setTimeout(() => { if (!wsFree()) return; L.show.n = 0; wsShow(); save(); }, 0); }
{ const old = scheduleMoment; scheduleMoment = function () { old(); wsSoon(); }; }
{ const old = render; render = function (...a) { const r = old(...a); wsSoon(); return r; }; }

{ const old = c302LeagueMenu; c302LeagueMenu = function (...a) { const h = old(...a); return !L || L.online ? h : h.replace(/<\/div>$/, '<button class="c302-menu" data-a="wsopen"><strong>Weekly highlights</strong><small>Upsets, best players and the playoff race from last week</small></button></div>'); }; }
{ const old = s231Present; s231Present = function () { return old().replace('<details', polPanel('Weekly highlights show', s231Row('After each week', 'Upsets, best players and the playoff race. You can always skip it.', s231Toggle('polset|recap', POL.prefs.recap))) + '<details'); }; }
if (L) render();
