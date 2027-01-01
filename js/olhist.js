// Online league history (4.4.0): champions, records and head-to-head. It is written down as each game is booked, so nothing is lost when
// old box scores are dropped (only the last 4 weeks are kept, see js/polish.js). L.olh:
//   ch: champions [{y, tid, team, by, vs, vsby, sc}]   mt: a manager's games {name: [w, l, t, titles]}   vm: manager against manager {'a|b': [a wins, b wins, ties]}
//   g:  best single game of each kind {k: {v, n, t, y, w}}   s: best season {k: {v, n, t, y}}
// A booked game remembers who managed its two teams (g.by), so a score the commissioner corrects can move the result on every device.
const olhBest = (set, k, v, row) => { if (v && v > (set[k]?.v || 0)) set[k] = { v, ...row }; };
const olhSeason = (set, p) => { for (const [k] of RECK) if (!recSkip(p, k)) olhBest(set, k, p.st?.[k], { n: full(p), t: T(p.tid)?.ab || 'FA', y: L.year }); };
function olhData() { // a league from before: this season's bests are still on the players, everything else starts now
  if (L.olh) return L.olh; const h = L.olh = { ch: [], mt: {}, vm: {}, g: {}, s: {} }; for (const p of Object.values(L.pl)) olhSeason(h.s, p); return h;
}
function olhResult(g, d) { // add (1) or take back (-1) a game's result for the people who played it
  const h = olhData(), [a, b] = g.by || [], r = g.hs === g.as ? 2 : g.hs > g.as ? 0 : 1; // names at home and away
  const put = (row, i) => { row[i] = Math.max(0, row[i] + d); };
  for (const [i, n] of [a, b].entries()) if (n) put(h.mt[n] ||= [0, 0, 0, 0], r === 2 ? 2 : r === i ? 0 : 1);
  if (a && b && a !== b) { const flip = a > b, key = flip ? b + '|' + a : a + '|' + b; put(h.vm[key] ||= [0, 0, 0], r === 2 ? 2 : flip ? 1 - r : r); }
}
function olhBook(g, G) {
  const h = olhData(), names = [g.h, g.a].map(t => (OL.info?.people.find(p => p.tid === t)?.name || '').replace(/\|/g, '')); g.by = names; olhResult(g, 1);
  for (const id in G.box) {
    const p = P(id); if (!p) continue; const b = G.box[id], opp = p.tid === g.h ? g.a : g.h;
    for (const [k] of RECK) if (!recSkip(p, k)) olhBest(h.g, k, b[k], { n: full(p), t: T(p.tid)?.ab || 'FA', y: L.year, w: weekLabel(), o: T(opp).ab });
    olhSeason(h.s, p);
  }
  for (const [t, v, o] of [[g.h, g.hs, g.a], [g.a, g.as, g.h]]) olhBest(h.g, 'pts', v, { n: tname(t), t: T(t).ab, y: L.year, w: weekLabel(), o: T(o).ab });
  if (L.phase === 'post' && L.round === 3 && g.hs !== g.as) {
    const w = g.hs > g.as ? 0 : 1, tid = [g.h, g.a][w]; h.ch = h.ch.filter(c => c.y !== L.year);
    h.ch.unshift({ y: L.year, tid, team: tname(tid), by: names[w], vs: tname([g.h, g.a][1 - w]), vsby: names[1 - w], sc: `${Math.max(g.hs, g.as)}-${Math.min(g.hs, g.as)}` }); if (names[w]) h.mt[names[w]][3]++;
  }
}
{ const old = bookResult; bookResult = function (g, G) { const fresh = g.hs === undefined, out = old(g, G); if (L.online && fresh && g.hs !== undefined) try { olhBook(g, G); } catch (e) { console.warn('League history', e.message); } return out; }; }
{ const old = cmBook; cmBook = function (g, d) { if (L.online && L.olh && g.by) olhResult(g, d); return old(g, d); }; }

// ==== the page ====
// This team against another: every season from js/world.js when it is there, else what is on this season's schedule.
function olhSeries(a, b) {
  if (typeof rvSeries === 'function') return rvSeries(a, b); const r = { w: 0, l: 0, t: 0 };
  for (const g of [...(L.sched || []), ...(L.po || [])].flatMap(w => w || [])) if (g.hs !== undefined && (g.h === a && g.a === b || g.h === b && g.a === a)) { const d = (g.h === a ? 1 : -1) * (g.hs - g.as); r[d > 0 ? 'w' : d < 0 ? 'l' : 't']++; }
  return r;
}
const olhWl = (w, l, t) => `${w}-${l}${t ? '-' + t : ''}`, olhNone = t => `<p class="v2muted">${t}</p>`;
const OLH_TABS = [['ch', 'Champions'], ['h2h', 'Head-to-head'], ['rec', 'Records']];
const OLH_BODY = {
  ch() {
    const h = L.olh, mine = h?.ch || [], old = (L.hist || []).filter(x => x.champ && !mine.some(c => c.y === x.y));
    const rows = [...mine.map(c => [c.y, polRow(`${c.y} · ${esc(c.team)}${c.by ? ` <i class="ol-who">${esc(c.by)}</i>` : ''}`, `beat ${esc(c.vs)}${c.vsby ? ` (${esc(c.vsby)})` : ''} ${c.sc}`)]), ...old.map(x => [x.y, polRow(`${x.y} · ${esc(x.champ)}`, '')])].sort((a, b) => b[0] - a[0]);
    const men = Object.entries(h?.mt || {}).sort((a, b) => b[1][3] - a[1][3] || b[1][0] - a[1][0]);
    return polPanel('Champions', rows.map(r => r[1]).join('') || olhNone('No champion yet. The first one is crowned at the end of this season.'))
      + polPanel('Managers, all games', men.map(([n, [w, l, t, c]]) => polRow(esc(n), `${olhWl(w, l, t)}${c ? ` · ${c} title${c > 1 ? 's' : ''}` : ''}`)).join('') || olhNone('Counted from the next game on.'));
  },
  h2h() {
    const u = olUI(), a = u.hteam ?? OL.tid, vm = Object.entries(L.olh?.vm || {});
    const teams = L.teams.map(t => [t.id, olhSeries(a, t.id)]).filter(([id, r]) => id !== a && r && r.w + r.l + r.t).sort((x, y) => (y[1].w + y[1].l + y[1].t) - (x[1].w + x[1].l + x[1].t));
    return polPanel('Manager against manager', vm.map(([k, [x, y, t]]) => { const [m, n] = k.split('|'); return polRow(`${esc(m)} vs ${esc(n)}`, x === y ? `Even, ${olhWl(x, y, t)}` : `${esc(x > y ? m : n)} leads ${olhWl(Math.max(x, y), Math.min(x, y), t)}`); }).join('') || olhNone('Shows up once two managers have played each other.'))
      + polPanel('Team against team', `<div class="fd-tools"><select id="olh-team" aria-label="Team">${L.teams.map(t => `<option value="${t.id}" ${t.id === a ? 'selected' : ''}>${esc(tname(t.id))}</option>`).join('')}</select></div>` + (teams.map(([id, r]) => polRow(esc(tname(id)) + (OL.who(id) ? ` <i class="ol-who">${ohName(id)}</i>` : ''), olhWl(r.w, r.l, r.t))).join('') || olhNone('No games yet.')));
  },
  rec() {
    const h = L.olh || { g: {}, s: {} }, list = (set, kinds, when) => kinds.filter(([k]) => set[k]).map(([k, n]) => { const r = set[k]; return polRow(`${n}: <b>${r.v}</b>`, `${esc(r.n)}${k === 'pts' ? '' : ', ' + esc(r.t)} · ${r.y}${when ? ` ${esc(String(r.w || '').toLowerCase())} against ${esc(r.o)}` : ''}`); }).join('') || olhNone('Counted from the next game on.');
    return polPanel('Best single game', list(h.g, [['pts', 'Points by a team'], ...RECK], 1)) + polPanel('Best season', list(h.s, RECK, 0));
  },
};
olBodies.hist = () => { const u = olUI(), k = OLH_BODY[u.htab] ? u.htab : 'ch'; return polTabs(OLH_TABS, k, 'olhtab') + OLH_BODY[k](); };
OL_TABS.push(['hist', 'Record book']); OH_ORDER.splice(OH_ORDER.indexOf('chat'), 0, 'hist'); OH_MORE.push('hist'); OC_ICON.hist = 'crown';
ACT.olhtab = k => { olUI().htab = k; olDraw(1); };
document.addEventListener('change', e => { if (e.target.id === 'olh-team' && OL.open()) { olUI().hteam = +e.target.value; olDraw(); } });
