// Online leagues: running your team like in a franchise you play alone. The rules and the moves are here, the pages are in js/olrun.js.
//  - Lineup, carries, rest, injuries, mentors, training focus, practice, contracts, the tag, schemes, coordinators, scouting visits and the
//    stadium are moves of the kind 'gm' that go through league_manage in supabase/schema.sql. Every device checks each one again (OM.no) and
//    then does it (OM.do), with the same dice, so all of them keep the same league.
//  - What a manager sets is kept on the team (dep, omrb, prac, osch, club ...). Teams without a manager are left to the computer.
//  - L.olmg says that every device in the league knows these moves: a league made or simmed by version 3.6.0 or later.
const OM = { said: '', ok: true };
const omMine = tid => tid >= 0 && tid < 32, omFits = (p, tid, pos) => !!p && !p.rand && !p.nflExtra && !p.nflPractice && p.tid === tid && (!pos || p.pos === pos);
const omReal = () => typeof nfl250DepthOn === 'function' && nfl250DepthOn(), omLabel = (pos, i, p, lu) => omReal() ? nfl250Lane(pos, i) : lineLabel(pos, i, p, lu);
const omText = (s, n) => String(s ?? '').replace(/[<>"&`|\\\u0000-\u001f]/g, '').trim().slice(0, n), omSet = k => L?.olset?.[k] !== 0; // league rules the commissioner can switch off

// ==== who plays: T(tid).dep has the players a manager picked, by position and spot ====
function omPut(tid, lu) { // whoever was picked and can play has his spot, the others fill what is left
  const d = !allStarTeam(tid) && T(tid)?.dep; if (!d) return lu;
  for (const pos in d) {
    const a = lu[pos]; if (!a) continue; const want = d[pos].map(id => { const p = P(id); return omFits(p, tid, pos) && healthy(p) ? p : null; }).slice(0, a.length), rest = a.filter(p => !want.includes(p)), out = a.map((p, i) => want[i] || (rest.includes(p) ? rest.splice(rest.indexOf(p), 1)[0] : null));
    lu[pos] = out.map(p => p || rest.shift());
  }
  return lu;
}
{ const old = lineup; lineup = function (tid) { return omPut(tid, old(tid)); }; }
{ const old = seated; seated = function (tid, lu) { return omPut(tid, old(tid, lu)); }; }
{ const old = rbRoles; rbRoles = function (tid, lu) {
  const r = old(tid, lu), b = !allStarTeam(tid) && T(tid)?.omrb; if (!b) return r; const ok = id => lu.RB.find(p => p.id === id), m = ok(b.main) || r.main;
  return { ...r, main: m, other: lu.RB.find(p => p !== m) || r.other, goal: ok(b.goal) || r.goal, power: ok(b.power) || r.power, third: ok(b.third) || r.third, split: b.split, fresh: b.fresh };
}; }
function omSync(tid) { // who is active and who is on the bench, after the manager or an injury changed something. Nobody is released here.
  const d = T(tid).dep || {}, r = roster(tid), val = p => raw(p) - (healthy(p) ? 0 : 20);
  for (const pos of POS) { const pick1 = (d[pos] || []).filter(id => omFits(P(id), tid, pos) && healthy(P(id))); r.filter(p => p.pos === pos && !onIR(p)).sort((a, b) => pick1.includes(b.id) - pick1.includes(a.id) || val(b) - val(a)).forEach((p, i) => { p.res = i >= LIMIT[pos]; }); }
  pairBacks(tid, 1); for (const pos of ['DB', 'OT', 'IOL']) (d[pos] || []).forEach((id, i) => { const p = P(id); if (omFits(p, tid, pos)) p.spot = pos === 'DB' ? seatWant(pos, i) || p.nat : NAT[pos][i]; });
}
{ const old = tidyTeam; tidyTeam = function (tid) { const r = old(tid); if (T(tid)?.dep) omSync(tid); return r; }; }
const omLine = tid => { const lu = seated(tid, lineup(tid)); if (!omReal()) { const rb = rbRoles(tid, lu); if (lu.RB[0] !== rb.main) lu.RB.reverse(); } return lu; };
function omRb(tid) { const t = T(tid), r = rbRoles(tid, lineup(tid)); return t.omrb ||= { main: r.main.id, goal: r.goal.id, power: r.power.id, third: r.third.id, split: clamp(Math.round(r.split / 5) * 5, 50, 95), fresh: 1 }; }
// Somebody on the bench who should be playing: [who, for whom, because he is hurt].
function omUps(tid) {
  const lu = omLine(tid), out = [], used = new Set(); if (L.phase === 'off') return out;
  for (const pos of POS) for (const b of roster(tid).filter(p => p.pos === pos && !lu[pos].includes(p) && healthy(p)).sort((x, y) => raw(y) - raw(x))) { const a = lu[pos].map((p, i) => [p, i]).filter(x => !used.has(pos + x[1])).sort((x, y) => (y[0].rand ? 1 : 0) - (x[0].rand ? 1 : 0) || raw(x[0]) - raw(y[0]))[0]; if (a && (a[0].rand || raw(b) > raw(a[0]) + .25) && (pos !== 'DB' || a[1] === 2 || b.nat === seatWant(pos, a[1]))) { used.add(pos + a[1]); out.push({ in: b, out: a[0], pos, i: a[1] }); } }
  return out;
}

// ==== the club: js/club.js works on L.club and "me", so both are swapped for a moment ====
function omClub(tid, f, look) { // look: only reading, so a club that does not exist yet is not kept
  const was = L.club, t = T(tid), had = t.club, dome = t.dome; L.club = had;
  try { return olAs(tid, () => { clubOf(); return f(); }); } finally { if (L) { if (look && !had) { if (dome === undefined) delete t.dome; else t.dome = dome; } else t.club = L.club; if (was === undefined) delete L.club; else L.club = was; } }
}
const omHush = f => { const n = L.news.slice(); try { return f(); } finally { L.news = n; } }; // what only the team itself would want to read
const omCityTaken = k => L.teams.some(t => t.id !== me() && t.club?.town === k);
{ const old = clubMoveNo; clubMoveNo = function (o) { return L?.online && !omSet('move') ? 'The commissioner has switched moves to another city off.' : L?.online && omCityTaken(o.to) ? 'Another team plays there already.' : old(o); }; }
{ const old = bookResult; bookResult = function (g, G) { const po = G.po, r = old(g, G); if (L?.online && !g.star) for (const tid of [g.h, g.a]) if (omMine(tid) && T(tid).club && OL.who(tid)) omClub(tid, () => clubPlayed(g, G, po)); return r; }; }
{ const old = newGame; newGame = function (h, a, o) { const G = old(h, a, o); if (omMine(h) && !L?.college && T(h)?.club) omClub(h, () => { if (G.tm[0].adv) G.tm[0].adv = clubEdge(clubNow(), L.club.tix); if (L.club.st.roof) G.wx = 'clear'; }, 1); return G; }; }
{ const old = startOffseason; startOffseason = function (...a) { const r = old(...a); if (L.online) for (const t of L.teams) if (t.club && OL.who(t.id)) omHush(() => omClub(t.id, clubYear)); return r; }; }
{ const old = newSeason; newSeason = function (...a) {
  const y = L.year, r = old(...a); if (L.online) for (const t of L.teams) { if (t.club) omClub(t.id, clubOpen); delete t.kn; delete t.vis; delete t.sf; delete t.scw; if (L.olhand?.[t.id] !== y) { delete t.dep; delete t.omrb; } } return r; // the computer ran this offseason, so it sets the lineup as well
}; }
// A new coach never throws out the scheme a manager chose.
{ const old = carousel; carousel = function (...a) { const r = old(...a); if (L?.online) for (const t of L.teams) if (t.coach) { if (t.osch) t.coach.os = t.osch; if (t.dsch) t.coach.ds = t.dsch; } return r; }; }

// ==== the moves. no: why it is not possible, or nothing. do: what happens. a is the team, g what was asked for, p the player ====
const omOwn = (p, a) => omFits(p, a) ? '' : 'He is not on your team any more.', omWeek = () => ['pre', 'reg', 'post'].includes(L.phase);
OM.no = {
  seat: (a, g, p) => omOwn(p, a) || (!POS.includes(g.k) || p.pos !== g.k || !(g.i >= 0 && g.i < LIMIT[g.k]) ? 'He does not play that position.' : !healthy(p) ? `${nm(p)} cannot play right now.` : ''),
  best: () => '',
  spot: (a, g, p) => omOwn(p, a) || (p.pos !== 'DL' ? 'He only has one spot.' : ''),
  rb: (a, g) => ['m', 'g', 'w', 'h'].every(k => omFits(P(g[k]), a, 'RB')) && g.s >= 50 && g.s <= 95 ? '' : 'Pick two backs who are on your team.',
  foc: (a, g, p) => omOwn(p, a) || (g.k && !(g.k in WEIGHT[p.pos]) ? 'He cannot work on that.' : ''),
  rest: (a, g, p) => omOwn(p, a) || (p.rest || olAs(a, () => canRest(p)) ? '' : 'He cannot rest now.'),
  ment: (a, g, p) => omOwn(p, a) || (g.m && (!omFits(P(g.m), a) || !pairs(P(g.m), p)) ? 'That pair does not work.' : ''),
  rehab: (a, g, p) => omOwn(p, a) || (!p.inj ? 'He is healthy again.' : ![0, 1, 2].includes(g.i) ? 'Pick a plan.' : ''),
  hurt: (a, g, p) => omOwn(p, a) || (!p.inj ? 'He is healthy again.' : p.inj.play || omPlayHurt(p) ? '' : 'He cannot play with this injury.'),
  talk: (a, g, p) => omOwn(p, a) || (!['praise', 'challenge'].includes(g.k) ? 'Pick what to say.' : p.talk && L.year * 20 + L.week - p.talk < 3 ? 'You talked recently. Give it a few weeks.' : ''),
  deal: (a, g, p) => omOwn(p, a) || (!(p.con?.yrs > 0) ? 'You cannot give him a new contract now.' : ![1, 2, 3, 4, 5].includes(g.y) || !(g.s >= 1.5 && g.s <= 99) ? 'Pick one to five years.' : g.s > capRoom(a) + p.con.sal + .01 ? `That does not fit. You have ${money(Math.max(0, capRoom(a) + p.con.sal))} for him.` : omTalks(p, a).pat <= 0 ? `${nm(p)}’s agent is not taking calls right now.` : ''),
  tag: (a, g, p) => omOwn(p, a) || (p.con?.yrs !== 0 || !v21TagOpen() ? 'The franchise tag is not available now.' : !olHand(a) ? 'The computer runs your offseason. Take over first.' : T(a).tagy === L.year ? 'You have used your tag this year.' : tagTwice(p) ? 'He was tagged two years in a row. That is the limit.' : tagCost(p) > olRoomFor(p, a) + .01 ? 'Not enough cap room for the tag.' : ''),
  blk: (a, g, p) => omOwn(p, a),
  prac: (a, g) => [0, 1, 2].includes(g.i) ? '' : 'Pick how hard you practice.',
  sch: (a, g) => !O_SCHEME[g.s] && !D_SCHEME[g.s] ? 'Unknown scheme.' : !canSwitch() ? 'You can change schemes again after the playoffs.' : T(a).coach?.[O_SCHEME[g.s] ? 'os' : 'ds'] === g.s ? 'You run that already.' : '',
  hire: (a, g) => olAs(a, () => { const c = ['oc', 'dc'].includes(g.k) && L.coords?.[g.k]?.[g.i]; return !c || c.ln !== g.n ? 'He is no longer free.' : !coordOpen(g.k) ? 'Coordinators change jobs after the season, and in the preseason.' : coordWants(c); }),
  ext: (a, g) => !T(a)[g.k] || !['oc', 'dc'].includes(g.k) ? 'Nobody has that job.' : T(a)[g.k].yrs >= 3 ? 'He has a long contract already.' : '',
  visit: (a, g, p) => p?.tid !== -2 ? 'He is not in this draft any more.' : T(a).kn?.[p.id] ? 'You know everything about him.' : omVisits(a) < 1 ? 'You have used all your visits this year.' : '',
  scout: (a, g, p) => ![0, 1, 2].includes(g.i) || !['', 'pro', 'med'].includes(g.f) ? 'Pick a scout and his work.' : g.p && p?.tid !== -2 ? 'He is not in this draft any more.' : '',
  tix: (a, g) => g.v >= 20 && g.v <= 400 ? '' : 'Pick a price from $20 to $400.',
  name: (a, g) => omText(g.n, 26) ? '' : 'Enter a name.',
  fix: (a, g) => !['fix', 'seats', 'roof'].includes(g.k) ? 'Pick the work.' : omClub(a, () => clubFixNo(g.k), 1),
  build: (a, g) => omClub(a, () => clubOf().job ? clubFixNo('fix') : !omPlan(g) ? 'Pick a size.' : clubCost(omPlan(g)) > clubMeans() + .01 ? 'You cannot pay for that yet.' : '', 1),
  move: (a, g) => omClub(a, () => !(g.to in CLUB_CITIES) && !clubChoices().some(x => x.k === g.to) ? 'Pick another city.' : clubMoveNo(omTrip(g)), 1),
  pay: a => omClub(a, () => Math.min(25, clubOf().cash, clubOf().debt) < .05 ? 'There is nothing to pay back.' : '', 1),
  set: (a, g) => ['dead', 'cpu', 'inj', 'move'].includes(g.k) ? '' : 'Unknown rule.',
};
const omPlayHurt = p => { const x = injOf(p), j = p.inj; return !!x?.[5] && j.w <= Math.max(2, Math.ceil(j.t / 2)); }, omVisits = a => VISITS - (T(a).vis || 0);
const omPlan = g => CLUB.sizes.some(x => x[0] === g.seats) ? { n: omText(g.n, 26) || 'New Stadium', seats: g.seats, roof: g.roof ? 1 : 0, lux: g.lux ? 1 : 0 } : null, omCol = c => /^#[0-9a-f]{6}$/i.test(c || '') ? c : undefined;
const omTrip = g => ({ to: g.to, name: omText(g.name, 14), c1: omCol(g.c1), c2: omCol(g.c2), build: g.seats ? omPlan(g) : null });
// Contract talks as they stand, without starting them: looking at a player must not change the league.
const omTalks = (p, a) => { const n = p.neg, now = clockNow(); return n && n.c !== undefined && now - n.c < 4 && now >= n.c ? n : { ask: olAs(a, () => askFor(p, a)), pat: 3 }; };
OM.do = {
  seat(a, g, p) { // whoever had the spot takes the other man's, or the bench
    const t = T(a), ids = omLine(a)[g.k].map(x => x.rand ? 0 : x.id), j = ids.indexOf(p.id); if (j >= 0) ids[j] = ids[g.i]; ids[g.i] = p.id; (t.dep ||= {})[g.k] = ids;
    if (g.k === 'RB') { const b = omRb(a); b.main = ids[0] || p.id; } if (omReal() && L.nflOverrides?.[a]) for (const k in L.nflOverrides[a]) if (k.startsWith(g.k + '|')) delete L.nflOverrides[a][k]; omSync(a);
  },
  best(a) { const t = T(a); delete t.dep; delete t.omrb; if (L.nflOverrides) delete L.nflOverrides[a]; for (const p of roster(a)) if (['OT', 'IOL'].includes(p.pos)) p.spot = p.nat; omSync(a); },
  spot(a, g, p) { p.spot = p.spot === 'EDGE' ? 'IDL' : 'EDGE'; },
  rb(a, g) { T(a).omrb = { main: g.m, goal: g.g, power: g.w, third: g.h, split: Math.round(g.s), fresh: g.f ? 1 : 0 }; const d = T(a).dep?.RB; if (d?.includes(g.m)) d.sort((x, y) => (y === g.m) - (x === g.m)); },
  foc(a, g, p) { p.foc = g.k || ''; }, rest(a, g, p) { p.rest = p.rest ? 0 : 1; omSync(a); }, ment(a, g, p) { if (g.m) olAs(a, () => setMentor(P(g.m), p)); else p.ment = 0; }, rehab(a, g, p) { p.inj.r = g.i; }, hurt(a, g, p) { p.inj.play = p.inj.play ? 0 : 1; omSync(a); },
  talk: (a, g, p) => olAs(a, () => talkTo(p, g.k)), deal(a, g, p) { const r = olAs(a, () => negotiate(p, Math.round(g.s * 10) / 10, g.y)); if (r.ok) p.olnt = p.nt; OM.ok = !!r.ok; return r.msg; },
  tag(a, g, p) { tagPlayer(p); T(a).tagy = L.year; mor(p, -12); delete p.leave; news(`${tname(a)} ${does(a, 'use')} the franchise tag on ${full(p)}.`, { p: p.id }); },
  blk(a, g, p) { p.olb = p.olb === a ? undefined : a; if (p.olb === undefined) delete p.olb; }, prac(a, g) { T(a).prac = g.i; },
  sch(a, g) { const t = T(a), off = !!O_SCHEME[g.s]; t.coach[off ? 'os' : 'ds'] = g.s; t[off ? 'osch' : 'dsch'] = g.s; if (t.sys) Object.assign(t.sys, off ? { o: g.s, oy: 1 } : { d: g.s, dy: 1 }); },
  hire: (a, g) => olAs(a, () => hireCoord(g.k, g.i)), ext(a, g) { T(a)[g.k].yrs = 3; }, visit(a, g, p) { const t = T(a); t.vis = (t.vis || 0) + 1; (t.kn ||= {})[p.id] = 1; },
  scout(a, g) { (T(a).scw ||= [0, 0, 0])[g.i] = { p: g.p || 0, f: g.f }; },
  tix: (a, g) => omClub(a, () => { clubOf().tix = Math.round(g.v); }), name: (a, g) => omClub(a, () => { clubOf().st.n = omText(g.n, 26); }), fix: (a, g) => omClub(a, () => clubFix(g.k)), build: (a, g) => omClub(a, () => clubBuild(omPlan(g))), move: (a, g) => omClub(a, () => clubMove(omTrip(g))), pay: a => omClub(a, () => { clubBack(25); }),
  set(a, g) { (L.olset ||= {})[g.k] = g.on ? 1 : 0; },
};
function omMove(m) {
  const { a, get: g } = m, p = P(g.p); if (!L.olmg || !omMine(a) || !Object.hasOwn(OM.no, g.t)) return false; OM.ok = true; OM.said = '';
  try { if (OM.no[g.t](a, g, p)) return false; OM.said = OM.do[g.t](a, g, p) || ''; NEED.key = ''; return true; } catch (e) { console.warn('Move', g.t, e.message); return false; }
}
{ const old = olGm; olGm = m => Object.hasOwn(OM.no, m.get?.t) ? omMove(m) : old(m); }
{ const old = olMake; olMake = function (...a) { const r = old(...a); L.olmg = 1; return r; }; }
{ const old = olSim; olSim = async function (...a) { L.olmg = 1; for (const t of L.teams) if (!OL.who(t.id)) for (const k of ['dep', 'omrb', 'prac', 'osch', 'dsch', 'kn', 'vis', 'scw', 'sf']) delete t[k]; return old(...a); }; }
// In a game you play yourself the carries can be changed on the field, so your plan becomes the ordinary one there.
{ const old = LV.enter; LV.enter = function (...a) { const r = old.apply(this, a), t = T(me()); if (t?.omrb) { t.rb = { ...t.rb, ...t.omrb }; delete t.omrb; } return r; }; }
// Somebody who changed teams starts over there.
{ const old = olApply; olApply = function (m) { const r = old(m); if (r && ['user', 'cpu'].includes(m.kind)) for (const id of [...m.give, ...m.get]) { const p = P(id); if (p) { delete p.olb; p.foc = ''; } } return r; }; }
// What the commissioner switched off.
{ const old = olAsk; olAsk = (...a) => omSet('cpu') ? old(...a) : 'Trades with computer teams are switched off in this league.'; }
{ const old = olVerdict; olVerdict = function (s) { return !omSet('cpu') && !OL.who(s.tid) ? { t: 'Trades with computer teams are switched off in this league.', bad: 1 } : old(s); }; }
{ const old = otFind; otFind = function (...a) { const r = old(...a); return omSet('cpu') || !Array.isArray(r) ? r : r.filter(x => OL.who(x.tid ?? x.t)); }; }
{ const old = olWhy; olWhy = e => e.message === 'bad_name' ? 'Give the league a name.' : e.message === 'manage_limit' ? 'You have made a lot of changes since the last sim. Wait for the commissioner to sim a week.' : old(e); }
// A team that moved has another name in the lists of leagues as well.
{ const old = olMeta; olMeta = () => { const m = old(), mv = {}; for (const t of L.teams) if (t.club?.past?.length) mv[t.id] = [t.city, t.name, t.ab, t.c1, t.c2]; return Object.keys(mv).length ? { ...m, mv } : m; }; }
{ const old = olData; olData = (m, i) => { const x = m?.mv?.[i]; const d = old(m, i); return x ? { city: omText(x[0], 26), name: omText(x[1], 26), ab: omText(x[2], 4), c1: omCol(x[3]) || d.c1, c2: omCol(x[4]) || d.c2 } : d; }; }

// ==== doing something: check, send, and say what came of it ====
const omReady = () => L.olmg ? '' : 'The league is being brought up to date. Try again in a moment.';
async function omDo(say, x, done) {
  if (!OL.open() || OL.busy) return false; const no = () => omReady() || OM.no[x.t](OL.tid, x, P(x.p)), first = no(); if (first) { nope(first); return false; } OM.said = ''; OM.ok = true;
  const r = await OL.act(say, () => { const t = no(); if (t) { nope(t); return false; } return OL.rpc('league_manage', { p_id: OL.id, p_do: x, p_rev: OL.info.rev, p_move: OL.last }); }); if (!r) return false;
  if (OL.open()) { if (OM.said && !OM.ok) nope(OM.said); else toast(OM.said || done || 'Done.'); } return OM.ok;
}
