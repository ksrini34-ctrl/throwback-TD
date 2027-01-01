// The page behind every player, in every mode: Franchise, online leagues, both careers, College Dynasty and the drafts.
// One page draws all of them (plPage). What you can do with him depends on the mode (plActs). It never writes to the player or the
// league while it draws, because the devices in an online league must stay identical. Loads last.

const PL = { back: null, p: null, avg: {}, scr: () => plPage(P(UI.pid) || PL.p), sub: new Set() };
const plOL = () => typeof OL === 'object' && !!L && OL.open(), plMine = p => plOL() ? p.tid === OL.tid : inMe(p);
const plMode = () => plOL() ? 'ol' : fdOn() ? 'fd' : L.college ? 'college' : v2Franchise() ? 'gm' : 'career';
const plSee = (p, k) => plMode() !== 'gm' || !isPros(p) || p.fog < .15 || knowsAtt(p, k); // a prospect's rating your scouts know
const plTeam = p => p.tid >= 0 ? L.college ? T(p.tid).city : tname(p.tid) : p.tid === -1 ? 'Free agent' : p.tid === -2 ? 'Draft prospect' : 'Available in the draft';
// The big number in the band: the team's color, or its second color when the first is too dark to see.
const plNumCol = (a, b) => !/^#/.test(a) || lum(a) > .19 ? `color-mix(in srgb,${a} 72%,var(--deep))` : `color-mix(in srgb,${lum(b) > .3 ? b : '#8a93a6'} 34%,var(--deep))`;
const plCol = p => p.tid >= 0 ? [T(p.tid).c1, T(p.tid).c2] : ['var(--line)', 'var(--dim)'];
const plTry = (f, or = '') => { try { return f() ?? or; } catch (e) { return or; } }; // for numbers one mode does not keep

// ==== opening it, and the way back ====
function plOpen(p, tab) {
  if (!p) return; const open = !$('#modal').hidden, s = UI.scr;
  if (!open) { PL.back = null; UI.from = null; } else if (UI.rk) { if (UI.rb === 'list') PL.back = realsScreen; } else if (s && s !== PL.scr && !PL.sub.has(s)) PL.back = s;
  if (!open || p.id !== UI.pid) for (const k in UI.pg) if (k.startsWith('pl:')) delete UI.pg[k]; // another player starts at the top
  UI.rk = null; UI.pid = p.id; PL.p = p; if (tab) UI.pt = tab; screen(PL.scr);
}
const plSub = f => { PL.sub.add(f); screen(f); }; // a page that belongs to a player: Back from the next player skips it
playerCard = p => plOpen(p); olCard = p => plOpen(p); fdCard = p => plOpen(p);
ACT.p = id => { const p = P(+id) || P(id); if (!p) return; if ($('#modal').hidden || UI.scr && UI.scr !== PL.scr) UI.pt = 'info'; plOpen(p); };
ACT.v2profile = ACT.c260player = ACT.c270profile = ACT.p;
ACT.ogcard = id => { const p = P(+id); if (p && ogReady()) ACT.p(id); };
{ const old = ACT.olcard; ACT.olcard = id => { if (UI.scr !== PL.scr && UI.scr) UI.pt = 'info'; if ($('#modal').hidden) UI.pt = 'info'; old(id); }; }
{ const old = ACT.fdcard; ACT.fdcard = id => { UI.pt = 'info'; old(id); }; }
ACT.plback = () => { const b = PL.back; PL.back = null; if (b) return screen(b); ACT.close(); };
ACT.r23playerbio = id => plOpen(P(+id), 'bio');
ACT.realback = () => { const p = P(UI.rb); UI.rk = null; if (UI.rb === 'list' || !p) return screen(realsScreen); UI.scr = null; plOpen(p); };
{ const old = ACT.nflprofile; ACT.nflprofile = i => { // the real record of somebody who is in the game is on his own page
  const b = NFL2026.bios[+i]; if (!b) return; const tid = L.teams.find(t => realAb(t) === nflTeam(b.team))?.id, p = nfl250Player(b.i, tid); if (p && P(p.id) === p) return plOpen(p, 'bio'); plSub(() => plRealBio(b));
}; }
{ const old = pvBackButton; pvBackButton = () => $('#sheet .plback') || old(); }

// ==== the frame ====
// o: key, tc, tc2, bar (left of the arrows), nav, hero, acts, tabs, body, back (action)
function plFrame(o) {
  const rail = GP.on() && plMode() === 'gm' && GP.mine();
  return `<div class="pg gp plout ${rail ? 'mcgrid' : 'gpfull'}" id="mc">${rail ? GP.rail(GP.at()) : ''}<main class="scr" data-s="pl:${o.key}"><div class="fo plp" style="--tc:${o.tc};--tc2:${o.tc2};--nc:${plNumCol(o.tc, o.tc2)}">
    <header class="plhero"><div class="plbar"><button class="plback" data-a="${o.back || 'plback'}" aria-label="Back">${hsIcon('back')}<span>Back</span></button>${o.nav || ''}</div>${o.hero}</header>
    ${o.acts || ''}${o.tabs || ''}<div class="plbody">${o.body}</div></div></main></div>`;
}
// o: num, face, over (the line above the name), first, last, chips, sub, plate
const plHero = o => `<div class="plcard"><i class="plnum" aria-hidden="true">${o.num ?? ''}</i><div class="plface">${o.face}</div><div class="plid"><p>${o.over}</p><h1 style="--n:${Math.max(6, o.last.length)}"><small>${esc(o.first)}</small>${esc(o.last)}</h1><div class="plchips">${o.chips}</div></div>${o.plate || ''}</div><i class="plstripe"></i>`;
const plPlate = (n, label, sub = '', c = '') => `<div class="plplate ${c}"><small>${label}</small><b>${n}</b>${sub ? `<em>${sub}</em>` : ''}</div>`;
const plRow = (k, v) => v === '' || v === undefined || v === null ? '' : `<div class="plrow"><span>${k}</span><b>${v}</b></div>`;
const plBox = (t, b, link) => b ? foBox(t, b, link) : '';

function plWord(p) { // what he can become, as each mode has always said it
  const m = plMode(); if (m === 'gm') return isPros(p) ? readyW(p) ? `Ready: ${readyW(p).toLowerCase()}` : 'Not scouted yet' : `Upside: ${plMine(p) ? upsideTxt(p) : p.age < 26 ? 'Unknown' : 'Little'}`;
  if (m === 'ol' || m === 'fd') return isPros(p) ? ogReach(p) : `Upside: ${upside(p)}`; return L.college || p.age <= growAge(p) ? `Could reach ${potOf(p)}` : 'At his peak';
}
function plOvr(p) { const g = plMode() === 'gm' && isPros(p) ? gradeShown(p).map(v => ovrOf(v)) : null; return g ? plPlate(g[0] === g[1] ? g[0] : `${Math.min(...g)}<i>-</i>${Math.max(...g)}`, 'Could become', plWord(p), g[0] === g[1] ? '' : 'pltwo') : plPlate(polOverall(p), `Overall${hotPts(p) ? ` <u class="plform ${hotPts(p) > 0 ? 'up' : 'dn'}">${hotPts(p) > 0 ? '+' : '-'}${Math.abs(hotPts(p))}</u>` : ''}`, plWord(p)); }

function plPage(p) {
  if (!p) return ''; if (plOL()) return olAs(OL.tid, () => plDraw(p)); return plDraw(p);
}
function plDraw(p) {
  const mode = plMode(), acts = plActs(p), tabs = [['info', 'Overview'], ...(isPros(p) ? [] : [['stats', 'Stats'], ['story', 'Career']]), ['bio', 'Bio'], ...(acts.manage.length ? [['meet', 'Manage']] : [])], tab = tabs.some(x => x[0] === UI.pt) ? UI.pt : 'info';
  const list = UI.list || [], at = list.indexOf(p.id), many = at >= 0 && list.length > 1 && mode !== 'ol' && mode !== 'fd', [tc, tc2] = plCol(p), who = mode === 'ol' && p.tid >= 0 && OL.who(p.tid);
  const chips = [[p.inj && (p.inj.play ? 'Plays hurt' : irYear(p) ? 'Out for the year' : `Out ${wks(p.inj.w)}`), 'fored'], [p.cap === L.year && 'Captain', ''], [p.res && (onIR(p) ? 'Injured reserve' : 'Reserve'), 'foquiet'], [p.blk && 'On the trade block', ''], [p.con?.rk && 'Rookie deal', 'foquiet'], [p.fav && 'Starred', '']].filter(x => x[0]).map(([t, c]) => `<u class="fotag ${c}">${t}</u>`).join('');
  const yrs = L.college ? collegeClass(p) : isPros(p) ? '' : p.exp ? `${ciOrd(p.exp + 1)} season` : 'Rookie', body = { info: plInfo, stats: plStats, story: plStory, bio: plBio, meet: () => plManage(acts.manage) }[tab](p);
  return plFrame({
    key: tab, tc, tc2, nav: many ? `<div class="plflip"><button class="ar" data-a="flip|-1" aria-label="Previous player">${icon('left', 18)}</button><span>${at + 1} of ${list.length}</span><button class="ar" data-a="flip|1" aria-label="Next player">${icon('right', 18)}</button></div>` : '',
    hero: plHero({ num: isPros(p) || p.tid < 0 ? '' : p.num, face: face(p), over: `${p.tid >= 0 ? helmet(T(p.tid), 30) : ''}<span>${esc(plTeam(p))}${who ? `, ${esc(who.you ? 'your team' : who.name)}` : ''}</span>`, first: p.fn + (p.nick ? ` “${p.nick}”` : ''), last: p.ln, chips: `${foChip(p.pos, foSpot(p))}<span>${[spotName(p), `age ${p.age}`, yrs].filter(Boolean).join(', ')}</span>${chips}`, plate: plOvr(p) }),
    acts: acts.main.length || acts.more.length ? `<div class="placts"><div>${foBar(acts.main).join('')}</div><div class="plmore">${foBar(acts.more).join('')}</div></div>` : '',
    tabs: `<nav class="fotabs pltabs" aria-label="Pages of this player">${tabs.map(([k, n]) => `<button class="${k === tab ? 'foon' : ''}" ${k === tab ? 'aria-current="page"' : ''} data-a="pt|${k}">${n}</button>`).join('')}</nav>`, body,
  });
}

// ==== what you can do with him: main (under his name), more (small, on the right), manage (rows of the Manage tab, in groups) ====
function plActs(p) {
  const mode = plMode(), mine = plMine(p), id = p.id, fa = p.tid === -1, main = [], more = [], manage = [], start = plTry(() => nfl250Actions(p).match(/<button[\s\S]*?<\/button>/g), null) || [];
  if (mode !== 'ol' && mode !== 'fd') more.push(btn('polpin|' + id, polFavorites0().includes(id) ? 'Unpin' : 'Pin'));
  if (!isPros(p) || (mode !== 'ol' && mode !== 'fd')) more.push(btn('polcompare|' + id, 'Compare'));
  if (mode === 'ol') {
    if (typeof olPlayerActs === 'function') { const a = olPlayerActs(p) || {}; main.push(...(a.main || [])); if (a.manage?.length) manage.push(['', a.manage]); }
    else {
      const w = oeWave(), off = L.phase === 'off', hand = off && olHand(OL.tid); if (isPros(p)) { if (olDrafting() && onClock().own === OL.tid && hand) main.push(btn('ogpick|' + id, 'Draft him', 'go')); }
      else { if (mine && p.con?.yrs === 0 && ['tag', 'resign'].includes(L.stage) && hand) main.push(btn('ogkeep|' + id, 'Re-sign', 'go')); if (p.tid >= 0 && !tradeClosed()) main.push(btn('olput|' + id, mine ? 'Put in a trade' : 'Trade for him', mine ? '' : 'go')); if (fa && !w && !oeCan.open(OL.tid)) main.push(btn('ofsign|' + id, 'Sign him', 'go')); if (fa && w && hand && waveOf(p) <= w) main.push(btn('ogoffer|' + id, 'Make an offer', 'go')); if (mine && !oeCan.drop(p, OL.tid)) main.push(btn('ogcut|' + id, 'Release')); }
    }
  } else if (mode === 'fd') { if (!L.fd.done && p.tid === FD_POOL && fdChoices(me(), fdState())?.ok.includes(p)) main.push(btn('fdpick|' + id, 'Draft him', 'go')); }
  else if (mode === 'college') { if (mine && healthy(p) && !L.live && !L.collegeCareer) main.push(btn('c260priority|' + id, 'Prioritize as starter', 'go')); more.push(btn('c270hub|directory', 'Player directory')); }
  else if (mode === 'gm' && !p.nflExtra) {
    const off = L.phase === 'off', wave = off && /^fa/.test(L.stage) ? +L.stage[2] : 0, k = onClock();
    if (mine) {
      const re = p.con?.yrs === 0 && off, other = roster(me()).some(x => x.pos === p.pos && x.res !== p.res), deal1 = re || !god('con') ? [btn('neg|' + id, re ? 'Re-sign' : 'New contract', re ? 'go' : '')] : [], tag = re && v21TagOpen() && !L.tagged && market(p) > 5 ? [btn('tag|' + id, `Tag for ${money(tagCost(p))}`)] : [], res = btn('res|' + id, p.res ? 'Make him active' : 'Move to reserve'), swap = other ? [btn('swap|' + id, 'Trade places')] : [], nat = NAT[p.pos], nx = nat && nat[(nat.indexOf(p.spot) + 1) % nat.length];
      main.push(...deal1, ...tag, ...irBtns(p), ...onIR(p) ? [] : [res, ...swap]);
      manage.push(['Lineup', [['Role', onIR(p) ? 'Injured reserve' : p.res ? 'Reserve' : 'Active', irYear(p) ? 'He does not count toward the roster limit and is back next season' : onIR(p) ? irLine(p) : p.res ? 'Reserves only play when somebody is hurt' : 'He plays on game day', [...irBtns(p), ...onIR(p) ? [] : [res, ...swap], p.res ? btn(`talk|${id}|start`, 'Promise a spot next year') : '']],
        nat && ['Position', spotName(p), `He can also play ${nat.filter(x => x !== p.spot).join(' or ')}`, [btn('spot|' + id, 'Play him at ' + nx)]], start.length && ['Game day', 'NFL depth chart', 'His spot in the opening lineup', start], canRest(p) && ['Energy', `${Math.round(p.cond)}%`, p.rest ? 'He sits out the next game' : `Injury risk: ${riskW(p).toLowerCase()}`, [btn('rest|' + id, p.rest ? 'Let him play' : 'Rest him one game')]]]],
      ['Mood and growth', [['Morale', `${moodW(p.morale)} ${moodFace(p.morale)}`, `${Math.round(p.morale)}%`, [btn(`talk|${id}|praise`, 'Praise'), btn(`talk|${id}|challenge`, 'Challenge')]],
        canLearn(p) ? ['Mentor', mentorOf(p) ? esc(nm(mentorOf(p))) : 'None', 'A veteran helps him grow faster', [btn('ment|' + id, mentorOf(p) ? 'Change mentor' : 'Pick a mentor')]] : canTeach(p) && ['Teaches', pupilOf(p) ? esc(nm(pupilOf(p))) : 'Nobody', 'Veterans can teach a rookie', [btn('mentors', 'See mentors')]], canGrow(p) && ['Works on', p.foc ? ATTR[p.foc] : 'Everything', 'One rating grows faster, the rest slower', [btn('foc|' + id, 'Choose a rating')]]]],
      ['Contract and trades', [['Contract', deal(p.con), `Worth ${money(market(p))} on the market`, [...deal1.length ? deal1 : [btn('neg|' + id, re ? 'Re-sign' : 'New contract')], ...tag]], noTrade(p) ? ['Trades', 'Not now', 'Injured players cannot be traded', []] : ['Trade block', p.blk ? 'Listed' : 'Not listed', 'Listed players get more calls', [btn('blk|' + id, p.blk ? 'Take him off' : 'Put on trade block'), btn('findfor|' + id, 'Find offers')]],
        Auto.busy() && ['Assistant', p.hold ? 'Never moves him' : 'May move him', 'Your assistant GM makes some moves for you', [btn('autokeep|' + id, p.hold ? 'No longer a keeper' : 'Make him a keeper')]], ['Release', ttDeadEligible(p) ? `${money(p.con.sal * .5)} stays on the cap` : 'Costs nothing', 'He will not come back this year', [btn('cut|' + id, 'Cut', 'bad')]]]]);
    }
    main.push(...godFoot(p)); if (fa && !god('fa') && (wave ? !L.waveDone : !(off && ['review', 'retire', 'coach', 'scout', 'tag', 'resign'].includes(L.stage)))) main.push(btn((wave ? 'offer|' : 'neg|') + id, wave ? L.offers[id] ? 'Change offer' : 'Make offer' : 'Negotiate', 'go'));
    if (p.tid >= 0 && !mine && (!noTrade(p) || god('trade'))) main.push(btn('want|' + id, 'Trade for him', 'go'));
    if (isPros(p)) { if (off && L.stage === 'draft' && k?.own === me()) main.push(btn('pick|' + id, 'Draft him', 'go')); if (off && L.stage === 'udfa') main.push(btn('udfa|' + id, `Call him (${Math.round(udfaOdds(p) * 100)}% yes)`, 'go')); if (p.fog >= .15 && L.scout) main.push(btn('scout|' + id, `Private visit (${L.scout} left)`)); main.push(btn('fav|' + id, p.fav ? 'Remove star' : 'Star him')); if (typeof ACT.foscout === 'function') main.push(btn('foscout|' + id, 'Scouting report')); }
  }
  if (p.nflExtra) main.push(...start);
  return { main: main.filter(Boolean), more, manage: manage.map(([t, a]) => [t, a.filter(Boolean)]).filter(x => x[1].length) };
}
const polFavorites0 = () => L.polish?.favorites || plTry(() => polFavorites(), []);
const plManage = groups => groups.map(([t, a]) => { const rows = `<div class="plmanage">${a.map(([n, v, hint, b]) => `<div><span class="fon"><small>${n}</small><b>${v}</b><small>${hint || ''}</small></span><div>${(b || []).filter(Boolean).map(x => { const bad = /class="[^"]*\bbad\b/.test(x), y = foBar([x])[0]; return bad ? y.replace('class="fob', 'class="fob plbad') : y; }).join('')}</div></div>`).join('')}</div>`; return t ? plBox(t, rows) : rows; }).join('');

// ==== overview ====
// What an average starter at his position has, for the mark on every rating.
function plAvg(p) {
  const k = [L.me, L.year, L.week, L.phase, p.pos].join(), c = PL.avg; if (c.k !== k || c.L !== L) { const all = Object.values(L.pl).filter(q => q.pos === p.pos), a = plMode() === 'fd' ? all.filter(q => !isPros(q)).sort((x, y) => raw(y) - raw(x)).slice(0, 48) : all.filter(q => q.tid >= 0 && !q.res), o = {}; for (const x of Object.keys(WEIGHT[p.pos])) o[x] = a.length ? sum(a, q => qbMove(q, x) || 0) / a.length : 0; const iq = a.filter(q => q.iq !== undefined); o.iq = iq.length ? sum(iq, iqOf) / iq.length : 0; PL.avg = { k, L, o }; } return PL.avg.o;
}
function plRatings(p) {
  const avg1 = plAvg(p), d = plMode() !== 'gm' || plMine(p) ? 1 : 0, row = (n, v, m, see) => `<div class="plrate ${see && v > m + .75 ? 'plup' : see && v < m - .75 ? 'pldn' : ''}"><span>${n}</span><i class="pltrack">${see ? `<i style="width:${clamp(v * 10, 0, 100).toFixed(0)}%"></i>` : ''}${m ? `<u style="left:${clamp(m * 10, 0, 100).toFixed(1)}%"></u>` : ''}</i><b>${see ? v.toFixed(d) : '?'}</b></div>`;
  return `<div class="plrates">${Object.keys(WEIGHT[p.pos]).map(k => row(ATTR[k], qbMove(p, k), avg1[k], plSee(p, k))).join('')}${isPros(p) || p.iq === undefined ? '' : row('Football IQ', iqOf(p), avg1.iq, true)}</div>${foNote(`The mark is an average ${L.college ? '' : 'NFL '}starter at ${spotName(p).toLowerCase()}.`)}${hotPts(p) ? foNote(`${hotPts(p) > 0 ? 'Hot' : 'Cold'}: his recent games moved him ${Math.abs(hotPts(p))} ${Math.abs(hotPts(p)) > 1 ? 'points' : 'point'} ${hotPts(p) > 0 ? 'above' : 'below'} his usual ${ovrOf(raw(p))}.`) : ''}`;
}
const PLWORD = { Cmp: 'Completions', Att: 'Attempts', Pct: 'Percent', Yds: 'Yards', 'Y/A': 'Yards per try', TD: 'Touchdowns', Int: 'Interceptions', Rate: 'Passer rating', '20+': 'Plays of 20+', '10+': 'Runs of 10+', Avg: 'Average', 'After hit': 'Yards after contact', Broken: 'Broken tackles', Fum: 'Fumbles', Tgt: 'Targets', Rec: 'Catches', YAC: 'Yards after catch', Tkl: 'Tackles', TFL: 'Tackles for loss', FF: 'Forced fumbles', Missed: 'Missed tackles', FGM: 'Field goals', FGA: 'Tries', XPM: 'Extra points', XPA: 'Extra point tries', 'In 20': 'Punts inside the 20', 'Yds/tgt': 'Yards per target', Allowed: 'Catches allowed', 'Win %': 'Blocks won %', Sacked: 'Times sacked' };
const PLHEAD = { QB: [['Passing', 'Yds', 'Passing yards'], ['Passing', 'TD'], ['Passing', 'Int'], ['Passing', 'Rate']], RB: [['Rushing', 'Yds', 'Rushing yards'], ['Rushing', 'TD'], ['Rushing', 'Avg', 'Yards per run'], ['Receiving', 'Yds', 'Receiving yards']], WR: [['Receiving', 'Yds', 'Receiving yards'], ['Receiving', 'Rec'], ['Receiving', 'TD'], ['Receiving', 'Avg', 'Yards per catch']], OT: [['Blocking', 'Win %'], ['Blocking', 'Pressures', 'Pressures allowed'], ['Blocking', 'Sacks', 'Sacks allowed'], ['Blocking', 'Pancakes']], DL: [['Defense', 'Sacks'], ['Defense', 'Tkl'], ['Defense', 'TFL'], ['Defense', 'Pressures']], LB: [['Defense', 'Tkl'], ['Defense', 'Sacks'], ['Defense', 'TFL'], ['Defense', 'Int']], DB: [['Defense', 'Int'], ['Defense', 'Breakups'], ['Defense', 'Tkl'], ['Coverage', 'Yds/tgt']], K: [['Kicking', 'FGM'], ['Kicking', 'Pct', 'Made %'], ['Kicking', 'Long', 'Longest'], ['Kicking', 'Punt avg']] }; PLHEAD.TE = PLHEAD.WR; PLHEAD.IOL = PLHEAD.OT;
const plYears = p => [...(p.st?.gp ? [{ y: L.year, t: p.tid, s: p.st, now: 1 }] : []), ...(p.car || []).filter(c => c.s?.gp).sort((a, b) => (b.y || 0) - (a.y || 0))];
const plNum = (s, c) => { const v = cell(s, c); return /NaN|Infinity/.test(v) ? '0' : v; };
const plRank = (p, c) => { const r = statRank(p, c).replace(/<[^>]*>/g, ''); return r ? `${r} in the league` : ''; };
const plTiles = a => `<div class="pltiles">${a.map(([v, n, s]) => `<div><b>${v}</b><span>${n}</span>${s ? `<small>${s}</small>` : ''}</div>`).join('')}</div>`;
const plGrade = p => L.college || p.tid < 0 || !p.st?.gp ? null : plTry(() => myGrade(p), null);
function plInfo(p) {
  const mode = plMode(), mine = plMine(p), pros = isPros(p), fa = p.tid === -1, gm = mode === 'gm', known = !gm || !pros || p.fog < .15 || p.vis, y = plYears(p)[0], g = y?.now && plGrade(p), a = fa && ['gm', 'ol'].includes(mode) ? askFor(p, me()) : null, fit = ['gm', 'ol'].includes(mode) && known && !p.nflExtra ? plTry(() => FIT[schemeOf(coach(), p.pos)] && fitW(schemeFit(p, schemeOf(coach(), p.pos))), null) : null, rank = pros && plTry(() => lgRank()[p.id], 0), rd = pros && plTry(() => projections()[p.id], 0);
  const facts = [pros && rank && ['Projected', rd > 3 ? 'Undrafted' : rd ? `Round ${rd}` : `No. ${rank}`, `Number ${rank} in this class`], p.con?.sal && !L.college && ['Contract', money(p.con.sal), p.con.yrs ? `a year, ${foYears(p.con.yrs)} left` : 'runs out now'], a && ['Wants', money(a.sal), `a year, ${foYears(a.yrs)}`], L.college && ['Class', { FR: 'Freshman', SO: 'Sophomore', JR: 'Junior', SR: 'Senior' }[collegeClass(p)], p.cy < 4 ? `${foYears(4 - p.cy)} left after this one` : 'His last season'], gm && !pros && !fa && !p.nflExtra && ['Worth', money(market(p)), 'on the market'],
    p.inj ? ['Injury', irYear(p) ? 'Out for the year' : wks(p.inj.w), esc(foCaps(p.inj.n || 'Until he is back')), '', 'badc'] : mine && !pros ? ['Energy', `${Math.round(p.cond)}%`, `Injury risk: ${riskW(p).toLowerCase()}`] : known && ['Durability', durW(p), 'Healthy now'], mine && !pros && mode !== 'ol' && ['Morale', `${moodW(p.morale)}`, `${Math.round(p.morale)}%`], fit && ['Scheme fit', wordT(fit), mine ? 'in your scheme' : 'in your scheme, if you get him']];
  const heads = y && PLHEAD[p.pos].map(([k, c, n]) => { const col = STAT[k][1].find(x => x[0] === c); return [plNum(y.s, col), n || PLWORD[c] || c, y.now ? plRank(p, col) : '']; }), last = y?.now && (p.gl?.y === L.year ? p.gl.g : []).slice(-5).reverse(), fr = gm && mine && friendOf(p.id);
  const season = pros ? plBox('Scouting report', `<div class="plprose">${collegeTxt(p)}</div>${gm ? `<div class="plrows">${prosLines(p)}</div>` : ''}`) : plBox(y ? y.y ? `${y.y} season` : 'Earlier seasons' : 'This season', y ? plTiles(heads) + (g ? foNote(`Season grade ${g.g}, ${ciOrd(g.r)} among ${grades().filter(x => x.pos === p.pos).length} at his position.`) : '') + (last?.length ? `<div class="plgames">${last.map(plGame).join('')}</div>` : '') : foNone('He has not played a game yet.'), y ? '<button class="fob" data-a="pt|stats">All stats</button>' : '');
  const about = plRow('Size', sizeOf(p)) + plRow('Stage', pros || L.college ? '' : phaseOf(p)) + (p.inj || mine ? plRow('Durability', known ? durW(p) : '') : '') + plRow('Style', pros && !known ? '' : plTry(() => c270Archetype(p))) + plRow('Drafted', pros || L.college || /not recorded/.test(draftLabel(p)) ? '' : esc(draftLabel(p))) + plRow('40-yard dash', !pros && p.att.spd !== undefined && !gm ? fortyFromSpeed(p.att.spd).toFixed(2) + ' s' : '') + plRow('Awards', (p.aw || []).slice(-4).map(esc).join(', ')) + plRow('Friend on the team', fr ? esc(nm(fr)) : '') + plRow('Past injuries', known && p.hi?.length ? p.hi.slice(0, 3).map(x => `${INJ[x[1]]?.[0] || 'Injury'}, ${x[0]}`).join('; ') : '');
  return `${foFacts(facts)}<div class="fotwo"><div class="plstack">${plBox('Ratings', plRatings(p))}</div><div class="plstack">${season}${plBox('About him', about)}${plLike(p)}</div></div>`;
}
function plLike(p) { // the real player he plays like; a real one has his own record in Bio
  if (L.college || p.nflExtra || nflBioFor(p)) return ''; const c = plTry(() => comp(p), null); if (!c) return ''; const b = (x, t) => `<button class="plcomp" data-a="real|${esc(x.key)}"><span class="fon"><small>${t}</small><b>${esc(x.name)}</b></span>${x.match ? `<strong>${x.match}%<small>match</small></strong>` : ''}</button>`;
  return plBox(c.early ? 'Early comparison' : 'Plays like', b(c, esc(foCaps([c.type, c.role].filter(Boolean).join(', ')))) + (c.now ? b(c.now, 'Right now') : '') + foNote(esc(foCaps(c.why || ''))));
}
const plGame = ([wk, o, hm, v, l, x, y]) => `<div class="plgame"><em>${typeof wk === 'number' ? 'Wk ' + wk : wk}</em>${T(o) ? helmet(T(o), 28) : '<i></i>'}<span class="fon"><b>${hm ? 'vs' : 'at'} ${T(o) ? esc(L.college ? T(o).city : T(o).name) : ''} <i class="${x > y ? 'good' : x < y ? 'badc' : ''}">${x > y ? 'W' : x < y ? 'L' : 'T'} ${x}-${y}</i></b><small>${esc(l)}</small></span><strong class="${v >= 7.5 ? 'good' : v < 4 ? 'badc' : ''}">${v >= 10 ? 10 : v.toFixed(1)}</strong></div>`;

// ==== stats ====
function plStats(p) {
  const yrs = plYears(p), po = p.po || {}, has = Object.keys(STAT).filter(k => { const b = STAT[k][0]; return (po[b] || yrs.some(c => c.s[b])) && !(k === 'Rushing' && !['QB', 'RB', 'WR'].includes(p.pos)) && !(k === 'Receiving' && p.pos === 'QB'); }), k = has.includes(UI.sub.pk) ? UI.sub.pk : has[0]; if (!k) return foNone('No stats yet. They start with his first game.') + plRealStats(p);
  const [b, cols] = STAT[k], rows = yrs.filter(c => c.s[b]), all = addSt(rows.map(c => c.s)), y = rows[0], name = c => PLWORD[c[0]] || c[0], g = y?.now && plGrade(p), games = p.gl?.y === L.year || L.phase === 'pre' ? p.gl?.g || [] : [];
  const tr = (n, t, s, cl = '') => `<tr class="${cl}"><th>${n}</th><td>${t}</td><td>${s.gp || 0}</td>${cols.map(c => `<td>${plNum(s, c)}</td>`).join('')}</tr>`, team = c => c.t >= 0 && T(c.t) ? T(c.t).ab : c.y && !L.college ? 'FA' : '';
  return (has.length > 1 ? `<div class="fosw fotabs plkinds" role="group" aria-label="Kind of stats">${has.map(x => `<button class="${x === k ? 'foon' : ''}" aria-pressed="${x === k}" data-a="sub|pk|${x}">${x}</button>`).join('')}</div>` : '')
    + (y ? plBox(y.y ? `${y.y} season` : 'Earlier seasons', plTiles([[y.s.gp, y.s.gp === 1 ? 'Game' : 'Games'], ...(g ? [[g.g, 'Season grade', `${ciOrd(g.r)} at his position`]] : []), ...cols.map(c => [plNum(y.s, c), name(c), y.now ? plRank(p, c) : ''])])) : '')
    + (po[b] ? plBox(`${L.year} ${L.college ? 'postseason' : 'playoffs'}`, plTiles([[po.gp || 0, 'Games'], ...cols.map(c => [plNum(po, c), name(c)])])) : '')
    + (rows.length ? plBox('Year by year', `<div class="pltable"><table><thead><tr><th>Year</th><td>Team</td><td>G</td>${cols.map(c => `<td title="${name(c)}">${c[0]}</td>`).join('')}</tr></thead><tbody>${rows.map(c => tr(c.y || 'Earlier', team(c), c.s)).join('')}${rows.length > 1 ? tr('Career', '', all, 'pltotal') : ''}</tbody></table></div>`) : '')
    + (games.length ? plBox('Game by game', `<div class="plgames">${[...games].reverse().map(plGame).join('')}</div>${foNote('The number on the right is his game score, out of 10.')}`) : '') + plRealStats(p);
}
const plRealStats = p => { const b = !L.college && nflBioFor(p); return b ? plBox('Real NFL stats', `<div class="pltable plreal">${nfl250StatsTable(b)}</div>`) : ''; };

// ==== career: season by season, honors, what is next ====
function plStory(p) {
  const yrs = plYears(p), won = y => (p.aw || []).filter(a => +a.slice(0, 4) === y).map(a => a.slice(5)), rows = [], nfl = !L.college; let last;
  for (const c of [...yrs].reverse()) { const hi = nfl && L.hist?.find(z => z.y === c.y), has = a => a?.[p.pos]?.some(x => x.id === p.id), tags = [hi?.g && hi.g.w === c.t && 'Champion', ...won(c.y), has(hi?.aw?.pro) ? 'All-Pro' : has(hi?.aw?.x?.pro2) && 'Second-team All-Pro'].filter(Boolean), t = c.t >= 0 ? T(c.t) : null; rows.push([c.y || 'Earlier', t, t ? esc(L.college ? t.city : tname(t.id)) + (last !== undefined && last !== c.t ? ', new team' : '') : c.y ? 'Free agent' : 'Before this league', seasonLine(p, c.s), tags]); last = c.t; }
  if (p.dr) rows.unshift([p.dr.y, null, p.dr.r > 3 && !p.dr.n ? 'Not drafted' : `Drafted in round ${p.dr.r}${p.dr.n ? `, pick ${p.dr.n}` : ''}`, '', []]);
  const hon = [[countAw(p, 'MVP'), 'MVP awards'], [p.ap, 'All-Pro'], [p.ap2, 'Second-team All-Pro'], [p.as, 'Pro Bowls'], [p.rg, 'Rings']].filter(x => x[0]), all = careerOf(p), nx = nfl && plTry(() => nextMile(p), null), sc = nfl ? plTry(() => hofScore(p), 0) : 0, hall = sc >= HOF_AT ? 'He is getting in' : sc >= HOF_AT * .6 ? 'Close' : sc >= HOF_AT * .25 ? 'A real chance' : p.exp < 5 ? 'Too early to say' : 'A long way off';
  return `<div class="fotwo"><div class="plstack">${plBox('Season by season', rows.length ? `<ol class="plline">${rows.reverse().map(([y, t, n, s, tags]) => `<li class="${tags.length ? 'plbig' : ''}"><em>${y}</em>${t ? helmet(t, 34) : '<i></i>'}<span class="fon"><b>${n}</b>${s ? `<small>${esc(s)}</small>` : ''}${tags.map(x => `<u class="fotag">${esc(x)}</u>`).join('')}</span></li>`).join('')}</ol>` : foNone('His story starts with his first game.'))}</div><div class="plstack">${plBox('Honors', hon.length ? plTiles(hon) : foNone('Nothing on the shelf yet.'))}${all.gp ? plBox('All together', plTiles([[all.gp, all.gp === 1 ? 'Game' : 'Games'], ...PLHEAD[p.pos].map(([k, c, n]) => [plNum(all, STAT[k][1].find(x => x[0] === c)), n || PLWORD[c] || c])])) : ''}${nfl ? plBox('What is next', `${nx ? `<div class="plnext"><p><b>${recNum(nx.s)} ${nx.n}</b><small>${recNum(nx.left)} to go</small></p>${foMeter(nx.r, 1)}</div>` : ''}<div class="plnext"><p><b>Hall of Fame</b><small>${hall}</small></p>${foMeter(Math.min(sc, HOF_AT), HOF_AT)}</div>`) : ''}</div></div>`;
}

// ==== bio ====
function plBioReal(b) {
  const r = nflStatsFor(b), x = nflExtras(b), row = (k, v) => v ? plRow(k, esc(String(v))) : '';
  return { rows: row('NFL team', nflTeam(b.team)) + row('Roster status', nflStatus(b)) + row('Born', b.dob) + row('Size', `${b.ht}, ${b.wt} lb`) + row('College', b.college) + row('Hometown', x.town) + row('Drafted', nflDraftText(b)) + row('Experience', b.exp === 'R' ? 'Rookie' : `${b.exp} seasons`) + row('First club', b.original) + row('Real honors', r?.honors?.join(', ')), more: nfl252Evidence(b).replace(/^<h3>.*?<\/h3>/, '') };
}
function plBio(p) {
  const b = !L.college && nflBioFor(p), real = b && plBioReal(b), m = p.age < 25 ? 25 : p.age < 30 ? 30 : p.age < 35 ? 35 : p.age < 40 ? 40 : p.age + 1, nick = tt304NickAllowed(p) && !plOL(), c = p.ttNFLContract, o = b ? null : plTry(() => bioOf(p), null), look = b && !plOL() && !fdOn(), hurt = o?.hurt || [];
  const left = real ? plBox('In real life', `${real.rows}`) : o ? plBox('Who he is', `<div class="plprose"><p>${esc(o.text)}</p><p>${esc(o.away)}</p></div>${plRow('College', L.college ? esc(T(p.tid)?.city || '') : esc(o.college))}${L.college || isPros(p) ? '' : plRow('Drafted', esc(o.draft)) + plRow('Teams', o.path.slice(-6).map(x => `${esc(T(x[2]).ab)} ${x[0] === x[1] ? x[0] : `${x[0]} to ${x[1]}`}`).join(', '))}${plRow('Long injuries', hurt.slice(0, 3).join('; '))}`) : '';
  const right = plBox('The basics', plRow('Age', p.age) + plRow('Birthday', esc(r23Birth(p))) + plRow('Next big birthday', `${m}, in ${foYears(m - p.age)}`) + plRow('Size', sizeOf(p)) + plRow('Number', p.tid >= 0 ? p.num : '') + plRow('Football IQ', !isPros(p) && p.iq !== undefined && !L.college ? `${iqWord(iqOf(p))} (${iqOf(p).toFixed(1)})` : '') + plRow('Captain', p.cap === L.year ? 'Yes, this season' : '') + plRow('Nickname', esc(p.nick || '')) + (nick || look ? `<div class="plbtns">${nick ? foBtn('tt304nick|' + p.id, p.nick ? 'Edit nickname' : 'Set nickname') : ''}${look ? foBtn('nflskin|' + p.id, 'Customize portrait') : ''}</div>` : ''));
  const money1 = c ? plBox('Real contract', c.cap != null ? plRow('2026 cap hit', `$${(c.cap / 1e6).toFixed(2)}M`) + plRow('Runs through', c.expires) + plRow('Source', esc(c.source)) + foNote('Brought in at 185 / 301.2 of the real cap. His contract in the game can change.') : foNone('An estimate, not checked.')) : '';
  return `<div class="fotwo"><div class="plstack">${left}</div><div class="plstack">${right}${money1}${real ? plBox('Behind his ratings', `<div class="plprose plproof">${real.more}</div>`) : ''}</div></div>${plRealStats(p)}`;
}
function plRealBio(b) { // a real player who is not in this league
  const n = nfl250Name(b).split(' '), t = L.teams.find(t => realAb(t) === nflTeam(b.team)), r = plBioReal(b), pos = nfl250Role(b)[0];
  return plFrame({ key: 'nfl' + b.i, tc: t?.c1 || 'var(--line)', tc2: t?.c2 || 'var(--dim)', hero: plHero({ num: b.num, face: nfl250Portrait(b), over: `${t ? helmet(t, 30) : ''}<span>${esc(t ? tname(t.id) : b.team)}</span>`, first: n.shift(), last: n.join(' '), chips: `${pos ? foChip(pos, esc(b.pos)) : ''}<span>age ${b.age}, not on a roster in your league</span>`, plate: plPlate(ovrOf(nfl250Grade(b), false), 'Overall') }), acts: `<div class="placts"><div>${foBtn('nflsnapshot', 'NFL rosters')}</div></div>`, body: `<div class="fotwo">${plBox('In real life', r.rows)}${plBox('Behind his ratings', `<div class="plprose plproof">${r.more}</div>`)}</div>${plBox('Real NFL stats', `<div class="pltable plreal">${nfl250StatsTable(b)}</div>`)}` });
}

// ==== the records of real players ====
realPage = function (key) {
  const r = realPlayer(key); if (!r) return plFrame({ key: 'real', tc: 'var(--line)', tc2: 'var(--dim)', back: 'realback', hero: '', body: foNone('No record for him.') });
  const pos = compPos(r.g), like = realLike(key).sort((a, b) => raw(b) - raw(a)), row = (k, v) => v ? plRow(k, esc(v)) : '', n = r.name.split(' '), t = L.teams.find(t => realAb(t) === nflTeam(r.team)), txt = (k, v) => v ? `<div class="pltxt"><small>${k}</small><p>${esc(v)}</p></div>` : '', field = txt('2026 season', r.season) + txt('Best season', r.bestSeason) + txt('Career', r.career) + txt('Strong', r.strong.join(', ')) + txt('Weak', r.weak.join(', ')), p = UI.rb !== 'list' && P(UI.rb), ks = Object.keys(WEIGHT[pos]).filter(k => r.att[k]);
  const side = p && p.pos === pos && !(p.tid === -2 && p.fog >= .15) ? plBox(`${esc(nm(p))} against ${esc(r.name)}`, `<div class="plvs">${ks.filter(k => knowsAtt(p, k)).map(k => plVsRow(ATTR[k], p.att[k], r.att[k])).join('')}</div>`) : '';
  return plFrame({ key: 'real', back: 'realback', tc: t?.c1 || 'var(--line)', tc2: t?.c2 || 'var(--dim)', hero: plHero({ face: `<span class="plstand">${foChip(pos)}</span>`, over: `${t ? helmet(t, 30) : ''}<span>Real player, ${esc(r.team)}</span>`, first: n.shift(), last: n.join(' '), chips: `${foChip(pos, esc(r.spot))}<span>${esc(foCaps(r.type))}</span>`, plate: plPlate(ovrOf(realNow(r)), 'This season', `At his best: ${ovrOf(realBest(r))}`) }), acts: `<div class="placts"><div>${foBtn('reals', 'All real players')}</div></div>`,
    body: `<div class="fotwo"><div class="plstack">${side || plBox('Our estimates', `<div class="plrates">${ks.map(k => `<div class="plrate"><span>${ATTR[k]}</span><i class="pltrack"><i style="width:${r.att[k] * 10}%"></i></i><b>${r.att[k].toFixed(1)}</b></div>`).join('')}</div>`)}${plBox('On the field', field || foNone('No numbers for him.'))}</div><div class="plstack">${plBox('Who he is', row('Size', [r.height, r.weight ? r.weight + ' lb' : ''].filter(Boolean).join(', ')) + row('Age', r.age ? `${r.age}` : '') + row('Experience', r.exp ? `${r.exp + 1} seasons` : 'Rookie') + row('40-yard dash', r.forty ? r.forty + ' s' : '') + row('College', r.college) + row('Drafted', r.draft) + row('Honors', r.honors.join(', ')))}${plBox('Plays like him in your league', like.length ? like.slice(0, 6).map(q => foRow(q, { val: q.tid >= 0 ? T(q.tid).ab : 'FA', a: 'p|' + q.id })).join('') : foNone('Nobody right now.'))}</div></div>` });
};

// ==== two players side by side ====
const plVsRow = (n, a, b, f = v => v.toFixed(1), max = 10, low = 0) => { const w = v => clamp(v / max * 100, 0, 100).toFixed(0), better = Math.abs(a - b) < .05 ? 0 : (a > b) !== !!low ? 1 : 2; return `<div class="plvrow"><b class="${better === 1 ? 'plwin' : ''}">${f(a)}</b><i class="pll"><i style="width:${w(a)}%"></i></i><span>${n}</span><i><i style="width:${w(b)}%"></i></i><b class="${better === 2 ? 'plwin' : ''}">${f(b)}</b></div>`; };
function plVs(a, b, back) {
  const draw = () => {
    const hid = plMode() !== 'ol' && [a, b].some(p => isPros(p) && (plMode() === 'gm' || p.fog >= .15)), txt = (n, x, y) => `<div class="plvrow pltx"><b>${x || '-'}</b><span>${n}</span><b>${y || '-'}</b></div>`, ya = plYears(a)[0], yb = plYears(b)[0], ks = Object.keys(WEIGHT[a.pos]).filter(k => k in b.att), head = p => { const [c1, c2] = plCol(p); return `<button class="plhalf" style="--tc:${c1};--tc2:${c2};--nc:${plNumCol(c1, c2)}" data-a="p|${p.id}"><i class="plnum" aria-hidden="true">${p.tid >= 0 ? p.num : ''}</i>${face(p)}<span class="fon"><small>${esc(plTeam(p))}</small><b>${esc(full(p))}</b><small>${foSpot(p)}, age ${p.age}</small></span><strong>${plMode() === 'gm' && isPros(p) ? gradeT(p).replace(' to ', '-') : polOverall(p)}</strong></button>`; };
    const stats = !hid && a.pos === b.pos && ya && yb ? PLHEAD[a.pos].map(([k, c, n]) => { const col = STAT[k][1].find(x => x[0] === c), v = s => +plNum(s, col).replace(/,/g, '') || 0, x = v(ya.s), y = v(yb.s); return plVsRow(n || PLWORD[c] || c, x, y, v => v.toLocaleString('en-US'), Math.max(x, y, 1), ['Int', 'Pressures', 'Sacks', 'Yds/tgt'].includes(c) && (k === 'Passing' || k === 'Blocking' || k === 'Coverage')); }).join('') : '';
    return plFrame({ key: 'vs', back: back || 'p|' + a.id, tc: plCol(a)[0], tc2: plCol(a)[1], hero: `<div class="plhalves">${head(a)}${head(b)}</div>`, acts: `<div class="placts"><div>${foBtn('polcompare|' + a.id, 'Compare with somebody else')}</div></div>`,
      body: `<div class="fotwo"><div class="plstack">${hid ? foNone('Ratings your scouts have not seen stay hidden.') : plBox('Ratings', `<div class="plvs">${ks.map(k => plVsRow(ATTR[k], qbMove(a, k), qbMove(b, k))).join('')}</div>`)}</div><div class="plstack">${stats ? plBox(ya.y === yb.y ? `${ya.y} season` : 'Latest season', `<div class="plvs">${stats}</div>`) : ''}${plBox('The rest', `<div class="plvs">${txt('Size', sizeOf(a), sizeOf(b))}${L.college ? txt('Class', collegeClass(a), collegeClass(b)) : txt('Experience', a.exp ? foYears(a.exp) : 'Rookie', b.exp ? foYears(b.exp) : 'Rookie') + txt('Contract', a.con?.sal ? `${money(a.con.sal)}, ${a.con.yrs} yr` : '', b.con?.sal ? `${money(b.con.sal)}, ${b.con.yrs} yr` : '')}${hid ? '' : txt('Upside', plWord(a).replace('Upside: ', ''), plWord(b).replace('Upside: ', ''))}</div>`)}</div></div>` });
  };
  plSub(() => plOL() ? olAs(OL.tid, draw) : draw());
}
ACT.polcompare = id => { const p = P(+id) || P(id); if (!p) return; UI.polCompare = p.id; plSub(() => {
  const my = plOL() ? OL.tid : me(), ok = q => q.id !== p.id && q.pos === p.pos, by = (a, b) => raw(b) - raw(a), mine = isPros(p) || p.tid === FD_POOL ? Object.values(L.pl).filter(q => q.tid === p.tid && ok(q)).sort((a, b) => isPros(p) ? boardVal(b) - boardVal(a) : by(a, b)).slice(0, 20) : roster(my).filter(ok).sort(by), rest = Object.values(L.pl).filter(q => q.tid >= 0 && q.tid !== my && ok(q)).sort(by).slice(0, 40);
  const list = a => `<div class="folist">${a.map(q => foRow(q, { a: `polcompare2|${p.id}|${q.id}`, note: `${esc(plTeam(q))}, age ${q.age}`, val: '' })).join('')}</div>`, [tc, tc2] = plCol(p);
  return plFrame({ key: 'pick', back: 'p|' + p.id, tc, tc2, hero: `<div class="plask">${face(p)}<div><h1>Compare ${esc(full(p))}</h1><p>Pick another ${spotName(p).toLowerCase()}.</p></div></div>`, body: plBox(isPros(p) ? 'Same draft class' : p.tid === FD_POOL ? 'Still available' : L.college ? 'Your school' : 'Your team', mine.length ? list(mine) : foNone('Nobody else at his position.')) + plBox('Best in the league', rest.length ? list(rest) : '') });
}); };
ACT.polcompare2 = (a, b) => { const p = P(+a) || P(a), q = P(+b) || P(b); if (p && q) plVs(p, q); };
ACT.c270compareopen = () => { const a = (UI.c270Compare || []).map(P).filter(Boolean); if (a.length < 2) return nope('Pick two players to compare.'); plVs(a[0], a[1], 'c270hub|directory'); };

// ==== somebody who has retired ====
plaque = function (id) {
  const x = (L.hof || []).find(z => z.id === +id); if (!x) return; const open = !$('#modal').hidden, s = UI.scr; if (!open) PL.back = null; else if (s && s !== PL.scr && !PL.sub.has(s)) PL.back = s; const aw = (x.aws || []).slice().reverse(), t = T(x.tid), hall = inHall(x);
  plSub(() => plFrame({ key: 'hof' + x.id, tc: t?.c1 || 'var(--line)', tc2: t?.c2 || 'var(--dim)', hero: plHero({ num: x.num, face: face(x), over: `${t ? helmet(t, 30) : ''}<span>${hall ? `Hall of Fame${x.hy ? `, class of ${x.hy}` : ''}` : 'Retired'}</span>`, first: x.fn, last: x.ln, chips: `${foChip(x.pos, spotOf(x))}<span>${spotName(x)}, ${plural(x.exp ?? 0, 'season')}</span>`, plate: hall ? `<div class="plplate plgold"><small>Hall of</small><b>Fame</b></div>` : '' }), acts: x.my >= 3 && !x.rn ? `<div class="placts"><div>${foBtn('retnum|' + x.id, `Retire number ${x.num}`, 'fogo')}</div></div>` : '',
    body: `<p class="plcite">${esc(citation(x))}</p>${x.st ? plTiles([[x.g, 'Games'], ...x.st]) : ''}<div class="fotwo"><div class="plstack">${plBox('Honors', plTiles([[x.ap || 0, 'All-Pro'], [x.as || 0, 'Pro Bowls'], [x.rg || 0, 'Rings']]) + (aw.length ? `<div class="pltags">${aw.slice(0, 8).map(a => `<u class="fotag">${esc(a)}</u>`).join('')}</div>` : ''))}</div><div class="plstack">${plBox('His career', plRow('Best year', x.bs ? `${x.bs[0]}: ${esc(x.bs[1])}` : '') + plRow('Retired', `${x.y}, age ${x.age}`) + plRow(x.hp ? 'Hall vote' : 'Last vote', x.hp ? `${x.hp}%${x.hn > 1 ? `, try ${x.hn}` : ''}` : x.bl ? x.bl.n ? x.bl.pct + '%' : 'Not yet' : '') + plRow('Years with you', x.my || '') + plRow('Played like', x.cn ? esc(x.cn) : ''))}</div></div>` }));
};

// ==== the pop-ups that open from his page ====
ACT.swap = id => { if (onIR(P(id))) return nope(irSay(P(id))); const p = P(id), o = roster(me()).filter(x => x.pos === p.pos && x.res !== p.res).sort((a, b) => raw(b) - raw(a)); foDlg(`${foWhoHead(p)}<h3>Who takes his place ${p.res ? 'in reserve' : 'on the active roster'}?</h3>${o.map(x => foRow(x, { a: `doswap|${p.id}|${x.id}` })).join('')}`, [btn('p|' + p.id, 'Back')]); };
function plDress(p) { // a pop-up another file made: his picture on top, then the same words and buttons
  const d = $('#sheet .dlg'); if (!p || $('#modal').hidden || !d?.querySelector || d.querySelector('.fodh')) return; const h = d.querySelector('h2'); d.classList.add('fo', 'fodlg', 'pldlg'); d.insertAdjacentHTML('afterbegin', foWhoHead(p)); if (h) h.outerHTML = `<h3>${h.innerHTML}</h3>`;
  for (const r of d.querySelectorAll('.row.end,:scope>.row:last-child')) r.className = 'fodf'; for (const b of d.querySelectorAll('.fodf>button')) b.className = `fob ${/\b(go|v2primary)\b/.test(b.className) ? 'fogo' : /\bbad\b/.test(b.className) ? 'plbad' : ''}`;
}
for (const k of ['cut', 'foc', 'ment', 'tt304nick', 'nflskin', 'gdcon', 'gdrate', 'polswapmenu', 'ogkeep', 'ogcut']) if (ACT[k]) { const old = ACT[k]; ACT[k] = function (id, ...a) { const r = old.call(this, id, ...a); plDress(P(+id) || P(id)); return r; }; }
