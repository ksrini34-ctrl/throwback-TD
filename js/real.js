// Real players: the record behind each "plays like" comp, and a screen to search all of them. Data is in players-db.js.
const REAL_TABS = [['', 'All'], ['QB', 'QB'], ['RB', 'RB'], ['WR', 'WR'], ['TE', 'TE'], ['OT', 'OT'], ['IOL', 'IOL'], ['EDGE', 'EDGE'], ['IDL', 'IDL'], ['LB', 'LB'], ['CB', 'CB'], ['S', 'S'], ['K', 'K']];
const realTop = port => port ? 13.6 : 9; // height of the tabs, search box and gaps above the list
const REAL_SHOW = 150; // rows on screen at once; a search narrows the rest
const realBtn = (x, t) => `<button class="rb" data-a="real|${esc(x.key)}">${t || esc(x.name)}</button>`;
// The line on a player's own page. Tap a name to open that real player's record.
function compLine(p) {
  const c = comp(p); if (!c) return '';
  const s = [c.type, c.role, c.why].filter(Boolean).map(x => x[0].toUpperCase() + x.slice(1)).join('. ');
  return `<div class="cmp"><span>${c.early ? 'Early comp' : 'Plays like'}</span><b>${realBtn(c)}${c.match ? ` <i>${c.match}% match</i>` : ''}</b><small>${esc(s)}</small>${c.now ? `<span>Right now</span><b>${realBtn(c.now)}</b>` : ''}</div>`;
}
// Somebody on an NFL roster today has the overall the game gives him (nfl250.js). For the rest it is what his numbers in the records say.
const REAL_NOW = new Map(), realNow = r => { if (!REAL_NOW.size) for (const b of NFL2026.bios) { const o = b && NFL_OVR[b.i], x = o && nflStatsFor(b); if (x) REAL_NOW.set(x, Math.max(REAL_NOW.get(x) || 0, rawAt(o, false))); } return REAL_NOW.get(r) ?? r.now; }, realBest = r => Math.max(r.stars, realNow(r));
function realPage(key) {
  const r = realPlayer(key), port = space().port; if (!r) return page({ t: 'Real player', foot: [ib('realback', 'back', 'Back')], body: () => '<p class="none">No record for him.</p>' });
  const pos = compPos(r.g), like = realLike(key).sort((a, b) => raw(b) - raw(a)), row = (k, v) => v ? line(k, esc(v)) : '', txt = (k, v) => v ? `<div class="rl"><span>${k}</span><p>${esc(v)}</p></div>` : '';
  const me1 = like.filter(inMe).length, bio = [r.age ? `${r.age} years old` : '', r.exp ? `${r.exp + 1} seasons` : 'Rookie'].filter(Boolean).join(', ');
  return page({ t: esc(r.name), sub: `${r.spot} | ${r.team} | ${esc(r.type)}`, foot: [ib('realback', 'back', 'Back'), btn('reals', 'All real players')], body: (w, h) => scroller('real', h, `<div class="two">${pn('Who he is', row('Size', [r.height, r.weight ? r.weight + ' lb' : ''].filter(Boolean).join(', ')) + row('Age', bio) + row('40 yard dash', r.forty ? r.forty + ' seconds' : '') + row('College', r.college) + row('Draft', r.draft) + (r.honors.length ? txt('Honors', r.honors.join(', ')) : ''))}
    ${sideBySide(r, pos)}${pn('Our estimates', `<div class="rt"><div><span>At his best</span>${ovrH(realBest(r))}</div><div><span>This season</span>${ovrH(realNow(r))}</div></div><div class="ats">${Object.keys(WEIGHT[pos]).filter(k => r.att[k]).map(k => att(ATTR[k], r.att[k], r.att[k].toFixed(1))).join('')}</div>`)}
    ${pn('On the field', txt('2026 season', r.season) + txt('Best season', r.bestSeason) + txt('Career', r.career) + txt('Strong', r.strong.join(', ')) + txt('Weak', r.weak.join(', ')) || '<p class="dim">No numbers for him.</p>', 'tp')}
    ${pn(`Plays like him in your league${like.length ? ` (${like.length})` : ''}`, like.length ? like.slice(0, 6).map(p => `<button class="tl ${inMe(p) ? 'me' : ''}" data-a="p|${p.id}">${p.tid >= 0 ? helmet(T(p.tid), 20) : '<i></i>'}<span>${esc(nm(p))}</span><em class="w2">${p.age}, ${ovrT(p)}</em></button>`).join('') : '<p class="dim">Nobody right now.</p>', 'tp')}</div>`) });
}
// Opened from one of your league's players: his ratings beside the real player's. Ratings you cannot see stay hidden.
function sideBySide(r, pos) {
  const p = UI.rb !== 'list' && P(UI.rb); if (!p || p.pos !== pos || (p.tid === -2 && p.fog >= .15)) return ''; const ks = Object.keys(WEIGHT[pos]).filter(k => r.att[k] && knowsAtt(p, k)); if (!ks.length) return '';
  return pn('Side by side', `<div class="vsb"><b class="hd">${esc(nm(p))}</b><span></span><b class="hd">${esc(r.name.split(' ').slice(1).join(' ') || r.name)}</b>${ks.map(k => { const a = p.att[k], b = r.att[k]; return `<b class="${a >= b + .05 ? 'up' : ''}">${a.toFixed(inMe(p) ? 1 : 0)}</b><span>${ATTR[k]}</span><b class="${b > a + .05 ? 'up' : ''}">${b.toFixed(1)}</b>`; }).join('')}</div>`);
}
function realsScreen() {
  const g = UI.sub.rg || '', q = UI.rq || '', sort = UI.sub.rs || 'best', port = space().port;
  return page({ t: 'Real players', sub: 'Records from public data. Overalls are our estimates', foot: [closeB(), ...Object.entries(REAL_SORTS).map(([k, n]) => btn('sub|rs|' + k, n, k === sort ? 'on' : ''))], body(w, h) {
    const top = tabs('rg', REAL_TABS, g) + `<input type="text" id="rq" placeholder="Search a name, team, college or style" value="${esc(q)}" autocomplete="off">`;
    return `<div class="rls">${top}<div id="rqs">${realRows(w, h - realTop(port))}</div></div>`;
  } });
}
function realRows(w, h) {
  const a = realFind({ g: UI.sub.rg || '', q: UI.rq || '', sort: UI.sub.rs || 'best' }), port = space().port; if (!a.length) return '<p class="none">Nobody matches that.</p>';
  return table('reals', `<th>Name</th><th>Pos</th><th>Team</th><th class="num">Age</th>${port ? '' : '<th>Style</th>'}<th class="num">Best</th>${port ? '' : '<th class="num">Now</th>'}`, a.slice(0, REAL_SHOW).map(r => `<tr class="click" data-a="real|${esc(r.key)}"><td>${esc(r.name)}</td><td>${r.g === 'EDGE' || r.g === 'IDL' ? r.g : r.spot}</td><td>${r.team}</td><td class="num">${r.age}</td>${port ? '' : `<td>${esc(r.type)}</td>`}<td class="num">${ovrOf(realBest(r))}</td>${port ? '' : `<td class="num">${ovrOf(realNow(r))}</td>`}</tr>`).concat(a.length > REAL_SHOW ? [`<tr><td colspan="7" class="dim">And ${a.length - REAL_SHOW} more. Search or pick a position.</td></tr>`] : []), w, h);
}
Object.assign(ACT, {
  // Opened from a player's page it goes back to him, opened from the list it goes back to the list.
  real(key) { if (UI.scr !== realsScreen && !$('#modal').hidden && !UI.rk) UI.rb = UI.pid; else if (UI.scr === realsScreen) UI.rb = 'list'; UI.rk = key; UI.pg.real = 0; screen(() => realPage(UI.rk)); },
  realback() { const b = UI.rb, p = P(b); UI.rk = null; if (b === 'list' || !p) return screen(realsScreen); playerCard(p); },
  reals() { UI.rk = null; UI.rb = 'list'; screen(realsScreen); },
});
document.addEventListener('input', e => { if (e.target.id !== 'rq') return; UI.rq = e.target.value; UI.pg.reals = 0; const s = space(); $('#rqs').innerHTML = realRows(s.w, s.h - HEAD - (s.port ? 2 : 1) * ROW - 1.2 - realTop(s.port)); placeScroll(); });
