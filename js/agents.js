// Free agency in every mode, drawn one way: a page of player cards, one cap bar, one player at a time.
//  - KS asked for the simplicity of an old arcade football game: cards with a face, a rating and a price, press one, sign him. No side menu, no overview.
//  - Franchise (in season and in the three waves), online leagues (first come first served, and the secret offers) and the clubs that want you in My
//    Career all use faFrame, faCard and faMan. Only the drawing lives here: prices, talks, offers and limits are the functions they always were.
//  - What most people do not need every time (best at each position, signings, search by name, who runs the offseason) is behind "More".
const FA = { at: 0, sec: '', q: '', id: 0, sort: '' };
const faOL = () => !!L?.online && OL.open(), faWave = () => L.phase === 'off' && /^fa/.test(L.stage) ? +L.stage[2] : 0, faMe = () => faOL() ? OL.tid : me();
const faPos = () => (faOL() ? ogUI().pos : UI.sub.fa) || 'All', faQ = () => faOL() ? ogUI().q : FA.q, faDraw = () => faOL() ? olDraw() : render();
const faNeg = p => { const n = p.neg, now = clockNow(); return n && n.c !== undefined && now >= n.c && now - n.c < 4 ? n : null; }; // talks that are still going, without starting any
const faAsk = p => faOL() ? ofAsk(p) : !inWave(p) && faNeg(p)?.ask || askFor(p, me()), faBid = p => !faWave() ? null : faOL() ? ogBid(p.id) : L.offers[p.id];
const faOffered = () => !faWave() ? 0 : faOL() ? sum(ogBids(), b => b.sal) : offersTotal(), faLater = p => faWave() && waveOf(p) > faWave();
function faShut() { // why nobody can be signed right now, or nothing
  if (faOL()) return faWave() ? olHand(OL.tid) ? '' : 'The computer runs your offseason.' : oeCan.open(OL.tid);
  return L.phase === 'off' && ['review', 'retire', 'coach', 'scout', 'tag', 'resign'].includes(L.stage) ? 'Opens after teams have re-signed their players' : faWave() && L.waveDone ? 'This wave is over' : '';
}

// ==== parts ====
const faNow = () => { const W = innerWidth, H = innerHeight, cols = W < 600 ? 3 : 5; return { cols, rows: W > H ? 2 : clamp(Math.floor((H - 250) / (W < 600 ? 172 : 230)), 2, 4) }; };
// o: a (what a press does), pos, col, art, mark, markc, name, num, tab, on (your offer), dim
const faCard = o => `<button class="fac ${o.on ? 'facon' : ''} ${o.dim ? 'facdim' : ''}" data-a="${o.a}"><span class="facin"><span class="facart" style="--pc:${o.col}"><i>${o.pos}</i>${o.mark ? `<u class="${o.markc || ''}">${o.mark}</u>` : ''}${o.art}</span><b>${o.name}</b><strong>${o.num}</strong></span><em>${o.tab}</em></button>`;
const faMan1 = (p, o) => faCard({ pos: foSpot(p), col: POS_COL[p.pos], art: face(p), name: esc(p.ln), num: polOverall(p), ...o });
const faBtn = (a, t, c = '') => `<button class="fob ${c}" data-a="${a}">${t}</button>`;
function faCap() {
  const t = faMe(), used = capUsed(t), off = faOffered(), bad = used > CAP + .01, w = v => clamp(v / CAP * 100, 0, 100).toFixed(1);
  return `<button class="rbcap ${bad ? 'rbbad' : ''}" data-a="${faOL() ? 'oego|deals' : 'fogo|deals'}"><small>Salary cap ${money(used)} / ${money(CAP)}${off ? `, ${money(off)} offered` : ''}</small><span><i style="width:${w(used)}%"></i>${off ? `<i class="rboff" style="width:${w(Math.min(off, Math.max(0, CAP - used)))}%"></i>` : ''}</span></button>`;
}
const faRoster = () => { const t = faMe(), n = roster(t).length - irN(t); return faBtn(faOL() ? 'oltab|team' : 'view|roster', `Roster&nbsp;<span class="${n > ROSTER ? 'badc' : ''}">${n}/${ROSTER}</span>`); };
// The page: o.t title, sub, left and right (corners of the title row), note, body, back, foot
const faFrame = o => `<div class="fo fopage rb" style="--tc:${T(faMe()).c1};--tc2:${T(faMe()).c2}"><header class="rbhead"><div>${o.left || ''}</div><div class="rbt"><h1>${o.t}</h1>${o.sub ? `<p>${o.sub}</p>` : ''}</div><div class="rbr">${ddChip()}${o.right || ''}</div></header><main class="rbmain">${o.note || ''}${o.body}</main><footer class="rbbar"><button class="rbback" data-foback data-a="${o.back}" aria-label="Back">${icon('left', 24)}</button>${faCap()}${(o.foot || []).join('')}</footer></div>${faOL() ? olBusy() : ''}`;
function faGrid(a, card, none) { // one page of cards with an arrow on each side
  const { cols, rows } = faNow(), n = cols * rows, last = Math.max(0, Math.ceil(a.length / n) - 1), pg = clamp(Math.floor(FA.at / n), 0, last), ar = (d, k, t) => `<button class="ar" data-a="fapage|${d}" aria-label="${t}" ${d < 0 ? pg > 0 ? '' : 'disabled' : pg < last ? '' : 'disabled'}>${icon(k, 24)}</button>`; FA.at = pg * n; FA.n = n;
  return { at: last ? `${pg + 1} of ${last + 1}` : '', html: a.length ? `<div class="rbgrid ${last ? '' : 'rbone'}" style="--n:${cols};--r:${rows}">${ar(-1, 'left', 'Previous page')}<div>${a.slice(FA.at, FA.at + n).map(card).join('')}</div>${ar(1, 'right', 'Next page')}</div>` : foNone(none) };
}

// ==== the free agents ====
function faList() {
  const ol = faOL(), pos = faPos(), q = faQ().trim().toLowerCase(), w = faWave(), shut = faShut(), beats = foBeats(), key = ol + pos + q; if (FA.sort !== key) { FA.sort = key; FA.at = 0; }
  const all = (ol ? ofPool() : faPool()).filter(p => (pos === 'All' || p.pos === pos) && (!q || full(p).toLowerCase().includes(q))), bid = new Map(all.map(p => [p.id, faBid(p)])), pool = [...all.filter(p => bid.get(p.id)), ...all.filter(p => !bid.get(p.id))]; UI.list = pool.map(p => p.id);
  const g = faGrid(pool, p => { const b = bid.get(p.id), later = faLater(p); return faMan1(p, { a: 'fasee|' + p.id, on: !!b, dim: later, mark: p.inj ? 'Hurt' : later ? 'Later' : beats(p) ? 'Upgrade' : '', markc: p.inj ? 'rbred' : later ? 'rbdim' : '', tab: b ? `Offer ${money(b.sal)}` : money(faAsk(p).sal) }); }, q ? 'Nobody with that name is a free agent.' : 'Nobody is left here.');
  const hand = ol && olOffOn() && !olHand(OL.tid), res = ol && L.phase === 'off' && L.olfa?.y === L.year ? L.olfa.r[OL.tid] : null;
  return faFrame({
    t: 'Free agents', sub: q ? `Named “${esc(faQ().trim())}”` : hand ? '' : shut || (w ? ol ? `Round ${w} of 3. They choose when the commissioner moves on` : `Wave ${w} of 3. They answer when you end it` : ''), back: q ? 'faq|' : ol ? 'oltab|home' : 'view|home', right: `<span>${g.at}</span>`,
    left: `<select id="rbpos" aria-label="Position">${['All', ...POS].map(k => `<option value="${k}" ${k === pos ? 'selected' : ''}>${k === 'All' ? 'All positions' : POS_NAME[k]}</option>`).join('')}</select>`,
    note: hand ? `<p class="rbnote"><span>The computer runs your offseason.</span>${faBtn('oghand|1', 'I’ll do it myself', 'fogo')}</p>` : '', body: g.html,
    foot: [faRoster(), faBtn('famore', 'More'), res?.length ? faBtn('faans', 'Answers') : '', ...(ol ? [] : foBar([L.final?.length ? btn('wave', `Final offers (${L.final.length})`, 'on') : w && L.waveDone ? btn('wave', 'Results') : '', ...advOff()]))],
  });
}
function faBest() { // the best man at each position. Before teams have re-signed their players: the best who may be on the way
  const early = L.phase === 'off' && L.stage === 'resign' && !faOL(), pool = early ? Object.values(L.pl).filter(p => p.tid === -1 || p.tid >= 0 && p.con?.yrs === 0).sort((a, b) => raw(b) - raw(a)) : faOL() ? ofPool() : faPool(), beats = foBeats(), heat = L.phase === 'off' && L.heat, a = POS.map(k => pool.find(p => p.pos === k)).filter(Boolean);
  const g = faGrid(a, p => faMan1(p, { a: (faOL() ? 'ofneed|' : 'fapos|') + p.pos, mark: beats(p) ? 'Upgrade' : '', tab: money(faAsk(p).sal) + (heat && Math.abs(heat[p.pos] - 1) >= .02 ? ` <small>${pctW(heat[p.pos])}</small>` : '') }), 'Nobody is left.');
  return faFrame({ t: 'Best at each position', sub: early ? 'Some of them will still re-sign with their teams' : heat ? 'The percentage is what the market adds to the price' : 'Press one to see everybody at his position', back: 'falist', right: `<span>${g.at}</span>`, body: g.html, foot: [faRoster()] });
}
function faSigned() {
  const ol = faOL(), a = [...(ol ? L.olsig || [] : []).map(x => ({ p: P(x.p), t: x.t, s: x.s })), ...(L.deals || []).map(x => ({ p: P(x.p), t: x.t, s: x.s }))].filter(x => x.p); UI.list = a.map(x => x.p.id);
  const g = faGrid(a, x => faMan1(x.p, { a: (ol ? 'olcard|' : 'p|') + x.p.id, mark: x.t === faMe() ? 'Yours' : T(x.t).ab, markc: x.t === faMe() ? '' : 'rbdim', tab: money(x.s) }), ol ? 'Nobody has signed anywhere yet.' : 'The biggest signings of the offseason show up here.');
  return faFrame({ t: ol ? 'Latest signings' : 'Biggest signings', sub: a.length ? 'Who signed where, and for how much a year' : '', back: 'falist', right: `<span>${g.at}</span>`, body: g.html, foot: [faRoster()] });
}
V.agency = V.fa = () => { FA.sec = ''; return faList(); };
{ const old = V.money; V.money = () => { const f = { Market: faBest, Signed: faSigned }[UI.sub.mn]; if (!f) return old(); if (FA.sec !== UI.sub.mn) { FA.sec = UI.sub.mn; FA.at = 0; } return f(); }; }
Object.assign(OF, { home: faList, agents: faList, prices: faBest, signed: faSigned });
FO.f.d = 'Sign players';

// ==== one player ====
// o: p, t (title), art, col, facts [[name, value, class]], box (html on the right), msg, deal (steppers), note, foot, req, flip
function faShow(o) {
  const many = o.flip !== 0 && UI.list?.length > 1 && UI.list.includes(o.p?.id), ar = (d, k, t) => many ? `<button class="ar" data-a="faflip|${d}" aria-label="${t}">${icon(k, 24)}</button>` : ''; if (o.p) FA.id = o.p.id;
  modal(`<div class="fo rbp" ${o.req ? `data-required="${o.req}"` : ''}><header class="rbhead"><div></div><div class="rbt"><h1>${o.t}</h1></div><div></div></header><div class="rbman ${many ? '' : 'rbno'}">${ar(-1, 'left', 'Previous player')}<div class="rbboxes"><section class="rbbox"><div class="rbwho" style="--pc:${o.col}">${o.art}${o.nums || ''}</div><dl>${o.facts.filter(Boolean).map(([k, v, c]) => `<div><dt>${k}</dt><dd class="${c || ''}">${v}</dd></div>`).join('')}</dl></section><section class="rbbox">${o.box}</section></div>${ar(1, 'right', 'Next player')}</div>${o.msg ? `<blockquote>${o.msg}</blockquote>` : ''}${o.deal ? `<div class="rbdeal">${o.deal}</div>` : ''}${o.note ? `<p class="rbsay">${o.note}</p>` : ''}<footer class="rbbar">${o.req ? '' : `<button class="rbback" data-a="close" aria-label="Back">${icon('left', 24)}</button>`}${foBar(o.foot).join('')}</footer></div>`);
}
const faStep = (n, v, dn, up, c = '') => `<div class="rbstep"><small>${n}</small>${dn === undefined ? '' : `<button data-a="${dn}" aria-label="Less" ${dn ? '' : 'disabled'}>−</button>`}<b class="${c}">${v}</b>${up === undefined ? '' : `<button data-a="${up}" aria-label="More" ${up ? '' : 'disabled'}>+</button>`}</div>`;
const faPay = (n, sal, act) => { const k = sal > 10 ? 1 : .5; return faStep(n, money(sal), `${act}|-${k}`, `${act}|${k}`); }; // bigger steps for bigger money
const faYears = (act, y, lo = 1) => faStep('For how long', foYears(y), y > lo ? `${act}|${y - 1}` : '', y < 5 ? `${act}|${y + 1}` : '');
const faNums = p => `<div class="rbnums"><span><small>Overall</small><b>${polOverall(p)}</b></span><span><small>Potential</small>${faOL() ? upBar(p) : upBar(p, upsideTxt(p))}</span></div>`;
const faRates = p => `<h2>Ratings</h2>${Object.keys(WEIGHT[p.pos]).map(k => `<div class="rbatt"><span>${ATTR[k]}</span><i><i style="width:${clamp(p.att[k] * 10, 0, 100).toFixed(0)}%"></i></i></div>`).join('')}`;
function faFacts(p, room) { // what you need to know to say yes or no
  const s = starterOf(p.pos), a = faAsk(p); return [['Age', p.age], ['Wants', `${money(a.sal)}, ${foYears(a.yrs)}`], ['Your cap room', money(Math.max(0, room)), room < a.sal ? 'badc' : ''], [`Your ${p.pos} now`, s ? `${esc(nm(s))}, ${polOverall(s)}` : 'Nobody', !s || raw(p) > raw(s) + .4 ? 'good' : ''], p.inj && ['Injury', `Out ${wks(p.inj.w)}`, 'badc'], !faOL() && p.lastTid === me() && ['Last team', 'Yours']];
}
const faWho = p => ({ p, t: `${foSpot(p)} <span>${esc(full(p))}</span>`, art: face(p), col: POS_COL[p.pos], nums: faNums(p), box: faRates(p) });

// ---- a franchise ----
{ const old = negCard; negCard = function (p, msg) {
  if (!p || p.tid !== -1 || L.online) return old(p, msg); const from = UI.from, wave = inWave(p), ask = faAsk(p), mine = L.offers?.[p.id], d = UI.deal?.p === p.id ? UI.deal : UI.deal = { p: p.id, sal: mine?.sal || priceFor(ask, mine?.yrs || ask.yrs), yrs: mine?.yrs || ask.yrs, hg: !!mine }; if (msg) d.hg = true;
  const shut = faShut(), open = waveOn(p), n = faNeg(p), gone = !wave && (grudge(p) ? 'You released him. He is not coming back this year.' : n && n.pat <= 0 ? 'His agent is not taking calls. Try again in a few weeks.' : ''), any = god('fa'), no = any ? '' : shut || gone, top = open && p.host ? bestBid(p) : null, room = capRoom(me()) - (wave ? offersTotal() - (mine?.sal || 0) : 0);
  faShow({ ...faWho(p), facts: [...faFacts(p, room), wave && !shut && (faLater(p) ? ['Decides', `In wave ${waveOf(p)}`] : top ? ['Best other offer', `${money(top.sal)}, ${foYears(top.yrs)}`] : ['Other teams', liveBids(p).length ? `${liveBids(p).length} want him` : 'None yet'])], msg: msg ? esc(msg) : '', note: no ? `${esc(no.replace(/\.$/, ''))}.` : '',
    deal: no || any ? '' : faYears('dyrs', d.yrs) + (d.hg ? faPay('Your offer a year', d.sal, 'dsal') : faStep('He asks a year', money(d.sal))) + (open && d.hg ? faStep('He will find it', strengthTag(p, d)) : ''),
    foot: [btn('p|' + p.id, 'Stats'), ...(any ? godFoot(p) : no ? mine && !shut ? [btn('pulloffer', 'Pull offer')] : [] : [open && L.hosts && !p.host ? btn('host|' + p.id, `Host a visit (${L.hosts})`) : '', mine ? btn('pulloffer', 'Pull offer') : '', d.hg ? '' : btn('dhag', wave ? 'Offer something else' : 'Haggle'), wave ? btn('sendoffer', `Offer ${money(d.sal)}`, 'go') : btn('senddeal', `${d.hg ? 'Offer' : 'Sign for'} ${money(d.sal)}`, 'go')])] }); UI.from = from;
}; }
const faResults = (t, a, foot, req) => modal(`<div class="fo rbp rbres" ${req ? `data-required="${req}"` : ''}><header class="rbhead"><div></div><div class="rbt"><h1>${t}</h1></div><div></div></header><div class="rbgot">${a.join('') || foNone('You made no offers.')}</div><footer class="rbbar">${foot}</footer></div>`);
{ const old = waveCard; waveCard = function () {
  if (L.final?.length) {
    const f = L.final[0], p = P(f.p), ask = Math.round(Math.min(MAX_SAL[p.pos], Math.max(f.sal * 1.08, p.host ? f.rs * 1.02 : 0)) * 10) / 10;
    return faShow({ ...faWho(p), req: 'final', flip: 0, facts: [['Leans toward', esc(T(f.tid).name)], ['They offer', p.host ? `${money(f.rs)}, ${foYears(f.ry)}` : 'He won’t say'], ['You offered', `${money(f.sal)}, ${foYears(f.yrs)}`], ['Your cap room', money(Math.max(0, capRoom(me())))]], note: `This is your last offer to him. ${esc(pullLine(p))}`, deal: `<label class="rbstep"><small>Millions a year</small><input type="number" id="fo0" step="0.1" min="1.5" max="${MAX_SAL[p.pos]}" value="${ask}"></label>`, foot: [btn('nofinal|0', 'Walk away'), btn('final|0', 'Send it', 'go')] });
  }
  if (!(L.phase === 'off' && /^fa/.test(L.stage) && L.waveDone)) return old();
  faResults(`Wave ${L.stage[2]} is over`, (L.waveRes || []).filter(r => P(r.p)).map(r => { const p = P(r.p); return faMan1(p, { a: 'p|' + p.id, on: r.t === 'yes', mark: r.t === 'yes' ? 'Signed' : '', tab: r.t === 'yes' ? `${foYears(p.con.yrs)}, ${money(p.con.sal)}` : esc(foCaps(r.x)) }).replace(/data-a="[^"]*"/, 'disabled'); }), faBtn('ackresults', 'Continue', 'fogo'), 'results');
}; }

// ---- an online league ----
ofSignCard = function () {
  const d = olUI().ofs, p = d && P(d.id); if (!p) return closeModal(); const no = oeCan.sign(p, OL.tid, d.y), stop = !!oeCan.open(OL.tid), sal = olPrice(p, OL.tid, d.y);
  faShow({ ...faWho(p), facts: faFacts(p, olRoomFor(p, OL.tid)), note: esc(no), deal: stop ? '' : faYears('ofyrs', d.y) + faStep('He asks a year', money(sal)), foot: [btn('olcard|' + p.id, 'Stats'), no ? '' : btn('ofsigngo', `Sign for ${money(sal)}`, 'go')] });
};
ogOffer = function () {
  const d = ogUI().deal, p = P(d.id); if (!p) return closeModal(); const b = ogBid(p.id), hand = olHand(OL.tid), no = hand ? olCan.bid(p, OL.tid, d) : 'The computer runs your offseason. Take over to make offers.', later = faLater(p), o = offerW(olLikes(p, OL.tid, d)); d.hg ??= !!b;
  faShow({ ...faWho(p), facts: [...faFacts(p, olRoomFor(p, OL.tid)), later ? ['Decides', `In round ${waveOf(p)}`] : ['Computer teams', p.bids && liveBids(p).length ? `${liveBids(p).length} want him` : 'None yet']], note: later && hand ? '' : esc(no),
    deal: !hand || later ? '' : faYears('ogyrs', d.yrs) + (d.hg ? faPay('Your offer a year', d.sal, 'ogsal') + faStep('He will find it', `<i class="${o[1]}">${o[0]}</i>`) : faStep('He asks a year', money(d.sal))),
    foot: [btn('olcard|' + p.id, 'Stats'), !hand ? btn('oghand|1', 'I’ll do it myself', 'go') : '', hand && b ? btn('ogdrop|' + p.id, 'Pull offer') : '', hand && !later && !d.hg ? btn('faoghag', 'Offer something else') : '', hand && !later && !no ? btn('ogsend', `Offer ${money(d.sal)}`, 'go') : ''] });
};

// ---- My Career: the clubs that want you ----
const faClubs = c => `<div class="fo rbclubs"><h2>You are a free agent</h2><p>Press a club to talk. Nothing is signed until you say so.</p><div class="rbgot">${c.offers.map((o, i) => { const t = T(o.t); return faCard({ a: 'qnopen|' + i, pos: esc(o.record), col: t.c1, art: helmet(t, 96), mark: o.t === me() ? 'Your club' : o.st === 'agreed' ? 'Agreed' : o.st === 'final' ? 'Last offer' : '', name: esc(t.name), num: foYears(o.yrs), tab: money(o.sal), on: o.st === 'agreed' }); }).join('')}</div>${c.moreY === L.year ? '' : faBtn('qnmore', 'Have your agent call more clubs')}</div>`;
function faTalks(k, o) { // js/qbdeal.js opens this for a club in free agency, and for a new deal with your own club
  const p = v2QB(), u = UI.qn, t = T(o.t), ext = k === 'ext', open = !o.st;
  faShow({ flip: 0, t: ext ? 'A new deal' : esc(tname(o.t)), art: helmet(t, 120), col: t.c1, facts: [[o.st === 'agreed' ? 'Agreed' : o.st === 'final' ? 'Last offer' : 'They offer', `${money(o.sal)} a year`], ['For', foYears(o.yrs)], !ext && ['Record', esc(o.record || recStr(t))], ['You are worth', `about ${money(qnWorth())}`], open && ['They listen to', o.pat === 1 ? 'One more offer' : `${o.pat} more offers`, o.pat === 1 ? 'badc' : '']],
    box: `<h2>${esc(gmOf(o.t).n)}</h2><p class="rbquote">“${esc(o.msg)}”</p>${open ? `<p>Ask for more and they may move toward you. Asking far too much costs two of their tries.${ext ? ` This replaces your old deal, so the ${plural(p.con.yrs, 'year')} left on it pull${p.con.yrs === 1 ? 's' : ''} the price ${p.con.sal < qnWorth() ? 'down' : 'up'}.` : ''}</p>` : ''}`,
    deal: open ? faYears('qnyrs', u.yrs, ext ? Math.min(5, p.con.yrs + 1) : 1) + faPay('You ask a year', u.sal, 'qnsal') : '', foot: [open ? btn('qnask', `Ask for ${money(u.sal)}`) : '', btn('qnsign|' + k, `Sign for ${money(o.sal)}`, 'go')] });
}

// ==== getting around ====
Object.assign(ACT, {
  fapage(d) { FA.at = Math.max(0, FA.at + +d * (FA.n || 10)); faDraw(); },
  fasee(id) { const p = P(+id); if (!p) return; UI.from = null; if (faOL()) return faWave() ? ACT.ogoffer(id) : ACT.ofsign(id); UI.deal = null; negCard(p); },
  faflip(d) { const a = UI.list || [], i = a.indexOf(FA.id); for (let k = 1; k <= a.length; k++) { const p = P(a[(i + +d * k + a.length * k) % a.length]); if (p?.tid === -1) return ACT.fasee(p.id); } },
  falist() { FA.at = 0; if (faOL()) return ACT.ofgo('agents'); ACT.view('fa'); },
  faq(q) { q = String(q || ''); if (faOL()) Object.assign(ogUI(), { q, pos: 'All' }); else { FA.q = q; UI.sub.fa = 'All'; } closeModal(); if (faOL()) ACT.ofgo('agents'); else ACT.view('fa'); }, fafind() { ACT.faq($('#rbq')?.value || ''); },
  faoghag() { const d = ogUI().deal; if (d) { d.hg = true; ogOffer(); } },
  faans() { const men = Object.values(L.pl); faResults(`Answers in round ${L.olfa.w}`, (L.olfa.r[OL.tid] || []).map(([n, pos, ok, x]) => { const p = men.find(p => p.pos === pos && full(p) === n); return faCard({ a: '', pos: p ? foSpot(p) : pos, col: POS_COL[pos], art: p ? face(p) : '', name: esc(p ? p.ln : n), num: p ? polOverall(p) : '', on: !!ok, mark: ok ? 'Signed' : '', tab: esc(x) }).replace('data-a=""', 'disabled'); }), faBtn('close', 'Continue', 'fogo')); },
  famore() {
    const ol = faOL(), row = (a, b, s) => `<button data-a="${a}"><b>${b}</b><small>${s}</small></button>`;
    foDlg(`<h2>More</h2><div class="rbfind"><input id="rbq" type="search" placeholder="Search by name" aria-label="Search by name">${faBtn('fafind', 'Search', 'fogo')}</div><div class="foalso">${row(ol ? 'ofgo|prices' : 'fogo|market', 'Best at each position', 'One card for every position')}${row(ol ? 'ofgo|signed' : 'fogo|signed', ol ? 'Latest signings' : 'Biggest signings', 'Who signed where')}${ol ? olOffOn() && olHand(OL.tid) ? row('oghand|0', 'Let the computer do it', 'It runs the rest of your offseason') : '' : row('reals', 'Real players', 'Look up any NFL player') + row('view|more|auto', 'Auto settings', 'Let your assistant sign players')}</div>`, [btn('close', 'Close')]);
  },
});
for (const k of ['ofgo', 'oghand', 'reals']) { const old = ACT[k]; ACT[k] = function (...a) { if ($('#sheet .rbfind') || k === 'oghand' && $('#sheet .rbp')) closeModal(); if (k === 'ofgo') FA.at = 0; return old.apply(this, a); }; }
document.addEventListener('change', e => { if (e.target.id !== 'rbpos') return; FA.at = 0; if (faOL()) ogUI().pos = e.target.value; else UI.sub.fa = e.target.value; e.target.blur(); faDraw(); });
document.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.id === 'rbq') { e.preventDefault(); ACT.fafind(); } });
