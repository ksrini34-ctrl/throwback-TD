// Draft night: the rookie draft shown as a broadcast, one pick at a time, with grades, analysis, trade offers and moving up.
// Loads after js/v210.js, js/officelook.js and js/olgm.js. It changes nothing about how the computer picks: it only decides when.
//  - L.draft.seen is how many picks have been shown. Picks made elsewhere (the board, another device) are shown from there.
//  - A new franchise draft waits (L.draft.hold) instead of running straight to your pick, so the picks before yours can be watched
//    and traded for. Online leagues pick by their own moves; draft night there only watches, and picks through ACT.ogpick.
const DN = { on: false, view: '', at: -1, auto: 0, timer: 0, note: '', offers: null, ups: null };
const dnLive = () => !!L && L.phase === 'off' && L.stage === 'draft' && !!L.draft;
const dnEntry = i => L.draft.log[L.draft.log.length - 1 - i], dnSeen = () => Math.min((L.online ? DN.shown?.[OL.id + L.year] : L.draft.seen) || 0, L.draft.i);
const dnMark = n => { if (L.online) (DN.shown ||= {})[OL.id + L.year] = n; else { L.draft.seen = n; save(); } }; // online saves are shared, so what you have watched stays on your device
const dnTid = () => L.online ? OL.tid : me(), dnMine = t => t === dnTid();
const dnStill = () => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
const dnPickOf = id => L.picks.find(k => k.id === id);
const dnWorth = k => { const i = L.draft.list.indexOf(k.id); return i >= 0 ? pickSlotVal(i) : pickValue(k); };
const dnPickName = k => { const i = L.draft.list.indexOf(k.id); return i >= 0 ? `Pick ${i + 1}` : `${k.y} round ${k.r}${k.o !== k.own ? ` (${T(k.o).ab})` : ''}`; };
const dnNeeds = tid => POS.filter(p => p !== 'K').map(p => [p, needAt(tid, p)]).filter(x => x[1] > 0).sort((a, b) => b[1] - a[1]).slice(0, 4).map(x => x[0]);

// ==== what the desk says ====
const dnCap = s => s[0].toUpperCase() + s.slice(1);
function dnTalk(e, p, tid) {
  const h = compHash('talk' + p.id + L.year), one = a => a[Math.floor(h * a.length) % a.length], diff = e.rk ? e.n - e.rk : 0, c = college(p), who = p.ln, team = 'the ' + T(tid).name, out = [];
  if (diff >= 20) out.push(one([`Nobody in the building thought ${who} would still be there. ${team} did not have to think about it.`, `A gift. The board had ${who} at ${e.rk}, and he lasted to ${e.n}.`]));
  else if (diff >= 10) out.push(one([`Good patience by ${team}. ${who} was supposed to be gone by now.`, `${who} slid, and ${team} were waiting for him.`]));
  else if (diff <= -20) out.push(one([`That is a big swing. Most boards had ${who} around pick ${e.rk}.`, `${dnCap(team)} clearly see something the rest of the league does not.`]));
  else if (diff <= -10) out.push(one([`A little early for ${who}, but ${team} did not want to risk losing him.`, `Early by the consensus. They got their man.`]));
  else out.push(one([`Right about where ${who} was expected to go.`, `No surprises here: the value matches the slot.`, `${dnCap(team)} let the board come to them.`]));
  const need = needAt(tid, p.pos);
  out.push(need >= .35 ? `It fills a real hole at ${POS_NAME[p.pos].toLowerCase()}.` : need < -.3 ? `They already have a starter at ${POS_NAME[p.pos].toLowerCase()}, so this is about the future.` : one([`Adds competition at ${POS_NAME[p.pos].toLowerCase()}.`, `He should push for snaps right away.`]));
  out.push(`At ${c.n}: ${c.line}.`);
  return out;
}
const dnBadge = e => !e.rk ? '' : e.n - e.rk >= 10 ? ['steal', 'Steal'] : e.rk - e.n >= 14 ? ['reach', 'Reach'] : '';

// ==== offers ====
// Teams behind you who want your pick. Looked for once for each pick.
function dnOffers() {
  const k = onClock(); if (L.online || !k || k.own !== me()) return [];
  if (DN.offers?.id === k.id && DN.offers.L === L) return DN.offers.list.filter(o => o.get.every(id => dnPickOf(id)?.own === o.tid && !usedPick(dnPickOf(id))));
  const list = []; for (let n = 0; n < 12 && list.length < 3; n++) { const o = tradeDownOffer(); if (o && !list.some(x => x.tid === o.tid)) list.push(o); }
  DN.offers = { id: k.id, L, list }; return list;
}
const dnVerdict = (give, get) => { const r = sum(get, dnWorth) / Math.max(1, dnWorth(give)), n = Math.round((r - 1) * 100); return r >= 1.12 ? ['good', `Great value: ${n}% more than the pick is worth`] : r >= 1.02 ? ['good', `A fair deal in your favor (+${n}%)`] : r >= .96 ? ['', 'About even'] : ['bad', `You give up value (${n}%)`]; };
// Packages that would get you the pick on the clock: one of your later picks this year, plus up to two more.
function dnUps() {
  const k = onClock(); if (L.online || !k || k.own === me() || !v21SpendPick(k.own, k)) return [];
  const i = L.draft.i, need = pickSlotVal(i) * 1.1, free = L.picks.filter(z => z.own === me() && !usedPick(z) && z !== k), now = free.filter(z => L.draft.list.indexOf(z.id) > i), out = [];
  for (const a of now) { const rest = free.filter(z => z !== a && (L.draft.list.indexOf(z.id) > i || z.y > k.y)); for (const set of [[a], ...rest.map(b => [a, b]), ...rest.flatMap((b, x) => rest.slice(x + 1).map(c => [a, b, c]))]) { const v = sum(set, dnWorth); if (v >= need && v <= need * 1.5) out.push({ give: set.map(z => z.id), v }); } }
  const seen = new Set(); return out.sort((a, b) => a.v - b.v || a.give.length - b.give.length).filter(o => { const key = o.give.slice().sort().join(); if (seen.has(key)) return false; seen.add(key); return true; }).slice(0, 3);
}
// Now and then two computer teams swap early in the draft.
function dnRivalTrade() {
  const k = onClock(), i = L.draft.i; if (L.online || !k || k.own === me() || k.r > 2 || L.draft.tried >= i + 1) return; L.draft.tried = i + 1;
  if (!chance(k.r === 1 ? .09 : .05) || !v21SpendPick(k.own, k)) return; const v = pickSlotVal(i);
  for (const id of shuffle(L.draft.list.slice(i + 2, i + 14))) { const x = dnPickOf(id); if (!x || x.own === me() || x.own === k.own) continue; const xv = pickSlotVal(L.draft.list.indexOf(id));
    const add = L.picks.filter(z => z.own === x.own && z !== x && !usedPick(z) && v21SpendPick(z.own, z) && !(z.r === 1) && (z.y > k.y || L.draft.list.indexOf(z.id) > i)).sort((a, b) => dnWorth(a) - dnWorth(b)).find(z => xv + dnWorth(z) * .9 > v * .97 && xv + dnWorth(z) * .9 <= v * 1.2);
    if (add) { const up = x.own, down = k.own; k.own = up; x.own = down; add.own = down; const txt = `${tname(up)} trade up with ${T(down).name} for pick ${i + 1}.`; news(txt); DN.note = { txt, up, down, got: [`Pick ${i + 1}`], gave: [dnPickName(x), dnPickName(add)] }; SND.play('trade'); return; } }
}

// ==== the screens ====
const dnBtn = (a, t, c = '') => `<button class="dn-b ${c}" data-a="${a}">${t}</button>`;
const dnHead = () => { const k = onClock(), i = L.draft.i; return `<header class="dn-head"><div class="dn-logo"><b>DRAFT NIGHT</b><small>${L.year + 1}</small></div><div class="dn-where">${k ? `Round ${k.r} of 3 · Pick ${i + 1} of ${L.draft.n}` : 'All picks are in'}</div><div class="dn-headb">${dnBtn('dnlog', 'All picks')}${dnBtn('dnclose', 'Leave')}</div></header>`; };
function dnRail() { // who is up next
  const s = dnSeen(), ids = L.draft.list.slice(s, s + 10); if (!ids.length) return '';
  return `<ol class="dn-rail">${ids.map((id, x) => { const n = s + x, t = n < L.draft.i ? dnEntry(n).t : dnPickOf(id).own; return `<li class="${x ? '' : 'now'} ${dnMine(t) ? 'mine' : ''}" style="--tc:${T(t).c1}">${teamLogo(T(t), 30)}<b>${esc(T(t).ab)}</b><small>${n + 1}</small></li>`; }).join('')}</ol>`;
}
function dnTicker() { const s = dnSeen(); if (!s) return ''; const a = []; for (let i = s - 1; i >= 0 && i >= s - 8; i--) { const e = dnEntry(i); a.push(`<button data-a="p|${e.p}"><em>${e.n}</em> ${esc(T(e.t).ab)} <b>${esc(e.nm)}</b> ${e.pos} <i>${e.grade}</i></button>`); } return `<footer class="dn-ticker">${a.join('')}</footer>`; }
const dnFace = p => `<span class="dn-face">${face(p)}</span>`;
function dnCardHTML(o) { // the big reveal, also used by the fantasy draft
  const t = T(o.tid), p = o.p;
  return `<article class="dn-card ${o.mine ? 'mine' : ''}" style="--tc:${t.c1};--tc2:${t.c2}"><div class="dn-band">${teamLogo(t, 76)}<div><small>With pick ${o.n}, round ${o.r}</small><h2>${esc(tname(o.tid))}</h2></div><span class="dn-big">${o.n}</span></div>
    <div class="dn-body">${dnFace(p)}<div class="dn-who"><small>${esc(o.sub)}</small><h3>${esc(full(p))}</h3><p class="dn-tags"><span class="dn-pos" style="--pc:${POS_COL[p.pos]}">${spotOf(p)}</span>${o.badge ? `<span class="dn-badge ${o.badge[0]}">${o.badge[1]}</span>` : ''}<span>${o.facts}</span></p><div class="dn-ovr">${o.ovr}</div></div>${o.grade ? `<div class="dn-grade g${o.grade[0]}"><b>${o.grade}</b><small>Grade</small></div>` : ''}</div>
    <ul class="dn-talk">${o.talk.map(x => `<li>${esc(x)}</li>`).join('')}</ul></article>`;
}
function dnReveal(i) {
  const e = dnEntry(i), p = P(e.p), last = i + 1 >= L.draft.i && !onClock(), roundEnd = last || (dnEntry(i + 1)?.r ?? onClock()?.r) !== e.r;
  const facts = `${p.ht ? `${Math.floor(p.ht / 12)}-${p.ht % 12}, ${p.wt} lbs · ` : ''}Age ${p.age}${e.rk ? ` · Board rank ${e.rk}` : ''}`;
  return (p ? dnCardHTML({ tid: e.t, n: e.n, r: e.r, p, mine: dnMine(e.t), grade: e.grade, badge: dnBadge(e), sub: college(p).n, facts, ovr: `<b>${polOverall(p)}</b><small>overall now</small>${upBar(p)}`, talk: dnTalk(e, p, e.t) }) : `<p class="dn-note">${esc(e.nm)} has left the league.</p>`)
    + `<div class="dn-acts">${dnBtn(roundEnd ? 'dnround|' + e.r : 'dnnext', roundEnd ? `Round ${e.r} recap` : 'Next pick', 'go')}${p ? dnBtn('p|' + p.id, 'Player page') : ''}${dnBtn('dnauto', DN.auto ? 'Stop auto-play' : 'Auto-play')}</div>`;
}
const dnBest = n => { const r = L.draft.rank; return prospects().sort((a, b) => (r[a.id] || 999) - (r[b.id] || 999)).slice(0, n); };
function dnNoteHTML() { const x = DN.note; return x ? `<div class="dn-trade"><b>TRADE</b><p>${esc(x.txt)}</p><small>${esc(T(x.up).ab)} get ${x.got.join(', ')} · ${esc(T(x.down).ab)} get ${x.gave.join(', ')}</small></div>` : ''; }
function dnWaiting() { // somebody else is on the clock
  const k = onClock(), n = dnSeen(), tid = n < L.draft.i ? dnEntry(n).t : k.own, t = T(tid), ready = n < L.draft.i || !L.online, ups = n >= L.draft.i ? dnUps() : [], need = dnNeeds(tid);
  let next = n; while (next < L.draft.n && !dnMine(next < L.draft.i ? dnEntry(next).t : dnPickOf(L.draft.list[next]).own)) next++;
  return `${dnNoteHTML()}<section class="dn-clock" style="--tc:${t.c1};--tc2:${t.c2}"><div class="dn-helm">${teamLogo(t, 150)}</div><div><small>${ready ? 'The pick is in' : 'On the clock'}</small><h2>${esc(tname(tid))}</h2><p>${need.length ? 'Looking for ' + andList(need.map(p => POS_NAME[p].toLowerCase())) : 'No glaring needs'}${L.online && !ready ? olTag(tid) : ''}</p><p class="dn-dim">${next < L.draft.n ? next === n ? 'This one is your pick.' : next === n + 1 ? 'You are up next.' : `You pick in ${next - n} picks, at number ${next + 1}.` : 'You have no picks left.'}</p></div></section>
    <div class="dn-acts">${ready ? dnBtn('dnreveal', 'Reveal the pick', 'go') : '<span class="dn-dim">Waiting for their pick…</span>'}${n < L.draft.i || !L.online && next > n ? dnBtn('dnskip', n < L.draft.i && L.online ? 'Jump to live' : next < L.draft.n ? 'Skip to my pick' : 'Skip to the end') : ''}${ready ? dnBtn('dnauto', DN.auto ? 'Stop auto-play' : 'Auto-play') : ''}${ups.length ? dnBtn('dnup', 'Trade up') : ''}</div>
    ${DN.view === 'up' && ups.length ? `<div class="dn-offers"><h4>Move up to pick ${L.draft.i + 1}</h4>${ups.map((o, j) => `<div class="dn-offer"><span>${teamLogo(t, 34)}</span><p><b>You give ${o.give.map(id => dnPickName(dnPickOf(id))).join(' + ')}</b><small>You get pick ${L.draft.i + 1}</small></p>${dnBtn('dnupgo|' + j, 'Make the deal', 'go')}</div>`).join('')}</div>` : ''}
    <div class="dn-best"><h4>Best still there</h4>${dnBest(5).map(p => `<button data-a="p|${p.id}">${dnFace(p)}<b>${esc(full(p))}</b><small>${p.pos} · ${esc(college(p).n)}</small><i>#${L.draft.rank[p.id] || '-'}</i></button>`).join('')}</div>`;
}
function dnMyTurn() {
  const k = onClock(), t = T(dnTid()), need = dnNeeds(dnTid()), offers = dnOffers(), r = L.draft.rank, i = L.draft.i;
  const a = dnBest(40), pickList = [...new Set([...a.slice(0, 6), ...a.filter(p => need.includes(p.pos)).slice(0, 4), ...a.filter(p => p.fav)])].slice(0, 10);
  return `${dnNoteHTML()}<section class="dn-clock up" style="--tc:${t.c1};--tc2:${t.c2}"><div class="dn-helm">${teamLogo(t, 110)}</div><div><small>Round ${k.r}, pick ${i + 1}</small><h2>You are on the clock</h2><p>${need.length ? 'Your needs: ' + need.join(', ') : 'No glaring needs: take the best player.'}</p>${L.online ? `<p class="dn-dim">Time left <b id="og-clock">${ogLeft()}</b></p>` : ''}</div></section>
    ${offers.length ? `<div class="dn-offers"><h4>The phone is ringing</h4>${offers.map((o, j) => { const get = o.get.map(dnPickOf), v = dnVerdict(k, get); return `<div class="dn-offer" style="--tc:${T(o.tid).c1}"><span>${teamLogo(T(o.tid), 40)}</span><p><b>${esc(tname(o.tid))} offer ${get.map(dnPickName).join(' + ')}</b><small class="${v[0]}">${v[1]}</small></p>${dnBtn('dntake|' + j, 'Accept')}</div>`; }).join('')}</div>` : ''}
    <div class="dn-pick">${pickList.map(p => { const rank = r[p.id] || 150, fall = i + 1 - rank; return `<div class="dn-pros">${dnFace(p)}<button class="dn-name" data-a="p|${p.id}"><b>${esc(full(p))}</b><small><span class="dn-pos" style="--pc:${POS_COL[p.pos]}">${spotOf(p)}</span> ${esc(college(p).n)}</small><small>Rank ${rank} · ${gradeT(p)} potential${fall >= 10 ? ' · <i class="good">Falling</i>' : ''}${need.includes(p.pos) ? ' · <i class="need">Need</i>' : ''}</small></button>${dnBtn('dndraft|' + p.id, 'Draft', 'go')}</div>`; }).join('')}</div>
    <div class="dn-acts">${dnBtn('dnclose', 'See the whole board')}</div>`;
}
function dnGrades() { // every team's night so far
  const m = {}; for (const e of L.draft.log) { const w = 4 - e.r, x = m[e.t] ||= [0, 0, []]; x[0] += e.score * w; x[1] += w; x[2].push(e); }
  return Object.entries(m).map(([t, [s, w, a]]) => ({ t: +t, score: s / w, grade: v21Letter(s / w), picks: a.sort((x, y) => x.n - y.n) })).sort((a, b) => b.score - a.score);
}
function dnRound(r) {
  const a = L.draft.log.filter(e => e.r === r).sort((x, y) => x.n - y.n), ranked = a.filter(e => e.rk), steal = [...ranked].sort((x, y) => (y.n - y.rk) - (x.n - x.rk))[0], reach = [...ranked].sort((x, y) => (y.rk - y.n) - (x.rk - x.n))[0], best = [...a].sort((x, y) => y.score - x.score)[0], mine = a.filter(e => dnMine(e.t));
  const tile = (h, e) => e ? `<div class="dn-tile" style="--tc:${T(e.t).c1}"><small>${h}</small>${teamLogo(T(e.t), 40)}<b>${esc(e.nm)}</b><span>Pick ${e.n} · ${e.pos} · ${e.grade}</span></div>` : '';
  return `<h2 class="dn-title">Round ${r} is done</h2><div class="dn-tiles">${tile('Best pick', best)}${tile('Biggest steal', steal && steal.n - steal.rk > 4 ? steal : null)}${tile('Biggest reach', reach && reach.rk - reach.n > 4 ? reach : null)}${mine.map(e => tile('Your pick', e)).join('')}</div>
    <div class="dn-list">${a.map(e => `<button class="${dnMine(e.t) ? 'mine' : ''}" data-a="p|${e.p}"><em>${e.n}</em>${teamLogo(T(e.t), 26)}<b>${esc(e.nm)}</b><small>${e.pos}</small><i>${e.grade}</i></button>`).join('')}</div>
    <div class="dn-acts">${dnBtn('dnnext', onClock() || dnSeen() < L.draft.i ? `On to round ${r + 1}` : 'Final grades', 'go')}</div>`;
}
function dnFinal() {
  const g = dnGrades(), mine = g.find(x => dnMine(x.t)), at = g.indexOf(mine);
  return `<h2 class="dn-title">Draft grades</h2>${mine ? `<section class="dn-mine" style="--tc:${T(mine.t).c1}"><div class="dn-grade g${mine.grade[0]}"><b>${mine.grade}</b><small>${ciOrd(at + 1)} of ${g.length}</small></div><div class="dn-list">${mine.picks.map(e => `<button data-a="p|${e.p}"><em>${e.n}</em><b>${esc(e.nm)}</b><small>${e.pos} · ${esc(e.why || '')}</small><i>${e.grade}</i></button>`).join('')}</div></section>` : '<p class="dn-note">You made no picks.</p>'}
    <div class="dn-league">${g.map((x, n) => `<div class="${dnMine(x.t) ? 'mine' : ''}" style="--tc:${T(x.t).c1}"><em>${n + 1}</em>${teamLogo(T(x.t), 28)}<b>${esc(T(x.t).ab)}</b><span>${x.picks.slice(0, 2).map(e => esc(e.nm)).join(', ')}</span><i>${x.grade}</i></div>`).join('')}</div>
    <div class="dn-acts">${dnBtn('dnclose', 'Finish', 'go')}</div>`;
}
function dnIntro() {
  const mine = L.draft.list.map((id, i) => [dnPickOf(id), i]).filter(([k]) => dnMine(k.own)), behind = L.draft.i - dnSeen(), top = dnBest(3), t = T(dnTid());
  return `<section class="dn-intro" style="--tc:${t.c1};--tc2:${t.c2}"><small>${esc(tname(dnTid()))} present</small><h1>DRAFT NIGHT ${L.year + 1}</h1><p>${classWord(L.clv || { q: 0 }).replace(/^./, c => c.toUpperCase())}. ${mine.length ? `You hold ${mine.length} pick${mine.length > 1 ? 's' : ''}: ${mine.map(([, i]) => 'No. ' + (i + 1)).join(', ')}.` : 'You hold no picks.'}</p>
    <div class="dn-tiles">${top.map((p, n) => `<div class="dn-tile"><small>${['Top of the board', 'Number two', 'Number three'][n]}</small>${dnFace(p)}<b>${esc(full(p))}</b><span>${p.pos} · ${esc(college(p).n)}</span></div>`).join('')}</div>
    <div class="dn-acts">${dnBtn('dngo', behind > 0 ? `Watch from pick ${dnSeen() + 1}` : 'Start the show', 'go')}${behind > 0 ? dnBtn('dnjump', 'Jump to live') : dnBtn('dnskip', 'Skip to my pick')}${dnBtn('dnclose', 'Use the draft board')}</div></section>`;
}
function dnLogView() { const a = []; for (let i = dnSeen() - 1; i >= 0; i--) a.push(dnEntry(i)); return `<h2 class="dn-title">Every pick so far</h2><div class="dn-list">${a.map(e => `<button class="${dnMine(e.t) ? 'mine' : ''}" data-a="p|${e.p}"><em>${e.n}</em>${teamLogo(T(e.t), 26)}<b>${esc(e.nm)}</b><small>${e.pos}</small><i>${e.grade}</i></button>`).join('') || '<p class="dn-note">No picks yet.</p>'}</div><div class="dn-acts">${dnBtn('dnnext', 'Back', 'go')}</div>`; }

const dnRoot = () => document.getElementById('dnight') || document.body.appendChild(Object.assign(document.createElement('div'), { id: 'dnight' }));
function dnDraw(fresh) {
  if (!DN.on) return; if (!dnLive() || L !== DN.L && !L.online || L.online && !OL.open()) return dnStop();
  const s = dnSeen(), k = onClock(); let v = DN.view, body, key;
  if (v === 'intro') body = dnIntro();
  else if (v === 'suspense') body = `<section class="dn-suspense" style="--tc:${T(dnEntry(DN.at).t).c1}">${teamLogo(T(dnEntry(DN.at).t), 120)}<h2>THE PICK IS IN</h2><div class="dn-dots"><i></i><i></i><i></i></div></section>`;
  else if (v === 'card' && DN.at < L.draft.i) body = dnReveal(DN.at);
  else if (v === 'round') body = dnRound(DN.at);
  else if (v === 'log') body = dnLogView();
  else if (s >= L.draft.i && !k) body = dnFinal();
  else if (s >= L.draft.i && dnMine(k.own) && (!L.online || olDrafting() && olHand(OL.tid))) body = dnMyTurn();
  else if (L.online && s >= L.draft.i && !olDrafting()) body = '<p class="dn-note">The commissioner has not started the draft yet.</p>';
  else body = dnWaiting();
  key = [v, DN.at, s, L.draft.i, k?.id, k?.own].join();
  const el = dnRoot(), old = el.querySelector('.dn-main'), y = old?.scrollTop;
  el.className = (key !== DN.key || fresh ? 'dn-in ' : '') + (dnStill() ? 'dn-still' : ''); el.innerHTML = `<div class="dn-lights" aria-hidden="true"><i></i><i></i></div>${dnHead()}${v === 'intro' ? '' : dnRail()}<main class="dn-main">${body}</main>${v === 'intro' ? '' : dnTicker()}`;
  if (key === DN.key && y) el.querySelector('.dn-main').scrollTop = y; DN.key = key;
}
function dnStop() { DN.on = false; DN.auto = 0; clearTimeout(DN.timer); document.getElementById('dnight')?.remove(); }
const dnWait = (ms, f) => { clearTimeout(DN.timer); DN.timer = setTimeout(() => { if (DN.on && dnLive() && $('#modal').hidden) f(); else if (DN.on && DN.auto) dnWait(800, f); }, ms); };
function dnShow() { // the next pick nobody has seen: make it if it is not made, then open the envelope
  clearTimeout(DN.timer); let i = dnSeen(); const k = onClock();
  if (i >= L.draft.i) { if (L.online || !k || k.own === me()) return dnDraw(1); aiPick(); }
  DN.at = i; DN.note = ''; dnMark(i + 1);
  const show = () => { DN.view = 'card'; dnDraw(1); const e = dnEntry(DN.at); SND.play('draft'); if (dnMine(e.t) || e.n === 1) SND.play('cheer'); if (DN.auto) dnWait(e.r === 1 ? 2600 : 1500, () => ACT.dnafter()); };
  if (dnStill() || DN.auto && dnEntry(i).r > 1) return show();
  DN.view = 'suspense'; dnDraw(1); SND.play('whistle'); dnWait(dnEntry(i).r === 1 ? 900 : 500, show);
}
function dnOn() { // the clock for the next pick
  DN.view = ''; DN.at = -1;
  if (dnSeen() >= L.draft.i) dnRivalTrade();
  const k = onClock(), mine = dnSeen() >= L.draft.i && (!k || dnMine(k.own));
  if (mine) { DN.auto = 0; if (k) { if (!L.online) L.momentPick = draftKey(); SND.play('trade'); } }
  dnDraw(1); if (DN.auto) dnWait(650, dnShow);
}
function dnOpen() { if (!dnLive()) return; closeModal(); DN.on = true; DN.L = L; DN.view = 'intro'; DN.auto = 0; DN.note = ''; DN.offers = null; if (!L.online) { delete L.draft.hold; L.draft.intro = 1; save(); } SND.init(); SND.play('draft'); dnDraw(1); }
Object.assign(ACT, {
  dnopen() { dnOpen(); },
  dnclose() { // leaving: the board must not be left waiting on a computer team
    if (!dnLive()) return dnStop(); dnStop(); if (L.online) return olDraw(); L.draft.intro = 1; draftToMe(); redo();
  },
  dngo() { if (!DN.on) return; dnSeen() < L.draft.i ? dnShow() : dnOn(); },
  dnjump() { dnMark(L.draft.i); dnOn(); },
  dnreveal() { DN.auto = 0; dnShow(); },
  dnnext() { if (!DN.on) return; DN.auto = 0; dnOn(); },
  dnafter() { if (!DN.on) return; const e = dnEntry(DN.at), next = dnEntry(DN.at + 1)?.r ?? onClock()?.r; if (next !== e.r) { DN.auto = 0; return ACT.dnround(e.r); } dnOn(); },
  dnround(r) { clearTimeout(DN.timer); DN.auto = 0; DN.view = 'round'; DN.at = +r; dnDraw(1); },
  dnlog() { clearTimeout(DN.timer); DN.auto = 0; DN.view = 'log'; dnDraw(1); },
  dnauto() { DN.auto = DN.auto ? 0 : 1; if (!DN.auto) { clearTimeout(DN.timer); return dnDraw(); } DN.view === 'card' ? ACT.dnafter() : dnShow(); },
  dnskip() {
    if (!DN.on) return; clearTimeout(DN.timer); DN.auto = 0; DN.note = '';
    if (!L.online) draftToMe(); dnMark(L.draft.i); dnOn(); // everything made so far counts as watched
  },
  dnup() { DN.view = DN.view === 'up' ? '' : 'up'; dnDraw(); },
  dnupgo(j) {
    const o = dnUps()[+j], k = onClock(); if (!o) return; const from = k.own; o.give.forEach(id => dnPickOf(id).own = from); k.own = me(); const txt = `${tname(me())} trade up with ${T(from).name} for pick ${L.draft.i + 1}.`; news(txt);
    DN.note = { txt, up: me(), down: from, got: [`Pick ${L.draft.i + 1}`], gave: o.give.map(id => dnPickName(dnPickOf(id))) }; DN.view = ''; save(); SND.play('trade'); L.momentPick = draftKey(); dnDraw(1);
  },
  dntake(j) {
    const o = dnOffers()[+j]; if (!o) return; const got = o.get.map(id => dnPickName(dnPickOf(id))), n = L.draft.i + 1; takeTradeDown(o); DN.offers = null; UI.td = null;
    DN.note = { txt: `${tname(me())} trade down with ${T(o.tid).name}.`, up: o.tid, down: me(), got: [`Pick ${n}`], gave: got }; L.draft.tried = L.draft.i + 1; DN.view = ''; save(); SND.play('trade'); dnDraw(1);
  },
  async dndraft(id) {
    if (L.online) { const at = L.draft.i; await ACT.ogpick(id); if (DN.on && L.draft?.i > at) dnShow(); return; } const p = P(+id), k = onClock(); if (!p || p.tid !== -2 || k?.own !== me()) return nope('That selection is unavailable.');
    draftPick(p, k); DN.note = ''; save(); dnShow();
  },
});
// The franchise's own draft waits for draft night instead of running to your pick behind your back.
{ const old = startDraft; startDraft = function (...a) { const r = old.apply(this, a); if (v21Franchise() && !L.online && !L.auto && !L.college) L.draft.hold = 1; return r; }; }
{ const old = draftToMe; draftToMe = function () { if (L?.draft?.hold) { delete L.draft.hold; return; } return old(); }; }
{ const old = pendingMoment; pendingMoment = function () { return DN.on ? '' : old(); }; }
{ const old = render; render = function () {
  old.apply(this, arguments); if (DN.on) return dnDraw();
  if (dnLive() && !L.draft.intro && !L.online && !L.auto && v21Franchise() && UI.view === 'draft' && !UI.sub.dv && $('#modal').hidden && $('#game').hidden && !pendingMoment()) dnOpen();
}; }
