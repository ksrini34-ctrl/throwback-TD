// The look of My Career, NFL and college alike: a menu rail beside the page (a bar along the bottom on a phone), the coming game and
// your quarterback in one band on top of the home page, your season under it, and everything else in two columns.
// Only the arrangement lives here. The pages are drawn where they always were, and every button keeps its action.

const MC_ART = { // 11 by 11 pixels, drawn in the color of the button's text
  home: '.....#..... ....###.... ...#####... ..#######.. .#########. ########### ..#######.. ..#######.. ..##...##.. ..##...##.. ..##...##..',
  stats: '........... ........##. ........##. ........##. ....##..##. ....##..##. ....##..##. ##..##..##. ##..##..##. ##..##..##. ##..##..##.',
  me: '....###.... ...#####... ...#####... ...#####... ....###.... ........... ..#######.. .#########. ########### ########### ###########',
  team: '.....#..... ###.###.### ########### ########### ########### ########### .#########. .#########. ..#######.. ...#####... .....#.....',
  league: '.#########. ##.#####.## #..#####..# #..#####..# ##.#####.## .#########. ...#####... ....###.... .....#..... ...#####... ..#######..',
  settings: '....###.... .##.###.##. .#########. ..###.###.. ####...#### ###.....### ####...#### ..###.###.. .#########. .##.###.##. ....###....',
  cup: '########### #.#######.# #.#######.# ##.#####.## .#########. ...#####... ....###.... .....#..... .....#..... ...#####... ..#######..',
  star: '.....#..... .....#..... ....###.... ########### .#########. ..#######.. ..#######.. ..#######.. .####.####. .##.....##. ...........',
};
const MC_NAV = { home: 'home', stats: 'stats', mystats: 'stats', training: 'me', 'career-menu': 'me', team: 'team', 'team-menu': 'team', careerhistory: 'me', league: 'league', 'league-menu': 'league', settings: 'settings', history: 'star', awards: 'cup' }, MC_ORDER = ['home', 'stats', 'cup', 'me', 'star', 'team', 'league', 'settings'];
const mcIcon = k => `<svg class="mcicon" viewBox="0 0 11 11" shape-rendering="crispEdges" aria-hidden="true"><path fill="currentColor" d="${MC_ART[k].split(' ').map((r, y) => [...r.matchAll(/#+/g)].map(m => `M${m.index} ${y}h${m[0].length}v1h-${m[0].length}z`).join('')).join('')}"/></svg>`;
const mcMine = () => !!L && (L.college ? ciCollegeQB() : L.mode === 'player');
const mcParse = h => { const t = document.createElement('template'); t.innerHTML = h; return t.content; }, mcBox = (cl, ...kids) => { const d = document.createElement('div'); d.className = cl; d.append(...kids.filter(Boolean)); return d; };

function mcDress(html) {
  const all = mcParse(html), sh = all?.querySelector?.('.v2shell'), main = sh?.querySelector(':scope>.v2body'), head = sh?.querySelector(':scope>.v2head'), foot = sh?.querySelector(':scope>.v2foot'); if (!main || !head) return html;
  const old = main.querySelector(':scope>.c302-main-nav') || foot?.closest('.cxnav'); if (!old) return html;
  const tab = (L.college ? UI.c260tab : UI.v2tab) || 'home', key = b => MC_NAV[b.dataset.a.split('|')[1]] || 'star', nav = document.createElement('nav'), t = T(me()), p = ciMe(); nav.className = 'cxnav mcnav'; nav.setAttribute('aria-label', 'My Career');
  if (L.college && !old.querySelector('[data-a="c260tab|awards"]')) old.insertAdjacentHTML('beforeend', v2Button('c260tab|awards', 'Awards', tab === 'awards' ? 'selected' : ''));
  nav.append(...[...old.querySelectorAll('button')].sort((a, b) => MC_ORDER.indexOf(key(a)) - MC_ORDER.indexOf(key(b)))); for (const b of nav.children) { b.insertAdjacentHTML('afterbegin', mcIcon(key(b))); if (MC_NAV[tab]) b.classList.toggle('selected', key(b) === MC_NAV[tab]); if (b.dataset.a === 'c260tab|career-menu') b.dataset.a = 'c260tab|training'; if (b.classList.contains('selected')) b.setAttribute('aria-current', 'page'); }
  old.remove(); if (foot && foot !== old) { foot.querySelector('[data-a="c260exit"]')?.remove(); if (!foot.children.length) foot.remove(); } // the rail has Exit already
  const keep = mcBox('mcsave', ...head.querySelectorAll('.r232-save')); head.querySelector('.v2headteam')?.remove();
  const id = mcBox('mcid'); id.innerHTML = helmet(t, 56) + `<div><b>${esc(p ? full(p) : L.career?.name || '')}</b><small>${L.career?.done ? 'Retired' : 'QB' + (p?.num !== undefined ? ' #' + p.num : '')} · ${esc(t.ab)}</small></div>`;
  if (L.college && tab === 'training') head.querySelector('h1').textContent = 'Training'; const sub = head.querySelector('p'); if (sub && !L.college) sub.textContent = L.year + ' · ' + weekLabel(); // the name is in the rail
  sh.id = 'mc'; sh.classList.add('mcgrid'); if (tab === 'home') sh.classList.add('mchome'); mcPage(main, tab); // js/careerpages.js
  sh.prepend(id, keep); sh.append(nav); const out = document.createElement('div'); out.append(all); return out.innerHTML;
}

// College names the coming game in one line of text. It gets the same band as the NFL: helmet, opponent, buttons.
function mcCollegeGame(box) {
  const g = myGame(), row = box.querySelector('.v2row:has(button)'), m = document.createElement('div'); m.className = 'v2match'; if (!row) return box; const small = box.querySelector('h2')?.textContent || '', rival = box.querySelector('.c270-rival')?.textContent || '';
  if (g) { const home = g.h === me(), o = T(home ? g.a : g.h), done = g.hs !== undefined, us = home ? g.hs : g.as, them = home ? g.as : g.hs; m.innerHTML = `<div>${helmet(o, 80)}</div><div><small>${esc(L.college.stage === 'regular' ? weekLabel() : small)}</small><h2>${home ? 'vs' : 'at'} ${esc(o.city)}</h2><p>${done ? `${ciWL(us, them)[0]} ${us}–${them}` : `${recStr(o)} · ${esc(c271Status())}`}${rival ? ' · ' + esc(rival) : ''}</p>${wxLine(g)}</div>`; }
  else m.innerHTML = `<div><small>${L.college.stage === 'regular' ? esc(weekLabel()) : L.year}</small><h2>${esc(small)}</h2><p>${L.college.stage === 'complete' ? 'Your season is over.' : 'No game this round.'}</p></div>`;
  m.append(row); return m;
}

{ const old = v2CareerPage; v2CareerPage = function () { const h = old(); return mcMine() ? mcDress(h) : h; }; }
{ const old = collegeHub; collegeHub = function () { const h = old(); return mcMine() ? mcDress(h) : h; }; }

// The pages that make a new quarterback wear the same look, without the menu.
const mcSetup = h => h.replace('<div class="v2shell">', '<div class="v2shell mcset" id="mc">');
{ const old = v2Setup; v2Setup = function () { const h = old(); return UI.v2?.mode === 'player' ? mcSetup(h) : h; }; }
{ const old = c271Setup; c271Setup = function () { const h = old(); return UI.c260setup?.career ? mcSetup(h) : h; }; }
{ const old = c272Build; c272Build = function () { return mcSetup(old()); }; }
{ const old = c271Picker; c271Picker = function () { const h = old(); return UI.c271Picker?.kind === 'career' ? mcSetup(h) : h; }; }
if (L) render();
