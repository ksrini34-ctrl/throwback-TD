// My Career: leaving a game early, and having a voice.
// 1. When your quarterback is hurt or pulled in the middle of a game, the backup finishes it and you watch. Same in college.
// 2. Once the head coach trusts you, he asks what you think. He makes the final call, and he remembers how your advice worked out.

// ==== leaving the game ====
// G.you: { why: 'hurt' | 'bench', b: the backup, q, t: when, told: you have seen the card }. It is saved with the game.
const yourQB = () => !L || R23.ex ? null : L.collegeCareer ? P(L.collegeCareer.pid) : L.mode === 'player' && L.career && !L.career.done ? v2QB() : null;
const yourSide = G => !G || G.my < 0 || G.tut || G.h > 31 && !L.college || !yourQB() ? -1 : G.h === me() ? 0 : G.a === me() ? 1 : -1;
const nextQB = () => { const p = yourQB(); return roster(me()).filter(q => q.pos === 'QB' && q !== p && healthy(q)).sort((a, b) => raw(b) - raw(a))[0]; };
const bossName = () => cname(T(me()).coach), sayTrust = () => { const c = L.collegeCareer; return c ? clamp(52 + ((c.depthScore ?? 0) - (c.depthNeed ?? 0)) * 20, 25, 85) : qbReady()?.tr ?? 50; };
function playQB(q) { // puts one man at quarterback until the depth chart is set again before the next game
  if (L.college) { const t = T(me()); t.cDepth ||= {}; t.cDepth.QB = [q.id]; } else for (const x of roster(me())) if (x.pos === 'QB') x.res = x !== q;
}
// Who plays right now: you, unless you are out of this game. If the backup goes down too, a healthy starter who was pulled comes back in.
function seatQB(G, i) {
  const p = yourQB(), down = G.you?.b && !healthy(P(G.you.b)); let q = G.you ? nextQB() : p; if (G.you?.why === 'bench' && (!q || down)) { q = p; G.you = null; (G.told ||= []).push(`${bossName()} sends you back in`); } if (q) playQB(q); if (G.you) G.you.b = q?.id || 0; subOut(G, i);
}
function leaveGame(G, i, why) {
  const p = yourQB(); if (G.you || !p) return; G.you = { why, q: G.q, t: G.t, d: G.sc[i] - G.sc[1 - i] }; seatQB(G, i); const b = P(G.you.b);
  if (why === 'bench') { const x = `${full(p)} is pulled in ${G.q > 4 ? 'overtime' : 'quarter ' + G.q}. ${b ? full(b) : 'The backup'} finishes the game.`; say(G, x, 1); news(x, { p: p.id, bad: 1 }); }
  else say(G, `${nm(p)} leaves with ${/(ribs|spasms)$/.test(p.inj.n) ? '' : /^[aeiou]/.test(p.inj.n) ? 'an ' : 'a '}${p.inj.n}. ${b ? nm(b) : 'A backup'} comes in`, 1);
}
function backIn(G, i) { G.you = null; G.stay = 1; playQB(yourQB()); subOut(G, i); }
{
  const old = hurtPlay; hurtPlay = function (G, r) {
    const i = yourSide(G); if (i < 0) return old(G, r); const p = yourQB(), was = G.tm[i].lu.QB[0].id; old(G, r); if (was === p.id && G.poss === i && healthy(p) && ['pass', 'inc', 'int'].includes(r.k) && chance(.0004 * injRisk(p))) injure(p, 1); // now and then he is hit as he throws
    if (was === p.id && !healthy(p)) { G.told = (G.told || []).filter(x => !x.startsWith(nm(p) + ' is hurt')); leaveGame(G, i, 'hurt'); } else if (G.you && G.tm[i].lu.QB[0].id !== G.you.b) seatQB(G, i);
  };
}
// ---- pulled for playing badly ----
// How the day looks from the sideline: turnovers and sacks against points and yards. Trust and the gap to the backup buy patience.
const badDay = s => (s.pin || 0) * 1.6 + (s.fum || 0) * .8 + (s.psk || 0) * .3 - ((s.ptd || 0) + (s.rtd || 0)) * 1.5 - ((s.py || 0) + (s.ry || 0)) / 100;
function patience() { const p = yourQB(), b = nextQB(), young = L.college ? 0 : grace(); return 2.6 + (sayTrust() - 40) * .045 + clamp(raw(p) + young - raw(b), -.5, 1.5) * .8 - (!L.college && opt('car') === 2 ? .6 : 0); }
// Looked at once after each of your drives. The coach warns you first, by getting the backup ready.
function benchCheck(G) {
  const i = yourSide(G); if (i < 0 || G.you || G.over) return ''; const was = G.had; G.had = G.poss; if (was !== i || G.poss === i || G.q > 4 || G.q === 4 && G.t < G.Q * .12) return '';
  if (!L.college && !opt('car') || !nextQB()) return ''; const p = yourQB(), s = G.box[p.id]; if (!s || G.sc[i] >= G.sc[1 - i] || (s.pa || 0) + (s.psk || 0) < 10 && (s.pin || 0) < 3) return '';
  const bad = badDay(s), max = patience(); if (G.warm !== undefined && bad > max && (!G.stay || bad >= G.warm)) { G.warm = bad; leaveGame(G, i, 'bench'); return 'out'; }
  if (bad > max - .9 && G.warm === undefined) { G.warm = bad; return 'warm'; } return '';
}
{
  const old = simStep; simStep = function (G) { const out = old(G); if (G.my >= 0 && !G.played) benchCheck(G); return out; };
}
// ---- the card, and watching the rest ----
const askIn = () => sayLevel() > 0 && !Game.G.stay, inOdds = G => { const p = yourQB(); return G.you.why === 'hurt' ? injOf(p)?.[5] ? clamp(.35 + (sayTrust() - 60) * .012 - Math.max(0, p.inj.w - 2) * .12, .05, .85) : 0 : clamp(.3 + (sayTrust() - 60) * .015, .1, .8); };
function subCard(G) {
  const p = yourQB(), y = G.you, b = P(y.b), who = b ? full(b) : 'a backup', odds = askIn() ? inOdds(G) : 0, hurt = y.why === 'hurt'; y.told = 1; UI.onClose = null;
  modal(`<div class="moment v2event"><small class="moment-kicker">${hurt ? 'INJURY' : 'BENCHED'}</small><h2>${hurt ? 'You are hurt' : 'You are pulled'}</h2><p>${hurt ? `${p.inj.n[0].toUpperCase() + p.inj.n.slice(1)}. The doctors expect you to miss ${wks(p.inj.w)}.` : `${esc(bossName())} has seen enough: ${esc(dayLine('QB', G.box[p.id] || {}))}.`} ${esc(who)} takes over.</p><div class="v2eventchoices">${odds ? `<button data-a="substay"><b>${hurt ? 'Tell him you can play' : 'Ask for one more drive'}</b><small>About ${Math.round(odds * 100)}% he agrees.${hurt ? ' You would be weaker, and it could get worse' : ''}</small></button>` : ''}<button data-a="close"><b>Watch from the sideline</b><small>${esc(who)} plays the rest of the game</small></button><button data-a="simrest"><b>Sim the rest</b><small>Go straight to the final score</small></button></div></div>`); UI.onClose = () => Game.next();
}
Game.act.substay = () => {
  const G = Game.G, i = yourSide(G); if (!G?.you || G.stay || !askIn()) return; const p = yourQB(), hurt = G.you.why === 'hurt', yes = compHash(['in', L.seed0, L.year, L.week, G.plays].join(':')) < inOdds(G); G.stay = 1;
  if (yes) { if (hurt) p.inj.play = 1; backIn(G, i); } closeModal(); toast(yes ? hurt ? `${bossName()}: "All right. Do not make me regret it."` : `${bossName()}: "One more drive. Show me something."` : `${bossName()} shakes his head. You are done for today.`);
};
const sat = G => !!G?.you && !Tut.on;
{
  const next = Game.next; Game.next = function (...a) {
    const G = this.G, i = Tut.on || !G ? -1 : yourSide(G); if (i < 0) return next.apply(this, a); clearTimeout(this.tm); if (!G.over) { sayResult(G, i); if (benchCheck(G) === 'warm') toast(`${bossName()} tells ${full(nextQB())} to warm up. You need a better drive.`); } if (!G.you || G.over) return next.apply(this, a);
    F.st = 'idle'; F.ents = []; F.ret = 0; this.paid = 0; this.tip(''); this.hud(); if (!G.you.told) { this.panel(''); this.keep(); this.tm = setTimeout(() => { if (Game.G === G && !$('#game').hidden) subCard(G); }, 450); return; }
    if (G.told?.length) toast(G.told.splice(0).join('. ')); if (G.newQ && G.q === 3) G.ht = 1; this.newQ(); this.keep(); if (G.ht) return this.halftime(); G.toss = 0; if (G.on) { G.on = 0; if (G.sc[i] < G.sc[1 - i] && G.t < 110 * G.spp / 28) { onside(G, i); checkClock(G); } } this.opp();
  };
  const step = Game.oppStep; Game.oppStep = function () {
    const G = this.G; if (!sat(G)) return step.call(this); const wait = (f, ms) => { clearTimeout(this.tm); if (!this.paused) this.tm = setTimeout(f, ms); }; if (!this.brk()) this.newQ(); if (G.over || this.brk()) { this.hud(); this.oppDraw(); return wait(() => this.next(), 800); }
    const n = G.log.length, had = G.poss, t = G.t, q = G.q; simStep(G); this.lg.push(...G.log.slice(n)); this.rollEnd(); if (G.q === q) this.roll(t); if (!sat(G)) return wait(() => this.next(), 800); this.hud(); this.oppDraw(had); const l = G.log.at(-1); if ((l?.big || G.poss !== had) && !G.over) this.keep(); if (l && G.log.length > n) SND.drive(l, this.mine); if (G.poss !== had) this.lg = this.lg.slice(-1); wait(() => this.oppStep(), this.beat(l));
  };
  const stop = Game.canStop; Game.canStop = function () { return !sat(this.G) && stop.call(this); }; // the coach handles the timeouts now
  // The stall guard in safety.js expects you to snap the ball on your own team's drives. From the sideline a stall means that no play has been run for a while.
  if (typeof Safe !== 'undefined') { const watch = Safe.watch; let seen = ''; Safe.watch = function () { const G = Game.G; if (!sat(G) || $('#game').hidden || !$('#panel .drive.full')) return watch.call(this); const at = [G.plays, G.log.length, G.t, G.poss].join(); this.quiet = document.hidden || Game.paused || G.over || !$('#modal').hidden || at !== seen ? 0 : this.quiet + 1; seen = at; if (this.quiet > 11) { this.quiet = 0; this.fail(new Error('The game stalled on the sideline')); } }; }
  // The panel for their drive also shows ours, seen from the other bench. had: who ran the play on screen.
  const draw = Game.oppDraw; Game.oppDraw = function (had) {
    const G = this.G; if (!sat(G)) return draw.call(this); const m = this.mine, ours = (had ?? G.poss) === m; this.mine = ours ? 1 - m : m; try { draw.call(this); } finally { this.mine = m; } const el = $('#panel .drive'); if (!el) return;
    if (ours) { const l = el.querySelector('.lastp'), g = l?.classList.contains('good'), b = l?.classList.contains('bad'); if (l && g !== b) { l.classList.toggle('good', b); l.classList.toggle('bad', g); } if (!this.lg.length && l) l.textContent = `${G.you.b ? nm(P(G.you.b)) : 'The backup'} leads the offense`; const [x, y] = el.querySelectorAll('.tdm span'); for (const s of [x, y]) if (s) s.firstChild.textContent = s.firstChild.textContent.replace(/^(Their|Your) best/, z => z === 'Their best' ? 'Your best' : 'Their best'); }
    el.insertAdjacentHTML('beforeend', `<p class="qs-side">${G.you.why === 'hurt' ? 'You are hurt' : 'You were pulled'} and watching. ${btn('simrest', 'Sim the rest', 'sm')}</p>`);
  };
  const hud = Game.hud; Game.hud = function () { hud.call(this); if (sat(this.G)) for (const b of document.querySelectorAll('#sb [data-a="fg"]')) b.remove(); };
  const { skip, menu, pause } = Game.act; Game.act.skip = function () { const G = Game.G; if (!sat(G)) return skip(); clearTimeout(Game.tm); const p = G.poss; let n = 0; while (!G.over && sat(G) && G.poss === p && !Game.brk() && n++ < 90) { const k = G.log.length; simStep(G); Game.lg.push(...G.log.slice(k)); } toast(Game.lg.filter(l => l.big || /field goal|punts|misses|downs/i.test(l.x)).at(-1)?.x || 'The ball changes hands.'); Game.next(); };
  Game.act.menu = function () { if (sat(Game.G) && !Game.G.over) { Game.paused = true; clearTimeout(Game.tm); Game.oppDraw(); } return menu(); }; Game.act.pause = function () { if (!sat(Game.G)) return pause(); Game.paused = !Game.paused; clearTimeout(Game.tm); Game.paused ? Game.oppDraw() : Game.oppStep(); };
}
// ---- afterwards ----
function afterSub(G) {
  const p = yourQB(), y = G.you; if (!p) return; if (p.inj?.play && G.stay) p.inj.play = 0; // he got through the day, the doctors decide about the next one
  if (y && healthy(p)) playQB(p); if (L.college && y && !healthy(p)) L.collegeCareer.sub = 1; if (L.college || !y) return; const c = qc(); if (y.why === 'hurt') return v2Note(`You left the game in ${y.q > 4 ? 'overtime' : 'quarter ' + y.q} with an injury (${p.inj?.n || 'hurt'}).`);
  c.tr = clamp(c.tr - 2, 0, 100); c.happiness = clamp(c.happiness - 4, 0, 100); c.warned ||= L.week; v2Note(`${bossName()} pulled you in quarter ${y.q}. You start the next game, but your job is less safe.`);
}
{
  const nfl = v2GameRecord; v2GameRecord = function (g, G) { const i = yourSide(G), s = i >= 0 && !L.college && G.box[yourQB().id]; if (s) { s.pc ||= 0; s.py ||= 0; } /* out before the first completion */ nfl(g, G); if (i >= 0 && !g.star && !L.college) { planResult(G, i); afterSub(G); } };
  const col = collegeBook; collegeBook = function (g, G) { const i = yourSide(G), out = col(g, G); if (i >= 0) afterSub(G); return out; };
  // A backup who came in for a hurt starter keeps the job only until the starter is healthy. Careers with a high school profile compete for it again.
  const stage = collegeNextStage; collegeNextStage = function (...x) { const out = stage(...x), c = L?.collegeCareer, p = c && P(c.pid); if (p && c.sub && healthy(p)) { delete c.sub; if (c.highSchool) c271Depth(); else playQB(p); } return out; };
}

// ==== your voice ====
const SAY_LV = [60, 70, 80], SAY_W = ['Not asked yet', 'He asks you', 'He listens closely', 'You help run this team'];
const sayLevel = () => { const c = L?.mode === 'player' ? qc() : null, p = c && !c.done && v2QB(); return !p || !p.exp && (c.sg?.y === L.year ? c.sg.n : 0) < 4 && !c.voiced ? 0 : SAY_LV.filter(x => c.tr >= x).length; };
// What the coach does with your advice: trust counts, and so does how sensible it is. good: from about -.4 to .35.
const heed = good => { const c = qc(); return clamp(.3 + (c.tr - 60) * .011 + (c.rl.oc - 50) * .002 + good, .08, .93); }, pct = v => `About ${Math.round(v * 100)}% he agrees`;
const said = ok => { const a = qc().adv ||= { n: 0, y: 0, ok: 0, bad: 0 }; a.n++; if (ok) a.y++; }, paid = (ok, up, down) => { const c = qc(), a = c.adv ||= { n: 0, y: 0, ok: 0, bad: 0 }; ok ? a.ok++ : a.bad++; c.tr = r2(clamp(c.tr + (ok ? up : -down), 0, 100)); };

// ---- during a game: fourth downs, two-point tries, onside kicks and the overtime toss ----
const CALLS = { go4: 'going for it', fg: 'the field goal', punt: 'the punt', two: 'going for two', xp: 'the extra point', deep: 'kicking deep', onside: 'the onside kick', toss1: 'taking the ball', toss2: 'defending first' };
const fourthWorth = G => { const s = fourthScores(G), v = x => Math.max(-9, x / .03); return { go4: v(s.go4), fg: v(s.fg), punt: G.yl < 75 ? v(s.punt) : -9 }; }; // what the coach weighs, in points: 3% of a win is about a point
const sayGood = gap => .35 - Math.max(0, gap) * .25;
Object.assign(Game, {
  ask(own, list, x) { // list: [call, title, line, how sensible it is]
    this.say = { own, list }; this.choices(list.map(([k, t, n, g]) => ['qbsay|' + k, t, k === own ? n : `${n ? n + '. ' : ''}${pct(heed(g))}`, k === own]), '', `${esc(bossName())} leans toward ${CALLS[own]}. ${x || 'What do you tell him?'}`);
  },
  run4(c) { const G = this.G; if (c === 'go4') return this.line(); if (c === 'fg' && this.clutch()) return this.sendKick(); if (c === 'fg') { const d = fgDist(G), ok = chance(fgProb(G.tm[G.poss], d)); doFg(G, ok, d); toast(ok ? `Field goal good from ${d}` : `Field goal missed from ${d}`); SND.play(ok ? 'good' : 'miss'); } else toast(doPunt(G)); G.running = false; this.next(); },
  run6(c) { const G = this.G; if (c === 'two') return this.line(true); simExtraPoint(G); this.next(); },
});
{
  const mine = () => L?.mode === 'player' && !R23.ex && !Tut.on && !Game.G.you, look = x => { Game.hud(); Game.show(x); };
  const fourth = Game.fourth; Game.fourth = function () {
    const G = this.G, lv = mine() ? sayLevel() : 0; if (!lv) return fourth.call(this); const own = fourthAdvice(G), w = fourthWorth(G), top = Math.max(...Object.values(w)), flat = w[own] < top - .01, gap = k => flat ? 1.4 : w[own] - w[k], d = fgDist(G);
    const list = [['go4', 'Go for it', `4th and ${100 - G.yl <= G.tg + .05 ? 'goal' : Math.max(1, Math.round(G.tg))}`], ...(d <= 62 ? [['fg', `Kick ${d}`, '']] : []), ...(G.yl < 75 ? [['punt', 'Punt', `From ${spot(G.yl)}`]] : [])].filter(x => x[0] === own || gap(x[0]) < [0, .8, 1.2, 1.5][lv]); if (list.length < 2 || !list.some(x => x[0] === own)) return fourth.call(this);
    this.clock(); this.paid = 1; if (G.over) return this.next(); look(10 + G.yl); F.setup(F.autoPlay()); F.st = 'idle'; F.carrier = null; this.pre(); this.ask(own, list.map(x => [...x, sayGood(gap(x[0]))]));
  };
  const pat = Game.pat; Game.pat = function () { const G = this.G, lv = mine() ? sayLevel() : 0, own = twoAdvice(G), d = G.sc[this.mine] - G.sc[1 - this.mine]; if (!lv || G.q < (lv > 2 ? 3 : 4) || Math.abs(d) > 14) return pat.call(this); look(106); const near = [-2, 1, 5, -5].includes(d) ? .1 : -.12; this.ask(own, [['xp', 'Kick the extra point', '1 point', .15 - near], ['two', 'Go for two', 'One play from the 2', near]], `${d > 0 ? 'You lead by ' + d : d ? 'You trail by ' + -d : 'It is tied'}. What do you tell him?`); };
  const kick = Game.kickChoice; Game.kickChoice = function () { if (!mine() || !sayLevel()) return kick.call(this); const G = this.G, need = G.sc[1 - this.mine] - G.sc[this.mine], good = clamp((150 - G.t * 28 / G.spp) / 200 + (need > 8 ? .15 : 0) + (G.to[this.mine] ? -.1 : .1), -.3, .35); look(45); this.ask('deep', [['deep', 'Kick deep', 'Trust the defense', .3], ['onside', 'Onside kick', `${Math.round(onsideOdds(G, this.mine) * 100)}% to get it back`, good]]); };
  const toss = Game.toss; Game.toss = function () { if (!mine() || !sayLevel() || this.G.toss !== 1) return toss.call(this); look(60); this.ask('toss1', [['toss1', 'Take the ball', 'Score first and make them answer', .3], ['toss2', 'Defend first', 'Know what you need', .25]], 'You won the toss. What do you tell him?'); };
}
Game.act.qbsay = k => {
  const G = Game.G, s = Game.say, x = s?.list.find(x => x[0] === k); if (!x || G.over || G.you) return; Game.say = null; let c = s.own; const i = Game.mine;
  if (k !== c) { const yes = compHash(['say', L.seed0, L.year, L.week, G.plays, G.phase, k].join(':')) < heed(x[3]); said(yes); toast(yes ? `${bossName()}: "All right, we do it your way."` : `${bossName()} hears you out and stays with ${CALLS[c]}.`); if (yes) { c = k; G.said = { k, sc: G.sc[i], p: G.poss }; } }
  Game.panel(''); if (['go4', 'fg', 'punt'].includes(c)) return Game.run4(c); if (c === 'xp' || c === 'two') return Game.run6(c); if (c === 'onside') { const got = onside(G, i); toast(got ? 'You got it back!' : 'They recovered it.'); SND.play(got ? 'good' : 'miss'); checkClock(G); } else if (c === 'deep') G.on = 0; else { G.toss = 0; if (c === 'toss2') G.poss = 1 - i; } Game.next();
};
function sayResult(G, i) { // how it went, looked at right after the play
  const s = G.said; if (!s) return; delete G.said; if (['punt', 'xp', 'deep', 'toss1', 'toss2'].includes(s.k) || !qc()) return; const ok = s.k === 'onside' ? G.poss === i : G.sc[i] > s.sc + (s.k === 'two' ? 1 : 0) || s.k === 'go4' && G.poss === i && G.dn === 1; paid(ok, 1.5, 1.5); toast(ok ? `Your call worked. ${bossName()} nods.` : `Your call did not work. ${bossName()} will remember it.`);
}

// ---- during the week: the plan, the ball, the lineup and the roster ----
const SAY_PLAN = { bal: ['Stay balanced', 'Nothing given away'], air: ['Throw deep', 'Best against weak coverage'], quick: ['Quick passes', 'Best against a strong rush'], run: ['Run the ball', 'Best against a weak run defense'] };
const talk = (t, b, o) => ({ t, b, o, tag: 'YOUR OPINION' }), sayDo = (k, ...a) => ['do', ['say', k, ...a]];
const SAY_CARDS = [
  () => { // how to attack this opponent
    const id = gpFoe(); if (id < 0) return; const z = scoutTrue(id), own = isRunTeam() ? 'run' : 'bal', a = Object.keys(SAY_PLAN).filter(k => k !== own).sort((x, y) => atkWorth(z, y) - atkWorth(z, x)).slice(0, 2), g = k => clamp((atkWorth(z, k) - atkWorth(z, own)) * .25, -.25, .3), w = k => rankWord(z[k])[0].toLowerCase();
    return talk('How do we attack them?', `${bossName()} wants to ${own === 'run' ? 'run the ball' : 'stay balanced'} against ${theT(T(id))}. Their coverage is ${w('cov')}, their pass rush ${w('rush')} and their run defense ${w('rund')}. What do you think?`, [[`${SAY_PLAN[own][0]}`, 'Back his plan. Trust +2', ...sayDo('plan', own, 1)], ...a.map(k => [SAY_PLAN[k][0], `${SAY_PLAN[k][1]}. ${pct(heed(g(k)))}`, ...sayDo('plan', k, 0, g(k))])]);
  },
  () => { // who should get the ball
    if (gpFoe() < 0) return; const a = wide().filter(p => p.pos !== 'RB' && healthy(p)).sort((x, y) => raw(y) - raw(x)); if (a.length < 3) return; const own = a[0], b = a.slice(1).sort((x, y) => chemOf(y) - chemOf(x) + (raw(y) - raw(x)) * 10)[0], g = clamp((raw(b) - raw(own)) * .2 + (chemOf(b) - 50) * .005, -.3, .3);
    return talk('Who gets the ball?', `${bossName()} wants the passing game to go through ${full(own)} this week. Is he the right man?`, [[`Yes, ${nm(own)}`, 'Back his plan. Trust +2', ...sayDo('feat', own.id, 1)], [`Look for ${nm(b)}`, pct(heed(g)), ...sayDo('feat', b.id, 0, g)], ['Whoever is open', pct(heed(.05)), ...sayDo('feat', 0, 0, .05)]]);
  },
  () => { // a reserve who is nearly as good as the man in front of him
    if (nfl250DepthOn()) return; let x; for (const pos of ['WR', 'TE', 'RB', 'OT', 'IOL']) { const r = roster(me()).filter(p => p.pos === pos && healthy(p)), v = r.filter(p => !p.res).sort((a, b) => raw(a) - raw(b))[0], y = r.filter(p => p.res).sort((a, b) => raw(b) - raw(a))[0], d = v && y ? raw(v) - raw(y) : 9; if (d < .45 && (!x || d < x.d)) x = { v, y, d }; } const c = qc(); if (!x || c.lineup?.y === L.year) return; const g = .3 - x.d * .8;
    return talk(`${nm(x.y)} or ${nm(x.v)}?`, `${full(x.v)} (${x.v.pos}, ${Math.round(35 + raw(x.v) * 13)} overall) starts. ${full(x.y)}, ${x.y.age}, is at ${Math.round(35 + raw(x.y) * 13)}. ${bossName()} plans to leave it that way and asks what you see in practice.`, [[`Keep ${nm(x.v)}`, 'Back his plan. Trust +2', ...sayDo('line', x.v.id, x.y.id, 1)], [`Start ${nm(x.y)}`, `${pct(heed(g))}. ${nm(x.v)} will not like it`, ...sayDo('line', x.v.id, x.y.id, 0, g)]]);
  },
  () => { // a teammate whose deal runs out
    if (L.week < 7) return; const p = roster(me()).filter(p => OFF_POS.includes(p.pos) && !p.career && p.con?.yrs === 1 && !p.res && raw(p) >= 2.9 && p.gmx !== L.year).sort((a, b) => raw(b) - raw(a))[0]; if (!p) return; const g = clamp((raw(p) - 3.3) * .15 - Math.max(0, p.age - 28) * .06, -.3, .2); p.gmx = L.year;
    return talk(`Should ${nm(p)} stay?`, `${full(p)}, ${p.age}, is in the last year of his deal. ${gmOf(me()).n} plans to let him test the market, and ${bossName()} asks if you want to say something first.`, [['Stay out of it', 'Trust +2', ...sayDo('keep', p.id, 1)], [`Ask them to keep ${nm(p)}`, pct(heed(g)), ...sayDo('keep', p.id, 0, g)]]);
  },
  () => { // what the front office should look for
    const c = qc(); if (L.week < 11 || c.want?.y === L.year) return; const need = needsBoard2().filter(k => k !== 'QB'), own = need.slice(1, 4)[v21GmId(me()) % 3], a = [...new Set([need[0], need.find(k => OFF_POS.includes(k))])].filter(k => k && k !== own); if (!own || !a.length) return; const n = k => POS_NAME[k].toLowerCase();
    return talk('What does this team need?', `${gmOf(me()).n} is putting together the draft list and leans toward ${n(own)}. He wants to hear from his quarterback.`, [[POS_NAME[own], 'Agree with him. Trust +2', ...sayDo('need', own, 1)], ...a.map(k => [POS_NAME[k], `${k === need[0] ? 'The weakest spot on the team. ' : ''}${pct(heed(k === need[0] ? .2 : 0))}`, ...sayDo('need', k, 0, k === need[0] ? .2 : 0, own)])]);
  },
];
QTALK.voice = () => ''; QTALK.say = (k, ...a) => {
  const c = qc(), h = bossName(), ask = (own, g) => { if (own) { c.tr = clamp(c.tr + 2, 0, 100); return true; } const ok = chance(heed(g)); said(ok); return ok; };
  if (k === 'plan') { const [x, own, g] = a, ok = ask(own, g), use = ok ? x : isRunTeam() ? 'run' : 'bal'; c.plan = { k: v2Clock(), atk: use, mine: ok && !own ? 1 : 0 }; return own ? `You and ${h} are on the same page.` : ok ? `${h} likes it. The plan this week: ${SAY_PLAN[x][0].toLowerCase()}.` : `${h} listens, but the plan stays the same.`; }
  if (k === 'feat') { const [id, own, g] = a, ok = ask(own, g), p = P(ok ? id : wide().filter(p => p.pos !== 'RB').sort((x, y) => raw(y) - raw(x))[0]?.id); c.plan = { k: v2Clock(), feat: p?.id || 0, mine: ok && !own ? 1 : 0 }; if (ok && p) { setChem(p, 5); p.morale = clamp(p.morale + 4, 0, 100); } return !ok ? `${h} stays with ${p ? nm(p) : 'his plan'}.` : p ? `More balls for ${nm(p)} this week.` : 'You throw to whoever is open this week.'; }
  if (k === 'line') { const [v, y, own, g] = a, V_ = P(v), Y = P(y), ok = ask(own, g); c.lineup = { y: L.year }; if (!V_ || !Y) return ''; if (own || !ok) { V_.morale = clamp(V_.morale + 3, 0, 100); return own ? `${nm(V_)} keeps his spot.` : `${h} keeps ${nm(V_)} in the lineup.`; } Object.assign(c.lineup, { out: v, in: y }); setChem(Y, 8); setChem(V_, -10); Y.morale = clamp(Y.morale + 10, 0, 100); V_.morale = clamp(V_.morale - 10, 0, 100); tidyTeam(me()); v2ProtectQB(); return `${nm(Y)} starts from now on.`; }
  if (k === 'keep') { const [id, own, g] = a, p = P(id); if (own || !p) { c.tr = clamp(c.tr + (own ? 2 : 0), 0, 100); return 'You leave it to them.'; } const ok = ask(0, g), room = capRoom(me()) >= market(p) - p.con.sal; setChem(p, 6); if (ok && room) { p.con.yrs += 2; p.con.sal = Math.round(Math.max(p.con.sal, market(p)) * 10) / 10; p.morale = clamp(p.morale + 12, 0, 100); return `${full(p)} signs a two-year extension. He knows who spoke up for him.`; } return ok ? 'They agree, but there is no cap room for it.' : `They hear you out and wait. ${nm(p)} heard that you spoke up for him.`; }
  if (k === 'need') { const [pos, own, g, his] = a, ok = ask(own, g); c.want = { y: L.year, pos: ok ? pos : his }; const n = POS_NAME[c.want.pos].toLowerCase(); return own ? 'He likes that you see it the same way.' : ok ? `The front office moves ${n} to the top of the draft list.` : `The front office stays with ${n}.`; }
  return '';
};
// Part of lineupEdge() in universe.js: this week's plan counts in played and simulated games.
function sayEdge(out, lu) {
  const s = qc()?.plan; if (!s || s.k !== v2Clock() || qc().done) return; const add = (a, v) => { for (const p of a) if (p && !p.rand) out.lift[p.id] = (out.lift[p.id] || 0) + v; }, rec = [...lu.WR, ...lu.TE];
  if (s.atk) { const id = gpFoe(); if (id < 0) return; const v = clamp(atkWorth(scoutTrue(id), s.atk) * .1, -.16, .2); if (s.atk === 'air') { add([...lu.QB, ...lu.WR], v); out.lean += .05; out.deep *= 1.4; } else if (s.atk === 'quick') { add([...lu.QB, ...rec], v); out.lean += .04; out.deep *= .62; } else if (s.atk === 'run') { add([...lu.RB, ...lu.OT, ...lu.IOL], v); out.lean -= .11; } else add([...lu.QB, ...lu.RB, ...rec], .02); }
  if (s.feat) for (const p of rec) add([p], p.id === s.feat ? .18 : -.03);
}
function planResult(G, i) { const s = qc()?.plan; if (!s?.mine || s.k !== v2Clock() || s.done) return; s.done = 1; const d = G.sc[i] - G.sc[1 - i], n = qc().gg?.n ?? 70, ok = d > 0 || n >= 78; if (!ok && d > -4 && n >= 66) return; paid(ok, 2, 2); v2Note(ok ? `Your idea for the game plan paid off. ${bossName()} trusts you more.` : `The plan you asked for did not work. ${bossName()} trusts you a little less.`); }
{
  const edge = qbEdge; qbEdge = function (out, lu) { edge(out, lu); sayEdge(out, lu); };
  const need = needAt; needAt = function (tid, pos) { const w = L.mode === 'player' && tid === me() && L.career?.want; return need(tid, pos) + (w && w.y === L.year && w.pos === pos ? .8 : 0); };
  // The rosters are sorted again before every game, so a change you talked the coach into has to be put back.
  const tidy = tidyTeam; tidyTeam = function (tid) { const out = tidy(tid); if (tid === me() && L.mode === 'player') { const s = L.career?.lineup, a = s?.in && s.y === L.year && P(s.in), b = a && P(s.out); if (a && b && a.tid === tid && b.tid === tid && healthy(a) && a.res && !b.res) swapPlayers(b, a); } return out; };
  const make = v2MakeEvent; v2MakeEvent = function () {
    const c = L.mode === 'player' ? qbReady() : null; if (!c || c.done || c.event || L.phase !== 'reg' || c.bench) return make(); const lv = sayLevel();
    if (!lv && c.voiced && c.tr < SAY_LV[0] - 5) { c.voiced = 0; v2Note(`${bossName()} has stopped asking for your opinion. Win his trust back.`); }
    if (opt('stories')) storyCard(); // a story belongs to one week, so it goes first
    if (!c.event && lv && !c.voiced) { c.voiced = 1; c.sayAt = { y: L.year, w: L.week }; c.event = talk(`${bossName()} wants your opinion`, 'You have earned his trust. From now on he will ask what you think: on close fourth downs and other big moments in games, about the plan for the week, and about the roster. He makes the final call. Good advice makes him listen more, bad advice less.', [['Sounds good', 'You are part of the conversation now']]); }
    else if (!c.event && lv && L.week > 1 && L.week < 18 && (c.sayAt?.y !== L.year || L.week - c.sayAt.w >= (lv > 2 ? 2 : 3))) { const from = (c.sayN || 0) % SAY_CARDS.length; for (let i = 0; i < SAY_CARDS.length; i++) { const e = SAY_CARDS[(from + i) % SAY_CARDS.length](); if (e) { c.sayN = from + i + 1; c.sayAt = { y: L.year, w: L.week }; c.event = e; break; } } } make();
  };
  const people = peoplePage; peoplePage = function () { return (L.mode === 'player' && !v2Career().done ? voicePanel() : '') + people(); };
}
function voicePanel() {
  const c = qbReady(), lv = sayLevel(), a = c.adv, next = SAY_LV[lv], s = c.plan?.k === v2Clock() ? c.plan : null;
  return v2Panel('Your voice', cxBar(SAY_W[lv], c.tr, lv ? 'He asks for your opinion and makes the final call' : c.tr >= SAY_LV[0] ? 'Start a few games first. Rookies have to earn it' : `He starts asking at ${SAY_LV[0]} trust`) + (lv && next ? `<p class="v2muted">At ${next} trust he asks you more often.</p>` : '') + (a?.n ? `<p class="v2muted">You disagreed ${plural(a.n, 'time')}. He went with you ${a.y} of ${a.n}${a.ok + a.bad ? `, and it worked ${a.ok} of ${a.ok + a.bad}` : ''}.</p>` : '') + (s ? `<p><b>This week:</b> ${s.atk ? SAY_PLAN[s.atk][0].toLowerCase() : s.feat && P(s.feat) ? `throw to ${esc(nm(P(s.feat)))}` : 'throw to whoever is open'}${s.mine ? ', your idea' : ''}.</p>` : ''));
}
