// Free practice: any play against any defense, as many times as you want. Opened from the NFL and college home pages.
// It borrows an exhibition's league (R23.ex), so no career is touched, and the tutorial's rules (Tut.on): no clock, no downs, no injuries, nothing saved.
// Unlike the tutorial the defense plays at full strength. Every rep starts fresh: nobody is tired and the defense has learned nothing.
const PR_NAME = { digs: 'Digs', highlow: 'High low', speedouts: 'Speed outs', fourgo: 'Four go', postwheel: 'Post wheel', shot: 'Deep shot', popseam: 'Pop seam', slantflat: 'Slant flat', ycross: 'Y cross', tristick: 'Trips stick', spotdig: 'Spot dig', tripverts: 'Trips verticals', quickouts: 'Quick outs', outgo: 'Out and go' };
const PR_RUNS = { dive: ['Dive', 'Straight up the middle'], inside: ['Inside', 'Between guard and tackle'], tackle: ['Off tackle', 'Outside the tackle'], sweep: ['Sweep', 'Around the end'], stretch: ['Stretch', 'As wide as it goes'], cutback: ['Cutback', 'Back across, inside'], counter: ['Counter', 'Back across, off tackle'] };
// Every defense the game calls (TT304_PLAYBOOK). [name, what it does]
const PR_DEF = {
  robber: ['Robber', 'Man, a safety waits over the middle'], lurk: ['Lurk', 'Man, a linebacker waits underneath'], spy: ['QB spy', 'Man, a linebacker watches your legs'], bracket: ['Bracket', 'Two men on your best receiver'], 'two man': ['Two man', 'Man with two safeties deep'], bear: ['Bear', 'Loaded box to stop the run'],
  'hard flats': ['Hard flats', 'Two deep, corners sit on short throws'], tampa: ['Tampa 2', 'Two deep, a linebacker drops down the middle'], sky: ['Sky', 'Three deep, a safety in the flat'], buzz: ['Buzz', 'Three deep, a safety over the middle'], cloud: ['Cloud', 'Three deep, one corner stays short'], quarters: ['Quarters', 'Four deep'], 'cover six': ['Cover six', 'Four deep on one side, two on the other'], prevent: ['Prevent', 'Everybody back, short throws are free'],
  'cover zero': ['Cover zero', 'Six rush, nobody deep'], 'double a gap': ['Double A gap', 'Two linebackers up the middle'], 'edge overload': ['Edge overload', 'Extra rushers off one side'], 'fire zone': ['Fire zone', 'Two linebackers rush, zone behind it'], creeper: ['Creeper', 'One hidden rusher, zone behind it'],
};
const PR_SETS = [['Man', ['robber', 'lurk', 'spy', 'bracket', 'two man', 'bear']], ['Zone', ['hard flats', 'tampa', 'sky', 'buzz', 'cloud', 'quarters', 'cover six', 'prevent']], ['Blitz', ['cover zero', 'double a gap', 'edge overload', 'fire zone', 'creeper']]];
// How the ball travels by hand or toss on each trick play (js/tricks.js), for its picture: yards from the ball, R the back, S the slot man, Q the quarterback going out for a pass.
const PR_TRK = { flea: { R: [[-3, 1.2]] }, reverse: { R: [[-5.8, 5.5]], S: [[-4.9, 5.2], [-4.9, -3.2], [1.5, -8.4], [7, -8.4]] }, hbpass: { R: [[-5.6, 10.5]] }, double: { S: [[-5.8, 12.5]], Q: [[-5, -8.5], [10, -8.5]] }, statue: { R: [[-5.8, 4.6], [1, 7.6], [7, 7.6]] }, qbcatch: { R: [[-5.8, 5.5]], S: [[-6.2, 5], [-6.4, -5]], Q: [[-5, -7.6], [14, -7.6]] } };
const PR_SPOTS = [[25, 'Own 25'], [50, 'Midfield'], [82, 'Red zone'], [96, 'Goal line']];
const prName = p => p.label || PR_NAME[p.n] || p.n[0].toUpperCase() + p.n.slice(1), prType = b => b === 'bracket' ? 'man' : Object.keys(TT304_PLAYBOOK).find(k => TT304_PLAYBOOK[k].some(x => x[0] === b));

const Prac = {
  on: 0, play: 'slants', run: '', trick: '', def: 'sky', yl: 50, side: 1, tab: '0', sum: null,
  fresh() { this.sum = { n: 0, a: 0, c: 0, y: 0, td: 0, int: 0, sk: 0, r: 0, ry: 0, fum: 0 }; this.keep = null; },
  start() {
    const x = UI.prac, prior = { L, id: NEXT_ID, slot }; if (!x) return;
    try { R23.ex = prior; r23ExBuild({ home: 1, q: 180, kit: 'home', style: 'realistic', local: 0, ...x }); UI.onClose = null; closeModal(); SND.init(); this.on = 1; this.fresh(); this.field(x); this.pick('play'); }
    catch (e) { this.off(); L = prior.L; NEXT_ID = prior.id; slot = prior.slot; R23.ex = null; $('#game').hidden = true; document.body.style.overflow = ''; nope(e.message || 'Practice could not start.'); }
  },
  field(x) {
    const G = newGame(x.mine, x.opp, { Q: 900, play: true }); Object.assign(G, { wx: 'clear', wind: 0, sky: 'day' }); Tut.on = 1; Game.g = { h: x.mine, a: x.opp }; Game.G = G; Game.mine = 0; Game.paused = false; clearTimeout(Game.tm); Game.rollEnd();
    $('#game').hidden = false; $('#game').classList.add('prac'); document.body.style.overflow = 'hidden'; if (!Game.bound) { bindField($('#cv')); Game.bound = true; } for (const k in ART) if (k.startsWith('m,')) delete ART[k]; F.ents = []; F.cam = 35; F.start(G, $('#cv'), Game); this.go();
  },
  off() { this.on = 0; Tut.on = 0; $('#game').classList.remove('prac'); $('#tip').textContent = ''; $('#pre').innerHTML = ''; },
  // Line up again. The same call comes back exactly as it was, unless something was changed.
  go() {
    F.stopReplay(); F.st = 'idle'; F.ir = 0; F.reset0(); const G = Game.G; Object.assign(G, { poss: 0, phase: 'play', over: false, q: 1, t: 900, yl: this.yl, dn: 1, tg: Math.min(10, 100 - this.yl), running: false, newQ: false, pend: 0, toss: 0, sc: [0, 0], drive: { n: 0, y: this.yl }, defHab: null, jmpSides: null, box: {}, used: {} }); for (const t of G.tm) for (const k in t.tr) delete t.tr[k];
    Game.line();
  },
  next() { // a rep is over
    const r = F.res || {}, s = this.sum, y = r.y || 0; s.n++; if (r.k === 'run') { s.r++; s.ry += y; } else if (r.k === 'fum') s.fum++; else if (r.k === 'sack') s.sk++; else if (r.k) { s.a++; if (r.k === 'pass') { s.c++; s.y += y; } if (r.k === 'int') s.int++; } if (r.td) s.td++; this.go();
  },
  call(two, old) { // the play for this rep, picked by the game's own code so it knows everything a real one does
    if (this.keep) return { ...this.keep }; const run = this.run === '?' ? pick(Object.keys(PR_RUNS)) : this.run, p = this.play ? old.call(F, two, q => q.n === this.play) : old.call(F, two); if (this.side) p.side = this.side; if (run) p.run = run; if (this.play && this.run !== '?') this.keep = p; return { ...p };
  },
  defense(base, a) {
    Tut.on = 0; let c; try { c = base(...a); } finally { Tut.on = 1; } const b = this.def; if (!b) return c; const type = prType(b);
    return { ...c, type, book: b, name: PR_DEF[b][0], box: b === 'bear', shell: ['c2', 'c4', '2man'].includes(type), blitz: ['blitz', 'zblitz'].includes(type), spy: b === 'spy', prevent: b === 'prevent', tight: 0 };
  },
  title() { return this.trick ? this.trick === '?' ? 'Any trick play' : TRICKS.find(d => d.k === this.trick).t : this.run ? this.run === '?' ? 'Any run' : PR_RUNS[this.run][0] : this.play ? prName(PLAYS.find(p => p.n === this.play)) : 'Any play'; },
  against() { return this.def ? PR_DEF[this.def][0] : 'Any defense'; },
  tally() { const s = this.sum, yd = n => `${n} yard${Math.abs(n) === 1 ? '' : 's'}`; if (!s.n) return 'First rep'; return [s.a ? `${s.c} of ${s.a}, ${yd(s.y)}` : '', s.r ? `${s.r} run${s.r === 1 ? '' : 's'}, ${yd(s.ry)}` : '', s.td ? `${s.td} TD` : '', s.int ? `${s.int} INT` : '', s.sk ? `${s.sk} sack${s.sk === 1 ? '' : 's'}` : '', s.fum ? `${s.fum} fumble${s.fum === 1 ? '' : 's'}` : ''].filter(Boolean).join(', ') || `${s.n} reps`; },
  hud() { $('#sb').innerHTML = `<div class="mid prmid"><span class="flag">${esc(this.title())}</span><span>vs ${esc(this.against())}</span><span class="spot">${this.tally()}</span></div><div class="ctl">${btn('menu', 'Menu', 'sm')}</div>`; Game.pre(); },
  pre() {
    $('#pre').innerHTML = F.st === 'pre' ? '<button data-a="prpick|play">Plays</button><button data-a="prpick|def">Defense</button><button data-a="prflip" aria-label="Flip the play to the other side">Flip</button>' : F.canMove() && !F.rp && F.scram && F.carrier === F.qb ? '<button data-a="polslide">Slide</button>' : '';
  },
  panel() { $('#panel').innerHTML = innerHeight > innerWidth ? `<div class="feed">${Game.G.log.slice(-6).reverse().map((l, i) => `<div class="${i ? 'dim' : ''}">${esc(l.x)}</div>`).join('') || '<div class="dim">Your last plays show up here.</div>'}</div>` : ''; },
  arm() { // a trick play goes on top of the play that was lined up, again for every rep
    const k = this.trick === '?' ? pick(TRICKS).k : this.trick; if (k && F.callTrick(k)) { F.say(F.qb, ''); return F.trk.d.go; } return '';
  },
  // ---- the play sheet ----
  // A play drawn the way you see it on the field: your team goes to the left, the main target is gold and the back is orange.
  art(p, run, trk) {
    const Z = W / 28, form = formationOf(p), str = form.trips ? -1 : 1, X = x => (17 - x) * 6.6, Y = y => 5 + y * 2.5, rb = [-5.8, MID + 2.7], men = { N: [-1, form.in], F: [-1, W - (p.split || form.in)], S: [-1.9, MID + str * 9.4], E: [-1.2, MID - 5.5] }, main = p.main || TARGET[p.n];
    const path = (from, legs, k, c, w = 2.2) => { const s = k === 'R' ? 1 : from[1] < MID ? 1 : -1, z = k === 'R' ? 1 : Z, P = [from, ...legs.map(q => [from[0] + q[0], clamp(from[1] + q[1] * s * z, 1, W - 1)])].map(q => [clamp(X(q[0]), 4, 160), Y(q[1])]), [a, b] = P.slice(-2), t = Math.atan2(b[1] - a[1], b[0] - a[0]), tip = o => `${(b[0] + Math.cos(t + o) * 6).toFixed(1)} ${(b[1] + Math.sin(t + o) * 6).toFixed(1)}`; return `<path d="M${P.map(q => q[0].toFixed(1) + ' ' + q[1].toFixed(1)).join('L')}M${tip(2.5)}L${b[0].toFixed(1)} ${b[1].toFixed(1)}L${tip(-2.5)}" fill="none" stroke="${c}" stroke-width="${w}"/>`; };
    const dot = (q, c = '#f4f4f0') => `<rect x="${X(q[0]) - 2.5}" y="${Y(q[1]) - 2.5}" width="5" height="5" fill="${c}"/>`, line = [-2, -1, 0, 1, 2].map(i => dot([-1, MID + i * 1.8], '#b9c4b4')).join(''), legs = p.r || {};
    const T = PR_TRK[trk], at = { R: rb, S: men.S, Q: [-5, MID] }, hand = T ? Object.entries(T).map(([k, a]) => { const P = [at[k], ...a.map(q => [q[0], MID + q[1]])]; return path(P[0], P.slice(1).map(q => [q[0] - P[0][0], q[1] - P[0][1]]), 'R', k === 'Q' ? main === 'QB' ? '#ffe14d' : '#e4e8c8' : '#8fb7ff', k === 'Q' && main === 'QB' ? 3.4 : 2.6); }).join('') : '';
    const routes = trk ? (p.run ? '' : ['N', 'F', 'S', 'E'].filter(k => k !== main && !T?.[k]).map(k => path(men[k], legs[k], k, '#e4e8c8')).join('') + (legs[main] ? path(men[main], legs[main], main, '#ffe14d', 3.4) : '')) + hand : run ? path(rb, RUNS[run], 'R', '#ffe14d', 3.4) : [...['N', 'F', 'S', 'E'].filter(k => legs[k] && k !== main).map(k => path(men[k], legs[k], k, '#e4e8c8')), p.b?.length ? path(rb, BACKS[p.b[0]], 'R', '#ffb066', main === 'R' ? 3.4 : 2.2) : '', legs[main] ? path(men[main], legs[main], main, '#ffe14d', 3.4) : ''].join('');
    return `<svg viewBox="0 0 166 110" aria-hidden="true"><rect width="166" height="110" fill="#256f4a"/>${[5, 10, 15].map(v => `<rect x="${X(v)}" width="1" height="110" fill="#3f8a63"/>`).join('')}<rect x="${X(0)}" width="1.6" height="110" fill="#8fb7ff"/>${routes}${line}${Object.values(men).map(q => dot(q)).join('')}${dot(rb)}${dot([-3.6, MID])}</svg>`;
  },
  groups() { // screens and any other kind of play get their own tab as soon as PLAYS says so
    const kinds = [...new Set(PLAYS.map(p => p.kind).filter(Boolean))], of = f => PLAYS.filter(f); return [['0', 'Short', of(p => !p.kind && p.d === 0)], ['1', 'Medium', of(p => !p.kind && p.d === 1)], ['2', 'Deep', of(p => !p.kind && p.d === 2)], ...kinds.map(k => [k, k[0].toUpperCase() + k.slice(1), of(p => p.kind === k)]), ['trick', 'Trick plays', null], ['run', 'Runs', null]];
  },
  pick(k) {
    const card = (a, on, n, d, art = '') => `<button class="prcard ${on ? 'picked' : ''}" data-a="${a}" ${on ? 'aria-pressed="true"' : ''}>${art}<span><b>${esc(n)}</b>${d ? `<em>${esc(d)}</em>` : ''}</span></button>`; let h, tabs = '', any;
    if (k === 'play') {
      const gs = this.groups(), g = gs.find(g => g[0] === this.tab) || gs[0], base = PLAYS.find(p => p.n === this.play) || PLAYS[0]; tabs = `<nav class="prtabs" aria-label="Kinds of plays">${gs.map(([id, n]) => `<button data-a="prtab|${id}" class="${id === g[0] ? 'on' : ''}" ${id === g[0] ? 'aria-current="page"' : ''}>${n}</button>`).join('')}</nav>`;
      any = g[0] === 'trick' ? card('prset|trick|?', this.trick === '?', 'Any trick play', 'A different one every time') : g[0] === 'run' ? card('prset|run|?', this.run === '?', 'Any run', 'A different one every time') : card('prset|play|', !this.run && !this.trick && !this.play, 'Any play', 'A different one every time');
      h = `<div class="prgrid">${g[2] ? g[2].map(p => card('prset|play|' + p.n, !this.run && !this.trick && this.play === p.n, prName(p), '', this.art(p))).join('') : g[0] === 'trick' ? TRICKS.map(d => card('prset|trick|' + d.k, this.trick === d.k, d.t, d.x, this.art(d, 0, d.k))).join('') : Object.entries(PR_RUNS).map(([r, [n, d]]) => card('prset|run|' + r, this.run === r, n, d, this.art(base, r))).join('')}</div>`;
    } else { any = card('prset|def|', !this.def, 'Any defense', 'They pick, like in a game'); h = PR_SETS.map(([n, a]) => `<h3>${n}</h3><div class="prgrid prdef">${a.map(b => card('prset|def|' + b, this.def === b, ...PR_DEF[b])).join('')}</div>`).join(''); }
    modal(`<div class="prk"><header><h2>${k === 'play' ? 'Pick a play' : 'Pick a defense'}</h2>${btn('close', 'Back to the field')}</header>${tabs}<div class="prany">${any}</div>${h}</div>`);
  },
  menu() { modal(`<div class="prk prmenu"><header><h2>Practice</h2>${btn('close', 'Back to the field', 'go')}</header><h3>Ball on</h3><div class="prtabs">${PR_SPOTS.map(([y, n]) => `<button data-a="prset|yl|${y}" class="${y === this.yl ? 'on' : ''}">${n}</button>`).join('')}</div><h3>Difficulty</h3><div class="prtabs">${DIFF.map((d, i) => `<button data-a="prset|diff|${i}" class="${i === L.diff ? 'on' : ''}">${d.n}</button>`).join('')}</div><div class="gmn">${btn('prpick|play', 'Pick a play')}${btn('prpick|def', 'Pick a defense')}${btn('howto', 'Controls')}${btn('mute', L.set.sound ? 'Turn sound off' : 'Turn sound on')}${btn('prleave', 'Leave practice')}</div></div>`); },
};

// ---- the page before it: who throws and who defends ----
function prSetup() {
  const x = UI.prac, ts = r23ExTeams(x), name = t => esc(t.city === t.name ? t.city : t.city + ' ' + t.name), college = UI.c271League === 'college', opt = (t, v) => `<option value="${t.id}" ${t.id === v ? 'selected' : ''}>${name(t)}</option>`;
  const list = (k, n) => `<label>${n}<select data-prac="${k}">${x.src === 'college' ? C260_CONF.map((c, i) => `<optgroup label="${esc(c)}">${ts.filter(t => t.conf === i).map(t => opt(t, x[k])).join('')}</optgroup>`).join('') : ts.map(t => opt(t, x[k])).join('')}</select></label>`;
  const src = (college ? [['college', 'College teams']] : [['nfl', 'NFL teams'], ['fiction', 'NFL teams, fictional players']]).concat(saves().filter(s => (college ? ['college', 'collegePlayer'] : ['franchise']).includes(s.mode || 'franchise') && !s.bad).map(s => [s.k, `${s.custom || savedName(s)}, ${s.year}`]));
  return v2Shell('Practice', 'Any play against any defense, as often as you want. Nothing counts.', polPanel('Teams', `<div class="prteams">${list('mine', 'Your offense')}${list('opp', 'Their defense')}</div>`) + (src.length > 1 ? polPanel('Rosters', `<select data-prac="src" aria-label="Rosters">${src.map(([v, n]) => `<option value="${esc(v)}" ${v === x.src ? 'selected' : ''}>${esc(n)}</option>`).join('')}</select>`) : '') + polPanel('Difficulty', s231Row('Defense', '', s231Choices('prdiff', DIFF.map((d, i) => [i, d.n]), x.diff))), polBtn('close', 'Back') + polBtn('prstart', 'Start practice', 'v2primary'));
}
Object.assign(ACT, {
  practice() { if (L) return; const c = UI.c271League === 'college', f = R23.opts.favorite >= 0 ? R23.opts.favorite : 18; if (!UI.prac || (UI.prac.lg === 'college') !== c) UI.prac = c ? { lg: 'college', src: 'college', mine: 0, opp: 1, diff: 1 } : { lg: 'nfl', src: 'nfl', mine: f, opp: f === 14 ? 18 : 14, diff: 1 }; screen(prSetup); },
  prdiff(v) { UI.prac.diff = +v; screen(prSetup); }, prstart() { if (!L) Prac.start(); },
  prpick(k) { if (Prac.on) Prac.pick(k); }, prtab(k) { if (Prac.on) { Prac.tab = k; Prac.pick('play'); } }, prleave() { r23ExExit(); }, prflip() { if (!Prac.on || F.st !== 'pre') return; Prac.side = -Prac.side; Prac.keep = null; Prac.go(); },
  prset(k, v) {
    if (!Prac.on) return; closeModal(); if (k === 'diff') { UI.prac.diff = L.diff = +v; Prac.fresh(); return Prac.field(UI.prac); }
    if (k === 'yl') Prac.yl = +v; else if (k === 'def') Prac.def = v; else if (k === 'run') { Prac.run = v; Prac.trick = ''; if (!Prac.play) Prac.play = 'slants'; } else if (k === 'trick') { Prac.trick = v; Prac.run = ''; Prac.play = 'slants'; } else { Prac.play = v; Prac.run = Prac.trick = ''; } Prac.fresh(); Prac.go();
  },
});
document.addEventListener('change', e => { const k = e.target.dataset?.prac, x = UI.prac; if (!k || !x) return; const was = x[k]; x[k] = k === 'src' ? e.target.value : +e.target.value; if (k === 'src') { x.mine = 0; x.opp = 1; } else if (x.mine === x.opp) x[k === 'mine' ? 'opp' : 'mine'] = was; screen(prSetup); }); // picking the other side's team swaps them

// ---- where practice steps in for a game ----
for (const k of ['hud', 'pre', 'next', 'panel']) { const old = Game[k]; Game[k] = function (...a) { return Prac.on ? Prac[k]() : old.apply(this, a); }; }
{ const old = Game.tip; Game.tip = function (t) { if (!Prac.on) return old.call(this, t); $('#tip').textContent = Prac.trick ? t || '' : F.st === 'pre' && Prac.sum.n < 2 ? Prac.run ? 'Tap the blue circle to hand off' : 'Pull back to throw' : ''; }; }
{ const old = Game.line; Game.line = function (two) { if (!Prac.on) return old.call(this, two); F.setup(F.autoPlay()); const go = Prac.arm(); this.hud(); this.panel(); this.tip(go); }; }
{ const old = F.autoPlay; F.autoPlay = function (two, ok) { return Prac.on ? Prac.call(two, old) : old.call(this, two, ok); }; }
{ const old = defensiveCall; defensiveCall = (...a) => Prac.on ? Prac.defense(old, a) : old(...a); }
{ const old = F.replayCut; F.replayCut = function () { return Prac.on ? null : old.call(this); }; }
{ const old = F.calls; F.calls = function (p) { return Prac.on ? 9 : old.call(this, p); }; const say = F.say; F.say = function (e, t, ...a) { return say.call(this, e, Prac.on ? String(t).replace(/, \d+ left$/, '') : t, ...a); }; }
{ const old = Game.act.menu; Game.act.menu = function (...a) { return Prac.on ? Prac.menu() : old.apply(this, a); }; const np = Game.act.newplay; Game.act.newplay = function (...a) { return !Prac.on ? np.apply(this, a) : F.st === 'pre' ? Prac.pick('play') : undefined; }; }
{ const old = r23ExExit; r23ExExit = function () { if (Prac.on) { F.stopReplay(); Prac.off(); } return old(); }; }
