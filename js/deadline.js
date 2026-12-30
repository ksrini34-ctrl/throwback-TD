// Trade deadline day, in week 12 before the week is played: a clock that runs down, rumors, offers for you, and other teams' deals.
//  - Franchise: the day is noon to 4 PM. A minute of the day is 2 seconds (or half a second), and it only passes while a Trades, Free agency or
//    Contracts page is open and no pop-up is. When it is over, trades are closed. Skip the day and week 12 goes as it always did.
//  - The other teams' deals are found first (sellerDeal, needDeal), then leak as a rumor, then happen if nothing got in between. Take the player before that and
//    their deal is off. Everything is in L.ddl, so a day that was started goes on after a reload.
//  - Online leagues: the commissioner starts a real clock with one commissioner's move ('ddl', js/olboss.js). The rumors are made when that move is
//    replayed, so everybody reads the same ones. The offers of computer teams are made on your own device and are ordinary trades with the computer.
//  - The online clock is kept by the page (ddShut), never while moves are replayed or weeks are simmed: every trade that was made counts, on every device alike.
const DD = { MIN: 240, LATE: 180, SEC: [2, .5], hold: 0, skew: 0, last: 0, LEN: [[10, '10 minutes'], [30, '30 minutes'], [60, '1 hour'], [180, '3 hours'], [1440, '24 hours']] };
const ddWeek = () => !!L && !L.college && v2Franchise() && L.phase === 'reg' && L.week === 12 && omSet('dead');
const ddDay = () => ddWeek() && L.ddl?.y === L.year ? L.ddl : null; // the day, once it was started
const ddNow = () => Date.now() + DD.skew, ddLeft = () => { const d = ddDay(); return !d ? 0 : L.online ? Math.max(0, d.e - ddNow()) : Math.max(0, DD.MIN - d.t) * 60000; };
const ddRuns = () => !!ddDay() && ddLeft() > 0, ddShut = () => !DD.hold && !!ddDay() && ddLeft() <= 0, ddLate = () => { const d = ddDay(); return !!d && !L.online && d.t >= DD.LATE && d.t < DD.MIN; };
const ddCut = p => p.blk && ddLate() && p.tid !== me() ? .93 : 1; // the last hour: whoever is still on the block has to go
const ddTime = m => { m = Math.floor(m); const h = 12 + Math.floor(m / 60); return `${h > 12 ? h - 12 : h}:${String(m % 60).padStart(2, '0')} PM`; };
const ddClock = ms => { const s = Math.ceil(ms / 1000), p = n => String(n).padStart(2, '0'); return s >= 3600 ? `${Math.floor(s / 3600)}:${p(Math.floor(s / 60) % 60)}:${p(s % 60)}` : `${Math.floor(s / 60)}:${p(s % 60)}`; };
const ddOwn = (ids, tid) => ids.every(id => olHas(id, tid)), ddPieces = ids => andList(ids.map(asset).filter(Boolean).map(a => isPick(a) ? `a ${pickName(a)} pick` : `${full(a)} (${spotOf(a)}, ${ovrT(a)})`)) || 'nothing', ddOne = p => `${spotOf(p)} ${full(p)}`;

// ==== the day in a franchise ====
const ddSay = (k, x, o = {}) => { const d = L.ddl; d.log.unshift({ t: Math.floor(d.t), k, x, ...o }); if (d.log.length > 60) d.log.length = 60; DD.fresh = 1; if (!DD.quiet && UI.view !== 'deadline' && k !== 'rumor') toast(x); };
function ddStart() {
  refreshBlock(); const q = [], add = (k, n, a, b) => { for (let i = 0; i < n; i++) q.push([Math.round(a + (b - a) * Math.pow((i + rnd(.2, .9)) / n, .75)), k]); };
  add('deal', 7, 4, 222); add('snap', 3, 120, 236); add('offer', 6, 6, 226); add('ask', 3, 15, 200); add('sell', 4, 2, 170); add('need', 3, 10, 190);
  L.ddl = { y: L.year, t: 0, sp: 0, stop: 0, q: q.sort((a, b) => a[0] - b[0]), cook: [], off: [], log: [], id: 1 }; const sell = L.teams.filter(t => t.id !== me() && leanOf(t.id) < 0).length; ddSay('info', `The phones are open. ${sell} teams are willing to sell. Trades close at 4:00 PM.`);
}
// Two teams with a deal both would sign. As ids, so it can wait in the save.
function ddFind() { const s = withPicksPriced(() => chance(.7) ? sellerDeal() || needDeal() : needDeal() || sellerDeal()); return s && { a: s.a.id, b: s.b.id, A: s.p ? [s.p.id] : s.A.map(x => x.id), B: (s.ks || s.B).map(x => x.id), sale: s.p ? 1 : 0 }; }
const ddStar = c => [...c.A, ...c.B].map(P).filter(Boolean).sort((x, y) => playerValue(y) - playerValue(x))[0];
function ddStill(c) { // is that deal still possible?
  if (!ddOwn(c.A, c.a) || !ddOwn(c.B, c.b)) return false; const men = i => i.map(asset).filter(x => !isPick(x)), X = men(c.A), Y = men(c.B); return ![...X, ...Y].some(noTrade) && afterTrade(c.b, Y, X).cap <= CAP + .01 && afterTrade(c.a, X, Y).cap <= CAP + .01;
}
function ddMake(c) {
  const A = c.A.map(asset), B = c.B.map(asset), a = T(c.a), b = T(c.b), p = ddStar(c); c.sale ? sellerMove({ a, b, p: A[0], ks: B }) : aiMove(a, b, A, B); NEED.key = '';
  ddSay('deal', L.news.find(n => /^Trade: /.test(n.x)).x.replace(/^Trade: /, ''), { p: p?.id });
}
const ddBusy = () => new Set([...L.ddl.cook.flatMap(c => c.call ? [...c.mine, ...c.theirs] : [...c.A, ...c.B]), ...L.ddl.off.flatMap(o => [...o.mine, ...o.theirs])]);
function ddOffer(o, more = '') {
  const d = L.ddl; if (!o || d.off.length >= 4 || d.off.some(x => x.mine.some(i => o.mine.includes(i)))) return false; const it = { id: d.id++, till: Math.min(DD.MIN, Math.floor(d.t) + (ddLate() ? ri(12, 22) : ri(28, 50))), tid: o.tid, mine: o.mine, theirs: o.theirs }; d.off.push(it);
  ddSay('offer', `${more}${tname(o.tid)} ${does(o.tid, 'offer')} you ${ddPieces(o.theirs)} for ${ddPieces(o.mine)}.`, { tid: o.tid }); SND.play('tap'); return true;
}
// In the last hour teams get nervous, so you see the best of a few ideas.
const ddGain = o => nowVal(o.theirs) - nowVal(o.mine), ddCall = n => Array.from({ length: n }, () => makeCall(1)).filter(Boolean).sort((a, b) => ddGain(b) - ddGain(a))[0], ddGood = o => ddOwn(o.mine, me()) && ddOwn(o.theirs, o.tid) && !tradeProblem(o.tid, o.mine, o.theirs);
const DD_DO = {
  deal() { const c = ddFind(), p = c && ddStar(c); if (!p || ddBusy().has(p.id) || c.A.some(i => ddBusy().has(i))) return; const from = p.tid, to = from === c.a ? c.b : c.a, at = Math.min(DD.MIN - 1, Math.floor(L.ddl.t) + ri(9, 26)); L.ddl.cook.push({ ...c, at, p: p.id, from, to, ok: chance(.78) ? 1 : 0 }); ddSay('rumor', `${tname(to)} ${does(to, 'are')} closing in on ${ddOne(p)} of ${tname(from)}. Still time to beat that offer.`, { p: p.id, from, go: 1 }); },
  snap() { const c = ddFind(); if (c && !c.A.concat(c.B).some(i => ddBusy().has(i))) ddMake(c); },
  offer() { ddOffer(ddCall(ddLate() ? 4 : 1)); },
  ask() { const o = ddCall(1), p = o && P(o.mine[0]); if (!p) return; L.ddl.cook.push({ call: 1, at: Math.min(DD.MIN - 8, Math.floor(L.ddl.t) + ri(6, 16)), ...o, ok: chance(.75) ? 1 : 0 }); ddSay('rumor', `${tname(o.tid)} ${does(o.tid, 'have')} been asking around about your ${ddOne(p)}.`, { p: p.id }); },
  sell() { const a = Object.values(L.pl).filter(p => p.tid >= 0 && p.tid !== me() && !p.blk && p.pos !== 'K' && healthy(p) && !noTrade(p) && !v21CoreQB(p) && leanOf(p.tid) < 0 && nowOf(p) > 0 && playerValue(p) > 0 && (p.sold || 0) < clockNow()).sort((x, y) => playerValue(y) - playerValue(x)).slice(0, 40).filter(p => !ddBusy().has(p.id)); if (!a.length) return; const p = wpick(a, playerValue); p.blk = true; ddSay('rumor', `${tname(p.tid)} ${does(p.tid, 'are')} now listening to offers for ${ddOne(p)}.`, { p: p.id, from: p.tid, go: 1 }); },
  need() { const a = L.teams.filter(t => t.id !== me() && leanOf(t.id) > 0 && needsOf(t.id).length); if (!a.length) return; const t = pick(a), n = needsOf(t.id)[0]; ddSay('rumor', `${tname(t)} ${does(t, 'are')} calling around for help at ${POS_NAME[n].toLowerCase()}.`, { tid: t.id }); },
};
// One minute of the day.
function ddMinute() {
  const d = L.ddl, t = Math.floor(d.t);
  for (const c of d.cook.filter(c => c.at <= t)) {
    d.cook.splice(d.cook.indexOf(c), 1); if (c.call) { if (c.ok && ddGood(c)) ddOffer(c); continue; } const p = P(c.p);
    if (p && p.tid === me() && c.from !== me()) ddSay('info', `${tname(c.to)} ${does(c.to, 'come')} up empty: ${full(p)} is yours.`, { p: c.p }); else if (c.ok && ddStill(c)) ddMake(c); else if (p && p.tid === c.from) ddSay('info', `Talks about ${ddOne(p)} have broken down. He stays with ${tname(c.from)} for now.`, { p: c.p, go: 1, from: c.from });
  }
  if (t < DD.MIN) for (const o of [...d.off]) if (!ddGood(o)) { d.off.splice(d.off.indexOf(o), 1); ddSay('info', `The offer from ${tname(o.tid)} is off the table. One of the pieces moved or no longer fits.`); } else if (o.till <= t) { d.off.splice(d.off.indexOf(o), 1); ddSay('info', `${tname(o.tid)} ${does(o.tid, 'move')} on. You did not answer in time.`); }
  while (d.q.length && d.q[0][0] <= t) DD_DO[d.q.shift()[1]]();
  if (t === DD.LATE) ddSay('info', 'One hour left. Players still on the trade block now cost less, and offers do not stay open for long.');
  if (t >= DD.MIN) { d.off = []; d.cook = []; const n = d.log.filter(x => x.k === 'deal').length, y = d.log.filter(x => x.k === 'you').length; ddSay('info', `Trades are closed until after the season. ${n} ${n === 1 ? 'deal' : 'deals'} between other teams, ${y || 'none'} by you.`); news(`The trade deadline has passed after ${n + y} ${n + y === 1 ? 'deal' : 'deals'} on the last day.`, { big: 1 }); }
}
function ddPass(m) { // m minutes go by. Says whether anything happened.
  const d = L.ddl; DD.fresh = 0; while (m > 0 && d.t < DD.MIN) { const s = Math.min(m, 1 - d.t % 1), was = Math.floor(d.t); d.t = Math.min(DD.MIN, Math.round((d.t + s) * 1e6) / 1e6); m -= s; if (Math.floor(d.t) > was) ddMinute(); } if (DD.fresh) save(); return DD.fresh;
}
{ const old = doTrade; doTrade = function (tid, mine, theirs) { const on = !L.online && ddRuns(), x = on && `${tname(me())} ${does(me(), 'get')} ${ddPieces(theirs)} from ${tname(tid)} for ${ddPieces(mine)}.`, r = old(tid, mine, theirs); if (on) { const q = DD.quiet; DD.quiet = 1; try { ddSay('you', x, { p: theirs.find(i => P(i)) }); } finally { DD.quiet = q; } } return r; }; }

// ==== the day in an online league ====
CM.no.ddl = d => !Number.isInteger(d.min) || d.min < 0 || d.min > 2880 ? 'Pick a length.' : !omSet('dead') ? 'This league has no trade deadline.' : L.phase !== 'reg' || L.week !== 12 ? 'Deadline day is in week 12.' : !d.min && L.ddl?.y !== L.year ? 'The clock is not running.' : '';
CM.do.ddl = d => {
  const at = DD.at, was = L.ddl?.y === L.year ? L.ddl : null, len = d.min >= 120 ? `${Math.round(d.min / 60)} hours` : `${d.min} minute${d.min === 1 ? '' : 's'}`; if (!d.min) { delete L.ddl; return 'Called off the deadline clock. Trades stay open until the week is simmed.'; }
  if (was) { was.e = at + d.min * 60000; return `Moved the trade deadline. Trades now close in ${len}.`; }
  L.ddl = { y: L.year, s: at, e: at + d.min * 60000, m: d.min * 60000, r: ddRumors() }; return `Started trade deadline day. Trades close in ${len}.`;
};
CM_KIND.ddl = 'Deadline';
{ const old = cmMove; cmMove = function (m) { DD.at = +m.get?.at || 0; return old(m); }; }
{ const old = olApply; olApply = function (...a) { DD.hold++; try { return old(...a); } finally { DD.hold--; } }; } // what was made in time counts, whenever it is replayed
{ const old = olSim; olSim = async function (...a) { DD.hold++; try { return await old(...a); } finally { DD.hold--; } }; }
// Made by the move, so with the same dice everywhere: [kind, team, player or position]. Rumors about a team somebody runs are left out when they are shown.
function ddRumors() {
  const out = [], sell = shuffle(Object.values(L.pl).filter(p => p.tid >= 0 && p.pos !== 'K' && healthy(p) && !noTrade(p) && !v21CoreQB(p) && leanOf(p.tid) < 0 && nowOf(p) > 0)).sort((a, b) => playerValue(b) - playerValue(a)).slice(0, 24), need = shuffle(L.teams.filter(t => leanOf(t.id) > 0 && needsOf(t.id).length)), reb = shuffle(L.teams.filter(t => stageOf(t.id) === 'reb')), had = new Set();
  for (const p of shuffle(sell)) if (!had.has(p.tid) && out.length < 9) { had.add(p.tid); out.push(['sell', p.tid, p.id]); } for (const t of need.slice(0, 7)) out.push(['need', t.id, needsOf(t.id)[0]]); for (const t of reb.slice(0, 2)) out.push(['reb', t.id, 0]); return shuffle(out);
}
const DD_SAY = { sell: (t, x) => { const p = P(x); return p && p.tid === t && { x: `${tname(t)} ${does(t, 'are')} listening to offers for ${ddOne(p)}, ${ovrT(p)}.`, p: x, go: 1 }; }, need: (t, x) => ({ x: `${tname(t)} ${does(t, 'are')} calling around for help at ${POS_NAME[x].toLowerCase()}.`, tid: t, go: 2 }), reb: t => ({ x: `${tname(t)} would rather have picks than players.`, tid: t, go: 2 }) };
function ddHeard() { const d = ddDay(), at = clamp((ddNow() - d.s) / d.m, 0, 1), a = d.r.filter(r => !OL.who(r[1])); return a.map((r, i) => ({ r, f: Math.pow(i / a.length, .75) })).filter(o => o.f <= at).map(o => ({ ...(DD_SAY[o.r[0]](o.r[1], o.r[2]) || {}), at: d.s + o.f * d.m })).filter(o => o.x).reverse(); }
// Computer teams call you, one at a time, twice as often near the end. Kept on this device until answered.
const ddKey = () => `td-ddl-${OL.id}-${L.year}-${OL.tid}`, ddMine = () => { const k = ddKey(); if (DD.key !== k) { DD.key = k; try { DD.off = JSON.parse(localStorage.getItem(k)) || { at: 0, a: [] }; } catch (e) { DD.off = { at: 0, a: [] }; } } return DD.off; }, ddKeep = () => { try { for (const k of Object.keys(localStorage)) if (k.startsWith('td-ddl-') && k !== DD.key && !k.startsWith(`td-ddl-${OL.id}-${L.year}-`) && /-(\d+)-\d+$/.exec(k)?.[1] < L.year) localStorage.removeItem(k); localStorage.setItem(DD.key, JSON.stringify(DD.off)); } catch (e) { } };
const ddFits = o => ddOwn(o.mine, OL.tid) && ddOwn(o.theirs, o.tid) && !OL.who(o.tid) && !olProblem(OL.tid, o.tid, o.mine, o.theirs) && !olAsk(OL.tid, o.tid, o.mine, o.theirs), ddOpen = () => ddMine().a.filter(o => !o.done && o.till > ddNow() && ddFits(o));
function ddRing() { // time for the next call?
  const d = ddDay(), m = ddMine(), now = ddNow(), left = d.e - now, gap = clamp(d.m / 12, 45000, 5400000) * (left < d.m / 4 ? .5 : 1); if (!omSet('cpu') || now - m.at < gap) return false; m.at = now; m.a = m.a.filter(o => !o.done && o.till > now).slice(-3); let best = null;
  olAs(OL.tid, () => withPicksPriced(() => { for (let i = 0, n = 0; i < 12 && n < (left < d.m / 4 ? 3 : 1); i++) { const o = makeCall(1); if (!o || !ddFits(o) || m.a.some(x => x.mine.some(k => o.mine.includes(k)))) continue; n++; if (!best || ddGain(o) > ddGain(best)) best = o; } }));
  if (best) m.a.push({ id: Math.floor(now), till: Math.min(d.e, now + gap * 2.5), tid: best.tid, mine: best.mine, theirs: best.theirs }); ddKeep(); return best;
}
function ddSync() { if (DD.asked) return; DD.asked = 1; if (typeof fetch === 'function' && location.protocol !== 'file:') { const t0 = Date.now(); fetch('manifest.webmanifest', { method: 'HEAD', cache: 'no-store' }).then(r => { const t = Date.parse(r.headers.get('date')); if (t) { const s = t + 500 - (t0 + Date.now()) / 2; DD.skew = Math.abs(s) > 2000 ? s : 0; } }).catch(() => { }); } } // a device with a wrong clock

// ==== the clock ====
const ddPlays = () => ddRuns() && !L.online && !L.ddl.stop && $('#modal').hidden && $('#game').hidden && !document.hidden && !!document.querySelector('#app .fopage');
function ddShow() { const t = ddClock(ddLeft()); for (const e of document.querySelectorAll('[data-ddclock]')) if (e.textContent !== t) e.textContent = t; const d = ddDay(); if (!d) return; const now = document.getElementById('ddtime'), bar = document.getElementById('ddbar'), f = L.online ? clamp(1 - ddLeft() / Math.max(1, d.e - d.s), 0, 1) : d.t / DD.MIN; if (now && !L.online) now.textContent = ddTime(d.t); if (bar) bar.style.width = f * 100 + '%'; }
const ddTyping = () => /^(INPUT|SELECT)$/.test(document.activeElement?.tagName || '');
function ddDraw() { if (L.online) { if (olUI().page === 'trades' && !OL.busy && !ddTyping()) olDraw(); } else if (UI.view === 'deadline' || ['trade', 'moves'].includes(UI.view) && !ddTyping()) render(); }
function ddTick() {
  const now = Date.now(), dt = Math.min(1, (now - DD.last) / 1000); DD.last = now; if (!L || !ddDay()) { DD.was = 0; return; }
  if (L.online) {
    if (!OL.open()) return; ddSync(); const on = ddRuns(), page = olUI().page === 'trades' && olUI().ts === 'deadline'; ddShow(); if (DD.was === OL.id && !on) { DD.was = 0; toast('The clock ran out. Trades are closed.'); return ddDraw(); } DD.was = on ? OL.id : 0; if (!on || document.hidden || OL.busy || LV.on) return;
    const o = ddRing(), n = ddHeard().length + ':' + ddOpen().length, ch = DD.n !== undefined && DD.n !== n; DD.n = n; if (o && !page && $('#modal').hidden) toast(`${tname(o.tid)} ${does(o.tid, 'have')} a deadline offer for you.`); if ((ch || o) && page && $('#modal').hidden) olDraw(); return;
  }
  if (!ddPlays()) return; const f = ddPass(dt / DD.SEC[L.ddl.sp ? 1 : 0]); ddShow(); if (f) ddDraw();
}
setInterval(ddTick, 250);

// ==== the pages ====
const ddChip = () => { const d = ddDay(); return !d ? '' : `<button class="ddchip ${ddLeft() ? '' : 'ddoff'}" data-a="${L.online ? 'otgo' : 'fogo'}|deadline"><small>${ddLeft() ? 'Trades close in' : 'Trades are'}</small>${ddLeft() ? `<b data-ddclock>${ddClock(ddLeft())}</b>` : '<b>Closed</b>'}</button>`; };
const ddAdd = h => { const c = ddChip(); return c ? h.replace('<button class="focap"', c + '<button class="focap"') : h; };
{ const old = foPage; foPage = function (o) { return o.sec === 'deadline' ? old(o) : ddAdd(old(o)); }; } { const old = otPage; otPage = function (o) { return o.sec === 'deadline' ? old(o) : ddAdd(old(o)); }; }
const ddList = ids => ids.map(asset).filter(Boolean).map(a => isPick(a) ? `<li>${foChip('K', 'PICK').replace(/background:[^"]*/, 'background:#cfd6c4')}<b>${esc(pickName(a))}</b></li>` : `<li>${foChip(a.pos, foSpot(a))}<button data-a="${L.online ? 'olcard' : 'p'}|${a.id}"><b>${esc(full(a))}</b><small>${ovrT(a)}, age ${a.age}, ${money(a.con?.sal || 0)}</small></button></li>`).join('');
const ddCard = (o, till, act) => `<section class="ddoffer" style="--tc:${T(o.tid).c1}"><header>${helmet(T(o.tid), 40)}<span class="fon"><b>${esc(tname(o.tid))}</b><small>${till}</small></span></header><div class="ddsides"><div><small>You get</small><ul>${ddList(o.theirs)}</ul></div><div><small>You send</small><ul>${ddList(o.mine)}</ul></div></div><footer>${foBtn(`${act}|no|${o.id}`, 'No thanks')}${foBtn(`${act}|open|${o.id}`, 'Change it')}${foBtn(`${act}|yes|${o.id}`, 'Accept', 'fogo')}</footer></section>`;
const DD_TAG = { rumor: 'Rumor', deal: 'Deal', offer: 'Offer', you: 'Your deal', info: 'News' };
const ddHero = (clock, sub, acts, bar = 1) => `<section class="ddhero"><div class="ddbig"><small>${ddLeft() ? 'Trades close in' : 'Trade deadline'}</small>${clock}<p>${sub}</p></div><div class="ddacts">${acts}</div>${bar ? `<i class="ddline"><i id="ddbar" style="width:${bar * 100}%"></i></i>` : ''}</section>`;
V.deadline = () => {
  if (!ddWeek()) return V.moves(); const d = ddDay(), o = { tab: 't', sec: 'deadline', t: 'Trade deadline day' };
  if (!d) return foPage({ ...o, sub: 'Week 12, before your game', body: ddHero('<b class="ddtime">4:00 PM</b>', 'After that, nobody trades until the season is over.', foBtn('ddgo', 'Start deadline day', 'fogo'), 0) + `<div class="fotwo">${foBox('How it works', '<ul class="ddhow"><li>The day runs from noon to 4:00 PM, about eight minutes for you. You can pause it, speed it up or jump ahead.</li><li>The clock only runs while a Trades, Free agency or Contracts page is open.</li><li>Rumors come first, trades later. Move quickly and you can take a player before the other team gets him.</li><li>Offers to you run out. In the last hour players on the trade block cost less.</li></ul>')}${foBox('Skip it', foNote('Play your week 12 game and the day passes without you. Trades stay open until that game, and the other teams still make their moves.'))}</div>` });
  const left = ddLeft() > 0, row = x => { const p = x.p && P(x.p), go = left && x.go && p && p.tid === x.from; return `<div class="ddrow ${x.k === 'you' ? 'ddyou' : ''}"><time>${ddTime(x.t)}</time><u class="fotag ${x.k === 'you' || x.k === 'offer' ? '' : 'foquiet'}">${DD_TAG[x.k]}</u><p>${esc(x.x)}</p>${go ? foBtn('want|' + p.id, 'Make an offer') : ''}</div>`; };
  const you = d.log.filter(x => x.k === 'you'), deals = d.log.filter(x => x.k === 'deal'), facts = foFacts([['Your deals', you.length || 'None', 'Today'], ['Deals by others', deals.length || 'None', 'Today'], ['On the trade block', Object.values(L.pl).filter(p => p.blk && p.tid >= 0 && p.tid !== me()).length, ddLate() ? 'Lower prices now' : 'Players', left ? 'fogo|block' : '', ddLate() ? 'good' : ''], foSquad()]);
  return foPage({ ...o, sub: left ? d.stop ? 'The clock is paused' : 'The clock runs while you are on these pages' : 'Closed until after the season', body: ddHero(left ? `<b class="ddtime" data-ddclock>${ddClock(ddLeft())}</b>` : '<b class="ddtime">Closed</b>', left ? `It is <span id="ddtime">${ddTime(d.t)}</span>` : 'You can still sign free agents.', left ? foBtn('ddstop', d.stop ? 'Go on' : 'Pause', d.stop ? 'fogo' : '') + foBtn('ddfast', d.sp ? 'Normal speed' : 'Faster') + foBtn('ddnext', 'To the next news') : foBtn('view|home', 'Go to your game', 'fogo'), d.t / DD.MIN || .001) + facts
    + `<div class="fotwo ddtwo">${left ? foBox(`Offers for you${d.off.length ? ` <i>${d.off.length}</i>` : ''}`, d.off.map(x => ddCard(x, `Open until ${ddTime(x.till)}`, 'ddans')).join('') || foNone('Nobody is calling right now. Put players on the trade block to get more calls.'), foBtn('blkmine', 'Your trade block')) : foBox('Your day', you.map(row).join('') || foNone('You made no trades today.')) + foBox('Deals around the league', deals.map(row).join('') || foNone('Nobody made a trade today.'))}${foBox('What is going on', `<div class="ddwire">${d.log.map(row).join('')}</div>`)}</div>` });
};
FO.t.s[0][1].splice(1, 0, ['deadline', 'Deadline day']); FO_GO.deadline = () => ACT.view('deadline');
OT.deadline = () => {
  if (!ddWeek()) return OT.home(); const d = ddDay(), boss = OL.info.boss, left = ddLeft() > 0, who = esc(OL.info.people.find(p => p.boss)?.name || 'The commissioner'), o = { sec: 'deadline', t: 'Trade deadline day' }, sim = foBtn('olsim|week', 'Sim week 12', left ? '' : 'fogo');
  const deals = (L.olog || []).filter(x => x.y === L.year && x.w === weekLabel()), dealt = foBox('Trades this week', deals.map(x => `<div class="fonews">${esc(tname(x.a))}${OL.who(x.a) ? ` (${otName(x.a)})` : ''} sent ${esc(x.x[0])} to ${esc(tname(x.b))}${OL.who(x.b) ? ` (${otName(x.b)})` : ''} for ${esc(x.x[1])}.</div>`).join('') || foNone('No trades yet.'));
  if (!d) return otPage({ ...o, sub: 'Week 12', body: ddHero('<b class="ddtime">Week 12</b>', boss ? 'Start the clock when everybody is around. When it runs out, trades close for the whole league.' : `${who} starts the clock. Until then trades stay open, and they close at the latest when week 12 is simmed.`, boss ? DD.LEN.map(([m, n]) => foBtn('ddset|' + m, n)).join('') : '', 0) + `<div class="fotwo">${foBox('How it works', '<ul class="ddhow"><li>The countdown is the same for everybody, and it goes on while the game is closed.</li><li>Rumors about computer teams come in through the day.</li><li>Computer teams call you with offers, more often near the end.</li><li>Trades between managers have to be accepted before the clock runs out.</li></ul>')}${dealt}</div>` });
  const calls = left ? ddOpen() : [], inn = olOffers(), when = t => new Date(t - DD.skew).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' }), row = x => `<div class="ddrow"><time>${when(x.at)}</time><p>${esc(x.x)}</p>${left && x.go ? foBtn(x.go === 1 ? 'otget|' + x.p : 'olwith|' + x.tid, x.go === 1 ? 'Make an offer' : 'Talk to them') : ''}</div>`;
  return otPage({ ...o, sub: left ? `Trades close at ${when(d.e)}` : 'Closed until after the season', body: ddHero(left ? `<b class="ddtime" data-ddclock>${ddClock(ddLeft())}</b>` : '<b class="ddtime">Closed</b>', left ? `Until ${when(d.e)}, for the whole league.` : boss ? 'You can sim the week, or give everybody a little more time.' : `${who} can sim the week now.`, boss ? foBtn('ddmore', '10 more minutes') + (left ? foBtn('ddset|0', 'Call it off') : sim) : '', clamp(1 - ddLeft() / Math.max(1, d.e - d.s), .001, 1))
    + `<div class="fotwo ddtwo">${left ? foBox(`Offers for you${calls.length + inn.length ? ` <i>${calls.length + inn.length}</i>` : ''}`, (inn.length ? `<button class="fonews flag" data-a="otgo|offers">${inn.length === 1 ? `${otName(inn[0].a)} sent you an offer. Open it` : `${inn.length} offers from other managers. Open them`}</button>` : '') + (calls.map(x => ddCard(x, `Open until ${when(x.till)}`, 'ddont')).join('') || (inn.length ? '' : foNone(omSet('cpu') ? 'Nobody is calling right now. More offers come in while the clock runs.' : 'Computer teams do not trade in this league.')))) : dealt}${foBox('Rumors', `<div class="ddwire">${ddHeard().map(row).join('') || foNone('Nothing yet.')}</div>`)}${left ? dealt : ''}</div>` });
};
{ const nav = OT_TABS.trades.nav; Object.defineProperty(OT_TABS.trades, 'nav', { get: () => ddWeek() ? [['', [nav[0][1][0], ['deadline', 'Deadline day'], ...nav[0][1].slice(1)]], ...nav.slice(1)] : nav }); }
// The home pages say what day it is.
const ddWord = () => !ddDay() ? 'It is trade deadline day.' : ddRuns() ? 'Trade deadline day is on.' : '';
{ const old = gpHome; gpHome = function (...a) { const r = old(...a), w = r && !L.online && ddWeek() && myGame()?.hs === undefined ? ddWord() : ''; if (w) r.body = r.body.replace('</section>', `</section><button class="msg ddmsg" data-a="fogo|deadline"><span>${w} ${ddDay() ? `Trades close in <b>${ddClock(ddLeft())}</b>.` : 'Trades close for good once you play week 12.'}</span><u>${ddDay() ? 'Go back to it' : 'Open deadline day'}</u></button>`); return r; }; }
{ const old = ohWaits; ohWaits = function () { const out = old(); if (ddWeek()) { const w = ddWord(); if (w && (ddDay() || OL.info.boss)) out.unshift([ddDay() ? `${w} Trades close in <b data-ddclock>${ddClock(ddLeft())}</b>.` : 'It is deadline week. Start the clock and trades close for everybody when it runs out.', 'deadline', 'Open deadline day']); } return out; }; }
{ const old = ACT.oltab; ACT.oltab = function (k) { return k === 'deadline' ? ACT.otgo('deadline') : old.call(this, k); }; }
{ const old = ACT.olsim; ACT.olsim = function (k, yes) { if (OL.open() && !OL.busy && !yes && ddRuns()) return foDlg(`<h2>Deadline day is still on</h2><p>There are ${ddClock(ddLeft())} left. If you sim now, trades close for everybody.</p>`, [btn('close', 'Wait'), btn(`olsim|${k}|1`, 'Sim anyway', 'go')]); if (yes) closeModal(); return old.call(this, k); }; }
Object.assign(ACT, {
  ddgo() { if (!L || L.online || !ddWeek() || ddDay()) return; const q = DD.quiet; DD.quiet = 1; ddStart(); DD.quiet = q; save(); ACT.view('deadline'); },
  ddstop() { if (!ddRuns() || L.online) return; L.ddl.stop = L.ddl.stop ? 0 : 1; render(); }, ddfast() { if (!ddRuns() || L.online) return; L.ddl.sp = L.ddl.sp ? 0 : 1; L.ddl.stop = 0; render(); },
  ddnext() { if (!ddRuns() || L.online) return; let n = 0; while (ddRuns() && !ddPass(1) && n++ < 300); render(); },
  ddans(k, id) {
    const d = !L.online && ddRuns() && ddDay(), o = d && d.off.find(x => x.id === +id); if (!o) return nope('That offer is gone.'); const drop = () => { d.off.splice(d.off.indexOf(o), 1); }; if (k === 'no') { drop(); save(); return render(); }
    if (k === 'open') { UI.tr = { tid: o.tid, mine: [...o.mine], theirs: [...o.theirs] }; UI.sub.ts = ''; return ACT.view('trade'); }
    const no = ddOwn(o.mine, me()) && ddOwn(o.theirs, o.tid) ? tradeProblem(o.tid, o.mine, o.theirs) : 'One of the pieces has moved.'; if (no) return nope(no); drop(); doTrade(o.tid, o.mine, o.theirs); save(); render(); showDeal({ tid: o.tid, mine: o.mine, theirs: o.theirs });
  },
  async ddont(k, id) {
    if (OL.busy || !OL.open()) return; const m = ddMine(), o = m.a.find(x => x.id === +id); if (!o || o.done || !ddRuns()) return nope('That offer is gone.'); if (k === 'no') { o.done = 1; ddKeep(); return olDraw(); }
    if (k === 'open') { Object.assign(olDeal(), { tid: o.tid, give: [...o.mine], get: [...o.theirs], side: 'get', q: '' }); return otGo('trade'); }
    const r = await OL.act('Making the trade…', () => { const no = !ddOwn(o.mine, OL.tid) || !ddOwn(o.theirs, o.tid) ? 'One of the pieces has moved.' : OL.who(o.tid) ? 'That team changed hands.' : olProblem(OL.tid, o.tid, o.mine, o.theirs) || olAsk(OL.tid, o.tid, o.mine, o.theirs); if (no) { nope(no); return false; } return OL.rpc('league_cpu', { p_id: OL.id, p_to: o.tid, p_give: o.mine, p_get: o.theirs, p_rev: OL.info.rev, p_move: OL.last }); });
    if (r) { o.done = 1; ddKeep(); SND.play('trade'); if (OL.open()) olDraw(); toast('Trade complete.' + overT(olOverNow(), 1)); }
  },
  ddset(m) { if (!cmOk()) return; const d = { k: 'ddl', min: +m }, no = CM.no.ddl(d); if (no) return nope(no); CM.ask = d; foDlg(+m ? `<h2>Start deadline day?</h2><p>Trades close in ${DD.LEN.find(x => x[0] === +m)?.[1] || m + ' minutes'}, for the whole league. Everybody sees the countdown. You can add time or call it off.</p>` : '<h2>Call it off?</h2><p>The countdown goes away and trades stay open until you sim the week.</p>', [btn('close', 'Back'), btn('cmyes', +m ? 'Start the clock' : 'Call it off', 'go')]); },
  ddmore() { if (!cmOk() || !ddDay()) return; CM.ask = { k: 'ddl', min: Math.min(2880, Math.ceil(ddLeft() / 60000) + 10) }; ACT.cmyes(); },
});
