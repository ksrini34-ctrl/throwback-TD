// Presentation pass: one place for each link, page titles that say where you are, and Escape that always goes one step back.
// Loaded last. Nothing here changes ratings, contracts, saves or the simulation.

// ---- League center: links that were repeated under every tab live under History only ----
const PV_LEAGUE_LINKS = ['c270hub|directory', 'r23champ', 'r23ach', 'v3summary', 'v3clips'];
const pvDrop = (h, a) => h.replace(new RegExp('<button[^>]*data-a="' + a.replace(/\|/g, '\\|') + '"[^>]*>[\\s\\S]*?</button>', 'g'), '');
{ const old = polLeagueBody; polLeagueBody = function () {
  let h = old(); for (const a of PV_LEAGUE_LINKS) h = pvDrop(h, a); h = h.replace(/<div class="v2row">\s*<\/div>/g, '');
  if (UI.polLeague !== 'history') return h;
  return h + polPanel('Records & archives', '<div class="v2row">' + polBtn('r23champ', 'Champions') + polBtn('c270hub|directory', 'Players & records') + polBtn('r23ach', 'Achievements') + polBtn('v3summary', 'Season card') + polBtn('v3clips', 'Saved highlights') + '</div>');
}; }

// ---- College: each page carries its own name, and leaving is in one place, at the top ----
const PV_COLLEGE = { roster: 'Roster & depth', strategy: 'Coaching', training: 'Development', recruit: 'Recruiting', schedule: 'Schedule', standings: 'Rankings', stats: 'Statistics', awards: 'Awards', history: 'Dynasty history', careerhistory: 'Career history', draft: 'NFL draft', settings: 'Settings' };
{ const old = collegeHub; collegeHub = function () {
  let h = old(); const n = PV_COLLEGE[UI.c260tab]; if (n) h = h.replace(/<h1>[^<]*<\/h1>/, '<h1>' + esc(n) + '</h1>');
  return h.replace(/<footer class="v2foot">\s*<button[^>]*data-a="c260exit"[^>]*>[^<]*<\/button>\s*<\/footer>/, '');
}; }

// ---- Starting a franchise: rosters and difficulty are picked on the first page, so the last page only says which players ----
{ const old = setupPage; setupPage = function (s) {
  let h = old(s); const at = h.indexOf('<main class="v2body">') + 21, cols = h.indexOf('<div class="v2setupcols">'); if (at < 21 || cols < at) return h;
  h = h.slice(0, at) + h.slice(cols);
  const setting = k => new RegExp('<div class="v2setting"><div><b>[^<]*</b><small>[^<]*</small></div><div class="v2row">(?:<button[^>]*data-a="nw\\|' + k + '\\|\\d+"[^>]*>[^<]*</button>)+</div></div>');
  h = h.replace(setting('diff'), '').replace(setting('gd'), '');
  const sum = polRow('Players', s.real ? 'Real NFL players' : 'Fictional players') + (s.real ? polRow('Start date', s.today ? 'Today · Week 16' : 'Start of season') : '');
  return h.replace(/(<h2>Game setup<\/h2>)/, '$1' + sum);
}; }

// ---- Player page: pin, compare and biography are part of the page, so they stay when you switch tabs ----
{ const old = infoTab; infoTab = function (p, ...a) {
  const h = old(p, ...a); if (L.college) return h;
  return h + '<div class="pol-actions">' + (v2Franchise() ? polPinButton(p) : polBtn('polcompare|' + p.id, 'Compare')) + polBtn('r23playerbio|' + p.id, 'Milestones') + '</div>';
}; }
{ const old = ACT.p; ACT.p = id => {
  old(id); const m = document.querySelector('#sheet.full main'); if (!m) return;
  for (const e of [...m.children]) if (e.matches('.v2btn[data-a^="r23playerbio"]') || e.matches('.pol-actions') && e !== m.querySelector('.pol-actions')) e.remove();
}; }

// ---- Escape and the back button ----
// On a page over the page, Escape presses that page's own back button. ACT.close() used to reopen the same team page.
document.addEventListener('keydown', e => {
  if (e.key !== 'Escape' || e.defaultPrevented) return;
  if (!$('#modal').hidden) {
    if (requiredOpen() || POL.batch) return;
    const b = pvBackButton(); if (!b) return;
    e.preventDefault(); e.stopImmediatePropagation(); b.click(); return;
  }
  // During a game Escape opens the game menu, and closes it again.
  if (!$('#game').hidden && L && !Tut.on) { const b = [...document.querySelectorAll('#sb [data-a="menu"],#panel [data-a="menu"]')].find(x => x.offsetParent && !x.disabled); if (b) { e.preventDefault(); e.stopImmediatePropagation(); b.click(); } }
}, true);
function pvBackButton() {
  const s = $('#sheet'), full = s.classList.contains('full'), shown = q => [...s.querySelectorAll(q)].filter(b => b.offsetParent && !b.disabled);
  return (full ? shown('.pg>:is(footer,header)>.ib')[0] || shown('.hsset>.v2head>.hsback')[0] || shown('.v2foot>[data-a]').find(b => /^(Back|Done|Cancel|Close|All conferences|Keep)\b/i.test(b.textContent.trim())) : shown('.dlg .ui-back')[0] || shown('.dlg>.ui-x')[0]) || null; // pop-ups: js/uipass.js marks the way back
}
{ const old = Menus.back; Menus.back = function () {
  if (!$('#modal').hidden && !requiredOpen() && !POL.batch) { const b = pvBackButton(); if (b) { b.click(); return true; } }
  return old.call(this);
}; }

// ---- A click never throws you back to the top ----
// Pages are rebuilt after a click, which starts every scrolled area at the top again. Note where each one was before the click, and put it
// back if the same page is still showing. A new page (another title, or a page opened over this one) starts at the top as before.
const PV_ROOTS = ['app', 'sheet', 'game'];
const pvPage = () => $('#modal').hidden + PV_ROOTS.map(id => $('#' + id)?.querySelector('h1,h2')?.textContent.trim() || '').join('|');
const pvKind = e => e.tagName + (e.classList[0] ? '.' + e.classList[0] : '') + (e.dataset.s ? `[data-s="${e.dataset.s}"]` : '');
let pvKept = null;
function pvKeep() {
  const at = [];
  for (const id of PV_ROOTS) { const root = $('#' + id); if (!root) continue; for (const e of [root, ...root.querySelectorAll('*')]) if (e.scrollTop > 0 || e.scrollLeft > 0) { const k = pvKind(e); at.push({ e, root, k, n: e === root ? -1 : [...root.querySelectorAll(k)].indexOf(e), y: e.scrollTop, x: e.scrollLeft }); } }
  pvKept = { page: pvPage(), at, w: window.scrollY };
}
function pvPutBack() {
  const was = pvKept; pvKept = null; if (!was || was.page !== pvPage()) return;
  for (const s of was.at) { const e = s.n < 0 ? s.root : s.e.isConnected ? s.e : s.root.querySelectorAll(s.k)[s.n]; if (e && (e !== s.e || !e.scrollTop && !e.scrollLeft)) { e.scrollTop = s.y; e.scrollLeft = s.x; } }
  if (was.w && !window.scrollY) window.scrollTo(0, was.w);
}
for (const type of ['click', 'change']) { document.addEventListener(type, pvKeep, true); document.addEventListener(type, pvPutBack); }

// ---- Keyboard controls: press the key you want ----
document.addEventListener('keydown', e => {
  const k = e.target?.dataset?.r23Key; if (k === undefined || e.key === 'Tab' || e.key === 'Escape' || e.ctrlKey || e.metaKey || e.key === 'Unidentified') return;
  e.preventDefault(); e.stopImmediatePropagation(); const v = e.key.toLowerCase(); if (v !== ' ' && !/^(shift|enter|[a-z0-9])$/.test(v)) return nope('Use a letter, digit, Space, Enter or Shift.');
  e.target.value = v === ' ' ? 'space' : v;
}, true);
{ const old = ACT.r23keys; ACT.r23keys = () => { old(); for (const e of document.querySelectorAll('[data-r23-key]')) { if (e.value === ' ') e.value = 'space'; e.setAttribute('autocomplete', 'off'); } }; }
{ const old = ACT.r23keysave; ACT.r23keysave = () => { const a = [...document.querySelectorAll('[data-r23-key]')]; for (const e of a) if (/^space$/i.test(e.value.trim())) e.value = ' '; old(); for (const e of document.querySelectorAll('[data-r23-key]')) if (e.value === ' ') e.value = 'space'; }; }

// ---- Loading a backup: say what is wrong in plain words ----
{ const old = ACT.dopaste; ACT.dopaste = () => {
  const v = $('#bk')?.value.trim(); if (!v) return nope('Paste your backup into the box first.');
  if (!/^(TTZ[12]:|\{)/.test(v)) return nope('That does not look like a backup.');
  try { JSON.parse(ttSaveDecode(v)); } catch (e) { return nope('That backup is incomplete. Copy all of it and try again.'); }
  old();
}; }
if (!L) render();
