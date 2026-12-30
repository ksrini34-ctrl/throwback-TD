// Online leagues: several people, one shared NFL season. The rules and the tables are in supabase/schema.sql.
//  - The league is one save. Only the commissioner's device simulates, and what it uploads becomes everybody's league.
//  - A trade is a small "move" on top of that save. Every device adds the moves in the same order, with the same dice, so all of
//    them end up with the same rosters. The next save already holds them.
//  - Whoever saves or trades names the version they were looking at. When something newer is there the service says no, the page
//    catches up and looks again.
// While a league is open, L is that league and these pages take the place of the game. It never touches the careers on this device.
// The computer sets lineups, handles injuries and runs the offseason for every team, except for people who do theirs themselves: see js/olgm.js.
// Games people play themselves are one more kind of move, a result for one game, which the simulation then uses: see js/live.js.
const OL = {
  HERE: 'td-online-league', POLL: 15000, making: 0,
  id: '', info: null, tid: 0, last: 0, busy: '', err: '',
  on: () => Cloud.on, open() { return !!(this.id && L?.online); },
  who(tid) { return this.info?.people.find(p => p.tid === tid); }, people() { return new Set(this.info?.people.map(p => p.tid)); },
  rest: () => new Promise(r => setTimeout(r, 0)), // lets the page draw between two weeks
  rpc(f, body = {}) { return Cloud.api('/rest/v1/rpc/' + f, { body }); },
};

// ==== the league itself ====
// Look at the league as one team, or as nobody in particular (L.nobody, a computer team), then go back.
const olAs = (tid, f) => { const was = L.me; L.me = tid; try { return f(); } finally { if (L) L.me = was; } };
// The same dice on every device, so that adding a move gives the same result everywhere.
function olDice(seed, f) {
  const was = Math.random; let a = Math.imul(seed + 1, 2654435761) >>> 0;
  Math.random = () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  try { return f(); } finally { Math.random = was; }
}
function olMake(real) { // a new league at the start of 2026, run by nobody yet
  const nw = UI.nw, mode = UI.modePick, step = UI.step; OL.making = 1; UI.modePick = null; UI.nw = { tid: 0, diff: 1, gd: 1, start: 1, real }; R23.seedReal = real;
  try { createLeague(0, 1, 1); } finally { OL.making = 0; R23.seedReal = false; UI.nw = nw; UI.modePick = mode; UI.step = step; }
  Object.assign(L, { online: 1, over: 1, auto: 1, mode: 'franchise', v: 200, build: R23.version, nobody: 0, olog: [], god: {}, goal: null }); L.opt = { ...L.opt, stories: 0, life: 0, real: 1 };
  L.news = []; news(`The ${L.year} season is here.`); olTidy(); return L;
}
// What only makes sense for one person's own franchise does not belong in a shared save.
function olTidy() {
  L.news = L.news.filter(n => !/\b(you|your|yours)\b| is healthy again|hits free agency\.$| (miss|misses|is in|are in) the playoffs\.$/i.test(n.x)); L.inbox = []; L.promises = []; L.soon = []; L.bets = []; L.offers = {}; L.tlog = []; L.legacy = []; L.jobs = []; L.night = null; L.goal = null; delete L.dyn; delete L.media21; delete L.live;
  for (const p of Object.values(L.pl)) if (p.nt || p.sg) p.nt = p.sg = 0;
}
const olPack = () => { const was = L.me; L.me = L.nobody; try { return JSON.stringify({ L, NEXT_ID }, trim); } finally { L.me = was; } };
const olMeta = () => ({ at: Date.now(), build: R23.version, names: L.names || TEAM_SET, real: L.realRoster ? 1 : 0, year: L.year, ph: L.phase, wk: L.week, round: L.round || 0, stage: L.stage || '', rec: L.teams.map(recStr), champ: L.phase === 'off' ? L.champ : -1, vs: olVs(), hand: L.phase === 'off' ? Object.keys(L.olhand || {}).filter(t => L.olhand[t] === L.year).map(Number) : [] });
// Who plays whom next, by team, for the note on the home screen. -1: no game.
function olVs() { const a = Array(32).fill(-1), w = L.phase === 'pre' ? L.sched?.[1] : L.phase === 'reg' ? L.sched?.[L.week] : L.phase === 'post' ? L.bracket : null; for (const g of w || []) if (g.hs === undefined && g.h !== g.a) { a[g.h] = g.a; a[g.a] = g.h; } return a; }

// ---- trades ----
const olHas = (id, tid) => { const x = asset(id); return !!x && !x.nflExtra && (isPick(x) ? x.own : x.tid) === tid && !(isPick(x) && usedPick(x)); };
const olName = id => { const x = asset(id); return !x ? 'a player no longer in the league' : isPick(x) ? pickName(x) + ' pick' : `${full(x)} (${spotOf(x)})`; };
const olNames = ids => ids.map(olName).join(', ') || 'nothing';
// Why a trade cannot happen: team a sends give and gets get from team b.
function olProblem(a, b, give, get) {
  if (a === b || !T(a) || !T(b)) return 'Choose another team.'; if (!give.length && !get.length) return 'Add players or picks.';
  if (!give.every(id => olHas(id, a)) || !get.every(id => olHas(id, b))) return 'Somebody in this trade is no longer on that team.';
  if (tradeClosed()) return 'The trade deadline has passed. Trades reopen after the season.';
  const A = give.map(asset).filter(x => !isPick(x)), B = get.map(asset).filter(x => !isPick(x));
  for (const [t, out, inn] of [[a, A, B], [b, B, A]]) {
    const r = afterTrade(t, out, inn), now = afterTrade(t, [], []); if (!L.over && r.extra > MAX_RESERVE && r.extra > now.extra) return `${tname(t)} would have too many players. The bench holds ${MAX_RESERVE}.`;
    if (r.cap > CAP + .01 && r.cap > now.cap) return `${tname(t)} would be ${money(r.cap - CAP)} over the salary cap.`;
  }
  return '';
}
const olAsk = (a, b, give, get) => olAs(a, () => withPicksPriced(() => tradeProblem(b, give, get) || (tradeEval(b, give, get).ratio >= .97 ? '' : 'They would not agree to that.')));
// ---- over the roster limit ----
// A trade may take a person's team over the limit (L.over: leagues simmed by version 3.5.0 or later, so that every device knows the rule).
// They choose who goes, on their roster page. Whoever is still over when their next game is simmed gets cut down by the
// computer, so nobody holds up the league.
const olKeeping = (tids, f) => { const add = L.over ? [...tids].filter(t => !ROSTER_KEEP.has(t)) : []; add.forEach(t => ROSTER_KEEP.add(t)); try { return f(); } finally { add.forEach(t => ROSTER_KEEP.delete(t)); } };
function olCutDown() { // right before the games: everybody with a game to play that has not been played already
  for (const g of olWeek()) if (g.hs === undefined && !L.olres?.[olSlot(g)]) for (const t of [g.h, g.a]) {
    if (!overBy(t)) continue; const was = roster(t).map(p => [p, p.con]); tidyTeam(t); const out = was.filter(([p]) => p.tid !== t);
    for (const [p, con] of out) if (con) ttRecordDead({ tid: t, con }); // it costs the same as doing it yourself
    if (out.length) news(`${tname(t)} ${does(t, 'are')} over the roster limit, so the computer releases ${andList(out.map(([p]) => `${full(p)} (${spotOf(p)})`))}.`, { big: 1 });
  }
}
// Add one move to the league. The checks run again here, so a move that makes no sense changes nothing, on every device alike.
function olApply(m) {
  return olDice(m.id, () => olAs(L.nobody, () => {
    const { a, b, give, get } = m; if (olProblem(a, b, give, get) || (m.kind === 'cpu' && olAsk(a, b, give, get))) return false;
    const x = [olNames(give), olNames(get)], sent = give.map(asset), got = get.map(asset), now = clockNow(), people = m.kind === 'user' ? [a, b] : [a];
    for (const [list, to] of [[sent, b], [got, a]]) for (const p of list) {
      if (people.includes(to)) p.fl = now + 12; else delete p.fl; // the computer pays nothing extra for somebody you only just traded for
      if (isPick(p)) { p.own = to; continue; } p.tid = p.lastTid = to; p.res = false; p.blk = false; p.neg = null; p.sold = now + 20; p.morale = clamp(p.morale + 10, 45, 85);
    }
    olKeeping(people, () => { for (const t of [a, b]) { tidyTeam(t); if (L.phase !== 'off') { fillHoles(t); tidyTeam(t); } if (T(t).ord) delete T(t).ord; } });
    NEED.key = ''; L.olog.unshift({ id: m.id, y: L.phase === 'off' ? L.year + 1 : L.year, w: weekLabel(), a, b, x, u: people.length > 1 ? 1 : 0 }); if (L.olog.length > 120) L.olog.length = 120;
    news(`Trade: ${tname(a)} ${does(a, 'send')} ${x[0]} to ${tname(b)} for ${x[1]}.`, { big: 1 }); return true;
  }));
}
// The computer never trades away or for anything on a person's team by itself.
{ const hold = f => function (...a) { if (!L?.online) return f(...a); for (const t of OL.people()) ONLINE_HOLD.add(t); try { return f(...a); } finally { ONLINE_HOLD.clear(); } }; sellerTrade = hold(sellerTrade); needTrade = hold(needTrade); }

// ---- the calendar ----
// One step: a week, a playoff round, or one stage of the offseason. The computer team that stands in for "me" changes every year.
let olMore = () => [], olBodies = {}; // pages other files add
let olBookPlayed = () => { }; // the games people played themselves, see js/live.js
function olStep() {
  if (L.phase === 'pre') { const p = OL.people(), a = L.teams.map(t => t.id).filter(t => !p.has(t)); L.me = L.nobody = a.length ? a[L.year % a.length] : 0; kickoffSeason(); }
  if (L.over && L.phase !== 'off') olCutDown(); return olKeeping(OL.people(), olStepOn);
}
function olStepOn() {
  olBookPlayed(); if (L.phase !== 'off') { const g = myGame(); if (g && g.hs === undefined) bookResult(g, simOut(newGame(g.h, g.a, { po: L.phase === 'post' }))); finishWeek(); return; }
  const s = L.stage; for (const c of ['oc', 'dc']) if (!T(me())[c]) T(me())[c] = makeCoord(c);
  for (let n = 0; n < 6 && L.phase === 'off' && L.stage === s; n++) { L.final = []; const no = nextStage(); if (no && !/^fa/.test(s)) throw Error(no); }
  if (L.phase === 'off' && L.stage === s) throw Error('The offseason is stuck at ' + s);
}
const OL_RUNS = {
  week: { n: () => L.phase === 'post' ? 'Sim ' + ROUND[L.round].toLowerCase() : 'Sim 1 week', stop: () => true, on: () => L.phase !== 'off' },
  four: { n: () => 'Sim 4 weeks', stop: n => n >= 4 || !['pre', 'reg'].includes(L.phase), on: () => L.phase === 'pre' || L.phase === 'reg' && L.week < 15 },
  deadline: { n: () => 'To the trade deadline', stop: () => L.phase !== 'reg' || L.week >= 12, on: () => L.phase === 'pre' || L.phase === 'reg' && L.week < 11 },
  playoffs: { n: () => 'To the playoffs', stop: () => L.phase !== 'reg', on: () => ['pre', 'reg'].includes(L.phase) },
  title: { n: () => 'Finish the playoffs', stop: () => L.phase === 'off', on: () => L.phase === 'post' && L.round < 3 },
  stage: { n: () => { const n = STAGES[STAGES.indexOf(L.stage) + 1]; return n ? 'Next: ' + STAGE_NAME[n].toLowerCase() : `Start ${L.year + 1}`; }, stop: () => true, on: () => L.phase === 'off' },
  draft: { n: () => 'To the draft', stop: () => L.phase !== 'off' || L.stage === 'draft', on: () => L.phase === 'off' && STAGES.indexOf(L.stage) < STAGES.indexOf('draft') - 1 },
  year: { n: () => `To the ${L.year + 1} season`, stop: () => L.phase !== 'off', on: () => L.phase === 'off' && L.stage !== STAGES.at(-1) },
};
async function olSim(k, tell = () => { }) { // changes L; nothing is shared until it is uploaded
  L.me = L.nobody; L.over = 1;
  for (let n = 1; n < 40; n++) { olStep(); tell(olWhen()); if (OL_RUNS[k].stop(n)) break; await OL.rest(); }
  olTidy(); L.build = R23.version;
}
const olWhen = (x = L) => { const ph = x.ph || x.phase; return x.year + ' · ' + (ph === 'pre' ? 'Preseason' : ph === 'reg' ? 'Week ' + (x.wk || x.week) : ph === 'post' ? ROUND[x.round || 0] : 'Offseason: ' + (STAGE_NAME[x.stage] || '').toLowerCase()); };

// ---- what a shared league does not have ----
const olSkip = f => function (...a) { if (!OL.making && !L?.online) return f(...a); };
permanentCoach = olSkip(permanentCoach); preseasonStories = olSkip(preseasonStories); weeklyStories = olSkip(weeklyStories); offseasonStories = olSkip(offseasonStories);
lifePlayoffs = olSkip(lifePlayoffs); lifeTitleGame = olSkip(lifeTitleGame); myMorale = olSkip(myMorale); // the team that stands in for "me" plays by the same rules as the rest
{ const old = pendingMoment; pendingMoment = function () { return L?.online ? '' : old(); }; }
{ const old = manualSaveButton; manualSaveButton = function () { return L?.online ? '' : old(); }; }

// ==== staying in step with the service ====
let olWhy = e => ({ league_gone: 'You are not in that league any more.', commish_only: 'Only the commissioner can do that.', league_limit: 'You can run three leagues at a time. Delete one first.', join_limit: 'You can be in ten leagues at a time. Leave one first.', bad_code: 'No league has that code. Check it with the commissioner.', no_owner: 'Nobody runs that team any more.', offer_limit: 'You have 20 open offers. Withdraw one first.', offer_gone: 'That offer is gone.', bad_trade: 'That trade is not allowed.', bad_gm: 'That is not possible right now.', bid_limit: 'You have 25 offers out. Withdraw one first.', move_limit: 'There have been a lot of trades since the last sim. Wait for the commissioner to sim a week.' })[e.message] || (/does not exist|schema cache/.test(e.message) ? 'Online leagues are not switched on yet.' : cldWhy(e));
Object.assign(OL, {
  // One thing at a time: a check for news waits while a trade or a sim is on its way.
  turn(f) { const run = (this.queue || Promise.resolve()).then(f, f); this.queue = run.catch(() => { }); return run; },
  // Get what is new and bring L up to date. Answers with what changed.
  async pull(id = this.id, fresh = false) {
    const had = !fresh && this.open() && this.id === id, d = await this.rpc('league_get', { p_id: id, p_rev: had ? this.info.rev : null, p_move: had ? this.last : 0 }); if (this.left === id) return {};
    if (!d || d.gone) throw Object.assign(Error('league_gone'), { gone: true });
    if (Cloud.tooNew({ meta: { build: d.meta?.build } })) throw Error('This league runs on a newer version of the game. Reload the page.');
    const was = had ? this.info : null, out = { rev: !had || d.rev !== was.rev, moves: 0 }; let raw = d.data; delete d.data;
    if (raw) { raw = await Cloud.unpack(raw); const x = JSON.parse(raw); if (!x?.L?.teams || x.L.teams.length !== 32) throw Error('This league could not be read.'); if (this.left === id) return {}; this.info = d; L = x.L; NEXT_ID = x.NEXT_ID; slot = ''; if (L.build !== R23.version) olDice(d.rev, () => olAs(L.nobody, updateLeague)); this.last = 0; }
    else if (!this.open()) return {};
    this.id = id; this.info = d; this.tid = d.people.find(p => p.you).tid; L.me = this.tid; this.at = Date.now(); this.err = '';
    for (const m of d.moves) if (m.id > this.last) { if (olApply(m)) out.moves++; this.last = m.id; }
    out.any = out.rev || out.moves || !was || JSON.stringify([was.people, was.trades, was.code, was.boss, was.games]) !== JSON.stringify([d.people, d.trades, d.code, d.boss, d.games]); out.was = was; return out;
  },
  // What just happened, in one line.
  tell(d) {
    if (!d.was || !d.any) return ''; const old = new Map(d.was.trades.map(t => [t.id, t])), now = this.info.trades, fresh = now.find(t => !t.mine && t.status === 'open' && !old.has(t.id)), done = now.find(t => t.mine && t.status !== 'open' && old.get(t.id)?.status === 'open');
    if (d.rev) return olWhen() + '.'; if (fresh) return `${this.who(fresh.a)?.name || tname(fresh.a)} sent you a trade offer.`; if (done?.status === 'accepted') return `${this.who(done.b)?.name || tname(done.b)} accepted your trade.`; if (done?.status === 'declined') return `${this.who(done.b)?.name || tname(done.b)} turned down your trade.`; return '';
  },
  async check() { // every few seconds while the league is on screen
    if (!this.open() || this.busy || document.hidden || !Cloud.signedIn()) return;
    try { const id = this.id, d = await this.turn(() => this.busy || this.id !== id ? {} : this.pull()); if (d.any && this.open()) { const t = this.tell(d); if (t) toast(t); olDraw(); } else if (this.err0 && this.open()) olDraw(); this.err0 = ''; }
    catch (e) { this.trouble(e); }
  },
  trouble(e) { if (e.gone) { this.close(); return nope(olWhy(e)); } const t = olWhy(e); if (t === this.err) return; this.err = this.err0 = t; if (this.open()) olDraw(); },
  close() { this.left = this.id; this.id = ''; this.info = null; this.busy = ''; this.err = ''; this.last = 0; if (L?.online) { L = null; NEXT_ID = 1; } slot = SAVE_KEY; try { sessionStorage.removeItem(this.HERE); } catch (e) { } UI.step = 'online'; UI.ol = { page: 'list' }; closeModal(); titleScreen(); this.list(); },
  async list() { const u = UI.ol; try { const a = await this.rpc('my_leagues'); if (UI.ol !== u) return; u.list = a; u.err = ''; } catch (e) { if (UI.ol !== u) return; u.err = olWhy(e); } if (!L && UI.step === 'online' && u.page === 'list') titleScreen(); },
  async enter(id) {
    if (this.busy) return; this.busy = 'Opening the league…'; this.left = ''; titleScreen();
    try { await this.turn(() => this.pull(id, true)); this.busy = ''; try { sessionStorage.setItem(this.HERE, id); } catch (e) { } UI.ol = { page: 'home' }; closeModal(); render(); window.scrollTo?.(0, 0); }
    catch (e) { this.busy = ''; if (L?.online) L = null; this.id = ''; UI.ol = { page: 'list' }; titleScreen(); nope(olWhy(e)); this.list(); }
  },
  // Do something that depends on the newest state. f answers with the service's reply; a "stale" one means: catch up and look again.
  async act(say, f) {
    if (this.busy || !this.open()) return false; this.busy = say; olDraw();
    try {
      return await this.turn(async () => { for (let n = 0; n < 4; n++) { const r = await f(n); if (r === false) return false; if (r?.stale) { await this.pull(); continue; } await this.pull(); return r || true; } nope('The league keeps changing. Try again in a moment.'); return false; });
    } catch (e) { if (e.gone) { this.trouble(e); return false; } nope(olWhy(e)); try { await this.turn(() => this.pull()); } catch (x) { } return false; }
    finally { this.busy = ''; if (this.open()) olDraw(); }
  },
  // Simulate and share. If a trade got in while the weeks were running, start again from the league with that trade in it.
  async sim(k) {
    if (this.busy || !this.info?.boss || !OL_RUNS[k]?.on()) return; this.busy = 'Simulating…'; closeModal(); olDraw(); const from = [this.info.rev, OL_RUNS[k].n()].join(); let ok = false;
    try {
      await this.turn(async () => {
        await this.pull(); if ([this.info.rev, OL_RUNS[k].n()].join() !== from) return nope('The league has already moved on.');
        for (let n = 0; n < 4 && !ok; n++) {
          const { rev } = this.info, move = this.last; await olSim(k, t => { this.busy = 'Simulating · ' + t; const e = $('#ol-busy'); if (e) e.textContent = this.busy; }); this.busy = 'Sharing the results…'; const e = $('#ol-busy'); if (e) e.textContent = this.busy;
          const body = { p_id: this.id, p_rev: rev, p_move: move, p_meta: olMeta(), p_data: await Cloud.pack(olPack()), p_bids: this.market || 0 }, send = () => this.rpc('league_save', body), r = await send().catch(async e => { if (!e.offline) throw e; await new Promise(z => setTimeout(z, 1500)); return send(); });
          ok = r.ok; await this.pull(this.id, true); if (!ok && this.info.meta.at === body.p_meta.at) ok = true; // the first answer got lost, the save did not
          if (!ok && this.info.rev !== rev) return nope('The league has already moved on.');
        }
        if (!ok) nope('Trades keep coming in. Try again in a moment.');
      });
    } catch (e) { console.warn('Online sim', e); nope(olWhy(e)); try { await this.turn(() => this.pull(this.id, true)); } catch (x) { this.busy = ''; this.close(); return nope('The connection was lost, so nothing was simulated. Open the league again.'); } }
    finally { this.busy = ''; L && this.open() && (L.me = this.tid); if (this.open()) olDraw(1); } if (ok) toast(olWhen());
  },
});

// ==== pages before a league is open ====
const olUI = () => UI.ol ||= { page: 'list' }, olBusy = () => OL.busy ? `<div class="ol-wait" role="status"><b id="ol-busy">${esc(OL.busy)}</b></div>` : '';
const olShell = (t, sub, body, foot) => v2Shell(t, sub, body, foot, 'ONLINE LEAGUES') + olBusy();
const olData = (m, i) => { const d = (TEAM_SETS[m.names] || TEAM_DATA)[i]; return { city: d[0], name: d[1], ab: d[2], c1: d[3], c2: d[4] }; };
const olField = (id, label, v, o = '') => `<label class="ol-field">${label}<input id="${id}" type="text" value="${esc(v || '')}" autocomplete="off" ${o}></label>`;
function olGrid(meta, sel, people = []) { // all 32 teams, the ones already taken with their owner's name
  const by = new Map(people.map(p => [p.tid, p.name]));
  return '<div class="ol-teams">' + Array.from({ length: 32 }, (_, i) => { const t = olData(meta, i), who = by.get(i); return `<button data-a="olpick|${i}" class="${sel === i ? 'selected' : ''}" aria-pressed="${sel === i}" ${who ? 'disabled' : ''}>${helmet(t, 40)}<b>${esc(t.city === t.name ? t.city : t.city + ' ' + t.name)}</b><small>${who ? esc(who) : esc(meta.rec?.[i] && meta.rec[i] !== '0-0' ? meta.rec[i] : '')}</small></button>`; }).join('') + '</div>';
}
function olPages() {
  const u = olUI(), back = polBtn('olback', 'Back');
  if (!Cloud.signedIn()) return olShell('Online leagues', 'Run a team in the same league as your friends.', polPanel('Sign in first', '<p>An online league needs an account, so everybody can find it from their own device.</p><div class="v2row">' + polBtn('cldform|', 'Sign in', 'v2primary') + polBtn('cldform|up', 'Create account') + '</div>'), back);
  if (u.page === 'new') return olShell('Create a league', 'You are the commissioner: you share the invite code and sim the weeks.',
    `<div class="ol-form">${olField('ol-name', 'League name', u.name, 'maxlength="40"')}${olField('ol-who', 'Your name', u.who, 'maxlength="30"')}</div>` + polPanel('Players', s231Choices('olreal', [[1, 'Real NFL rosters'], [0, 'Fictional players']], u.real)) + polPanel('Your team', olGrid({ names: u.real ? 'nfl' : TEAM_SET }, u.tid)), back + polBtn('olmake', 'Create league', 'v2primary'));
  if (u.page === 'join') return olShell('Join a league', 'Ask the commissioner for the invite code.', `<div class="ol-form">${olField('ol-code', 'Invite code', u.code, 'maxlength="12" autocapitalize="characters" spellcheck="false"')}</div>`, back + polBtn('olfind', 'Find league', 'v2primary'));
  if (u.page === 'pick') return olShell(esc(u.peek.name), esc(olWhen(u.peek.meta)), `<div class="ol-form">${olField('ol-who', 'Your name', u.who, 'maxlength="30"')}</div>` + polPanel(u.full ? 'Every team is taken' : 'Pick a team to look at', olGrid(u.peek.meta, u.tid, u.peek.people)), back);
  const a = u.list, cards = a?.map(l => { const t = olData(l.meta, l.tid); return `<div class="v2save pol-save">${helmet(t, 54)}<button class="v2saveopen" data-a="olopen|${esc(l.id)}"><b>${esc(l.name)}</b><span>${esc(t.city === t.name ? t.city : t.city + ' ' + t.name)} · ${esc(l.meta.rec?.[l.tid] || '')} · ${esc(olWhen(l.meta))}</span><small>${l.people} ${l.people === 1 ? 'person' : 'people'}${l.boss ? ' · You are the commissioner' : ''}${l.offers ? ` · <i class="ol-new">${l.offers} trade offer${l.offers > 1 ? 's' : ''}</i>` : ''}</small></button></div>`; }).join('');
  return olShell('Online leagues', 'Run a team in the same league as your friends.', (u.err ? `<p class="cld-err">${esc(u.err)}</p>` : '') + (cards ? `<div class="v2saves">${cards}</div>` : a ? polPanel('No leagues yet', '<p>Create one and share its invite code, or join with a code you got.</p>') : u.err ? '' : '<p class="v2muted">Loading your leagues…</p>'), back + polBtn('olgo|join', 'Join with a code') + polBtn('olgo|new', 'Create a league', 'v2primary'));
}
const olKeep = () => { const u = olUI(); for (const [id, k] of [['ol-name', 'name'], ['ol-who', 'who'], ['ol-code', 'code']]) { const e = document.getElementById(id); if (e && e.id === id) u[k] = e.value; } return u; };

// ==== the league pages ====
const OL_TABS = [['home', 'Home'], ['team', 'Rosters'], ['trades', 'Trades'], ['league', 'League'], ['people', 'Managers']];
const olTag = tid => { const w = OL.who(tid); return w ? ` <i class="ol-who">${esc(w.you ? 'You' : w.name)}</i>` : ''; }, olTeam = (tid, z = 26) => `${helmet(T(tid), z)} ${esc(tname(tid))}${olTag(tid)}`;
const olOffers = () => OL.info.trades.filter(t => t.status === 'open' && !t.mine);
function olGame(g) { const row = (t, s, o) => `<span class="${s !== undefined && s > o ? 'won' : ''}">${olTeam(t)}<b>${s ?? ''}</b></span>`; return `<div class="ol-game">${row(g.a, g.as, g.hs)}${row(g.h, g.hs, g.as)}</div>`; }
// Somebody over the limit: what to do about it, and who else is, for the commissioner.
const olOverNow = () => L.over && L.phase !== 'off' ? overBy(OL.tid) : 0, olOverWho = () => { const a = L.over ? OL.info.people.filter(p => !p.you && overBy(p.tid)) : []; return a.length ? ` ${esc(andList(a.map(p => p.name)))} ${a.length > 1 ? 'are' : 'is'} over the roster limit. Whoever does not cut before their game is simmed gets cut down by the computer.` : ''; };
const olOverBar = () => { const n = olOverNow(); return n ? `<button class="ol-alert" data-a="oltab|team">You are ${n} over the roster limit. Choose who to cut before your next game, or the computer does it when the week is simmed ▸</button>` : ''; };
let olBossText = () => 'Trades stay open between steps.';
function olHome() {
  const t = T(OL.tid), people = OL.people(), offers = olOffers(), weeks = [...(L.sched || []).slice(1).filter(w => w.some(g => g.hs !== undefined)).map((w, i) => ['Week ' + (i + 1), w.filter(g => g.hs !== undefined)]), ...(['post', 'off'].includes(L.phase) ? L.po || [] : []).map((w, i) => [ROUND[i], w.filter(g => g.hs !== undefined)]).filter(x => x[1].length)], last = weeks.at(-1), pl = g => people.has(g.h) || people.has(g.a);
  const next = L.phase === 'reg' || L.phase === 'pre' ? L.sched[L.week] : L.phase === 'post' ? L.bracket : [], mine = next.find(g => g.h === t.id || g.a === t.id), div = standings(t.conf).divs[t.div], place = div.indexOf(t) + 1, nth = ['', '1st', '2nd', '3rd', '4th'][place];
  const nextTxt = mine ? (mine.h === t.id ? 'vs ' : 'at ') + olTeam(mine.h === t.id ? mine.a : mine.h, 22) : L.phase === 'off' ? 'After the offseason' : L.phase === 'post' ? L.alive?.flat().includes(t.id) ? 'Resting this round' : 'Season over' : 'Bye week';
  const runs = Object.entries(OL_RUNS).filter(([, r]) => r.on()), won = L.phase === 'off' && L.champ >= 0;
  return olOverBar() + (offers.length ? `<button class="ol-alert" data-a="oltab|trades">${offers.length === 1 ? `${esc(OL.who(offers[0].a)?.name || tname(offers[0].a))} sent you a trade offer` : `You have ${offers.length} trade offers`} ▸</button>` : '') + '<div class="ol-cols"><div>' +
    polPanel(esc(tname(t)), polRow('Record', recStr(t)) + (L.phase === 'pre' ? '' : polRow('Division', nth + ' of 4')) + polRow('Next game', nextTxt) + polRow('Cap space', money(Math.max(0, capRoom(t.id)))) + polRow('Trades', tradeClosed() ? 'Closed until after the season' : L.phase === 'off' ? 'Open' : 'Open through Week 12')) +
    (OL.info.boss ? polPanel('Commissioner', `<p>${L.phase === 'off' ? olBossText() : 'Simming moves the league forward for everybody.' + olOverWho()}</p><div class="v2row">${runs.map(([k, r], i) => polBtn('olsim|' + k, esc(r.n()), i ? '' : 'v2primary')).join('')}</div>` + polRow('Invite code', `<b class="ol-code">${esc(OL.info.code)}</b>`) + `<div class="v2row">${polBtn('olcopy', 'Copy code')}</div>`) : polPanel('Next sim', `<p>${esc(OL.info.people.find(p => p.boss)?.name || 'The commissioner')} is the commissioner and decides when the league moves on.</p>`)) + '</div><div>' +
    (won ? polPanel(L.year + ' champion', `<p class="ol-champ">${olTeam(L.champ, 44)}</p>`) : '') + (last ? polPanel(last[0] + ' results', last[1].filter(pl).map(olGame).join('') || last[1].map(olGame).join('')) : '') +
    polPanel('News', L.news.slice(0, 12).map(n => `<div class="v2newsrow"><small>${esc(n.w || '')}</small><p>${esc(n.x)}</p></div>`).join('') || '<p>No news yet.</p>') + '</div></div>';
}
function olRow(p, act = '') {
  return `<div class="fd-row"><button class="fd-id" data-a="olcard|${p.id}">${face(p)}<span><b>${esc(full(p))}</b><small>${fdPos(p)} Age ${p.age} · ${p.con ? fdDeal(p) : 'Free agent'}${p.inj ? ` · <i class="ol-new">Out ${p.inj.w} wk</i>` : ''}</small></span></button><strong>${polOverall(p)}<small>${p.age > 27 ? 'At peak' : upside(p) + ' upside'}</small></strong>${act}</div>`;
}
const olByPos = (a, b) => POS.indexOf(a.pos) - POS.indexOf(b.pos) || a.res - b.res || raw(b) - raw(a), olPicks = tid => L.picks.filter(k => k.own === tid && !usedPick(k)).sort((a, b) => a.y - b.y || a.r - b.r);
function olSelect(id, sel, skip) { // the people's teams first
  const p = OL.people(), o = i => `<option value="${i}" ${i === sel ? 'selected' : ''}>${esc(tname(i))}${OL.who(i) ? ' · ' + esc(OL.who(i).you ? 'You' : OL.who(i).name) : ''}</option>`, a = L.teams.map(t => t.id).filter(i => i !== skip), x = a.filter(i => p.has(i)), y = a.filter(i => !p.has(i)), g = (n, l) => l.length ? `<optgroup label="${n}">${l.map(o).join('')}</optgroup>` : '';
  return `<div class="fd-tools"><select id="${id}" aria-label="Team">${g('People', x)}${g('Computer teams', y)}</select></div>`;
}
function olRoster() {
  const u = olUI(), tid = u.team ?? OL.tid, a = roster(tid).sort(olByPos), ks = olPicks(tid), over = tid === OL.tid ? olOverNow() : 0;
  return olSelect('ol-team', tid) + '<div class="ol-cols"><div>' + polPanel('Starters', a.filter(p => !p.res).map(p => olRow(p)).join('')) + '</div><div>' + (over ? polPanel('Over the roster limit', `<p>Cut or trade ${over} before your next game. The bench holds ${MAX_RESERVE}. If you do not, the computer picks who goes when the week is simmed.</p>`) : '') + polPanel(esc(tname(tid)), polRow('Record', recStr(T(tid))) + polRow('Cap space', money(Math.max(0, capRoom(tid)))) + (tid === OL.tid ? '' : `<div class="v2row">${polBtn('olwith|' + tid, 'Trade with them', 'v2primary')}</div>`)) + polPanel('Bench', a.filter(p => p.res).map(p => olRow(p)).join('') || '<p>Nobody.</p>') + polPanel('Draft picks', ks.map(k => polRow(esc(pickName(k)), k.o === tid ? 'Own' : 'From ' + esc(T(k.o).ab))).join('') || '<p>None.</p>') + '</div></div>';
}
// ---- trades ----
const olDeal = () => { const u = olUI(); u.tr ||= { tid: [...OL.people()].find(t => t !== OL.tid) ?? (OL.tid + 1) % 32, give: [], get: [], side: 'get', pos: 'All', q: '' }; const s = u.tr; if (s.tid === OL.tid) s.tid = (OL.tid + 1) % 32; s.give = s.give.filter(id => olHas(id, OL.tid)); s.get = s.get.filter(id => olHas(id, s.tid)); return s; };
const olAsset = (id, a) => { const x = asset(id), pk = x && isPick(x), b = !x ? '<b>No longer in the league</b>' : pk ? `<b>${esc(pickName(x))}</b><small>Draft pick</small>` : `<b>${esc(full(x))}</b><small>${spotOf(x)} ${polOverall(x)} · Age ${x.age} · ${x.con ? fdDeal(x) : ''}</small>`; return `<div class="ol-asset">${x && !pk ? `<button class="ol-face" data-a="olcard|${x.id}" aria-label="${esc(full(x))}">${face(x)}</button>` : '<span class="ol-face ol-pick">PICK</span>'}<span>${b}</span>${a || ''}</div>`; };
const olSides = (A, B, ta, tb, x) => `<div class="ol-sides"><div><h3>${ta}</h3>${A.map(id => olAsset(id, x?.(id, 'give'))).join('') || '<p class="v2muted">Nothing</p>'}</div><div><h3>${tb}</h3>${B.map(id => olAsset(id, x?.(id, 'get'))).join('') || '<p class="v2muted">Nothing</p>'}</div></div>`;
function olList() { // what one side can put in
  const s = olDeal(), tid = s.side === 'get' ? s.tid : OL.tid, q = s.q.trim().toLowerCase(), has = new Set(s[s.side]), add = id => polBtn(`oladd|${s.side}|${id}`, has.has(id) ? 'Remove' : 'Add', has.has(id) ? 'selected' : ''), a = s.pos === 'Picks' ? [] : roster(tid).filter(p => (s.pos === 'All' || p.pos === s.pos) && (!q || full(p).toLowerCase().includes(q))).sort(olByPos), ks = q || !['All', 'Picks'].includes(s.pos) ? [] : olPicks(tid);
  return a.map(p => olRow(p, add(p.id))).join('') + ks.map(k => olAsset(k.id, add(k.id))).join('') || '<p>Nobody matches.</p>';
}
const olSoon = s => olAs(OL.tid, () => overSoon(OL.tid, s.give, s.get));
function olVerdict(s) { // what a computer team thinks, or whether an offer can be sent
  if (!s.give.length && !s.get.length) return { t: 'Add players or picks from both sides.' }; if (!s.give.length) return { t: 'Now add what you would send.', ...(OL.who(s.tid) ? olProblem(OL.tid, s.tid, s.give, s.get) ? {} : { ok: 1, t: 'You would send nothing back.' + olSoon(s) } : { more: 1 }) }; const no = olProblem(OL.tid, s.tid, s.give, s.get); if (no) return { t: no, bad: 1 }; if (OL.who(s.tid)) return { t: `${OL.who(s.tid).name} gets to say yes or no.` + olSoon(s), ok: 1 };
  return olAs(OL.tid, () => { const e = tradeProblem(s.tid, s.give, s.get); if (e) return { t: e, bad: 1 }; const r = tradeEval(s.tid, s.give, s.get).ratio; return r >= 1 ? { t: (r >= 1.2 ? 'They would say yes right away.' : 'They would say yes.') + olSoon(s), ok: 1 } : { t: r >= .85 ? 'Close. Add a little.' : r >= .6 ? 'They want more.' : 'They are not interested in that.', more: s.get.length > 0 }; });
}
function olTrades() {
  const s = olDeal(), v = olVerdict(s), human = OL.who(s.tid), all = OL.info.trades, inn = olOffers(), out = all.filter(t => t.status === 'open' && t.mine), done = all.filter(t => t.status !== 'open' && !(t.status === 'withdrawn')).slice(0, 5), name = tid => esc(OL.who(tid)?.name || tname(tid));
  const box = (t, acts, no) => `<div class="ol-offer"><p><b>${t.mine ? 'To ' + name(t.b) : 'From ' + name(t.a)}</b> · ${esc(tname(t.mine ? t.b : t.a))}</p>${olSides(t.mine ? t.give : t.get, t.mine ? t.get : t.give, 'You send', 'You get')}${no ? `<p class="fd-why">${esc(no)}</p>` : ''}<div class="v2row">${acts}</div></div>`;
  const tabs = [['get', `${esc(T(s.tid).ab)} players`], ['give', 'Your players']];
  return (inn.length ? polPanel('Offers to you', inn.map(t => { const no = olProblem(t.a, t.b, t.give, t.get); return box(t, (no ? '' : polBtn('olyes|' + esc(t.id), 'Accept', 'v2primary')) + polBtn('olno|' + esc(t.id), 'Decline') + (no && tradeClosed() ? '' : polBtn('olcounter|' + esc(t.id), 'Counter')), no); }).join('')) : '') +
    (out.length ? polPanel('Waiting for an answer', out.map(t => box(t, polBtn('olpull|' + esc(t.id), 'Withdraw'), olProblem(t.a, t.b, t.give, t.get))).join('')) : '') +
    polPanel('New trade', olSelect('ol-with', s.tid, OL.tid) + olSides(s.give, s.get, 'You send', 'You get', (id, k) => polBtn(`oladd|${k}|${id}`, '✕', 'ol-x')) + `<p class="${v.bad ? 'fd-why' : 'ol-say'}" role="status">${esc(v.t)}</p><div class="v2row">${polBtn('olsend', human ? 'Send offer' : 'Make trade', 'v2primary' + (v.ok ? '' : ' ol-off'))}${v.more ? polBtn('olmore', 'What would work?') : ''}${s.give.length + s.get.length ? polBtn('olclear', 'Clear') : ''}</div>`) +
    polPanel('Add to the trade', polTabs(tabs, s.side, 'olside') + polTabs([['All', 'All'], ...POS.map(k => [k, k]), ['Picks', 'Picks']], s.pos, 'olpos') + `<div class="fd-tools"><input id="olq" type="search" placeholder="Search by name" aria-label="Search by name" value="${esc(s.q)}"></div><div id="ollist">${olList()}</div>`) +
    (done.length ? polPanel('Your answered offers', done.map(t => polRow(`${t.mine ? 'To' : 'From'} ${name(t.mine ? t.b : t.a)}: ${esc(olNames(t.give))} for ${esc(olNames(t.get))}`, t.status === 'accepted' ? 'Accepted' : 'Declined')).join('')) : '') +
    polPanel('All trades between teams', (L.olog || []).slice(0, 25).map(o => `<div class="v2newsrow"><small>${o.y} ${esc(o.w)}</small><p>${esc(tname(o.a))}${olTag(o.a)} sent ${esc(o.x[0])} to ${esc(tname(o.b))}${olTag(o.b)} for ${esc(o.x[1])}.</p></div>`).join('') || '<p>No trades yet.</p>');
}
function olPeople() {
  const boss = OL.info.boss, a = OL.info.people;
  return polPanel('Managers', a.map(p => `<div class="ol-person">${helmet(T(p.tid), 40)}<span><b>${esc(p.name)}${p.you ? ' (you)' : ''}</b><small>${esc(tname(p.tid))} · ${recStr(T(p.tid))}${p.boss ? ' · Commissioner' : ''}</small></span>${p.you ? '' : polBtn('olwith|' + p.tid, 'Trade') + (boss ? polBtn('olmanage|' + p.tid, 'Manage') : '')}</div>`).join('') + `<p class="v2muted">The computer runs the other ${32 - a.length} teams.</p>`) +
    (boss ? polPanel('Invite people', `<p>They need an account, then choose Online leagues, Join with a code. They can join at any time and take over a computer team as it stands.</p>` + polRow('Invite code', `<b class="ol-code">${esc(OL.info.code)}</b>`) + `<div class="v2row">${polBtn('olcopy', 'Copy code', 'v2primary')}${polBtn('olcode', 'Get a new code')}</div>`) : '') +
    polPanel('This league', `<div class="v2row">${polBtn('olleave', 'Leave league')}${boss ? polBtn('oldelete', 'Delete league', 'pol-danger') : ''}</div>`);
}
function olLeague() { return polLeagueBody().replace(/data-a="(polleague|polweek|polmetric|polscore|p)\|/g, (_, k) => `data-a="ollg|${k}|`).replace(/<button[^>]*data-a="poloriginal\|[^>]*>[^<]*<\/button>/g, ''); }
function olPage() {
  const u = olUI(), n = olOffers().length, tabs = [OL_TABS[0], ...olMore(), ...OL_TABS.slice(1)].map(([k, t]) => [k, k === 'trades' && n ? `Trades (${n})` : t]), body = { home: olHome, team: olRoster, trades: olTrades, league: olLeague, people: olPeople, ...(olMore().length ? olBodies : {}) }[u.page] || olHome;
  return olShell(esc(OL.info.name), esc(olWhen()) + (OL.err ? ` · <span class="fd-why">${esc(OL.err)}</span>` : ''), polTabs(tabs, u.page, 'oltab') + body(), polBtn('olexit', 'All leagues'));
}
function olDraw(top) {
  if (!OL.open()) return UI.step === 'online' && !L ? titleScreen() : undefined; const y = $('.v2body')?.scrollTop, w = window.scrollY, e = document.activeElement, id = e?.tagName === 'INPUT' ? e.id : '', at = id && e.selectionStart; render();
  if (id && !top) { const x = document.getElementById(id); if (x) { x.focus({ preventScroll: true }); try { x.setSelectionRange(at, at); } catch (z) { } } } if (!top) { const b = $('.v2body'); if (b) b.scrollTop = y || 0; } window.scrollTo?.(0, top ? 0 : w || 0);
}
function olCard(p) {
  const line = seasonLine(p), mine = p.tid === OL.tid, can = p.tid >= 0 && !tradeClosed();
  modal(`<div class="fd-card">${face(p)}<div><h2>${esc(full(p))}</h2><p>${spotName(p)} · Age ${p.age}${p.exp ? ` · ${p.exp} season${p.exp > 1 ? 's' : ''} played` : ' · Rookie'}</p></div></div>` + polRow('Team', p.tid >= 0 ? olTeam(p.tid, 22) : 'Free agent') + polRow('Overall', polOverall(p)) + polRow('Upside', upside(p)) + (p.con ? polRow('Contract', `${money(p.con.sal)} a year, ${p.con.yrs} year${p.con.yrs === 1 ? '' : 's'} left`) : '') + (p.inj ? polRow('Injury', `Out ${p.inj.w} week${p.inj.w > 1 ? 's' : ''}`) : '')
    + `<div class="fd-atts">${Object.keys(WEIGHT[p.pos]).map(k => `<span>${ATTR[k]} <b>${p.att[k].toFixed(1)}</b></span>`).join('')}</div>` + (p.st?.gp ? `<p class="dim">${L.year}: ${esc(line)}</p>` : '') + `<div class="row end">${btn('close', 'Back')}${can ? btn(`olput|${p.id}`, mine ? 'Put in a trade' : 'Trade for him', 'go') : ''}</div>`);
}

// ==== wiring ====
{ const old = render; render = () => { if (!OL.open()) return old(); theme(); Menus.keepFocus(() => { $('#app').innerHTML = olPage(); }); }; }
{ const old = titleScreen; titleScreen = function () { if (L || UI.step !== 'online') return old(); theme(); $('#app').innerHTML = olPages(); }; }
{ const old = Menus.back; Menus.back = function () { if ($('#modal').hidden && $('#game').hidden && (OL.open() || !L && UI.step === 'online')) { if (!OL.busy) OL.open() ? olUI().page === 'home' ? ACT.olexit() : ACT.oltab('home') : ACT.olback(); return true; } return old.call(this); }; }
const olSure = (t, x, a, yes) => modal(`<h2>${t}</h2><p>${x}</p><div class="v2row">${polBtn('close', 'Cancel', 'v2primary')}${polBtn(a, yes, 'pol-danger')}</div>`), olTrade = id => OL.info?.trades.find(t => t.id === id);
Object.assign(ACT, {
  online() { if (L || !OL.on()) return; UI.step = 'online'; UI.ol = { page: 'list' }; closeModal(); titleScreen(); window.scrollTo?.(0, 0); if (Cloud.signedIn()) OL.list(); },
  olback() { if (OL.busy) return; const u = olUI(); if (u.page === 'list' || !Cloud.signedIn()) { UI.step = ''; UI.ol = null; return titleScreen(); } if (u.page === 'pick') u.page = 'join'; else { UI.ol = { page: 'list', list: u.list }; OL.list(); } titleScreen(); },
  olgo(p) { const u = olUI(), who = Cloud.who(); UI.ol = { page: p, list: u.list, who: who?.name || '', name: who?.name ? `${who.name}’s league` : '', real: 1, tid: -1 }; titleScreen(); window.scrollTo?.(0, 0); },
  olpick(i) { olKeep().tid = +i; const y = $('.v2body')?.scrollTop, w = window.scrollY; titleScreen(); const b = $('.v2body'); if (b) b.scrollTop = y || 0; window.scrollTo?.(0, w || 0); }, olreal(v) { olKeep().real = +v; titleScreen(); },
  async olmake() {
    const u = olKeep(); if (OL.busy) return; if (!u.name?.trim()) return nope('Give the league a name.'); if (!u.who?.trim()) return nope('Enter your name.'); if (u.tid < 0) return nope('Pick your team first.'); OL.busy = 'Creating the league…'; titleScreen(); await new Promise(r => setTimeout(r, 30)); const id = crypto.randomUUID(); let data, meta;
    try { tpIn(tpMade(u.real), 0, () => { meta = olMeta(); data = olPack(); }); const send = async () => OL.rpc('league_create', { p_id: id, p_name: u.name.trim(), p_tid: u.tid, p_who: u.who.trim(), p_meta: meta, p_data: await Cloud.pack(data) }); await send().catch(e => { if (!e.offline) throw e; return send(); }); }
    catch (e) { OL.busy = ''; titleScreen(); return nope(olWhy(e)); } OL.busy = ''; await OL.enter(id);
  },
  async olfind() { const u = olKeep(); if (!u.code?.trim()) return nope('Enter the invite code.'); if (OL.busy) return; try { const d = await OL.rpc('league_peek', { p_code: u.code.trim() }); if (UI.ol !== u || u.page !== 'join') return; if (!d) return nope('No league has that code. Check it with the commissioner.'); if (d.in) return OL.enter(d.id); if (Cloud.tooNew({ meta: { build: d.meta?.build } })) return nope('This league runs on a newer version of the game. Reload the page.'); const used = d.people.map(p => p.tid); Object.assign(u, { page: 'pick', peek: d, tid: -1, full: used.length > 31, look: undefined }); titleScreen(); window.scrollTo?.(0, 0); tpScout(u); } catch (e) { nope(olWhy(e)); } },
  async oljoin() { const u = olKeep(); if (OL.busy) return; if (!u.who?.trim()) return nope('Enter your name.'); if (u.tid < 0) return nope(u.full ? 'Every team in this league is taken.' : 'Pick a team first.'); try { const r = await OL.rpc('league_join', { p_code: u.code.trim(), p_tid: u.tid, p_who: u.who.trim() }); if (r.taken) { nope('Somebody just took that team. Pick another.'); return ACT.olfind(); } await OL.enter(r.id); } catch (e) { nope(olWhy(e)); } },
  olopen(id) { OL.enter(id); }, olexit() { if (!OL.busy) OL.close(); },
  oltab(k) { if (OL.busy || !OL.open()) return; const u = olUI(); u.page = k; if (k !== 'team') u.team = undefined; closeModal(); olDraw(1); }, olcard(id) { const p = P(+id); if (p && OL.open() && !OL.busy) olCard(p); },
  ollg(k, ...a) { if (k === 'p') return ACT.olcard(a[0]); if (k === 'polscore') return ACT.polscore(...a); if (k === 'polleague') UI.polLeague = a[0]; if (k === 'polmetric') UI.polMetric = a[0]; if (k === 'polweek') UI.polWeek = clamp((UI.polWeek || L.week || 1) + +a[0], 1, 18); olDraw(k === 'polleague'); },
  olsim(k) { if (OL.busy || !OL.open()) return; if (['week', 'stage'].includes(k)) return OL.sim(k); modal(`<h2>${esc(OL_RUNS[k].n())}?</h2><p>This moves the league forward for everybody and cannot be undone.</p><div class="v2row">${polBtn('close', 'Cancel')}${polBtn('olsimgo|' + k, 'Sim', 'v2primary')}</div>`); }, olsimgo(k) { closeModal(); OL.sim(k); },
  async olcopy() { try { await navigator.clipboard.writeText(OL.info.code); toast('Invite code copied.'); } catch (e) { toast('The code is ' + OL.info.code); } },
  // building a trade
  olwith(t) { if (OL.busy) return; const u = olUI(); u.page = 'trades'; if (olDeal().tid !== +t) u.tr = { ...u.tr, tid: +t, get: [] }; u.tr.side = 'get'; closeModal(); olDraw(1); },
  olput(id) { const p = P(+id); if (!p || OL.busy) return; const s = olDeal(), k = p.tid === OL.tid ? 'give' : 'get'; if (k === 'get' && s.tid !== p.tid) { s.tid = p.tid; s.get = []; } if (!s[k].includes(p.id)) s[k].push(p.id); s.side = k; olUI().page = 'trades'; closeModal(); olDraw(1); },
  oladd(k, id) { const s = olDeal(), v = id[0] === 'k' ? id : +id, a = s[k]; if (OL.busy || !['give', 'get'].includes(k)) return; if (a.includes(v)) a.splice(a.indexOf(v), 1); else if (a.length >= 12) return nope('Twelve is the most for one side.'); else a.push(v); olDraw(); },
  olside(k) { Object.assign(olDeal(), { side: k, q: '' }); olDraw(); }, olpos(k) { olDeal().pos = k; olDraw(); }, olclear() { Object.assign(olDeal(), { give: [], get: [] }); olDraw(); },
  olmore() { const s = olDeal(), a = olAs(OL.tid, () => withPicksPriced(() => askWhatWorks(s.tid, s.give, s.get)))?.filter(id => olHas(id, OL.tid)); if (!a || olProblem(OL.tid, s.tid, [...s.give, ...a], s.get)) return nope('Nothing you have would close this one.'); s.give.push(...a); olDraw(); toast(`Add ${olNames(a)} and they say yes.`); },
  async olsend() {
    const s = olDeal(), v = olVerdict(s); if (!v.ok) return nope(v.t); const give = [...s.give], get = [...s.get], tid = s.tid, who = OL.who(tid);
    const r = await OL.act(who ? 'Sending the offer…' : 'Making the trade…', () => {
      const now = OL.who(tid); if (!!now !== !!who) { nope('That team changed hands. Look at the trade again.'); return false; } const no = olProblem(OL.tid, tid, give, get) || (now ? '' : olAsk(OL.tid, tid, give, get)); if (no) { nope(no); return false; }
      return now ? OL.rpc('league_offer', { p_id: OL.id, p_to: tid, p_give: give, p_get: get }) : OL.rpc('league_cpu', { p_id: OL.id, p_to: tid, p_give: give, p_get: get, p_rev: OL.info.rev, p_move: OL.last });
    });
    if (r) { const u = olUI(); if (u.tr) Object.assign(u.tr, { give: [], get: [] }); if (OL.open()) olDraw(1); if (!who) SND.play('trade'); toast(who ? `Offer sent to ${who.name}.` : 'Trade complete.' + overT(olOverNow(), 1)); }
  },
  async olyes(id) {
    const rev = OL.info.rev; const r = await OL.act('Accepting the trade…', () => { const t = olTrade(id); if (!t || t.status !== 'open') { nope('That offer is gone.'); return false; } if (OL.info.rev !== rev) { nope('The league just moved on. Look at the offer again.'); return false; } const no = olProblem(t.a, t.b, t.give, t.get); if (no) { nope(no); return false; } return OL.rpc('league_answer', { p_trade: id, p_say: 'accepted', p_rev: OL.info.rev, p_move: OL.last }); });
    if (r?.closed) nope('That offer is gone.'); else if (r) { SND.play('trade'); toast('Trade complete.' + overT(olOverNow(), 1)); }
  },
  async olno(id) { const r = await OL.act('Declining…', () => OL.rpc('league_answer', { p_trade: id, p_say: 'declined', p_rev: 0, p_move: 0 })); if (r) toast(r.closed ? 'That offer was already gone.' : 'Offer declined.'); return r; },
  async olpull(id) { const r = await OL.act('Withdrawing…', () => OL.rpc('league_answer', { p_trade: id, p_say: 'withdrawn', p_rev: 0, p_move: 0 })); if (r) toast(r.closed ? 'It was answered already.' : 'Offer withdrawn.'); },
  async olcounter(id) { const t = olTrade(id); if (!t || !await ACT.olno(id)) return; const u = olUI(); u.tr = { tid: t.a, give: [...t.get], get: [...t.give], side: 'get', pos: 'All', q: '' }; olDraw(1); toast('Declined. Change the deal and send it back.'); },
  // running the league
  olmanage(t) { const p = OL.who(+t); if (p) modal(`<h2>${esc(p.name)}</h2><p>${esc(tname(p.tid))}</p><div class="v2row">${polBtn('olboss|' + p.tid, 'Make commissioner')}${polBtn('olkick|' + p.tid, 'Remove from league', 'pol-danger')}</div><div class="v2row">${polBtn('close', 'Back')}</div>`); },
  olkick(t) { const p = OL.who(+t); if (p) olSure(`Remove ${esc(p.name)}?`, `The computer takes over the ${esc(T(p.tid).name)}. They can come back with the invite code, so get a new code if they should not.`, 'olkickgo|' + t, 'Remove'); }, async olkickgo(t) { closeModal(); await OL.act('Removing…', () => OL.rpc('league_kick', { p_id: OL.id, p_tid: +t })); },
  olboss(t) { const p = OL.who(+t); if (p) olSure(`Make ${esc(p.name)} the commissioner?`, 'They run the league from then on. Only they can give it back.', 'olbossgo|' + t, 'Hand it over'); }, async olbossgo(t) { closeModal(); await OL.act('Handing over…', () => OL.rpc('league_handover', { p_id: OL.id, p_tid: +t })); },
  olcode() { olSure('Get a new invite code?', 'The old code stops working. People already in the league stay.', 'olcodego', 'Get a new code'); }, async olcodego() { closeModal(); await OL.act('Changing the code…', () => OL.rpc('league_newcode', { p_id: OL.id })); },
  olleave() { const n = OL.info.people.length; olSure('Leave this league?', n === 1 ? 'You are the only one here, so the league is deleted for good.' : `The computer takes over your team.${OL.info.boss ? ' The person who has been here longest becomes the commissioner.' : ''}`, 'olleavego|leave', n === 1 ? 'Leave and delete' : 'Leave'); },
  oldelete() { modal(`<h2>Delete this league?</h2><p>It is gone for everybody, for good.</p><label>Type DELETE to confirm<input type="text" id="ol-kill" autocomplete="off"></label><div class="v2row">${polBtn('close', 'Keep it', 'v2primary')}${polBtn('olleavego|delete', 'Delete league', 'pol-danger')}</div>`); },
  async olleavego(k) { if (OL.busy || !OL.open()) return; if (k === 'delete' && $('#ol-kill')?.value.trim().toUpperCase() !== 'DELETE') return nope('Type DELETE first.'); closeModal(); OL.busy = 'One moment…'; olDraw(); try { await OL.turn(() => OL.rpc(k === 'delete' ? 'league_delete' : 'league_leave', { p_id: OL.id })); OL.close(); toast(k === 'delete' ? 'League deleted.' : 'You left the league.'); } catch (e) { OL.busy = ''; if (e.message === 'league_gone') return OL.close(); olDraw(); nope(olWhy(e)); } },
});
document.addEventListener('input', e => { if (e.target.id === 'olq' && OL.open()) { olDeal().q = e.target.value; $('#ollist').innerHTML = olList(); } });
document.addEventListener('change', e => { if (!OL.open()) return; const v = +e.target.value; if (e.target.id === 'ol-team') { olUI().team = v; olDraw(1); } if (e.target.id === 'ol-with') { Object.assign(olDeal(), { tid: v, get: [], side: 'get' }); olDraw(); } });
document.addEventListener('keydown', e => { if (e.key === 'Enter' && !L && UI.step === 'online' && ['ol-code', 'ol-name', 'ol-who'].includes(e.target.id)) { e.preventDefault(); ACT[{ join: 'olfind', new: 'olmake', pick: 'oljoin' }[olUI().page]]?.(); } });
if (OL.on()) {
  setInterval(() => OL.check(), OL.POLL); document.addEventListener('visibilitychange', () => { if (!document.hidden && Date.now() - OL.at > 3000) OL.check(); });
  // A reload comes back to the league that was open.
  let was = ''; try { was = sessionStorage.getItem(OL.HERE); } catch (e) { } if (was && !L && Cloud.signedIn()) { UI.step = 'online'; UI.ol = { page: 'list' }; OL.enter(was); } else if (!L) titleScreen();
}
