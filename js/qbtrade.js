// NFL My Career: asking for a trade. You ask, the front office decides, and then it has to find a deal that both teams would really make.
// Everything is kept in L.career.treq: { st: 'open' | 'no', at, k, want, pub, y }.
const QT_CLUBS = 3; // how many clubs you can name
const qtOpen = () => { const p = v2QB(); return !!p && !qc().done && !tradeClosed() && p.con?.yrs > 0 && !qc().contractNeeded && qc().rookieSigned !== false; };
const qtReq = () => { const c = qc(), r = c?.treq; return r && r.y === qtYear() ? r : null; }, qtYear = () => L.phase === 'off' ? L.year + 1 : L.year; // a request belongs to one season
const qtHurt = p => p?.inj?.w >= 6; // no club trades for a man who fails the physical
const qtBest = t => roster(t).filter(p => p.pos === 'QB' && !p.career && (!p.inj || p.inj.w < 6)).sort((a, b) => raw(b) - raw(a))[0];
// What a club would send for you: picks first, then young players or its own quarterback. Both sides have to gain by it, and both have to fit it under the cap.
function qtDeal(t) {
  const p = v2QB(), q = qtBest(t), need = raw(p) + grace() - (q ? raw(q) : 1); if (t === me() || !qtOpen() || justSigned(p) || qtHurt(p) || need < .2) return null;
  const want = Math.max(4, playerValue(p) * .6), left = roster(me()).some(x => x.pos === 'QB' && !x.career && raw(x) >= 2.4), all = myAssets(t).map(asset).filter(a => a && !a.nflExtra && (isPick(a) || !v21CoreQB(a) && a.pos !== 'K' && healthy(a) && !a.ret && (a.pos === 'QB' || a.age < 27 && raw(a) < 4.2 && raw(a) > 2.2))).map(a => ({ a, v: valueTo(a, t, true), m: valueTo(a, me()) })).filter(x => x.v > 1 && x.m > 1);
  const picks = all.filter(x => isPick(x.a)).sort((x, y) => y.m - x.m), men = all.filter(x => !isPick(x.a)).sort((x, y) => (y.a === q) - (x.a === q) || y.m - x.m), give = [], fits = ids => tradeEval(t, [p.id], ids).ratio >= 1; let got = 0;
  const add = x => { if (give.length < 3 && got < want * 1.6 && fits([...give, x.a.id])) { give.push(x.a.id); got += x.m; } }; if (!left && men[0]?.a === q) add(men[0]); for (const x of picks) if (give.length < 2 || got < want) add(x); for (const x of men) if (got < want && !give.includes(x.a.id)) add(x);
  return got >= want && !tradeProblem(t, [p.id], give) ? { t, give, need } : null;
}
// The market is worked out once a week, because it looks at every roster in the league.
let qtMemo = { k: '' };
function qtMarket() {
  const p = v2QB(), k = [L.seed0, slot, v2Clock(), me(), p?.id, p?.nt, p?.con?.yrs, Math.round(raw(p) * 20), healthy(p)].join(); if (qtMemo.k !== k) qtMemo = { k, a: withPicksPriced(() => L.teams.map(t => qtDeal(t.id)).filter(Boolean)).sort((a, b) => winPct(T(b.t)) + teamRate(b.t) * .4 - winPct(T(a.t)) - teamRate(a.t) * .4) }; return qtMemo.a;
}
const qtSay = give => give.map(asset).filter(Boolean).map(a => isPick(a) ? `a ${a.y} round ${a.r} pick` : `${full(a)} (${spotOf(a)})`).join(', ').replace(/, ([^,]*)$/, ' and $1');
// Will the front office go along? A star is hard to let go. A bad season, a short contract, a seat on the bench or a good backup make it easier.
function qtOdds(pub) {
  const c = qc(), p = v2QB(), t = T(me()), b = rivalQB(), g = t.w + t.l + (t.t || 0), why = [], add = (v, x) => { if (Math.abs(v) >= .05) why.push([v, x]); return v; };
  let o = .5 + add(-clamp((raw(p) - 3.1) * .26, -.2, .34), raw(p) > 3.1 ? 'they see you as their quarterback' : 'they are not sure about you') + add(clamp((c.tr - 55) * .004, -.12, .16), c.tr > 55 ? 'the coach respects you and will back you' : 'you have little credit with the coach');
  o += add(g > 3 ? clamp((.5 - winPct(t)) * .45, -.16, .2) : 0, winPct(t) < .5 ? 'the team is losing' : 'the team is winning') + add(p.con.yrs === 1 ? .12 : 0, 'your contract runs out') + add(c.bench ? .3 : 0, 'you are on the bench') + add(b ? clamp((raw(b) - raw(p) + .5) * .25, 0, .25) : 0, b ? `${nm(b)} could replace you` : '') + add(p.exp < 1 ? -.18 : 0, 'they only just drafted you') + (pub ? .3 : 0) + (qtReq()?.n || 0) * .08;
  const top = s => why.filter(x => x[1] && x[0] * s > 0).sort((a, b) => Math.abs(b[0]) - Math.abs(a[0])).slice(0, 2).map(x => x[1]).join(', and '); return { o: clamp(o, .05, .95), up: top(1), down: top(-1) };
}
const qtAgain = r => r.at + 4 - clockNow(), qtNote = (s, n) => { v2Note(s); if (n) news(s, n); };
function qtAsk(pub) {
  const c = qbReady(), p = v2QB(), r = qtReq(); if (!c || !qtOpen() || justSigned(p) || ['open', 'done'].includes(r?.st) || pub && (r?.st !== 'no' || r.pub) || !pub && r && (r.pub || qtAgain(r) > 0) || !qtMarket().length) return false;
  const yes = compHash(['qt', L.seed0, p.id, v2Clock(), +!!pub].join(':')) < qtOdds(pub).o, gm = gmOf(me()).n, hit = (t, l) => { c.tr = r2(clamp(c.tr - t, 0, 100)); c.rl.ld = r2(clamp(c.rl.ld - l, 0, 100)); };
  const n = yes ? 0 : (r?.n || 0) + 1; c.treq = { n, st: yes ? 'open' : 'no', at: clockNow(), k: '', y: qtYear(), want: (c.qtw || []).filter(id => id !== me()), pub: +!!pub }; pub ? (hit(10, 8), c.brand = clamp(c.brand - 8, 0, 100)) : hit(yes ? 5 : 3, yes ? 4 : 0);
  if (pub) news(`${full(p)} says in public that he wants out of ${T(me()).city}.`, { p: p.id, big: 1, bad: 1 }); else if (yes) news(`${full(p)} has asked ${theT(T(me()))} for a trade.`, { p: p.id, big: 1 });
  v2Note(yes ? `${gm} agrees to look for a trade.` : pub ? `${gm} does not give in. You stay.` : `${gm} turns down your trade request.`); if (yes) qtLook(1); return yes ? 1 : 0;
}
// One round of phone calls: right after you ask, every week until the deadline, and at each step of the offseason.
function qtLook(first) {
  const c = qc(), r = qtReq(), p = v2QB(); if (!r || r.st !== 'open' || c.event || r.k === v2Clock()) return; if (!qtOpen()) { if (tradeClosed()) { c.treq = null; qtNote('The trade deadline passed without a deal. You stay for now.'); } return; }
  r.k = v2Clock(); const a = qtMarket().filter(d => (!r.want.length || r.want.includes(d.t)) && d.t !== r.not), slow = L.phase === 'reg' && L.week < 10; if (!a.length || !chance(Math.min(.65, a.length * (slow ? .13 : .2)) * (first ? .6 : 1))) return;
  const d = wpick(a, x => .3 + x.need + winPct(T(x.t))); c.event = { t: `${tname(d.t)} ${does(d.t, 'want')} you`, tag: 'TRADE', b: `${gmOf(me()).n} has a deal: you go to ${theT(T(d.t))} (${recStr(T(d.t))}) for ${qtSay(d.give)}. Your contract goes with you: ${money(p.con.sal)} a year, ${plural(p.con.yrs, 'year')} left.${healthy(p) ? '' : ` You start there once you are healthy, in about ${wks(p.inj?.w || 1)}.`}`, o: [[`Go to ${T(d.t).city}`, 'A new coach, new receivers and a fresh start', 'do', ['qtrade', 1, d.t, d.give]], ['Turn it down', 'They keep looking. Trust −3', 'do', ['qtrade', 0, d.t]], ['Stay after all', 'Take the request back', 'do', ['qtrade', 2]]] };
}
function qtMove(t, give) {
  const c = qbReady(), p = v2QB(), was = me(), pub = c.treq?.pub; if (!qtOpen() || t === was || tradeProblem(t, [p.id], give)) return false;
  doTrade(t, [p.id], give); p.nt = p.sg = 0; delete p.fl; delete p.sold; p.career = true; p.res = false; for (const o of Object.values(L.nflOverrides || {})) for (const k in o) if (o[k] === p.id) delete o[k]; if (L.nflOverrides) (L.nflOverrides[t] ||= {})['QB|0'] = p.id;
  L.me = t; (c.contracts ||= []).unshift({ y: qtYear(), t, sal: p.con.sal, yrs: p.con.yrs, tr: 1 }); (c.moves ||= []).push({ y: qtYear(), a: was, b: t }); Object.assign(c, { treq: { st: 'done', y: qtYear(), at: clockNow(), want: [] }, qtw: [], since: qtYear(), bench: 0, warned: 0, campB: 0, plan: null, lineup: null, want: null, wg: null, voiced: 0, who: null, rc: {}, left: { t: was, y: qtYear() }, tr: pub ? 52 : 57, happiness: clamp(c.happiness + 8, 0, 100) }); Object.assign(c.rl, { oc: 50, ld: pub ? 44 : 49 });
  for (const x of [was, t]) { v2FillTeam(x); stopGap(x); if (!activeUp(x, 'QB')) { let b = faPool().filter(q => q.pos === 'QB' && healthy(q)).sort((a, b) => raw(b) - raw(a)).find(q => raw(q) < 2.4); if (!b) { b = makePlayer('QB', 1.9, ri(25, 31)); L.pl[b.id] = b; } signTo(b, x, 1, 1); tidyTeam(x); } } // if you come in hurt, somebody has to play until you are back
  v2ProtectQB(); meetStaff(); if (L.phase === 'reg') { scoutWeek(); weekGoals(); } return true;
}
QTALK.qtrade = (how, t, give) => {
  const c = qbReady(); if (how === 1) { const old = T(me()); return qtMove(t, give) ? `Welcome to ${T(t).city}. ${full(v2QB())} leaves ${theT(old)}.` : 'The deal fell apart at the last minute. They keep looking.'; }
  if (how === 2) { c.treq = null; c.tr = clamp(c.tr + 2, 0, 100); return 'You take it back. You stay.'; } c.tr = clamp(c.tr - 3, 0, 100); if (c.treq) c.treq.not = t; return `You say no to ${theT(T(t))}.`;
};
{
  const make = v2MakeEvent; v2MakeEvent = function () { if (L.mode === 'player' && L.phase === 'reg' && qc() && !qc().done) qtLook(); return make(); };
  for (const [get, set] of [[() => v2RunMarket, f => v2RunMarket = f], [() => v2RunDraft, f => v2RunDraft = f]]) { const run = get(); set(function (...a) { const out = run.apply(this, a); if (L?.mode === 'player' && qc()?.treq && !qc().done) { qtLook(); if (qc().event) { save(); render(); scheduleMoment(); } } return out; }); }
  const page = v2ContractsPage; v2ContractsPage = function () { const html = page(); return L.mode === 'player' && v2QB() && !qc().done && !qc().contractNeeded ? html.replace(/(<section class="v2panel ?"><h2>Contract history)/, m => qtPanel() + m) : html; };
}
function qtPanel() {
  const c = qbReady(), p = v2QB(), r = qtReq(), gm = esc(gmOf(me()).n), box = h => v2Panel('Trade request', h); if (tradeClosed()) return box('<p>The trade deadline has passed. You can ask again after the season.</p>'); if (!(p.con?.yrs > 0) || c.rookieSigned === false) return '';
  if (justSigned(p)) return box(`<p>You just signed here. You can ask for a trade ${p.nt % 20 ? 'from Week ' + p.nt % 20 : 'after the season'}.</p>`); const names = a => a.map(id => esc(tname(id))).join(', ');
  if (r?.st === 'done') return box(`<p>${esc(tname(me()))} just traded for you. You can ask again next season.</p>`);
  if (qtHurt(p) && r?.st !== 'open') return box(`<p>You are out for ${wks(p.inj.w)}. No club trades for a quarterback who cannot pass the physical. Ask again closer to your return.</p>`);
  if (r?.st === 'open') return box(`<p><b>${gm} is looking for a deal${r.want.length ? ` with ${names(r.want)}` : ''}.</b> You hear about it when there is one, and nothing happens without your yes.${L.phase === 'reg' ? ' The deadline is Week 12.' : ''}</p><div class="row end">${v2Button('qtback', 'Take the request back')}</div>`);
  const a = qtMarket(), w = (c.qtw || []).filter(id => a.some(d => d.t === id)), { o, up, down } = qtOdds(), wait = r?.st === 'no' ? qtAgain(r) : 0, lead = `<p>You can ask to leave. ${gm} makes the final call, and then has to find a deal.</p>`; if (!a.length) return box(lead + '<p class="v2muted">Your agent finds no club that needs you and can pay the price right now. Check again later.</p>');
  if (r?.st === 'no' && (wait > 0 || r.pub)) return box(`<p>${gm} said no${down ? `: ${esc(down)}` : ''}.</p><p class="v2muted">${r.pub ? 'You can ask again next season.' : `You can ask again in ${plural(wait, 'week')}, or say it in public. That is harder to ignore, and it costs you: trust −10, public image −8, and the locker room will not like it.`}</p>${r.pub ? '' : `<div class="row end">${v2Button('qtask|1', `Go public · ${pct(qtOdds(1).o).replace(' he agrees', '')}`)}</div>`}`);
  return box(lead + `<p class="v2muted">${plural(a.length, 'club')} would make a fair offer${a.length > 12 ? '. Here are the best 12' : ''}. Name up to ${QT_CLUBS}, or none to hear from all of them. More clubs means a faster deal.</p><div class="qtlist">${a.slice(0, 12).map(d => { const q = qtBest(d.t); return `<button class="v2offer ${w.includes(d.t) ? 'on' : ''}" data-a="qtpick|${d.t}" aria-pressed="${w.includes(d.t)}">${helmet(T(d.t), 40)}<div><b>${esc(tname(d.t))}</b><small>${recStr(T(d.t))} · ${q ? `${esc(nm(q))}, ${Math.round(35 + raw(q) * 13)} overall` : 'no quarterback'}</small></div><strong>${w.includes(d.t) ? 'Named' : ''}</strong></button>`; }).join('')}</div><p>${pct(o).replace('he agrees', 'they agree')}.${up ? ` It helps that ${esc(up)}.` : ''}${down ? ` Against you: ${esc(down)}.` : ''}</p><div class="row end">${v2Button('qtask|0', w.length ? 'Ask for these clubs' : 'Ask for a trade', 'v2primary')}</div>`);
}
Object.assign(ACT, {
  qtpick(id) { const c = qc(), n = +id; if (!c || !qtMarket().some(d => d.t === n)) return; const live = (c.qtw || []).filter(x => qtMarket().some(d => d.t === x)); if (live.includes(n)) c.qtw = live.filter(x => x !== n); else if (live.length >= QT_CLUBS) return nope(`You can name ${QT_CLUBS} clubs.`); else c.qtw = [...live, n]; save(); redo(); },
  qtask(pub) { if (!qc()) return; const { o } = qtOdds(+pub); modal(`<h2>${+pub ? 'Go public?' : 'Ask for a trade?'}</h2><p>${+pub ? 'You tell the press that you want out. Trust −10, public image −8, and the locker room will not like it.' : 'Trust −5 if they agree, −3 if they say no. Your teammates hear about it either way.'}</p><p>${pct(o).replace('he agrees', 'they agree')}. You can still turn down any deal they find.</p><div class="row end">${btn('close', 'Not now')}${btn('qtgo|' + +pub, +pub ? 'Go public' : 'Ask', 'go')}</div>`); },
  qtgo(pub) { const yes = qtAsk(+pub); closeModal(); if (yes === false) return; save(); render(); toast(yes ? qc().event ? 'They agree, and there is already a call.' : 'They agree to look for a deal.' : 'They say no.'); if (qc().event) scheduleMoment(); },
  qtback() { const c = qc(); if (qtReq()?.st !== 'open') return; c.treq = null; c.tr = clamp(c.tr + 2, 0, 100); v2Note('You took your trade request back.'); save(); render(); toast('You stay.'); },
});
