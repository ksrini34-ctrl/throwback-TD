// Franchise: three goals for every game, one for the result, one for the offense and one for the defense. They come from how the
// two rosters compare, so they fit the opponent. My Career and Coach Career have their own weekly goals (qblife.js, coaching.js).
const GOAL_REP = [.3, -.2]; // what a goal met or missed does to your reputation. Hitting two of three also lifts morale a little
const teamSum = (G, tid, k) => Object.keys(G.box).reduce((n, id) => n + (P(id)?.tid === tid ? G.box[id][k] || 0 : 0), 0);
const GOAL_CHECK = { // each returns whether it was met, and what happened
  win: (n, G, i) => [G.sc[i] > G.sc[1 - i], `${G.sc[i]}-${G.sc[1 - i]}`],
  close: (n, G, i) => [G.sc[i] >= G.sc[1 - i] - n, `${G.sc[i]}-${G.sc[1 - i]}`],
  score: (n, G, i) => [G.sc[i] >= n, plural(G.sc[i], 'point')],
  hold: (n, G, i) => [G.sc[1 - i] <= n, plural(G.sc[1 - i], 'point')],
  rush: (n, G, i) => [(G.tot[i].r || 0) >= n, `${G.tot[i].r || 0} yards`],
  safe: (n, G, i) => [(G.tot[i].to || 0) <= n, plural(G.tot[i].to || 0, 'turnover')],
  sacks: (n, G, i) => [(G.tot[1 - i].sk || 0) >= n, plural(G.tot[1 - i].sk || 0, 'sack')],
  take: (n, G, i) => [(G.tot[1 - i].to || 0) >= n, plural(G.tot[1 - i].to || 0, 'takeaway')],
};
function teamGoals() {
  if (!v2Franchise() || !['reg', 'post'].includes(L.phase)) return null; const g = myGame(); if (!g) return null; const k = v2Clock(); if (L.fg?.k === k) return L.fg;
  const foe = g.h === me() ? g.a : g.h, gap = teamRate(me()) - teamRate(foe), h = compHash('fg' + k), z = Math.floor(h * 97) % 3, lu = lineup(me()), pts = r => Math.round(clamp(r, 10, 34)), run = T(me()).coach?.os === 'Power Run', a = [];
  if (gap > -.3) a.push({ k: 'win', n: 0, x: `Beat ${theT(T(foe))}` }); else a.push({ k: 'close', n: 7, x: `Stay within 7 points of ${theT(T(foe))}` });
  const want = pts(16.7 + 8.1 * offRate(me()) - 6.9 * defRate(foe) + 1), allow = pts(16.7 + 8.1 * offRate(foe) - 6.9 * defRate(me()) - 3);
  a.push(run || h < .34 ? { k: 'rush', n: run ? 135 : 115, x: `Run for ${run ? 135 : 115} yards` } : h < .7 ? { k: 'score', n: want, x: `Score ${want} points` } : { k: 'safe', n: 1, x: 'No more than 1 turnover' });
  a.push(z === 0 ? { k: 'hold', n: allow, x: `Hold them to ${allow} points` } : z === 1 ? { k: 'sacks', n: 3, x: 'Sack their quarterback 3 times' } : { k: 'take', n: 1, x: 'Force a turnover' });
  return L.fg = { k, foe, a, last: L.fg?.last };
}
{
  const book = bookResult; bookResult = function (g, G) {
    const mine = v2Franchise() && !g.star && (g.h === me() || g.a === me()) ? teamGoals() : null, i = G.tm.findIndex(t => t.tid === me());
    if (mine && i >= 0) { const a = mine.a.map(x => { const [ok, got] = GOAL_CHECK[x.k](x.n, G, i); return { x: x.x, ok: ok ? 1 : 0, got }; }), met = sum(a, x => x.ok); mine.last = { w: weekLabel(), a, met }; L.rep = clamp(L.rep + met * GOAL_REP[0] + (3 - met) * GOAL_REP[1], 0, 100); if (met > 1) for (const p of roster(me())) p.morale = clamp(p.morale + 1, 0, 100); }
    book(g, G);
  };
}
const goalRows = a => `<div class="fg">${a.map(x => `<div class="${x.ok === undefined ? '' : x.ok ? 'yes' : 'no'}"><b>${esc(x.x)}</b>${x.got ? `<span>${x.ok ? 'Met' : 'Missed'}: ${x.got}</span>` : ''}</div>`).join('')}</div>`;
function goalPanel() { const g = teamGoals(); return g ? tapPn('view|coaching', 'Goals this week', goalRows(g.a), 'fgp') : ''; }

// ---- the coaching side of a franchise ----
// Everything a head coach does is behind Coaching. Everything a general manager does is behind GM office.
V.coaching = () => {
  const c = coach(), t = T(me()), up = callUps().length, sick = roster(me()).filter(p => p.inj && !p.inj.play).length, grow_ = roster(me()).filter(canGrow).length, pairsN = roster(me()).filter(mentorOf).length, open = ['oc', 'dc'].filter(k => !t[k]).length, g = teamGoals(), last = (g || L.fg)?.last;
  const door = (a, n, s, cls = '') => `<button class="${cls}" data-a="${a}"><b>${n}</b><small>${s}</small></button>`;
  return page({ t: 'Coaching', sub: 'Game plan, lineup and player growth', l: dateChip(), r: chip(`${Math.round(morale())}% ${moodFace(morale())}`), foot: [homeB(), btn('view|office', 'GM office'), btn('view|roster', 'Roster'), ...advOff()], body: (w, h, port) => scroller('coaching', h, `<div class="ofc"><div class="tiles t4">${
    door('schemes|o', 'Offense', c ? esc(c.os) : 'No coach')}${door('schemes|d', 'Defense', c ? esc(c.ds) : 'No coach')}${
    door('ros|Lineup', 'Lineup', up ? `<i class="flag">${up} reserve${up > 1 ? 's' : ''} should play</i>` : 'Best players are in')}${door('ros|Carries', 'Carries', `${t.rb.split}/${100 - t.rb.split} split`)}${
    door('ros|Growth', 'Growth', `${grow_} can still improve`)}${door('ros|Mentors', 'Mentors', pairsN ? plural(pairsN, 'pair') : 'Nobody paired yet')}${
    door('ros|Health', 'Health', sick ? `<i class="badc">${sick} out hurt</i>` : 'Nobody is out')}${door('view|coach', 'Staff', open ? `<i class="badc">${open} open job${open > 1 ? 's' : ''}</i>` : `${esc(t.oc.ln)}, ${esc(t.dc.ln)}`)}</div><div class="two aug">${
    g ? pn('Goals this week', goalRows(g.a)) : pn('Goals this week', `<p class="dim">${L.phase === 'reg' ? 'No game this week.' : 'Three new goals come with every game.'}</p>`)}${last ? pn(`${last.w}: ${last.met} of 3 met`, goalRows(last.a)) : ''}</div></div>`) });
};
VIEWS.push(['coaching', 'Coaching']);
const coachB = () => ib('view|coaching', 'back', 'Coaching');
ACT.tblock = () => { closeModal(); UI.sub.ts = 'block'; UI.sub.bp = 'All'; ACT.view('trade'); };
Menus.NAV = /^(view|sub|ros|words|needman|pt|staff|reals|dsort|news|mail|box|stages|extra|needs|todo|tblock|schemes)(\||$)/;
