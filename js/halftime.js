// Halftime adjustments: what worked in the first half, from the plays of this game, and changes that count until the final whistle.
//  - G.hs: the first half by kind of play, for each team. Kept while the plays are run (htNote).
//  - G.adj: what each team changed, { atk, prot, feat, def }, for G.h and G.a. Both are saved with the game.
//  - adjOn() lifts and lowers ratings of the two sides for those changes. Every change gives something up. Speed, strength and the arm never move.
// Who decides: the team's boss changes everything, an offensive coordinator only the offense, and in My Career and as a position coach the
// head coach decides and you may ask him for one thing. A computer opponent always takes its own coach's picks.
const HT_ATK = { bal: ['Same plan', 'No change to the attack.'], run: ['Lean on the run', 'Better run blocking, weaker pass protection.'], quick: ['Quick passes', 'More short plays and the line holds longer. Weaker run blocking.'], deep: ['Go deep', 'More deep plays and sharper routes. Weaker pass protection.'] };
const HT_PROT = { std: ['Normal', 'Five men block, as before.'], max: ['Extra help', 'More time to throw, but receivers are less open.'], free: ['Everybody out', 'Receivers are more open, but there is less time to throw.'] };
const HT_DEF = { std: ['Same plan', 'No change to the defense.'], run: ['Stop the run', 'Stronger against runs, softer in coverage.'], cov: ['Cover the pass', 'Tighter coverage, softer against runs.'], rush: ['Rush the passer', 'More blitzes and pressure, softer in coverage.'] };
const HT_KIND = { run: 'r', quick: 's', deep: 'd' }, HT_WAIT = 20, HT_LIVE = 30; // seconds until the second half starts by itself, alone and against a person

// ==== what happened in the first half ====
// r: runs by backs and receivers, s: throws under 15 yards, d: deeper ones, q: quarterback runs. db: times he dropped back, pr: under pressure, sk: sacked.
function htNote(G, d) {
  if (!G.played || G.tut || G.q > 2) return; const hs = G.hs ||= [{}, {}], h = hs[G.poss], q = d.thr || G.tm[G.poss].lu.QB[0], pass = ['pass', 'inc', 'int'].includes(d.k), sack = d.k === 'sack' || !!d.strip;
  const k = sack ? '' : pass ? (d.air ?? 0) >= 15 ? 'd' : 's' : (d.car || q) === q ? 'q' : 'r', add = (a, n = 1) => h[a] = (h[a] || 0) + n;
  if (k) { add(k); if (d.k === 'pass' || !pass) add(k + 'y', Math.round(d.y || 0)); if (d.k === 'pass') add(k + 'c'); } if (pass || sack) add('db'); if (sack) add('sk'); if (sack || pass && d.presBy) add('pr');
}
{ const old = statPlay; statPlay = function (G, d) { htNote(G, d); return old(G, d); }; }
const htAvg = (h, k) => h[k] ? (h[k + 'y'] || 0) / h[k] : 0;

// ==== what a coach makes of it ====
// How well each kind of play did against an ordinary day. A few plays prove little, so small numbers count less.
function htWorth(h) {
  const v = (k, mid, by, min) => (h[k] || 0) >= min ? (htAvg(h, k) - mid) / by * h[k] / (h[k] + 3) : 0, hot = (h.db || 0) >= 5 ? (h.pr || 0) / h.db - .28 : 0;
  return { bal: .12, run: v('r', 4.2, 1.6, 3), quick: v('s', 5.8, 2.6, 3) + hot * .8, deep: v('d', 8.5, 6, 2) - hot * .8 };
}
const htTop = (o, f = k => o[k]) => Object.keys(o).sort((a, b) => f(b) - f(a))[0];
function htMen(G, i) { // who could get the ball more, the best day first
  const u = G.tm[i].lu, day = p => { const b = G.box[p.id] || {}; return (b.rcy || 0) + (b.ry || 0); }; return [...new Set([...u.WR, u.TE[0], G.tm[i].rb.main])].filter(p => p && !p.rand).sort((a, b) => day(b) - day(a) || raw(b) - raw(a)).slice(0, 4);
}
function htAdvice(G, i) {
  const hs = G.hs || [{}, {}], w = htWorth(hs[i]), x = htWorth(hs[1 - i]), h = hs[i], o = hs[1 - i], hot = (h.db || 0) >= 5 ? (h.pr || 0) / h.db : .28, soft = (o.db || 0) >= 5 ? .25 - (o.pr || 0) / o.db : 0, atk = htTop(w), pass = Math.max(x.quick, x.deep);
  const feat = htMen(G, i).find(p => { const b = G.box[p.id] || {}; return p.pos === 'RB' ? atk === 'run' && (b.ra || 0) > 3 && b.ry / b.ra >= 4.8 : atk !== 'run' && (b.tg || 0) > 1 && (b.rcy || 0) / b.tg >= 8.5; });
  return { atk, prot: hot > .42 || (h.sk || 0) > 2 ? 'max' : (h.db || 0) > 5 && hot < .12 ? 'free' : 'std', feat: feat?.id || 0, def: htTop({ std: .15, run: x.run, cov: pass, rush: pass * .8 + soft * 1.4 }) };
}

// ==== what the changes do ====
function htFx(a, p, k) {
  const line = p.pos === 'OT' || p.pos === 'IOL', rec = p.pos === 'WR' || p.pos === 'TE', front = p.pos === 'DL' || p.pos === 'LB'; let d = 0;
  if (line) { if (k === 'rbk') d += { run: .6, quick: -.4 }[a.atk] || 0; if (k === 'pbk') d += ({ run: -.4, quick: .35, deep: -.4 }[a.atk] || 0) + ({ max: .7, free: -.6 }[a.prot] || 0); }
  if (rec) { if (k === 'rte') d += ({ quick: .2, deep: .5 }[a.atk] || 0) + ({ max: -.5, free: .5 }[a.prot] || 0); if (k === 'blk' && a.atk === 'run') d += .5; }
  if (a.feat && (rec || p.pos === 'RB') && (k === 'rte' || k === 'hnd' || k === 'ctc')) d += p.id === a.feat ? .6 : -.15;
  if (front) { if (k === 'run') d += { run: .8, cov: -.4 }[a.def] || 0; if (k === 'prs' && a.def === 'rush') d += 1.1; if (k === 'cov') d += { run: -.4, cov: .5, rush: -.2 }[a.def] || 0; }
  if (p.pos === 'DB' && k === 'cov') d += { run: -.35, cov: .6, rush: -.3 }[a.def] || 0; return d;
}
// Puts the changes on the two sides as they are now. A side is built again after an injury or a reload, so this is asked before every play.
function adjOn(G) {
  if (!G?.adj || G.q < 3) return; for (const i of [0, 1]) {
    const a = G.adj[i], s = G.tm[i], key = a ? [a.atk, a.prot, a.feat, a.def].join() : ''; if (!a || s.adjK === key) continue; const b = s.plain ||= { e: s.e, lean: s.lean || 0, deep: s.deep || 1, split: s.rb.split }; s.adjK = key;
    s.e = (p, k) => { const v = b.e(p, k), d = htFx(a, p, k); return d ? clamp(v + d, 1, 10.5) : v; }; s.lean = b.lean + ({ run: -.12, quick: .05, deep: .05 }[a.atk] || 0); s.deep = b.deep * ({ run: .9, quick: .6, deep: 1.5 }[a.atk] || 1); s.rb.split = a.feat && a.feat === s.rb.main.id ? Math.max(85, b.split) : b.split; sideUnits(s);
  }
}
{ const old = simStep; simStep = function (G) { adjOn(G); return old(G); }; }
{ const old = F.setup; F.setup = function (...a) { adjOn(this.G); return old.apply(this, a); }; }
{ const old = F.autoPlay; F.autoPlay = function (two, ok) { // the coach calls more plays that are built for the man you picked
  const G = this.G; adjOn(G); const id = G.q > 2 && G.adj?.[G.poss]?.feat, u = G.tm[G.poss].lu; let p = old.call(this, two, ok); if (!id || !chance(.6)) return p;
  const aim = p => { const k = p.main || TARGET[p.n], s = p.side > 0; return { N: u.WR[s ? 0 : 1], F: u.WR[s ? 1 : 0], S: u.WR[2], E: u.TE[0], R: G.tm[G.poss].rb.main }[k]?.id; }; for (let n = 0; n < 4 && aim(p) !== id; n++) p = old.call(this, two, ok); return p;
}; }
{ const old = defensiveCall; defensiveCall = function (G, O, D, opts) { // the call that fits the change comes up more often, never on every play
  let c = old(G, O, D, opts); const d = G.q > 2 && G.adj?.[1 - G.poss]?.def, fits = { run: 'box', cov: 'shell', rush: 'blitz' }[d]; if (fits && !c.goal && !c.prevent && !c[fits] && chance(.35)) for (let n = 0; n < 3 && !c[fits]; n++) c = old(G, O, D, opts); return c;
}; }

// ==== who decides ====
const htBoss = () => LV.on || R23.ex ? 'all' : L.mode === 'coach' && !L.college ? { hc: 'all', oc: 'off' }[L.coachCareer?.role] || 'say' : L.mode === 'player' || L.collegeCareer ? 'say' : 'all';
const htBoth = () => !!R23.ex?.local, htMine = (G, i) => htBoth() || i === Game.mine;
const htPlain = () => ({ atk: 'bal', prot: 'std', feat: 0, def: 'std' });
function htPrep(G) {
  if (G.adj) return; const b = htBoss(); G.adj = [0, 1].map(i => LV.live ? htPlain() : !htMine(G, i) || b === 'say' ? htAdvice(G, i) : b === 'off' ? { ...htPlain(), def: htAdvice(G, i).def } : htPlain());
}
// Only what the page itself could have sent, for changes that come from the other device.
const htClean = (G, i, a) => ({ atk: HT_ATK[a?.atk] ? a.atk : 'bal', prot: HT_PROT[a?.prot] ? a.prot : 'std', def: HT_DEF[a?.def] ? a.def : 'std', feat: htMen(G, i).find(p => p.id === a?.feat)?.id || 0 });
// Asking the head coach. In the NFL he listens once he trusts you, and he remembers how it worked out.
const htTrust = () => L.collegeCareer ? sayTrust() : coachReady()?.trust ?? 50, htOdds = g => L.mode === 'player' && !L.collegeCareer ? heed(g) : clamp(.35 + (htTrust() - 55) * .012 + g, .08, .93);
const htVoice = G => !G.you && (L.mode === 'player' && !L.collegeCareer ? sayLevel() > 0 : htTrust() >= 45);
function htAsks(G, i) {
  const a = G.adj[i], w = htWorth((G.hs || [{}, {}])[i]), men = htMen(G, i).filter(p => p.id !== a.feat), day = p => { const b = G.box[p.id] || {}; return ((b.rcy || 0) + (b.ry || 0)) / 90; };
  return [...Object.keys(HT_ATK).filter(k => k !== a.atk).map(k => ['atk', k, HT_ATK[k][0], clamp((w[k] - w[a.atk]) * .3, -.3, .3)]), ...men.slice(0, 2).map(p => ['feat', p.id, `More for ${nm(p)}`, clamp(day(p) - .15, -.2, .25)])];
}

// ==== the page ====
const Half = {
  i: 0, tab: 'adj', put: 0,
  open() { this.i = Game.mine; this.tab = 'adj'; this.put = 0; },
  // The first half in four lines: how often, how far, and green or red when it was well above or below an ordinary day.
  half(G, i) {
    const h = (G.hs || [{}, {}])[i], t = T(i ? G.a : G.h), row = (n, k, good, bad) => { const c = h[k] || 0, v = htAvg(h, k); return `<div><span>${n}</span><b class="${c < 2 ? '' : v >= good ? 'good' : v < bad ? 'badc' : ''}">${c ? v.toFixed(1) : '-'}</b><small>${c ? `${k === 'r' ? `${c} for` : `${h[k + 'c'] || 0} of ${c},`} ${h[k + 'y'] || 0} yards` : 'None'}</small></div>`; }, db = h.db || 0, pr = db ? (h.pr || 0) / db : 0;
    return `<section><h4><span>${esc(t.ab)} offense</span><span>Yards a play</span></h4>${row('Runs', 'r', 5, 3)}${row('Short passes', 's', 7, 4.2)}${row('Deep passes', 'd', 11, 5)}<div><span>Pressure</span><b class="${db < 4 ? '' : pr <= .15 ? 'good' : pr >= .42 ? 'badc' : ''}">${db ? Math.round(pr * 100) + '%' : '-'}</b><small>${db ? `${h.pr || 0} of ${db} throws, ${h.sk || 0} sack${h.sk === 1 ? '' : 's'}` : 'None'}</small></div></section>`;
  },
  pick(n, k, list, cur, tip, why) { return `<div class="htr"><b>${n}</b><div class="hto" role="group" aria-label="${n}">${list.map(([v, t, s]) => `<button class="${v === cur ? 'on' : ''}" aria-pressed="${v === cur}" data-a="htset|${k}|${v}">${t}${s ? `<small>${s}</small>` : ''}${v === tip ? '<em>Coach\'s pick</em>' : ''}</button>`).join('')}</div><p>${why}</p></div>`; },
  men(G, i) { return htMen(G, i).map(p => { const b = G.box[p.id] || {}, y = (b.rcy || 0) + (b.ry || 0); return [p.id, esc(nm(p)), `${y} yards`]; }); },
  feat(G, i) { const p = G.adj[i].feat && P(G.adj[i].feat); return p ? `More plays are built for ${esc(nm(p))}, who also plays sharper. The others get a little less.` : 'The ball goes to whoever is open.'; },
  fresh(G, i) { const h = (G.hs || [{}, {}])[i], k = HT_KIND[G.adj[i].atk], most = ['r', 's', 'd'].sort((a, b) => (h[b] || 0) - (h[a] || 0))[0]; return !!k && k !== most && !!h[most]; },
  choose(G, i) {
    const a = G.adj[i], c = htAdvice(G, i), of = o => Object.entries(o).map(([k, v]) => [k, v[0]]), off = htBoss() === 'off';
    return this.pick('Attack', 'atk', of(HT_ATK), a.atk, c.atk, HT_ATK[a.atk][1] + (this.fresh(G, i) ? ' It is new to their defense, so they have to learn you again.' : '')) + this.pick('Protection', 'prot', of(HT_PROT), a.prot, c.prot, HT_PROT[a.prot][1]) + this.pick('Get the ball to', 'feat', [[0, 'Anyone'], ...this.men(G, i)], a.feat, c.feat, this.feat(G, i)) +
      (off ? `<div class="htr"><b>Defense</b><p>${esc(bossName())}: ${HT_DEF[a.def][0].toLowerCase()}.</p></div>` : this.pick('Defense', 'def', of(HT_DEF), a.def, c.def, HT_DEF[a.def][1]));
  },
  told(G, i) { // the head coach has decided, and you may ask for one thing
    const a = G.adj[i], row = (n, t, x) => `<div class="htr set"><b>${n}</b><strong>${t}</strong><p>${x}</p></div>`, p = a.feat && P(a.feat), ask = G.htAsk;
    return `<h4>${esc(bossName())} decides</h4>` + row('Attack', HT_ATK[a.atk][0], HT_ATK[a.atk][1]) + row('Protection', HT_PROT[a.prot][0], HT_PROT[a.prot][1]) + row('Get the ball to', p ? esc(nm(p)) : 'Anyone', this.feat(G, i)) + row('Defense', HT_DEF[a.def][0], HT_DEF[a.def][1]) +
      (ask ? `<p class="htsay">${esc(ask.x)}</p>` : G.you ? '' : !htVoice(G) ? '<p class="htsay">He does not ask for your opinion yet. Earn his trust first.</p>' : `<div class="htr"><b>Ask him for one change</b><div class="hto">${htAsks(G, i).map(([k, v, t, g]) => `<button data-a="htask|${k}|${v}">${t}<small>${Math.round(htOdds(g) * 100)}% he agrees</small></button>`).join('')}</div></div>`);
  },
  dress() { // turns the plain halftime panel into this one: the old numbers move to the Stats tab
    const G = Game.G, p = $('#panel .drive.ht'); if (!p?.insertAdjacentHTML || !p.classList || p.classList.contains('hta') || !G || Tut.on) return; p.classList.add('hta'); if (LV.watching) p.querySelector('[data-a=half]')?.remove(); else if (this.put && !LV.live) this.hold(); p.querySelector('.hg')?.insertAdjacentHTML('beforebegin', '<div class="htn"></div><div class="htb"></div>'); this.draw();
  },
  draw() {
    const G = Game.G, p = $('#panel .drive.hta'), box = p?.querySelector('.htb'), nav = p?.querySelector('.htn'); if (!box || !nav) return; const i = this.i, at = box.scrollTop, tab = (k, n) => `<button class="${this.tab === k ? 'on' : ''}" aria-pressed="${this.tab === k}" data-a="httab|${k}">${n}</button>`; p.classList.toggle('st', this.tab === 'st');
    const say = htBoss() === 'say', two = htBoth() ? [1, 0].map(j => `<button class="${j === i ? 'on' : ''}" aria-pressed="${j === i}" data-a="htteam|${j}">${esc(T(j ? G.a : G.h).ab)}</button>`).join('') : ''; nav.innerHTML = tab('adj', 'Adjust') + tab('st', 'Stats') + (two ? `<span>${two}</span>` : '') + (say || this.tab === 'st' ? '' : '<button class="htc" data-a="htcoach">Use the coach\'s picks</button>');
    box.innerHTML = `<div class="htl">${this.half(G, i)}${this.half(G, 1 - i)}</div><div class="htp">${say ? this.told(G, i) : this.choose(G, i)}</div>`; box.scrollTop = at;
  },
  // Touching anything stops the count, except against a person, who should not have to wait for you.
  hold() { this.put = 1; if (LV.live) return; clearTimeout(Game.tm); const s = $('#panel [data-a=half] small'); if (s) s.textContent = 'When you are ready'; },
  changed() { const G = Game.G; this.hold(); if (LV.live && LV.watching) { LV.emit({ k: 'adj', a: G.adj[LV.seat] }); LV.flush(); } this.draw(); },
  can(G) { return !!G?.ht && !!G.adj && !G.over && !!$('#panel .drive.hta'); },
  list(a, G) { const p = a.feat && P(a.feat); return [a.atk !== 'bal' && HT_ATK[a.atk][0], a.prot !== 'std' && 'protection: ' + HT_PROT[a.prot][0], p && 'the ball to ' + nm(p), a.def !== 'std' && HT_DEF[a.def][0]].filter(Boolean).map((x, n) => n && !p ? x.toLowerCase() : n ? x[0].toLowerCase() + x.slice(1) : x[0].toUpperCase() + x.slice(1)).join(', '); },
};
{ const old = Game.panel; Game.panel = function (h) { old.call(this, h); if (h && this.G?.ht && this.G.adj) Half.dress(); }; } // also when the page is drawn again, as after turning a phone
{ const old = Game.halftime; Game.halftime = function () { const G = this.G; if (Tut.on) return old.call(this); htPrep(G); Half.open(); old.call(this); if (LV.watching) return; if ($('#panel .drive.hta')) this.auto(LV.live ? HT_LIVE : HT_WAIT); }; }
{ const old = LV.half; LV.half = function () { if (this.watching && Game.G.ht && !this.halfOn) { htPrep(Game.G); Half.open(); } old.call(this); }; }
{ const old = LV.heard; LV.heard = function (d) { // the side without the ball sends its changes to the device that runs the game
  if (d && d.u !== this.me && Array.isArray(d.m) && this.on && !this.watching && Game.G?.q === 3) for (const m of d.m) if (m?.k === 'adj') { const G = Game.G, i = 1 - this.seat; htPrep(G); G.adj[i] = htClean(G, i, m.a); } return old.call(this, d);
}; }
Object.assign(Game.act, {
  httab(k) { if (!Half.can(Game.G)) return; Half.tab = k === 'st' ? 'st' : 'adj'; Half.hold(); Half.draw(); }, htteam(j) { if (!Half.can(Game.G) || !htBoth()) return; Half.i = +j ? 1 : 0; Half.hold(); Half.draw(); },
  htset(k, v) {
    const G = Game.G, i = Half.i, o = { atk: HT_ATK, prot: HT_PROT, def: HT_DEF }[k], b = htBoss(); if (!Half.can(G) || !htMine(G, i) || b === 'say' || b === 'off' && k === 'def') return; if (LV.live && LV.watching && !LV.joined) return nope('No live connection right now.');
    const p = k === 'feat' && htMen(G, i).find(p => String(p.id) === v); if (o ? !o[v] : k !== 'feat' || v !== '0' && !p) return; G.adj[i][k] = o ? v : p?.id || 0; Half.changed();
  },
  htcoach() { const G = Game.G, i = Half.i, b = htBoss(); if (!Half.can(G) || !htMine(G, i) || b === 'say') return; if (LV.live && LV.watching && !LV.joined) return nope('No live connection right now.'); G.adj[i] = htAdvice(G, i); Half.changed(); },
  htask(k, v) {
    const G = Game.G, i = Half.i; if (!Half.can(G) || htBoss() !== 'say' || G.htAsk || !htVoice(G)) return; const x = htAsks(G, i).find(x => x[0] === k && String(x[1]) === v); if (!x) return; const nfl = L.mode === 'player' && !L.collegeCareer, yes = compHash(['half', L.seed0, L.year, L.week, G.plays, k, v].join(':')) < htOdds(x[3]);
    if (nfl) said(yes); if (yes) G.adj[i][k] = x[1]; G.htAsk = { yes: yes ? 1 : 0, sc: [...G.sc], x: `${bossName()}: ${yes ? '"All right, we do it your way."' : '"I hear you, but we stay with my plan."'}` }; Half.changed();
  },
});
{ const old = Game.act.half; Game.act.half = function () {
  const G = Game.G; if (G?.ht && G.adj && !Tut.on) { for (const i of [0, 1]) if (Half.fresh(G, i) && G.defHab) G.defHab[i] = null; const x = Half.put && !htBoth() && htBoss() !== 'say' && Half.list(G.adj[Game.mine], G); if (x) toast('Second half: ' + x); } return old();
}; }
for (const k of ['httab', 'htteam', 'htset', 'htcoach', 'htask']) UISND[k] = 'tab';
// My Career: advice he took at halftime is judged by the second half.
{ const old = v2GameRecord; v2GameRecord = function (g, G) { const i = yourSide(G), s = G.htAsk; old(g, G); if (!s?.yes || i < 0 || g.star || L.college || L.mode !== 'player' || !qc() || qc().done) return; const d = G.sc[i] - s.sc[i] - (G.sc[1 - i] - s.sc[1 - i]); if (!d) return; paid(d > 0, 1.5, 1.5); v2Note(d > 0 ? `Your halftime advice worked. You won the second half by ${d}, and ${bossName()} trusts you more.` : `Your halftime advice did not work. You lost the second half by ${-d}, and ${bossName()} trusts you a little less.`); }; }
