// The assistant: how much of each job you do yourself, all of it until you change it in Settings. The rules only, the screens
// are in simple.js. It works at three moments: after a week, before a game, and at each step of the offseason, and it follows
// the same rules as you. Each job is at one of three levels, kept in L.set: 0 you do it, 2 it asks you first, 1 it does it.
// Old saves had one switch for a few jobs at once: the last entry names the switch a job was part of.
const AUTO = [
  ['aLine', 'Lineup', 'Every starter in the spot that suits him best.', 'team'],
  ['aSplit', 'Carry split', 'Who runs the ball and how often. Backs you chose for a role keep it.', 'team'],
  ['aPrac', 'Practice', 'Easy weeks when they are tired, hard ones when they are fresh.', 'team', 'aLine'],
  ['aRes', 'Reserves', 'Swaps in a reserve when a starter is hurt or worse.', 'team'],
  ['aMent', 'Young players', 'Finds mentors and picks what each one works on.', 'team', 'aRes'],
  ['aCut', 'Cuts', 'Cuts down before games when you are over a limit.', 'team', 'aRes'],
  ['aCord', 'Coordinators', 'Hires and extends your coordinators.', 'people', 'aStaff'],
  ['aTrade', 'Finding trades', 'Looks for one good deal a month until the deadline.', 'moves'],
  ['aSign', 'Signings in season', 'Fills holes, and signs a clear upgrade when it can.', 'moves', 'aFA'],
  ['aFA', 'Free agency', 'Makes your offers each wave, and the final ones.', 'moves'],
  ['aDeal', 'Re-signing', 'New deals for starters whose contracts are up.', 'moves'],
  ['aExt', 'Early deals', 'Extends good young starters a year before their deals end.', 'moves', ''],
  ['aTag', 'Franchise tag', 'Keeps one star you could not re-sign.', 'moves', ''],
  ['aVis', 'Private visits', 'Meets the prospects who could be yours.', 'draft', 'aDraft'],
  ['aDraft', 'Draft picks', 'Takes the best man on your board, with your needs in mind.', 'draft'],
  ['aUd', 'Undrafted players', 'Calls the best of who is left.', 'draft', 'aDraft'],
];
const AUTO_GROUP = { team: 'Your team', people: 'People', moves: 'Trades and contracts', draft: 'Draft' }, AUTO_OF = Object.fromEntries(AUTO.map(a => [a[0], a]));
// How much you want to do, in one press: the jobs it does, and the jobs it asks about.
const AUTO_SMALL = ['aLine', 'aSplit', 'aPrac', 'aRes', 'aMent', 'aCut', 'aCord', 'aVis', 'aUd'], AUTO_MID = [...AUTO_SMALL, 'aMail', 'aSign'];
const AUTO_PLAN = [
  ['I do it all', 'You make every move.', () => 0], ['Help me out', 'It does the small jobs.', k => AUTO_SMALL.includes(k) ? 1 : 0],
  ['Big calls only', 'It asks you about trades, contracts and picks.', k => AUTO_MID.includes(k) ? 1 : 2], ['Ask me everything', 'You say yes or no to each move.', () => 2], ['Run it for me', 'The assistant handles roster moves; required decisions still come to you.', () => 1],
];
// What it may do. The first choice is how it works when you set nothing.
const AUTO_LIMIT = [
  ['lBig', 'Check with me first', 'Even for a job it does by itself.', [[0, 'Never'], [1, 'Huge moves', 'Players of 4 stars, 15M a year, first-round picks'], [2, 'Big moves', 'Players of 3.5 stars, 10M a year, first-round picks']]],
  ['lStyle', 'What it builds', 'How it weighs today against the future.', [[0, 'Fits the team'], [1, 'Win now'], [2, 'Future']]],
  ['lSal', 'Most it pays a player', 'A year, for anybody.', [[0, 'No limit'], [5, '5M'], [10, '10M'], [15, '15M'], [20, '20M']]],
  ['lYrs', 'Longest deal', '', [[0, 'No limit'], [1, '1 yr'], [2, '2 yrs'], [3, '3 yrs']]],
  ['lRoom', 'Cap room to leave', 'It stops spending there.', [[0, 'A little'], [10, '10M'], [20, '20M'], [30, '30M']]],
  ['lAge', 'Oldest player it adds', '', [[0, 'Any'], [32, '32'], [29, '29'], [26, '26']]],
  ['lStar', 'Players it never trades', 'Besides your quarterback, your captain and your keepers.', [[0, '4.25★ up'], [3.75, '3.75★ up'], [3.25, '3.25★ up'], [1, 'Everybody']]],
  ['lPick', 'Picks it can trade', '', [[0, 'Any'], [1, 'Not round 1'], [2, 'None']]],
  ['lTr', 'Trades it looks for', 'A season. Calls do not count.', [[0, 'No limit'], [1, '1'], [2, '2'], [4, '4']]],
];
const starT = p => raw(p).toFixed(1) + '★', yearsT = y => `${y} year${y > 1 ? 's' : ''}`, fullOf = id => { const p = P(id); return p ? full(p) : 'He'; };
// Every move it can make. ok: still possible. go: do it, true or what went wrong. id: how much of it counts as the same idea.
const DO = {
  line: { ok: () => true, go: () => { bestLineup(1); return true; } },
  split: { id: 0, ok: (v, id) => lineup(me()).RB.some(p => p.id === id), go: (v, id) => { const t = T(me()); t.rb = { ...t.rb, split: v, fresh: t.rb?.fresh ?? 1, main: id }; return true; } },
  prac: { ok: v => v !== (L.prac ?? 1), go: v => { L.prac = v; return true; } },
  swap: { ok: (o, i) => { const a = P(o), b = P(i); return !!a && !!b && inMe(a) && inMe(b) && !a.res && b.res && healthy(b) && a.pos === b.pos; }, go: (o, i) => { swapPlayers(P(o), P(i)); return true; } },
  act: { ok: id => { const p = P(id); return !!p && inMe(p) && p.res && activeN(me(), p.pos) < LIMIT[p.pos]; }, go: id => toggleReserve(P(id)) || true },
  ment: { ok: (m, p) => !!P(m) && !!P(p) && inMe(P(m)) && inMe(P(p)) && !P(p).ment && !pupilOf(P(m)) && pairs(P(m), P(p)), go: (m, p) => setMentor(P(m), P(p)) || true },
  foc: { ok: a => a.some(([id]) => P(id) && inMe(P(id)) && !P(id).foc), go: a => { for (const [id, k] of a) if (P(id) && inMe(P(id)) && !P(id).foc) P(id).foc = k; return true; } },
  cut: { big: id => [raw(P(id)), 0], ok: id => !!P(id) && inMe(P(id)) && !!rosterProblem(), go: id => { cutPlayer(P(id)); return true; } },
  ans: { ok: id => { const it = L.inbox.find(x => x.id === id); return !!it && !it.done; }, big: (id, i) => { const it = L.inbox.find(x => x.id === id); return it.k === 'call' && i === 0 ? tradeSize([...it.d.mine, ...it.d.theirs]) : [0, 0]; }, go: (id, i) => { answer(L.inbox.find(x => x.id === id), i); return true; } },
  hc: { big: () => [5, 0], ok: (i, ln) => !T(me()).coach && L.coaches[i]?.ln === ln && !coachWants(L.coaches[i]), go: i => { hireCoach(i); return true; } },
  xhc: { ok: ln => coach()?.ln === ln && coach().yrs <= 1 && !extendNo(coach()), go: () => { const c = coach(); c.yrs = 4; c.trust = clamp(c.trust + 10, 0, 100); return true; } },
  co: { ok: (k, i, ln) => !T(me())[k] && L.coords?.[k]?.[i]?.ln === ln, go: (k, i) => hireCoord(k, i) || true },
  xco: { ok: (k, ln) => T(me())[k]?.ln === ln && T(me())[k].yrs <= 1, go: k => { T(me())[k].yrs = 3; return true; } },
  trade: { big: (t, a, b) => tradeSize([...a, ...b]), ok: (t, a, b) => [...a, ...b].every(asset) && a.every(id => holds(id, me())) && b.every(id => holds(id, t)) && !tradeProblem(t, a, b) && tradeEval(t, a, b).ratio >= 1, go: (t, a, b) => { doTrade(t, a, b); return true; } },
  deal: { id: 1, big: (id, s) => [0, s], ok: id => { const p = P(id); return !!p && !p.ret && (inMe(p) ? p.con.yrs <= 1 : p.tid === -1 && canAdd(p)); }, go: (id, s, y) => { const r = negotiate(P(id), s, y); return r.ok || r.msg; } },
  tag: { big: id => [raw(P(id)), tagCost(P(id))], ok: id => { const p = P(id); return !!p && inMe(p) && p.con?.yrs === 0 && v21TagOpen() && !L.tagged && !tagTwice(p) && tagCost(p) <= capRoom(me()) + 1.5; }, go: id => { const p = P(id); tagPlayer(p); L.tagged = p.id; mor(p, -12); news(`${tname(me())} ${does(me(), 'use')} the franchise tag on ${full(p)}.`, { p: p.id }); return true; } },
  offer: { id: 1, big: (id, s) => [0, s], ok: (id, s) => { const p = P(id); return !!p && p.tid === -1 && canAdd(p) && !L.waveDone && offersTotal() + s <= capRoom(me()) + 1.5; }, go: (id, s, y) => { L.offers[id] = { sal: s, yrs: y }; return true; } },
  visit: { id: 0, ok: ids => L.scout > 0 && ids.some(id => P(id)?.tid === -2), go: ids => { for (const id of ids) if (P(id)?.tid === -2) scoutPlayer(P(id)); return true; } },
  pick: { ok: id => onClock()?.own === me() && P(id)?.tid === -2, go: id => { draftPick(P(id), onClock()); return true; } },
  udfa: { ok: id => L.stage === 'udfa' && P(id)?.tid === -2 && canAdd(P(id)) && capRoom(me()) > 1, go: id => { const r = callUdfa(P(id)); return r.ok ? true : r.x; } },
};
const holds = (id, tid) => { const a = asset(id); return !!a && (isPick(a) ? a.own === tid : a.tid === tid); }, moveKey = (f, a) => f + '|' + JSON.stringify(DO[f].id === undefined ? a : a.slice(0, DO[f].id));
const tradeSize = ids => { const a = ids.map(asset).filter(Boolean); return [Math.max(0, ...a.map(x => isPick(x) ? x.r === 1 ? 5 : 0 : raw(x))), 0]; }; // the best man in it, a first-round pick counts as a star
const Auto = {
  rec: null, force: 0, lvl: k => L.auto || ['aStaff','aMail','aCall'].includes(k) ? 0 : L.set[k] ?? L.set[AUTO_OF[k]?.[4]] ?? 0, on: k => Auto.lvl(k) === 1, ask: k => Auto.lvl(k) === 2,
  count: () => AUTO.filter(a => Auto.on(a[0])).length, asks: () => AUTO.filter(a => Auto.ask(a[0])).length, lim: k => L.set[k] || 0,
  plan: () => AUTO_PLAN.findIndex(p => AUTO.every(a => Auto.lvl(a[0]) === p[2](a[0]))),
  set(k, v) { for (const a of AUTO) L.set[a[0]] = this.lvl(a[0]); L.set[k] = v; this.fresh([k]); },
  say(k, x) { L.alog = [{ k, x, y: L.year, w: weekLabel() }, ...(L.alog || [])].slice(0, 40); },
  // ---- moves: done, or kept as an idea for you to say yes or no to ----
  big(f, a) { const n = this.lim('lBig'); if (!n || this.force || !DO[f].big) return false; const [s, m] = DO[f].big(...a); return s >= (n > 1 ? 3.5 : 4) || m >= (n > 1 ? 10 : 15); },
  no: (f, a) => { const c = L.sugNo?.[moveKey(f, a)]; return c !== undefined && clockNow() - c < 4; }, // you said no in the last four weeks
  mv(k, f, a, idea, did, why = '') {
    const ask = this.rec || this.big(f, a); if (ask && this.no(f, a)) return false;
    if (ask && !this.rec) { if (!(L.sug || []).some(x => moveKey(x.f, x.a) === moveKey(f, a))) L.sug = [...(L.sug || []), { k, f, a, x: idea, d: did, s: why }]; return false; }
    const r = DO[f].go(...a); if (this.rec) { if (r === true || f === 'udfa') this.rec.push({ k, f, a, x: idea, d: did, s: why }); return r === true; }
    if (r === true) this.say(k, did); return r === true;
  },
  // Works a job out on a copy of the league, keeps the moves as ideas and changes nothing else.
  propose(k) {
    if (L.phase === 'off' && AUTO_OF[k][3] === 'team' && k !== 'aCut') return; // the team is set once the season is near
    if (['aTrade', 'aExt'].includes(k) && clockNow() - (L['t' + k] ?? -9) < 4 && this.ideas().some(x => x.k === k)) return; const real = L, id = NEXT_ID; let out = [], at;
    this.rec = []; try { L = JSON.parse(JSON.stringify(L)); this[k](); out = this.rec; at = L['t' + k]; } catch (e) { console.warn('Assistant:', k, e); } finally { L = real; NEXT_ID = id; NEED.key = ''; this.rec = null; }
    if (at !== undefined) L['t' + k] = at; L.sug = [...(L.sug || []).filter(x => x.k !== k), ...out.slice(0, 8)];
  },
  can(x) { try { return !!AUTO_OF[x.k] && !L.auto && !!DO[x.f].ok(...x.a); } catch (e) { return false; } },
  ideas() { return (L.sug || []).filter(x => this.can(x)); },
  fresh(ks) { L.sug = (L.sug || []).filter(x => !ks.includes(x.k)); for (const k of ks) if (this.ask(k)) this.propose(k); },
  yes(x) { L.sug = L.sug.filter(y => y !== x); if (!this.can(x)) return 'That is no longer possible.'; let r; try { r = DO[x.f].go(...x.a); } catch (e) { console.warn('Assistant:', x.k, e); r = 'That did not work.'; } if (r === true) this.say(x.k, x.d); return r === true ? '' : r || 'That did not work.'; },
  nope(x) { L.sug = L.sug.filter(y => y !== x); const c = clockNow(); L.sugNo = Object.fromEntries(Object.entries(L.sugNo || {}).filter(([, v]) => c - v < 4)); L.sugNo[moveKey(x.f, x.a)] = c; },
  // only: just the thing that is waiting, nothing extra. A job that fails leaves things to you. It never stops the week.
  job(k, only) { try { this[k](only); } catch (e) { console.warn('Assistant:', k, e); if (typeof Safe !== 'undefined') Safe.note(e); } },
  ORDER: ['aCord', 'aTrade', 'aDeal', 'aExt', 'aFA', 'aSign', 'aVis', 'aDraft', 'aUd', 'aRes', 'aMent', 'aLine', 'aSplit', 'aPrac'],
  run(ks = this.ORDER) { for (const k of ks) if (this.on(k)) this.job(k); }, // what it does by itself
  think() { const slow = ['aTrade', 'aExt']; L.sug = this.ideas().filter(x => slow.includes(x.k)); this.run(); for (const k of [...this.ORDER, 'aTag', 'aCut']) if (this.ask(k)) this.propose(k); }, // and what it asks about
  busy() { return !L.auto && AUTO.some(a => this.lvl(a[0])); },
  ready() { this.run(['aSign', 'aRes', 'aLine', 'aSplit']); if (this.on('aCut')) this.job('aCut'); }, // right before a game
  // ---- trying something out ----
  lean() { return [null, 1, -1][this.lim('lStyle')] ?? leanOf(me()); },
  // What the team is worth to you: how good it is, what its players and picks would fetch, and how people feel.
  worth() { const c = coach(), n = this.lean(); return teamRate(me()) * (n > 0 ? 190 : n > -1 ? 130 : 90) + nowVal(myAssets(me())) + (avg(roster(me()), p => p.morale) + L.rep + (c ? c.trust * .4 : 0)) * .8; },
  // Does it on a copy of the league, says how much better things got, and puts the real league back.
  test(f, text = JSON.stringify(L)) { const real = L, id = NEXT_ID; try { L = JSON.parse(text); const a = this.worth(), r = f(); return r === false ? -1e9 : this.worth() - a; } catch (e) { return -1e9; } finally { L = real; NEXT_ID = id; NEED.key = ''; } },
  // ---- team ----
  aLine() { const n = this.test(() => bestLineup(1) > 0) > -1e8; if (n) this.mv('aLine', 'line', [], 'Put every starter in his best spot', 'Put every starter in his best spot.', 'Somebody plays out of position or out of order'); },
  aPrac() {
    if (L.phase !== 'reg' && L.phase !== 'post') return; const a = roster(me()).filter(p => !p.res && healthy(p)), e = a.length ? avg(a, p => p.cond) : 100, now = L.prac ?? 1;
    const v = e < 74 ? 0 : e > 93 && L.phase === 'reg' ? 2 : now === 0 && e < 80 ? 0 : now === 2 && e > 88 && L.phase === 'reg' ? 2 : 1; if (v !== now) this.mv('aPrac', 'prac', [v], `${PRAC[v][0]} practice this week`, `Set practice to ${PRAC[v][0].toLowerCase()}.`, `Average energy is ${Math.round(e)}%`); // holds on a little, so it does not change every week
  },
  aSplit() {
    const a = lineup(me()).RB.filter(p => !p.rand).sort((x, y) => raw(y) - raw(x)), t = T(me()); if (a.length < 2) return; const keep = P(t.rb?.main), m = a.includes(keep) && raw(keep) > raw(a[0]) - .1 ? keep : a[0], o = a.find(p => p !== m);
    const v = clamp(Math.round((65 + (raw(m) - raw(o)) * 15 - (m.cond < 70 ? 10 : 0) + (L.phase === 'post' ? 5 : 0)) / 5) * 5, 50, 85), was = t.rb?.split ?? 65; if (t.rb?.main === m.id && Math.abs(was - v) < 6) return;
    this.mv('aSplit', 'split', [v, m.id], `Give ${full(m)} ${v}% of the carries`, `${nm(m)} now gets ${v}% of the carries.`, `${starT(m)} against ${starT(o)} for ${nm(o)}${m.cond < 70 ? ', and he is tired' : ''}`);
  },
  aRes() {
    const r = () => roster(me()), skip = new Set(); for (let i = 0; i < 12; i++) { const c = callUps().find(c => !skip.has(c.in.id) && !promiseFor(c.out.id, 'start')); if (!c) break; skip.add(c.in.id); this.mv('aRes', 'swap', [c.out.id, c.in.id], `Start ${full(c.in)} for ${full(c.out)}`, `${full(c.in)} steps in for ${full(c.out)}.`, c.hurt ? `${nm(c.out)} is out` : `${starT(c.in)} against ${starT(c.out)}`); }
    for (const p of r().filter(p => p.res && healthy(p)).sort((a, b) => raw(b) - raw(a))) if (activeN(me(), p.pos) < LIMIT[p.pos]) this.mv('aRes', 'act', [p.id], `Activate ${full(p)}`, `${full(p)} is active.`, `A ${p.pos} spot is open`);
  },
  aMent() {
    const r = roster(me()); for (const p of r.filter(p => canLearn(p) && !p.ment)) { const m = r.filter(m => pairs(m, p) && !pupilOf(m)).sort((a, b) => teachRate(b, p) - teachRate(a, p))[0]; if (m) this.mv('aMent', 'ment', [m.id, p.id], `${full(m)} mentors ${full(p)}`, `${full(m)} now mentors ${full(p)}.`, `${m.pos}, ${starT(m)}`); }
    const a = r.filter(p => canGrow(p) && p.foc === undefined).map(p => { const w = WEIGHT[p.pos]; return [p.id, Object.keys(w).filter(k => !PHYS[k] && p.att[k] < 9 && w[k] >= .15).sort((a, b) => w[b] * (12 - p.att[b]) - w[a] * (12 - p.att[a]))[0]]; }).filter(x => x[1]); if (!a.length) return;
    const one = ([id, k]) => `${nm(P(id))} on ${ATTR[k].toLowerCase()}`; this.mv('aMent', 'foc', [a], a.length > 1 ? `Give ${a.length} young players something to work on` : `Have ${one(a[0])}`.replace(' on ', ' work on '), `Training: ${a.map(one).join(', ')}.`, a.length > 1 ? a.slice(0, 3).map(one).join(', ') + (a.length > 3 ? ' and more' : '') : 'He grows faster in what matters most');
  },
  // Gets the roster under the limits, giving up as little as it can. Keepers, the captain, men promised a spot and men just signed go last.
  aCut() {
    if (L.phase === 'off' && !['udfa','roster'].includes(L.stage)) return; const tried = new Set(), keep = p => (p.pot - 1) * (p.age < 26 ? 1 : .3) + raw(p) * .7 - (p.con ? p.con.sal / 9 : 0), safe = p => p.hold || p.cap === L.year || L.promises.some(x => x.p === p.id) || (p.sg && p.sy === thisYear());
    for (let i = 0; i < 25 && rosterProblem(); i++) {
      const all = roster(me()).filter(p => !tried.has(p.id)), res = all.filter(p => p.res), full5 = roster(me()).filter(p => p.res).length > MAX_RESERVE, pick1 = a => full5 ? a.filter(p => p.res).sort((a, b) => keep(a) - keep(b))[0] : this.cheapest(a), p = pick1(all.filter(p => !safe(p))) || pick1(all.filter(p => !p.hold)) || pick1(all); if (!p) break; tried.add(p.id);
      this.mv('aCut', 'cut', [p.id], `Cut ${full(p)} (${spotOf(p)})`, `Cut ${full(p)} (${spotOf(p)}).`, `${starT(p)}, ${money(p.con?.sal || 0)}. ${full5 ? 'Your reserve is too full' : 'You are over the cap'}`);
    }
  },
  cheapest(a) { // the man whose salary is missed least
    const r = roster(me()), need = Math.max(.1, -capRoom(me())); let best = null, low = 1e9; for (const p of a) {
      const b = r.filter(x => x !== p && x.pos === p.pos && healthy(x)).map(raw).sort((x, y) => y - x), next = b[LIMIT[p.pos] - 1], saves = p.con.sal - (p.res || !healthy(p) || next !== undefined ? 0 : RANDOM_COST); if (saves < .05) continue;
      const v = (Math.max(1, playerValue(p) + 25) + (p.res ? 0 : Math.max(0, raw(p) - (next ?? 1)) * 9 * POSW[p.pos])) / Math.min(saves, need); if (v < low) { low = v; best = p; }
    } return best;
  },
  // ---- people ----
  aMail() {
    for (const it of pendingStories().filter(x => x.k !== 'call')) {
      let i = 0; if (it.k !== 'goal' && storyLive(it)) { const s = JSON.stringify(L), v = it.o.map((_, i) => avg([0, 1, 2], () => this.test(() => { const r = answer(L.inbox.find(x => x.id === it.id), i); return typeof r === 'object' ? false : 1; }, s))); i = v.indexOf(Math.max(...v)); }
      const w = it.o[i][0].replace(/[.]$/, ''); this.mv('aMail', 'ans', [it.id, i], `${it.t}: ${w}`, `${it.t}: ${w}.`, 'The best answer for the team');
    }
  },
  aStaff() {
    if (L.phase !== 'off' || L.stage !== 'coach') return; const t = T(me()), c = t.coach, sc = x => x.off + x.def + x.dev * (this.lean() < 0 ? 1.5 : 1) + x.mot;
    if (!c) { const a = L.coaches.map((x, i) => [i, sc(x), x]).filter(x => !coachWants(x[2])).sort((x, y) => y[1] - x[1])[0]; if (a) this.mv('aStaff', 'hc', [a[0], a[2].ln], `Hire ${a[2].fn} ${a[2].ln} as head coach`, `Hired ${a[2].fn} ${a[2].ln} as head coach.`, `Offense ${Math.round(a[2].off)}, defense ${Math.round(a[2].def)}, teaching ${Math.round(a[2].dev)}`); }
    else if (c.yrs <= 1 && !extendNo(c)) { const best = Math.max(0, ...L.coaches.filter(x => !coachWants(x)).map(sc)); if (winPct(t) >= .5 || sc(c) >= best) this.mv('aStaff', 'xhc', [c.ln], `Extend coach ${c.ln}`, `Extended coach ${c.ln}.`, winPct(t) >= .5 ? 'He wins, and his deal is ending' : 'Nobody better is free'); }
  },
  aCord() {
    const t = T(me()), hire = L.phase === 'off' && L.stage === 'coach'; for (const k of ['oc', 'dc']) {
      const x = t[k], free = (L.coords?.[k] || []).map((y, i) => [i, y.sk, y]).filter(y => !coordWants(y[2])).sort((x, y) => y[1] - x[1])[0], n = COORD[k].n.toLowerCase();
      if (x) { if (hire && x.yrs <= 1 && (x.sk >= 6 || !free || x.sk >= free[2].sk)) this.mv('aCord', 'xco', [k, x.ln], `Extend ${x.fn} ${x.ln}, ${n}`, `Extended ${x.fn} ${x.ln}.`, 'His deal is ending'); continue; }
      if (coordOpen(k) && free) this.mv('aCord', 'co', [k, free[0], free[2].ln], `Hire ${free[2].fn} ${free[2].ln} as ${n}`, `Hired ${free[2].fn} ${free[2].ln} as ${n}.`, `Skill ${Math.round(free[2].sk)} of 10`);
    }
  },
  // ---- trades ----
  // Not for sale: keepers, the best quarterback, the captain, stars, men promised a spot, anyone who only just came, and picks you hold on to.
  hands(ids) {
    const star = this.lim('lStar') || 4.25, pk = this.lim('lPick'), qb = roster(me()).filter(p => p.pos === 'QB').sort((a, b) => raw(b) - raw(a))[0];
    return ids.map(asset).some(a => a && (isPick(a) ? pk > 1 || (pk && a.r === 1) : a.hold || raw(a) >= star || a === qb || a.cap === L.year || L.promises.some(x => x.p === a.id)) || (a?.fl || 0) > clockNow());
  },
  old(ids) { const n = this.lim('lAge'), s = this.lim('lSal'); return ids.map(asset).some(a => a && !isPick(a) && ((n && a.age > n) || (s && (a.con?.sal || 0) > s))); }, // who you do not want added
  gain(tid, mine, theirs) { return tradeProblem(tid, mine, theirs) || this.hands(mine) || this.old(theirs) ? -1e9 : this.test(() => { doTrade(tid, mine, theirs); if (rosterProblem()) return false; }); },
  aCall() {
    for (const it of pendingStories().filter(x => x.k === 'call')) {
      const d = it.d, v = [...d.mine, ...d.theirs].every(asset) ? this.gain(d.tid, d.mine, d.theirs) : -1e9, w = () => `${short(d.mine.map(asset))} to ${tname(d.tid)} for ${short(d.theirs.map(asset))}`;
      if (v > 3) { const x = w(); this.mv('aCall', 'ans', [it.id, 0], `Take the trade: ${x}`, `Traded ${x}.`, 'It makes the team better'); } else this.mv('aCall', 'ans', [it.id, it.o.length - 1], `Turn down ${tname(d.tid)}`, `Turned down ${tname(d.tid)}.`, v < -1e8 ? 'They want somebody you keep, or it does not fit' : 'You would give up too much');
    }
  },
  aTrade() {
    const max = this.lim('lTr'), n = L.autoN?.y === L.year ? L.autoN.n : 0; if (tradeClosed() || !['pre', 'reg'].includes(L.phase) || clockNow() - (L.taTrade ?? -9) < 4 || (max && n >= max)) return; L.taTrade = clockNow(); const deals = [];
    const see = (tid, mine, theirs) => { if (this.no('trade', [tid, mine, theirs])) return; const v = this.gain(tid, mine, theirs); if (v > 6) deals.push({ v, a: [tid, mine, theirs] }); };
    if (this.lean() < 0) for (const p of roster(me()).filter(p => p.age >= DECLINE[p.pos] - 2 && raw(p) >= 2.8 && !this.hands([p.id])).sort((a, b) => playerValue(b) - playerValue(a)).slice(0, 2)) for (const o of findOffers([p.id], 'Picks').slice(0, 2)) see(o.tid, o.mine, o.theirs); // an older man for picks
    for (const x of needsBoard().filter(x => x.pos !== 'K').slice(0, 2)) for (const { p, give } of targetsAt(x.pos).filter(x => x.give).slice(0, 5)) see(p.tid, [give], [p.id]);
    const b = deals.sort((x, y) => y.v - x.v)[0]; if (!b) return; const [tid, mine, theirs] = b.a, w = `${short(mine.map(asset))} to ${tname(tid)} for ${short(theirs.map(asset))}`, q = asset(theirs[0]);
    if (this.mv('aTrade', 'trade', b.a, `Trade ${w}`, `Traded ${w}.`, isPick(q) ? 'He is getting older, and picks help you later' : `${spotOf(q)}, ${starT(q)}, a spot you need`)) L.autoN = { y: L.year, n: n + 1 };
  },
  // ---- contracts and free agents ----
  room(least) { return capRoom(me()) - rookieBill(me()) - Math.max(least, this.lim('lRoom')); }, // what it may still spend
  fits(p, s) { const m = this.lim('lSal'), n = this.lim('lAge'); return !(m && s > m) && !(n && !inMe(p) && p.age > n); }, len(y) { return Math.min(y, this.lim('lYrs') || 9); },
  aDeal() {
    if (L.phase !== 'off' || L.stage !== 'resign') return; const up = roster(me()).filter(p => p.con?.yrs === 0 && !p.ret && !grudge(p)).sort((a, b) => (b.hold ? 99 : 0) + playerValue(b) - (a.hold ? 99 : 0) - playerValue(a));
    for (const p of up) {
      const better = roster(me()).filter(x => x !== p && x.pos === p.pos && x.con?.yrs > 0 && raw(x) > raw(p)).length; if (!p.hold && (raw(p) < 2 || (better >= LIMIT[p.pos] && !(p.age < 26 && p.pot > raw(p) + .6)))) continue;
      const n = talks(p), y = this.len(n.ask.yrs), s = priceFor(n.ask, y); if (n.pat <= 0 || s > Math.max(2.5, market(p) * (p.hold ? 1.4 : 1.2)) || !this.fits(p, s) || s > this.room(4)) continue; this.mv('aDeal', 'deal', [p.id, s, y], `Re-sign ${full(p)} (${spotOf(p)}): ${yearsT(y)}, ${money(s)}`, `Re-signed ${full(p)}: ${yearsT(y)}, ${money(s)}.`, `${starT(p)}, ${p.age} years old, worth ${money(market(p))}`);
    }
  },
  aExt() { // one a month: a good man still getting better costs less now than when his deal ends
    if (!['pre', 'reg'].includes(L.phase) || clockNow() - (L.taExt ?? -9) < 4) return; L.taExt = clockNow();
    for (const p of roster(me()).filter(p => p.con?.yrs === 1 && !p.ret && !p.res && p.pos !== 'K' && p.age <= DECLINE[p.pos] - 3 && raw(p) >= 3 && !justSigned(p)).sort((a, b) => playerValue(b) - playerValue(a))) {
      const n = talks(p), y = this.len(n.ask.yrs), s = priceFor(n.ask, y); if (y < 2 || n.pat <= 0 || s > market(p) * 1.15 || !this.fits(p, s) || s - p.con.sal > this.room(6)) continue; if (this.mv('aExt', 'deal', [p.id, s, y], `Extend ${full(p)} (${spotOf(p)}): ${yearsT(y)}, ${money(s)}`, `Extended ${full(p)}: ${yearsT(y)}, ${money(s)}.`, `${starT(p)}, ${p.age} years old, in his last year`)) break;
    }
  },
  aTag() {
    if (L.phase !== 'off' || !v21TagOpen() || L.tagged) return; const p = roster(me()).filter(p => p.con?.yrs === 0 && !p.ret && !tagTwice(p) && (raw(p) >= 3.75 || p.hold) && market(p) > 5).sort((a, b) => playerValue(b) - playerValue(a))[0]; if (!p) return;
    const s = tagCost(p); if (s <= market(p) * 1.35 && this.fits(p, s) && s <= this.room(4)) this.mv('aTag', 'tag', [p.id], `Tag ${full(p)} (${spotOf(p)}) for ${money(s)}`, `Used the franchise tag on ${full(p)} for ${money(s)}.`, `${starT(p)}, one more year, and he will not like it`);
  },
  aFA() { if (L.phase === 'off' && /^fa/.test(L.stage)) { if (!L.waveDone) this.bid(+L.stage[2]); } },
  aSign(only) {
    if (L.phase === 'off') return; let more = !only; for (const pos of POS) {
      const a = roster(me()).filter(p => p.pos === pos), act = a.filter(p => !p.res && healthy(p)).sort((x, y) => raw(x) - raw(y)), back = a.some(p => p.res && healthy(p)), hurt = a.find(p => !p.res && !healthy(p)), soon = L.phase !== 'post' && (hurt?.inj?.w <= 2 || hurt?.susp <= 2), hole = act.length < LIMIT[pos] && !back && !soon;
      if (!hole && (!more || !act.length || act.length < LIMIT[pos])) continue; const low = hole ? 1.5 : raw(act[0]) + .6, len = p => p.age <= 25 && raw(p) >= 2.5 ? this.len(2) : 1;
      const p = faPool().find(p => { if (p.pos !== pos || !healthy(p) || grudge(p) || raw(p) < low || !canAdd(p) || this.no('deal', [p.id])) return false; const n = talks(p), s = priceFor(n.ask, len(p)); return n.pat > 0 && this.fits(p, s) && s <= (hole ? capRoom(me()) + 1 - this.lim('lRoom') : this.room(6)); }); if (!p) continue;
      const y = len(p), s = priceFor(talks(p).ask, y); if (!this.mv('aSign', 'deal', [p.id, s, y], `Sign ${full(p)} (${pos}): ${yearsT(y)}, ${money(s)}`, `Signed ${full(p)} (${pos}) for ${money(s)}.`, hole ? `Nobody healthy starts at ${pos}` : `${starT(p)} against ${starT(act[0])} for ${nm(act[0])}`)) continue;
      if (!hole) more = 0; const out = hole ? hurt : act[0]; if (p.res && out && !out.res && !promiseFor(out.id, 'start')) swapPlayers(out, p);
    }
  },
  // Who you would start next year, worst first out: what a new man has to beat. An offer you made counts for its spot.
  spots() { const h = {}; for (const pos of POS) { h[pos] = roster(me()).filter(p => p.pos === pos && p.con?.yrs > 0).map(raw).sort((a, b) => b - a).slice(0, LIMIT[pos]); while (h[pos].length < LIMIT[pos]) h[pos].push(1); } return h; },
  good(p, s, low) { return ((raw(p) - low) + (this.lean() < 0 && p.age <= 25 ? Math.max(0, p.pot - raw(p)) * .4 : 0)) * POSW[p.pos] * 12 - s * .6; },
  // One offer for each spot that could be better, best use of the money first.
  bid(w) {
    const have = this.spots(), tried = new Set(); for (const id in L.offers) { const p = P(id); if (p) have[p.pos].pop(); }
    const c = faPool().filter(p => waveOf(p) <= w && healthy(p) && !grudge(p) && !L.offers[p.id]).map(p => { const a = askFor(p, me()), y = this.len(a.yrs); return { p, y, s: Math.min(MAX_SAL[p.pos], Math.round(priceFor(a, y) * (1 + .04 * Math.min(3, p.bids?.length || 0)) * 10) / 10) }; }).filter(x => this.fits(x.p, x.s)), v = x => { const h = have[x.p.pos]; return h.length ? this.good(x.p, x.s, h.at(-1)) : -1; };
    for (let i = 0; i < 20; i++) {
      const x = c.filter(x => !tried.has(x.p.id) && x.s <= this.room(6) - offersTotal() && canAdd(x.p) && raw(x.p) > (have[x.p.pos].at(-1) ?? 9) + .3).sort((a, b) => v(b) - v(a))[0]; if (!x || v(x) <= 0) break; tried.add(x.p.id); const low = have[x.p.pos].at(-1);
      if (this.mv('aFA', 'offer', [x.p.id, x.s, x.y], `Offer ${full(x.p)} (${x.p.pos}) ${money(x.s)} for ${yearsT(x.y)}`, `Offered ${full(x.p)} (${x.p.pos}) ${money(x.s)} for ${yearsT(x.y)}.`, `${starT(x.p)}, ${low > 1 ? `better than the ${low.toFixed(1)}★ you have` : 'and the spot is open'}`)) have[x.p.pos].pop();
    }
  },
  last() { // the last word when a rival is close: up to 8% more, if he is still worth it and it still fits
    for (let n = 0; L.final?.length && n < 30; n++) { const f = L.final[0], p = P(f.p), low = this.spots()[p.pos].at(-1), s = Math.min(MAX_SAL[p.pos], Math.round(f.sal * 10.8) / 10); this.say('aFA', finalOffer(0, this.good(p, s, low) > 0 && raw(p) > low + .3 && this.fits(p, s) && s <= this.room(2) ? s : 0, f.yrs)); }
  },
  // ---- draft ----
  // Your board, not the league's: what your scouts know, what you need, and less trust in a man they hardly know.
  rank(p, r) { return boardVal(p) + needAt(me(), p.pos) - p.fog * .15 - this.lean() * .1 * (gradeRange(p)[1] - stars(p)) - (p.pos === 'K' ? r < 3 ? 9 : r < 4 ? 1.2 : 0 : 0); },
  aVis() {
    if (L.phase !== 'off' || L.stage !== 'draft' || onClock()?.own !== me() || L.scout <= 0) return; const left = L.draft.list.slice(L.draft.i, L.draft.n).filter(id => L.picks.find(k => k.id === id)?.own === me()).length, n = Math.ceil(L.scout / Math.max(1, left));
    const a = prospects().filter(p => p.fog >= .15).sort((a, b) => this.rank(b, onClock().r) + b.fog * .3 - this.rank(a, onClock().r) - a.fog * .3).slice(0, n); if (a.length) this.mv('aVis', 'visit', [a.map(p => p.id)], `Visit ${andList(a.map(full))}`, `Visited ${andList(a.map(full))}.`, `${L.scout} visit${L.scout > 1 ? 's' : ''} left for ${left} pick${left > 1 ? 's' : ''}`);
  },
  aDraft() {
    if (L.phase !== 'off' || L.stage !== 'draft') return; for (let i = 0; i < 40; i++) {
      draftToMe(); const k = onClock(); if (!k || k.own !== me()) break; if (this.on('aVis') && !this.rec) this.aVis(); const a = prospects().filter(p => !this.rec || !this.no('pick', [p.id])).sort((x, y) => this.rank(y, k.r) - this.rank(x, k.r)), p = a[0]; if (!p) break; const g = gradeRange(p);
      this.mv('aDraft', 'pick', [p.id], `Draft ${full(p)} (${spotOf(p)})`, `Drafted ${full(p)} (${spotOf(p)}) in round ${k.r}.`, `Round ${k.r}. Could become ${g[0] === g[1] ? g[1] : `${g[0]} to ${g[1]}`}★${needAt(me(), p.pos) > .3 ? ', and you need one' : ''}`); if (this.rec) break;
    }
  },
  aUd() {
    if (L.phase !== 'off' || L.stage !== 'udfa') return; const tried = new Set(); for (let i = 0; i < 6 && roster(me()).length < ROSTER && capRoom(me()) > 1; i++) {
      const v = p => this.rank(p, 4) * (.6 + udfaOdds(p) * .4), p = prospects().filter(p => !tried.has(p.id) && canAdd(p) && (p.pos !== 'K' || needAt(me(), 'K') > .5) && !this.no('udfa', [p.id])).sort((a, b) => v(b) - v(a))[0]; if (!p) break; tried.add(p.id); this.mv('aUd', 'udfa', [p.id], `Call ${full(p)} (${spotOf(p)})`, `Signed ${full(p)} (${spotOf(p)}), undrafted.`, `${Math.round(udfaOdds(p) * 100)}% chance he says yes`);
    }
  },
  // ---- the offseason in one press ----
  STEP: { coach: ['aCord'], tag: ['aTag'], roster: ['aCut'], resign: ['aDeal'], fa1: ['aFA'], fa2: ['aFA'], fa3: ['aFA'], draft: ['aDraft'], udfa: ['aUd'] },
  canSkip() { return L.phase === 'off' && !!this.STEP[L.stage]?.every(k => this.on(k)) && !this.ideas().length; },
  skip() { return this.canSkip() ? nextStage() : ''; }, // stops at the first step that is still yours
};
{
  const week = finishWeek, step = nextStage;
  finishWeek = () => { week(); if (Auto.busy()) Auto.think(); };
  nextStage = () => {
    if (!Auto.busy()) return step(); Auto.run(); if (Auto.on('aTag')) Auto.job('aTag'); if (['udfa','roster'].includes(L.stage) && Auto.on('aCut')) Auto.job('aCut');
    let w = step(); if (L.waveDone && L.final?.length && Auto.on('aFA')) { Auto.job('aFA'); w = ''; } else if (!w) Auto.think(); return w;
  };
}
