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
let realPage; // made in js/playerlook.js
// Opened from one of your league's players: his ratings beside the real player's. Ratings you cannot see stay hidden.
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
