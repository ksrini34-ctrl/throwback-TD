// The trade finder screen (KS, 2026-12-30), the same alone and in online leagues: what you give on the left, what every team would send on the
// right. Offers follow by themselves when the package changes. On a phone the two sides take turns. Only the drawing and the buttons live here:
// offers come from findOffers() (js/finder.js, js/tradevalue.js), and otFind() in js/oltrade.js holds them to the rules of an online league.
const TF = { side: 'give', job: 0, wait: 70 };
const tfPhone = () => typeof matchMedia === 'function' && matchMedia('(max-width:700px)').matches, tfDraw = () => OL.open() ? olDraw() : redraw();
const tfOnline = () => { const u = olUI(); return u.page === 'trades' && u.ts === 'find'; }, tfOpen = () => !!L && (OL.open() ? tfOnline() && !OL.busy : UI.view === 'trade' && UI.sub.ts === 'find');
// Asking 31 teams takes a moment, so the page is drawn first and the offers come in after the last change.
function tfAsk(run) { clearTimeout(TF.job); TF.job = setTimeout(() => { if (!tfOpen()) return; run(); tfDraw(); }, TF.wait); }
// What a package is worth, in picks: [an average first, second and third].
const tfWorth = v => { const [a, b, c] = [1, 2, 3].map(r => pickAt(r)(.5)); return v >= a * 1.7 ? `About ${Math.round(v / a)} first-round picks` : v >= a * 1.2 ? 'More than a first-round pick' : v >= a * .78 ? 'About a first-round pick' : v >= b * .72 ? 'About a second-round pick' : v >= c * .7 ? 'About a third-round pick' : 'Next to nothing'; };
const tfDeal = p => `Age ${p.age}, ${p.con?.yrs ? foYears(p.con.yrs) + ' left' : 'deal is over'}`;

// ---- what you give ----
function tfGive(o) {
  const has = new Set(o.give), A = o.give.map(asset).filter(Boolean), v = sum(A, fairOf), chip = a => `<button class="tfchip" data-a="${o.tog}|${a.id}" title="Take out of the package" aria-label="Take out ${esc(giveName(a.id))}">${isPick(a) ? `<b>R${a.r}</b><span>${a.y}</span>` : `${foChip(a.pos, foSpot(a))}<span>${esc(nm(a))}</span>${ovrHP(a)}`}<u aria-hidden="true">✕</u></button>`;
  const men = o.pos === 'Picks' ? [] : roster(me()).filter(p => o.pos === 'All' || p.pos === o.pos).map(p => [p, fairOf(p)]).sort((a, b) => b[1] - a[1]).map(x => x[0]), picks = ['All', 'Picks'].includes(o.pos) ? L.picks.filter(k => k.own === me() && !usedPick(k)).sort((a, b) => a.y - b.y || a.r - b.r) : [];
  const row = p => foRow(p, { a: `${o.tog}|${p.id}`, sel: has.has(p.id), note: tfDeal(p), tag: has.has(p.id) ? 'In' : justSigned(p) ? 'Just signed' : p.inj ? outT(p) : '', tagc: has.has(p.id) ? '' : p.inj && !justSigned(p) ? 'fored' : 'foquiet' });
  return `<section class="tfgive" aria-label="What you give"><div class="fot"><h2>You give</h2>${A.length ? foBtn(o.clear, 'Clear') : ''}</div>
    <div class="tftray">${A.length ? `<div class="tfchips">${A.map(chip).join('')}</div><p class="tfworth"><b>${tfWorth(v)}</b><small>${v >= MEGA ? 'Big enough for a mega deal' : 'Add more to get mega deals'}</small></p><div class="tfpower ${v >= MEGA ? 'tfbig' : ''}">${foMeter(v, MEGA * 2.5)}<i></i></div>` : '<p>Pick the players and picks you would send. Every team then says what it would give you.</p>'}</div>
    ${o.tabs}<div class="scr tflist" data-s="tf:give${o.pos}">${picks.length ? `<div class="fopicks">${picks.map(k => foPick(k, `${o.tog}|${k.id}`, { sel: has.has(k.id) })).join('')}</div>` : ''}${men.length ? foList(men.map(row), 1) : picks.length ? '' : foNone('Nobody here.')}</div></section>`;
}
function tfBlockSide() { // offers for your trade block: who is listed
  const a = myBlock().sort((x, y) => fairOf(y) - fairOf(x)); return `<section class="tfgive" aria-label="Your trade block"><div class="fot"><h2>Your trade block</h2>${foBtn('blkmine', 'Change')}</div><div class="tftray"><p>Offers for each player you have listed.</p></div><div class="scr tflist" data-s="tf:block">${a.length ? foList(a.map(p => foRow(p, { note: tfDeal(p) })), 1) : foNone('Nobody is listed yet.')}</div></section>`;
}

// ---- what they would send ----
// The best piece leads the card, everything else in the deal stands under it.
function tfCard(x, i, o, hero, beats) {
  const t = T(x.tid), A = x.theirs.map(asset).filter(Boolean), ps = A.filter(a => !isPick(a)).sort((a, b) => fairOf(b) - fairOf(a)), pk = A.filter(isPick), p = ps[0], room = hero ? roomAfter(me(), x.mine, x.theirs) : 0, up = q => beats(q) ? `<em class="good">${beats(q)}</em>` : '';
  return `<button class="tfcard ${hero ? 'tfhero' : ''}" style="--tc:${t.c1};--tc2:${t.c2}" data-a="${o.open}|${i}" aria-label="Open the offer from ${esc(tname(x.tid))}"><span class="tfteam">${helmet(t, hero ? 48 : 36)}<span class="fon"><b>${esc(t.name)}</b><small>${o.block ? 'for ' + esc(giveName(x.mine[0])) : recStr(t)}</small></span>${o.tag?.(x) || foStage(x.tid)}</span>
    <span class="tfval"><span>${o.tag?.(x) ? 'Fair value' : 'They value your side at'} <b>${tradeEval(x.tid, x.mine, x.theirs).get.toFixed(0)}</b></span><span>Cap after <b class="${roomAfter(me(), x.mine, x.theirs) < 0 ? 'badc' : ''}">${money(roomAfter(me(), x.mine, x.theirs))}</b></span></span>
    ${p ? `<span class="tflead">${face(p)}<span class="fon"><b>${esc(hero ? full(p) : nm(p))}</b><small>${foChip(p.pos, foSpot(p))} ${money(p.con?.sal || 0)}</small>${up(p)}</span>${ovrHP(p)}</span>` : ''}
    ${ps.length > 1 || pk.length ? `<span class="tfplus">${ps.slice(1).map(q => `<span class="tfman">${foChip(q.pos, foSpot(q))}<span class="fon"><b>${esc(nm(q))}</b><small>${money(q.con?.sal || 0)}</small></span>${ovrHP(q)}</span>`).join('')}${pk.map(k => `<span class="tfpick"><b>R${k.r}</b> ${k.y}${k.o !== k.own ? ' from ' + T(k.o).ab : ''}</span>`).join('')}</span>` : ''}
    ${hero ? `<span class="tfend"><small>Ages and contracts are on the trade table</small><i class="fob fogo">Open this deal</i></span>` : ''}</button>`;
}
function tfGet(o) {
  const a = o.offers, n = a?.length || 0, beats = foBeats(), big = (a || []).map((x, i) => [x, i]).filter(([x]) => x.big), rest = (a || []).map((x, i) => [x, i]).filter(([x]) => !x.big), card = ([x, i], k, all) => tfCard(x, i, o, all === big && !k, beats), box = (h, s, l) => l.length ? `<h3 class="tfh">${h} <small>${s}</small></h3><div class="tfcards">${l.map(card).join('')}</div>` : '';
  const body = o.none && !n ? foNone(o.none) : !o.give.length && !o.block ? foNone('Pick who you would give up, and what every team offers shows up here.') : !a ? '<p class="tfwait" role="status">Asking every team…</p><div class="tfcards" aria-hidden="true"><i class="tfghost tfhero"></i><i class="tfghost"></i><i class="tfghost"></i></div>' : (o.note ? foNote(o.note) : '') + box('Mega deals', 'the biggest name each team would send', big) + box(big.length ? 'More offers' : 'Offers', big.length ? 'several good pieces instead of one star' : 'the best one first', rest);
  return `<section class="tfget" aria-label="What they offer"><div class="fot"><h2>${!a ? 'You get' : n ? `${n} offer${n === 1 ? '' : 's'}` : 'You get'}</h2></div>${o.give.length || o.block ? o.wants : ''}<div class="scr tfoffers" data-s="tf:get${o.want}">${body}</div></section>`;
}
const tfView = o => { const n = o.offers?.length, sw = (k, t) => `<button class="${TF.side === k ? 'foon' : ''}" aria-pressed="${TF.side === k}" data-a="tfside|${k}">${t}</button>`; return `<div class="tfswitch" role="group" aria-label="Side of the deal">${sw('give', o.block ? 'Your block' : `You give${o.give.length ? ` (${o.give.length})` : ''}`)}${sw('get', `Offers${n ? ` (${n})` : ''}`)}</div><div class="tf tf-${TF.side}">${o.block ? tfBlockSide() : tfGive(o)}${tfGet(o)}</div>`; };
const tfNone = pos => pos !== 'All' ? `Nobody offers ${pos === 'Picks' ? 'only picks' : (/^[ILOR]/.test(pos) ? 'an ' : 'a ') + pos} for that. Try All.` : 'No team wants that package right now. Add a pick, or give up somebody better.', tfShut = 'The trade deadline has passed. Trades reopen after the season.';
const TF_WANT = POS.filter(x => x !== 'K'), tfFoot = o => tfPhone() && TF.side === 'give' && o.give.length ? [btn(o.clear, 'Clear'), btn('tfside|get', o.offers?.length ? `See ${o.offers.length} offers` : 'See offers', 'go')] : [];

// ---- a franchise of your own ----
function foFinder(s) {
  const block = UI.fnd === 'block', want = UI.sub.fp || 'All', pos = UI.sub.tp || 'All', give = block ? [] : s.mine, fresh = give.map(asset).find(a => !isPick(a) && (justSigned(a) || noTrade(a))), bad = tradeClosed() ? tfShut : fresh ? tradeProblem(s.tid, s.mine, []) : block && !myBlock().length ? 'Nobody of yours is on the trade block yet.' : '', some = give.length || block, ready = bad || !some || UI.fo?.key === offersKey(want);
  if (!ready && (!tfPhone() || TF.side === 'get')) tfAsk(() => offersNow(want));
  const o = { give, block, pos, want, offers: bad || !some ? [] : ready ? UI.fo.a : null, none: bad || (some && ready ? tfNone(want) : ''), tog: 'tr|mine', clear: 'tfclear', open: 'fopen', tabs: foPos('tp', pos, ['Picks']), wants: foPos('fp', want, ['Picks'], TF_WANT) };
  return foPage({ tab: 't', sec: block ? 'block' : 'finder', up: block ? 'blkmine' : 'view|moves', key: 'finder', t: block ? 'Offers for your block' : 'Trade finder', sub: block ? 'Press an offer to open it' : L.phase === 'reg' && !tradeClosed() ? 'Trades close after week 12' : '', body: tfView(o), foot: tfFoot(o) });
}
FO.t.s[0][1].splice(2, 0, ['finder', 'Trade finder']); FO_GO.finder = () => ACT.trfind();
Object.assign(ACT, {
  trfind() { UI.tr ||= { tid: (me() + 1) % 32, mine: [], theirs: [] }; UI.fnd = ''; Object.assign(UI.sub, { fp: 'All', tp: 'All', ts: 'find' }); TF.side = UI.tr.mine.length ? 'get' : 'give'; ACT.view('trade'); },
  tfside(k) { TF.side = k; tfDraw(); }, tfclear() { UI.tr.mine = []; UI.sub.fp = 'All'; redraw(); }, otclear() { if (OL.busy || !OL.open()) return; Object.assign(olDeal(), { give: [], get: [] }); olUI().fp = 'All'; olDraw(); },
});
{ const old = ACT.blkfind; ACT.blkfind = function () { TF.side = 'get'; return old.call(this); }; }

// ---- an online league ----
OT.shop = OT.find = function () {
  const u = olUI(), s = olDeal(), want = u.fp || 'All', pos = s.pos || 'All', give = s.give, fresh = give.map(asset).find(x => !isPick(x) && justSigned(x)), bad = tradeClosed() ? tfShut : fresh ? `${esc(nm(fresh))} only just signed with you, so computer teams cannot trade for him yet.` : '', ready = bad || !give.length || u.fo?.key === otFindKey(give, want), swap = (h, a) => h.replace(/data-a="sub\|x\|/g, `data-a="${a}|`);
  u.ts = 'find'; if (!ready && (!tfPhone() || TF.side === 'get')) tfAsk(() => otFind([...give], want));
  const o = { give, pos, want, offers: bad || !give.length ? [] : ready ? u.fo.a : null, none: bad || (give.length && ready ? tfNone(want) : ''), tog: 'oladd|give', clear: 'otclear', open: 'otopen', tabs: swap(foPos('x', pos, ['Picks']), 'olpos'), wants: swap(foPos('x', want, ['Picks'], TF_WANT), 'otfpos'), tag: x => OL.who(x.tid) ? `<i class="fostage otman">${esc(OL.who(x.tid).name)}</i>` : '' };
  o.note = o.offers?.some(x => OL.who(x.tid)) ? 'Teams run by a person are only an idea of what is fair. You send them an offer, and they say yes or no.' : '';
  return otPage({ sec: 'find', key: 'finder', t: 'Trade finder', sub: otShut(), body: tfView(o), foot: tfFoot(o) });
};
{ const old = olDraw; olDraw = function (top) { old(top); if (!top && $('.otpage .tf')) placeScroll(); }; }
