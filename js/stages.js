// Team stages. Every team is contending, buying, selling or rebuilding. The stage follows from its roster, its record and
// the age of its best players, and it decides who a team trades for, bids on, keeps and drafts. Your own stage is only shown.
const STG = {
  con: { n: 'Contending', v: 'contending', lean: 1, d: 'Wants proven players now and pays with picks and prospects.', say: 'We are playing for a title. We want proven players.' },
  buy: { n: 'Buying', v: 'buying', lean: .6, d: 'One or two starters short. Will spend picks to get them.', say: 'We are buying. Who can help us this year?' },
  sell: { n: 'Selling', v: 'selling', lean: -.6, d: 'Listens on veterans. Wants picks and younger players.', say: 'We are selling. Our veterans are available for picks.' },
  reb: { n: 'Rebuilding', v: 'rebuilding', lean: -1, d: 'Building for later. Values picks and young players most.', say: 'We are rebuilding. Picks and young players get our attention.' },
};
const stageOf = id => { if (!T(id).stg) setStages(1); return T(id).stg; };
const leanOf = id => STG[stageOf(id)].lean;
// How strong each team is right now, next to the rest of the league: 0 is average, 1 is clearly good.
function stageScores() {
  const r = L.teams.map(t => teamRate(t.id)), m = avg(r, x => x), sd = Math.sqrt(avg(r, x => (x - m) ** 2)) || 1, out = {};
  for (const t of L.teams) {
    const g = t.w + t.l + t.t, last = t.lp === undefined ? 0 : (clamp(t.lp, 0, 1) - .5) * 1.4; // last year fades as this one is played
    let x = clamp((r[t.id] - m) / sd, -2, 2) * .65 + (winPct(t) - .5) * 4.2 * g / (g + 5) + last * 5 / (5 + g * 1.5) + (L.phase === 'off' ? clamp((capRoom(t.id) - 30) / 120, -.15, .3) : 0);
    if (g > 4 && L.phase === 'reg') { const w = winPct(t), near = g > 7; if (w > (near ? .53 : .62)) x = Math.max(x, .25); else if (w < (near ? .4 : .31)) x = Math.min(x, -.25); else if (w < .42) x = Math.min(x, .5); } // nobody sells at 6-2 or chases a title at 2-4
    if (L.phase === 'off' && (t.id === L.champ || (g > 7 && winPct(t) > .53))) x = Math.max(x, .25); // nor does a winner the day after the season
    out[t.id] = x;
  }
  return out;
}
// Average age of the players a team is built on.
const coreAge = id => { const c = roster(id).filter(p => p.pos !== 'K').sort((a, b) => raw(b) - raw(a)).slice(0, 9); return c.length ? avg(c, p => p.age - (p.pos === 'QB' ? 4 : 0)) : 27; };
function stageFor(id, x, was) { // a team has to move clearly past a line before it changes course
  const up = was && STG[was].lean > 0, con = was ? was === 'con' ? .54 : .8 : .72, mid = was ? up ? -.2 : .2 : 0; if (x > con) return 'con'; if (x > mid) return 'buy';
  return x < (was === 'reb' ? -.55 : -.85) || coreAge(id) < (was === 'reb' ? 26.5 : 26) ? 'reb' : 'sell';
}
// all: decide from scratch, used for new and older saves.
function setStages(all) {
  const s = stageScores(), moved = [];
  for (const t of L.teams) { if (!all && L.phase === 'reg' && t.stw > clockNow()) continue; const was = all ? undefined : t.stg, k = stageFor(t.id, s[t.id], was); if (k !== t.stg) { if (t.stg && !all) moved.push([t.id, t.stg, k]); t.stg = k; t.stw = clockNow() + 3; } } // a team sticks with a new course for a while
  return moved;
}
function weekStages() { // from Week 4 on, once the record means something
  if (L.week < 4) return; const m = setStages().filter(([id, a, b]) => id !== me() && (STG[a].lean > 0) !== (STG[b].lean > 0)); if (!m.length || L.week > 12) return;
  const [id, , k] = m.sort((a, b) => teamRate(b[0]) - teamRate(a[0]))[0], t = T(id); news(`${tname(id)} ${does(id, 'are')} ${recStr(t)} and now ${STG[k].v}.`);
}
// Is this piece about winning now (1) or about later (-1)?
const nowOf = a => { if (isPick(a)) return -1; const late = a.age - (DECLINE[a.pos] - 4); return late >= 0 ? Math.min(1, .55 + late * .15) : a.age <= 25 ? -clamp(.35 + (a.pot - raw(a)) * .6, .35, 1) : 0; };
const wantOf = (a, id) => nowOf(a) * leanOf(id);
// What the stage does to a price. A piece you got by trade this season earns no premium, so passing players between buyers and sellers does not pay.
function stagePrice(a, id, giving) {
  if (id === me()) return 1; const w = clamp(wantOf(a, id)+v21GmTrade(a,id),-1.5,1.5); if (giving) return 1 + w * (w > 0 ? .12 : .06);
  return a.fl > clockNow() ? Math.min(1, 1 + w * .12) * .93 : 1 + w * (w > 0 ? .15 : .12);
}
// ---- trades between other teams ----
// Finding a deal and making it are two steps, so that a rumor can come before the trade (js/deadline.js).
function sellerTrade() { const d = sellerDeal(); if (d) sellerMove(d); return !!d; }
function sellerDeal() {
  const by = f => L.teams.filter(t => !isMine(t.id) && t.id !== me() && f(leanOf(t.id))), S1 = shuffle(by(x => x < 0)), B1 = shuffle(by(x => x > 0)), top = power().slice(0, 2);
  for (const a of S1.slice(0, 6)) {
    if (a.sold?.y === L.year && a.sold.n >= 2) continue;
    const p = roster(a.id).filter(x => x.pos !== 'K' && !v21CoreQB(x) && healthy(x) && !noTrade(x) && nowOf(x) > 0 && playerValue(x) > 10 && (x.sold || 0) < clockNow()).map(x => [x, playerValue(x) * rnd(.5, 1) * (x.blk ? 1.6 : 1)]).sort((x, y) => y[1] - x[1])[0]?.[0]; if (!p) continue;
    for (const b of B1) {
      if (top.includes(b) || capRoom(b.id) < p.con.sal + 1) continue; const mates = roster(b.id).filter(x => x.pos === p.pos && healthy(x)).sort((x, y) => raw(y) - raw(x)), w = mates[LIMIT[p.pos] - 1]; if (w && raw(p) < raw(w) + .35) continue;
      const ask = valueTo(p, a.id, true), most = valueTo(p, b.id), ks = L.picks.filter(k => k.own === b.id && !usedPick(k) && v21SpendPick(b.id,k)).map(k => [[k], pickValue(k)]), k = [...ks, ...ks.flatMap((x, i) => ks.slice(0, i).map(y => [[...y[0], ...x[0]], x[1] + y[1]]))].filter(([, v]) => v * 1.12 >= ask * .95 && v <= most * 1.05).filter(([z]) => z.length < 2 || p.pos === 'QB' || raw(p) >= 4.25 || z.some(x => x.r > 1)).sort((x, y) => x[1] - y[1])[0]; if (!k) continue;
      return { a, b, p, ks: k[0] };
    }
  }
  return null;
}
function sellerMove({ a, b, p, ks }) {
  p.tid = p.lastTid = b.id; p.blk = false; p.sold = clockNow() + 20; ks.forEach(x => x.own = a.id); a.sold = { y: L.year, n: a.sold?.y === L.year ? a.sold.n + 1 : 1 }; tidyTeam(a.id); tidyTeam(b.id);
  news(`Trade: ${tname(b.id)}, ${STG[stageOf(b.id)].v}, ${does(b.id, 'get')} ${full(p)} (${spotOf(p)}, ${ovrT(p)}) from ${tname(a.id)} for ${ks.map(x => `a ${pickName(x)} pick`).join(' and ')}.`, { p: p.id });
}
// A seller calls you: one of his veterans who would start for you, for picks.
function sellerCall() { return withPicksPriced(findSeller); }
function findSeller() {
  const ts = shuffle(L.teams.filter(t => t.id !== me() && leanOf(t.id) < 0 && L.rel[t.id] >= -6)), mine = L.picks.filter(k => k.own === me() && !usedPick(k)).sort((a, b) => pickValue(a) - pickValue(b));
  for (const t of ts.slice(0, 8)) for (const p of shuffle(roster(t.id).filter(x => x.pos !== 'K' && !v21CoreQB(x) && healthy(x) && !noTrade(x) && nowOf(x) > 0 && playerValue(x) > 8 && upgrade(x)))) {
    const ok = m => tradeEval(t.id, m, [p.id]).ratio >= 1 && !tradeProblem(t.id, m, [p.id]), fair = m => m && sum(m, pickValue) < playerValue(p) * 1.35 && { tid: t.id, mine: m.map(k => k.id), theirs: [p.id] };
    const one = mine.find(k => ok([k.id])), two = one ? null : mine.flatMap((k, i) => mine.slice(0, i).map(j => [j, k])).map(m => [m, sum(m, pickValue)]).filter(x => x[1] < playerValue(p) * 1.35).sort((a, b) => a[1] - b[1]).find(([m]) => ok(m.map(k => k.id)))?.[0], c = fair(one ? [one] : two); if (c) return c;
  } return null;
}
// ---- showing it ----
const stageTag = id => { const k = stageOf(id); return `<i class="stg ${k}">${STG[k].n}</i>`; };
const stagesBody = (h, act) => scroller('stg', h, `<div class="sgs">${Object.keys(STG).map(k => { const a = L.teams.filter(t => stageOf(t.id) === k).sort((x, y) => winPct(y) - winPct(x) || teamRate(y.id) - teamRate(x.id)); return pn(`<i class="stg ${k}">${STG[k].n}</i>`, `<p>${STG[k].d}</p>` + (a.map(t => `<button class="tl ${t.id === me() ? 'me' : ''}" data-a="${t.id === me() ? 'team' : act}|${t.id}">${helmet(t, 22)}<span title="${esc(tname(t))}">${esc(t.ab)} <small class="dim">${v21GmName(t.id)}</small></span>${needsOf(t.id).length ? `<em class="w2 dim">${needsOf(t.id).join(' ')}</em>` : ''}<em class="w2">${recStr(t)}</em></button>`).join('') || '<p class="dim">No team right now.</p>')); }).join('')}</div>`);
const stagesScreen = () => page({ t: 'Team stages', sub: runsTeam() ? 'With what each team needs. Tap one to trade' : 'With what each team needs', r: dateChip(), foot: [closeB()], body: (w, h) => stagesBody(h, runsTeam() ? 'trwith' : 'team') });
