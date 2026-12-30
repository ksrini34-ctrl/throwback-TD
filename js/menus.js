// Menu comforts that work on every screen: Home fills or trims its news to fit, keyboard and browser back, and the menu size setting.
const Menus = {
  SIZE: 'rb2-size', CAPS: { s: '14.5px', m: '17px', l: '21px' }, NAV: /^(view|sub|ros|words|needman|pt|staff|reals|dsort|news|mail|box|stages|extra|needs|todo)(\||$)/, MOST: 3,
  size() { try { const v = localStorage.getItem(this.SIZE); return this.CAPS[v] ? v : 'm'; } catch (e) { return 'm'; } },
  setSize(v) { try { localStorage.setItem(this.SIZE, v); } catch (e) { } document.documentElement.style.setProperty('--cap', this.CAPS[v]); },
  // The setting only does something in a window with room to spare, so phones never see it.
  roomy: () => innerWidth > innerHeight ? Math.min(innerWidth / 84, innerHeight / 39) > 17.5 : Math.min(innerWidth / 39, innerHeight / 66) > 17.5,
  sizeRow() { return this.roomy() ? `<div class="sg"><span>Menu size</span><div>${[['s', 'Small'], ['m', 'Medium'], ['l', 'Large']].map(([k, n]) => btn('msize|' + k, n, this.size() === k ? 'on' : '')).join('')}</div></div>` : ''; },
  // Home shows as much news as the window has room for, and never so much that the panels under it are cut off.
  fitHome() {
    const m = $('#app .pg>main'), h = m?.querySelector('.hm2'); if (!h || UI.view !== 'home' || L.phase === 'off') return;
    let box = m.querySelector('.pn.nw>.in'), added = null; const over = () => m.scrollHeight > m.clientHeight + 1, had = new Set();
    if (!box) { const msg = m.querySelector('.msg'); if (!msg) return; const at = m.querySelector('.fgp') || msg; at.insertAdjacentHTML('afterend', pn('News', '', 'nw')); added = at.nextElementSibling; box = added.querySelector('.in'); }
    for (const e of box.children) had.add(e.textContent);
    for (const n of L.news) { if (box.children.length >= this.MOST) break; if (had.has(n.x) || (n.big && L.last)) continue; had.add(n.x); box.insertAdjacentHTML('beforeend', newsLine(n)); if (over()) { box.lastElementChild.remove(); break; } }
    while (over() && box.children.length > 1) box.lastElementChild.remove();
    const gp = m.querySelector('.fgp'); if (gp && over()) { const a = teamGoals().a.length; gp.querySelector('.in').innerHTML = `<p class="ctr">${a} goals. Tap to see them</p>`; if (over()) gp.remove(); }
    if (added && (!box.children.length || over())) added.remove();
  },
  // In a tall window the standings leave a gap under them. Your best passer, runner, receiver and so on go there.
  leaders(m) {
    const two = m.querySelector('.hm2>.two'), dv = two?.querySelector(':scope>.dv'), z = space(); if (!dv || z.port || dv.offsetHeight < 22 * (innerHeight / z.h)) return;
    const r = roster(me()), top = (n, f, u) => { const p = [...r].sort((a, b) => f(b.st || {}) - f(a.st || {}))[0], v = p ? f(p.st || {}) : 0; return v > 0 ? `<button class="tl" data-a="p|${p.id}"><span>${esc(nm(p))}</span><em class="w2">${v.toLocaleString('en-US')} ${n}</em></button>` : ''; };
    const b = top('pass yd', s => s.py || 0) + top('rush yd', s => s.ry || 0) + top('rec yd', s => s.rcy || 0) + top('tackles', s => s.tk || 0) + top('sacks', s => s.sk || 0) + top('picks', s => s.int || 0); if (!b) return;
    const col = document.createElement('div'); col.className = 'col'; dv.replaceWith(col); col.append(dv); col.insertAdjacentHTML('beforeend', pn('Your leaders', b, 'ldh'));
    const a = col.querySelectorAll('.ldh .tl'); let left = a.length; while (m.scrollHeight > m.clientHeight + 1 && left > 2) a[--left].remove(); if (m.scrollHeight > m.clientHeight + 1) col.replaceWith(dv);
  },
  root: () => $('#modal').hidden ? $('#app') : $('#sheet'),
  typing: () => /INPUT|SELECT|TEXTAREA/.test(document.activeElement?.tagName || ''),
  // One step back: out of a player or dialog first, then toward Home, or toward the list of franchises before one is open.
  back() {
    if (!$('#game').hidden) return false; if (!$('#modal').hidden) { const b = $('#sheet.full .pg>:is(footer,header)>.ib'); b ? b.click() : ACT.close(); return true; }
    if (!L) { if (!UI.step) return false; if (UI.step === 'setup') ACT.cu('franchise'); else UI.step === 'team' ? nwPlain() ? ACT.cu('franchise') : ACT.step('setup') : ACT.step(''); return true; }
    if (UI.view === 'home') return false; const b = $('#app .pg>:is(footer,header)>.ib'); b ? b.click() : ACT.view('home'); return true;
  },
  // Redrawing a screen replaces its buttons. Whoever is using the keyboard keeps the button they were on.
  keepFocus(draw) { const a = document.activeElement?.dataset?.a; draw(); if (a && !this.root().contains(document.activeElement)) [...this.root().querySelectorAll('[data-a]')].find(e => e.dataset.a === a)?.focus({ preventScroll: true }); },
};
Menus.setSize(Menus.size());
ACT.msize = v => { Menus.setSize(v); redraw(); };
{ const draw = render, open = screen; render = () => Menus.keepFocus(() => { draw(); if (L) Menus.fitHome(); }); screen = f => Menus.keepFocus(() => open(f)); }
// Number keys press the buttons along the bottom that open a screen, never one that plays, signs or moves the calendar. Escape goes back.
document.addEventListener('keydown', e => {
  if (e.ctrlKey || e.metaKey || e.altKey || !$('#game').hidden || Menus.typing()) return;
  if (e.key === 'Escape' && $('#modal').hidden) { if (!e.defaultPrevented) Menus.back(); return; } if (!/^[1-9]$/.test(e.key)) return;
  const b = [...Menus.root().querySelectorAll('.pg .tiles>button,.pg>.gptabs>button,.pg>footer>button:not(.ib)')][e.key - 1]; if (b && Menus.NAV.test(b.dataset.a)) b.click();
}, true);
// The browser's or phone's back button takes one step back in the menus. Leaving the game takes a second press.
if (window.top === window) {
  const arm = () => { try { if (!history.state?.rb2) history.pushState({ rb2: 1 }, ''); } catch (e) { } };
  document.addEventListener('click', () => setTimeout(arm, 0)); addEventListener('popstate', () => { if (Menus.back()) arm(); else if (L) toast('Your franchise is saved. Go back again to leave.'); });
}
