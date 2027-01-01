// Phones play sideways. Loaded in the head, before anything is drawn. Computers and tablets are left alone: PH.on is false there.
// - Held sideways, every phone gets a page at least PH.WIDE wide (the browser scales it to the glass), so small phones see the same pages as big ones.
// - Held upright, #turn covers the game and asks to turn the phone. Android can turn it for you (full screen, then a lock). iPhones have no such lock.
const PH = {
  WIDE: 844, up: false, stay: false, long: Math.max(screen.width, screen.height), // the long side of the glass: js/ui.js later takes the name screen
  // The short side of the glass tells a phone from a tablet. The primary pointer is a finger on both.
  on: typeof matchMedia === 'function' && matchMedia('(pointer:coarse)').matches && Math.min(screen.width, screen.height) < 600,
  port: () => matchMedia('(orientation:portrait)').matches,
  apple: () => /iPhone|iPod/.test(navigator.userAgent),
  canLock: () => !!(document.fullscreenEnabled && document.documentElement.requestFullscreen && screen.orientation?.lock),
  full: () => !!document.fullscreenElement,
  fit() {
    if (!PH.on) return; const long = Math.max(screen.width, screen.height), w = PH.port() || long >= PH.WIDE ? 'device-width' : PH.WIDE, m = document.querySelector('meta[name=viewport]'), c = `width=${w}${w === PH.WIDE ? '' : ', initial-scale=1'}, viewport-fit=cover`;
    if (m && m.content !== c) m.content = c;
    const was = PH.up; PH.up = PH.port() && !PH.stay; document.documentElement.classList.toggle('td-turn', PH.up); if (PH.up && !was) PH.hold();
  },
  // The ball stops while the phone is upright (F.loop in js/safety.js asks PH.up). The other team's drive waits too. A live game goes on: somebody else is in it.
  hold() { try { if (typeof Game === 'undefined' || $('#game').hidden || LV.on || !$('#modal').hidden) return; if (Game.G && Game.G.poss !== Game.mine && !Game.G.over && F.st === 'idle' && $('#panel .drive.full')) { Game.paused = true; clearTimeout(Game.tm); Game.oppDraw(); } } catch (e) { } },
  async turn() { try { await document.documentElement.requestFullscreen({ navigationUI: 'hide' }); } catch (e) { } try { await screen.orientation.lock('landscape'); } catch (e) { const t = document.querySelector('#turn'); if (t && PH.up) t.classList.add('no'); } },
  // Android: the browser's own bars take a fifth of a phone held sideways. One button on the home page and one in the game menu puts them away, or brings them back.
  bars() {
    if (!PH.canLock()) return; const n = PH.full() ? 'Leave full screen' : 'Full screen', put = (box, cl, icon) => { if (!box) return; let b = box.querySelector('[data-turn=full]'); if (!b) { b = document.createElement('button'); b.type = 'button'; b.className = cl; b.dataset.turn = 'full'; b.innerHTML = icon + '<span></span>'; box.append(b); } const t = b.lastChild; if (t.textContent !== n) t.textContent = n; };
    put(document.querySelector('#hs>.hsfoot'), '', '<svg class="mcicon" viewBox="0 0 11 11" fill="currentColor" aria-hidden="true"><path d="M0 0h4v2H2v2H0zM7 0h4v4H9V2H7zM0 7h2v2h2v2H0zM9 7h2v4H7V9h2z"/></svg>'); put(document.querySelector('#sheet .dlg>.gmn'), 'v2btn', '');
  },
  leave() { try { document.exitFullscreen()?.catch?.(() => { }); } catch (e) { } },
  // The rail is longer than a phone is high. It stays where it was scrolled to, and the open page is always in sight.
  rail() { for (const n of document.querySelectorAll('.mcnav,.fonav')) { const k = n.getAttribute('aria-label') || '', s = n.querySelector('[aria-current=page],.selected,.foon'); if (!n.tdOn) { n.tdOn = 1; n.scrollTop = PH.at[k] || 0; n.addEventListener('scroll', () => { PH.at[k] = n.scrollTop; }, { passive: true }); } if (s) { const y = s.offsetTop - n.offsetTop; if (y < n.scrollTop || y + s.offsetHeight > n.scrollTop + n.clientHeight - 24) n.scrollTop = y - n.clientHeight / 2; } } }, at: {},
  page() {
    const e = document.createElement('div'), how = PH.apple() ? 'Nothing happens? Swipe down from the top right corner and tap the lock with the arrow, so it is off.' : 'Nothing happens? Swipe down from the top and switch on Auto-rotate.';
    e.id = 'turn'; e.setAttribute('role', 'dialog'); e.setAttribute('aria-label', 'Turn your phone sideways');
    e.innerHTML = `<svg viewBox="0 0 120 120" aria-hidden="true"><g class="tnp"><path d="M40 16h40v88H40z"/><path class="tns" d="M45 26h30v66H45z"/><path class="tnb" d="M53 58h14v2h3v4h-3v2H53v-2h-3v-4h3z"/></g></svg><h1>Turn your phone sideways</h1><p>Throwback TD is played sideways, menus and all.</p>${PH.canLock() ? '<button type="button" class="tnmain" data-turn="go">Turn it for me</button>' : ''}<p class="tnhow">${how}</p><button type="button" class="tnstay" data-turn="stay">My phone can’t turn, play upright</button>`;
    document.body.append(e);
  },
};
if (PH.on) {
  document.documentElement.classList.add('td-phone'); PH.fit(); matchMedia('(orientation:portrait)').addEventListener?.('change', PH.fit); addEventListener('resize', PH.fit);
  document.addEventListener('fullscreenchange', PH.bars); document.addEventListener('click', x => { const k = x.target.closest('[data-turn]')?.dataset.turn; if (k === 'go') PH.turn(); if (k === 'full') PH.full() ? PH.leave() : PH.turn(); if (k === 'stay') { PH.stay = true; PH.fit(); } });
  document.addEventListener('DOMContentLoaded', () => { PH.page(); PH.fit(); const m = new MutationObserver(() => { PH.rail(); PH.bars(); }); for (const k of ['#app', '#sheet']) m.observe(document.querySelector(k), { childList: true }); PH.bars(); }); const l = document.querySelector('link[rel=manifest]'); if (l) l.href = 'manifest-phone.webmanifest'; // on the home screen of an Android phone it opens sideways
}
