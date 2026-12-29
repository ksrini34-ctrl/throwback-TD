// NFL My Career: the Contract page with its two buttons, extension talks with your own club, and bargaining with every club in free agency.
// One set of talks looks like { t, sal, yrs, pat, msg, st }: what the club offers now, how much patience is left, and 'agreed' or 'final' once it is over.
// c.offers holds one for each club in free agency, c.ext the one with your own club (a season at a time).
const QN_PAT = 3, QN_YRS = [1, 2, 3, 4, 5];
const qnOn = () => { const c = qc(); return !!c && !c.done && !!v2QB(); }, qnR = v => Math.round(v * 10) / 10, qnYrs = () => { const a = v2QB().age; return a <= 29 ? 4 : a <= 33 ? 3 : a < OLD_QB ? 2 : 1; };
const qnDeal = k => { const c = qc(); return k === 'ext' ? c?.ext?.y === qtYear() && c.ext.t === me() ? c.ext : null : c?.contractNeeded ? c.offers?.[+k] : null; };
const qnRoom = t => capRoom(t) + (t === me() ? v2QB().con?.sal || 0 : 0) - (qc().contractNeeded ? 1 : 0), qnPart = (o, x) => compHash(['qn', x, L.seed0, o.t, qtYear(), v2QB().id].join(':'));
const qnWorth = () => clamp(market(v2QB()), 1.5, MAX_SAL.QB);
// The most a club would pay for this many years. You never see it: the answers tell you how far away you are.
function qnLimit(k, o, yrs) {
  const c = qbReady(), p = v2QB(), ag = (c.rl.ag - 50) * .0015, years = 1 - .035 * Math.abs(yrs - qnYrs()); let top;
  if (k === 'ext') { const left = Math.min(p.con.yrs, yrs), worth = qnWorth() * clamp(.96 + (c.tr - 55) * .003 + ag + qnPart(o, 'lim') * .12, .8, 1.2); top = (left * p.con.sal + (yrs - left) * worth) / yrs; } // the years you already owe them stay at the old price
  else { const q = qtBest(o.t), need = raw(p) - (q ? raw(q) : 1); top = Math.max(o.first, qnWorth() * (1 + clamp(need * .05, 0, .14) + ag + (c.brand - 40) * .0007 + qnPart(o, 'lim') * .08)); }
  return qnR(clamp(Math.min(top * years, qnRoom(o.t)), 1.5, MAX_SAL.QB));
}
function qnExtWhy() { // why there are no extension talks right now
  const c = qbReady(), p = v2QB(), gm = gmOf(me()).n; if (c.rookieSigned === false) return 'Sign your rookie deal first.'; if (qtReq()?.st === 'open') return `You asked for a trade. ${gm} only talks about a new deal if you take that back.`; if (c.ext?.y === qtYear() && c.ext.st === 'signed') return 'You signed a new deal this year. You can talk again next season.';
  if (justSigned(p)) return `You just signed. You can talk again ${p.nt % 20 ? 'from Week ' + p.nt % 20 : 'after the season'}.`; if (p.age >= OLD_QB) return `${gm} goes year by year with a ${p.age}-year-old. You can talk again when your deal is up.`; if (c.bench) return `${gm} does not talk about a new deal while you are on the bench.`; if (c.tr < 40) return `The coach does not trust you enough. ${gm} wants to see better games first (${Math.round(c.tr)} trust, you need 40).`;
  if (p.con.yrs > 2 && c.tr < 70) return `You have ${p.con.yrs} years left. ${gm} starts talking when two are left, or earlier if the coach's trust reaches 70. It is ${Math.round(c.tr)} now.`; if (p.con.yrs >= 5) return 'You are signed for five years already.'; return '';
}
function qnExtStart() {
  if (qnDeal('ext') || qnExtWhy()) return; const c = qc(), yrs = Math.min(5, Math.max(qnYrs(), v2QB().con.yrs + 1)), o = c.ext = { y: qtYear(), t: me(), sal: 0, yrs, pat: QN_PAT, st: '' }; o.sal = Math.max(1.5, qnR(qnLimit('ext', o, yrs) * .85)); o.msg = `${T(me()).city} would like to keep you. This is where we start.`;
}
// You name a price. At or under the limit they agree. Close, they come toward you. Far away, they lose patience faster.
function qnAsk(k, sal, yrs) {
  const o = qnDeal(k); if (!o || o.st || !(sal > 0) || !QN_YRS.includes(yrs)) return; if (k === 'ext' && yrs <= v2QB().con.yrs) return; const max = qnLimit(k, o, yrs), gap = sal / max - 1; if (sal <= o.sal && yrs === o.yrs) return;
  if (gap <= .005) { Object.assign(o, { sal: Math.max(sal, yrs === o.yrs ? o.sal : 0), yrs, st: 'agreed', msg: 'We can do that. Sign and it is done.' }); return; }
  o.pat -= gap > .25 ? 2 : 1; const same = yrs === o.yrs, from = same ? o.sal : Math.min(o.sal, max * .92), next = qnR(Math.min(max, from + (max - from) * (gap > .25 ? .2 : .5))), up = next > from; o.sal = next; o.yrs = yrs;
  o.msg = o.pat <= 0 ? 'That is too much. This is our last offer.' : gap > .25 ? `We are far apart. ${money(o.sal)} is what we can talk about.` : up ? `Too much, but we can move to ${money(o.sal)}.` : 'We are close to our limit.'; if (o.pat <= 0) { o.st = 'final'; if (k === 'ext') qc().tr = clamp(qc().tr - 2, 0, 100); }
}
function qnSignExt() {
  const c = qbReady(), p = v2QB(), o = qnDeal('ext'); if (!o || o.st === 'signed' || c.contractNeeded || !(p.con?.yrs > 0) || o.sal > capRoom(me()) + p.con.sal + .05) return false; p.con = { sal: o.sal, yrs: o.yrs }; p.neg = null; p.nt = holdUntil(); p.sy = thisYear(); o.st = 'signed'; c.treq = c.treq?.st === 'done' ? c.treq : null; c.tr = clamp(c.tr + 3, 0, 100); c.happiness = clamp(c.happiness + 6, 0, 100);
  (c.contracts ||= []).unshift({ y: qtYear(), t: me(), sal: o.sal, yrs: o.yrs }); v2Note(`New deal: ${plural(o.yrs, 'year')} with ${tname(me())} at ${money(o.sal)} per year.`); news(`${full(p)} signs a new ${o.yrs}-year deal with ${theT(T(me()))}.`, { p: p.id, big: 1 }); return true;
}
function qnMore() { // your agent calls the clubs that have not made an offer, once
  const c = qc(), p = v2QB(); if (!c.contractNeeded || c.moreY === L.year) return 0; c.moreY = L.year; const have = c.offers.map(o => o.t), a = L.teams.map(t => t.id).filter(t => !have.includes(t) && qnRoom(t) >= 3).map(t => { const q = qtBest(t); return { t, need: raw(p) - (q ? raw(q) : 1) }; }).filter(x => x.need > 0).sort((x, y) => y.need - x.need).slice(0, 3);
  for (const x of a) c.offers.push({ t: x.t, sal: qnR(clamp(Math.min(qnWorth() * .9, qnRoom(x.t)), 1.5, MAX_SAL.QB)), yrs: qnYrs(), record: recStr(T(x.t)) }); return a.length;
}
function qnModal(k) {
  const o = qnDeal(k), p = v2QB(); if (!o || o.st === 'signed') return closeModal(); if (k !== 'ext') { o.first ??= o.sal; o.pat ??= QN_PAT; o.st ??= ''; o.msg ??= `We want you in ${T(o.t).city}.`; } if (UI.qn?.k !== k) UI.qn = { k, sal: qnR(Math.min(MAX_SAL.QB, Math.max(o.sal * 1.1, o.sal + .5))), yrs: o.yrs }; const u = UI.qn, low = k === 'ext' ? p.con.yrs : 0, b = (d, t) => btn(`qnsal|${d}`, t, 'sm');
  const talk = o.st ? '' : `<h3>You ask for</h3><div class="qnrow">${b(-2, '−2')}${b(-.5, '−0.5')}<strong>${money(u.sal)}<small> a year</small></strong>${b(.5, '+0.5')}${b(2, '+2')}</div><div class="qnrow">${QN_YRS.filter(y => y > low).map(y => btn(`qnyrs|${y}`, plural(y, 'year'), 'sm' + (y === u.yrs ? ' on' : ''))).join('')}</div><p><small>${money(u.sal * u.yrs)} in all. Your agent: passers like you get about ${money(qnWorth())} a year on the open market.${k === 'ext' ? ` This deal replaces your old one, so the ${plural(p.con.yrs, 'year')} you still owe them pull${p.con.yrs === 1 ? 's' : ''} the price ${p.con.sal < qnWorth() ? 'down' : 'up'}.` : ''}</small></p>`;
  modal(`<div class="qn"><h2>${k === 'ext' ? 'Extension talks' : 'Talks with ' + esc(theT(T(o.t)))}</h2><div class="qnoffer">${helmet(T(o.t), 56)}<div><small>${o.st === 'agreed' ? 'Agreed' : o.st === 'final' ? 'Last offer' : 'Their offer'}</small><strong>${money(o.sal)} a year, ${plural(o.yrs, 'year')}</strong></div></div><p>${esc(gmOf(o.t).n)}: “${esc(o.msg)}”</p>${talk}${o.st ? '' : `<p><small>${o.pat === 1 ? 'One more no and this is their last offer.' : `Patience for ${o.pat} more tries. Asking far too much costs two.`}</small></p>`}<div class="row end">${btn('close', 'Back')}${btn('qnsign|' + k, 'Sign their offer', o.st ? 'go' : '')}${o.st ? '' : btn('qnask', 'Make this offer', 'go')}</div></div>`);
}
const qnBtn = (k, t, sub, on) => `<button class="v2btn qnbig ${on ? 'selected' : ''}" data-a="qcopen|${k}"${on ? ' aria-expanded="true"' : ''}><b>${t}</b><small>${esc(sub)}</small></button>`;
function qnButtons(on) { // the same two buttons on the home page and the Contract page
  const r = qtReq(), x = qnDeal('ext'), why = qnExtWhy(); return `<div class="qnbtns">${qnBtn('trade', 'Request a trade', r?.st === 'open' ? 'They are looking for a deal' : tradeClosed() ? 'After the season' : r?.st === 'no' ? 'They said no' : r?.st === 'done' ? 'Next season' : 'Ask to leave', on === 'trade')}${qnBtn('ext', 'Talk about an extension', x?.st === 'signed' ? 'Signed' : why ? 'Not yet' : x ? 'Talks are open' : 'They are ready to talk', on === 'ext')}${saRetireBtn()}</div>`;
}
function qnExtPanel() {
  const why = qnExtWhy(); if (why) return v2Panel('Extension', `<p>${esc(why)}</p>`); qnExtStart(); const o = qnDeal('ext'); return v2Panel('Extension', `<div class="v2offer">${helmet(T(o.t), 48)}<div><b>${o.st === 'final' ? 'Their last offer' : o.st === 'agreed' ? 'Agreed' : 'Their offer'}</b><small>${plural(o.yrs, 'year')}, in place of your current deal</small></div><strong>${money(o.sal)}/yr</strong></div><div class="row end">${o.st ? '' : v2Button('qnopen|ext', 'Negotiate')}${v2Button('qnsign|ext', 'Sign it', o.st ? 'v2primary' : '')}</div>`);
}
v2ContractsPage = function () {
  const c = qbReady(), p = v2QB(); if (!p) return '<p>Career completed.</p>'; const con = p.con?.yrs > 0, live = qnOn() && con && !c.contractNeeded && c.rookieSigned !== false, open = live ? UI.qcv || (qtReq()?.st === 'open' ? 'trade' : '') : '';
  const now = v2Panel('Your current contract', `<div class="v2statgrid">${v2Stat('Club', esc(tname(me())))}${v2Stat('Annual salary', money(p.con?.sal || 0))}${v2Stat('Years remaining', p.con?.yrs || 0)}${v2Stat('Career earnings', money(c.cash || 0))}</div>${live ? qnButtons(open) : ''}`);
  const offers = c.contractNeeded ? v2Panel('You are a free agent', `<p>Talk to as many clubs as you like before you sign. Every club has its own limit.</p>${c.offers.map((o, i) => `<div class="v2offer">${helmet(T(o.t), 48)}<div><b>${esc(tname(o.t))}${o.t === me() ? ' (your club)' : ''}</b><small>${esc(o.record)} · ${plural(o.yrs, 'year')}${o.st === 'agreed' ? ' · Agreed' : o.st === 'final' ? ' · Last offer' : ''}</small></div><strong>${money(o.sal)}/yr</strong><span class="qnact">${o.st ? '' : v2Button('qnopen|' + i, 'Negotiate')}${v2Button('v2sign|' + i, 'Sign', 'v2primary')}</span></div>`).join('')}${c.moreY === L.year ? '' : `<div class="row end">${v2Button('qnmore', 'Have your agent call more clubs')}</div>`}`) : '';
  const past = v2Panel('Contract history', (c.contracts || []).map(o => `<div class="v2offer">${helmet(T(o.t), 40)}<div><b>${o.y} · ${esc(tname(o.t))}</b><small>${o.tr ? 'Traded, ' : ''}${plural(o.yrs, 'year')}</small></div><strong>${money(o.sal)}/yr</strong></div>`).join('') || '<p class="v2muted">You are on your rookie deal.</p>');
  return (offers ? offers + now : now + (open === 'trade' ? qtPanel() : open === 'ext' ? qnExtPanel() : '')) + past;
};
{
  const home = careerHome; careerHome = function () { const c = qc(), p = c && !c.done && v2QB(); return (p && p.con?.yrs > 0 && !c.contractNeeded && c.rookieSigned !== false ? v2Panel('Your contract', `<p>${money(p.con.sal)} a year, ${p.con.yrs === 1 ? 'the last year of your deal' : p.con.yrs + ' years left'}.</p>${qnButtons()}`) : '') + home(); };
  const tab = v2ChangeTab; v2ChangeTab = function (k) { UI.qcv = ''; return tab(k); };
}
Object.assign(ACT, {
  qcopen(k) { if (!qnOn()) return; const same = UI.v2tab === 'contracts' && UI.qcv === k; v2ChangeTab('contracts'); UI.qcv = same ? '' : k; save(); render(); },
  qnopen(k) { if (!qnOn()) return; UI.qn = null; qnModal(k); }, qnsal(d) { const u = UI.qn; if (!u) return; u.sal = qnR(clamp(u.sal + +d, 1, MAX_SAL.QB)); qnModal(u.k); }, qnyrs(n) { if (!UI.qn) return; UI.qn.yrs = +n; qnModal(UI.qn.k); },
  qnask() { const u = UI.qn, o = u && qnDeal(u.k); if (!o || o.st) return; if (u.sal <= o.sal && u.yrs === o.yrs) return nope('They already offer that.'); qnAsk(u.k, u.sal, u.yrs); u.yrs = o.yrs; save(); render(); qnModal(u.k); },
  qnsign(k) { if (!qnOn()) return; if (k !== 'ext') return ACT.v2sign(k); const o = qnDeal('ext'); if (!qnSignExt()) return nope('They no longer have the cap room for that.'); closeModal(); save(); render(); toast(`Signed: ${plural(o.yrs, 'year')} at ${money(o.sal)}.`); },
  qnmore() { if (!qnOn()) return; const n = qnMore(); save(); render(); toast(n ? `${plural(n, 'more club')} made an offer.` : 'Nobody else needs a quarterback.'); },
});
