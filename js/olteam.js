// Online leagues: the roster pages and free agency, in the frame of js/oltrade.js.
//  - Rosters: any team as a lineup of cards or as a list, with real overall ratings, its contracts, its picks, and all 32 teams.
//  - Free agency: during the season, and after the draft, a free agent signs for what he asks with whoever is first. In the three rounds of
//    the offseason the secret offers of js/olgm.js decide. Players can be released all year.
//  - 'sign' and 'drop' are moves of the kind 'gm' that go through league_roster in supabase/schema.sql. Every device checks them again.
Object.assign(OT_TABS, {
  team: { n: 'Rosters', go: 'oego', home: 'lineup', nav: [['', [['lineup', 'Lineup'], ['list', 'Player list'], ['deals', 'Contracts'], ['picks', 'Draft picks']]], ['Around the league', [['teams', 'Every team']]]] },
  fa: { n: 'Free agency', go: 'ofgo', home: 'home', nav: [['', [['home', 'Overview'], ['agents', 'Free agents']]], ['The market', [['prices', 'Market prices'], ['signed', 'Latest signings']]]] },
});
OL_TABS.splice(OL_TABS.findIndex(x => x[0] === 'trades') + 1, 0, ['fa', 'Free agency']);

// ==== the moves ====
const oeAt = () => L.phase === 'off' ? STAGES.indexOf(L.stage) : 99, oeWave = () => L.phase === 'off' && /^fa/.test(L.stage) ? +L.stage[2] : 0;
// L.over: every device in the league has a version that knows these moves (3.5.0 or later).
const oeCan = { // why something is not possible, or nothing
  open: tid => !L.over ? 'The league is being brought up to date. Try again in a moment.' : oeWave() ? 'Send him an offer. He decides when this round ends.' : oeAt() < STAGES.indexOf('draft') ? 'Free agency opens after the teams have re-signed their players.' : L.phase === 'off' && L.stage === 'draft' && !olHand(tid) ? 'The computer runs your offseason. Take over to sign players yourself.' : '',
  sign: (p, tid, y) => p?.tid !== -1 ? 'He is gone already.' : oeCan.open(tid) || (p.olcut === tid && p.olcu > clockNow() ? 'You released him. He is not coming back this year.' : ![1, 2, 3, 4, 5].includes(y) ? 'Pick one to five years.' : !olAs(tid, () => roomFor(p)) ? 'No spot for him on your roster. Release somebody first.' : olPrice(p, tid, y) > olRoomFor(p, tid) + .01 ? `That does not fit. You have ${money(Math.max(0, olRoomFor(p, tid)))} for him.` : ''),
  drop: (p, tid) => !p || p.tid !== tid ? 'He is not on your team any more.' : olOffOn() ? olHand(tid) ? olCan.cut(p, tid) : 'The computer runs your offseason. Take over to release players yourself.' : L.over ? '' : 'The league is being brought up to date. Try again in a moment.',
};
function oeMove(m) {
  const { a, get: g } = m, p = P(g.p); if (!T(a)) return false;
  if (g.t === 'sign') {
    if (oeCan.sign(p, a, g.y)) return false; const sal = olPrice(p, a, g.y); signTo(p, a, sal, g.y); p.nt = p.olnt = holdUntil(); p.sg = 1; p.morale = clamp(p.morale + 8, 0, 100); tidyTeam(a); if (T(a).ord) delete T(a).ord; NEED.key = '';
    (L.olsig ||= []).unshift({ y: thisYear(), w: weekLabel(), t: a, p: p.id, n: full(p), pos: p.pos, s: sal, yrs: g.y }); L.olsig.length = Math.min(L.olsig.length, 40); news(`${full(p)} (${spotOf(p)}) signs with ${tname(a)}: ${yearsT(g.y)}, ${money(sal)} a year.`, { p: p.id }); return true;
  }
  if (oeCan.drop(p, a) || olOffOn()) return false; // before the draft is over, releases go through 'cut'
  olAs(a, () => { if (ttDeadEligible(p)) ttRecordDead(p); }); p.olcut = a; p.olcu = clockNow() + 20; release(p); tidyTeam(a); if (T(a).ord) delete T(a).ord; NEED.key = ''; news(`${tname(a)} release ${full(p)}.`, { p: p.id }); return true;
}
{ const old = olGm; olGm = m => ['sign', 'drop'].includes(m.get?.t) ? oeMove(m) : old(m); }
// Somebody just signed cannot be traded to a computer team for a while, like in a franchise you play alone.
{ const old = olTidy; olTidy = function () { const a = Object.values(L.pl).filter(p => p.olnt).map(p => [p, p.olnt]); old(); for (const [p, n] of a) if (n > clockNow() && p.tid >= 0) { p.nt = n; p.sg = 1; } else delete p.olnt; }; }

// ==== parts ====
const oeOvr = p => `<span class="oeovr"><b>${polOverall(p)}</b><small>${p.age > 27 ? 'At peak' : upside(p) + ' upside'}</small></span>`, oeOver = tid => overBy(tid);
function oeRow(p, o = {}) { return `<button class="forow oerow" data-a="${o.a || 'olcard|' + p.id}">${foChip(p.pos, foSpot(p))}${face(p)}<span class="fon"><b>${esc(full(p))}</b><small>${o.note ?? `Age ${p.age}`}</small></span>${o.tag ? `<u class="fotag ${o.tagc || ''}">${o.tag}</u>` : ''}${oeOvr(p)}<strong>${o.val ?? money(p.con?.sal || 0)}<small>${o.sub ?? (p.con ? foYears(p.con.yrs) : '')}</small></strong></button>`; }
const oeTeams = () => { const p = OL.people(), a = L.teams.map(t => t.id); return [...a.filter(i => p.has(i)), ...a.filter(i => !p.has(i))]; };
function oeBand(tid) { // which team, how good, and what it needs
  const t = T(tid), w = OL.who(tid), n = needsOf(tid), ids = oeTeams(), nx = d => ids[(ids.indexOf(tid) + d + ids.length) % ids.length], sel = olSelect('ol-team', tid).match(/<select[\s\S]*<\/select>/)[0], rank = f => L.teams.filter(x => f(x.id) > f(tid) + 1e-9).length + 1, num = (k, f) => `<div><small>${k}</small><b>${ovrOf(f(tid))}</b><em>${ciOrd(rank(f))} of 32</em></div>`;
  return `<div class="fowith oeband" style="--tc:${t.c1};--tc2:${t.c2}"><button class="ar" data-a="oeteam|${nx(-1)}" aria-label="Previous team">${icon('left', 20)}</button><span class="fohelm">${helmet(t, 84)}</span><div><label><small>${tid === OL.tid ? 'Your team' : 'Team'}, ${recStr(t)}</small>${sel}</label><span class="fostg">${w ? `<i class="fostage otman">${esc(w.you ? 'You' : w.name)}</i>` : foStage(tid)}<small>${n.length ? 'Needs ' + n.join(', ') : 'No big needs'}</small></span></div><button class="ar" data-a="oeteam|${nx(1)}" aria-label="Next team">${icon('right', 20)}</button><div class="oenums">${num('Overall', teamRate)}${num('Offense', offRate)}${num('Defense', defRate)}</div></div>`;
}
const oeWarn = tid => { const n = oeOver(tid), r = capRoom(tid); return tid !== OL.tid ? '' : n > 0 ? `<p class="oewarn">You have ${n} player${n > 1 ? 's' : ''} too many. Release or trade ${n > 1 ? 'them' : 'one'} before the next game.</p>` : r < -.01 ? `<p class="oewarn">You are ${money(-r)} over the salary cap.</p>` : ''; };
function oeCard(p) {
  const bits = cardBits(p); return `<button class="oecard ${p.inj ? 'oehurt' : ''}" data-a="olcard|${p.id}"><span class="oeart">${foChip(p.pos, foSpot(p))}<b>${polOverall(p)}</b>${face(p)}${p.inj || onIR(p) ? `<u class="fotag fored">${outT(p)}</u>` : ''}</span><strong>${esc(nm(p))}</strong><small>${bits ? esc(bits.join(', ')) : p.exp ? foYears(p.exp) + ' played' : 'Rookie'}</small><span class="oefoot"><i>Age ${p.age}</i><i>${p.con ? money(p.con.sal) + (p.con.yrs ? `, ${p.con.yrs} yr` : ', no deal') : ''}</i></span></button>`;
}
const oeSort = { pos: ['Position', olByPos], ovr: ['Overall', (a, b) => raw(b) - raw(a)], age: ['Youngest', (a, b) => a.age - b.age || raw(b) - raw(a)], pay: ['Salary', (a, b) => (b.con?.sal || 0) - (a.con?.sal || 0)], end: ['Deal ends', (a, b) => (a.con?.yrs || 0) - (b.con?.yrs || 0) || raw(b) - raw(a)] };
const oeSwap = h => otSwap(h).replace(/data-a="sub\|x\|/g, 'data-a="').replace(/data-a="fapos\|/g, 'data-a="ofneed|');

// ==== rosters ====
const OE = {
  page(sec, body, o = {}) {
    const tid = olUI().team ?? OL.tid, mine = tid === OL.tid, n = roster(tid).length;
    return otPage({ tab: 'team', sec, key: sec + tid + (o.key || ''), up: mine ? undefined : 'oeteam|' + OL.tid, t: mine ? 'Your roster' : esc(tname(tid)), sub: `${n} of ${ROSTER} players, ${capRoom(tid) < 0 ? money(-capRoom(tid)) + ' over the cap' : money(capRoom(tid)) + ' of cap room'}`, foot: mine ? [btn('otgo|shop', 'Trade finder'), btn('oltab|fa', 'Find free agents', 'go')] : [btn('olwith|' + tid, 'Trade with them', 'go')], body: oeBand(tid) + oeWarn(tid) + (o.tools ? `<div class="oetools">${o.tools}</div>` : '') + body });
  },
  lineup() {
    const tid = olUI().team ?? OL.tid, a = roster(tid).sort(olByPos), on = a.filter(p => !p.res), off = ['QB', 'RB', 'WR', 'TE', 'OT', 'IOL'], by = k => on.filter(p => p.pos === k), grid = x => `<div class="oecards" style="--tc:${T(tid).c1};--tc2:${T(tid).c2}">${x.map(oeCard).join('')}</div>`, res = a.filter(p => p.res && !onIR(p)), ir = a.filter(onIR);
    return OE.page('lineup', foBox('Offense', grid(off.flatMap(by))) + foBox('Defense and kicker', grid(['DL', 'LB', 'DB', 'K'].flatMap(by))) + foBox(`Bench <i>${res.length}</i>`, res.length ? grid(res) : foNone('Nobody is on the bench.')) + (ir.length ? foBox(`Injured reserve <i>${ir.length} of ${IR_MAX}</i>`, grid(ir)) : ''));
  },
  list() {
    const u = olUI(), tid = u.team ?? OL.tid, k = oeSort[u.oso] ? u.oso : 'pos', a = roster(tid).sort(oeSort[k][1]);
    return OE.page('list', foList(a.map(p => oeRow(p, { note: `Age ${p.age}, ${onIR(p) ? 'injured reserve' : p.res ? 'bench' : 'starter'}`, tag: p.inj || onIR(p) ? outT(p) : '', tagc: 'fored', sub: p.con?.yrs ? foYears(p.con.yrs) : 'no deal' }))), { key: k, tools: foTabs('x', Object.entries(oeSort).map(([k, [n]]) => ['oesort|' + k, n]), 'oesort|' + k, 'Sort by').replace(/data-a="sub\|x\|/g, 'data-a="') });
  },
  deals() { const u = olUI(), tid = u.team ?? OL.tid, k = u.odl ? 1 : 0; return OE.page('deals', oeSwap(olAs(tid, k ? foDeals : foFuture)), { key: k, tools: foTabs('x', [['oedeals|', 'Cap by year'], ['oedeals|1', 'Paid and worth']], 'oedeals|' + (k || ''), 'Contracts').replace(/data-a="sub\|x\|/g, 'data-a="') }); },
  picks() { const tid = olUI().team ?? OL.tid, ks = olPicks(tid), ys = [...new Set(ks.map(k => k.y))]; return OE.page('picks', ys.map(y => foBox(y, `<div class="fopicks">${ks.filter(k => k.y === y).map(k => foPick(k)).join('')}</div>`)).join('') || foNone('They have traded all of their picks away.')); },
  teams() {
    const a = L.teams.slice().sort((x, y) => teamRate(y.id) - teamRate(x.id));
    return otPage({ tab: 'team', sec: 'teams', t: 'Every team', sub: 'Best team first, by the ratings of the players who start', body: `<div class="oeteams">${a.map((t, i) => { const w = OL.who(t.id); return `<button class="${t.id === OL.tid ? 'fome' : ''}" style="--tc:${t.c1};--tc2:${t.c2}" data-a="oeteam|${t.id}"><em>${i + 1}</em>${helmet(t, 44)}<span class="fon"><b>${esc(t.name)}</b><small>${w ? `<i class="ol-who">${esc(w.you ? 'You' : w.name)}</i>, ` : ''}${recStr(t)}</small></span><strong>${ovrOf(teamRate(t.id))}<small>${ovrOf(offRate(t.id))} off, ${ovrOf(defRate(t.id))} def</small></strong></button>`; }).join('')}</div>` });
  },
};
olRoster = () => (OE[olUI().os] || OE.lineup)();

// ==== free agency ====
function ofHand() { // who runs your offseason
  if (!olOffOn()) return ''; const h = ogHandPanel(), on = olHand(OL.tid); return foBox('Your offseason', `<p class="oesay">${h.match(/<p>([\s\S]*?)<\/p>/)[1]}</p>`, foBtn('oghand|' + (on ? 0 : 1), on ? 'Let the computer do it' : 'I’ll do it myself', on ? '' : 'fogo'));
}
const ofPool = () => faPool().filter(p => healthy(p) || !oeWave()), ofAsk = p => olAs(OL.tid, () => askFor(p, OL.tid));
function ofRow(p, beats) { // a press signs him, or makes an offer
  const w = oeWave(), a = ofAsk(p), b = w && ogBid(p.id), n = w && p.bids ? liveBids(p).length : 0, later = w && waveOf(p) > w, up = beats(p), can = w ? olHand(OL.tid) && !later : !oeCan.open(OL.tid);
  return oeRow(p, { a: `${can ? w ? 'ogoffer' : 'ofsign' : 'olcard'}|${p.id}`, note: `Age ${p.age}${n ? `, ${n} team${n > 1 ? 's' : ''} interested` : ''}`, tag: b ? 'Your offer' : later ? 'Decides later' : p.inj ? outT(p) : up ? 'Upgrade' : '', tagc: b ? '' : later ? 'foquiet' : p.inj ? 'fored' : '', val: money(b ? b.sal : a.sal), sub: foYears(b ? b.yrs : a.yrs) });
}
{ const old = ogList; ogList = function () { if (olUI().page !== 'fa') return old(); const beats = foBeats(), a = ofPool().filter(ogFits).slice(0, 90); return a.length ? foList(a.map(p => ofRow(p, beats))) : foNone('Nobody matches.'); }; }
const ofPage = (sec, t, o) => otPage({ tab: 'fa', sec, t, ...o, sub: o.sub || (oeWave() ? `Round ${oeWave()} of 3. Players choose when the commissioner moves on` : oeCan.open(OL.tid) || 'First come, first served. Every player signs for what he asks') });
const OF = {
  home() {
    const w = oeWave(), pool = ofPool(), beats = foBeats(), better = pool.filter(p => beats(p)), best = pool.slice(0, 6), tops = better.filter((p, i) => better.findIndex(x => x.pos === p.pos) === i).slice(0, 6), room = capRoom(OL.tid), n = roster(OL.tid).length, bids = w ? ogBids() : [], res = L.olfa?.y === L.year && L.phase === 'off' ? L.olfa.r[OL.tid] : null, row = p => ofRow(p, beats);
    return ofPage('home', 'Free agency', { foot: [btn('ofgo|agents', 'All free agents', 'go')], body: oeWarn(OL.tid) + ofHand() + foFacts([
      ['Free agents', pool.length, w ? `Round ${w} of 3` : 'Without a team', 'ofgo|agents'], ['Better than yours', better.length || 'None', 'Would start for you', '', better.length ? 'good' : ''], w ? ['You have offered', money(sum(bids, b => b.sal)), `${bids.length} player${bids.length === 1 ? '' : 's'}`] : ['Cap room', money(Math.abs(room)), room < 0 ? 'Over the cap' : 'Left to spend', 'oego|deals', room < 0 ? 'badc' : 'good'], ['Your roster', `${n}/${ROSTER}`, oeOver(OL.tid) ? 'Too many players' : 'Players', 'oltab|team', oeOver(OL.tid) ? 'badc' : '']])
      + `<div class="fotwo">${bids.length ? foBox('Your offers', foList(bids.map(b => row(P(b.p))), 1) + foNote('You can offer more than you have. Once your room is gone, the rest no longer count.')) : ''}${res?.length ? foBox(`Answers in round ${L.olfa.w}`, res.map(([n, pos, ok, x]) => `<div class="fonews">${foChip(pos)} <b class="${ok ? 'good' : ''}">${esc(n)}</b>. ${esc(x)}</div>`).join('')) : ''}${foBox('Best free agents', best.length ? foList(best.map(row), 1) : foNone('Nobody is left.'), foBtn('ofgo|agents', `All ${pool.length}`))}${foBox('Upgrades for you', tops.length ? foList(tops.map(row), 1) : foNone('Nobody left is better than your starters.'), foBtn('ofgo|prices', 'Market prices'))}${foBox('Where you need help', `<div class="foneeds">${foNeedRows(5, 'ofneed')}</div>`)}${foBox('Latest signings', ofSigned(5), foBtn('ofgo|signed', 'All signings'))}</div>` });
  },
  agents() { const u = ogUI(); return ofPage('agents', 'Free agents', { key: 'agents' + u.pos, tools: foPos('x', u.pos).replace(/data-a="sub\|x\|/g, 'data-a="ogpos|') + `<input id="ogq" type="search" placeholder="Search by name" aria-label="Search by name" value="${esc(u.q)}">`, body: (oeWave() && !olHand(OL.tid) ? ofHand() : '') + `<div id="oglist">${ogList()}</div>` }); },
  prices: () => ofPage('prices', 'Market prices', { sub: 'The best free agent at every position, next to your starter', body: oeSwap(olAs(OL.tid, () => foMarket())) }),
  signed: () => ofPage('signed', 'Latest signings', { sub: 'Who signed where, and for how much', body: ofSigned(40) + (L.deals?.length ? foBox('Biggest signings of the last offseason', oeSwap(foSigned(12))) : '') }),
};
const ofSigned = n => { const a = (L.olsig || []).slice(0, n); return a.map(x => `<button class="forow" data-a="${P(x.p) ? 'olcard|' + x.p : 'ofgo|signed'}">${foChip(x.pos)}${helmet(T(x.t), 34)}<span class="fon"><b>${esc(x.n)}</b><small>${esc(tname(x.t))}${OL.who(x.t) ? ', ' + esc(OL.who(x.t).name) : ''}</small></span><strong>${money(x.s)}<small>${x.y} ${esc(x.w)}</small></strong></button>`).join('') || foNone('Players that managers sign show up here.'); };

// ==== one player ====
olCard = function (p) {
  const me1 = p.tid === OL.tid, free = p.tid === -1, w = OL.who(p.tid), can = p.tid >= 0 && !tradeClosed(), a = free ? ofAsk(p) : null, t = p.tid >= 0 ? T(p.tid) : null, wave = oeWave(), expiring = me1 && p.con?.yrs === 0 && ['tag', 'resign'].includes(L.stage) && L.phase === 'off' && olHand(OL.tid);
  const fact = (n, v, s) => [n, v, s || ''], acts = [btn('close', 'Back'), me1 && !oeCan.drop(p, OL.tid) ? btn('ogcut|' + p.id, 'Release') : '', expiring ? btn('ogkeep|' + p.id, 'Re-sign') : '', can ? btn('olput|' + p.id, me1 ? 'Put in a trade' : 'Trade for him', 'go') : '', free && !wave && !oeCan.open(OL.tid) ? btn('ofsign|' + p.id, 'Sign him', 'go') : '', free && wave && olHand(OL.tid) && waveOf(p) <= wave ? btn('ogoffer|' + p.id, 'Make an offer', 'go') : ''];
  foDlg(`<div class="fodh" style="--tc:${t ? t.c1 : 'var(--line)'}">${face(p)}<div><small>${foChip(p.pos, foSpot(p))} ${t ? esc(tname(p.tid)) + (w ? `, ${esc(w.you ? 'your team' : w.name)}` : '') : p.tid === -2 ? 'Draft prospect' : 'Free agent'}</small><h2>${esc(full(p))}</h2><small>${spotName(p)}, age ${p.age}${p.exp ? `, ${foYears(p.exp)} played` : ', rookie'}</small></div><b class="oebig">${polOverall(p)}</b></div>`
    + foFacts([fact('Upside', upside(p)), p.con ? fact('Contract', money(p.con.sal), p.con.yrs ? `a year, ${foYears(p.con.yrs)} left` : 'runs out now') : a ? fact('Wants', money(a.sal), `a year, ${foYears(a.yrs)}`) : null, p.inj ? fact('Injury', `${p.inj.w} week${p.inj.w > 1 ? 's' : ''}`, 'until he is back') : fact('Health', 'Ready', 'to play')])
    + `<div class="oeatts">${Object.keys(WEIGHT[p.pos]).map(k => `<div><span>${ATTR[k]}</span>${foMeter(qbMove(p, k), 10)}<b>${qbMove(p, k).toFixed(1)}</b></div>`).join('')}</div>${p.st?.gp ? foNote(`${L.year}: ${esc(seasonLine(p))}`) : ''}${free && oeCan.open(OL.tid) && !wave ? foNote(oeCan.open(OL.tid)) : ''}`, acts);
};
function ofSignCard() {
  const d = olUI().ofs, p = P(d.id); if (!p) return closeModal(); const no = oeCan.sign(p, OL.tid, d.y), s = starterOf(p.pos), sal = olPrice(p, OL.tid, d.y);
  foDlg(`<div class="fodh" style="--tc:${T(OL.tid).c1}">${face(p)}<div><small>${foChip(p.pos, foSpot(p))} Free agent</small><h2>Sign ${esc(full(p))}</h2><small>Age ${p.age}, ${s ? `your ${p.pos} now: ${esc(nm(s))}, ${polOverall(s)} overall` : `you have an open ${p.pos} spot`}</small></div><b class="oebig">${polOverall(p)}</b></div><h3>How long?</h3><div class="foyrs">${[1, 2, 3, 4, 5].map(y => `<button class="${y === d.y ? 'foon' : ''}" aria-pressed="${y === d.y}" data-a="ofyrs|${y}"><b>${money(olPrice(p, OL.tid, y))}</b><small>${foYears(y)}</small></button>`).join('')}</div>${no ? `<p class="fonote oeno">${esc(no)}</p>` : foNote(`${money(sal)} a year. You have ${money(Math.max(0, olRoomFor(p, OL.tid)))} for him.`)}`, [btn('close', 'Back'), btn('ofsigngo', 'Sign him', 'go')]);
}

// ==== getting around ====
const oeGo = (page, x) => { if (OL.busy || !OL.open()) return; Object.assign(olUI(), { page }, x); closeModal(); olDraw(1); };
{ const old = olMore; olMore = () => old().filter(x => x[0] !== 'gm' || !oeWave()); } // the three rounds have their own page
{ const old = olPage; olPage = function () { const u = olUI(); if (u.page === 'gm' && oeWave()) u.page = 'fa'; return u.page === 'team' ? olRoster() : u.page === 'fa' ? (OF[u.of] || OF.home)() : old(); }; }
{ const old = ACT.oltab; ACT.oltab = function (k) { const u = olUI(); if (OL.open() && !OL.busy) { if (k === 'gm' && oeWave()) k = 'fa'; if (k === 'team') { u.team = undefined; u.os = 'lineup'; } if (k === 'fa') { u.of = 'home'; Object.assign(ogUI(), { pos: 'All', q: '' }); } } old.call(this, k); }; }
{ const old = ACT.ogcut; ACT.ogcut = function (id) {
  const p = P(+id); if (olOffOn()) return old.call(this, id); if (!p || !ogReady()) return; const no = oeCan.drop(p, OL.tid); if (no) return nope(no); const dead = olAs(OL.tid, () => ttDeadEligible(p)) ? p.con.sal * .5 : 0;
  olSure(`Release ${esc(full(p))}?`, `He becomes a free agent right away, and cannot come back to you this year.${dead ? ` ${money(dead)} of his salary still counts against your cap ${L.phase === 'off' ? 'next' : 'this'} season.` : ''}`, 'ogcutgo|' + id, 'Release');
}; }
const oeDo = (say, no, x) => OL.act(say, () => { const t = no(); if (t) { nope(t); return false; } return OL.rpc('league_roster', { p_id: OL.id, p_do: x, p_rev: OL.info.rev, p_move: OL.last }); });
{ const old = ACT.ogcutgo; ACT.ogcutgo = async function (id) { const p = P(+id); if (olOffOn()) return old.call(this, id); closeModal(); if (p && ogReady() && await oeDo('Releasing him…', () => oeCan.drop(P(+id), OL.tid), { t: 'drop', p: +id })) { SND.play('cut'); toast(`${full(p)} is released.`); } }; }
Object.assign(ACT, {
  oego(k) { oeGo('team', { os: k }); }, oeteam(t) { oeGo('team', { team: +t, os: olUI().os === 'teams' ? 'lineup' : olUI().os }); }, oesort(k) { olUI().oso = k; oeGo('team', { os: 'list' }); }, oedeals(v) { oeGo('team', { os: 'deals', odl: !!v }); },
  ofgo(k) { oeGo('fa', { of: k }); }, ofneed(pos) { if (!ogReady()) return; Object.assign(ogUI(), { pos, q: '' }); oeGo('fa', { of: 'agents' }); },
  ofsign(id) { const p = P(+id); if (!p || !ogReady()) return; olUI().ofs = { id: +id, y: ofAsk(p).yrs }; ofSignCard(); }, ofyrs(y) { const d = olUI().ofs; if (d) { d.y = +y; ofSignCard(); } },
  async ofsigngo() { const d = { ...olUI().ofs }, p = P(d.id), no = () => oeCan.sign(P(d.id), OL.tid, d.y); if (!p || !ogReady()) return; if (no()) return nope(no()); closeModal(); if (await oeDo('Signing him…', no, { t: 'sign', p: d.id, y: d.y })) { SND.play('sign'); toast(`${full(p)} signs with you.`); } },
});
