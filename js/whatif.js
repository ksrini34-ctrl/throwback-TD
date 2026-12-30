// What-if seasons: a franchise that starts in the middle of something, with a goal. You pick the situation, then the team.
// Everything up to that moment is played by the engine, with real box scores and standings, and your own results come out the way
// the situation asks for. After that it is a normal franchise: L.wif only remembers the goal and whether it is decided.
//  - One situation is one line in WI. how: the results so far, W and L; mix: in any order. go and more: the goal and the harder extra goal, see
//    wiState. set: what else happened, it returns the lines you read before you start.
//  - UI.nw.wi is the situation you are setting up. It is only set on the way from the list to the team and the start.
//  - What you have made is kept in localStorage `td39-whatif`, apart from the saves, like the exhibition stars.
const wiRep = (w, l) => 'W'.repeat(w) + 'L'.repeat(l);
const WI_PARTS = [['mid', 'In the middle of it'], ['late', 'Down the stretch'], ['new', 'From Week 1']];
const WI = [
  { id: 'sink', part: 'mid', n: 'Two and seven', big: '2-7', how: wiRep(2, 7), mix: 1, own: 1, d: 'Half the season is gone and so is nearly every excuse.', go: ['in'], more: ['pw', 1] },
  { id: 'zero', part: 'mid', n: 'Still no win', big: '0-5', how: wiRep(0, 5), own: 0, d: 'Five games, five losses. The season is not over yet.', go: ['in'], more: ['div'] },
  { id: 'hurt', part: 'mid', n: 'Next man up', big: '6-2', how: wiRep(6, 2), mix: 1, own: 2, d: 'You are winning, and your quarterback just went down for the year.', go: ['in'], more: ['pw', 1], set: () => wiLoseQB() },
  { id: 'ward', part: 'mid', n: 'Hospital ward', big: '5-3', how: wiRep(5, 3), mix: 1, own: 2, d: 'Six of your best starters are out for weeks. Hold on until they are back.', go: ['in'], more: ['div'], set: () => wiWard() },
  { id: 'deal', part: 'mid', n: 'Buy or sell', big: '5-5', how: wiRep(5, 5), mix: 1, own: 2, d: 'The trade deadline is right here, and you are neither good nor bad.', go: ['pw', 1], more: ['champ'] },
  { id: 'best', part: 'mid', n: 'Nobody has beaten you', big: '9-0', how: wiRep(9, 0), own: 3, d: 'Nine games, nine wins. Now everybody wants to be the first.', go: ['run'], more: ['champ'] },
  { id: 'fall', part: 'late', n: 'The collapse', big: '8-5', how: wiRep(8, 5), own: 3, d: 'You were 8-0. You have not won since.', go: ['in'], more: ['pw', 2] },
  { id: 'push', part: 'late', n: 'Three weeks left', big: '7-7', how: wiRep(7, 7), mix: 1, own: 2, d: 'Three games to go and no room for a bad one.', go: ['in'], more: ['pw', 1] },
  { id: 'spoil', part: 'late', n: 'Nothing to lose', big: '3-10', how: wiRep(3, 10), mix: 1, own: 0, d: 'The playoffs are gone. Four games are left to show who should be back next year.', go: ['wins', 6], more: ['wins', 7] },
  { id: 'last', part: 'late', n: 'Last ones in', big: '10-7', how: wiRep(10, 7), mix: 1, po: 1, own: 3, d: 'The regular season is over and you just made it. Everybody from here on is better rested or better seeded.', go: ['final'], more: ['champ'] },
  { id: 'sale', part: 'new', n: 'Fire sale', big: '0-0', how: '', own: 0, d: 'The front office traded your three best players for draft picks, a week before the opener.', go: ['wins', 9], more: ['in'], set: () => wiSale() },
  { id: 'now', part: 'new', n: 'Win it now', big: '0-0', how: '', own: 4, d: 'Two stars arrived, and every draft pick you had went the other way. It has to be this year.', go: ['final'], more: ['champ'], set: () => wiNow() },
];
const wiOf = id => WI.find(x => x.id === id), WI_KEY = 'td39-whatif';
const wiGoalT = ([k, n]) => ({ in: 'Make the playoffs', div: 'Win your division', run: 'Finish the regular season unbeaten', wins: `Get to ${n} wins`, pw: n === 1 ? 'Win a playoff game' : `Win ${n} playoff games`, final: `Reach the ${TITLE_GAME}`, champ: `Win the ${TITLE_GAME}` })[k];

// ---- what else happened ----
const wiTop = f => roster(me()).filter(p => healthy(p) && !p.res && p.pos !== 'K' && !p.nflExtra && !p.nflPractice && f(p)).sort((a, b) => raw(b) - raw(a)), wiWho = p => `${full(p)} (${spotOf(p)}, ${ovrT(p)})`;
function wiFill() { // the best healthy reserve takes an empty spot, then the best free agent the cap allows
  for (const pos of POS) for (let i = 0; i < 9 && activeUp(me(), pos) < LIMIT[pos]; i++) {
    const up = roster(me()).filter(p => p.pos === pos && p.res && healthy(p) && !p.nflPractice).sort((a, b) => raw(b) - raw(a))[0]; if (!up) break;
    const out = roster(me()).find(p => p.pos === pos && !p.res && !healthy(p)); up.res = false; if (out && activeN(me(), pos) > LIMIT[pos]) out.res = true;
  }
  fillHoles(me()); bestLineup(1); fixNumbers(); NEED.key = '';
}
function wiLoseQB() { // the best one you have, hurt already or not. Whoever steps in is a real backup
  const q = roster(me()).filter(p => p.pos === 'QB' && !irYear(p) && !p.nflExtra).sort((a, b) => raw(b) - raw(a))[0]; if (!q) return []; q.ir = L.year; delete q.irg; q.res = true; q.inj = { n: 'season-ending knee injury', w: 24, t: 10, r: 1, fresh: 1 };
  if (!roster(me()).some(p => p.pos === 'QB' && healthy(p) && !p.nflPractice)) { const f = faPool().filter(p => p.pos === 'QB' && healthy(p)), b = f.find(p => ovrOf(raw(p)) <= Math.min(70, ovrOf(raw(q)) - 5)) || f.at(-1); if (b) { signTo(b, me(), 1, 1); b.res = false; } } // faPool: best first
  wiFill(); const b = lineup(me()).QB[0]; news(`${full(q)} is out for the season with a knee injury.`, { p: q.id, big: 1, bad: 1 }); return [`Out for the year: ${wiWho(q)}.`, ...(b && !b.rand ? [`Your quarterback now: ${wiWho(b)}.`] : [])];
}
function wiWard() {
  const kind = ['ankle injury', 'knee injury', 'hamstring injury', 'shoulder injury', 'groin injury', 'foot injury'], used = {}, a = [];
  for (const p of wiTop(p => p.pos !== 'QB')) { if (a.length === 6) break; if (used[p.pos]) continue; used[p.pos] = 1; const w = ri(4, 6); p.inj = { n: kind[a.length], w, t: w, r: 1, fresh: 1 }; a.push(p); }
  wiFill(); news(`${andList(a.map(nm))} are all out for weeks.`, { big: 1, bad: 1 }); return [`Out: ${a.map(p => `${wiWho(p)} ${p.inj.w} weeks`).join(', ')}.`];
}
function wiMove(p, to) { p.tid = to; p.lastTid = to; p.res = false; p.blk = false; p.neg = null; p.morale = 70; }
function wiSwapCap(tid) { let n = 0; while (capRoom(tid) < 0 && n++ < 40) { const p = roster(tid).filter(p => p.con?.sal > 3).sort((a, b) => b.con.sal - market(b) - a.con.sal + market(a))[0]; if (!p) break; p.con.sal = Math.max(1.5, Math.round((p.con.sal - Math.min(4, Math.max(.1, -capRoom(tid)))) * 100) / 100); } }
function wiSale() {
  const a = wiTop(p => p.pos !== 'QB').slice(0, 3), out = [], used = new Set([me()]);
  for (const p of a) {
    const to = L.teams.filter(t => !used.has(t.id) && t.div * 2 + t.conf !== T(me()).div * 2 + T(me()).conf).sort((x, y) => capRoom(y.id) - capRoom(x.id))[ri(0, 5)]; used.add(to.id); wiMove(p, to.id); tidyTeam(to.id); wiSwapCap(to.id);
    const k = L.picks.filter(k => k.own === to.id && k.r < 3 && k.y === L.year + 1).sort((x, y) => x.r - y.r).slice(0, 2); for (const x of k) x.own = me(); out.push(`${wiWho(p)} to ${tname(to.id)} for ${andList(k.map(pickName)) || 'cash'}`); news(`Trade: ${tname(me())} send ${full(p)} to ${tname(to.id)} for ${andList(k.map(pickName)) || 'cash'}.`, { p: p.id, big: 1 });
  }
  wiFill(); return [`Traded away: ${out.join('; ')}.`];
}
function wiNow() {
  const got = [], used = new Set([me()]), ks = L.picks.filter(k => k.own === me()), n = ks.length;
  for (let i = 0; i < 2; i++) { // the position where a star helps the most, and never the quarterback
    const low = k => Math.min(...lineup(me())[k].map(p => p.rand ? 1 : raw(p))), c = L.teams.filter(t => !used.has(t.id)).flatMap(t => roster(t.id)).filter(p => healthy(p) && !p.res && !['QB', 'K'].includes(p.pos) && !p.nflExtra && ovrOf(raw(p)) >= 86 && !got.some(x => x[0].pos === p.pos)).sort((x, y) => raw(y) - low(y.pos) - raw(x) + low(x.pos)), p = c[ri(0, Math.min(3, c.length - 1))]; if (!p) break;
    const from = p.tid, mine = lineup(me())[p.pos].filter(x => !x.rand).sort((x, y) => raw(x) - raw(y))[0]; used.add(from); wiMove(p, me()); if (mine) wiMove(mine, from); got.push([p, from]);
  }
  ks.forEach((k, i) => { if (got.length) k.own = got[i % got.length][1]; }); wiFill(); fitMine(); for (const [, t] of got) { tidyTeam(t); fillHoles(t); wiSwapCap(t); } wiSwapCap(me());
  for (const [p, t] of got) news(`Trade: ${tname(me())} get ${full(p)} from ${tname(t)}. The price is every draft pick they had.`, { p: p.id, big: 1 }); return got.length ? [`New: ${got.map(([p]) => wiWho(p)).join(' and ')}.`, `Gone: all ${n} of your draft picks for the next two years.`] : [];
}

// ---- playing up to that moment ----
// The engine plays your game again until the right team wins. If that team hardly ever would, it gets a growing push.
function wiGame(g, win) {
  const po = L.phase === 'post', i = g.h === me() === win ? 0 : 1; let G;
  for (let n = 0; n < 60; n++) { G = newGame(g.h, g.a, { po }); if (n > 6) G.tm[i].adv = (G.tm[i].adv || 0) + (n - 6) * .08; simOut(G); if (G.sc[i] > G.sc[1 - i]) break; } bookResult(g, G);
}
const wiPlayed = () => { const t = T(me()); return t.w + t.l + t.t; }, wiRec = () => recStr(T(me()));
function wiReady(s) { // the moment you take over
  for (const p of Object.values(L.pl)) { delete p.um; if (inMe(p)) { p.morale = clamp(p.morale, 50, 85); p.sy = L.year; p.nt = p.sg = 0; } }
  if (s.how) { Object.assign(L, { auto: 0, inbox: [], soon: [], bets: [], promises: [], tlog: [], last: null, ach: {}, riv: {}, rep: 50 }); L.news = L.news.filter(x => !/keys to you|\bsince you\b|^"/.test(x.x)); delete L.show; delete L.wk; }
  const note = s.set ? s.set() : []; if (rosterProblem()) wiSwapCap(me());
  L.wif = { id: s.id, y: L.year, tid: me(), r: [0, 0], note }; news(`${s.n}: you take over ${s.po ? 'for the playoffs' : s.how ? `at ${wiRec()}` : 'before the opener'}. ${wiGoalT(s.go)}.`, { big: 1 });
}
// Building one takes a few seconds, so it goes a week at a time and the page stays alive. on() says whether anybody still waits for it.
const WIF = { job: 0, made: {}, over: '' }, wiOpt = () => UI.wiOpt ||= { real: true, diff: UI.nw?.diff ?? 1, gd: UI.nw?.gd ?? 1 }, wiKey = tid => [UI.nw.wi, tid, wiOpt().real, wiOpt().diff, wiOpt().gd].join();
const wiNw = (tid, wi) => ({ ...UI.nw, ...wiOpt(), tid, wi, start: 1, when: 0, chal: 0, today: false, fan: false });
async function wiMake(s, tid, on, tick) {
  const o = { L: null, id: 1 }, nw = wiNw(tid, s.id), step = f => { // the league is only open during a step
    const was = [L, NEXT_ID, R23.seedReal, UI.modePick, UI.step, UI.nw, POL.batch]; [L, NEXT_ID, R23.seedReal, UI.modePick, UI.step, UI.nw, POL.batch] = [o.L, o.id, nw.real, 'franchise', 'setup', nw, 1]; NEED.key = '';
    try { return f(); } finally { o.L = L; o.id = NEXT_ID; [L, NEXT_ID, R23.seedReal, UI.modePick, UI.step, UI.nw, POL.batch] = was; NEED.key = ''; }
  }, rest = () => new Promise(k => setTimeout(k, 0));
  for (let round = 0; round < 8; round++) { // for the playoffs it is played again, with one more win every second time, until the team is in
    let how = s.mix ? shuffle([...s.how]) : [...s.how]; for (let i = how.length - 1, n = round >> 1; i >= 0 && n > 0; i--) if (how[i] === 'L') { how[i] = 'W'; n--; }
    await rest(); if (!on()) return null; step(() => { createLeague(tid, nw.diff, nw.gd, nw.start); if (s.how) { L.auto = 1; kickoffSeason(); } });
    for (let n = 0, more = !!s.how; more && n < 20; n++) { tick(step(() => L.week)); await rest(); if (!on()) return null; more = step(() => { const g = myGame(); if (g) wiGame(g, how[wiPlayed()] === 'W'); finishWeek(); return L.phase === 'reg' && (s.po || wiPlayed() < how.length); }); }
    if (!s.po || step(() => L.seeds.flat().includes(me()))) break;
  }
  step(() => wiReady(s)); return o;
}
{ const old = createLeague; createLeague = function (...a) { const o = UI.wiGo; if (!o) return old(...a); UI.wiGo = null; L = o.L; NEXT_ID = o.id; L.created = Date.now(); return L; }; } // ACT.begin takes the one you looked at
{ const old = preseasonStories; preseasonStories = function (...a) { if (!L?.wif || L.wif.y !== L.year || L.phase === 'pre') return old(...a); setGoals(); L.goal.k = wiOf(L.wif.id).own; }; }

// ---- is it made? 1 yes, -1 no, 0 still open ----
function wiState([k, n]) {
  const t = T(me()), reg = L.phase === 'reg' || L.phase === 'pre', left = 17 - wiPlayed(); if (k === 'wins') return t.w >= n ? 1 : !reg || t.w + left < n ? -1 : 0; if (k === 'run') return t.l || t.t ? -1 : reg ? 0 : 1;
  if (reg) return 0; if (k === 'div') return standings(t.conf).divs[t.div][0].id === t.id ? 1 : -1;
  const inn = L.seeds.flat().includes(t.id); if (!inn || k === 'in') return inn ? 1 : -1;
  const gs = L.po.flat().filter(g => g.hs !== undefined && (g.h === t.id || g.a === t.id)), won = gs.filter(g => (g.h === t.id) === (g.hs > g.as)).length, out = won < gs.length || L.phase === 'off';
  if (k === 'pw') return won >= n ? 1 : out ? -1 : 0; if (k === 'champ') return L.phase !== 'off' ? out ? -1 : 0 : L.champ === t.id ? 1 : -1;
  return (L.po[3] || []).some(g => g.h === t.id || g.a === t.id) ? 1 : out ? -1 : 0;
}
const wiOn = () => { const w = L?.wif; return !!w && !L.online && w.y === L.year && w.tid === me() && !!wiOf(w.id); };
const wiBook = () => { try { return JSON.parse(localStorage.getItem(WI_KEY)) || {}; } catch (e) { return {}; } };
function wiNote(id, f) { const b = wiBook(); f(b[id] ||= { n: 0, s: 0 }); try { localStorage.setItem(WI_KEY, JSON.stringify(b)); } catch (e) {} }
function wiCheck(label) { // after every week
  if (!wiOn() || L.auto) return; const w = L.wif, s = wiOf(w.id), was = w.r.join();
  if (!w.r[0]) w.r[0] = wiState(s.go); if (w.r[0] < 0) w.r[1] = -1; else if (!w.r[1]) w.r[1] = wiState(s.more); if (w.r[0] === 0) w.r[1] = 0; // the extra goal only counts on top of the goal
  if (w.r.join() === was) return; w.at = label; w.rec = wiRec(); w.show = 1; const n = w.r[0] > 0 ? w.r[1] > 0 ? 2 : 1 : 0;
  if (n) wiNote(w.id, x => { if (n > x.s) Object.assign(x, { s: n, t: tname(me()), c1: T(me()).c1, c2: T(me()).c2 }); });
}
{ const old = finishWeek; finishWeek = function (...a) { const label = weekLabel(), r = old(...a); try { wiCheck(label); } catch (e) { console.error('What-if', e); } return r; }; }

// ---- the page with all of them, then the team ----
const wiMark = (ok, x) => `<span class="wig ${ok > 0 ? 'on' : ok < 0 ? 'no' : ''}"><i aria-hidden="true">${ok > 0 ? '✓' : ok < 0 ? '✗' : ''}</i>${x}</span>`;
function wiPage() {
  const b = wiBook(), o = wiOpt(), done = WI.filter(s => b[s.id]?.s).length, seg = (k, list, v) => cxSeg('wiopt|' + k, list, v);
  const card = s => { const x = b[s.id] || { n: 0, s: 0 }; return `<button class="wic ${x.s ? 'done' : ''}" data-a="wigo|${s.id}" ${x.s && x.c1 ? `style="--tc:${esc(x.c1)};--tc2:${esc(x.c2)}"` : ''}><strong>${s.big}</strong><span class="wit"><b>${s.n}</b><em>${s.d}</em></span><span class="wigs">${wiMark(x.s > 0, wiGoalT(s.go))}${wiMark(x.s > 1, 'Extra: ' + wiGoalT(s.more).replace(/^./, c => c.toLowerCase()))}</span>${x.s ? `<small>Made with ${esc(x.t)}</small>` : x.n ? `<small>${x.n} ${x.n === 1 ? 'try' : 'tries'} so far</small>` : ''}</button>`; };
  return v2Shell('What-if seasons', '', `<div class="wiopts">${cxRow('Players', '', seg('real', ['Made up', 'Real'], +o.real))}${cxRow('Games you play', '', seg('diff', DIFF.map(d => d.n), o.diff))}${cxRow('Trades and contracts', '', seg('gd', DIFF.map(d => d.n), o.gd))}</div>`
    + WI_PARTS.map(([k, n]) => `<section class="wis"><h2>${n}</h2><div class="wics">${WI.filter(s => s.part === k).map(card).join('')}</div></section>`).join(''), v2Button('wiback', 'Back') + (done ? `<span class="widone">${done} of ${WI.length} made</span>` : ''));
}
{ const old = titleScreen; titleScreen = function () { if (L || UI.step !== 'wif') return old(); theme(); $('#app').innerHTML = wiPage(); hsDress('#app'); }; }
{ const old = hsPage; hsPage = function (sheet, h1) { const s = !sheet && wiOf(UI.nw?.wi); if (!sheet && UI.step === 'wif') return { steps: ['Situation', 'Team'], i: 0 }; return s && UI.step === 'team' ? { steps: ['Situation', 'Team'], i: 1, pic: 'franchise', t: `${s.big}: ${s.n}`, d: wiGoalT(s.go) } : old(sheet, h1); }; }
function wiShow(tid) { // the team as you would get it. Built once, then kept for a while
  const s = wiOf(UI.nw.wi), d = TEAM_DATA[tid], t = { city: d[0], name: d[1], c1: d[3], c2: d[4] }, key = wiKey(tid), job = ++WIF.job, goals = `<p class="wiask">${wiMark(0, wiGoalT(s.go))}${wiMark(0, 'Extra: ' + wiGoalT(s.more).replace(/^./, c => c.toLowerCase()))}</p>`, o = { sub: `${s.n}, ${tpDiv(tid)}`, yes: '' };
  const on = () => WIF.job === job && !L && !$('#modal').hidden && !!$('.tpdlg'), over = WIF.over ? '<p class="fonote">This takes the place of the season you just played with this situation.</p>' : '';
  const ready = m => { TP.kind = 'own'; TP.tid = tid; tpShow(t, { ...o, sub: `${o.sub}${m.rec ? ', ' + m.rec : ''}`, yes: 'Start with ' + tpName(t), body: goals + over + m.note + m.body }); };
  TP.kind = 'own'; TP.tid = tid; if (WIF.made[key]) return ready(WIF.made[key]);
  const bar = `<div class="tpwait wiwait"><p role="status">${s.how ? 'Playing the season up to here…' : 'Looking at the team…'}</p>${s.how ? '<div class="wibar"><i></i></div>' : ''}</div>`, all = s.po ? 18 : s.how.length + 1;
  tpShow(t, { ...o, body: goals + bar });
  setTimeout(() => wiMake(s, tid, on, w => { const p = $('.wiwait p'), i = $('.wibar i'); if (p) p.textContent = `Playing Week ${w}…`; if (i) i.style.width = Math.min(100, w / all * 100) + '%'; }).then(m => {
    if (!m) return; const k = Object.keys(WIF.made); if (k.length > 2) delete WIF.made[k[0]]; // whole leagues, so only a few
    Object.assign(m, tpIn(m, tid, () => ({ rec: L.phase === 'pre' ? '' : `${wiRec()}, ${L.phase === 'post' ? `No. ${L.seeds[T(tid).conf].indexOf(tid) + 1} seed` : 'Week ' + L.week}`, note: L.wif.note.map(x => `<p class="fonote">${esc(x)}</p>`).join(''), body: tpTeam(tid) }))); WIF.made[key] = m; if (on()) ready(m);
  }).catch(e => { console.error('What-if', e); if (on()) tpShow(t, { ...o, body: goals + '<p class="tpwait">This one could not be set up. Try another team.</p>' }); }), 30);
}
{ const old = tpFranchise; tpFranchise = function (tid) { return UI.nw?.wi ? wiShow(tid) : old(tid); }; }
{ const old = ACT.begin; ACT.begin = () => {
  const s = wiOf(UI.nw?.wi), m = s && WIF.made[wiKey(UI.nw.tid)]; if (!s) return old(); if (!m) { UI.step = 'team'; return titleScreen(); }
  const was = UI.nw, tid = was.tid, back = WIF.over; if (back && localStorage.getItem(back)) ACT.dodel(back); if (!freeSlot()) { UI.step = 'team'; titleScreen(); return nope('All six save slots are occupied. Delete a save first.'); }
  UI.nw = wiNw(tid, s.id); UI.modePick = 'franchise'; UI.step = 'setup'; UI.wiGo = m; WIF.made = {}; WIF.over = ''; WIF.job++;
  try { return old(); } finally { UI.wiGo = null; delete was.wi; delete was.dice; UI.nw = was; if (L?.wif) { wiNote(s.id, x => x.n++); if (back) toast('Started over.'); } }
}; }
// The way back from the team page, with the button or Escape, leads to the situations.
for (const k of ['cu', 'step']) { const old = ACT[k]; ACT[k] = (...a) => !L && UI.step === 'team' && UI.nw?.wi && a[0] !== 'team' ? ACT.wif() : old(...a); }
{ const old = Menus.back; Menus.back = function () { if (!L && UI.step === 'wif' && $('#modal').hidden) { ACT.wiback(); return true; } return old.call(this); }; }
Object.assign(ACT, {
  wif() { if (L) return; if (!freeSlot()) return nope('All six save slots are occupied. Delete a save first.'); UI.nw ||= { tid: 5, diff: 1, gd: 1, start: 1 }; delete UI.nw.wi; WIF.over = ''; WIF.job++; UI.modePick = 'franchise'; UI.step = 'wif'; titleScreen(); },
  wiback() { UI.step = ''; WIF.made = {}; ACT.v2hub(); },
  wiopt(k, v) { if (L) return; const y = $('.v2body')?.scrollTop; wiOpt()[k] = k === 'real' ? !!+v : +v; WIF.made = {}; titleScreen(); if ($('.v2body')) $('.v2body').scrollTop = y || 0; },
  wigo(id) { if (L || !wiOf(id)) return; UI.nw.wi = id; UI.step = 'team'; titleScreen(); },
  wiagain() { // same situation, same team, a new league. The old save goes only when the new one starts
    const w = L?.wif, k = slot; if (!w) return; UI.wiOpt = { real: !!L.realRoster, diff: L.diff, gd: L.gd }; closeModal(); ACT.newgame(); if (L) return; UI.c271League = 'nfl'; UI.nw ||= { tid: 5, diff: 1, gd: 1, start: 1 }; UI.nw.wi = w.id; UI.modePick = 'franchise'; UI.step = 'team'; WIF.over = k; titleScreen(); wiShow(w.tid);
  },
  wimore() { closeModal(); ACT.newgame(); if (L) return; UI.c271League = 'nfl'; ACT.wif(); },
  wiopen() { wiResult(); },
});
{ const old = v2ModePage; v2ModePage = function () { const h = old(), n = WI.filter(s => wiBook()[s.id]?.s).length; return h.includes('data-a="tt303today"') ? h.replace('</div><div class="hsrow n', () => `<button class="hsgo hstoday" data-a="wif"><span class="hsweek"><small>From</small>2-7</span><span><small>Franchise</small><b>What-if seasons</b><em>${n ? `${n} of ${WI.length} made` : 'Take over in trouble, with a goal to reach'}</em></span>${hsIcon('go')}</button></div><div class="hsrow n`) : h; }; }

// ---- during the season ----
function wiWhere([k, n], r) { // where the goal stands
  const t = T(me()); if (r) return r > 0 ? 'Made' : 'Missed'; if (k === 'wins') return `${t.w} of ${n} wins`; if (L.phase === 'pre') return 'Season starts now'; if (k === 'run') return `${17 - wiPlayed()} games to go`; if (L.phase === 'post') return weekLabel();
  const S = standings(t.conf); if (k === 'div') { const a = S.divs[t.div], i = a.indexOf(t); return i ? `${ciOrd(i + 1)}, ${slBack(a[0], t) === '-' ? 'level with first' : slBack(a[0], t) + ' behind'}` : 'In first place'; }
  const i = S.seeds.indexOf(t), g = slBack(S.seeds[6], t); return i < 7 ? `In for now, No. ${i + 1} seed` : g === '-' ? 'Just outside' : `${g} ${g === '1' ? 'game' : 'games'} back`;
}
const wiRows = () => { const w = L.wif, s = wiOf(w.id), at = [s.go, s.more].map((g, i) => wiWhere(g, w.r[i])); if (at[0] === at[1] && !w.r[1]) at[1] = 'After that'; return [s.go, s.more].map((g, i) => `<div class="wirow ${w.r[i] > 0 ? 'on' : w.r[i] < 0 ? 'no' : ''}"><span>${i ? 'Extra: ' + wiGoalT(g).replace(/^./, c => c.toLowerCase()) : wiGoalT(g)}</span><b>${at[i]}</b></div>`).join(''); };
{ const old = goalPanel; goalPanel = function () { return (wiOn() ? `<button class="msg wipn" data-a="wiopen"><span class="grow"><small>What if: ${wiOf(L.wif.id).n}</small>${wiRows()}</span></button>` : '') + old(); }; }
function wiResult() {
  if (!wiOn()) return; const w = L.wif, s = wiOf(w.id), t = T(me()), [a, b] = w.r, h = a < 0 ? 'Not this time' : b > 0 ? 'You did it all' : a > 0 ? 'You did it' : s.n;
  const x = a < 0 ? `${w.rec ? `${esc(tname(t))} finished this one at ${w.rec}.` : ''} You can play on, or go back to the start of the situation.` : b > 0 ? 'Both goals made. The franchise is yours for as long as you want.' : a > 0 ? b < 0 ? 'The goal is made. The extra one got away.' : 'The goal is made. The extra one is still open.' : s.d;
  modal(`<div class="wires"><div class="wirh" style="--tc:${t.c1}">${helmet(t, 84)}<div><small>${a ? `${s.n}, ${esc(w.at)}` : 'What-if season'}</small><h2>${h}</h2></div></div><p>${x}</p>${wiRows()}<div class="row end">${a ? btn('wimore', 'Other situations') : ''}${btn('wiagain', 'Start over')}${btn('close', a && b ? 'Play on' : 'Keep going', 'go')}</div></div>`);
}
let wiTimer; // the result opens once, as soon as nothing else is on the screen
function wiSoon() { clearTimeout(wiTimer); if (!L?.wif?.show || !wiOn()) return; wiTimer = setTimeout(() => { if (!wiOn() || !L.wif.show) return; if (L.auto || L.live || POL.batch || Tut.on || !$('#modal').hidden || !$('#game').hidden || pendingMoment()) return wiSoon(); delete L.wif.show; save(); wiResult(); }, 350); }
{ const old = render; render = function (...a) { const r = old(...a); wiSoon(); return r; }; }
