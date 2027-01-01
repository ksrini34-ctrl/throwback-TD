// The frame of every page that is not a career menu: the franchise pages, what opens over them, and the pages other modes open on top.
// A menu rail on the left (a bar along the bottom on a phone), the title with Back beside it, pages of one group as tabs, the rest as
// buttons at the foot. Only the arrangement lives here. The pages are drawn where they always were, and every button keeps its action.

Object.assign(MC_ART, {
  board: '########### #.........# #.##...#..# #.##..#.#.# #......#..# #..#......# #.#.#..##.# #..#...##.# #.........# ########### ...........',
  swap: '.......#... .......##.. ########### ########### .......##.. ...#...#... ..##....... ########### ########### ..##....... ...#.......',
  sign: '...###..... ..#####.... ..#####.... ..#####.... ...###...#. ........### .#####...#. #######.... ########... ########... ...........',
  deal: '.#######... .#.....##.. .#.....###. .#.......#. .#.#####.#. .#.......#. .#.#####.#. .#.......#. .#.###...#. .#.......#. .#########.',
  plan: '.#########. .#.......#. .#.#.#.#.#. .#.......#. .#.##.##.#. .#.......#. .#.##.##.#. .#.......#. .#.......#. .#########. ...........',
  cup: '..#######.. ###.....### #.#.....#.# #.#.....#.# ###.....### ..#.....#.. ...#...#... ....###.... .....#..... ....###.... ..#######..',
});
const GP_NAV = [['home', 'Home', 'view|home', 1], ['me', 'Team', 'view|roster', 1], ['team', 'Scouting', 'fogo|scouts', 1], ['board', 'Coaching', 'view|coaching'], ['swap', 'Trades', 'view|moves', 1], ['sign', 'Free agency', 'view|agency'], ['deal', 'Contracts & draft', 'view|deals'], ['league', 'League', 'polhub', 1], ['cup', 'Dynasty', 'view|dynasty'], ['settings', 'Settings', 'view|more']];
const GP = {
  sheet: 0, on: () => typeof ResizeObserver === 'function', // the tests that run without a browser keep the plain page
  mine: () => !!L && !L.college && v2Franchise() && !Tut.on && $('#game').hidden,
  at() { // which button of the menu is open
    const v = UI.view; if (v === 'roster') return 'me'; if (v === 'foment' || v === 'draft' && UI.sub.dv !== 'past') return 'team';
    return { home: 'home', coaching: 'board', coach: 'board', league: 'league', dynasty: 'cup', more: 'settings', moves: 'swap', trade: 'swap', agency: 'sign', fa: 'sign', deals: 'deal', money: 'deal', draft: 'deal', office: 'swap' }[v] || '';
  },
  rail(cur) {
    const t = T(me()), item = ([k, n, a, bar]) => `<button class="v2btn ${bar ? '' : 'gpwide'} ${k === cur ? 'selected' : ''}" ${k === cur ? 'aria-current="page"' : ''} data-a="${a}">${mcIcon(k)}<span>${PH.on ? n.replace(/ & (draft|city)$/, '') : n}</span></button>`;
    return `<div class="mcid">${teamLogo(t, 52)}<div><b>${esc(t.name)}</b><small>${recStr(t)}, ${POL_RANK()}</small></div></div><div class="mcsave">${manualSaveButton()}</div><nav class="cxnav mcnav gpnav" aria-label="Franchise">${GP_NAV.map(item).join('')}</nav>`;
  },
};
const POL_RANK = () => { const n = power().findIndex(x => x.id === me()) + 1; return `${n}${sfx(n)} of 32`; };
const gpAct = b => b.match(/data-a="([^"]*)"/)?.[1] || '', gpGroup = a => a.includes('|') ? a.slice(0, a.lastIndexOf('|')) : a;
const gpKind = b => /class="([^"]*)"/.exec(b)?.[1].split(' ') || [];

function gpPage(o) {
  const s = space(), z = parseFloat(getComputedStyle(document.documentElement).fontSize) || 10, W = s.w * z < 10 ? innerWidth : $('#probe').getBoundingClientRect().width, H = s.h * z, thin = W <= 700, low = !thin && H <= 480, ph = PH.on && low;
  const all = o.foot.filter(Boolean), back = all.find(b => gpKind(b).includes('ib')), home = !GP.sheet && UI.view === 'home', rail = GP.mine() && (!GP.sheet || !!back), menu = GP_NAV.map(x => x[2]), bar = GP_NAV.filter(x => x[3]).map(x => x[2]);
  const rest = all.filter(b => b !== back), on = rest.find(b => gpKind(b).includes('on')), group = on && gpGroup(gpAct(on)); let tabs = on ? rest.filter(b => gpGroup(gpAct(b)) === group || /data-a="extra"/.test(b)) : []; if (tabs.length < 2) tabs = [];
  const acts = rest.filter(b => !tabs.includes(b)).map(b => { const a = gpAct(b), n = rail && (menu.includes(a) || ['view|league', 'view|office'].includes(a)); return !n ? b : thin && !home && !bar.includes(a) && !['view|league', 'view|office'].includes(a) ? b : ''; }).filter(Boolean);
  const x = home && rail ? gpHome(o, acts, thin) : null, foot = x ? [] : acts, bk = back && !home ? back.replace('class="ib"', 'class="ib gpback"').replace(/<img[^>]*>|<svg[\s\S]*?<\/svg>/, hsIcon('back')) : '';
  // The body asks how much room it has, in rem. Beside the menu the page is drawn a little smaller, so it still gets the width it was made for.
  const side = rail && !thin ? ph ? 82 : low ? 64 : W <= 1080 ? 184 : 218 : 0, pad = thin ? 28 : low ? 32 : 56, wide = Math.min(W, 1500) - side - pad, high = H - (thin ? rail ? 58 + 54 + 62 : 62 : low ? 48 : 80) - (tabs.length ? thin ? 50 : 52 : 0) - (foot.length && !ph ? thin ? 62 : 66 : 0) - (thin ? 20 : 26);
  let k = thin ? 1 : ph ? clamp(wide / z / 68, .72, 1.3) : clamp(wide / z / 80, .72, 1), body = x?.body; if (!x) { body = o.body(wide / z / k, high / z / k, s.port); if (/class="[^"]*\bclf\b/.test(body)) { k = 1; body = o.body(wide / z, high / z, s.port); } }
  return `<div class="pg gp ${rail ? 'mcgrid' : 'gpfull'} ${s.port ? 'port' : ''} ${x ? 'gphome' : ''}" id="mc" style="--gz:${k.toFixed(3)}">${rail ? GP.rail(home ? 'home' : GP.at()) : ''}<header>${bk}<div class="ti"><h1>${o.t}</h1>${x ? `<div class="sub">${foWhen()}</div>` : o.sub ? `<div class="sub">${o.sub}</div>` : ''}</div><div class="sr">${rail ? '' : manualSaveButton()}${x ? '' : (o.l || '') + (o.r || '')}</div></header>${tabs.length ? `<nav class="gptabs" aria-label="${rail ? 'More pages' : 'Pages'}">${tabs.join('')}</nav>` : ''}<main>${body}</main>${foot.length ? `<footer class="n${foot.length}">${foot.join('')}</footer>` : ''}</div>`;
}

// ---- franchise home: you against the next team, the weeks around it, then the rest in two columns ----
function gpHome(o, acts, thin) {
  const s = space(), html = o.body(s.w - 1.6, s.h - 12, true), box = document.createElement('div'); box.innerHTML = html; const top = box.querySelector('.hm2'); if (!top) return null;
  const off = L.phase === 'off', t = T(me()), g = off || L.phase === 'pre' ? null : myGame(), go = acts.map(b => b.replace(/class="([^"]*)"/, (m, c) => `class="v2btn ${/\bgo\b/.test(c) ? 'v2primary' : ''}"`)).sort((a, b) => /v2primary/.test(b) - /v2primary/.test(a)).join('');
  const other = g && T(g.h === me() ? g.a : g.h), step = off ? STAGE_NAME[L.stage] : '', stage = [...top.querySelectorAll('.pn')].find(e => step && e.querySelector('h3')?.textContent === step), word = stage ? stage.querySelector('p')?.textContent || '' : off ? 'Look back at the season, then start the offseason.' : L.phase === 'pre' ? 'Set your lineup and your schemes, then start the season.' : 'No game this week.';
  const gone = stage?.querySelector('button[data-a^="view|"]'), band = clStage({ small: off ? `${L.year} offseason` : esc(weekLabel()), title: off ? step || 'Season review' : L.phase === 'pre' ? 'Preseason' : 'Bye week', text: other ? `${esc(other.coach?.os || '')} offense, ${esc(other.coach?.ds || '')} defense` : word, btns: go + (other ? `<button class="v2btn" data-a="prev">Preview</button>` : '') + (gone ? `<button class="v2btn" data-a="${gone.dataset.a}">Open this step</button>` : '') }).replace(/·/g, ',');
  const left = [], right = [], msgs = [...top.querySelectorAll('.msg')].map(e => e.outerHTML).join(''), bad = stage?.querySelector('.badc')?.outerHTML || ''; for (const e of top.querySelectorAll('.msg,.minis,.strip2')) e.remove(); if (stage) stage.remove();
  for (const e of top.querySelectorAll('.two>.pn,.col>.pn')) (e.matches('.dv') || off && L.stage === 'review' && !left.length ? left : right).push(e.outerHTML);
  if (!off) { const i = right.findIndex(h => /class="pn[^"]*\bnw\b/.test(h)); if (i >= 0) right.splice(i, 1); right.push(clBox('News', (L.last ? `<button class="nl flag" data-a="box">${esc(L.last.x)}. Box score</button>` : '') + nwHome())); }
  const r = roster(me()), lead = (n, f) => { const p = [...r].sort((a, b) => f(b.st || {}) - f(a.st || {}))[0], v = p ? f(p.st || {}) : 0; return v > 0 ? `<button class="gplead" data-a="p|${p.id}">${face(p)}<span><b>${esc(full(p))}</b><small>${n}</small></span><strong>${v.toLocaleString('en-US')}</strong></button>` : ''; };
  const best = lead('Passing yards', x => x.py || 0) + lead('Rushing yards', x => x.ry || 0) + lead('Receiving yards', x => x.rcy || 0) + lead('Tackles', x => x.tk || 0) + lead('Sacks', x => x.sk || 0); if (best && !off) left.push(`<details class="gpsecondary"><summary>Team leaders</summary><div>${best}</div></details>`);
  if (off && !left.length) left.push(...right.splice(0, 1)); const st = standings(t.conf), at = st.divs.find(d => d.includes(t)).indexOf(t) + 1, cap = capRoom(me()), fact = (n, v, sub, a, c = '') => `<${a ? `button data-a="${a}"` : 'div'}><small>${n}</small><b class="${c}">${v}</b><em>${sub}</em></${a ? 'button' : 'div'}>`;
  const facts = `<div class="gpfacts">${fact('Division', at + sfx(at), DIVS[st.divs.findIndex(d => d.includes(t))], 'polhub')}${fact('Offense', ovrH(offRate(me())), 'Starters', 'ros|Offense')}${fact('Defense', ovrH(defRate(me())), 'Starters', 'ros|Defense')}${fact('Morale', Math.round(morale()) + '%', moodW(morale()), 'stand')}${fact('Cap room', money(Math.abs(cap)), cap < 0 ? 'Over the cap' : 'Left to spend', 'sub|ro|Cap', cap < 0 ? 'badc' : '')}</div>`;
  const more = thin ? `<div class="gpmore">${GP_NAV.filter(x => !x[3]).map(([k, n, a]) => `<button class="v2btn" data-a="${a}">${mcIcon(k)}${n}</button>`).join('')}</div>` : '';
  return { body: `<div class="cl clf gph">${band}${bad ? `<div class="gpneed">${bad}</div>` : ''}${msgs}${strip(thin ? 3 : 5)}${facts}<div class="cltwo"><div class="clstack">${left.join('')}</div><div class="clstack">${right.join('')}</div></div>${more}</div>` };
}

// ---- pages that open over a career: the frame of the settings pages, with the menu beside it in a franchise ----
{ const old = screen; screen = function (f) {
  GP.sheet = 1; try { old(f); } finally { GP.sheet = 0; } if (!GP.on()) return;
  const sh = $('#sheet').querySelector?.('.v2shell.hsset'); if (!sh || !GP.mine() || !sh.querySelector(':scope>.v2head>.hsback') || requiredOpen()) return;
  sh.classList.add('gprail'); sh.querySelector(':scope>.v2head>.v2headteam')?.remove(); const box = document.createElement('div'), h1 = sh.querySelector('h1')?.textContent.trim(); box.innerHTML = GP.rail(h1 === 'Team report' ? 'team' : /^Depth/.test(h1) ? 'me' : /^Settings|Uniforms|Keyboard/.test(h1) ? 'settings' : 'league'); sh.prepend(...box.children);
}; }

// ---- College Dynasty: the menu beside the page, like the careers ----
const GP_DYN = { home: 'home', 'team-menu': 'team', 'league-menu': 'league', 'career-menu': 'cup', roster: 'me', strategy: 'board', schedule: 'plan', standings: 'league', stats: 'stats', history: 'cup', recruit: 'sign', settings: 'settings' };
function gpDynasty(html) {
  const all = mcParse(html), sh = all?.querySelector?.('.v2shell'), main = sh?.querySelector(':scope>.v2body'), head = sh?.querySelector(':scope>.v2head'), old = main?.querySelector(':scope>.s231-tabbar'), foot = sh?.querySelector(':scope>.v2foot'); if (!old || !head) return html;
  const t = T(me()), nav = document.createElement('nav'), cur = UI.c260tab || 'home'; nav.className = 'cxnav mcnav gpnav gpdyn'; nav.setAttribute('aria-label', 'College Dynasty'); nav.append(...old.querySelectorAll('button')); old.remove();
  for (const b of nav.children) { const k = b.dataset.a.split('|')[1]; b.innerHTML = `${mcIcon(MC_ART[GP_DYN[k]] ? GP_DYN[k] : 'star')}<span>${b.innerHTML}</span>`; }
  const keep = mcBox('mcsave', ...head.querySelectorAll('.r232-save')), id = mcBox('mcid'); if (!keep.children.length) keep.innerHTML = manualSaveButton(); head.querySelector('.v2headteam')?.remove(); foot?.querySelector('[data-a="c260exit"]')?.remove(); if (foot && !foot.children.length) foot.remove();
  id.innerHTML = teamLogo(t, 52) + `<div><b>${esc(t.city)}</b><small>${recStr(t)}, ${L.year}</small></div>`; const h1 = head.querySelector('h1'), n = nav.querySelector('.selected'), sub = GP_SUB[cur]; if (n) n.setAttribute('aria-current', 'page'); if (h1) h1.textContent = cur === 'home' ? t.city : sub || n?.textContent.trim() || t.city;
  if (sub && n && n.dataset.a !== 'c260tab|' + cur) h1.parentElement.insertAdjacentHTML('beforebegin', `<button class="gpback" data-a="${n.dataset.a}" aria-label="Back">${hsIcon('back')}</button>`); const p = head.querySelector('p'); if (p) p.textContent = L.year + ', ' + weekLabel();
  sh.id = 'mc'; sh.classList.add('mcgrid'); if (cur === 'home') gpDynHome(main); sh.prepend(id, keep); sh.append(nav); const out = document.createElement('div'); out.append(all); return out.innerHTML;
}
const GP_SUB = { roster: 'Roster', strategy: 'Strategy', schedule: 'Schedule', standings: 'Standings', stats: 'Stats', history: 'History', recruit: 'Recruiting' };
function gpDynHome(main) { // the coming game in both schools' colors, then the program in two columns
  const ps = [...main.children], play = ps.find(e => e.querySelector('[data-a="polbatchmenu"],[data-a="c260sim"],[data-a="c260play"]')), prog = ps.find(e => e !== play && e.querySelector('.v2stat')), t = T(me()), done = L.college.stage === 'complete', rest = ps.filter(e => e !== prog && (e !== play || done)); if (!play && !done) return;
  const g = done ? null : myGame(), o = g && T(g.h === me() ? g.a : g.h), row = play && !done ? [...play.querySelectorAll('button')].map(b => `<button class="v2btn ${b.classList.contains('v2primary') ? 'v2primary' : ''}" data-a="${b.dataset.a}">${b.innerHTML}</button>`).join('') : '', small = play?.querySelector('h2')?.textContent || L.year + ' season', side = x => `<div class="clteam">${helmet(x, 112)}<span><b>${esc(x.city)}</b><small>${recStr(x)}</small></span></div>`;
  const over = g && g.hs !== undefined, [us, them] = !over ? [] : g.h === me() ? [g.hs, g.as] : [g.as, g.hs], band = `<section class="clstage ${o ? '' : 'solo'}" style="--tc:${t.c1};--oc:${o ? o.c1 : t.c1}">${side(t)}<div class="clvs"><small>${esc(L.college.stage === 'regular' ? weekLabel() : small)}</small><h2>${o ? over ? `${us}-${them}` : g.h === me() ? 'vs' : 'at' : done ? 'Season over' : 'No game'}</h2>${o ? '' : `<p>${done ? 'Work on your recruiting class, then start the next year.' : 'Your team has no game in this round.'}</p>`}${wxLine(g)}</div>${o ? side(o) : ''}<div class="clgo">${row}</div></section>`;
  const get = f => { try { return f() || ''; } catch (e) { return ''; } }, box = document.createElement('div'), left = [...rest.map(e => e.outerHTML), get(() => ciLeaders())], right = [get(() => ciStandings()), get(() => ciNext(4))];
  if (prog) { prog.querySelector('h2')?.remove(); prog.className = 'gpprog'; } box.innerHTML = `<div class="cl clf gph">${band}${prog?.outerHTML || ''}<div class="cltwo"><div class="clstack">${left.join('')}</div><div class="clstack">${right.join('')}</div></div></div>`; main.replaceChildren(...box.children);
}
{ const old = collegeHub; collegeHub = function () { const h = old(); return GP.on() && L.college && !mcMine() ? gpDynasty(h) : h; }; }
if (L) render();
