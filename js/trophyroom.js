// The trophy room on the home screen: championships, titles and awards of every career on this device, exhibition stars and achievements on one page.
// Everything comes from what the careers already remember, so trophies won before this page existed are in it. Loads before home.js.
// What a save holds is read once and kept in its own small storage key. That makes the page quick, and keeps the trophies of a career that was deleted.

const TRM = { key: 'td33-trophies', v: 1, busy: 0, open: '', ach: '' };
const trmBook = () => { try { const b = JSON.parse(localStorage.getItem(TRM.key)); return b?.v === TRM.v && b.c && typeof b.c === 'object' ? b.c : {}; } catch (e) { return {}; } };
const trmKeep = c => { const old = Object.keys(c).filter(k => c[k].gone).sort((a, b) => c[b].at - c[a].at).slice(30); for (const k of old) delete c[k]; try { localStorage.setItem(TRM.key, JSON.stringify({ v: TRM.v, c })); } catch (e) {} };
const trmSig = s => s.length + ':' + s.slice(5, 13);

// ---- reading one career ----
// s: 0 championship, 1 other title, 2 award. k: what it is, y: the year, t: the team (a place in e.t), d: who won it, c: how many at once.
function trmRead(d) {
  const was = L, x = d.L, out = { t: [], i: [] }, seen = {};
  const team = t => { const o = [t.city === t.name ? t.city : tname(t), t.c1, t.c2], id = o.join(); if (seen[id] === undefined) { seen[id] = out.t.length; out.t.push(o); } return seen[id]; };
  const put = (s, k, art, y, t, d, c) => out.i.push({ s, k, art, y, t: team(t), ...(d ? { d } : {}), ...(c > 1 ? { c } : {}) });
  const own = (y, aw, t) => { for (const a of aw || []) { const n = String(a).replace(/^\d{4} /, ''), w = awardOf(n); put(2, w.n, AWARDS.includes(w) ? w.art : /heisman/i.test(n) ? 'mvp' : 'man', y, t); } };
  const college = h => { for (const g of h || []) { const t = C260_TEAMS.find(t => t.city === g.school) || { city: g.school || 'College', name: g.school || 'College', c1: '#345942', c2: '#e4c47f' }; if (g.title) put(0, 'College championship', 'ring', g.y, t); own(g.y, g.aw, t); } };
  try {
    L = x;
    if (x.college) {
      const mine = T(x.me), solo = x.collegeCareer;
      for (const h of x.college.history || []) {
        if (h.champion === x.me && !solo) put(0, 'College championship', 'ring', h.year, mine); if (h.bowl) put(1, 'Bowl win', 'cup', h.year, mine); if (h.conference) put(1, 'College conference title', 'flag', h.year, mine);
        if (!solo) for (const a of h.awards || []) if (a.team === x.me) put(2, a.name, /heisman/i.test(a.name) ? 'mvp' : 'man', h.year, mine, a.player);
        const aa = (h.allAmerican || []).filter(a => solo ? a.id === solo.pid : a.team === x.me); if (aa.length) put(2, 'All-American', 'shield', h.year, mine, solo ? '' : aa.map(a => a.player).slice(0, 3).join(', ') + (aa.length > 3 ? ' and more' : ''), aa.length);
      }
      if (solo) { college(solo.history); out.from = solo.name + '|' + (solo.history || []).at(-1)?.y; }
    } else {
      const r = trophies(), qb = x.mode === 'player' ? x.career : x.qbPast, until = x.mode === 'player' ? 9999 : x.qbPast?.done?.y ?? 0; // up to this year only his own awards count, not the ones of his teammates
      for (const o of r.won) put(o.k === 'ring' ? 0 : 1, o.k === 'ring' ? 'NFL championship' : o.n, o.k, o.y, o.t, o.x.g && o.k === 'ring' && T(o.x.g[2]) ? `${o.x.g[0]}-${o.x.g[1]} over ${T(o.x.g[2]).name}` : '');
      for (const o of r.aw) if (o.y > until) { const w = awardOf(o.n); put(2, o.k === 'shield' && !o.art ? 'All-Pro' : o.k === 'star' ? 'Pro Bowl' : AWARDS.includes(w) ? w.n : o.n, o.art || o.k, o.y, o.t, o.pro ? o.pro.map(p => p[0]).slice(0, 3).join(', ') + (o.pro.length > 3 ? ' and more' : '') : o.k === 'star' ? '' : o.d, o.pro ? o.pro.length : o.c); }
      if (qb) {
        const at = y => { const h = (qb.history || []).find(h => h.y === y); return T(h?.team ?? x.me) || T(x.me); }, p = qb.done ? qb.fin : P(qb.pid), last = T((qb.history || [])[0]?.team ?? x.me) || T(x.me);
        for (const h of qb.history || []) own(h.y, h.aw, at(h.y)); for (const h of x.hist || []) if ((h.aw?.pro?.QB || []).some(a => a.id === qb.pid)) put(2, 'All-Pro', 'shield', h.y, at(h.y));
        if (p?.as) put(2, 'Pro Bowl', 'star', 0, last, '', p.as); if (qb.done?.hall) put(2, 'Pro Football Hall of Fame', 'bust', qb.done.y, last, qb.name); college(qb.collegeOrigin?.history); if (qb.collegeOrigin) out.from = qb.collegeOrigin.name + '|' + (qb.collegeOrigin.history || []).at(-1)?.y;
      }
      if (x.mode !== 'player') for (const o of r.hall) if (o.hof.id !== qb?.pid) put(2, 'Hall of Fame player', 'bust', o.y, o.t, `${o.hof.fn} ${o.hof.ln}`);
      if (x.mode === 'coach' && x.coachCareer?.done?.hall) put(2, 'Coaching Hall of Fame', 'bust', x.coachCareer.done.y || x.year, T(x.me), x.coachCareer.name);
    }
  } finally { L = was; }
  const s = describe(d); return Object.assign(out, { n: s.who || (s.city === s.name ? s.city : tname(s)), m: s.mode, ach: x.ach || {}, at: s.at });
}
// Every save that changed since it was last read. One at a time, so the page never hangs.
function trmStale() { const b = trmBook(), by = {}; for (const e of Object.values(b)) if (!e.gone && e.k) by[e.k] = e; const a = []; for (const s of saves()) { if (s.bad) continue; const raw = localStorage.getItem(s.k), e = by[s.k]; if (!e || e.sig !== trmSig(raw)) a.push(s.k); } return a; }
function trmScan(k) {
  const s = localStorage.getItem(k); if (!s) return; const b = trmBook(); let e, id = 'bad:' + k;
  try { const d = JSON.parse(ttSaveRead(k)); e = trmRead(d); id = String(d.L.created || k + ':' + (d.L.legacy?.[0]?.y || d.L.year)); } catch (err) { e = { t: [], i: [], n: '', m: '', ach: {}, at: 0, bad: 1 }; }
  const i = infos()[k]; for (const z in b) if (b[z].k === k && z !== id) { if (b[z].bad) delete b[z]; else { b[z].k = ''; b[z].gone = 1; } }
  const twin = b[id]; e.at = i?.at || 0; if (i?.custom) e.n = i.custom; Object.assign(e, { k, sig: trmSig(s) });
  if (twin && !twin.gone && twin.k !== k && localStorage.getItem(twin.k) && twin.at > e.at) { b['copy:' + k] = { t: [], i: [], n: e.n, m: e.m, ach: {}, at: e.at, k, sig: e.sig, copy: 1 }; } else { if (twin && !twin.gone && twin.k !== k) b['copy:' + twin.k] = { ...twin, t: [], i: [], ach: {}, copy: 1 }; b[id] = e; } trmKeep(b);
}
// A save that is no longer in its place was deleted. Its trophies stay; copies of a career never count twice.
function trmTidy() { const b = trmBook(); let n = 0; for (const k in b) if (b[k].k && !localStorage.getItem(b[k].k)) { n = 1; if (b[k].copy || b[k].bad) delete b[k]; else { b[k].gone = 1; b[k].k = ''; } } if (n) trmKeep(b); }
const trmNow = k => { try { trmScan(k); } catch (e) {} };
{ const old = ACT.dodel; ACT.dodel = function (k) { if (SLOTS.includes(k)) trmNow(k); return old.call(this, k); }; }
{ const old = ACT.poldel; ACT.poldel = function (k) { if (SLOTS.includes(k)) trmNow(k); return old.call(this, k); }; }

// ---- the page ----
function trmAll() {
  const b = Object.values(trmBook()), live = new Set(b.filter(e => e.from && e.m !== 'collegePlayer').map(e => e.from)), out = { i: [], ach: {}, n: 0 }; let ach = {}; try { ach = JSON.parse(localStorage.getItem(ACH_KEY)) || {}; } catch (e) {} out.ach = { ...ach };
  for (const e of b) { for (const k in e.ach) out.ach[k] ??= e.ach[k]; if (e.m === 'collegePlayer' && live.has(e.from)) continue; if (e.i.length) out.n++; for (const o of e.i) out.i.push({ ...o, t: e.t[o.t], n: e.n, m: e.m, gone: e.gone }); } // a college career that went on to the NFL is already in the NFL one
  return out;
}
const TRM_ORDER = ['Conference title', 'Division title', 'Bowl win', 'College conference title'], TRM_AW = ['Pro Football Hall of Fame', 'Coaching Hall of Fame', 'Most valuable player', 'Heisman Trophy', 'Offensive player of the year', 'Defensive player of the year', 'Coach of the year', 'General manager of the year', 'Title game star', 'All-Pro', 'All-American', 'Pro Bowl', 'Offensive rookie of the year', 'Defensive rookie of the year', 'Comeback player of the year', 'Protector of the Year', 'All-Rookies', 'Hall of Fame player'];
function trmGroups(list, order) { const g = {}; for (const o of list) (g[o.k] ||= []).push(o); const at = k => { const i = order.indexOf(k); return i < 0 ? 99 : i; }; return Object.entries(g).map(([k, a]) => ({ k, a: a.sort((x, y) => y.y - x.y), n: sum(a, o => o.c || 1) })).sort((x, y) => at(x.k) - at(y.k) || y.n - x.n); }
const trmArt = (k, t, c) => TROPHY[k] ? trophy(k, { c1: t[1], c2: t[2] }, NUM_AT[k] ? c ?? '' : undefined) : '';
const trmWhere = o => [o.n && o.n !== o.t[0] ? o.n : '', v2ModeTitle(o.m), o.gone ? 'deleted save' : ''].filter(Boolean).join(', ');
const trmYears = a => { const y = a.map(o => o.y).filter(Boolean); return y.length ? Math.min(...y) === Math.max(...y) ? String(y[0]) : `${Math.min(...y)} to ${Math.max(...y)}` : ''; };
const trmShelf = g => `<div class="trmshelf">${g.map(x => { const id = x.a[0].s + ':' + x.k, on = TRM.open === id, o = x.a[0]; return `<button class="trmpiece ${on ? 'sel' : ''}" data-a="trmopen|${esc(id)}" aria-expanded="${on}"><span class="trmcase">${trmArt(o.art, o.t, NUM_AT[o.art] ? Math.min(x.n, 99) : undefined)}${x.n > 1 && !NUM_AT[o.art] ? `<i>${x.n}</i>` : ''}</span><b>${esc(x.k)}</b><em>${trmYears(x.a) || 'Career total'}</em></button>${on ? `<div class="trmlist">${x.a.map(o => `<p style="--tc:${esc(o.t[1])};--tc2:${esc(o.t[2])}"><strong>${o.y || plural(o.c || 1, 'time')}</strong><span><b>${esc(o.t[0])}</b>${[o.y && o.c > 1 ? plural(o.c, 'player') : '', o.d].filter(Boolean).map(s => `<em>${esc(s)}</em>`).join('')}</span><small>${esc(trmWhere(o))}</small></p>`).join('')}</div>` : ''}`; }).join('')}</div>`;
const trmRings = a => `<div class="trmshelf trmrings">${a.map(o => `<div class="trmpiece" style="--tc:${esc(o.t[1])}"><span class="trmcase">${trmArt(o.art, o.t)}</span><b>${esc(o.t[0])}</b><em>${o.y}${o.d ? ', ' + esc(o.d) : ''}</em><small>${esc(trmWhere(o))}</small></div>`).join('')}</div>`;
const trmGhost = (art, x) => `<div class="trmnone"><span class="trmcase">${trophy(art, { c1: '#59606f', c2: '#8a90a0' }, NUM_AT[art] ? '' : undefined)}</span><p>${x}</p></div>`;
function trmStars(l) {
  const all = BS_CH[l], got = sum(all, c => bsStars(c.id)), ts = bsTeams(l), cup = Object.entries(BS.store.titles).map(([k, n]) => [k.split(':'), n]).filter(([k]) => k[0] === l).map(([k, n]) => [ts.find(t => t.ab === k[1]), n]).filter(x => x[0]);
  return `<div class="trmex"><h3>${l === 'nfl' ? 'NFL' : 'College'} challenges<span><b>★ ${got}</b> of ${all.length * 3}</span></h3>${Object.entries(BS_CATS).map(([k, n]) => { const a = all.filter(c => c.cat === k), s = sum(a, c => bsStars(c.id)); return a.length ? `<div class="trmcat"><span>${n}</span>${bar(s, a.length * 3)}<em>${s}/${a.length * 3}</em></div>` : ''; }).join('')}${cup.length ? `<div class="trmcups">${cup.map(([t, n]) => `<span>${trophy('cup', t)}<span><b>${esc(bsName(t))}</b><em>${plural(n, 'playoff run')} won</em></span></span>`).join('')}</div>` : `<p class="trmcups0">No playoff run won yet.</p>`}</div>`;
}
function trmPage() {
  const A = trmAll(), rings = A.i.filter(o => o.s === 0).sort((a, b) => b.y - a.y), tit = A.i.filter(o => o.s === 1), aw = A.i.filter(o => o.s === 2), stars = l => sum(BS_CH[l], c => bsStars(c.id)), st = stars('nfl') + stars('college'), most = (BS_CH.nfl.length + BS_CH.college.length) * 3, done = ACHV.filter(a => A.ach[a.id]);
  const sec = (id, t, n, h) => `<section class="trmsec" id="trm-${id}"><h2>${t}${n ? `<small>${n}</small>` : ''}</h2>${h}</section>`, tile = (id, n, t, of) => `<button data-a="trmgo|${id}"><b>${n}${of ? `<small> / ${of}</small>` : ''}</b><span>${t}</span></button>`;
  const list = ACHV.filter(a => !TRM.ach || !!A.ach[a.id] === (TRM.ach === 'got')).sort((a, b) => !!A.ach[b.id] - !!A.ach[a.id]);
  const body = `<div class="trmsum">${tile('won', rings.length, rings.length === 1 ? 'Championship' : 'Championships')}${tile('aw', sum(aw, o => o.c || 1), 'Awards')}${tile('ex', st, 'Exhibition stars', most)}${tile('ach', done.length, 'Achievements', ACHV.length)}</div>${TRM.busy ? '<p class="trmbusy" role="status">Looking through your saves…</p>' : ''}`
    + sec('won', 'Championships', rings.length || '', rings.length ? trmRings(rings) : trmGhost('ring', 'Win a championship in Franchise, Dynasty, My Career or Coach Career and the ring goes here.')) + (tit.length ? sec('tit', 'More titles', tit.length, trmShelf(trmGroups(tit, TRM_ORDER))) : '')
    + sec('aw', 'Awards', sum(aw, o => o.c || 1) || '', aw.length ? trmShelf(trmGroups(aw, TRM_AW)) : trmGhost('mvp', 'MVPs, All-Pros and other awards from your careers go here after the season.'))
    + sec('ex', 'Exhibition', '', `<div class="trmexs">${trmStars('nfl')}${trmStars('college')}</div>`)
    + sec('ach', 'Achievements', `${done.length} of ${ACHV.length}`, `<nav class="trmtabs" aria-label="Achievements">${[['', 'All'], ['got', 'Earned'], ['left', 'To get']].map(([k, n]) => `<button data-a="trmach|${k}" ${TRM.ach === k ? 'class="on" aria-current="true"' : ''}>${n}</button>`).join('')}</nav>${list.length ? `<div class="trmachs">${list.map(a => { const x = A.ach[a.id]; return `<div class="${x ? 'on' : ''}"><b>${a.n}</b><span>${a.d}</span>${x ? `<em>${esc(x.t || '')} ${esc(x.y || '')}</em>` : ''}</div>`; }).join('')}</div>` : `<p class="trmbusy">${TRM.ach === 'got' ? 'None yet. They come from playing Franchise and career seasons.' : 'You have them all.'}</p>`}`);
  return v2Shell('Trophy room', '', body, polBtn('close', 'Back')).replace('class="v2shell"', 'class="v2shell trm"');
}
const trmDraw = s231Position(() => { if (UI.scr === trmPage) screen(trmPage); });
function trmNext() { if (UI.scr !== trmPage || $('#modal').hidden) { TRM.busy = 0; return; } const k = trmStale()[0]; if (k && TRM.busy < 20) { TRM.busy++; trmNow(k); setTimeout(trmNext, 20); } else { TRM.busy = 0; trmDraw(); } }
Object.assign(ACT, {
  trm() { trmTidy(); TRM.open = ''; TRM.ach = ''; TRM.busy = trmStale().length ? 1 : 0; screen(trmPage); $('#sheet').scrollTop = 0; if (TRM.busy) setTimeout(trmNext, 60); },
  trmopen(...a) { const k = a.join('|'); TRM.open = TRM.open === k ? '' : k; trmDraw(); }, trmach(k) { TRM.ach = k || ''; trmDraw(); },
  trmgo(k) { $('#trm-' + k)?.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches || !POL.prefs.motion ? 'auto' : 'smooth', block: 'start' }); },
});
{ const old = v2ModePage; v2ModePage = function () { return old().replace('<footer class="v2foot">', '<footer class="v2foot">' + polBtn('trm', 'Trophy room')); }; }
