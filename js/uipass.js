// 4.3: one pattern for every mode. Loaded last. Nothing here changes ratings, contracts, saves, trade prices or the simulation.

// ---- Buttons: the way back on the left, the main action on the right, Escape and the X do what Back does ----
// Every pop-up and page foot is marked after it is drawn (ui-bar, ui-back, ui-go, ui-bad); css/presentation.css places and colors the marks.
const UI_BACK = /^(back|cancel|close|keep|not (yet|now)|skip|wait|stay|no\b|leave it|later|never mind)/i, UI_ONWARD = /^(ok|okay|done|continue|got it|great|nice|back to the (game|field|bracket))\b/i;
const UI_ROWS = '.fodf,.row,.v2row,.pol-actions,.ombtns', uiWords = b => b.textContent.trim(), uiOut = b => /^(close|leave|pop|polclose)$/.test(b.dataset.a || '');
function uiBar(bar, btns) {
  const back = btns.find(b => UI_BACK.test(uiWords(b)) && !UI_ONWARD.test(uiWords(b))) || (btns.length > 1 ? btns.find(uiOut) : null), rest = btns.filter(b => b !== back);
  const main = b => b.matches('.go,.v2primary,.fogo'), bad = b => b.matches('.bad,.pol-danger,.plbad');
  bar.classList.add('ui-bar');
  // "Cancel" was sometimes the gold button. It never is now: gold is what you came to do.
  if (back) { back.classList.add('ui-back'); back.classList.remove('go', 'v2primary', 'fogo'); }
  for (const b of rest) if (bad(b)) b.classList.add('ui-bad');
  const go = rest.find(main) || rest.find(b => b.classList.contains('ui-bad')) || (rest.length === 1 ? rest[0] : null);
  if (go) { go.classList.add('ui-go'); if (!go.classList.contains('ui-bad')) for (const b of rest) if (b !== go) b.classList.remove('go', 'v2primary', 'fogo'); }
  return { back, go };
}
const uiKids = (e, all) => [...e.children].filter(x => x.matches('button') && (all || !x.matches('.pc,.tl,.nl,.forow,.msg,.ar')));
// The row of buttons that ends a pop-up. Loose buttons at the end get a row, and a button beside the title moves down into it.
function uiFoot(d) {
  const rows = [...d.querySelectorAll(UI_ROWS)].filter(r => r.children.length && [...r.children].every(x => x.matches('button')) && !r.closest('details,.xl,.gmn,.cxpick') && uiKids(r).some(b => uiOut(b) || UI_BACK.test(uiWords(b)) || b.matches('.go,.v2primary,.fogo,.bad,.pol-danger')));
  let bar = rows.pop(), box = d; while (box.children.length === 1 && box.firstElementChild.matches('div,section')) box = box.firstElementChild;
  if (bar && bar.nextElementSibling && !uiKids(bar).some(b => uiOut(b) || UI_BACK.test(uiWords(b)))) bar = null;
  const loose = [...(bar ? bar.parentElement : box).children].filter(b => b.matches('button') && (uiOut(b) || UI_BACK.test(uiWords(b)) || b.matches('.v2primary,.go') && !bar)), top = d.querySelector(':scope>.row.sp:first-child>button,:scope>.prk>header>button');
  const put = top && (uiOut(top) || top.matches('.go')) ? [...loose, top] : loose;
  if (put.length) { if (!bar) { bar = document.createElement('div'); bar.className = 'row end'; box.append(bar); } for (const b of put) bar.append(b); }
  return bar;
}
function uiDialog(d) {
  if (d.dataset.ui || d.querySelector('.rbp,.bxh')) return; // free agent cards and the box score keep their own layout
  d.dataset.ui = 1;
  const must = typeof requiredOpen === 'function' && requiredOpen() || d.querySelector('[data-required]'), bar = uiFoot(d); let back = null;
  if (bar) { const r = uiBar(bar, uiKids(bar, 1)); back = r.back; if (!bar.nextElementSibling) bar.classList.add('ui-end'); }
  // A short question is a small box, not a wide one.
  const body = [...d.children].filter(x => x !== bar); if (body.length && body.every(x => x.matches('h2,p,small')) && d.textContent.length < 420) d.classList.add('ui-ask');
  if (must || d.querySelector('.v2event,.moment') && !back && !d.querySelector('[data-a=close]')) return;
  const x = document.createElement('button'); x.className = 'ui-x'; x.type = 'button'; x.setAttribute('aria-label', 'Close'); x.innerHTML = '<svg viewBox="0 0 12 12" width="14" height="14" aria-hidden="true"><path d="M1 1l10 10M11 1L1 11" stroke="currentColor" stroke-width="2"/></svg>';
  const go = back || d.querySelector('[data-a=close]'); x.dataset.a = go ? go.dataset.a : 'close'; d.append(x); d.classList.add('ui-hasx');
}
const uiBackWord = s => { for (const b of s.querySelectorAll('.rbp .rbback')) b.textContent = 'Back'; };
function uiFeet(root) { for (const f of root.querySelectorAll('.pg>footer,.fofoot,.v2foot')) { const k = uiKids(f, 1); if (k.length && !f.dataset.ui) { f.dataset.ui = 1; uiBar(f, k); } } }
function uiDress() {
  const s = $('#sheet'); if (!s) return;
  if (s.classList.contains('full')) uiFeet(s); else { uiBackWord(s); for (const d of s.querySelectorAll(':scope>.dlg')) uiDialog(d); }
  uiFeet($('#app'));
}
if (typeof MutationObserver === 'function' && $('#sheet')) { const o = new MutationObserver(() => uiDress()); o.observe($('#sheet'), { childList: true }); o.observe($('#app'), { childList: true }); queueMicrotask(() => uiDress()); }

// ---- Home: one "Next" bar at the top of every mode, and one "More" group for what you only look at now and then ----
const uiEl = (tag, cl, html = '') => { const e = document.createElement(tag); e.className = cl; e.innerHTML = html; return e; };
function uiMore(box, parts, where) {
  if (!parts.length && !where) return; const d = uiEl('details', 'uimore', `<summary><b>More</b><span>Trophy room${parts.length ? ', news and stat leaders' : ''}</span></summary><div class="uimorein"></div>`), into = d.lastElementChild;
  d.open = !!UI.more; d.addEventListener('toggle', () => { UI.more = d.open; });
  const t = uiEl('button', 'uitrophy', `${hsIcon('cup')}<span><b>Trophy room</b><small>Championships, awards and achievements from every save</small></span>`); t.dataset.a = 'trm'; into.append(t, ...parts); box.append(d);
}
function uiHome() {
  const main = document.querySelector('#app #mc>:is(main,.v2body)'); if (!main || main.dataset.uihome || !L) return;
  const stage = main.querySelector('.clstage'), mc = main.querySelector(':scope>.mcstage,:scope>.cl>.mcstage'); if (!stage && !mc) return; main.dataset.uihome = 1;
  let bar = stage;
  if (stage) { const s = stage.querySelector('.clvs>small'); if (s) s.innerHTML = `<i class="uitag">Next</i> ${s.innerHTML}`; }
  else { const game = mc.querySelector('.v2match'); if (game) { bar = game; game.style.setProperty('--tc', getComputedStyle(mc).getPropertyValue('--mcteam') || T(me()).c1); mc.before(game); const s = game.querySelector('small') || game.querySelector('h2'); s?.insertAdjacentHTML('beforebegin', '<i class="uitag">Next</i>'); game.classList.add('uigame'); } }
  if (bar) { bar.classList.add('uinext'); const dd = main.querySelector('.ddmsg'); if (dd) { const w = uiEl('div', 'uinextwrap'); bar.before(w); w.append(bar, dd); } }
  const title = e => (e.querySelector('h2,h3')?.textContent || '').trim(), parts = [...main.querySelectorAll('.clbox,.v2panel,.pn,.gpsecondary')].filter(e => e.matches('.gpsecondary') || /^(league )?news$|leaders$/i.test(title(e)));
  for (const e of parts) if (e.matches('.gpsecondary')) { const b = uiEl('section', 'clbox', `<div class="clhd"><h2>${e.querySelector('summary').textContent}</h2></div>`); b.append(...e.querySelector('div').children); parts[parts.indexOf(e)] = b; e.remove(); }
  const box = main.querySelector('.gph') || main; uiMore(box, parts, 1); const gm = box.querySelector(':scope>.gpmore'); if (gm) box.append(gm);
  for (const c of main.querySelectorAll('.cltwo,.mccols')) { const k = [...c.children].filter(x => x.children.length); if (k.length < 2) c.classList.add('uione'); }
}
// Title page: your last save is the bar, and Trophy room and Highlights are behind More.
function uiTitle() {
  const hs = document.querySelector('#app>#hs.hstitle'); if (!hs || hs.dataset.ui) return; hs.dataset.ui = 1;
  const go = hs.querySelector('.hsrow.has>.hsgo'), foot = hs.querySelector('.hsfoot');
  if (go) { const row = go.parentElement, b = uiEl('div', 'hsbands uinextrow'); row.classList.remove('has'); row.before(b); b.append(go); }
  for (const g of hs.querySelectorAll('.hsgo')) { const s = g.querySelector('small'); if (s) s.innerHTML = '<i class="uitag">Next</i>'; g.querySelector(':scope>.mcicon')?.replaceWith(uiEl('span', 'uigo', 'Continue')); }
  const extra = foot ? [...foot.querySelectorAll('[data-a=trm],[data-a=v3clips]')] : []; if (extra.length) { const b = uiEl('button', '', `${hsIcon('star')}<span>More</span>`); b.dataset.a = 'uimore'; extra.forEach(e => e.remove()); foot.append(b); }
}
ACT.uimore = () => { const row = (a, ic, t, d) => `<button class="uitrophy" data-a="${a}">${hsIcon(ic)}<span><b>${t}</b><small>${d}</small></span></button>`; modal(`<h2>More</h2><div class="uilist">${row('trm', 'cup', 'Trophy room', 'Championships, awards and achievements from every save')}${row('v3clips', 'v3clips', 'Highlights', 'The plays you saved')}</div>`); };
{ const old = uiDress; uiDress = function () { old(); try { uiHome(); uiTitle(); } catch (e) { console.warn('home', e); } }; }

// ---- Trades: what that team thinks he is worth, then your cap, then a fold with the rest ----
// The numbers are the trade rules' own (valueTo, tradeEval); only what is shown first is new. Used by the trade table and offers, alone and online.
{ const old = foSides; foSides = function (s, o = {}) {
  if (o.done) return old(s, o);
  const who = OL.open() && OL.who(s.tid), name = T(s.tid).name, ctx = dealCtx(s.mine, s.theirs), ev = s.mine.length + s.theirs.length ? withPicksPriced(() => tradeEval(s.tid, s.mine, s.theirs)) : null, beats = foBeats();
  const val = (a, give) => who ? isPick(a) ? pickValue(a) : playerValue(a) : valueTo(a, s.tid, give, ctx), all = withPicksPriced(() => ({ mine: s.mine.map(asset).filter(Boolean).map(a => [a, val(a, false)]), theirs: s.theirs.map(asset).filter(Boolean).map(a => [a, val(a, true)]) })), top = Math.max(20, ...all.mine.map(x => x[1]), ...all.theirs.map(x => x[1]));
  const side = k => {
    const us = k === 'mine', tid = us ? me() : s.tid, t = T(tid), A = all[k], out = s[k], inn = s[us ? 'theirs' : 'mine'], was = capRoom(tid), room = roomAfter(tid, out, inn), tot = ev && A.length ? us ? ev.get : ev.give : 0, cash = v => `<b class="${v < -.01 ? 'badc' : ''}">${v < -.01 ? '-' : ''}${money(Math.abs(v))}</b>`;
    const row = ([a, v]) => `<button class="uideal" data-a="${o.edit ? `tr|${k}|${a.id}` : isPick(a) ? '' : 'p|' + a.id}" ${o.edit ? `aria-label="Remove ${esc(giveName(a.id))}"` : ''}>${isPick(a) ? `<i class="fopos fopk">R${a.r}</i>` : foChip(a.pos, foSpot(a)) + face(a)}<span class="fon"><b>${esc(isPick(a) ? `${a.y} round ${a.r}` : full(a))}${isPick(a) ? '' : ` ${ovrHP(a)}`}</b>${foMeter(Math.max(0, v), top, v <= 0 ? 'badc' : '')}</span>${!isPick(a) && a.inj ? `<u class="fotag fored">${outT(a)}</u>` : !isPick(a) && !us && beats(a) ? '<u class="fotag">Upgrade</u>' : ''}<strong>${v <= 0 ? 'None' : v.toFixed(0)}<small>${who ? 'fair value' : 'value to them'}</small></strong>${o.edit ? '<u class="fox" aria-hidden="true">✕</u>' : ''}</button>`;
    const facts = A.filter(([a]) => !isPick(a)).map(([p]) => `<div><b>${esc(nm(p))}</b><span>Age ${p.age}, ${p.con?.yrs ? foYears(p.con.yrs) + ' left' : 'deal is over'}, ${money(p.con?.sal || 0)} a year${formulaTrade() ? `, ${playerValue(p).toFixed(1)} pts on the open market` : ''}</span></div>`).join(''), base = formulaTrade() && A.length ? `<div><b>Base trade value</b><span>${withPicksPriced(() => sum(A, ([a]) => isPick(a) ? pickValue(a) : playerValue(a))).toFixed(1)} pts</span></div>` : '';
    return `<section class="foside uiside" style="--tc:${t.c1};--tc2:${t.c2}"><header>${helmet(t, 40)}<span class="fon"><b>${us ? 'You send' : 'You get'}</b><small>${esc(tname(tid))}</small></span></header>
      ${A.length ? `<div class="uiworth"><span>${who ? 'Fair value' : us ? `What the ${esc(name)} think it is worth` : `What the ${esc(name)} want for it`}</span><b>${tot.toFixed(0)}</b></div>` : ''}${A.map(row).join('')}${!o.edit && !A.length ? foNone('Nothing') : ''}
      ${o.edit ? `<div class="foadd ${A.length ? '' : 'foempty'}"><button data-a="tradd|${k}|All">Add ${us ? 'your' : 'their'} players</button><button data-a="tradd|${k}|Picks">Add picks</button></div>` : ''}
      <div class="uicap"><span>${us ? 'Your' : 'Their'} cap room</span><span>${ev ? `${cash(was)} <i aria-label="to">→</i> ` : ''}${cash(room)}</span></div>
      ${facts || base ? `<details class="uifold" ${UI.trmore ? 'open' : ''}><summary>Ages, contracts and base value</summary>${facts}${base}</details>` : ''}</section>`;
  };
  return `<div class="fosides">${side('mine')}${side('theirs')}</div>`;
}; }
document.addEventListener('toggle', e => { if (e.target.matches?.('.uifold')) { UI.trmore = e.target.open; for (const d of document.querySelectorAll('.uifold')) if (d.open !== UI.trmore) d.open = UI.trmore; } }, true);

// Looking at a deal works out which teams buy or sell and keeps it on the team. In an online league that note must not differ between
// devices, so a look leaves the league as it was.
{ const old = foSides; foSides = function (...a) { if (!OL.open()) return old(...a); const was = L.teams.map(t => [t, 'stg' in t, t.stg, 'stw' in t, t.stw]); try { return old(...a); } finally { for (const [t, g, a1, w, b1] of was) { if (g) t.stg = a1; else delete t.stg; if (w) t.stw = b1; else delete t.stw; } } }; }

// ---- Phones ----
// A phone narrower than 844 gets an 844 wide page (js/sideways.js), which draws everything smaller, so there 44 px on the glass is more in the page.
function uiTap() { if (typeof PH === 'undefined' || !PH.on) return; document.documentElement.style.setProperty('--tap', clamp(Math.ceil(44 * Math.max(innerWidth, innerHeight, 1) / PH.long), 44, 56) + 'px'); }
if (typeof addEventListener === 'function' ) { uiTap(); addEventListener('resize', uiTap); }
