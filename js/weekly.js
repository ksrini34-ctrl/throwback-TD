// The weekly challenge: one situation a week, the same teams, rosters, weather and difficulty for everybody, played as an exhibition
// (js/bigstage.js). Three tries, the best one counts. It works without an account; with one you see your friends' scores (js/friends.js).
// To add a situation put it at the END of its list, so that weeks already played keep theirs.
const WK_CH = (() => {
  const g = BSG, w = (n, d, o) => ({ n, d, cat: 'week', ...o });
  const nfl = [
    w('New Year’s comeback', 'Down 10 with one quarter to play. Two scores and one stop will do it.', { occ: 'prime', at: [4, 180], sc: [14, 24], ball: [25, 1, 10], to: [3, 3], diff: 1, goals: [g.win, g.nopick, g.ptd(2)] }),
    w('Ninety seconds, ninety yards', 'Down four, backed up at your own 10, and the clock is not your friend.', { occ: 'div', at: [4, 90], sc: [20, 24], ball: [10, 1, 10], to: [2, 2], diff: 1, goals: [g.win, g.last(10), g.nopick] }),
    w('Second half, clean slate', 'Tied at the break. Whoever plays the better half goes home happy.', { occ: 'wild', at: [3, 180], sc: [13, 13], ball: [25, 1, 10], to: [3, 3], diff: 1, goals: [g.win, g.by(10), g.clean] }),
    w('Feed the workhorse', 'Snow is falling and you are down three with a quarter to go. Run it down their throats.', { occ: 'div', wx: 'snow', at: [4, 180], sc: [10, 13], ball: [30, 1, 10], to: [3, 3], diff: 1, goals: [g.win, g.ry(60), g.rtd(1)] }),
    w('Seventeen down, half to go', 'They came out swinging. Your half starts now.', { occ: 'conf', at: [3, 180], sc: [7, 24], ball: [25, 1, 10], to: [3, 3], diff: 1, goals: [g.win, g.ptd(3), g.reg] }),
    w('Red zone nerves', 'First and goal at the 9, 35 seconds, one timeout, down five.', { occ: 'conf', at: [4, 35], sc: [18, 23], ball: [91, 1, 9], to: [1, 1], diff: 2, goals: [g.win, g.last(8), g.nopick] }),
    w('Slam the door', 'Up four with two minutes left at your own 20. One more first down could end it.', { occ: 'wild', at: [4, 120], sc: [24, 20], ball: [20, 1, 10], to: [2, 3], diff: 2, goals: [g.win, g.nopunt, g.under(0)] }),
    w('Super Bowl, last drive', 'Down two for the title. 1:15 left, your own 25, two timeouts.', { occ: 'sb', at: [4, 75], sc: [21, 23], ball: [25, 1, 10], to: [2, 2], diff: 2, goals: [g.win, g.td, g.last(5)] }),
    w('Rain delay is over', 'A soaked field, a tied game and one quarter to settle it.', { occ: 'prime', wx: 'rain', at: [4, 180], sc: [17, 17], ball: [25, 1, 10], to: [3, 3], diff: 1, goals: [g.win, g.clean, g.by(7)] }),
    w('One big target', 'Down seven at the half. Find your best receiver and keep finding him.', { occ: 'turkey', at: [3, 180], sc: [10, 17], ball: [25, 1, 10], to: [3, 3], diff: 1, goals: [g.win, g.rc(100), g.pts(17)] }),
    w('Two scores, two minutes', 'Down nine with 2:30 on the clock and all three timeouts. Hurry.', { occ: 'div', at: [4, 150], sc: [16, 25], ball: [35, 1, 10], to: [3, 1], diff: 1, goals: [['Get within one score', f => f.won || f.best >= -8], g.win, g.reg] }),
    w('GOAT for a quarter', 'The hardest defense in the game, a tied score and one quarter.', { occ: 'conf', at: [4, 180], sc: [20, 20], ball: [25, 1, 10], to: [3, 3], diff: 4, goals: [g.win, g.nopick, g.by(7)] }),
  ];
  const college = [
    w('Silence the student section', 'On the road, down six with two minutes left and the noise coming down on you.', { occ: 'white', home: 0, at: [4, 120], sc: [21, 27], ball: [25, 1, 10], to: [2, 2], diff: 1, goals: [g.win, g.nopick, g.last(15)] }),
    w('Rivalry on the line', 'Tied in the fourth quarter of the game nobody forgets.', { occ: 'rival', at: [4, 180], sc: [24, 24], ball: [25, 1, 10], to: [3, 3], diff: 1, goals: [g.win, g.by(7), g.clean] }),
    w('Down 14 at the half', 'The band has played. Now bring them back.', { occ: 'cfp1', at: [3, 180], sc: [10, 24], ball: [25, 1, 10], to: [3, 3], diff: 1, goals: [g.win, g.pts(24), g.reg] }),
    w('Keep it on the ground', 'Down four with a quarter left. The run game got you here.', { occ: 'cc', at: [4, 180], sc: [17, 21], ball: [25, 1, 10], to: [3, 3], diff: 1, goals: [g.win, g.ry(75), g.rtd(2)] }),
    w('Field goal range', 'Down two, 40 seconds, one timeout, your own 35.', { occ: 'cfpq', at: [4, 40], sc: [26, 28], ball: [35, 1, 10], to: [1, 2], diff: 2, goals: [g.win, g.last(4), g.nopick] }),
    w('Air raid second half', 'Down 11 and the defense is on its heels. Keep throwing.', { occ: 'cfps', at: [3, 180], sc: [13, 24], ball: [25, 1, 10], to: [3, 3], diff: 1, goals: [g.win, g.py(200), g.ptd(3)] }),
    w('Goal line stand off', 'Fourth and goal at the 3, 12 seconds left, down four. One snap, maybe two.', { occ: 'cc', at: [4, 12], sc: [20, 24], ball: [97, 4, 3], to: [1, 0], diff: 1, goals: [g.win, g.last(6), g.nopick] }),
    w('December mud', 'Rain, a tied game and a playoff spot for whoever holds on to the ball.', { occ: 'cfp1', wx: 'rain', at: [4, 180], sc: [14, 14], ball: [25, 1, 10], to: [3, 3], diff: 1, goals: [g.win, g.clean, g.ry(50)] }),
    w('For the national title', 'Down three with 1:20 left. Everything you worked for is 78 yards away.', { occ: 'natty', at: [4, 80], sc: [27, 30], ball: [22, 1, 10], to: [2, 1], diff: 2, goals: [g.win, g.td, g.last(5)] }),
    w('Protect the upset', 'Up three on the road, 2:30 left, your own 12.', { occ: 'rival', home: 0, at: [4, 150], sc: [23, 20], ball: [12, 1, 10], to: [2, 3], diff: 2, goals: [g.win, g.nopunt, g.under(0)] }),
    w('Three scores in a half', 'Down 20 at the break. Nobody thinks you can.', { occ: 'cfpq', at: [3, 180], sc: [7, 27], ball: [25, 1, 10], to: [3, 3], diff: 0, goals: [['Get within one score', f => f.won || f.best >= -8], g.win, g.reg] }),
    w('Legend for a quarter', 'A top defense, a tied score and one quarter for the trophy.', { occ: 'cc', at: [4, 180], sc: [21, 21], ball: [25, 1, 10], to: [3, 3], diff: 3, goals: [g.win, g.nopick, g.by(7)] }),
  ];
  return { nfl, college };
})();

const WK = {
  KEY: 'td-weekly', T0: Date.UTC(2026, 11, 28, 6), LEN: 7 * 864e5, MAX: 3, STAR: [500, 250, 250], // week 1 began on Monday, December 28, 2026, midnight US Central; supabase/weekly.sql counts the same way
  skew: 0, board: null, who: '', at: 0, busy: null, err: '', from: '',
  now() { return Date.now() + this.skew; },
  week() { return Math.max(1, Math.floor((this.now() - this.T0) / this.LEN) + 1); },
  left() { const m = Math.max(1, Math.ceil((this.T0 + this.week() * this.LEN - this.now()) / 6e4)), h = Math.floor(m / 60), d = Math.floor(h / 24), s = (n, w) => `${n} ${w}${n === 1 ? '' : 's'} left`; return d > 0 ? s(d, 'day') : h > 0 ? s(h, 'hour') : s(m, 'minute'); },
  // Everything about a week follows from its number: odd weeks are NFL, even weeks college.
  get(n = this.week()) {
    const l = n % 2 ? 'nfl' : 'college', list = WK_CH[l], t = list[Math.floor((n - 1) / 2) % list.length]; let h = c271Hash('weekly' + n); const roll = k => { h = Math.imul(h ^ h >>> 15, 2246822519) + 374761393 >>> 0; return (h >>> 8) % k; };
    const ts = bsTeams(l).filter(t => l === 'nfl' || t.tier > 3), a = ts[roll(ts.length)]; let b = ts[roll(ts.length)]; if (b.id === a.id) b = ts[(ts.indexOf(a) + 1) % ts.length]; return { ...t, id: 'week', week: n, l, me: a.ab, opp: b.ab, mine: a.id, foe: b.id };
  },

  // ---- your tries, on this device; one set per account, and one for nobody ----
  read() { try { const d = JSON.parse(localStorage.getItem(this.KEY)); return d && typeof d === 'object' ? d : {}; } catch (e) { return {}; } },
  id() { return typeof Cloud !== 'undefined' && Cloud.signedIn() && Cloud.who()?.id || 'me'; },
  mine(n = this.week()) { // scores made before signing in go to the first account that signs in here
    const all = this.read(), id = this.id(); let r = all[id]?.[n]; if (!r && id !== 'me' && all.me?.[n]) { r = all.me[n]; delete all.me[n]; (all[id] ||= {})[n] = r; this.write(all); } return r || { tries: 0, best: null };
  },
  write(all) { try { localStorage.setItem(this.KEY, JSON.stringify(all)); } catch (e) { } },
  put(n, r) { const all = this.read(), a = all[this.id()] ||= {}; a[n] = r; for (const k of Object.keys(a)) if (+k < n - 20) delete a[k]; this.write(all); },
  tries(n) { return Math.max(0, this.MAX - this.mine(n).tries); },

  // ---- points ----
  points(ch, f) {
    const { ok, bits } = bsScore(ch, f), pts = f.us - f.us0, yd = Math.max(0, f.py + f.ry), a = Math.max(0, f.them - f.them0), rows = ch.goals.map((g, i) => [g[0], bits & 1 << i ? this.STAR[i] : 0]);
    rows.push([`${pts} point${pts === 1 ? '' : 's'} scored`, pts * 10], [`${yd} yard${yd === 1 ? '' : 's'} gained`, yd]); if (a) rows.push([`${a} point${a === 1 ? '' : 's'} allowed`, -a * 10]); if (f.to) rows.push([`${f.to} turnover${f.to === 1 ? '' : 's'}`, -f.to * 50]);
    return { rows, bits, score: clamp(rows.reduce((s, r) => s + r[1], 0), 0, 9999) };
  },
  finish(r) { // once per game, when the final page first shows
    const ch = r.ch, p = this.points(ch, r.f); p.fun = ch.fun; if (ch.fun) return p; const m = this.mine(ch.week); p.top = !m.best || p.score > m.best.score; if (p.top) this.put(ch.week, { ...m, best: { score: p.score, bits: p.bits, us: r.f.us, them: r.f.them } }); this.send(ch.week); return p;
  },

  // ---- friends ----
  on() { return typeof Cloud !== 'undefined' && Cloud.on && Cloud.signedIn(); },
  take(d, who) { // d: what the service says about you and your friends
    if (!d || who !== this.id()) return; this.skew = Math.abs(d.now - Date.now()) > 12e4 ? d.now - Date.now() : 0; this.board = d; this.who = who; this.at = Date.now(); this.err = '';
    for (const [n, rows] of [[d.week, d.rows], [d.week - 1, d.last]]) { const o = rows.find(x => x.me), m = this.mine(n); if (o && (o.tries > m.tries || (o.score ?? -1) > (m.best?.score ?? -1))) this.put(n, { tries: Math.max(m.tries, o.tries), best: (o.score ?? -1) > (m.best?.score ?? -1) ? { score: o.score, bits: o.stars, us: o.us, them: o.them } : m.best }); }
  },
  call(f, body) { const who = this.id(); return Cloud.api('/rest/v1/rpc/' + f, { body: body || {} }).then(d => { this.take(d, who); return d; }, e => { this.err = e.status === 404 || e.code === 'PGRST202' ? 'off' : e.offline ? 'net' : 'bad'; throw e; }); },
  async send(n) { if (!this.on()) return; const m = this.mine(n), b = m.best; if (!m.tries) return; try { await this.call('weekly_put', { p_week: n, p_tries: m.tries, p_score: b ? b.score : null, p_stars: b ? b.bits : 0, p_us: b ? b.us : null, p_them: b ? b.them : null }); this.show(); } catch (e) { } },
  async load() { // also sends what could not be sent before
    if (!this.on() || this.busy) return this.busy; return this.busy = (async () => {
      try { await this.call('weekly_board'); const n = this.board.week, m = this.mine(n), o = this.board.rows.find(x => x.me); if (m.tries > (o?.tries || 0) || (m.best?.score ?? -1) > (o?.score ?? -1)) await this.send(n); } catch (e) { } finally { this.busy = null; } this.show();
    })();
  },
  rows(k) { return this.on() && this.board && this.who === this.id() && this.board.week === this.week() ? this.board[k] : null; },
  place(rows) { const a = (rows || []).filter(r => r.score !== null), me1 = a.find(r => r.me); return me1 && a.length > 1 ? [1 + a.filter(r => r.score > me1.score).length, a.length] : null; },
  show() { if (R23.ex) { if (UI.scr === bsFinale && BS.res?.wk && !$('#modal').hidden) screen(bsFinale); return; } if (!$('#modal').hidden) { if (UI.scr === wkPage) { const y = $('#sheet .v2body')?.scrollTop, s = $('#sheet').scrollTop; screen(wkPage); $('#sheet').scrollTop = s; const b = $('#sheet .v2body'); if (b && y) b.scrollTop = y; } } else if (!L && !UI.step && $('#game').hidden) titleScreen(); },
};
const wkNum = n => String(n).replace(/\B(?=(\d{3})+$)/g, ','), wkNth = n => n + (n % 100 > 10 && n % 100 < 14 ? 'th' : ['th', 'st', 'nd', 'rd'][n % 10] || 'th');
const wkTries = n => n ? `${n} ${n === 1 ? 'try' : 'tries'} left` : 'No tries left';

// ---- the page ----
function wkTable(rows, over) {
  let at = 0, was = null; return `<ol class="wk-board">${rows.map((r, i) => { const has = r.score !== null; if (has && r.score !== was) { at = i + 1; was = r.score; } return `<li class="${r.me ? 'me' : ''}${has ? '' : ' none'}"><i>${has ? at : ''}</i><span><b>${r.me ? 'You' : esc(r.name || 'A friend')}</b><small>${has ? `${r.us}-${r.them}, ${r.tries} ${r.tries === 1 ? 'try' : 'tries'}` : r.tries && !over ? 'Playing now or left a try' : over ? 'Did not play' : 'Has not played yet'}</small></span>${has ? bsStarRow(r.stars) : ''}<strong>${has ? wkNum(r.score) : ''}</strong></li>`; }).join('')}</ol>`;
}
function wkFriends() {
  const rows = WK.rows('rows'), b = WK.mine().best, note = (t, act, n) => `<p>${t}</p>${act ? polBtn(act, n) : ''}`; if (typeof Cloud === 'undefined' || !Cloud.on) return '';
  const body = !WK.on() ? note(b ? 'Sign in to see how your score compares with your friends.' : 'You can play without an account. Sign in to compare scores with friends.', 'cloud', 'Sign in')
    : !rows ? note(WK.err === 'off' ? 'Friends’ scores are not switched on yet. Your score is kept on this device until they are.' : WK.err === 'net' ? 'No connection. Your score is kept here and sent later.' : WK.err ? 'Your friends’ scores could not be loaded.' : 'Loading scores…', WK.err && WK.err !== 'off' ? 'wkload' : '', 'Try again')
      : wkTable(rows) + (rows.length < 2 ? note('Add friends to see their scores here.', typeof ACT.friends === 'function' ? 'friends' : '', 'Add friends') : '');
  const last = WK.rows('last'), p = last && WK.place(last), any = last?.some(r => r.score !== null) && last.length > 1;
  return polPanel('You and your friends', body) + (any ? polPanel('Last week: ' + esc(WK.get(WK.week() - 1).n), (p ? `<p>${p[0] === 1 ? 'You had the best score.' : `You finished ${wkNth(p[0])} of ${p[1]}.`}</p>` : '') + wkTable(last.filter(r => r.score !== null || r.me), 1)) : '');
}
function wkPage() {
  const ch = WK.get(), ts = bsTeams(ch.l), o = bsOcc(ch.l, ch.occ), m = WK.mine(), n = WK.tries(), team = (id, t) => `<div class="bs-pt"><small>${t}</small>${helmet(ts[id], 84)}<b>${esc(bsName(ts[id]))}</b></div>`;
  const goals = polPanel('Points', `<div class="bs-goals wk-goals">${ch.goals.map((g, i) => `<div class="${m.best?.bits & 1 << i ? 'on' : ''}"><i>★</i><span>${esc(g[0])}</span><small>${WK.STAR[i]}</small></div>`).join('')}</div><p>You also get 10 for each point you score and 1 for each yard. You lose 10 for each point you allow and 50 for each turnover.</p><p>The second and third stars only count with the first.</p>`);
  const best = polPanel('Your best score', m.best ? `<div class="wk-best"><b>${wkNum(m.best.score)}</b><span>${bsStarRow(m.best.bits)}<small>Final score ${m.best.us}-${m.best.them}</small></span></div><p>${wkTries(n)}.${n ? '' : ' You can still play it for fun.'}</p>` : `<p>${n === WK.MAX ? 'You have three tries, and the best one counts. A try starts at kickoff, so leaving a game uses it up.' : `No finished game yet. ${wkTries(n)}.`}</p>`);
  return v2Shell('Weekly challenge', `The same game for everybody. ${WK.left()}.`, // once you have played, the scores come first
    polPanel(esc(ch.n), `<p>${esc(ch.d)}</p><div class="bs-pts">${team(ch.mine, 'You play')}<div class="bs-mid">${bsEmblem({ art: o.art || 'star', c: o.c || ['#214941', '#9fb8ae'] }, 74)}<b>${esc(bsPlace(ch, o))}</b></div>${team(ch.foe, 'Against')}</div><p class="bs-sit">${bsSituation(ch)}<br>${DIFF[ch.diff].n} difficulty for everybody</p>`) + (m.tries ? best + wkFriends() + goals : goals + best + wkFriends()),
    polBtn('wkback', 'Back') + polBtn(n ? 'wkgo' : 'wkgo|fun', n ? m.tries ? 'Try again' : 'Start' : 'Play for fun', 'v2primary'));
}
Object.assign(ACT, {
  weekly(from) { if (R23.ex || L) return; WK.from = from || ''; screen(wkPage); $('#sheet').scrollTop = 0; WK.load(); },
  wkload() { WK.err = ''; screen(wkPage); WK.load(); },
  wkback() { if (WK.from === 'ch' && UI.r23ex) return ACT.bstab('challenges'); closeModal(); if (!L) titleScreen(); },
  wkgo(fun) {
    if (R23.ex || L) return; const ch = WK.get(); if (fun || !WK.tries()) ch.fun = 1; delete BS.store.c.week;
    olDice(c271Hash('weekly dice' + ch.week), () => bsLaunch({ x: { src: ch.l, mine: ch.mine, opp: ch.foe, home: ch.home ?? 1, q: 180, kit: 'home', diff: ch.diff, style: 'realistic', local: 0, depth: {} }, occ: ch.occ, ch })); if (R23.ex && L) delete L.adapt;
  },
});
{ const old = bsSetup; bsSetup = function (...a) { const r = old.apply(this, a), ch = BS.cx?.ch; if (ch?.week && !ch.fun) { const m = WK.mine(ch.week); if (m.tries >= WK.MAX) ch.fun = 1; else { WK.put(ch.week, { ...m, tries: m.tries + 1 }); WK.send(ch.week); } } return r; }; }
{ const old = bsReturn; bsReturn = function (b) { return b?.ch?.week ? ACT.weekly(WK.from) : old(b); }; }
{ const old = ACT.bsretry; ACT.bsretry = () => { if (!BS.last?.ch?.week) return old(); r23ExExit(); ACT.wkgo(); }; }
{ const old = bsFinale; bsFinale = function () {
  const r = BS.res; if (!r?.ch?.week) return old(); if (!r.wk) { delete BS.store.c.week; bsKeep(); r.wk = WK.finish(r); }
  const w = r.wk, n = WK.tries(r.ch.week), live = r.ch.week === WK.week(), p = !w.fun && live && WK.place(WK.rows('rows')), foot = polBtn('bsdone', 'Scores') + polBtn('bsbox', 'Box score') + (live ? polBtn('bsretry', n ? `Try again (${n} left)` : 'Play for fun', 'v2primary') : '');
  const note = w.fun ? 'Just for fun, this one does not count.' : w.top ? 'Your best score this week.' : `Your best is still ${wkNum(WK.mine(r.ch.week).best.score)}.`;
  return old().replace(/<h1>[^<]*<\/h1>/, () => `<h1>${wkNum(w.score)} points</h1>`).replace('<div class="bs-score">', () => `<p class="bs-note">${note}${p ? ` You are ${wkNth(p[0])} of ${p[1]} with your friends.` : ''}</p><div class="bs-score">`).replace(/<div class="bs-goals">[\s\S]*?<\/div><\/div>/, () => `<div class="bs-goals wk-sum">${w.rows.map(([t, v], i) => `<div class="${i < 3 && v ? 'on' : ''}"><i>${i < 3 ? '★' : ''}</i><span>${esc(t)}</span><small>${v < 0 ? '−' : ''}${wkNum(Math.abs(v))}</small></div>`).join('')}</div>`).replace(/<footer class="v2foot">[\s\S]*<\/footer>/, () => `<footer class="v2foot">${foot}</footer>`);
}; }

// ---- the way in: a band on the title page and on the challenges page ----
function wkBand(from = '') { const ch = WK.get(), t = bsTeams(ch.l)[ch.mine], m = WK.mine(), p = WK.place(WK.rows('rows')); return `<button class="wk-band" data-a="weekly${from && '|' + from}" style="--tc:${t.c1};--tc2:${t.c2}">${helmet(t, 56)}<span><small>Weekly challenge</small><b>${esc(ch.n)}</b></span><em>${m.best ? `${wkNum(m.best.score)} points${p ? `, ${wkNth(p[0])} of ${p[1]}` : ''}` : wkTries(WK.tries())}<br>${WK.left()}</em>${hsIcon('go')}</button>`; }
{ const old = v2ModePage; v2ModePage = function () { const h = old(); return C271_LEAGUES[UI.c271League] ? h : h.replace('</main>', () => wkBand() + '</main>'); }; }
{ const old = bsChallenges; bsChallenges = function () { return old().replace('<div class="bs-day">', () => wkBand('ch') + '<div class="bs-day">'); }; }
{ const old = hsPage; hsPage = function (sheet, h1) { if (!sheet || h1 !== 'Weekly challenge') return old(sheet, h1); const ch = WK.get(), ts = bsTeams(ch.l), a = ts[ch.mine], b = ts[ch.foe]; return { pic: ch.l, sides: [{ c1: a.c1, c2: a.c2 }, { c1: b.c1, c2: b.c2 }], t: esc(a.city), d: 'against ' + esc(b.city) }; }; }
if (!L && $('#game').hidden) { titleScreen(); WK.load(); }
