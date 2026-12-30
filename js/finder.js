// Trade finder and the league trade block.
// The finder asks every team what it would send for what you are giving up. Every offer passes the same checks as the
// trade table, fits both caps, and never gives you more than a fair price, so shopping around cannot create value.
const fairOf = a => { const v = isPick(a) ? pickValue(a) : playerValue(a); return v > 0 && !isPick(a) ? v * blockCut(a) : v; };
const youth = p => p.age <= 24 && p.pot > raw(p) + .3;
function findOffers(mine, pos = 'All') {
  if (tradeClosed()) return []; const A = mine.map(asset), gone = A.filter(a => !isPick(a)), cap = sum(A, fairOf); if (cap < 3) return [];
  const left = roster(me()).filter(p => !gone.includes(p)), top = (ps, k) => { const a = ps.filter(p => p.pos === k && healthy(p)).map(raw).sort((x, y) => y - x); let s = 0; for (let i = 0; i < LIMIT[k]; i++) s += a[i] || 1; return s; };
  const st = {}, up = p => { const s = p.pos in st ? st[p.pos] : (st[p.pos] = starterOf(p.pos)); return !s || raw(p) > raw(s) + .4; }, base = {}, was = k => base[k] ?? (base[k] = anyPos() ? Math.max(top(left, k), top(left.concat(gone), k) - .5) : top(left, k)), lone = anyPos() ? 8 : 22, out = [];
  for (const t of L.teams) {
    if (t.id === me() || L.jobs?.includes(t.id)) continue;
    const pool = tradeIds(t.id).map(asset).filter(a => isPick(a) || (a.pos !== 'K' && (a.pos !== 'QB' || gone.some(p => p.pos === 'QB') || a.res || anyPos() && (pos === 'QB' || !v21CoreQB(a))))).map(a => ({ id: a.id, a, v: valueTo(a, t.id, true), f: fairOf(a) })).filter(x => x.v >= 3 && x.f >= 2 && x.f <= cap);
    if (!pool.length) continue; const big = pool.reduce((m, x) => x.v > m.v ? x : m), room = tradeEval(t.id, mine, [big.id]).ratio * big.v, fits = s => sum(s, x => x.v) <= room && sum(s, x => x.f) <= cap;
    const want = x => pos === 'All' || (pos === 'Picks' ? isPick(x.a) : x.a.pos === pos), sets = [], ok = pool.filter(x => x.v <= room);
    ok.forEach((x, i) => { if (want(x)) sets.push([x]); for (let j = 0; j < i; j++) { const y = ok[j]; if ((pos === 'Picks' ? want(x) && want(y) : want(x) || want(y)) && fits([x, y])) { sets.push([x, y]); for (let k = 0; k < j; k++) { const z = ok[k]; if (isPick(z.a) && isPick(y.a) && fits([x, y, z])) sets.push([x, y, z]); } } } });
    // Close to the full price first, then help for your lineup, at any position: the hole you make yourself counts for little, or every
    // offer would be a swap at the same spot. A backup with no upside is not worth a spot.
    const rate = s => { const ps = s.map(x => x.a).filter(a => !isPick(a)); let g = 0; for (const k of new Set(ps.map(p => p.pos))) g += (top(left.concat(ps), k) - was(k)) * POSW[k]; return 100 * sum(s, x => x.f) / cap + 7 * g + (s.some(x => isPick(x.a)) ? 3 : 0) + 6 * ps.filter(youth).length - 9 * (s.length - 1) - lone * ps.filter(p => !youth(p) && !up(p) && top(left.concat(p), p.pos) - was(p.pos) < .2).length; };
    const best = sets.map(s => ({ s, f: sum(s, x => x.f) })).filter(x => x.f >= cap * .55).sort((a, b) => b.f - a.f).slice(0, 90).map(x => ({ ...x, r: rate(x.s) })).sort((a, b) => b.r - a.r).slice(0, 30);
    for (const b of best) { const theirs = b.s.map(x => x.id); if (tradeEval(t.id, mine, theirs).ratio < 1 || tradeProblem(t.id, mine, theirs)) continue; const r = roomAfter(t.id, theirs, mine); if (r < -.01 && r < capRoom(t.id)) continue; out.push({ tid: t.id, mine: [...mine], theirs, r: b.r }); break; }
  }
  return out.sort((a, b) => b.r - a.r).slice(0, 16);
}
// Offers for one package, or for each player you have on the block. Kept until something changes, so going back shows the same list.
const offerSets = () => UI.fnd === 'block' ? myBlock().filter(p => !justSigned(p) && !noTrade(p)).map(p => [p.id]) : [UI.tr.mine], offersKey = pos => JSON.stringify([offerSets(), pos, clockNow(), L.phase, L.stage, L.gd, (L.tlog || []).length, capUsed(me()), roster(me()).length, L.draft?.i]);
function offersNow(pos) {
  const block = UI.fnd === 'block', sets = offerSets(), key = offersKey(pos);
  if (UI.fo?.key !== key) UI.fo = { key, a: sets.filter(s => s.length).flatMap(s => findOffers(s, pos).slice(0, block ? 6 : 16)).sort((a, b) => b.r - a.r).slice(0, 24) }; return UI.fo.a;
}
const giveName = id => { const a = asset(id); return isPick(a) ? `${a.y} R${a.r}` : `${spotOf(a)} ${nm(a)}`; };
function offerCard(o, i, block) {
  const t = T(o.tid), A = o.theirs.map(asset);
  return `<button class="of" data-a="fopen|${i}" title="Open this offer from ${esc(tname(o.tid))}"><span class="oh" style="background:${t.c1};color:${inkOn(t.c1)};border-color:${t.c2}">${helmet(t, 40)}<b>${esc(t.name)}<small>${block ? 'for ' + esc(giveName(o.mine[0])) : recStr(t)}</small></b>${stageTag(o.tid)}</span><span class="ob">${A.filter(a => !isPick(a)).map(p => tradeCard(p, { flags: upgrade(p) ? '<span class="chip y">+</span>' : '' })).join('')}${A.some(isPick) ? `<span class="op">${A.filter(isPick).map(x => pickTag(x)).join('')}</span>` : ''}</span></button>`;
}
function finderPage(s) {
  const block = UI.fnd === 'block', pos = UI.sub.fp || 'All', bad = tradeClosed() ? 'The trade deadline has passed. Trades reopen after the season.' : (() => { const f = block ? null : s.mine.map(asset).find(a => !isPick(a) && (justSigned(a) || noTrade(a))); return f ? tradeProblem(s.tid, s.mine, []) : ''; })(), a = bad ? [] : offersNow(pos);
  const none = bad || (block && !myBlock().length ? 'Nobody of yours is on the trade block yet.' : pos !== 'All' ? `Nobody offers ${pos === 'Picks' ? 'only picks' : (/^[ILOR]/.test(pos) ? 'an ' : 'a ') + pos} for that. Try All.` : 'No team wants that package right now. Add a pick, or give up someone else.');
  return page({ t: 'Trade finder', sub: block ? 'Offers for your players on the block' : 'You give ' + esc(s.mine.map(giveName).join(', ')), l: capChip(), r: chip(`${a.length} offer${a.length === 1 ? '' : 's'}`), foot: [ib('sub|ts|', 'back', 'Back to the trade table'), block ? btn('blkmine', 'Change who is listed') : btn('tradd|mine|All', 'Change what you give'), btn('sub|ts|block', 'Trade block')], body: (w, h, port) => tabs('fp', ['All', ...POS.filter(x => x !== 'K'), 'Picks'], pos) + (a.length ? grid('fo', a.map((o, i) => offerCard(o, i, block)), w, h - tabH(port, 2), { cw: port ? 34 : 30, ch: port ? 17.2 : 16.4, mw: 48, mh: 17.6 }) : `<p class="none">${none}</p>`) });
}
// ---- the trade block ----
const myBlock = () => roster(me()).filter(p => p.blk);
// Each week every other team picks who it would move: sellers and rebuilders list veterans, buyers and contenders list spare depth.
function refreshBlock() {
  const key = `${clockNow()}${L.phase}${L.stage || ''}${me()}`; if (L.bk === key) return; L.bk = key; const now = clockNow(), by = {}; for (const p of Object.values(L.pl)) if (p.tid >= 0 && p.tid !== me()) (by[p.tid] || (by[p.tid] = [])).push(p);
  for (const t of L.teams) {
    if (t.id === me()) continue; const k = stageOf(t.id), out = k === 'sell' || k === 'reb', r = by[t.id] || [];
    const c = r.map(p => { const v = playerValue(p); if (p.pos === 'K' || v < 4 || (p.sold || 0) > now || noTrade(p)) return null; let s = p.blk ? 8 : 0; if (out) { if (p.age < 27) return null; s += v + (p.age - 26) * 3; } else { if (!p.res && p.con.sal < market(p) * 1.15) return null; s += v; } return { p, s }; }).filter(Boolean).sort((a, b) => b.s - a.s).slice(0, k === 'reb' ? 3 : out ? 2 : 1);
    for (const p of r) p.blk = c.some(x => x.p === p);
  }
}
// Sort and overall filter, shared by the league list and yours. Yours starts in position order, the league list with the best first.
const BSORT = { stars: ['Highest overall', (a, b) => raw(b) - raw(a)], low: ['Lowest overall', (a, b) => raw(a) - raw(b)], young: ['Youngest', (a, b) => a.age - b.age || raw(b) - raw(a)], old: ['Oldest', (a, b) => b.age - a.age || raw(b) - raw(a)], cheap: ['Lowest salary', (a, b) => a.con.sal - b.con.sal || raw(b) - raw(a)], paid: ['Highest salary', (a, b) => b.con.sal - a.con.sal || raw(b) - raw(a)], pos: ['Position', (a, b) => byPos(a, b)] };
const BSTAR = { any: ['Any overall', () => true], s5: ['97 and up', n => n >= 97], s4: ['88 and up', n => n >= 88], s3: ['80 and up', n => n >= 80], is4: ['88 to 96', n => n >= 88 && n < 97], is3: ['80 to 87', n => n >= 80 && n < 88], is2: ['74 to 79', n => n >= 74 && n < 80], is1: ['Under 74', n => n < 74] };
const pickOne = (c, n, list, cur) => `<select class="fs ${list === BSTAR && cur !== 'any' ? 'on' : ''}" data-c="${c}" aria-label="${n}">${Object.entries(list).map(([k, [t]]) => `<option value="${k}" ${k === cur ? 'selected' : ''}>${t}</option>`).join('')}</select>`;
CHG.bsort = v => { UI.sub.bs = v; UI.pg.bk = 0; redraw(); }; CHG.bstar = v => { UI.sub.bf = v; UI.pg.bk = 0; redraw(); };
function blockPage(s) {
  refreshBlock(); const pos = UI.sub.bp || 'All', own = pos === 'Mine', so = BSORT[UI.sub.bs] ? UI.sub.bs : own ? 'pos' : 'stars', sf = BSTAR[UI.sub.bf] ? UI.sub.bf : 'any', all = Object.values(L.pl).filter(p => p.blk && p.tid >= 0 && p.tid !== me()), pl = (own ? roster(me()).filter(p => p.pos !== 'K') : all.filter(p => pos === 'All' || p.pos === pos)).filter(p => BSTAR[sf][1](polOverall(p))).sort(BSORT[so][1]), n = myBlock().length;
  UI.list = pl.map(p => p.id); const cards = pl.map(p => tradeCard(p, own ? { a: 'blkt|' + p.id, sel: p.blk, flags: p.blk ? '<span class="chip y">Listed</span>' : '' } : { a: 'want|' + p.id, flags: `<span class="chip y">${upgrade(p) ? '+ ' : ''}${T(p.tid).ab}</span>` }));
  return page({ t: 'Trade block', sub: own ? 'Tap to list. More calls, lower price' : 'Available at a small discount', l: capChip(), r: chip(own ? `${n} listed` : `${pl.length} players`), foot: [ib('sub|ts|', 'back', 'Back to the trade table'), pickOne('bsort', 'Sort by', BSORT, so), pickOne('bstar', 'Filter by overall', BSTAR, sf), own ? btn('sub|bp|All', 'League block') : btn('blkmine', `List your players${n ? ` (${n})` : ''}`), btn('blkfind', 'See offers for yours', 'go')], body: (w, h, port) => tabs('bp', ['All', ...POS.filter(x => x !== 'K'), ['Mine', 'Yours']], pos) + (cards.length ? grid('bk', cards, w, h - tabH(port, 2)) : `<p class="none">${sf !== 'any' ? 'Nobody matches that filter. Try Any overall.' : 'Nobody at this position is on the block.'}</p>`) });
}
Object.assign(ACT, {
  trfind() { UI.fnd = ''; if (!UI.tr.mine.length) { ACT.tradd('mine', 'All'); return toast('Pick who you would give up, then tap Find offers.'); } UI.sub.fp = 'All'; UI.pg.fo = 0; ACT.sub('ts', 'find'); },
  findfor(id) { closeModal(); UI.tr = { tid: UI.tr?.tid ?? (me() + 1) % 32, mine: [+id], theirs: [] }; UI.view = 'trade'; ACT.trfind(); },
  fopen(i) { const o = UI.fo.a[+i]; if (!o) return; UI.tr = { tid: o.tid, mine: [...o.mine], theirs: [...o.theirs] }; ACT.sub('ts', ''); },
  blkmine() { UI.sub.bp = 'Mine'; UI.pg.bk = 0; ACT.sub('ts', 'block'); }, blkfind() { if (!myBlock().length) { ACT.blkmine(); return toast('Tap the players you would move, then see their offers.'); } UI.fnd = 'block'; UI.sub.fp = 'All'; UI.pg.fo = 0; ACT.sub('ts', 'find'); },
  blkt(id) { listMine(P(id)); save(); redraw(); }, blk(id) { listMine(P(id)); redo(P(id)); },
});
// Being listed stings once a year, not every time you change your mind.
function listMine(p) { if (!p.blk && noTrade(p)) return nope(noTradeSay(p)); p.blk = !p.blk; if (p.blk && p.bm !== thisYear()) { p.bm = thisYear(); mor(p, -5); } }
