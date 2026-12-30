// Online leagues: the Trades pages, drawn like the Trades tab of a franchise you play alone (js/officelook.js). Only the drawing lives here.
// What counts as a fair or possible trade, the offers between people and the moves themselves stay in js/online.js.
const OT_NAV = [['', [['home', 'Overview'], ['trade', 'Trade table'], ['find', 'Trade finder'], ['offers', 'Offers']]], ['Who to get', [['needs', 'Team needs'], ['help', 'Find a player']]], ['Around the league', [['stages', 'Every team'], ['past', 'Past trades']]]];
const otName = tid => esc(OL.who(tid)?.name || tname(tid)), otOut = () => OL.info.trades.filter(t => t.status === 'open' && t.mine);
const otGo = (sec, top = 1) => { const u = olUI(); u.page = 'trades'; u.ts = sec; closeModal(); olDraw(top); };
// The deal as the drawing helpers know it, and their buttons turned into the ones online leagues use.
const otDeal = s => ({ tid: s.tid, mine: s.give, theirs: s.get }), otSwap = h => h.replace(/data-a="tr\|mine\|/g, 'data-a="oladd|give|').replace(/data-a="tr\|theirs\|/g, 'data-a="oladd|get|').replace(/data-a="tradd\|mine\|/g, 'data-a="otpick|give|').replace(/data-a="tradd\|theirs\|/g, 'data-a="otpick|get|').replace(/data-a="p\|/g, 'data-a="olcard|');
const otShut = () => tradeClosed() ? 'Trades are closed until after the season' : L.phase === 'reg' ? 'Trades close after week 12' : 'Open until week 12';

// ---- the frame ----
// The pages with this frame, other files add theirs: name, the action that opens a section, the menu, the section Back leads to.
const OT_TABS = { trades: { n: 'Trades', go: 'otgo', nav: OT_NAV, home: 'home' } };
// o: tab, sec, t, sub, tools, body, foot, key, up (where Back leads)
function otPage(o) {
  const tab = o.tab || 'trades', F = OT_TABS[tab], t = T(OL.tid), r = capRoom(OL.tid), inn = olOffers().length, up = o.up || (o.sec === F.home ? 'oltab|home' : `${F.go}|${F.home}`);
  const item = ([k, n]) => `<button class="${k === o.sec ? 'foon' : ''}" ${k === o.sec ? 'aria-current="page"' : ''} data-a="${F.go}|${k}">${n}${k === 'offers' && inn ? ` (${inn})` : ''}</button>`;
  const swaps = [...Object.entries(OT_TABS).map(([k, x]) => [k, x.n]), ...olMore()];
  return `<div class="fo fopage otpage" style="--tc:${t.c1};--tc2:${t.c2}">
    <button class="foid" data-a="oltab|team" title="Your roster">${helmet(t, 52)}<span><b>${esc(t.name)}</b><small>${recStr(t)}</small></span></button>
    <nav class="fonav" aria-label="${F.n}"><h2>${F.n}</h2>${F.nav.map(([h, a]) => `${h ? `<h3>${h}</h3>` : ''}${a.map(item).join('')}`).join('')}</nav>
    <div class="foswaps" role="group" aria-label="League pages">${swaps.map(([k, n]) => `<button class="foswap ${k === tab ? 'foon' : ''}" ${k === tab ? 'aria-current="true"' : ''} data-a="oltab|${k}"><b>${esc(n)}</b></button>`).join('')}</div>
    <div class="fosave"><button data-a="oltab|home">Home</button><button data-a="olexit">All leagues</button></div>
    <header class="fohead"><div class="foh1"><button class="foback" data-foback data-a="${up}" aria-label="Back">${icon('left', 20)}</button><div><h1>${o.t}</h1><p>${o.sub || `${esc(OL.info.name)}, ${esc(olWhen())}`}${OL.err ? `<span class="badc">. ${esc(OL.err)}</span>` : ''}</p></div></div><button class="focap" data-a="oltab|team"><small>${r < 0 ? 'Over the cap' : 'Cap room'}</small><b class="${r < 0 ? 'badc' : ''}">${money(Math.abs(r))}</b></button></header>
    ${o.tools ? `<div class="fotools">${o.tools}</div>` : ''}<main class="fomain scr" data-s="ot:${o.key || o.sec}">${o.body}</main>${o.foot?.length ? `<footer class="fofoot">${foBar(o.foot).join('')}</footer>` : ''}</div>` + olBusy();
}
const otTeamRow = t => { const w = OL.who(t.id), n = needsOf(t.id); return `<button class="foteam ${t.id === OL.tid ? 'fome' : ''}" data-a="${t.id === OL.tid ? 'oltab|team' : 'olwith|' + t.id}">${helmet(t, 30)}<span class="fon"><b>${esc(t.name)}${w ? ` <i class="ol-who">${esc(w.you ? 'You' : w.name)}</i>` : ''}</b><small>${n.length ? 'Needs ' + n.join(', ') : 'No big needs'}</small></span><strong>${recStr(t)}</strong></button>`; };

// Would they give up this player for this one piece, and would both rosters and caps still fit?
const otFits = (p, id) => !olProblem(OL.tid, p.tid, [id], [p.id]) && !tradeProblem(p.tid, [id], [p.id]) && tradeEval(p.tid, [id], [p.id]).ratio >= 1;

const otPos = pos => foPos('x', pos, ['Picks']).replace(/data-a="sub\|x\|/g, 'data-a="olpos|') + `<input id="olq" type="search" placeholder="Search by name" aria-label="Search by name" value="${esc(olDeal().q)}">`;
// The finder of a franchise you play alone, held to the rules of an online league as well. Kept until the league changes.
function otFind(give, pos) {
  const u = olUI(), key = JSON.stringify([OL.id, OL.info.rev, OL.last, OL.info.people.length, give, pos]); if (u.fo?.key === key) return u.fo.a;
  const old = tradeProblem; let a; tradeProblem = (t, mine, theirs) => olProblem(OL.tid, t, mine, theirs) || old(t, mine, theirs);
  try { a = olAs(OL.tid, () => withPicksPriced(() => findOffers(give, pos))); } finally { tradeProblem = old; } u.fo = { key, a }; return a;
}

const otRoster = t => { const u = olUI(); Object.assign(u, { page: 'team', team: t, os: 'lineup' }); closeModal(); olDraw(1); }; // one team's roster, js/olteam.js

// ---- the pages ----
const OT = {
  home() {
    const n = olOffers().length, out = otOut().length, r = roster(OL.tid), act = r.filter(p => !p.res).length, shut = tradeClosed(), men = L.teams.filter(t => t.id !== OL.tid && OL.who(t.id)), sell = L.teams.filter(t => t.id !== OL.tid && !OL.who(t.id) && stageOf(t.id) === 'sell').sort((x, y) => winPct(x) - winPct(y)).slice(0, 5);
    return otPage({ sec: 'home', t: 'Trades', foot: [btn('otgo|find', 'Trade finder'), btn('otgo|trade', 'Trade table', 'go')], body: foFacts([
      ['Trades', shut ? 'Closed' : 'Open', shut ? 'Until after the season' : L.phase === 'reg' ? 'Deadline is week 12' : 'Until week 12', 'otgo|trade', shut ? '' : 'good'],
      ['Offers to you', n || 'None', n ? 'Open them' : 'Nobody is waiting for you', 'otgo|offers', n ? 'flag' : ''], ['Offers you sent', out || 'None', out ? 'Waiting for an answer' : 'Nothing is open', 'otgo|offers'],
      ['Roster', `${act}/${ACTIVE}`, `${r.length - act} of ${MAX_RESERVE} reserves`, 'oltab|team']])
      + `<div class="fotwo">${foBox('People in this league', men.length ? men.map(otTeamRow).join('') : foNone('Nobody has joined yet.'), foBtn('oltab|people', 'Managers'))}${foBox('Where you need help', `<div class="foneeds">${foNeedRows(6, 'otneed')}</div>`, foBtn('otgo|needs', 'Every position'))}${foBox('Computer teams that are selling', sell.length ? sell.map(otTeamRow).join('') : foNone('Nobody is selling right now.'), foBtn('otgo|stages', 'Every team'))}${foBox('Latest trades', (L.olog || []).slice(0, 4).map(x => `<button class="fonews" data-a="otall|1">${esc(tname(x.a))} sent ${esc(x.x[0])} to ${esc(tname(x.b))} for ${esc(x.x[1])}.</button>`).join('') || foNone('No trades yet.'), foBtn('otgo|past', 'Past trades'))}</div>` });
  },
  trade() {
    const s = olDeal(), v = olVerdict(s), w = OL.who(s.tid), any = s.give.length + s.get.length, them = T(s.tid), n = needsOf(s.tid), r = any && !w ? olAs(OL.tid, () => tradeEval(s.tid, s.give, s.get).ratio) : undefined, ppl = OL.people(), a = L.teams.map(t => t.id).filter(i => i !== OL.tid), A = a.filter(i => ppl.has(i)), B = a.filter(i => !ppl.has(i)), ids = [...A, ...B], nx = d => ids[(ids.indexOf(s.tid) + d + ids.length) % ids.length];
    const opt = (l, x) => x.length ? `<optgroup label="${l}">${x.map(i => `<option value="${i}" ${i === s.tid ? 'selected' : ''}>${esc(tname(i))}${OL.who(i) ? ', ' + esc(OL.who(i).name) : ''}, ${recStr(T(i))}</option>`).join('')}</optgroup>` : '', say = any ? esc(v.t) : w ? `${esc(w.name)} runs this team, and gets to say yes or no.` : STG[stageOf(s.tid)].say + needSay(s.tid);
    return otPage({ sec: 'trade', t: 'Trade table', sub: otShut(), foot: any ? [btn('olclear', 'Clear'), s.give.length ? btn('otgo|find', 'Other buyers') : '', v.more ? btn('olmore', 'What would work?') : '', btn('olsend', w ? 'Send offer' : 'Make trade', 'go')] : [btn('otgo|help', 'Find a player'), btn('otgo|shop', 'Shop your players')],
      body: `<div class="fowith" style="--tc:${them.c1};--tc2:${them.c2}"><button class="ar" data-a="olwith|${nx(-1)}" aria-label="Previous team">${icon('left', 20)}</button><button class="fohelm" data-a="otteam|${s.tid}" aria-label="Their roster">${helmet(them, 84)}</button><div><label><small>Trade with</small><select id="ol-with" aria-label="Trade with">${opt('People', A)}${opt('Computer teams', B)}</select></label><button class="fostg" data-a="otgo|stages">${w ? `<i class="fostage otman">${esc(w.name)}</i>` : foStage(s.tid)}<small>${n.length ? 'Needs ' + n.join(', ') : 'No big needs'}</small></button></div><button class="ar" data-a="olwith|${nx(1)}" aria-label="Next team">${icon('right', 20)}</button>${foSay(say, r, v.bad, r !== undefined).replace('data-a="trwhy"', 'data-a="otwhy"').replace('<p>', '<p role="status">')}</div>${otSwap(foSides(otDeal(s), { edit: 1 }))}` });
  },
  pick() {
    const s = olDeal(), us = s.side === 'give';
    return otPage({ sec: 'trade', up: 'otgo|trade', key: 'pick' + s.side + s.pos, t: us ? 'You send' : 'You get', sub: `${s[s.side].length} picked from ${esc(theT(us ? OL.tid : s.tid))}. You send ${s.give.length} and get ${s.get.length}`, tools: otPos(s.pos),
      foot: [btn('olside|' + (us ? 'get' : 'give'), us ? 'Their players' : 'Your players'), us ? btn('otgo|find', 'Find offers', s.give.length ? 'on' : '') : '', btn('otgo|trade', 'Done', 'go')], body: `<div id="ollist">${olList()}</div>` });
  },
  // The trade finder: first who you would give up, then what every other team would send for that.
  shop() {
    const s = olDeal(), n = s.give.length; s.side = 'give';
    return otPage({ sec: 'find', key: 'shop' + s.pos, t: 'Trade finder', sub: n ? `You would give up ${esc(s.give.map(giveName).join(', '))}` : 'Pick who you would give up, then see what every team offers', tools: otPos(s.pos), foot: [n ? btn('olclear', 'Clear') : '', btn('otgo|find', 'Find offers', 'go')], body: `<div id="ollist">${olList()}</div>` });
  },
  find() {
    const u = olUI(), s = olDeal(); if (!s.give.length) { u.ts = 'shop'; return OT.shop(); }
    const pos = u.fp || 'All', a = otFind(s.give, pos), fresh = s.give.map(asset).find(x => !isPick(x) && justSigned(x));
    const none = tradeClosed() ? 'The trade deadline has passed. Trades reopen after the season.' : fresh ? `${esc(nm(fresh))} only just signed with you, so computer teams cannot trade for him yet.` : pos !== 'All' ? `Nobody offers ${pos === 'Picks' ? 'only picks' : (/^[ILOR]/.test(pos) ? 'an ' : 'a ') + pos} for that. Try All.` : 'No team wants that package right now. Add a pick, or give up someone else.';
    return otPage({ sec: 'find', key: 'find' + pos, up: 'otgo|shop', t: a.length ? `${a.length} offer${a.length === 1 ? '' : 's'}` : 'Trade finder', sub: `You give ${esc(s.give.map(giveName).join(', '))}`, tools: foPos('x', pos, ['Picks'], POS.filter(x => x !== 'K')).replace(/data-a="sub\|x\|/g, 'data-a="otfpos|'), foot: [btn('otgo|shop', 'Change what you give')],
      body: a.length ? (a.some(o => OL.who(o.tid)) ? foNote('Offers from teams with a person are only an idea of what is fair. They still get to say yes or no.') : '') + `<div class="fooffers">${a.map((o, i) => { const w = OL.who(o.tid), h = foOffer(o, i).replace('data-a="fopen|', 'data-a="otopen|'); return w ? h.replace(foStage(o.tid), () => `<i class="fostage otman">${esc(w.name)}</i>`) : h; }).join('')}</div>` : foNone(none) });
  },
  offers() {
    const all = OL.info.trades, inn = olOffers(), out = otOut(), done = all.filter(t => !['open', 'withdrawn'].includes(t.status)).slice(0, 8);
    const card = t => { const tid = t.mine ? t.b : t.a, c = T(tid), no = olProblem(t.a, t.b, t.give, t.get), id = esc(t.id); return `<section class="otoffer" style="--tc:${c.c1};--tc2:${c.c2}"><div class="fowith">${helmet(c, 64)}<div><small>${t.mine ? 'You sent this to' : 'Offer from'}</small><b>${otName(tid)}</b><small>${esc(tname(tid))}, ${recStr(c)}</small></div>${no ? foSay(esc(no), undefined, 1) : ''}<div class="otacts">${(t.mine ? [btn('olpull|' + id, 'Withdraw')] : [no && tradeClosed() ? '' : btn('olcounter|' + id, 'Counter'), btn('olno|' + id, 'Decline'), no ? '' : btn('olyes|' + id, 'Accept', 'go')]).filter(Boolean).map(b => foBar([b])[0]).join('')}</div></div>${otSwap(foSides({ tid, mine: t.mine ? t.give : t.get, theirs: t.mine ? t.get : t.give }))}</section>`; };
    return otPage({ sec: 'offers', t: 'Offers', sub: inn.length ? `${inn.length} ${inn.length === 1 ? 'offer waits' : 'offers wait'} for your answer` : 'Trades between you and the others', foot: [btn('otgo|trade', 'New trade', inn.length ? '' : 'go')],
      body: (inn.length ? inn.map(card).join('') : foNone('Nobody has sent you an offer. When they do, you answer it here.')) + (out.length ? foBox('Waiting for an answer', '') + out.map(card).join('') : '') + (done.length ? foBox('Already answered', done.map(t => `<div class="fonews otdone"><span>${t.mine ? 'You offered' : ''} ${t.mine ? otName(t.b) : otName(t.a) + ' offered you'} ${esc(olNames(t.give))} for ${esc(olNames(t.get))}</span><u class="fotag ${t.status === 'accepted' ? '' : 'foquiet'}">${t.status === 'accepted' ? 'Accepted' : 'Declined'}</u></div>`).join('')) : '') });
  },
  needs: () => otPage({ sec: 'needs', t: 'Team needs', sub: 'Your starters against the other 31 teams, biggest need first', body: `<div class="foneeds">${foNeedRows(POS.length, 'otneed')}</div>${foNote('Press a position to find players who would help.')}` }),
  help() {
    const u = olUI(), n = needsOf(OL.tid), pos = POS.includes(u.hp) ? u.hp : n[0] || 'WR', s = starterOf(pos), key = JSON.stringify([OL.id, OL.info.rev, OL.last, pos, L.olog?.length, OL.info.people.length]); if (u.tg?.key !== key) u.tg = { key, a: withPicksPriced(() => { const mine = myAssets(OL.tid).map(id => ({ id, v: nowVal([id]) })).filter(x => x.v > 1).sort((a, b) => a.v - b.v); return targetsAt(pos).map(x => ({ p: x.p.id, give: OL.who(x.p.tid) || !x.give ? undefined : otFits(x.p, x.give) ? x.give : mine.find(m => otFits(x.p, m.id))?.id })); }) };
    const a = u.tg.a.map(x => ({ p: P(x.p), give: x.give })).filter(x => x.p);
    return otPage({ sec: 'help', key: 'help' + pos, t: 'Find a player', sub: n.length ? `Your biggest needs: ${n.map(k => POS_NAME[k].toLowerCase()).join(' and ')}` : 'You have no big needs', tools: foTabs('x', POS.filter(x => x !== 'K'), pos, 'Position').replace(/data-a="sub\|x\|/g, 'data-a="otneed|'),
      body: (s ? foBox('Your starter to beat', otSwap(foList([foRow(s, { note: `Age ${s.age}, ${foYears(s.con?.yrs || 0)} left` })], 1))) : foNote(`You have an open ${pos} spot.`)) + foBox('Better players', a.length ? foList(a.map(({ p, give }) => { const w = OL.who(p.tid); return foRow(p, { a: `otget|${p.id}${give && !w ? '|' + give : ''}`, note: `${esc(T(p.tid).name)}, age ${p.age}`, sub: w ? 'ask ' + esc(w.name) : give ? `for ${esc(giveName(give))}` : 'costs more' }); })) : foNone(tradeClosed() ? 'The trade deadline has passed. Trades reopen after the season.' : 'Nobody better than your starter is within reach.')) });
  },
  stages: () => otPage({ sec: 'stages', t: 'Every team', sub: 'What each team is after, and where it is weak. Press one to trade', body: `<div class="fostages">${Object.keys(STG).map(k => { const a = L.teams.filter(t => stageOf(t.id) === k).sort((x, y) => winPct(y) - winPct(x) || teamRate(y.id) - teamRate(x.id)); return foBox(`${STG[k].n} <i>${a.length}</i>`, foNote(STG[k].d) + a.map(otTeamRow).join('')); }).join('')}</div>` }),
  past() {
    const u = olUI(), own = !u.all, a = (L.olog || []).filter(x => !own || x.a === OL.tid || x.b === OL.tid).slice(0, 40), part = n => { const m = n.match(/^(.*) \((\w+)\)$/), pos = m && (POS_COL[m[2]] ? m[2] : ['CB', 'S'].includes(m[2]) ? 'DB' : ''); return `<li>${pos ? foChip(pos, m[2]) + esc(m[1]) : foCaps(esc(n))}</li>`; }, list = (h, x) => `<div><small>${h}</small><ul>${x.split(', ').map(part).join('')}</ul></div>`;
    const one = x => { const flip = own && x.b === OL.tid, me1 = flip ? x.b : x.a, tid = flip ? x.a : x.b, c = T(own ? tid : x.a), sent = x.x[flip ? 1 : 0], got = x.x[flip ? 0 : 1], w = OL.who(tid), v = OL.who(me1); return `<section class="fopast otpast" style="--tc:${c.c1};--tc2:${c.c2}"><div class="fopw">${helmet(c, 44)}<span class="fon"><b>${esc(tname(own ? tid : x.a))}</b><small>${own ? w ? esc(w.name) + ', ' : '' : `${v ? esc(v.name) + ', ' : ''}with ${esc(tname(tid))}, `}${x.y} ${esc(x.w)}</small></span></div>${list(own ? 'You got' : `${esc(T(me1).name)} got`, got)}${list(own ? 'You sent' : `${esc(T(tid).name)} got`, sent)}</section>`; };
    return otPage({ sec: 'past', key: 'past' + own, t: 'Past trades', tools: `<div class="fotabs fosw" role="group" aria-label="Whose trades"><button class="${own ? 'foon' : ''}" aria-pressed="${own}" data-a="otall|">Your trades</button><button class="${own ? '' : 'foon'}" aria-pressed="${!own}" data-a="otall|1">Whole league</button></div>`, body: a.length ? a.map(one).join('') : foNone(own ? 'Trades you make show up here.' : 'No trades yet.') });
  },
  done: () => { const d = olUI().done; return d ? otPage({ sec: 'trade', key: 'done', up: 'otgo|trade', t: 'Trade complete', sub: `With ${esc(theT(d.tid))}`, foot: [btn('otgo|trade', 'Done', 'go')], body: `<div class="otdeal">${foSay('Deal. Pleasure doing business.')}</div>` + otSwap(foSides(d, { done: 1 })) }) : OT.trade(); },
};
olTrades = () => (OT[olUI().ts] || OT.home)();
{ const old = olPage; olPage = function () { return olUI().page === 'trades' ? olTrades() : old(); }; }
// One side's players and picks. Also drawn again while you type in the search box.
olList = function () {
  const s = olDeal(), us = s.side === 'give', tid = us ? OL.tid : s.tid, q = s.q.trim().toLowerCase(), has = new Set(s[s.side]), beats = foBeats(), a = s.pos === 'Picks' ? [] : roster(tid).filter(p => (s.pos === 'All' || p.pos === s.pos) && (!q || full(p).toLowerCase().includes(q))).sort(olByPos), ks = q || !['All', 'Picks'].includes(s.pos) ? [] : olPicks(tid);
  return (ks.length ? `<div class="fopicks fotop">${ks.map(k => foPick(k, `oladd|${s.side}|${k.id}`, { sel: has.has(k.id) })).join('')}</div>` : '') + (a.length ? foList(a.map(p => foRow(p, { a: `oladd|${s.side}|${p.id}`, sel: has.has(p.id), note: `Age ${p.age}, ${p.con?.yrs ? foYears(p.con.yrs) + ' left' : 'deal is over'}`, tag: has.has(p.id) ? 'Picked' : p.inj ? `Out ${p.inj.w}w` : !us && beats(p) ? 'Upgrade' : '', tagc: !has.has(p.id) && p.inj ? 'fored' : '' }))) : ks.length ? '' : foNone('Nobody here.'));
};

// ---- getting around ----
// Opening Trades: offers first, then a trade you were putting together, then the overview.
{ const old = ACT.oltab; ACT.oltab = function (k) { if (k === 'trades' && OL.open() && !OL.busy) { const u = olUI(), s = olDeal(); u.ts = olOffers().length && !s.give.length && !s.get.length ? 'offers' : s.give.length || s.get.length ? 'trade' : 'home'; } old.call(this, k); }; }
for (const k of ['olwith', 'olput']) { const old = ACT[k]; ACT[k] = function (x) { if (OL.busy || !OL.open()) return; olUI().ts = 'trade'; return old.call(this, x); }; }
{ const old = ACT.olcounter; ACT.olcounter = function (id) { const u = olUI(), was = u.tr; return old.call(this, id).then(() => { if (u.tr !== was && OL.open()) otGo('trade'); }); }; }
{ const old = ACT.olsend; ACT.olsend = async function () { const u = olUI(), s = olDeal(), d = { ...otDeal(s), mine: [...s.give], theirs: [...s.get] }, who = OL.who(s.tid); await old.call(this); if (!OL.open() || u.page !== 'trades' || !d.mine.length && !d.theirs.length || u.tr.give.length + u.tr.get.length) return; u.done = d; otGo(who ? 'offers' : 'done'); }; }
{ const old = ACT.olyes; ACT.olyes = async function (id) { const u = olUI(), t = olTrade(id), n = L.olog?.[0]?.id; await old.call(this, id); if (!OL.open() || !t || u.page !== 'trades' || olTrade(id)?.status !== 'accepted' || L.olog?.[0]?.id === n) return; u.done = { tid: t.a, mine: t.get, theirs: t.give }; otGo('done'); }; }
Object.assign(ACT, {
  otgo(k) { if (OL.busy || !OL.open()) return; const s = olDeal(), u = olUI(); if (k === 'find' && u.ts === 'shop' && !s.give.length) return nope('Pick who you would give up first.'); if (k === 'find') u.fp = 'All'; if (k === 'shop' || k === 'find') Object.assign(s, { side: 'give', pos: 'All', q: '' }); otGo(k); }, otall(v) { if (OL.busy || !OL.open()) return; olUI().all = !!v; otGo('past'); }, otneed(k) { if (OL.busy || !OL.open()) return; olUI().hp = k; otGo('help'); }, otteam(t) { if (OL.busy || !OL.open()) return; otRoster(+t); },
  otfpos(k) { if (OL.busy || !OL.open()) return; olUI().fp = k; otGo('find'); },
  otopen(i) { const u = olUI(), o = u.fo?.a[+i]; if (!o || OL.busy || !OL.open()) return; Object.assign(olDeal(), { tid: o.tid, give: [...o.mine], get: [...o.theirs], side: 'get', q: '' }); otGo('trade'); },
  otpick(side, pos) { if (OL.busy || !OL.open()) return; Object.assign(olDeal(), { side, pos, q: '' }); otGo('pick'); },
  otget(id, give) { const p = P(+id); if (!p || OL.busy || !OL.open()) return; Object.assign(olDeal(), { tid: p.tid, get: [p.id], give: give ? [give[0] === 'k' ? give : +give] : [], side: 'get', q: '' }); otGo('trade'); },
  otwhy() { const s = olDeal(); if (OL.busy || !OL.open()) return; UI.tr = otDeal(s); olAs(OL.tid, whyCard); const b = $('#sheet [data-a=trask]'); if (b) olVerdict(s).more ? b.dataset.a = 'otmore' : b.remove(); }, otmore() { closeModal(); ACT.olmore(); },
});
// Keep the place in a long list when something is added to the trade or the league changes.
{ const old = olDraw; olDraw = function (top) { const a = $('.otpage>.fomain'), k = a?.dataset.s, y = a?.scrollTop; old(top); const b = $('.otpage>.fomain'); if (b && !top && b.dataset.s === k) b.scrollTop = y; }; }
