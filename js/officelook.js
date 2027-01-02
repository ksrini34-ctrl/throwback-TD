// The front office as three tabs: "Trades", "Free agency", and "Contracts & draft" (money and picks).
// Only the drawing and the menus live here. Prices, trades, contracts and the draft follow the same rules as before.

const FO = {
  t: { n: 'Trades', d: 'Trade table, block, needs', v: 'moves', s: [
    ['', [['home', 'Overview'], ['trade', 'Trade table'], ['block', 'Trade block']]],
    ['Who to get', [['needs', 'Team needs'], ['help', 'Find a player']]],
    ['Around the league', [['stages', 'Every team'], ['past', 'Past trades']]]] },
  f: { n: 'Free agency', d: 'Free agents and prices', v: 'agency', s: [
    ['', [['home', 'Overview'], ['fa', 'Free agents']]],
    ['The market', [['market', 'Market prices'], ['signed', 'Biggest signings']]]] },
  c: { n: 'Contracts & draft', d: 'Contracts, scouting, picks', v: 'deals', s: [
    ['', [['home', 'Overview'], ['deals', 'Contracts'], ['calendar', 'Offseason calendar']]],
    ['Draft', [['scouts', 'Scouting'], ['pros', 'Draft board'], ['class', 'This class'], ['mock', 'Mock draft'], ['picks', 'Past picks']]]] },
};
const FO_GO = {
  needs: () => ACT.view('foneeds'), stages: () => ACT.view('fostages'), calendar: () => ACT.view('calendar'), fa: () => ACT.view('fa'),
  trade() { UI.sub.ts = ''; ACT.view('trade'); }, block: () => ACT.tblock(), past() { UI.sub.ts = 'past'; ACT.view('trade'); }, help() { UI.sub.hp = needsOf(me())[0] || 'WR'; UI.sub.ts = 'help'; ACT.view('trade'); },
};
for (const [k, v] of [['deals', 'Deals'], ['market', 'Market'], ['signed', 'Signed']]) FO_GO[k] = () => { UI.sub.mn = v; ACT.view('money'); };
for (const [k, v] of [['pros', ''], ['class', 'class'], ['mock', 'mock'], ['scouts', 'scouts'], ['picks', 'past']]) FO_GO[k] = () => { UI.sub.dv = v; ACT.view('draft'); };
ACT.fogo = k => FO_GO[k]?.();
const foDrafting = () => L.phase === 'off' && ['draft', 'udfa'].includes(L.stage), foHidden = k => k === 'deadline' ? !ddWeek() : k === 'calendar' ? L.phase !== 'off' : ['class', 'mock', 'scouts'].includes(k) && foDrafting();

// ---- the frame: the tab's own menu on the left, the page beside it ----
const foBtn = (a, t, c = '') => `<button class="fob ${c}" data-a="${a}">${t}</button>`;
const foWhen = () => L.phase === 'off' ? `${L.year} offseason` : L.phase === 'reg' ? `${L.year}, week ${L.week}` : L.phase === 'post' ? `${L.year} playoffs` : `${L.year}, preseason`;
const foBar = a => a.filter(Boolean).map(b => b.replace(/class="([^"]*)"/, (m, c) => `class="fob ${/\bgo\b/.test(c) ? 'fogo' : /\bon\b/.test(c) ? 'foon' : ''}"`)); // buttons other files made, in this look
// o: tab, sec (the page in the menu), t, sub, tools (filters under the title), body, foot, key, up (where Back leads), wide
function foPage(o) {
  const F = FO[o.tab], t = T(me()), r = capRoom(me()), up = o.up === undefined ? o.sec === 'home' ? 'view|home' : 'view|' + F.v : o.up; UI.foTab = o.tab;
  const item = ([k, n]) => foHidden(k) ? '' : `<button class="${k === o.sec ? 'foon' : ''}" ${k === o.sec ? 'aria-current="page"' : ''} data-a="${k === 'home' ? 'view|' + F.v : 'fogo|' + k}">${n}</button>`, foot = foBar(o.foot || []);
  return `<div class="fo fopage" style="--tc:${t.c1};--tc2:${t.c2}">
    <button class="foid" data-a="c302team" title="Team report">${teamLogo(t, 48)}<span><b>${esc(t.name)}</b><small>${recStr(t)}</small></span></button>
    <nav class="fonav" aria-label="${F.n}"><h2>${F.n}</h2>${F.s.map(([h, a]) => `${h ? `<h3>${h}</h3>` : ''}${a.map(item).join('')}`).join('')}</nav>
    <div class="foswaps" role="group" aria-label="Front office">${Object.values(FO).map(x => `<button class="foswap ${x === F ? 'foon' : ''}" ${x === F ? 'aria-current="true"' : ''} data-a="view|${x.v}"><b>${x.n}</b></button>`).join('')}</div>
    <div class="fosave"><button data-a="view|home">Home</button>${manualSaveButton()}</div>
    <header class="fohead"><div class="foh1">${up ? `<button class="foback" data-foback data-a="${up}" aria-label="Back">${icon('left', 20)}</button>` : ''}<div><h1>${o.t}</h1><p>${o.sub || foWhen()}</p></div></div><button class="focap" data-a="fogo|deals"><small>${r < 0 ? 'Over the cap' : 'Cap room'}</small><b class="${r < 0 ? 'badc' : ''}">${money(Math.abs(r))}</b></button></header>
    ${o.tools ? `<div class="fotools">${o.tools}</div>` : ''}<main class="fomain scr" data-s="fo:${o.key || o.sec}">${o.body}</main>${foot.length ? `<footer class="fofoot">${foot.join('')}</footer>` : ''}</div>`;
}
// A page over the page: a finished trade, an offer that came in.
const foOver = o => `<div class="fo foover"><header class="fohead"><div class="foh1"><div><h1>${o.t}</h1><p>${o.sub}</p></div></div></header><main class="fomain scr" data-s="fo:over">${o.body}</main><footer class="fofoot">${foBar(o.foot).join('')}</footer></div>`;
const foBox = (t, body, link = '', cl = '') => `<section class="fobox ${cl}"><div class="fot"><h2>${t}</h2>${link}</div>${body}</section>`;
const foTabs = (key, list, cur, label) => `<div class="fotabs" role="group" aria-label="${label}">${list.map(x => Array.isArray(x) ? x : [x, x]).map(([k, n]) => `<button class="${k === cur ? 'foon' : ''}" aria-pressed="${k === cur}" data-a="sub|${key}|${k}">${n}</button>`).join('')}</div>`;
const foPos = (key, cur, more = [], list = POS) => foTabs(key, ['All', ...list, ...more], cur, 'Position');
const foNone = t => `<p class="fonone">${t}</p>`, foNote = t => t ? `<p class="fonote">${t}</p>` : '';
const foFacts = a => `<div class="fofacts">${a.filter(Boolean).map(([n, v, s, act, c]) => `<${act ? `button data-a="${act}"` : 'div'}><small>${n}</small><b class="${c || ''}">${v}</b><em>${s || ''}</em></${act ? 'button' : 'div'}>`).join('')}</div>`;
const foAlso = a => `<div class="foalso">${a.filter(Boolean).map(([k, n, s]) => `<button data-a="${k}"><b>${n}</b><small>${s}</small></button>`).join('')}</div>`;
const foChip = (pos, spot) => `<i class="fopos" style="background:${POS_COL[pos]}">${spot || pos}</i>`, foSpot = p => p.spot || p.pos;
const foMeter = (v, max, c = '') => `<i class="fometer ${c}"><i style="width:${clamp(v / max * 100, 0, 100).toFixed(0)}%"></i></i>`;
const foCaps = s => s ? s[0].toUpperCase() + s.slice(1) : '';
// One player on one line. o: a (what a press does), note, tag, val, sub, no, sel, stars, end
function foRow(p, o = {}) {
  const g = isPros(p) ? gradeShown(p) : null;
  return `<button class="forow ${o.sel ? 'fosel' : ''}" data-a="${o.a || 'p|' + p.id}" ${o.sel === undefined ? '' : `aria-pressed="${!!o.sel}"`}>${o.no === undefined ? '' : `<em>${o.no}</em>`}${foChip(p.pos, foSpot(p))}${face(p)}<span class="fon"><b>${esc(full(p))}</b><small>${o.note ?? `Age ${p.age}`}</small></span><span class="fost">${g ? ovrH(g[1], g[0]) : ovrHP(p)}${o.tag ? `<u class="fotag ${o.tagc || ''}">${o.tag}</u>` : ''}</span><strong>${o.val ?? money(p.con?.sal || 0)}${o.sub ? `<small>${o.sub}</small>` : ''}</strong>${o.end || ''}</button>`;
}
const foList = (a, one = 0) => `<div class="folist ${one ? 'foone' : ''}">${a.join('')}</div>`;
const foPick = (x, a, o = {}) => `<${a ? `button data-a="${a}"` : 'div'} class="fopick ${o.sel ? 'fosel' : ''}" title="${pickName(x)}"><b>R${x.r}</b><span>${x.y}<small>${x.o !== x.own ? 'from ' + T(x.o).ab : 'own pick'}${o.points && formulaTrade() ? ' · ' + pickValue(x).toFixed(1) + ' pts' : ''}</small></span>${o.rm ? '<u>✕</u>' : ''}</${a ? 'button' : 'div'}>`;
const foStage = id => { const k = stageOf(id); return `<i class="fostage ${k}">${STG[k].n}</i>`; };
const foYears = n => `${n} year${n === 1 ? '' : 's'}`;
// Why a free agent or a trade target matters to you: who he would replace.
function foBeats() { const m = {}; return p => { const s = p.pos in m ? m[p.pos] : (m[p.pos] = starterOf(p.pos)); return !s ? 'Would start for you' : raw(p) > raw(s) + .4 ? `Better than ${esc(s.ln)}` : ''; }; }

// ---- tab one: overview ----
function foNeedRows(n, act = 'needat') {
  const word = x => x.open > 0 ? ['Open spot', 'badc'] : x.rank <= 8 ? ['Strong', 'good'] : x.rank <= 16 ? ['Fine', ''] : x.rank <= 23 ? ['Thin', ''] : ['Need', 'badc'];
  return needsBoard().slice(0, n).map(x => { const [w, c] = word(x), more = [x.out ? `${x.out} out` : '', x.up ? `${x.up} deal${x.up > 1 ? 's' : ''} ending` : '', x.age > DECLINE[x.pos] ? 'getting old' : ''].filter(Boolean).join(', '); return `<button class="foneed" data-a="${act}|${x.pos}">${foChip(x.pos)}<span class="fon"><b>${POS_NAME[x.pos]}</b><small>${foCaps(more) || `Average age ${x.age ? x.age.toFixed(0) : '-'}`}</small></span><u class="${c}">${w}</u>${tmBar(x.rank, L.teams.length)}<em>${ciOrd(x.rank)}</em><strong>${ovrOf(x.v)}</strong></button>`; }).join('');
}
const foDeals5 = (a, none) => a.length ? a.map(n => `<button class="fonews" ${n.p && P(n.p) ? `data-a="p|${n.p}"` : 'data-a="news"'}>${esc(n.x.replace(/^Trade: /, ''))}</button>`).join('') : foNone(none);
const foSquad = () => { const r = roster(me()), act = r.filter(p => !p.res).length; return ['Roster', `${act}/${ACTIVE}`, `${benchN(me())} of ${MAX_RESERVE} reserves${irNote(me())}`, 'view|roster']; };
const foAuto = () => ['view|more|auto', 'Auto settings', Auto.busy() ? `${Auto.count() + Auto.asks()} jobs handed over` : 'Hand jobs to your assistant'], foGod = ['view|more|god', 'God mode', 'Bend the rules'], foReals = () => typeof compLine === 'function' && ['reals', 'Real players', 'Look up any NFL player'];
const foTeamRow = t => `<button class="foteam ${t.id === me() ? 'fome' : ''}" data-a="${t.id === me() ? 'team' : 'trwith'}|${t.id}">${helmet(t, 30)}<span class="fon"><b>${esc(t.name)}</b><small>${needsOf(t.id).length ? 'Needs ' + needsOf(t.id).join(', ') : 'No big needs'}. Cap room ${money(capRoom(t.id))}</small></span><strong>${recStr(t)}</strong></button>`;
V.moves = () => {
  refreshBlock(); const shut = tradeClosed(), calls = pendingStories().filter(x => x.k === 'call').length, beats = foBeats(), up = (a, b) => (beats(b) ? 1 : 0) - (beats(a) ? 1 : 0) || raw(b) - raw(a), all = Object.values(L.pl).filter(p => p.blk && p.tid >= 0 && p.tid !== me()).sort(up), mine = myBlock().length;
  const block = all.slice(0, 7), sell = L.teams.filter(t => t.id !== me() && stageOf(t.id) === 'sell').sort((x, y) => winPct(x) - winPct(y)).slice(0, 4); UI.list = block.map(p => p.id);
  return foPage({ tab: 't', sec: 'home', t: 'Trades', foot: advOff(), body: foFacts([
    ['Trades', god('trade') ? 'Any' : shut ? 'Closed' : 'Open', god('trade') ? 'God mode is on' : shut ? 'Until after the season' : L.phase === 'reg' ? 'Deadline is week 12' : 'Until week 12', 'fogo|trade', shut && !god('trade') ? '' : 'good'],
    ['Offers waiting', calls || 'None', calls ? 'Open them' : 'Other teams call you', calls ? 'mail' : '', calls ? 'flag' : ''], ['Your trade block', mine || 'Empty', mine ? 'See who wants them' : 'List a player', 'blkmine'], foSquad()])
    + `<div class="fotwo">${foBox('On the trade block', block.length ? foList(block.map(p => foRow(p, { a: 'want|' + p.id, note: `${esc(T(p.tid).name)}, age ${p.age}`, tag: beats(p) ? 'Upgrade' : '' })), 1) : foNone('Nobody is on the block right now.'), foBtn('fogo|block', `All ${all.length}`))}${foBox('Where you need help', `<div class="foneeds">${foNeedRows(7)}</div>`, foBtn('fogo|needs', 'Every position'))}${foBox('Teams that are selling', sell.length ? sell.map(foTeamRow).join('') : foNone('Nobody is selling right now.'), foBtn('fogo|stages', 'Every team'))}${foBox('Trades around the league', foDeals5(L.news.filter(n => /^Trade:/.test(n.x)).slice(0, 4), 'No trades yet.'), foBtn('fogo|past', 'Your past trades'))}</div>`
    + foAlso([['view|agency', FO.f.n, FO.f.d], foReals(), foAuto(), foGod]) });
};
// ---- tab two: overview ----
V.office = () => V[(FO[UI.foTab] || FO.t).v]();
V.foneeds = () => foPage({ tab: 't', sec: 'needs', t: 'Team needs', sub: 'Your starters against the other 31 teams, biggest need first', foot: advOff(), body: `<div class="foneeds">${foNeedRows(POS.length)}</div>${foNote('Press a position to find players who would help.')}` });
V.fostages = () => foPage({ tab: 't', sec: 'stages', t: 'Every team', sub: 'What each team is after, and where it is weak. Press one to trade', foot: advOff(), body: `<div class="fostages">${Object.keys(STG).map(k => { const a = L.teams.filter(t => stageOf(t.id) === k).sort((x, y) => winPct(y) - winPct(x) || teamRate(y.id) - teamRate(x.id)); return foBox(`${STG[k].n} <i>${a.length}</i>`, foNote(STG[k].d) + a.map(foTeamRow).join('')); }).join('')}</div>` });
{ const old = ACT.stages; ACT.stages = () => L && !L.college && v2Franchise() && $('#modal').hidden && $('#app .fopage') ? ACT.fogo('stages') : old(); }
{ const old = ACT.needs; ACT.needs = () => v2Franchise() ? ACT.fogo('needs') : old(); }

// ---- the trade table ----
// How close they are to a yes. The line marks where they agree.
const foSay = (txt, r, bad, why) => `<div class="fosay ${bad ? 'fobad' : ''}"><p>${txt}</p>${why ? '<button class="fob" data-a="trwhy">Details</button>' : ''}${r === undefined ? '' : `<div class="foyes" role="img" aria-label="${r >= 1 ? 'They would agree' : 'They want more'}">${foMeter(clamp(r, 0, 1.4), 1.4, r >= 1 ? 'good' : r < .6 ? 'badc' : '')}<i></i><small>They agree here</small></div>`}</div>`;
function foSides(s, o = {}) { // o.edit: pieces can be added and removed. o.done: the deal has been made.
  const beats = foBeats(), side = k => {
    const us = k === 'mine', tid = us ? me() : s.tid, t = T(tid), A = s[k].map(asset).filter(Boolean), ps = A.filter(a => !isPick(a)), pk = A.filter(isPick), room = o.done ? capRoom(tid) : roomAfter(tid, s[us ? 'mine' : 'theirs'], s[us ? 'theirs' : 'mine']), points = formulaTrade() && !o.done;
    return `<section class="foside" style="--tc:${t.c1};--tc2:${t.c2}"><header>${helmet(t, 46)}<span class="fon"><b>${us ? o.done ? 'You sent' : 'You send' : o.done ? 'You got' : 'You get'}</b><small>${esc(tname(tid))}</small></span><span class="foroom"><small>${room < -.01 ? 'Over the cap' : o.done ? 'Cap room now' : 'Cap room after'}</small><b class="${room < -.01 ? 'badc' : ''}">${money(Math.abs(room))}</b></span></header>
      ${points ? `<div class="tradepoints"><span>Base trade value</span><b>${withPicksPriced(() => sum(A, a => isPick(a) ? pickValue(a) : playerValue(a))).toFixed(1)} pts</b></div>` : ''}
      ${ps.map(p => foRow(p, { a: o.edit ? `tr|${k}|${p.id}` : 'p|' + p.id, note: `Age ${p.age}, ${p.con?.yrs ? foYears(p.con.yrs) + ' left' : 'deal is over'}`, tag: p.inj ? outT(p) : !us && !o.done && beats(p) ? 'Upgrade' : '', tagc: p.inj ? 'fored' : '', sub: points ? playerValue(p).toFixed(1) + ' pts' : '', end: o.edit ? '<u class="fox" aria-label="Remove">✕</u>' : '' })).join('')}
      ${pk.length ? `<div class="fopicks">${pk.map(x => foPick(x, o.edit ? `tr|${k}|${x.id}` : '', { rm: o.edit, points })).join('')}</div>` : ''}${!o.edit && !A.length ? foNone('Nothing') : ''}
      ${o.edit ? `<div class="foadd ${A.length ? '' : 'foempty'}"><button data-a="tradd|${k}|All">Add ${us ? 'your' : 'their'} players</button><button data-a="tradd|${k}|Picks">Add picks</button></div>` : ''}</section>`;
  };
  return `<div class="fosides">${side('mine')}${side('theirs')}</div>`;
}
V.trade = () => {
  const s = UI.tr || (UI.tr = { tid: L.teams.find(t => t.id !== me()).id, mine: [], theirs: [] }); if (s.tid === me()) s.tid = (me() + 1) % 32; const own = (id, t) => { const a = asset(id); return a && (isPick(a) ? a.own : a.tid) === t; }; s.mine = s.mine.filter(i => own(i, me())); s.theirs = s.theirs.filter(i => own(i, s.tid));
  refreshBlock(); const k = UI.sub.ts; if (k === 'find') return foFinder(s); if (k === 'block') return foBlock(); if (k === 'help') return foHelp(); if (k === 'past') return foPast(); if (k) return foPicker(s, k);
  const any = s.mine.length || s.theirs.length, free = god('trade'), bad = any ? (free ? forceProblem : tradeProblem)(s.tid, s.mine, s.theirs) : '', r = any ? tradeEval(s.tid, s.mine, s.theirs).ratio : 0, rel = L.rel[s.tid], them = T(s.tid), shut = tradeClosed() && !free;
  const mood = !any ? 'Select players or picks to start a trade.' : free && !wouldSay(s) ? 'We would never agree to this. God mode makes us.' : r >= 1 ? 'They would accept this trade.' : realTrade() ? tradeNo(s.tid, s.mine, s.theirs).say : r >= .85 ? 'Close. Add a little.' : r >= .6 ? 'Not enough.' : 'Is this a joke?';
  const ids = L.teams.map(t => t.id).filter(i => i !== me()), nx = d => ids[(ids.indexOf(s.tid) + d + ids.length) % ids.length];
  return foPage({ tab: 't', sec: 'trade', t: 'Trade table', sub: free ? 'God mode: every trade goes through' : shut ? 'Trades are closed until after the season' : L.phase === 'reg' ? 'Trades close after week 12' : 'Open until week 12',
    foot: any ? [btn('trclear', 'Clear'), s.mine.length ? btn('trfind', 'Other buyers') : '', free ? '' : btn('trask', !bad && s.mine.length && s.theirs.length && r >= 1.1 ? 'Ask for more' : 'Find packages'), btn('trgo', free && !bad && !wouldSay(s) ? 'Force trade' : 'Make offer', 'go')] : [btn('fogo|help', 'Find a player'), btn('trfind', 'Shop your players'), ...advOff()],
    body: `<div class="fowith" style="--tc:${them.c1};--tc2:${them.c2}"><button class="ar" data-a="trto|${nx(-1)}" aria-label="Previous team">${icon('left', 20)}</button><button class="fohelm" data-a="team|${s.tid}" aria-label="Team page">${helmet(them, 84)}</button><div><label><small>Trade with</small><select data-c="trteam" aria-label="Trade with">${ids.map(i => `<option value="${i}" ${i === s.tid ? 'selected' : ''}>${esc(tname(i))}, ${recStr(T(i))}</option>`).join('')}</select></label><button class="fostg" data-a="stages">${foStage(s.tid)}<small>${needsOf(s.tid).length ? 'Needs ' + needsOf(s.tid).join(', ') : 'No big needs'}</small></button></div><button class="ar" data-a="trto|${nx(1)}" aria-label="Next team">${icon('right', 20)}</button>${foSay(bad || mood + (any && !shut ? overSoon(me(), s.mine, s.theirs) + holeSoon(me(), s.mine, s.theirs) : ''), any ? r : undefined, bad, any)}</div>${foSides(s, { edit: 1 })}` });
};
function foPicker(s, k) { // choosing pieces for one side of the table
  const us = k === 'mine', tid = us ? me() : s.tid, pos = UI.sub.tp || 'All', beats = foBeats(), pl = pos === 'Picks' ? [] : roster(tid).filter(p => pos === 'All' || p.pos === pos).sort(byPos), pk = pos === 'All' || pos === 'Picks' ? L.picks.filter(x => x.own === tid && (!L.draft || x.y > L.year + 1 || L.draft.list.indexOf(x.id) >= L.draft.i)).sort((a, b) => a.y - b.y || a.r - b.r) : []; UI.list = pl.map(p => p.id);
  return foPage({ tab: 't', sec: 'trade', up: 'sub|ts|', key: 'pick' + k + pos, t: us ? 'You send' : 'You get', sub: `${s[k].length} picked from ${esc(theT(tid))}. You send ${s.mine.length} and get ${s.theirs.length}`, tools: foPos('tp', pos, ['Picks']), foot: [btn('sub|ts|' + (us ? 'theirs' : 'mine'), us ? 'Their players' : 'Your players'), us ? btn('trfind', 'Find offers', s.mine.length ? 'on' : '') : '', btn('sub|ts|', 'Done', 'go')],
    body: (pk.length ? `<div class="fopicks fotop">${pk.map(x => foPick(x, `tr|${k}|${x.id}`, { sel: s[k].includes(x.id), points: true })).join('')}</div>` : '') + (pl.length ? foList(pl.map(p => foRow(p, { a: `tr|${k}|${p.id}`, sel: s[k].includes(p.id), sub: formulaTrade() ? playerValue(p).toFixed(1) + ' pts' : '', note: `Age ${p.age}, ${p.con?.yrs ? foYears(p.con.yrs) + ' left' : 'deal is over'}`, tag: s[k].includes(p.id) ? 'Picked' : !us && beats(p) ? 'Upgrade' : '' }))) : pk.length ? '' : foNone('Nobody here.')) });
}
function foBlock() {
  const pos = UI.sub.bp || 'All', own = pos === 'Mine', so = BSORT[UI.sub.bs] ? UI.sub.bs : own ? 'pos' : 'stars', sf = BSTAR[UI.sub.bf] ? UI.sub.bf : 'any', all = Object.values(L.pl).filter(p => p.blk && p.tid >= 0 && p.tid !== me()), pl = (own ? roster(me()).filter(p => p.pos !== 'K') : all.filter(p => pos === 'All' || p.pos === pos)).filter(p => BSTAR[sf][1](polOverall(p))).sort(BSORT[so][1]), n = myBlock().length, beats = foBeats(); UI.list = pl.map(p => p.id);
  const sw = `<div class="fotabs fosw" role="group" aria-label="Whose players"><button class="${own ? '' : 'foon'}" aria-pressed="${!own}" data-a="sub|bp|All">Other teams</button><button class="${own ? 'foon' : ''}" aria-pressed="${own}" data-a="blkmine">Your players${n ? ` (${n})` : ''}</button></div>`;
  return foPage({ tab: 't', sec: 'block', key: `block${pos}${so}${sf}`, t: 'Trade block', sub: own ? 'Press a player to list him. You get more calls, at a lower price' : `${pl.length} players, all at a small discount`, tools: sw + (own ? '' : foPos('bp', pos, [], POS.filter(x => x !== 'K'))) + `<div class="fopicksel">${pickOne('bsort', 'Sort by', BSORT, so)}${pickOne('bstar', 'Filter by overall', BSTAR, sf)}</div>`, foot: [...advOff(), btn('blkfind', 'See offers for yours', 'go')],
    body: pl.length ? foList(pl.map(p => foRow(p, own ? { a: 'blkt|' + p.id, sel: !!p.blk, note: `Age ${p.age}, ${foYears(p.con?.yrs || 0)} left`, tag: p.blk ? 'Listed' : '' } : { a: 'want|' + p.id, note: `${esc(T(p.tid).name)}, age ${p.age}`, tag: beats(p) ? 'Upgrade' : '', sub: foYears(p.con?.yrs || 0) }))) : foNone(sf !== 'any' ? 'Nobody matches that filter. Try Any overall.' : 'Nobody at this position is on the block.') });
}
let foHelp; // made in js/target321.js
function foPast() {
  const a = (L.tlog || []).filter(x => x.a).slice().reverse(), part = id => { const x = asset(id); return !x ? '<li>A player now out of the league</li>' : isPick(x) ? `<li>${pickName(x)} pick</li>` : `<li>${foChip(x.pos, foSpot(x))}${esc(nm(x))}, ${ovrT(x)}</li>`; }, won = (d, w) => `<div><small>${w}</small><b class="${d > 4 ? 'good' : d < -4 ? 'badc' : ''}">${d > 4 ? 'You won' : d < -4 ? 'You lost' : 'Even'}</b></div>`;
  return foPage({ tab: 't', sec: 'past', t: 'Past trades', sub: a.length ? 'Who won then, and who is ahead now' : foWhen(), foot: advOff(), body: a.length ? a.map(x => `<section class="fopast" style="--tc:${T(x.tid).c1};--tc2:${T(x.tid).c2}"><div class="fopw">${helmet(T(x.tid), 44)}<span class="fon"><b>${esc(tname(x.tid))}</b><small>${x.y}</small></span></div><div><small>You got</small><ul>${x.b.map(part).join('') || '<li>Nothing</li>'}</ul></div><div><small>You sent</small><ul>${x.a.map(part).join('') || '<li>Nothing</li>'}</ul></div><div class="fowon">${won(x.got - x.gave, 'Then')}${won(nowVal(x.b) - nowVal(x.a), 'Now')}</div></section>`).join('') : foNone('Trades you make show up here, with how they look today.') });
}
// The finished deal, and an offer another team makes you, on the same table.
const foDone = () => foOver({ t: 'Trade complete', sub: `With ${esc(theT(UI.done.tid))}`, foot: [btn('close', 'Done', 'go')], body: foSay('Deal. Pleasure doing business.') + foSides(UI.done, { done: 1 }) });
const foCall = (it, n) => foOver({ t: 'Trade offer', sub: `From ${esc(theT(it.d.tid))}, ${STG[stageOf(it.d.tid)].v}${n > 1 ? `. Message 1 of ${n}` : ''}`, foot: it.o.map((o, i) => btn(`ans|${it.id}|${i}`, esc(o[0]), i ? '' : 'go')), body: foSay(tradeProblem(it.d.tid, it.d.mine, it.d.theirs) || 'Here is our offer. ' + it.d.theirs.map(P).filter(Boolean).slice(0, 1).map(starterLine).join('')) + foSides(it.d) });
{ const old = screen; screen = f => old(f === dealScreen ? foDone : f); }
{ const old = mailScreen; mailScreen = function () { const st = pendingStories(), it = L.inbox.find(x => x.id === UI.mid) || st[0] || L.inbox[0]; return it && !it.done && callLive(it) ? foCall(it, st.length) : old(); }; }

// ---- free agents ----

// ---- contracts ----
const foFit = p => market(p) - p.con.sal; // what a deal saves you a year
V.deals = () => {
  const last = cutYet() ? 0 : 1, end = roster(me()).filter(p => p.con && p.con.yrs <= last).sort((a, b) => raw(b) - raw(a)), mine = L.picks.filter(x => x.own === me() && !usedPick(x)).sort((a, b) => a.y - b.y || a.r - b.r), next = mine.filter(x => x.y === L.year + 1), top = L.phase === 'off' && L.stage === 'udfa' ? [] : prospects().slice().sort((a, b) => boardVal(b) - boardVal(a)).slice(0, 5), proj = top.length ? projections() : {}, c = coach();
  const pr = L.promises.filter(x => P(x.p)).map(x => `${esc(nm(P(x.p)))}: active by ${x.w <= 1 ? 'week 1' : 'week ' + x.w}, ${x.y}`).concat(L.cneed && c ? [`Coach ${esc(c.ln)}: a better ${L.cneed.pos} by week ${L.cneed.w}`] : []); UI.list = [...end.slice(0, 5), ...top].map(p => p.id);
  return foPage({ tab: 'c', sec: 'home', t: 'Contracts & draft', foot: advOff(), body: foFacts([
    ['Cap room', money(capRoom(me())), foWhen(), 'fogo|deals', capRoom(me()) < 0 ? 'badc' : 'good'], ['Deals ending', end.length || 'None', last ? 'After this season' : 'Not signed yet', 'fogo|deals'], ['Next draft', next.length ? next.map(x => 'R' + x.r).join(' ') : 'No picks', `${L.year + 1} picks`, 'fogo|pros'], ['Private visits', L.scout, 'To get to know a prospect', 'fogo|scouts']])
    + `<div class="fotwo">${foBox('Deals ending', end.length ? foList(end.slice(0, 5).map(p => foDeal(p)), 1) + (end.length > 5 ? foNote(`And ${end.length - 5} more.`) : '') : foNone('Everyone is signed for longer.'), foBtn('fogo|deals', 'All contracts'))}${foBox('Latest scouting reports', scList(3) || foNone('Your scouts file their first reports after week 1.'), foBtn('fogo|scouts', 'Scouting'))}${foBox('Top prospects', top.length ? foList(top.map((p, i) => foRow(p, { no: i + 1, a: 'foscout|' + p.id, note: esc(college(p).n), val: proj[p.id] > 3 ? 'UDFA' : 'Rd ' + proj[p.id] })), 1) : foNone('The draft is over.'), foBtn('fogo|pros', 'Whole board'))}${foBox('Your picks', mine.length ? `<div class="fopicks">${mine.map(x => foPick(x)).join('')}</div>` : foNone('You have traded all of them away.'), foBtn('fogo|picks', 'Past picks'))}${foBox('Where you stand', `<div class="fostand"><span>Team morale</span>${foMeter(morale(), 100, morale() < 45 ? 'badc' : '')}<b>${Math.round(morale())}%</b><span>Your reputation</span>${foMeter(L.rep, 100)}<b>${Math.round(L.rep)}</b></div>${L.goal ? foNote(`Owner goal: ${GOALS[L.goal.k]}.`) : ''}${pr.length ? pr.map(x => `<p class="fonote">Promise to ${x}</p>`).join('') : foNote('No promises to keep.')}`, foBtn('stand', 'Details'))}</div>`
    + foAlso([['view|dynasty', 'Dynasty', 'Team history and legacy'], ['lore', 'Stories', 'What is going on around the league'], ['view|more|auto', 'Auto settings', Auto.busy() ? `${Auto.count() + Auto.asks()} jobs handed over` : 'Hand jobs to your assistant']]) });
};
// The cap by year and paid against worth: only online leagues still show these two (olteam.js).
function foFuture() { // the cap for four years, and how long every deal runs
  const n = 4, y0 = firstYear(), yr = [...Array(n).keys()], r = yearsPaid(0).sort((a, b) => b.con.sal - a.con.sal); UI.list = r.map(p => p.id);
  return `<div class="foyears">${yr.map(i => { const pay = sum(yearsPaid(i), p => p.con.sal), pk = picksCost(i), left = roomIn(i); return `<section><h3>${y0 + i}</h3><b class="${left < 0 ? 'badc' : ''}">${money(Math.abs(left))}</b><small>${left < 0 ? 'over the cap' : 'left to spend'}</small><div class="focapbar"><i style="width:${Math.min(100, pay / CAP * 100)}%;background:var(--flag)"></i><i style="width:${Math.min(100, pk / CAP * 100)}%;background:color-mix(in srgb,var(--ink) 55%,var(--bg))"></i></div><p><span>Salaries</span>${money(pay)}</p><p><span>Draft picks</span>${pk ? money(pk) : '-'}</p><p><span>Players signed</span>${yearsPaid(i).length}</p></section>`; }).join('')}</div>`
    + foBox('How long every deal runs', `<div class="foruns"><div class="foruny"><span></span>${yr.map(i => `<b>${y0 + i}</b>`).join('')}</div>${r.map(p => { const k = Math.min(n, p.con.yrs), old = clamp(DECLINE[p.pos] - p.age + 1, 0, k); return `<button data-a="p|${p.id}"><span class="fowho">${foChip(p.pos, foSpot(p))}<b>${esc(nm(p))}</b><small>${p.age}</small></span><span class="forun" style="grid-column:2/span ${k}"><i class="${old < 1 ? 'foold' : ''}" style="flex:${Math.max(old, old < 1 ? k : 0)}">${money(p.con.sal)}</i>${old >= 1 && old < k ? `<i class="foold" style="flex:${k - old}"></i>` : ''}</span></button>`; }).join('')}</div>${foNote('The striped part of a deal covers years when he should be past his best. Open spots are not counted.')}`);
}
function foDeals() { // every deal against what he would cost today
  const r = yearsPaid(0).map(p => [p, foFit(p)]).sort((a, b) => b[1] - a[1]), tot = sum(r, x => x[1]), max = Math.max(1, ...r.map(x => Math.abs(x[1]))); UI.list = r.map(([p]) => p.id);
  return foFacts([['All together', money(Math.abs(tot)), tot >= 0 ? 'saved a year' : 'overpaid a year', '', tot >= 0 ? 'good' : 'badc'], ['Good deals', r.filter(x => x[1] > 1).length, 'Paid less than they are worth'], ['Bad deals', r.filter(x => x[1] < -1).length, 'Paid more than they are worth'], ['Ending', r.filter(([p]) => p.con.yrs <= (cutYet() ? 0 : 1)).length, 'In their last year']])
    + `<div class="fovals"><div class="fovh"><span>Player</span><span>Paid</span><span>Worth</span><span class="fomid">Overpaid / saved</span></div>${r.map(([p, d]) => `<button data-a="p|${p.id}"><span class="fowho">${foChip(p.pos, foSpot(p))}${face(p)}<span class="fon"><b>${esc(nm(p))}</b><small>${ovrT(p)}, ${foYears(p.con.yrs)} left</small></span></span><strong>${money(p.con.sal)}</strong><strong>${money(market(p))}</strong><span class="fodiv"><i class="${d >= 0 ? 'good' : 'badc'}" style="width:${(Math.abs(d) / max * 50).toFixed(1)}%"></i></span><em class="${d > 1 ? 'good' : d < -1 ? 'badc' : ''}">${d > 0 ? '+' : d < -.05 ? '-' : ''}${money(Math.abs(d))}</em></button>`).join('')}</div>`;
}
const foLast = p => p.con.yrs <= (cutYet() ? 0 : 1); // his deal ends next
// One contract on one line. Pressing a deal that ends opens the talks, any other opens the player.
const foDeal = p => { const d = foFit(p), big = Math.max(1.5, market(p) * .2), last = foLast(p); return foRow(p, { a: (last ? 'neg|' : 'p|') + p.id, note: `Age ${p.age}, ${p.con.yrs ? foYears(p.con.yrs) + ' left' : 'deal is over'}`, tag: d > big ? 'Bargain' : d < -big ? 'Overpaid' : '', tagc: d < -big ? 'fored' : '', end: last ? '<u class="foask">Re-sign</u>' : '' }); };
function foContracts() { // the money in three numbers, then everybody's deal
  const f = UI.sub.ct || 'All', all = roster(me()).filter(p => p.con).sort((a, b) => b.con.sal - a.con.sal), end = all.filter(foLast), over = all.filter(p => foFit(p) < -Math.max(1.5, market(p) * .2)), a = f === 'Ending' ? end : f === 'Overpaid' ? over : all, y = firstYear() + 1, room = capRoom(me()), next = roomIn(1); UI.list = a.map(p => p.id);
  return foFacts([[room < 0 ? 'Over the cap' : 'Cap room', money(Math.abs(room)), `${money(capUsed(me()))} of ${CAP}M is spent`, '', room < 0 ? 'badc' : 'good'], [`Cap room in ${y}`, money(Math.abs(next)), next < 0 ? 'Over the cap' : 'With the deals you have now', '', next < 0 ? 'badc' : ''], ['Deals ending', end.length || 'None', cutYet() ? 'Not signed yet' : 'After this season', end.length ? 'sub|ct|Ending' : '']])
    + foTabs('ct', [['All', `Everyone (${all.length})`], ['Ending', `Ending (${end.length})`], ['Overpaid', `Overpaid (${over.length})`]], f, 'Contracts') + (a.length ? foList(a.map(foDeal)) : foNone(f === 'Ending' ? 'Everyone is signed for longer.' : 'Nobody is paid too much.'));
}
function foMarket() {
  // prices and supply by position
  const off = L.phase === 'off', early = off && L.stage === 'resign', live = off && L.heat, pool = early ? Object.values(L.pl).filter(p => p.tid === -1 || (p.tid >= 0 && p.con?.yrs === 0)) : faPool();
  const who = (p, t) => p ? `<span class="fomp">${face(p)}<span class="fon"><small>${t}</small><b>${esc(nm(p))}</b><span class="fost">${polOverall(p) + ' overall'}</span></span></span>` : `<span class="fomp"><span class="fon"><small>${t}</small><b>${t === 'Your starter' ? 'Open spot' : 'Nobody'}</b></span></span>`;
  return `<div class="fomarket">${POS.map(pos => { const a = pool.filter(p => p.pos === pos).sort((x, y) => raw(y) - raw(x)), x = L.heat?.[pos] || 1, n = a.filter(p => polOverall(p) >= 80).length, b = a[0], s = starterOf(pos), up = b && (!s || raw(b) > raw(s) + .4); return `<button data-a="fapos|${pos}"><span class="fomh">${foChip(pos)}<b>${POS_NAME[pos]}</b>${up ? '<u class="fotag">Upgrade</u>' : ''}</span><span class="fomv">${who(b, early ? 'Best on the way' : 'Best available')}${who(s, 'Your starter')}</span><span class="fomf"><span>${n || 'None'} rated 80 or better</span>${live ? `<b class="${x > 1.02 ? 'badc' : x < .98 ? 'good' : ''}">${Math.abs(x - 1) < .005 ? 'Normal prices' : `Prices ${pctW(x)}`}</b>` : b ? `<b>${esc(b.ln)} asks ${money(askFor(b, me()).sal)}</b>` : ''}</span></button>`; }).join('')}</div>${foNote(early ? 'A forecast: some of these players will still re-sign with their teams.' : live ? 'Few players and many buyers push prices up.' : 'Prices move once free agency opens. Players signed during the season cost 15% less.')}`;
}
function foSigned(n) {
  const a = (L.deals || []).filter(x => P(x.p)).slice(0, n); if (!n) UI.list = a.map(x => x.p);
  return a.length ? foList(a.map((x, i) => { const p = P(x.p); return foRow(p, { no: i + 1, note: `${esc(tname(x.t))}, age ${p.age}`, tag: x.t === me() ? 'Yours' : '', val: money(x.s), sub: foYears(x.y) }); }), n) : foNone('The biggest free agent signings of the offseason show up here.');
}
V.money = () => {
  const k = UI.sub.mn, D = ['c', 'deals', 'Contracts', 'Press a deal that is ending to talk about a new one', foContracts], [tab, sec, t, sub, f] = { Market: ['f', 'market', 'Market prices', 'The best free agent at every position, next to your starter', foMarket], Signed: ['f', 'signed', 'Biggest signings', 'This offseason, across the league', foSigned] }[k] || D;
  return foPage({ tab, sec, t, sub, foot: advOff(), body: f() });
};
// Re-signing and the franchise tag, on Home in those two weeks.
resignPage = function (foot) {
  const ex = roster(me()).filter(p => p.con.yrs === 0).sort((a, b) => raw(b) - raw(a)), tag = L.stage === 'tag', b = a => a.match(/data-a="([^"]*)"/)?.[1]; UI.list = ex.map(p => p.id);
  return foPage({ tab: 'c', sec: '', up: '', key: 'resign', t: tag ? 'Franchise tag' : 'Re-sign your players', sub: tag ? 'You can keep one of them for a year with the tag' : ex.length ? 'Everyone you leave becomes a free agent' : foWhen(), foot: [btn('view|more', 'Settings'), btn('view|league', 'League'), ...foot.filter(x => x && !/^(view|c302)/.test(b(x)))],
    body: foFacts([['Deals over', ex.length || 'None', 'Not signed for next season'], ['Franchise tag', L.tagged ? 'Used' : v21TagOpen() ? '1 left' : 'Closed', L.tagged && P(L.tagged) ? esc(full(P(L.tagged))) : 'One year, one player'], ['To keep them all', money(sum(ex, p => askFor(p, me()).sal)), 'What they ask for together']]) + (ex.length ? foList(ex.map(p => { const k = askFor(p, me()); return foRow(p, { a: (tag ? 'p|' : 'neg|') + p.id, note: `Age ${p.age}, ${moodW(p.morale).toLowerCase()}`, val: money(k.sal), sub: foYears(k.yrs), end: tag ? '' : '<u class="foask">Re-sign</u>' }); })) : foNone('Everyone is under contract.')) });
};

// ---- the draft ----
V.draft = () => {
  const off = L.phase === 'off', live = off && L.stage === 'draft', udfa = off && L.stage === 'udfa', k = onClock(), sk = DSORT[UI.sub.dso] ? UI.sub.dso : 'board', pos = UI.sub.dr || 'All'; let dv = UI.sub.dv || ''; if ((live || udfa) && ['scouts', 'mock', 'class'].includes(dv)) dv = '';
  let td = null; if (live && k?.own === me()) { const at = L.year * 100 + L.draft.i; if (!UI.td || UI.td.at !== at || (UI.td.o && !UI.td.o.get.every(id => L.picks.some(z => z.id === id && z.own === UI.td.o.tid)))) UI.td = { at, o: v21DraftOffer(at) }; td = UI.td.o; }
  const O = { tab: 'c', foot: [td ? btn('td1', `${esc(T(td.tid).name)} offer a trade`, 'on') : '', live ? btn('dnopen', 'Draft night', 'on') : '', live ? btn('drafttracker', 'Live tracker') : '', ...advOff()] };
  if (dv === 'scouts') return foPage({ ...O, sec: 'scouts', t: 'Scouting', sub: `The ${L.year + 1} class: ${classWord(L.clv || { q: 0 })}`, body: foScouts() }); if (dv === 'mock') return foPage({ ...O, sec: 'mock', t: 'Mock draft', sub: 'Round 1 the way the league sees it now', body: foMock() });
  if (dv === 'class') return foPage({ ...O, sec: 'class', t: `The ${L.year + 1} class`, sub: foCaps(classWord(L.clv || { q: 0 })), body: foClass() }); if (dv === 'past') return foPage({ ...O, sec: 'picks', t: 'Past picks', sub: 'How the players you drafted turned out', body: foPicks() });
  const B = scBoard(), need = (NEED.key = '', needsOf(me())), ps = prospects().filter(p => pos === 'All' || p.pos === pos).sort(DSORT[sk][1]).slice(0, 60); UI.list = ps.map(p => p.id); const last = live && L.draft.log[0], up = live && k ? L.draft.list.slice(L.draft.i, L.draft.i + 6).map((id, i) => { const x = L.picks.find(z => z.id === id); return x && { x, n: L.draft.i + 1 + i }; }).filter(Boolean) : [];
  const clock = live ? `<div class="foclock">${up.length ? up.map(({ x, n }, i) => `<div class="${x.own === me() ? 'fome' : ''}" style="--tc:${T(x.own).c1}"><small>${i ? 'Pick ' + n : 'On the clock'}</small>${teamLogo(T(x.own), i ? 30 : 44)}<b>${x.own === me() ? 'You' : esc(i ? T(x.own).ab : T(x.own).name)}</b></div>`).join('') : '<p>The draft is over.</p>'}${last ? `<p><small>Last pick</small>${last.n}. ${esc(T(last.t).ab)}, ${esc(last.nm || nm(P(last.p)))}</p>` : ''}</div>` : '';
  return foPage({ ...O, sec: 'pros', key: 'pros' + pos + sk, t: udfa ? 'Undrafted rookies' : `${L.year + 1} draft board`, sub: live ? k ? `Round ${k.r}, pick ${L.draft.i + 1}: ${k.own === me() ? '<b class="flag">you are up</b>' : esc(tname(k.own))}` : 'The draft is over' : udfa ? `1M a year for 3 years. You have ${roster(me()).length} of ${ROSTER} players` : `${L.scout} private visit${L.scout === 1 ? '' : 's'} left`,
    tools: foPos('dr', pos) + `<div class="fopicksel"><select data-c="fosort" aria-label="Sort by">${Object.entries(DSORT).map(([a, [n]]) => `<option value="${a}" ${a === sk ? 'selected' : ''}>${n}</option>`).join('')}</select>${foBtn('drlog', 'Your picks')}</div>`,
    body: clock + (ps.length ? foList(ps.map((p, i) => scRow(p, B, need, { no: i + 1, ...(udfa ? { val: `${Math.round(udfaOdds(p) * 100)}%`, sub: 'says yes' } : {}) }))) : foNone('Nobody here.')) });
};
CHG.fosort = v => ACT.sub('dso', v);
function foClass() {
  const v = L.clv, r = lgRank(), a = prospects().sort((x, y) => r[x.id] - r[y.id]), mine = L.picks.filter(k => k.own === me() && k.y === L.year + 1).sort((x, y) => x.r - y.r), need = needsOf(me()), top = a.slice(0, 6), by = POS.map(pos => { const x = a.filter(p => p.pos === pos); return { pos, x, n: x.filter(p => r[p.id] <= 64).length }; }), max = Math.max(1, ...by.map(b => b.x.length)); UI.list = top.map(p => p.id);
  return foBox('Top of the class', foList(top.map((p, i) => foRow(p, { no: i + 1, a: 'foscout|' + p.id, note: esc(college(p).n), val: 'Rd 1' }))), foBtn('fogo|pros', 'Whole board'))
    + foBox('How deep it is', `<div class="fodepth">${by.map(({ pos, x, n }) => `<button data-a="drpos|${pos}">${foChip(pos)}<span class="fon"><b>${POS_NAME[pos]}</b><small>${x[0] ? 'Best: ' + esc(nm(x[0])) : 'Nobody'}</small></span><span class="fobars"><i style="width:${x.length / max * 100}%"><i style="width:${x.length ? n / x.length * 100 : 0}%"></i></i></span><strong>${n}<small>of ${x.length}</small></strong><u class="${v?.up.includes(pos) ? 'good' : v?.dn.includes(pos) ? 'badc' : ''}">${!v ? '' : v.up.includes(pos) ? 'Deep' : v.dn.includes(pos) ? 'Thin' : 'Normal'}</u>${need.includes(pos) ? '<u class="fotag">You need one</u>' : '<u></u>'}</button>`).join('')}</div>${foNote('The bright part of a bar is players worth a pick in the first two rounds.')}`)
    + foBox('Your picks', mine.length ? `<div class="fopicks">${mine.map(k => foPick(k)).join('')}</div>${foNote(`They cost ${money(sum(mine, k => ROOKIE_PAY[k.r]))} a year in all.`)}` : foNone('You have traded all of them away.'));
}
function foMock() {
  if (L.phase === 'pre' || (L.phase === 'reg' && L.week < 3)) return foNone('The first mock draft comes out in week 3.'); const a = mockDraft(); UI.list = a.map(x => x.p.id);
  return `<div class="fomock">${a.map(x => { const t = T(x.t), g = gradeShown(x.p); return `<button class="${x.t === me() ? 'fome' : ''}" style="--tc:${t.c1}" data-a="foscout|${x.p.id}"><em>${x.n}</em>${teamLogo(t, 36)}<span class="fon"><small>${esc(t.name)}</small><b>${esc(full(x.p))}</b><small>${esc(college(x.p).n)}</small></span><span class="fomr">${foChip(x.p.pos, foSpot(x.p))}${ovrH(g[1], g[0])}</span></button>`; }).join('')}</div>`;
}
let foScouts; // the scouting page, in scouting.js
function foPicks() {
  const a = L.dcl || []; if (!a.length) return foNone('Players you draft show up here, with how they turned out.'); UI.list = a.map(d => d.id).filter(id => P(id)); const n = a.filter(d => ['Hit', 'Star'].includes(verdict(d)[0])).length, ms = a.filter(d => verdict(d)[0] === 'Miss').length;
  return foFacts([['Rookies', a.length, 'Drafted or signed by you'], ['Hits', n, 'Became good players', '', n ? 'good' : ''], ['Misses', ms, 'Did not work out', '', ms ? 'badc' : '']]) + `<div class="fopastp">${a.map(d => { const p = P(d.id), v = verdict(d), x = valueW(d); return `<${p ? `button data-a="p|${p.id}"` : 'div'}>${foChip(d.pos)}<span class="fon"><b>${esc(d.nm)}</b><small>${d.r > 3 ? `${d.y}, undrafted` : `${d.y}, round ${d.r}, pick ${d.n}`}${x ? ', ' + x.toLowerCase() : ''}</small></span><span class="fothen"><small>Then</small>${ovrH(d.pk ?? d.s0)}</span><span class="fothen"><small>Now</small>${p ? ovrHP(p) : 'Out of the league'}</span><strong class="${v[1]}">${v[0]}<small>${!p || inMe(p) ? '' : p.tid >= 0 ? 'With ' + T(p.tid).ab : 'Free agent'}</small></strong></${p ? 'button' : 'div'}>`; }).join('')}</div>`;
}
V.calendar = () => {
  const i = STAGES.indexOf(L.stage), need = needsOf(me()), go = { coach: 'coach', scout: 'draft', fa1: 'fa', fa2: 'fa', fa3: 'fa', draft: 'draft', udfa: 'draft', camp: 'roster', roster: 'roster' }[L.stage] || 'home';
  return foPage({ tab: 'c', sec: 'calendar', t: 'Offseason calendar', sub: `${L.year} to ${L.year + 1}`, foot: [L.stage !== 'retire' ? btn('view|' + go, L.stage === 'camp' ? 'Open roster' : 'Open this step') : '', ...advOff()], body: `<ol class="focal">${STAGES.map((s, n) => `<li class="${n < i ? 'fodid' : n === i ? 'fome' : ''}"><em>${n + 1}</em><b>${STAGE_NAME[s]}</b><small>${n < i ? 'Done' : n === i ? 'Now' : ''}</small></li>`).join('')}</ol>` + foFacts([['Next', STAGE_NAME[STAGES[i + 1]] || 'Regular season', 'The step after this one'], ['Roster', `${roster(me()).length} of ${ROSTER}`, 'Players signed'], ['Needs', need.slice(0, 5).join(', ') || 'None', 'Weakest positions', 'fogo|needs']]) + (L.stage === 'camp' ? foBox('Who got better in camp', (L.campReport || []).length ? `<div class="focamp">${L.campReport.map(p => `<div>${foChip(p.pos)}<b>${esc(p.n)}</b><strong class="good">+${p.delta.toFixed(2)}</strong></div>`).join('')}</div>` : foNone('No major rating changes this camp.')) : '') });
};

// ---- pop-ups ----
const foDlg = (h, foot) => modal(`<div class="fo fodlg">${h}${foot ? `<div class="fodf">${foBar(foot).join('')}</div>` : ''}</div>`);
const foWhoHead = (p, side = '') => `<div class="fodh" style="--tc:${p.tid >= 0 ? T(p.tid).c1 : POS_COL[p.pos]}">${face(p)}<div><small>${POS_NAME[p.pos]}, age ${p.age}</small><h2>${esc(full(p))}</h2>${ovrHP(p)}</div>${side}</div>`;
negCard = function (p, msg) { // extensions, signings and offers in free agency: his price and one button, or haggle about it
  const wave = inWave(p), ask = wave ? askFor(p, me()) : talks(p).ask, d = UI.deal && UI.deal.p === p.id ? UI.deal : (UI.deal = { p: p.id, sal: L.offers[p.id]?.sal || priceFor(ask, L.offers[p.id]?.yrs || ask.yrs), yrs: L.offers[p.id]?.yrs || ask.yrs, hg: !!L.offers[p.id] }), from = UI.from, open = waveOn(p), b = wave ? liveBids(p) : [], top = wave && p.host ? bestBid(p) : null, price = priceFor(ask, d.yrs), room = capRoom(me()) - (wave ? offersTotal() - (L.offers[p.id]?.sal || 0) : 0), off = !wave && p.neg.pat <= 0; if (msg) d.hg = true;
  const facts = [['He wants', money(price), `a year for ${foYears(d.yrs)}`], [room < 0 ? 'Over the cap' : 'Your cap room', money(Math.abs(room)), wave ? 'After your other offers' : 'Before this deal', '', room < price - (p.con?.yrs > 0 && inMe(p) ? p.con.sal : 1.5) ? 'badc' : ''], ...(wave ? open ? [top ? ['Best other offer', money(top.sal), `${foYears(top.yrs)}, ${T(top.tid).ab}`] : ['Other teams', b.length || 'None', b.length ? 'Want him too' : 'No bids yet'], ['Your offer', `<span id="ofs">${strengthTag(p, d)}</span>`, 'Against the others']] : [['Decides', `Wave ${waveOf(p)}`, '']] : off ? [['Talks', 'Off', 'Try again later', '', 'badc']] : [])];
  const note = p.tid !== me() ? starterLine(p) : p.con?.yrs > 0 ? `This replaces his ${money(p.con.sal)} deal right away.` : '';
  foDlg(`${foWhoHead(p)}${foFacts(facts)}${msg ? `<blockquote>${esc(msg)}</blockquote>` : ''}<h3>For how long</h3><div class="foyrs" role="group">${[1, 2, 3, 4, 5].map(y => `<button class="${y === d.yrs ? 'foon' : ''}" aria-pressed="${y === d.yrs}" data-a="dyrs|${y}"><b>${y}</b><small>${money(priceFor(ask, y))}</small></button>`).join('')}</div>${d.hg ? `<h3>Your offer a year</h3><div class="fosal"><button class="fob" data-a="dsal|-0.5">-0.5</button><span class="big">${money(d.sal)}</span><button class="fob" data-a="dsal|0.5">+0.5</button></div><input type="range" aria-label="Salary" min="1.5" max="${MAX_SAL[p.pos]}" step="0.1" value="${d.sal}" data-c="deal">` : ''}${foNote(esc(note))}`,
    [btn('p|' + p.id, 'Player page'), d.hg ? '' : btn('dhag', wave ? 'Offer something else' : 'Haggle'), ...(wave ? [open && L.hosts && !p.host ? btn('host|' + p.id, `Host a visit (${L.hosts})`) : '', L.offers[p.id] ? btn('pulloffer', 'Pull offer') : '', btn('sendoffer', d.hg ? 'Send offer' : `Offer ${money(d.sal)}`, 'go')] : [btn('senddeal', d.hg ? 'Make offer' : `Sign for ${money(d.sal)}`, 'go')]), btn('close', 'Close')]); UI.from = from;
};
ACT.dhag = () => { if (!UI.deal || !P(UI.deal.p)) return; UI.deal.hg = true; negCard(P(UI.deal.p)); };
waveCard = function () {
  if (L.final?.length) { const f = L.final[0], p = P(f.p); return modal(`<div class="fo fodlg" data-required="final">${foWhoHead(p)}<p>This is his final offer round. He is leaning toward ${esc(theT(f.tid))}. You get one more ${p.host ? '' : 'blind '}offer.</p>${foFacts([['You offered', money(f.sal), foYears(f.yrs)], p.host ? ['They offer', money(f.rs), foYears(f.ry)] : ['They offer', '?', 'He never visited you']])}${foNote(esc(pullLine(p)))}<label class="fofinal"><span>Your last offer, in millions a year</span><input type="number" id="fo0" step="0.1" min="1.5" max="${MAX_SAL[p.pos]}" value="${Math.round(Math.min(MAX_SAL[p.pos], Math.max(f.sal * 1.08, p.host ? f.rs * 1.02 : 0)) * 10) / 10}"></label><div class="fodf">${foBar([btn('nofinal|0', 'Walk away'), btn('final|0', 'Send it', 'go')]).join('')}</div></div>`); }
  const r = (L.waveRes || []).filter(r => P(r.p)); if (!(L.phase === 'off' && /^fa/.test(L.stage) && L.waveDone)) return closeModal();
  modal(`<div class="fo fodlg" data-required="results"><small class="moment-kicker">Free agency, wave ${L.stage[2]}</small><h2>Wave results</h2>${r.length ? r.map(r => { const p = P(r.p); return `<div class="fores ${r.t === 'yes' ? 'foyesr' : ''}">${foChip(p.pos, foSpot(p))}${face(p)}<span class="fon"><b>${esc(full(p))}</b><small>${esc(foCaps(r.x))}</small></span></div>`; }).join('') : foNote('No offers were resolved for your team this wave.')}<div class="fodf">${foBar([btn('ackresults', 'Continue', 'go')]).join('')}</div></div>`);
};
whyCard = function () {
  const s = UI.tr, ctx = dealCtx(s.mine, s.theirs), see = (ids, g) => ids.map(asset).filter(Boolean).map(a => ({ a, v: valueTo(a, s.tid, g, ctx), y: whyOf(a, s.tid, g, ctx) })), A = see(s.mine, 0), B = see(s.theirs, 1), top = Math.max(10, ...[...A, ...B].map(x => x.v)), r = tradeEval(s.tid, s.mine, s.theirs).ratio;
  const list = a => a.map(x => `<div class="fosee">${isPick(x.a) ? `<i class="fopos fopk">R${x.a.r}</i>` : foChip(x.a.pos, foSpot(x.a))}<span class="fon"><b>${esc(isPick(x.a) ? pickName(x.a) + ' pick' : nm(x.a))}</b><small>${esc(foCaps(x.y.join(', ')))}</small></span>${foMeter(Math.max(0, x.v), top, x.v <= 0 ? 'badc' : '')}</div>`).join('') || foNote('Nothing yet.'), rel = L.rel[s.tid];
  foDlg(`<div class="fodh" style="--tc:${T(s.tid).c1}">${helmet(T(s.tid), 76)}<div><small>How they see it</small><h2>${esc(tname(s.tid))}</h2>${foStage(s.tid)}</div></div><p>${esc(STG[stageOf(s.tid)].d)}${needsOf(s.tid).length ? ` Needs: ${needsOf(s.tid).join(', ')}.` : ''}${rel < -1 ? ' They remember a bad deal with you, so they ask for more.' : rel > 1 ? ' They like dealing with you, so they ask for a bit less.' : ''}${sameDiv(s.tid, me()) ? ' You share a division, so they ask for a bit more.' : ''}</p><h3>They get</h3>${list(A)}<h3>They give up</h3>${list(B)}${r < 1 && s.mine.length > 1 && s.mine.some(id => { const v = valueTo(asset(id), s.tid, false, ctx); return v > 0 && v < B.reduce((m, x) => Math.max(m, x.v), 0) * .4; }) ? foNote('Several small pieces count for less than one good one.') : ''}`, [btn('close', 'Back'), B.length ? btn('trask', r >= 1.1 ? 'Ask for more' : 'What works?', 'go') : '']);
};
draftLog = function () {
  const mine = L.picks.filter(x => x.own === me()).sort((a, b) => a.y - b.y || a.r - b.r), log = (L.draft?.log || []).filter(x => P(x.p)).slice(0, 8);
  foDlg(`<h2>Your picks</h2>${mine.length ? `<div class="fopicks">${mine.map(x => foPick(x)).join('')}</div>` : foNote('You have none.')}${log.length ? `<h3>Last taken</h3>${log.map(x => `<div class="fores ${x.t === me() ? 'foyesr' : ''}"><em>${x.n}</em>${teamLogo(T(x.t), 30)}<span class="fon"><b>${esc(full(P(x.p)))}</b><small>${esc(tname(x.t))}, ${P(x.p).pos}</small></span></div>`).join('')}` : ''}`, [btn('close', 'Close')]);
};
tradeDownCard = function () {
  const o = UI.td?.o; if (!o) return; const get = o.get.map(id => { const x = L.picks.find(z => z.id === id), n = L.draft.list.indexOf(id); return `<div class="fopick"><b>R${x.r}</b><span>${x.y}<small>${n >= 0 ? `pick ${n + 1}` : x.o !== x.own ? 'from ' + T(x.o).ab : 'own pick'}</small></span></div>`; }).join('');
  foDlg(`<div class="fodh" style="--tc:${T(o.tid).c1}">${teamLogo(T(o.tid), 68)}<div><small>Wants this pick</small><h2>${esc(tname(o.tid))}</h2></div></div><h3>They offer</h3><div class="fopicks">${get}</div>`, [btn('close', 'Keep the pick'), btn('td', 'Trade down', 'go')]);
};
ACT.drafttracker = () => {
  if (!L.draft) return; const recent = L.draft.log.slice(0, 10), best = v21BestAvailable(8);
  foDlg(`<h2>Live draft tracker</h2><div class="fotwo">${foBox('Recent picks', recent.length ? recent.map(x => `<div class="fores ${x.t === me() ? 'foyesr' : ''}"><em>${x.n}</em>${teamLogo(T(x.t), 28)}<span class="fon"><b>${esc(x.nm || nm(P(x.p)))}</b><small>${x.pos || P(x.p)?.pos || ''}${x.rk && x.n - x.rk >= 10 ? ', <i class="good">steal</i>' : x.rk && x.rk - x.n >= 14 ? ', <i class="flag">reach</i>' : ''}</small></span></div>`).join('') : foNone('No picks yet.'))}${foBox('Best left', best.map(p => { const r = L.draft.rank[p.id], fall = L.draft.i - r >= 10; return `<button class="fores" data-a="foscout|${p.id}"><em>${r}</em>${foChip(p.pos, foSpot(p))}<span class="fon"><b>${esc(full(p))}</b><small class="${fall ? 'good' : ''}">${fall ? 'Falling' : 'Round ' + Math.ceil(r / 32)}</small></span></button>`; }).join(''))}</div>`, [btn('close', 'Back to draft')]);
};
// "What would work", with the same answers in this look.
{ const old = askTeam; askTeam = function (lead) { old(lead); const d = $('#sheet .dlg'); if ($('#modal').hidden || !d?.querySelector('[data-a^="trway|"]')) return; d.classList.add('fo', 'fodlg', 'foways'); for (const b of d.querySelectorAll('.row.end>button')) b.className = 'fob'; }; }

// ---- getting around ----
{ const old = Menus.back; Menus.back = function () { if (L && $('#modal').hidden && $('#game').hidden) { const b = $('#app .fopage [data-foback]'); if (b) { b.click(); return true; } if ($('#app .fopage')) return false; } return old.call(this); }; }
document.addEventListener('keydown', e => { // number keys open the pages of the tab
  if (!/^[1-9]$/.test(e.key) || e.ctrlKey || e.metaKey || e.altKey || !$('#modal').hidden || !$('#game').hidden || Menus.typing()) return; document.querySelectorAll('#app .fonav>button')[e.key - 1]?.click();
});
// On a phone the menu is one row: keep the page you are on in sight.
{ const old = render; render = function () { old(); const n = $('#app .fonav'), b = n?.querySelector('.foon'); if (b && n.scrollWidth > n.clientWidth) n.scrollLeft = b.offsetLeft - (n.clientWidth - b.offsetWidth) / 2; }; }
// The team page opens each tab on its own.
c302TeamMenu = function () { return v2Shell('Team report', L.year + ' · ' + esc(weekLabel()), tmPage(c302Menu([['view|roster', 'Roster', 'Players, depth and health'], ['view|coaching', 'Coaching', 'Goals, schemes and staff'], ...Object.values(FO).map(x => ['view|' + x.v, x.n, x.d]), ['view|dynasty', 'Dynasty', 'Team history and legacy']])), polBtn('close', 'Back')); };
