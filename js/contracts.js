// Contracts and free agency in depth: what moves a price, how length changes it, the market, the franchise tag and rival bids.
// The rules only. The screens are in contracts-ui.js. Salary only: no bonuses, no dead cap.
// ---- what a deal costs at each length ----
// How a player still getting better expects to grow, year by year. He sells his later years at what he thinks he will be worth.
function growthPath(p, n) { let s = raw(p); const out = []; for (let i = 0; i < n; i++) { out.push(s); const gap = p.pot - s, age = p.age + i; if (gap > .05 && age <= 27) s += Math.min(gap, Math.min(.62, .12 + gap * .36) * (age > 25 ? .45 : .82)); } return out; }
// What a deal is worth to its team per year. A young man paid ahead of his growth is not a bad contract.
const dealGap = (p, y) => { const s = p.con?.sal || 1.5, d = market(p) - s; return d >= 0 || p.age > 26 || y < 1 ? d : Math.min(0, avg(growthPath(p, Math.min(y, 4)), x => marketAt(p.pos, x)) - s); };
// Five multipliers on his asking price, one for each length. His favorite length is 1.
function lengthCosts(p, pref) {
  if (p.age <= 26 && p.pot > raw(p) + .3) { const v = growthPath(p, 5).map(s => Math.max(marketAt(p.pos, s), 1.5)), run = v.map((_, i) => avg(v.slice(0, i + 1))), base = run[pref - 1]; return run.map(x => Math.round(x / base * 100) / 100); }
  const old = p.age >= DECLINE[p.pos] - 2; return [1, 2, 3, 4, 5].map(y => 1 + (y < pref ? (pref - y) * .04 : old ? 0 : (y - pref) * .03)); // an older man never minds a longer deal
}
// What he wants for a deal of y years, from an ask made by askFor. Asks in older saves have no length costs.
const priceFor = (ask, y) => Math.round(clamp(ask.sal * (ask.m ? ask.m[y - 1] : 1 + Math.abs(y - ask.yrs) * .03), 1.5, ask.mx || 99) * 10) / 10;
// Everything that moves his price away from plain market value, as [reason, multiplier].
function askParts(p, tid) {
  const own = p.tid === tid, out = [], add = (t, x) => { if (Math.abs(x - 1) > .004) out.push([t, x]); }, won = (p.aw || []).filter(a => +a.slice(0, 4) >= L.year - (L.phase === 'reg' || L.phase === 'pre' ? 1 : 0));
  if (own) add(p.morale < 58 ? 'He is unhappy' : 'He likes it here', 1 + clamp((58 - p.morale) / 260, -.08, .2));
  if (p.age > DECLINE[p.pos]) add('His age', .82);
  if (won.length) add('Award season', 1 + Math.min(.12, won.length * .06));
  if (own && L.phase === 'off' && p.con?.yrs === 0 && L.champ === tid) add('Fresh champion', 1.06);
  if (own && L.phase !== 'off' && p.con?.yrs === 1) add('Deal before the market opens', .96);
  if (p.tid === -1 && L.phase === 'off' && L.heat?.[p.pos]) add(L.heat[p.pos] > 1 ? `${p.pos}s are in demand` : `Plenty of ${p.pos}s available`, L.heat[p.pos]);
  if (p.faDrop) add('Still waiting for a team', p.faDrop);
  if (L.phase === 'reg' && p.tid === -1) add('Signing in season', .85);
  if (tid === me() && L.brk) add('You cut players you just signed', 1 + Math.min(.1, L.brk * .025));
  if (tid === me()) add('Difficulty', DIFF[L.gd].ask); return out;
}
// ---- talks ----
// One round of talks lasts until his patience runs out. After four weeks the agent picks up again, with a fresh price.
function talks(p) { const n = p.neg, now = clockNow(); if (!n || n.c === undefined || now - n.c >= 4 || now < n.c) p.neg = { ask: askFor(p, me()), pat: 3, c: now }; return p.neg; }
// A player you cut does not come straight back.
const grudge = p => p.tid === -1 && (p.cutAt || 0) > clockNow();
// ---- the franchise tag ----
// One year at the average of the five best paid at his position, or a fifth more than he made, never above the maximum.
function tagCost(p) { const top = Object.values(L.pl).filter(x => x.pos === p.pos && x.tid >= 0 && x.con && !x.con.rk).map(x => x.con.sal).sort((a, b) => b - a).slice(0, 5); return Math.round(clamp(Math.max(avg(top), market(p) * 1.1, (p.con?.sal || 0) * (p.con?.rk ? 1 : 1.2)), 1.5, MAX_SAL[p.pos]) * 10) / 10; }
const tagYear = () => L.year + 1, tagTwice = p => p.tg?.n >= 2 && p.tg.y === L.year; // tagged for the last two seasons: not a third time
function tagPlayer(p) { const s = tagCost(p), n = p.tg?.y === L.year ? p.tg.n + 1 : 1; p.con = { sal: s, yrs: 1 }; p.tg = { y: tagYear(), n }; p.neg = null; return s; }
function aiTags() {
  const done = []; for (const t of L.teams) {
    if (isMine(t.id)) continue; const p = roster(t.id).filter(p => p.con.yrs === 0 && !p.career && raw(p) >= 4 && p.pos !== 'K' && p.age <= DECLINE[p.pos] && !tagTwice(p)).sort((a, b) => playerValue(b) - playerValue(a))[0];
    if (!p || !chance(leanOf(t.id) > 0 ? .5 : .3)) continue; const s = tagCost(p); if (capRoom(t.id) - s < 14 || s > market(p) * 1.45) continue; tagPlayer(p); p.morale = clamp(p.morale - 8, 0, 100); done.push(p);
  }
  if (done.length) news(`Franchise tags: ${done.sort((a, b) => raw(b) - raw(a)).map(p => `${full(p)} (${spotOf(p)}, ${T(p.tid).ab})`).join(', ')}.`, { p: done[0].id });
}
// ---- the market ----
// What a team's picks in the coming draft will cost it. Other teams keep most of this money back in free agency.
const rookieBill = tid => L.phase !== 'off' || L.stage === 'udfa' ? 0 : sum(L.picks.filter(k => k.own === tid && k.y === L.year + 1 && !usedPick(k)), k => ROOKIE_PAY[k.r]);
// For each position: good players available against teams that need one. Few players and many buyers push prices up.
function marketHeat() {
  const free = Object.values(L.pl).filter(p => raw(p) >= 2.5 && (p.tid === -1 || (p.tid >= 0 && p.con?.yrs === 0))), out = {}, r = {};
  for (const pos of POS) { let need = 0; for (const t of L.teams) { const a = roster(t.id).filter(p => p.pos === pos && p.con?.yrs > 0).map(raw).sort((x, y) => y - x); for (let i = 0; i < LIMIT[pos]; i++) need += a[i] === undefined ? 1 : a[i] < 2.4 ? .5 : 0; } r[pos] = need / Math.max(1, free.filter(p => p.pos === pos).length); }
  const mid = avg(POS.map(k => Math.log(Math.max(.1, r[k])))); for (const pos of POS) out[pos] = pos === 'K' ? 1 : Math.round(clamp(1 + (Math.log(Math.max(.1, r[pos])) - mid) * .14, .9, 1.12) * 100) / 100; return out;
}
// The rivals after each free agent are set when a wave opens, so you can see who is in on him. Their money stays secret.
// A team goes after the players it wants most, two at a position at the most, until its money is spoken for.
function openBids(w) {
  const by = {}; for (const p of faPool()) { delete p.bids; if (waveOf(p) > w) continue; p.bids = []; for (const b of aiBids(p)) (by[b.tid] || (by[b.tid] = [])).push([p, b, playerValue(p) * rnd(.5, 1.5) * (1 + .3 * wantOf(p, b.tid))]); }
  for (const t in by) { let left = Math.max(12, capRoom(+t)) * 1.4, n = 0; const at = {}; for (const [p, b] of by[t].sort((x, y) => y[2] - x[2])) { if (n > 7) break; if (at[p.pos] > 1 || b.sal > left) continue; at[p.pos] = (at[p.pos] || 0) + 1; left -= b.sal; n++; p.bids.push(b); } }
}
// A bid only counts if that team still has the room and the need when he decides.
function liveBids(p) {
  if (!p.bids) return aiBids(p); return p.bids.filter(b => { const a = roster(b.tid).filter(x => x.pos === p.pos).sort((x, y) => raw(y) - raw(x)), w = a[LIMIT[p.pos] - 1]; return !isMine(b.tid) && (!w || raw(p) >= raw(w) + .45) && capRoom(b.tid) + 1.5 - 2 >= b.sal; });
}
const HOSTS = 3;
function hostPlayer(p) { if (!L.hosts || p.host || p.tid !== -1) return false; L.hosts--; p.host = 1; return true; } // he likes you a bit more, and lets slip what the others offer
const bestBid = p => liveBids(p).map(b => ({ ...b, u: appeal(p, b.tid, b) })).sort((a, b) => b.u - a.u)[0];
// Everything besides the money that moves him toward you or away from you.
function pullOf(p) {
  const w = winPct(T(me())), st = roster(me()).filter(x => x.pos === p.pos && raw(x) > raw(p)).length, up = [], dn = []; (st >= LIMIT[p.pos] ? dn : up).push(st >= LIMIT[p.pos] ? 'he would sit' : 'he would start');
  if (w >= .58) up.push('you win'); else if (w <= .42) dn.push('you lose'); if (L.rep >= 62) up.push('your reputation'); else if (L.rep <= 38) dn.push('your reputation'); if (p.lastTid === me()) up.push('he knows you'); if (p.host) up.push('his visit'); return { up, dn };
}
const offerW = u => u >= 1.12 ? ['Hard to beat', 'good'] : u >= 1.02 ? ['Strong', 'good'] : u >= .93 ? ['Fair', 'flag'] : ['Too low', 'badc'];
// Good players nobody has signed after the draft go to the teams that have the room and the need for them.
function lateSigns() {
  for (const p of faPool().filter(p => stars(p) >= 2.5 && healthy(p)).slice(0, 50)) {
    const t = shuffle(L.teams.filter(t => !isMine(t.id))).map(t => { const a = roster(t.id).filter(x => x.pos === p.pos).sort((x, y) => raw(y) - raw(x)), w = a[LIMIT[p.pos] - 1], ask = askFor(p, t.id).sal * .92; return { t, ask, g: raw(p) - (w ? raw(w) : 1), ok: capRoom(t.id) + (w ? 0 : 1.5) - 2 > ask }; }).filter(x => x.ok && x.g > .4).sort((a, b) => b.g - a.g)[0];
    if (!t) continue; signTo(p, t.t.id, Math.max(1.5, t.ask), p.age >= DECLINE[p.pos] - 1 ? 1 : 2); logDeal(p); tidyTeam(t.t.id); if (stars(p) >= 4) news(`${full(p)} (${spotOf(p)}, ${stars(p)} stars) finally finds a team: ${tname(t.t.id)}.`, { p: p.id });
  }
}
// The biggest signings of this offseason, for the market screen.
function logDeal(p) { if (!L.deals || p.con.sal < 4) return; L.deals.push({ p: p.id, t: p.tid, s: p.con.sal, y: p.con.yrs }); L.deals.sort((a, b) => b.s - a.s); L.deals.length = Math.min(L.deals.length, 30); }
function closeMarket() { L.heat = null; L.hosts = 0; for (const p of Object.values(L.pl)) { delete p.bids; delete p.host; } L.brk = Math.max(0, (L.brk || 0) - 1); }
// ---- looking ahead ----
// Deals count this season until they are shortened after the coaching stage.
const cutYet = () => L.phase === 'off' && !['review', 'retire', 'coach', 'scout'].includes(L.stage), firstYear = () => cutYet() ? L.year + 1 : L.year;
const yearsPaid = i => roster(me()).filter(p => p.con && p.con.yrs > i);
const picksCost = i => sum(L.picks.filter(k => k.own === me() && k.y <= firstYear() + i && k.y > firstYear() - 1 && !usedPick(k) && !(k.y === L.year && L.phase !== 'off') && !(k.y === L.year)), k => ROOKIE_PAY[k.r]);
const roomIn = i => CAP - sum(yearsPaid(i), p => p.con.sal) - picksCost(i);
