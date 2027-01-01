// Online leagues: the commissioner's section. Force a trade, move, sign or release anybody, change ratings and contracts, heal, give cap
// room, set or correct a score, rename a team. Everybody can read the log, only the commissioner has the tools.
//  - Every change is one move: { k: which kind, ... }. It goes through league_commish in supabase/schema.sql, which refuses anybody but the
//    commissioner and stamps the move with the name and the time. It is stored as kind 'gm' with t 'boss', which no other function accepts.
//  - Every device checks it again (CM.no) and then does it (CM.do), with the same dice, and writes the line in the log (L.clog).
//  - Before anything is sent, the change is made on a copy of the league (cmTry), so the warning says exactly what is going to happen.
//  - Nobody is released because of a commissioner's move. A team it takes over the cap gets the room for this season (L.olcap).
//  - L.cm says that every device in the league knows these moves: a league made in 3.7.0 or later, or brought up to date by it (olOld below).
const CM = { LOG: 500, ROOM: 80, PAY: 60, YRS: 10, last: null };
const cmTeam = t => Number.isInteger(t) && t >= 0 && t < 32, cmNum = (v, a, b) => typeof v === 'number' && v >= a && v <= b, cmMan = id => { const p = Number.isInteger(id) && L.pl[id]; return p && p.tid >= -1 && !p.nflExtra && !p.nflPractice ? p : null; };
const cmWho = p => `${full(p)} (${spotOf(p)})`, cmGone = 'He is not in the league any more.', cmList = ids => andList(ids.map(olName)) || 'nothing', cmExtra = tid => L.olcap?.[thisYear()]?.[tid] || 0;
{ const old = ttDeadCap; ttDeadCap = function (tid) { return old(tid) - (L?.online ? cmExtra(tid) : 0); }; }
function cmGive(tid, v) { const y = thisYear(), all = L.olcap ||= {}; for (const k in all) if (+k < y) delete all[k]; const r = all[y] ||= {}; v = Math.round(v * 10) / 10; if (v) r[tid] = v; else delete r[tid]; }

// Do something to these teams without anybody losing players over it, then give the ones that went over the cap the room they need.
function cmWith(teams, f) {
  const ts = [...new Set(teams)].filter(cmTeam), was = ts.map(t => Math.min(0, capRoom(t))), out = [], tidy = t => { const x = cmExtra(t); cmGive(t, x + 1000); try { tidyTeam(t); } finally { cmGive(t, x); } }; f();
  ts.forEach((t, i) => {
    tidy(t); const short = was[i] - capRoom(t); if (short > .01) { const v = Math.floor(short * 10 + 1) / 10; cmGive(t, cmExtra(t) + v); out.push(`${tname(t)} ${does(t, 'get')} ${money(v)} of extra cap room to fit it.`); }
    if (L.phase !== 'off') { fillHoles(t); tidy(t); } if (T(t).ord) delete T(t).ord;
  });
  return out.length ? ' ' + out.join(' ') : '';
}
function cmSend(p, to) { p.tid = p.lastTid = to; p.res = irRules() && onIR(p); p.blk = false; p.neg = null; p.sold = clockNow() + 20; p.morale = clamp(p.morale + 10, 45, 85); p.foc = ''; p.rest = 0; delete p.olb; }
// The games whose score can be set: this week's, and the ones of this regular season that are over.
const cmGames = w => { const now = L.phase === 'pre' ? 1 : L.week; return L.phase === 'post' ? L.bracket || [] : ['pre', 'reg'].includes(L.phase) && w <= now ? L.sched?.[w] || [] : []; };
function cmGame(slot) {
  const now = L.phase === 'pre' ? 1 : L.week, m = /^(\d+)-(w|p)(\d+)-(\d+)-(\d+)$/.exec(slot || ''); if (!m || +m[1] !== L.year || (m[2] === 'p') !== (L.phase === 'post') || m[2] === 'p' && +m[3] !== L.round) return null;
  const g = cmGames(+m[3]).find(g => g.h === +m[4] && g.a === +m[5] && g.h !== g.a); return g && !g.ttReal && (g.hs !== undefined ? m[2] === 'w' : m[2] === 'p' || +m[3] === now) ? { g, w: +m[3] } : null;
}
const cmSlot = (g, w) => `${L.year}-${L.phase === 'post' ? 'p' + L.round : 'w' + w}-${g.h}-${g.a}`, cmScore = (g, sc) => sc[0] === sc[1] ? `${tname(g.a)} and ${tname(g.h)} tie, ${sc[0]}-${sc[1]}` : `${tname(sc[0] > sc[1] ? g.h : g.a)} ${does(sc[0] > sc[1] ? g.h : g.a, 'beat')} ${tname(sc[0] > sc[1] ? g.a : g.h)}, ${Math.max(...sc)}-${Math.min(...sc)}`;
const cmLine = n => { const q = [0, 0, 0, 0]; for (let i = 0; n > 0; i = (i + 1) % 4) { const v = Math.min(7, n); q[i] += v; n -= v; } return q; };
function cmBook(g, d) { // put a finished game in the standings (1) or take it out (-1)
  const h = T(g.h), a = T(g.a), dv = h.conf === a.conf && h.div === a.div, by = (t, k) => { t[k] = Math.max(0, (t[k] || 0) + d); }; h.pf += d * g.hs; h.pa += d * g.as; a.pf += d * g.as; a.pa += d * g.hs;
  if (g.hs === g.as) { by(h, 't'); by(a, 't'); } else { const [w, l] = g.hs > g.as ? [h, a] : [a, h]; by(w, 'w'); by(l, 'l'); by(w.coach, 'w'); by(l.coach, 'l'); if (dv) { by(w, 'dw'); by(l, 'dl'); } }
}
function cmStreak(tid) { let s = 0; for (const w of (L.sched || []).slice(1)) for (const g of w || []) if (g.hs !== undefined && (g.h === tid || g.a === tid)) { const x = (g.hs - g.as) * (g.h === tid ? 1 : -1); s = !x ? 0 : x > 0 ? Math.max(0, s) + 1 : Math.min(0, s) - 1; } T(tid).strk = s; }

// ==== the tools. no: why it is not possible, or nothing. do: what happens, and the line for the log ====
CM.no = {
  trade(d) {
    if (!cmTeam(d.a) || !cmTeam(d.b) || d.a === d.b) return 'Pick two different teams.'; const ok = (x, t) => Array.isArray(x) && x.length <= 12 && new Set(x).size === x.length && x.every(id => olHas(id, t));
    return !ok(d.give, d.a) || !ok(d.get, d.b) ? 'Somebody in this trade is no longer on that team.' : d.give.length + d.get.length ? '' : 'Add players or picks.';
  },
  move: d => { const p = cmMan(d.p); return !p ? cmGone : d.to !== -1 && !cmTeam(d.to) ? 'Pick a team.' : p.tid === d.to ? p.tid < 0 ? 'He is a free agent already.' : 'He is on that team already.' : ''; },
  rate: d => { const p = cmMan(d.p), ks = p && Object.keys(WEIGHT[p.pos]); return !p ? cmGone : !d.att || typeof d.att !== 'object' || Object.keys(d.att).length !== ks.length || !ks.every(k => cmNum(d.att[k], 1, 10)) || !cmNum(d.pot, .5, 5) ? 'Those ratings do not work.' : ''; },
  deal: d => { const p = cmMan(d.p); return !p ? cmGone : p.tid < 0 || !p.con ? 'He has no contract. Move him to a team first.' : !cmNum(d.sal, 0, CM.PAY) || !Number.isInteger(d.yrs) || !cmNum(d.yrs, 1, CM.YRS) ? 'Pick a salary and a length.' : ''; },
  heal: d => { const p = cmMan(d.p); return !p ? cmGone : p.inj ? '' : 'He is healthy.'; },
  cap: d => !cmTeam(d.tid) ? 'Pick a team.' : !cmNum(d.v, -CM.ROOM, CM.ROOM) ? 'Pick an amount.' : d.v === cmExtra(d.tid) ? 'Nothing would change.' : d.v < cmExtra(d.tid) && capRoom(d.tid) + d.v - cmExtra(d.tid) < -.01 ? `${tname(d.tid)} would be over the salary cap.` : '',
  score: d => { const x = cmGame(d.slot), s = d.sc; return !x ? 'That game cannot be changed any more.' : !Array.isArray(s) || s.length !== 2 || !s.every(v => Number.isInteger(v) && cmNum(v, 0, 99)) ? 'Enter two scores from 0 to 99.' : L.phase === 'post' && s[0] === s[1] ? 'A playoff game needs a winner.' : (x.g.hs === undefined ? L.olres?.[d.slot]?.sc : [x.g.hs, x.g.as])?.join() === s.join() ? 'That is the score already.' : ''; },
  team: d => !cmTeam(d.tid) ? 'Pick a team.' : !omText(d.city, 16) ? 'The city cannot be empty.' : !omCol(d.c1) || !omCol(d.c2) ? 'Pick two colors.' : d.ab === undefined ? '' : rnLettersNo(d.tid, d.ab),
};
CM.do = {
  trade(d) {
    const { a, b } = d, x = [cmList(d.give), cmList(d.get)], n = [olNames(d.give), olNames(d.get)], sent = d.give.map(asset), got = d.get.map(asset);
    const extra = cmWith([a, b], () => { for (const [list, to] of [[sent, b], [got, a]]) for (const p of list) { p.fl = clockNow() + 12; if (isPick(p)) p.own = to; else cmSend(p, to); } });
    L.olog.unshift({ id: CM.id, y: L.phase === 'off' ? L.year + 1 : L.year, w: weekLabel(), a, b, x: n, u: 0, f: 1 }); if (L.olog.length > 120) L.olog.length = 120; return `Forced a trade: ${tname(a)} ${does(a, 'send')} ${x[0]} to ${tname(b)} for ${x[1]}.${extra}`;
  },
  move(d) {
    const p = cmMan(d.p), from = p.tid, to = d.to; let x = '';
    const extra = cmWith([from, to], () => { if (to < 0) release(p); else if (from < 0) { const ask = olAs(to, () => askFor(p, to)); signTo(p, to, olPrice(p, to, ask.yrs), ask.yrs); x = `: ${foYears(ask.yrs)}, ${money(p.con.sal)} a year`; } else cmSend(p, to); });
    return (to < 0 ? `Released ${cmWho(p)} from ${tname(from)}.` : from < 0 ? `Signed ${cmWho(p)} to ${tname(to)}${x}.` : `Moved ${cmWho(p)} from ${tname(from)} to ${tname(to)}.`) + extra;
  },
  rate(d) {
    const p = cmMan(d.p), was = raw(p), o = cmBase(p), po = cmPot(p), extra = cmWith([p.tid], () => {
      for (const k in WEIGHT[p.pos]) { p.att[k] = d.att[k]; if (ABS_ATTR[k] && p.athCap) p.athCap[k] = Math.max(p.athCap[k] || 0, p.att[k]); } p.pot = clamp(Math.max(d.pot, raw(p)), .5, 5); if (p.r0 !== undefined) p.r0 += raw(p) - was;
    }), n = cmBase(p), pn = cmPot(p), side = p.tid < 0 ? 'free agent' : tname(p.tid);
    return `Changed the ratings of ${cmWho(p)}, ${side}: ${n === o ? `still ${o} overall` : `${o} to ${n} overall`}${pn === po ? '' : `, potential ${po} to ${pn}`}.${extra}`;
  },
  deal(d) { const p = cmMan(d.p), was = `${money(p.con.sal)} a year, ${foYears(p.con.yrs)}`, extra = cmWith([p.tid], () => { p.con = { sal: Math.round(d.sal * 10) / 10, yrs: d.yrs }; p.neg = null; delete p.leave; }); return `Changed the contract of ${cmWho(p)}, ${tname(p.tid)}: from ${was} to ${money(p.con.sal)} a year, ${foYears(d.yrs)}.${extra}`; },
  heal(d) { const p = cmMan(d.p), n = p.inj.n, extra = cmWith([p.tid], () => { p.inj = null; delete p.ir; delete p.irg; delete p.irn; delete p.sore; delete p.lag; p.cond = 100; }); return `Healed ${cmWho(p)}, ${p.tid < 0 ? 'free agent' : tname(p.tid)}. He had a ${n}.${extra}`; },
  cap(d) { const was = cmExtra(d.tid), say = v => v ? `${v > 0 ? '+' : '−'}${money(Math.abs(v))}` : 'none'; cmGive(d.tid, d.v); return `Changed the extra cap room of ${tname(d.tid)} for the ${thisYear()} season: ${say(was)} to ${say(cmExtra(d.tid))}. ${capRoom(d.tid) < 0 ? 'They are still over the cap.' : `They now have ${money(capRoom(d.tid))} to spend.`}`; },
  score(d) {
    const { g, w } = cmGame(d.slot), [h, a] = d.sc, wk = L.phase === 'post' ? ROUND[L.round] : 'Week ' + w;
    if (g.hs === undefined) { const r = L.olres?.[d.slot], tot = () => ({ n: 0, p: 0, r: 0, sk: 0, to: 0 }); (L.olres ||= {})[d.slot] = { h: g.h, a: g.a, tot: [tot(), tot()], box: {}, ...r, sc: [h, a], q: 4, line: [cmLine(h), cmLine(a)] }; return `Set the score of a ${wk} game: ${cmScore(g, d.sc)}.${r ? ` It was ${cmScore(g, r.sc)}.` : ''}`; }
    const was = cmScore(g, [g.hs, g.as]), i = L.sched[w].indexOf(g); cmBook(g, -1); g.hs = h; g.as = a; g.ot = false; cmBook(g, 1); cmStreak(g.h); cmStreak(g.a); if (L.polish?.lines) delete L.polish.lines[`${w}:${i}`];
    return `Changed a ${wk} result: ${cmScore(g, d.sc)}. It was ${was}.`;
  },
  team(d) { const t = T(d.tid), was = tname(t), c = omText(d.city, 16); t.city = c; t.name = omText(d.name, 14) || c; t.c1 = omCol(d.c1); t.c2 = omCol(d.c2); t.cmn = 1; if (d.ab) rnLetters(t, d.ab); return was === tname(t) ? `Changed the colors or letters of ${was}.` : `Renamed ${was}. The team is now called ${tname(t)}.`; },
};
function cmMove(m) {
  const g = m.get, d = g.do; if (!L.cm || !d || typeof d !== 'object' || !Object.hasOwn(CM.no, d.k)) return false; CM.id = m.id;
  return olKeeping(L.teams.map(t => t.id), () => {
    try { if (CM.no[d.k](d)) return false; const x = CM.do[d.k](d); NEED.key = ''; (L.clog ||= []).unshift({ id: m.id, k: d.k, at: +g.at || 0, by: omText(g.by, 30), y: L.year, w: weekLabel(), x }); if (L.clog.length > CM.LOG) L.clog.length = CM.LOG; news('Commissioner: ' + x, { big: d.k === 'trade' ? 1 : 0 }); return true; }
    catch (e) { console.warn('Commissioner move', d.k, e.message); return false; }
  });
}
{ const old = olGm; olGm = m => m.get?.t === 'boss' ? cmMove(m) : old(m); }
{ const old = olMake; olMake = function (...a) { const r = old(...a); L.cm = 1; return r; }; }
// ---- a league from an older version ----
// Nobody waits for a sim: whoever opens the league first in this version puts one "up" move in it (league_up). Every device replays it at the same place
// among the other moves, so what was done before it still counts by the old rules, and older versions are told to reload.
const ol37 = () => !!(L.over && L.tv >= 4 && L.olmg && L.cm), olOld = () => !(ol37() && L.irl && L.rt >= 312 && L.tv >= 15 && L.scap && L.pv >= 2);
{ const old = olGm; olGm = m => { if (m.get?.t !== 'up') return old(m); const ir = m.get.v >= 308 && !(L.irl && L.rt), tv = m.get.v >= 320 ? 15 : m.get.v >= 319 ? 14 : m.get.v >= 318 ? 13 : m.get.v >= 317 ? 12 : m.get.v >= 316 ? 11 : m.get.v >= 315 ? 10 : m.get.v >= 314 ? 9 : m.get.v >= 313 ? 8 : m.get.v >= 312 ? 7 : m.get.v >= 310 ? 6 : m.get.v >= 309 ? 5 : 0, set = m.get.v >= 311 ? 312 : m.get.v >= 310 ? 311 : m.get.v >= 309 ? 310 : 0, pay = tv > (L.tv || 0), rt = set > (L.rt || 0); if (ol37() && !ir && !pay && !rt) return false; if (ir) { L.irl = 1; L.rt = 308; } if (rt) L.rt = set; NEED.key = ''; if (ol37()) { if (ir || rt) nfl306Rerate(); if (pay) L.tv = tv; NEED.key = ''; return true; } L.over = 1; L.tv = Math.max(L.tv || 0, 4); nfl306Rerate(); L.olmg = 1; L.cm = 1; if (pay) L.tv = tv; NEED.key = ''; olTidy(); return true; }; }
// 4.4.0 added commissioner moves that builds before 4.10.0 do not know, so every league is raised to it once, even one whose rules are current.
const olBehind = () => { const b = String(OL.info?.meta?.build || '0').split('.').map(Number); return b[0] < 4 || b[0] === 4 && !(b[1] >= 10); };
{ const old = OL.pull; OL.pull = async function (...a) {
  const out = await old.apply(this, a), id = this.id; if (!this.open() || !(olOld() || olBehind()) || this.upAt?.id === id && Date.now() - this.upAt.at < 60000) return out; this.upAt = { id, at: Date.now() };
  try { for (let n = 0; n < 4 && this.open() && this.id === id && (olOld() || olBehind()); n++) { const r = await this.rpc('league_up', { p_id: id, p_rev: this.info.rev, p_move: this.last }), d = await old.call(this); out.rev ||= d.rev; out.moves += d.moves || 0; out.any ||= d.any; if (r?.ok === false && !r.stale) break; } }
  catch (e) { console.warn('League update', e.message); } return out;
}; }
{ const old = olSim; olSim = async function (...a) { L.cm = 1; return old(...a); }; }
// A renamed team has its new name in the lists of leagues as well.
{ const old = olMeta; olMeta = () => { const m = old(), mv = { ...m.mv }; for (const t of L.teams) if (t.cmn) mv[t.id] = [t.city, t.name, t.ab, t.c1, t.c2]; return Object.keys(mv).length ? { ...m, mv } : m; }; }
{ const old = olWhy; olWhy = e => ({ commish_limit: 'You have made a lot of changes since the last sim. Sim a week first.', commish_off: 'The commissioner tools are not switched on yet.' })[e.message] || old(e); }
// Everybody else hears about it while the league is open.
{ const old = OL.tell; OL.tell = function (d) { const top = L.clog?.[0], key = this.id + ':' + (top?.id || 0), was = CM.last; CM.last = key; const t = old.call(this, d); return !t && top && was?.startsWith(this.id + ':') && was !== key && !this.info.boss ? 'Commissioner: ' + top.x : t; }; }

// What a change would do, tried on a copy: { no } or { x: the line for the log }.
function cmTry(d) {
  const no = CM.no[d.k](d); if (no) return { no }; const was = L, id = NEXT_ID, text = olPack(); let x;
  try { L = JSON.parse(text).L; NEED.key = ''; const m = { id: OL.last + 1, a: OL.tid, b: 0, kind: 'gm', give: [], get: { t: 'boss', by: '', at: 0, do: d } }; if (olDice(m.id, () => olAs(L.nobody, () => cmMove(m)))) x = L.clog[0].x; } finally { L = was; NEXT_ID = id; NEED.key = ''; }
  return x ? { x } : { no: 'That does not work.' };
}

// ==== the pages ====
OT_TABS.boss = { n: 'Commissioner', go: 'cmgo', get home() { return OL.info?.boss ? 'home' : 'log'; }, get nav() { return OL.info?.boss ? [['', [['home', 'Overview']]], ['Tools', [['trade', 'Force a trade'], ['men', 'Players'], ['games', 'Scores'], ['teams', 'Teams'], ['cpu', 'Computer control']]], ['What was done', [['log', 'Log']]]] : [['', [['log', 'Log']]]]; } };
OL_TABS.push(['boss', 'Commissioner']); OH_ORDER.splice(OH_ORDER.indexOf('set'), 0, 'boss'); OH_MORE.push('boss'); OC_ICON.boss = 'crown';
const cmUI = () => olUI().cm ||= { a: OL.tid, b: (OL.tid + 1) % 32, give: [], get: [], side: 'give', pos: 'All', q: '', team: 'all', mpos: 'All', mq: '' }, cmReady = () => L.cm ? '' : 'The league is being brought up to date. Try again in a moment.', cmName = tid => `${esc(tname(tid))}${OL.who(tid) ? ` <i class="ol-who">${ohName(tid)}</i>` : ''}`;
const cmPage = (sec, t, o) => otPage({ tab: 'boss', sec, t, ...o, body: o.body });
const cmOpts = (sel, more = []) => { const p = OL.people(), o = (v, n) => `<option value="${v}" ${String(v) === String(sel) ? 'selected' : ''}>${n}</option>`, g = (l, a) => a.length ? `<optgroup label="${l}">${a.map(i => o(i, esc(tname(i)) + (OL.who(i) ? ', ' + ohName(i) : ''))).join('')}</optgroup>` : '', ids = L.teams.map(t => t.id); return more.map(([v, n]) => o(v, n)).join('') + g('People', ids.filter(i => p.has(i))) + g('Computer teams', ids.filter(i => !p.has(i))); };
const CM_KIND = { trade: 'Trade', move: 'Roster', rate: 'Ratings', deal: 'Contract', heal: 'Injury', cap: 'Cap room', score: 'Score', team: 'Team' };
const cmLogRow = e => `<div class="cmlog"><u class="fotag">${CM_KIND[e.k] || ''}</u><div><p>${esc(e.x)}</p><small>${esc(e.by)}, ${e.y} ${esc(e.w.toLowerCase())}${e.at ? `, ${esc(new Date(e.at).toLocaleString([], { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' }))}` : ''}</small></div></div>`;
const cmPlayers = () => { const u = cmUI(), q = u.mq.trim().toLowerCase(); return Object.values(L.pl).filter(p => cmMan(p.id) && (u.team === 'all' || p.tid === +u.team) && (u.mpos === 'All' || p.pos === u.mpos) && (!q || full(p).toLowerCase().includes(q))).sort((a, b) => raw(b) - raw(a)).slice(0, 60); };
const cmMenList = () => { const a = cmPlayers(); return a.length ? foList(a.map(p => oeRow(p, { a: 'cmman|' + p.id, note: `${p.tid < 0 ? 'Free agent' : esc(T(p.tid).name)}, age ${p.age}`, tag: p.inj ? outT(p) : '', tagc: 'fored', ...(p.con ? {} : { val: '', sub: '' }) }))) : foNone('Nobody matches.'); };
function cmDeal() { const u = cmUI(); if (u.a === u.b) u.b = (u.a + 1) % 32; u.give = u.give.filter(id => olHas(id, u.a)); u.get = u.get.filter(id => olHas(id, u.b)); return u; }
function cmTradeList() {
  const u = cmDeal(), us = u.side === 'give', tid = us ? u.a : u.b, has = new Set(u[u.side]), q = u.q.trim().toLowerCase(), a = u.pos === 'Picks' ? [] : roster(tid).filter(p => olHas(p.id, tid) && (u.pos === 'All' || p.pos === u.pos) && (!q || full(p).toLowerCase().includes(q))).sort(olByPos), ks = q || !['All', 'Picks'].includes(u.pos) ? [] : olPicks(tid);
  return (ks.length ? `<div class="fopicks fotop">${ks.map(k => foPick(k, 'cmadd|' + k.id, { sel: has.has(k.id) })).join('')}</div>` : '') + (a.length ? foList(a.map(p => foRow(p, { a: 'cmadd|' + p.id, sel: has.has(p.id), note: `Age ${p.age}`, tag: has.has(p.id) ? 'Picked' : p.inj ? outT(p) : '', tagc: has.has(p.id) ? '' : 'fored' }))) : ks.length ? '' : foNone('Nobody here.'));
}
// A game of this week that has been played or started, and is not in the standings yet, can be taken back and played again (league_redo).
const cmPlayed = (g, s) => g.hs === undefined && !!(L.olres?.[s] || OL.info.games?.some(x => x.slot === s && x.status !== 'open'));
const CB = {
  home() {
    const a = L.clog || [];
    return cmPage('home', 'Commissioner', { sub: 'Change anything in the league', body: `<p class="oewarn cmwarn">What you do here counts for the whole league right away and cannot be undone. You see a warning before every change, and everybody can read it in the log.</p>`
      + foAlso([['cmgo|trade', 'Force a trade', 'Any two teams, at any time of the year. Nobody has to agree.'], ['cmgo|men', 'Players', 'Ratings, contracts, injuries. Move, sign or release anybody.'], ['cmgo|games', 'Scores', 'Set this week’s scores, or correct one from earlier this season.'], ['cmgo|teams', 'Teams', 'The salary cap, cap room, names and colors.'], ['cmgo|cpu', 'Computer control', 'Let the computer run somebody’s team this week, so the other manager can play.'], ['cmgo|market', 'Trades and signings', 'Freeze trades or signings, or keep trades open past the deadline.'], ['cmgo|note', 'Announcement', 'A message on everybody’s home page.'], ['cmhealall|-1', 'Heal everybody', 'Every injury and suspension in the league ends.']])
      + foBox('Latest changes', a.length ? a.slice(0, 6).map(cmLogRow).join('') : foNone('You have not changed anything yet.'), foBtn('cmgo|log', 'Whole log')) });
  },
  trade() {
    const u = cmDeal(), n = u.give.length + u.get.length, side = (k, tid, id, h) => `<section class="foside cmside ${u.side === k ? 'on' : ''}" style="--tc:${T(tid).c1}"><header>${helmet(T(tid), 52)}<span class="fon"><small>${h}</small><select id="${id}" aria-label="${h}">${cmOpts(tid)}</select></span></header>${u[k].map(x => { const p = asset(x); return isPick(p) ? `<button class="forow" data-a="cmdrop|${k}|${x}"><span class="fon"><b>${esc(pickName(p))} pick</b></span><i class="fox">✕</i></button>` : foRow(p, { a: `cmdrop|${k}|${x}`, end: '<i class="fox">✕</i>' }); }).join('') || foNone('Nothing yet.')}${foBtn('cmside|' + k, u.side === k ? 'Choosing from this team' : 'Choose from this team', u.side === k ? 'foon' : '')}</section>`;
    return cmPage('trade', 'Force a trade', { key: 'cmtrade', sub: 'Both teams have to take it. The deadline and the roster limit do not count', foot: [n ? btn('cmclear', 'Clear') : '', btn('cmtrade', 'Force this trade', 'go')], body: `<div class="fosides">${side('give', u.a, 'cm-a', 'This team sends')}${side('get', u.b, 'cm-b', 'And gets from')}</div><div class="cmtools">${foPos('x', u.pos, ['Picks']).replace(/data-a="sub\|x\|/g, 'data-a="cmpos|')}<input id="cmq" class="cmin" type="search" placeholder="Search ${esc(T(u.side === 'give' ? u.a : u.b).name)}" aria-label="Search by name" value="${esc(u.q)}"></div><div id="cmlist">${cmTradeList()}</div>` });
  },
  men() { const u = cmUI(); return cmPage('men', 'Players', { key: 'cmmen' + u.team + u.mpos, sub: 'Press a player to change him', tools: `<select id="cm-team" aria-label="Team">${cmOpts(u.team, [['all', 'Every team'], ['-1', 'Free agents']])}</select>` + foPos('x', u.mpos).replace(/data-a="sub\|x\|/g, 'data-a="cmmpos|') + `<input id="cmmq" class="cmin" type="search" placeholder="Search by name" aria-label="Search by name" value="${esc(u.mq)}">`, body: `<div id="cmmen">${cmMenList()}</div>` }); },
  games() {
    const u = cmUI(), now = L.phase === 'pre' ? 1 : L.week, po = L.phase === 'post', w = po ? 0 : clamp(u.week || now, 1, now), a = cmGames(w).filter(g => cmGame(cmSlot(g, w)));
    const row = g => { const s = cmSlot(g, w), r = g.hs === undefined ? L.olres?.[s]?.sc : [g.hs, g.as], one = (t, v, o) => `<span class="${r && v > o ? 'won' : ''}">${helmet(T(t), 28)}<b>${cmName(t)}</b><strong>${r ? v : ''}</strong></span>`; return `<button class="cmgame" data-a="cmscore|${s}">${one(g.a, r?.[1], r?.[0])}${one(g.h, r?.[0], r?.[1])}<small>${g.hs !== undefined ? 'Final' : r ? 'Counts when you sim' : 'Not played yet'}</small></button>`; }, cell = g => { const s = cmSlot(g, w); return cmPlayed(g, s) ? `<div class="cmcell">${row(g)}<button class="fob" data-a="cmredo|${s}">Redo game</button></div>` : row(g); };
    return cmPage('games', 'Scores', { key: 'cmgames' + w, sub: L.phase === 'off' ? 'There are no games in the offseason' : po ? ROUND[L.round] : w === now ? `Week ${w}, this week` : 'Week ' + w, tools: po || L.phase === 'off' || now < 2 ? '' : `<div class="cmweek"><button class="fob" data-a="cmweek|${w - 1}" ${w < 2 ? 'disabled' : ''}>Week before</button><button class="fob" data-a="cmweek|${w + 1}" ${w >= now ? 'disabled' : ''}>Week after</button></div>`, body: a.length ? `<div class="cmgames">${a.map(cell).join('')}</div>${foNote('A score you set has no player stats. Correcting an old score changes the standings and keeps the stats of the players.')}` : foNone('Nothing to change here.') });
  },
  teams: () => cmPage('teams', 'Teams', { sub: 'Press a team to change its cap room, name or colors', body: `<div class="cmcap"><span><b>Salary cap</b><small>The same for every team</small></span><strong>${money(CAP)}</strong>${foBtn('cmscap', 'Change')}</div>` + foList(oeTeams().map(i => { const t = T(i), r = capRoom(i), x = cmExtra(i); return `<button class="forow" data-a="cmteam|${i}">${helmet(t, 38)}<span class="fon"><b>${cmName(i)}</b><small>${x ? `${x > 0 ? '+' : '−'}${money(Math.abs(x))} from you this season` : recStr(t)}</small></span><strong class="${r < 0 ? 'badc' : ''}">${money(Math.abs(r))}<small>${r < 0 ? 'over the cap' : 'cap room'}</small></strong></button>`; })) }),
  log: () => cmPage('log', 'Commissioner log', { sub: 'Everything the commissioner changed, newest first', body: (L.clog || []).map(cmLogRow).join('') || foNone('The commissioner has not changed anything in this league.') }),
};
olBodies.boss = () => (OL.info.boss && CB[olUI().cs] || (OL.info.boss ? CB.home : CB.log))();
{ const old = olPage; olPage = function () { return olUI().page === 'boss' ? olBodies.boss() : old(); }; }

// ==== the cards ====
// The commissioner sets what a man is, without his form of the moment (hotPts in data.js).
const cmBase = p => ovrOf(raw(p)), cmPot = p => ovrOf(Math.max(p.pot || 0, raw(p)));
const cmHead = p => `<div class="fodh" style="--tc:${p.tid >= 0 ? T(p.tid).c1 : 'var(--line)'}">${face(p)}<div><small>${foChip(p.pos, foSpot(p))} ${p.tid < 0 ? 'Free agent' : cmName(p.tid)}</small><h2>${esc(full(p))}</h2><small>Age ${p.age}${p.con ? `, ${money(p.con.sal)} a year, ${foYears(p.con.yrs)}` : ''}</small></div><b class="oebig" id="cmovr">${cmBase(p)}</b></div>`;
function cmManCard(p) {
  foDlg(cmHead(p) + foAlso([['cmrate|' + p.id, 'Ratings', `${cmBase(p)} overall, could reach ${cmPot(p)}`], p.con && p.tid >= 0 ? ['cmdeal|' + p.id, 'Contract', `${money(p.con.sal)}, ${foYears(p.con.yrs)}`] : null, ['cmto|' + p.id, p.tid < 0 ? 'Sign him to a team' : 'Move him to a team', p.tid < 0 ? 'For what he asks' : 'His contract goes with him'], p.tid >= 0 ? ['cmcut|' + p.id, 'Release him', 'His team pays nothing'] : null, !p.inj && p.tid >= 0 && L.phase !== 'off' ? ['cmhurt|' + p.id, 'Injure or suspend', 'Out for as many weeks as you say'] : null, p.rand ? null : ['cmedit|' + p.id, 'Name, age and number', 'Change who he is'], p.inj ? ['cmheal|' + p.id, 'Heal him', `${foCaps(p.inj.n)}, ${outW(p)}`] : null]), [btn('close', 'Back')]);
}
// The same shift for every ability until the overall is what was asked for.
function cmFit(p, att, goal) { const at = d => Object.fromEntries(Object.keys(WEIGHT[p.pos]).map(k => [k, clamp(att[k] + d, 1, 10)])), r = d => raw({ ...p, att: { ...p.att, ...at(d) } }), want = rawAt(goal); let a = -9, b = 9; for (let i = 0; i < 40; i++) { const m = (a + b) / 2; if (r(m) < want) a = m; else b = m; } const x = at(b); for (const k in x) x[k] = Math.round(x[k] * 1000) / 1000; return x; }
const cmOvr = (p, att) => ovrOf(raw({ ...p, att: { ...p.att, ...att } }));
SLIDE.cmr = (v, k) => {
  const d = CM.d, p = P(d.p), set = (n, v, t) => { const e = document.querySelector(`[data-sl="cmr|${n}"]`); if (e) { e.value = v; e.parentNode.querySelector('strong').textContent = t; } };
  if (k === 'ovr') { d.att = cmFit(p, d.base, v); for (const x in d.att) set(x, d.att[x], d.att[x].toFixed(1)); } else if (k === 'pot') d.pot = v; else { d.att[k] = v; d.base = { ...d.att }; }
  const o = cmOvr(p, d.att); if (k !== 'ovr') set('ovr', o, o); if (d.pot < o) { d.pot = o; if (k !== 'pot') set('pot', o, o); } const e = document.getElementById('cmovr'); if (e) e.textContent = o; return k === 'ovr' ? o : k === 'pot' ? d.pot : v.toFixed(1);
};
SLIDE.cmc = (v, k) => { CM.d[k] = v; return k === 'yrs' ? foYears(v) : money(v); }; SLIDE.cmx = v => { CM.d.v = v; const e = document.getElementById('cmroom'); if (e) e.textContent = money(capRoom(CM.d.tid) + v - cmExtra(CM.d.tid)); return `${v > 0 ? '+' : v < 0 ? '−' : ''}${money(Math.abs(v))}`; };
const cmOk = () => { const no = !OL.open() || OL.busy || !OL.info.boss ? '-' : cmReady(); if (no && no !== '-') nope(no); return !no; };
// The warning. Nothing is sent before "Yes, do it".
function cmAsk(d) {
  if (!cmOk()) return; const r = cmTry(d); if (r.no) return nope(r.no); CM.ask = d; const ts = new Set(d.k === 'trade' ? [d.a, d.b] : d.k === 'score' ? d.slot.split('-').slice(2).map(Number) : ['scap', 'healall', 'note', 'market'].includes(d.k) ? d.tid >= 0 ? [d.tid] : [] : d.k === 'cap' || d.k === 'team' ? [d.tid] : [P(d.p).tid, d.to ?? -1]), men = [...ts].filter(t => t >= 0 && OL.who(t) && t !== OL.tid).map(t => OL.who(t).name);
  foDlg(`<h2>Are you sure?</h2><p>The log will say:</p><blockquote class="cmsay">${esc(r.x)}</blockquote>${men.length ? `<p>${esc(andList(men))} ${men.length > 1 ? 'get' : 'gets'} no say in this.</p>` : ''}<p class="oewarn">This counts for everybody right away and cannot be undone. It goes in the log with your name, where the whole league can read it.</p>`, [btn('close', 'Cancel'), btn('cmyes', 'Yes, do it', 'go')]);
}
const cmGo = (cs, x) => { if (OL.busy || !OL.open()) return; Object.assign(cmUI(), x); Object.assign(olUI(), { page: 'boss', cs }); closeModal(); olDraw(1); };
{ const old = ACT.oltab; ACT.oltab = function (k) { if (k === 'boss' && OL.open() && !OL.busy) olUI().cs = OL.info.boss ? 'home' : 'log'; old.call(this, k); }; }
Object.assign(ACT, {
  cmgo(k) { cmGo(k); }, cmpos(k) { cmUI().pos = k; olDraw(); }, cmmpos(k) { cmGo('men', { mpos: k }); }, cmweek(w) { cmGo('games', { week: +w }); },
  cmside(k) { Object.assign(cmUI(), { side: k, q: '' }); olDraw(); }, cmclear() { Object.assign(cmUI(), { give: [], get: [] }); olDraw(); }, cmdrop(k, id) { const u = cmUI(); u[k] = u[k].filter(x => String(x) !== id); olDraw(); },
  cmadd(id) { const u = cmDeal(), v = id[0] === 'k' ? id : +id, a = u[u.side]; if (a.includes(v)) a.splice(a.indexOf(v), 1); else if (a.length >= 12) return nope('Twelve is the most for one side.'); else a.push(v); olDraw(); },
  cmtrade() { const u = cmDeal(); cmAsk({ k: 'trade', a: u.a, b: u.b, give: [...u.give], get: [...u.get] }); },
  cmman(id) { const p = cmMan(+id); if (p && !OL.busy && OL.info.boss) cmManCard(p); }, cmheal(id) { cmAsk({ k: 'heal', p: +id }); }, cmcut(id) { cmAsk({ k: 'move', p: +id, to: -1 }); },
  cmrate(id) {
    const p = cmMan(+id); if (!p || !cmOk()) return; const att = Object.fromEntries(Object.keys(WEIGHT[p.pos]).map(k => [k, p.att[k] ?? 4])); CM.d = { p: p.id, att, base: { ...att }, pot: cmPot(p), pot0: cmPot(p) };
    foDlg(cmHead(p) + `<div class="cxsls cmsls">${slideRow('cmr|ovr', '<b>Overall</b>', cmBase(p), 60, 99, 1)}${slideRow('cmr|pot', '<b>Could reach</b>', cmPot(p), 60, 99, 1)}</div><h3>Abilities</h3><div class="cxsls">${Object.keys(att).map(k => slideRow('cmr|' + k, ATTR[k], att[k], 1, 10, .1, v => v.toFixed(1))).join('')}</div>${foNote('Overall moves every ability at once. You can also set each one.')}`, [btn('cmman|' + p.id, 'Back'), btn('cmrateok', 'Continue', 'go')]);
  },
  cmrateok() { const d = CM.d, p = d && cmMan(d.p); if (!p) return closeModal(); cmAsk({ k: 'rate', p: d.p, att: d.att, pot: d.pot === d.pot0 ? clamp(p.pot, .5, 5) : clamp(Math.round(rawAt(d.pot) * 1000) / 1000, .5, 5) }); },
  cmdeal(id) { const p = cmMan(+id); if (!p?.con || !cmOk()) return; CM.d = { p: p.id, sal: p.con.sal, yrs: clamp(p.con.yrs, 1, CM.YRS) }; foDlg(cmHead(p) + `<div class="cxsls cmsls">${slideRow('cmc|sal', 'Pay a year', CM.d.sal, 0, CM.PAY, .1, money)}${slideRow('cmc|yrs', 'Length', CM.d.yrs, 1, CM.YRS, 1, foYears)}</div>${foNote(`On the market he would cost about ${money(market(p))} a year.`)}`, [btn('cmman|' + p.id, 'Back'), btn('cmdealok', 'Continue', 'go')]); },
  cmdealok() { const d = CM.d; cmAsk({ k: 'deal', p: d.p, sal: d.sal, yrs: d.yrs }); },
  cmto(id) { const p = cmMan(+id); if (!p || !cmOk()) return; foDlg(`<h2>${p.tid < 0 ? 'Sign' : 'Move'} ${esc(full(p))}</h2><p>Which team gets him?</p><div class="cmteams">${oeTeams().filter(i => i !== p.tid).map(i => `<button data-a="cmtogo|${p.id}|${i}" style="--tc:${T(i).c1}">${helmet(T(i), 34)}<b>${esc(T(i).name)}</b></button>`).join('')}</div>`, [btn('cmman|' + p.id, 'Back')]); }, cmtogo(id, t) { cmAsk({ k: 'move', p: +id, to: +t }); },
  cmscore(slot) { const x = cmGame(slot); if (!x || !cmOk()) return; const g = x.g, r = g.hs === undefined ? L.olres?.[slot]?.sc : [g.hs, g.as], f = (t, id, v) => `<label class="cmpts">${helmet(T(t), 64)}<b>${esc(tname(t))}</b><input id="${id}" type="number" inputmode="numeric" min="0" max="99" value="${v ?? ''}"></label>`; CM.d = { slot }; foDlg(`<h2>${r ? 'Change' : 'Set'} the score</h2><div class="cmvs">${f(g.a, 'cm-as', r?.[1])}${f(g.h, 'cm-hs', r?.[0])}</div>`, [btn('close', 'Back'), btn('cmscoreok', 'Continue', 'go')]); },
  cmredo(slot) { const x = cmGame(slot); if (!x || !cmPlayed(x.g, slot) || !cmOk()) return; CM.d = { slot }; foDlg(`<h2>Redo this game?</h2><p>${esc(tname(x.g.a))} at ${esc(tname(x.g.h))}</p><p class="oewarn">The score, stats and injuries from it are removed and it can be played again. This does not go in the commissioner log.</p>`, [btn('close', 'Cancel'), btn('cmredook', 'Yes, redo it', 'go')]); },
  async cmredook() {
    const slot = CM.d?.slot; closeModal(); if (!slot || !cmOk()) return;
    const r = await OL.act('Removing the game…', () => OL.rpc('league_redo', { p_id: OL.id, p_slot: slot, p_rev: OL.info.rev, p_move: OL.last }).catch(e => { throw /does not exist|schema cache|Could not find/i.test(e.message) ? Error('commish_off') : e; }));
    if (r) { if (OL.open()) olDraw(); toast('Done. The game can be played again.'); }
  },
  cmscoreok() { const v = id => { const s = $(id)?.value.trim(); return s ? +s : NaN; }; cmAsk({ k: 'score', slot: CM.d.slot, sc: [v('#cm-hs'), v('#cm-as')] }); },
  cmteam(i) { const t = T(+i); if (!t || !cmOk()) return; CM.d = { tid: +i, v: cmExtra(+i) }; const c = x => omCol(x) || '#ffffff'; foDlg(`<div class="fodh" style="--tc:${t.c1}">${helmet(t, 76)}<div><small>${OL.who(t.id) ? ohName(t.id) : 'Computer team'}</small><h2>${esc(tname(t))}</h2></div></div><h3>Cap room for ${thisYear()}</h3><div class="cxsls cmsls">${slideRow('cmx|v', 'Extra room', CM.d.v, -CM.ROOM, CM.ROOM, 1, v => SLIDE.cmx(v))}</div><p class="oesay">Left to spend: <b id="cmroom">${money(capRoom(t.id))}</b></p><div class="cmend">${foBtn('cmcapok', 'Change cap room', 'fogo')}</div><h3>Name and colors</h3><div class="cmname"><label>City<input id="cm-city" type="text" maxlength="16" value="${esc(t.city)}"></label><label>Name<input id="cm-name" type="text" maxlength="14" value="${solo(t) ? '' : esc(t.name)}"></label><label>Letters on the scoreboard<input id="cm-ab" type="text" maxlength="3" value="${esc(t.ab)}"></label><label>Main color<input id="cm-c1" type="color" value="${c(t.c1)}"></label><label>Second color<input id="cm-c2" type="color" value="${c(t.c2)}"></label></div><div class="cmend">${foBtn('cmteamok', 'Change name and colors', 'fogo')}</div><h3>Health</h3><div class="cmend">${foBtn('cmhealall|' + i, 'Heal the whole team')}</div>`, [btn('close', 'Back')]); },
  cmcapok() { cmAsk({ k: 'cap', tid: CM.d.tid, v: CM.d.v }); }, cmteamok() { cmAsk({ k: 'team', tid: CM.d.tid, city: omText($('#cm-city').value, 16), name: omText($('#cm-name').value, 14), ab: rnAb($('#cm-ab').value), c1: $('#cm-c1').value, c2: $('#cm-c2').value }); },
  async cmyes() {
    const d = CM.ask; CM.ask = null; closeModal(); if (!d || !cmOk()) return;
    const r = await OL.act('Changing the league…', () => { const no = cmReady() || CM.no[d.k](d); if (no) { nope(no); return false; } return OL.rpc('league_commish', { p_id: OL.id, p_do: d, p_rev: OL.info.rev, p_move: OL.last }).catch(e => { throw /does not exist|schema cache|Could not find/i.test(e.message) ? Error('commish_off') : e; }); });
    if (r) { if (d.k === 'trade') { Object.assign(cmUI(), { give: [], get: [] }); SND.play('trade'); } if (OL.open()) olDraw(); toast('Done. It is in the log.'); }
  },
});
document.addEventListener('input', e => { if (!OL.open()) return; if (e.target.id === 'cmq') { cmUI().q = e.target.value; $('#cmlist').innerHTML = cmTradeList(); } if (e.target.id === 'cmmq') { cmUI().mq = e.target.value; $('#cmmen').innerHTML = cmMenList(); } });
document.addEventListener('change', e => { if (!OL.open()) return; const v = e.target.value, id = e.target.id; if (id === 'cm-team') cmGo('men', { team: v }); if (id === 'cm-a' || id === 'cm-b') { const u = cmUI(), k = id === 'cm-a' ? 'a' : 'b', o = k === 'a' ? 'b' : 'a'; if (+v === u[o]) { u[o] = u[k]; [u.give, u.get] = [[], []]; } else u[k === 'a' ? 'give' : 'get'] = []; u[k] = +v; u.side = k === 'a' ? 'give' : 'get'; olDraw(); } });
