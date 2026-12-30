// The business side of a franchise: the city, the stadium, ticket prices and the club's bank. Only your own team, only in a single-player
// NFL franchise. It never touches the salary cap: TV money pays the players. Everything lives in L.club, made the first time it is needed,
// so franchises from before this keep opening. No screens here, those are in clublook.js.

// [market 1-5, how loyal the fans are, longitude, latitude, seats in thousands, stadium shape 0-100, roof], in the order of TEAM_DATA
const CLUB_HOME = [
  [4, 62, -71.3, 42.1, 65, 70], [5, 55, -74.1, 40.8, 82, 70], [4, 52, -80.2, 26, 65, 72], [1.5, 86, -78.8, 42.8, 62, 95], [2.5, 74, -81.7, 41.5, 67, 50], [2.5, 86, -80, 40.4, 68, 60], [2, 64, -84.5, 39.1, 65, 52], [3, 74, -76.6, 39.3, 71, 64],
  [1.5, 50, -81.6, 30.3, 67, 42], [2.5, 58, -86.8, 36.2, 69, 45], [4.5, 60, -95.4, 29.7, 72, 62, 1], [2, 60, -86.2, 39.8, 67, 72, 1], [3.5, 76, -105, 39.7, 76, 66], [2.5, 62, -115.2, 36.1, 65, 92, 1], [2.5, 84, -94.5, 39, 76, 56], [4.5, 46, -118.3, 33.9, 70, 94, 1],
  [5, 64, -74.1, 40.8, 82, 70], [4, 62, -76.9, 38.9, 65, 38], [5, 78, -97.1, 32.7, 80, 84, 1], [4.5, 82, -75.2, 39.9, 68, 64], [5, 74, -87.6, 41.9, 62, 45], [3.5, 74, -83, 42.3, 65, 62, 1], [1, 92, -88.1, 44.5, 81, 68], [3.5, 68, -93.3, 45, 67, 88, 1],
  [4.5, 56, -84.4, 33.8, 71, 90, 1], [1.5, 76, -90.1, 30, 73, 58, 1], [3, 58, -80.9, 35.2, 74, 58], [3.5, 58, -82.5, 28, 69, 56], [4.5, 72, -122, 37.4, 68, 78], [4, 74, -122.3, 47.6, 69, 66], [5, 58, -118.3, 33.9, 70, 94, 1], [4, 54, -112.3, 33.5, 63, 72, 1],
];
// Cities without a team. st: what stands there today, seats in thousands and a roof. pay: the part of a new stadium the city pays for.
const CLUB_CITIES = {
  stl: { city: 'St. Louis', ab: 'STL', m: 3, love: 62, pay: .4, st: [66, 1], at: [-90.2, 38.6], nick: 'Archers', col: ['#1c2f5e', '#e0b03c'], side: 'l' },
  sd: { city: 'San Diego', ab: 'SD', m: 3.5, love: 60, pay: .2, st: [35, 0], at: [-117.1, 32.8], nick: 'Surf', col: ['#1ca7d8', '#ffcf3f'], side: 'l' },
  oak: { city: 'Oakland', ab: 'OAK', m: 3.5, love: 68, pay: .15, st: [55, 0], at: [-122.2, 37.8], nick: 'Dockers', col: ['#1f4d3a', '#f2b632'], side: 'l' },
  sac: { city: 'Sacramento', ab: 'SAC', m: 3, love: 58, pay: .4, st: [40, 0], at: [-121.3, 38.7], nick: 'Prospectors', col: ['#5a2a82', '#d8b25a'], side: 'r' },
  por: { city: 'Portland', ab: 'POR', m: 3, love: 60, pay: .3, st: [35, 0], at: [-122.6, 45.5], nick: 'Lumberjacks', col: ['#1e5b3a', '#e8e0c8'], side: 'r' },
  slc: { city: 'Salt Lake City', ab: 'SLC', m: 2.5, love: 66, pay: .5, st: [52, 0], cold: 1, at: [-111.9, 40.8], nick: 'Summit', col: ['#4a2f7a', '#9fd3e8'] },
  abq: { city: 'Albuquerque', ab: 'ABQ', m: 1, love: 62, pay: .6, st: [39, 0], at: [-106.6, 35.1], nick: 'Roadrunners', col: ['#b5482a', '#3fc1b0'] },
  sa: { city: 'San Antonio', ab: 'SA', m: 3, love: 72, pay: .5, st: [64, 1], at: [-98.5, 29.4], nick: 'Marshals', col: ['#2b2f36', '#c9ced6'], side: 'l' },
  atx: { city: 'Austin', ab: 'ATX', m: 3, love: 66, pay: .3, st: [60, 0], at: [-97.7, 30.3], nick: 'Bats', col: ['#3b2a63', '#ff8a3c'], side: 'r' },
  okc: { city: 'Oklahoma City', ab: 'OKC', m: 2, love: 76, pay: .55, st: [45, 0], at: [-97.5, 35.5], nick: 'Twisters', col: ['#1b5f8a', '#f26b38'] },
  oma: { city: 'Omaha', ab: 'OMA', m: 1.5, love: 80, pay: .5, st: [40, 0], cold: 1, at: [-96, 41.3], nick: 'Plainsmen', col: ['#a5222f', '#f1e6c8'] },
  mke: { city: 'Milwaukee', ab: 'MKE', m: 2, love: 64, pay: .35, st: [42, 0], cold: 1, at: [-88.6, 42.6], nick: 'Stags', col: ['#2d5a27', '#f4d58d'], side: 'l' },
  cbs: { city: 'Columbus', ab: 'CBS', m: 3, love: 70, pay: .35, st: [60, 0], cold: 1, at: [-82.9, 40], nick: 'Explorers', col: ['#22304f', '#e2574c'], side: 'b' },
  lou: { city: 'Louisville', ab: 'LOU', m: 1.5, love: 64, pay: .45, st: [60, 0], at: [-85.8, 38.2], nick: 'Colonels', col: ['#8a1c2c', '#d9d3c4'], side: 'b' },
  mem: { city: 'Memphis', ab: 'MEM', m: 1.5, love: 68, pay: .5, st: [58, 0], at: [-90, 35.1], nick: 'Kings', col: ['#1f3f8a', '#e9b949'], side: 'b' },
  bhm: { city: 'Birmingham', ab: 'BHM', m: 1.5, love: 82, pay: .55, st: [47, 0], at: [-86.8, 33.5], nick: 'Iron', col: ['#3a3d42', '#d9482b'], side: 'r' },
  orl: { city: 'Orlando', ab: 'ORL', m: 3.5, love: 56, pay: .45, st: [60, 0], at: [-81.4, 28.5], nick: 'Rockets', col: ['#0f2a5c', '#ff7a30'], side: 'r' },
  ral: { city: 'Raleigh', ab: 'RAL', m: 2.5, love: 62, pay: .4, st: [57, 0], at: [-78.6, 35.8], nick: 'Flyers', col: ['#b3202f', '#1d1d22'], side: 'b' },
  vb: { city: 'Virginia Beach', ab: 'VB', m: 2, love: 66, pay: .5, st: [40, 0], at: [-76.1, 36.9], nick: 'Admirals', col: ['#0a2342', '#2ca58d'], side: 'r' },
  hnl: { city: 'Honolulu', ab: 'HNL', m: 1, love: 70, pay: .5, st: [30, 0], xy: [96, 574], nick: 'Waves', col: ['#0e8a8f', '#f4a3b5'], side: 'r' },
  tor: { city: 'Toronto', ab: 'TOR', m: 5, love: 50, pay: .15, st: [50, 1], cold: 1, at: [-79.5, 43.9], nick: 'Maples', col: ['#b8182b', '#f4f4f4'], side: 't' },
  mtl: { city: 'Montreal', ab: 'MTL', m: 4, love: 46, pay: .25, st: [56, 1], cold: 1, at: [-73.6, 45.6], nick: 'Voyageurs', col: ['#17356e', '#d8303f'], side: 'l' },
  mex: { city: 'Mexico City', ab: 'MEX', m: 5, love: 60, pay: .2, st: [83, 0], xy: [432, 606], nick: 'Aztecs', col: ['#0f6b4a', '#d8b25a'], side: 'r' },
  lon: { city: 'London', ab: 'LDN', m: 5, love: 46, pay: .15, st: [62, 0], xy: [958, 66], nick: 'Royals', col: ['#3a1f66', '#d9c27a'], side: 'l' },
};
const CLUB = { debt: 400, need: 24, sizes: [[50, 'Small'], [60, 'Medium'], [70, 'Large'], [80, 'Huge']], home: 8.5, fix: 45, seats: 35, roof: 150, renovated: 90 };
const CLUB_MARKET = ['', 'Tiny', 'Small', 'Medium', 'Large', 'Huge'], clubMarket = m => CLUB_MARKET[Math.round(m)];
const clubOn = () => !!L && !L.college && (!L.mode || L.mode === 'franchise') && !L.online && !L.collegeCareer && !(typeof R23 !== 'undefined' && R23.ex) && me() < 32;

// ---- what there is ----
function clubOf() {
  if (L.club) return L.club; const t = T(me()), h = CLUB_HOME[t.id], love = h[1];
  L.club = { town: 'h' + t.id, cash: Math.round(80 + h[0] * 20), debt: 0, fans: love, tix: 0, st: { n: `${solo(t) ? t.city : t.name} Stadium`, seats: h[4], q: h[5], roof: h[6] ? 1 : 0 }, now: { g: 0, m: 0, a: 0 }, years: [], past: [] };
  L.club.tix = Math.round(clubFair()); if (h[6]) t.dome = 1; return L.club;
}
// A city by its key: one from the list, or a town this team has left ("h" and the team's number for the first one).
function clubTown(k) {
  if (CLUB_CITIES[k]) return { k, ...CLUB_CITIES[k] }; const i = +k.slice(1), h = CLUB_HOME[i], was = L.club?.past.find(x => x.town === k), t = T(i), cold = COLD.includes(TEAM_DATA[i][2]);
  return { k, city: was?.city ?? t.city, ab: was?.ab ?? t.ab, m: h[0], love: clamp(h[1] - 18, 40, 70), pay: .2, st: [was?.st.seats ?? h[4], was?.st.roof ?? (h[6] ? 1 : 0)], q: was?.st.q, old: was, cold, at: [h[2], h[3]], nick: was && was.name !== was.city ? was.name : '', col: was ? [was.c1, was.c2] : [t.c1, t.c2] };
}
const clubMk = () => clubTown(clubOf().town).m;
const clubChoices = () => [...Object.keys(CLUB_CITIES), ...clubOf().past.map(x => x.town).filter(k => k[0] === 'h')].filter((k, i, a) => k !== clubOf().town && a.indexOf(k) === i).map(clubTown).sort((a, b) => b.m - a.m || b.love - a.love);

// ---- tickets: what fans call a fair price, and how many come ----
const clubFairAt = (m, fans, q) => 45 + m * 13 + (fans - 50) * .9 + (q - 50) * .5;
const clubFair = () => { const c = L.club; return clubFairAt(clubTown(c.town).m, c.fans, c.st.q); };
const clubWantAt = (m, fans, q) => 46 + m * 5 + (fans - 50) * .4 + (q - 50) * .08; // thousands who would come at a fair price
function clubCrowdAt(o, p, po) { const want = clubWantAt(o.m, o.fans, o.q) * (po ? 1.25 : 1); return clamp(want * (1.9 - .9 * p / clubFairAt(o.m, o.fans, o.q)), want * .1, o.seats); }
const clubNow = () => { const c = clubOf(); return { m: clubMk(), fans: c.fans, q: c.st.q, seats: c.st.seats, roof: c.st.roof }; };
const clubGate = (n, p) => n * (p + 27) / 1000; // millions: the ticket, and food, drinks and parking
const clubFixedAt = o => ({ sponsors: 10 + o.m * 5 + o.q * .12 + o.fans * .1, costs: 26 + o.seats * .42 + (o.roof ? 5 : 0) });
const clubBest = o => { let b = 20, v = 0; for (let p = 20; p <= 400; p += 5) { const x = clubGate(clubCrowdAt(o, p), p); if (x > v) { v = x; b = p; } } return b; };
const clubSeason = (o, p) => { const f = clubFixedAt(o); return clubGate(clubCrowdAt(o, p), p) * CLUB.home + f.sponsors - f.costs; }; // a year's profit before the loan
const clubPriceMood = (p, fair) => clamp((1 - p / fair) * 3, -2.5, 1); // fans gained or lost at one home game because of the price
// A full and happy house helps: the usual edge at home is .12, yours runs from .05 to .2.
const clubEdge = (o, p) => clamp(.12 + (clubCrowdAt(o, p) / o.seats * o.fans / 57 - 1) * .08, .05, .2);
const clubEdgeW = e => e >= .165 ? 'Deafening' : e >= .135 ? 'Loud' : e >= .105 ? 'Normal' : e >= .08 ? 'Quiet' : 'Silent';
const clubFanW = f => f >= 80 ? 'Love the team' : f >= 62 ? 'Happy' : f >= 45 ? 'Lukewarm' : f >= 28 ? 'Losing patience' : 'Fed up';

function clubPlayed(g, G, po) { // after every game of yours
  const c = clubOf(), mine = g.h === me() ? 0 : 1, d = G.sc[mine] - G.sc[1 - mine]; let f = d > 0 ? 1.4 : d < 0 ? -1.2 : 0; if (po) f *= 1.8;
  if (!mine && !(g.neutral && !po)) { const o = clubNow(), n = Math.round(clubCrowdAt(o, c.tix, po) * (clubCrowdAt(o, c.tix, po) >= o.seats ? 1 : rnd(.97, 1.03)) * 1000) / 1000, money1 = clubGate(Math.min(n, o.seats), c.tix); c.now.g++; c.now.m += money1; c.now.a += Math.min(n, o.seats); c.cash += money1; c.last = { y: L.year, w: L.week, o: g.a, n: Math.min(n, o.seats), s: o.seats, m: money1, p: c.tix }; f += clubPriceMood(c.tix, clubFair()) + (o.q - 58) * .008; }
  c.fans = clamp(c.fans + f + (58 - c.fans) * .012, 5, 100);
}
function clubYear() { // the books, once a season is over
  const c = clubOf(); if (c.y === L.year) return; c.y = L.year; const o = clubNow(), f = clubFixedAt(o), loan = c.debt * .05, back = c.debt ? Math.min(c.debt, Math.max(10, c.debt * .1)) : 0, net = c.now.m + f.sponsors - f.costs - loan;
  c.cash += f.sponsors - f.costs - loan; c.debt -= back; c.cash -= back; if (c.cash < 0) { c.debt -= c.cash; c.cash = 0; } if (L.champ === me()) c.fans = clamp(c.fans + 8, 5, 100); c.st.q = clamp(c.st.q - 3, 25, 100);
  c.years.unshift({ y: L.year, g: c.now.g, m: c.now.m, a: c.now.g ? c.now.a / c.now.g : 0, s: o.seats, sp: f.sponsors, co: f.costs, loan, net, fans: Math.round(c.fans), p: c.tix, city: T(me()).city }); c.years.length = Math.min(c.years.length, 12); c.now = { g: 0, m: 0, a: 0 };
  news(`${L.year} club books: ${money(Math.abs(net))} ${net >= 0 ? 'profit' : 'loss'}${c.years[0].a ? `, ${Math.round(c.years[0].a * 1000).toLocaleString('en-US')} fans a game` : ''}.`, { bad: net < 0 });
}

// ---- money ----
const clubMeans = () => clubOf().cash + Math.max(0, CLUB.debt - clubOf().debt);
const clubSplit = v => { const c = clubOf(), cash = Math.min(Math.max(0, c.cash), v); return [cash, v - cash]; }; // from the bank first, the rest as a loan
function clubPay(v) { if (v > clubMeans() + .01) return false; const c = clubOf(), [a, b] = clubSplit(v); c.cash -= a; c.debt += b; return true; }
const clubBack = v => { const c = clubOf(), x = Math.min(v, c.cash, c.debt); c.cash -= x; c.debt -= x; return x; };

// ---- building ----
const clubPrice = o => 120 + o.seats * 4.2 + (o.roof ? 140 : 0) + (o.lux ? 120 : 0), clubShare = k => { const c = clubOf(); return k === c.town ? clamp(.15 + c.fans * .004, .15, .55) : clubTown(k).pay; }; // the part your city pays grows with the fans
const clubCost = (o, k = clubOf().town) => clubPrice(o) * (1 - clubShare(k));
// A new stadium takes one full season. Smaller work is done in time for the next one.
const clubReady = big => L.year + (big && L.phase !== 'pre' ? 2 : 1);
function clubFixNo(k) {
  const c = clubOf(), v = CLUB[k]; if (c.job) return c.job.k === 'new' ? 'Your new stadium is already being built.' : 'The builders are already at work.'; if (k === 'fix' && c.st.q >= CLUB.renovated) return 'It is as good as new already.'; if (k === 'seats' && c.st.seats >= 100) return 'There is no room for more seats.'; if (k === 'roof' && c.st.roof) return 'It has a roof already.';
  return v > clubMeans() + .01 ? 'You cannot pay for that yet.' : '';
}
function clubFix(k) { const no = clubFixNo(k); if (no) return no; clubPay(CLUB[k]); clubOf().job = { k, y: clubReady(0) }; news(`${clubOf().st.n}: ${{ fix: 'a renovation', seats: '5,000 more seats', roof: 'a roof' }[k]}, ready for ${clubReady(0)}.`); return ''; }
const clubStart = o => { const c = clubOf(); c.job = { k: 'new', y: clubReady(1), n: o.n, seats: o.seats, roof: o.roof ? 1 : 0, lux: o.lux ? 1 : 0 }; };
function clubBuild(o) {
  const c = clubOf(); if (c.job) return clubFixNo('fix'); if (!clubPay(clubCost(o))) return 'You cannot pay for that yet.'; clubStart(o); c.fans = clamp(c.fans + 4, 5, 100); news(`${tname(me())} ${does(me(), 'start')} building ${o.n}. It opens in ${c.job.y}.`, { big: 1 }); return '';
}
function clubOpen() { // called when a new season starts
  const c = L.club, j = c?.job; if (!j || L.year < j.y) return; const s = c.st; delete c.job;
  if (j.k === 'new') { c.st = { n: j.n, seats: j.seats, q: j.lux ? 99 : 84, roof: j.roof, y: L.year }; c.fans = clamp(c.fans + 8, 5, 100); L.club.opened = L.year; news(`${j.n} opens its doors. ${j.seats},000 seats${j.roof ? ' under a roof' : ''}.`, { big: 1 }); }
  else { if (j.k === 'fix') s.q = Math.max(s.q, Math.min(CLUB.renovated, s.q + 25)); if (j.k === 'seats') s.seats = Math.min(100, s.seats + 5); if (j.k === 'roof') { s.roof = 1; s.q = Math.min(100, s.q + 5); } news(`The work at ${s.n} is finished.`); }
  T(me()).dome = c.st.roof;
}

// ---- moving ----
const clubFee = k => Math.round(40 + clubTown(k).m * 15), clubCan = () => ['off', 'pre'].includes(L.phase); // never while a season is being played
// How each of the other 31 owners votes. The same plan always gets the same answer, so the page can show it before you ask.
function clubVote(k, build) {
  const c = clubOf(), to = clubTown(k), last = c.past.at(-1), soon = last && L.year + (L.phase === 'off' ? 1 : 0) - last.y < 5, why = [], add = (x, v) => { if (Math.abs(v) >= .02) why.push([x, v]); return v; };
  let s = .62; s += add(to.m >= clubMk() ? 'A bigger market is good for the league' : 'A smaller market brings in less money', (to.m - clubMk()) * .08); s += add(L.rep >= 50 ? 'They respect you' : 'Your reputation is low', (L.rep - 50) * .006); s += add('A new stadium is part of the plan', build ? .12 : 0); s += add(c.fans > 60 ? 'Your fans want the team to stay' : 'Few people would miss the team', (60 - c.fans) * .006); if (soon) s += add('You moved only a few years ago', -.5);
  const yes = L.teams.filter(t => t.id === me() || s + (L.rel[t.id] || 0) * .03 + (spin(t.id * 7 + 3, k.charCodeAt(0) + k.charCodeAt(1)) % 100 / 100 - .5) * .6 > .5).map(t => t.id); return { yes, n: yes.length, why: why.sort((a, b) => Math.abs(b[1]) - Math.abs(a[1])) };
}
// o: to, name, c1, c2, build { n, seats, roof, lux } or nothing
const clubBill = o => clubFee(o.to) + (o.build ? clubCost(o.build, o.to) : 0);
function clubMoveNo(o) {
  if (!clubCan()) return 'You can move once the season is over.'; if (clubOf().job) return 'Wait until the builders are done.'; if (!clubTown(o.to) || o.to === clubOf().town) return 'Pick another city.';
  if (clubVote(o.to, !!o.build).n < CLUB.need) return `The other owners will not agree. You need ${CLUB.need} votes.`; return clubBill(o) > clubMeans() + .01 ? 'You cannot pay for that yet.' : '';
}
// Awards and records name a team by its letters. They belong to the team, so they come along.
function clubLetters(from, ab) {
  const re = x => { for (const k in x) if (k === 't' && x[k] === from) x[k] = ab; else if (x[k] && typeof x[k] === 'object') re(x[k]); }; for (const k in L) if (!['teams', 'sched', 'picks', 'club'].includes(k) && L[k] && typeof L[k] === 'object') re(L[k]);
}
function clubMove(o) {
  const no = clubMoveNo(o); if (no) return no; const t = T(me()), c = clubOf(), to = clubTown(o.to), was = t.city, from = t.ab, y = L.year + (L.phase === 'off' ? 1 : 0); clubPay(clubBill(o));
  c.past.push({ town: c.town, y, city: t.city, name: t.name, ab: t.ab, c1: t.c1, c2: t.c2, st: { ...c.st } });
  let ab = to.ab, n = 2; while (L.teams.some(x => x !== t && x.ab === ab)) ab = to.ab.slice(0, 2) + n++;
  Object.assign(t, { city: to.city, name: o.name || to.city, ab, c1: o.c1 || t.c1, c2: o.c2 || t.c2, cold: to.cold ? 1 : 0 });
  clubLetters(from, ab);
  c.town = o.to; c.fans = to.love; c.st = to.old ? { ...to.old.st } : { n: `Old ${to.city} Stadium`, seats: to.st[0], q: 42, roof: to.st[1] }; t.dome = c.st.roof; delete c.last; if (o.build) clubStart(o.build); c.tix = Math.round(clubFair() / 5) * 5;
  for (const p of roster(me())) p.morale = clamp(p.morale - 4, 0, 100); news(`It is official: the team leaves ${was}. From ${y} on ${solo(t) ? `it plays as ${t.city}` : `they are the ${tname(t)}`}.`, { big: 1 }); return '';
}

{
  const book = bookResult; bookResult = function (g, G) { const mine = !L.auto && !g.star && clubOn() && (g.h === me() || g.a === me()); if (mine) clubOf(); const po = G.po, r = book(g, G); if (mine) clubPlayed(g, G, po); return r; };
  const make = newGame; newGame = function (h, a, o) { const G = make(h, a, o); if (h === me() && clubOn() && L.club) { if (G.tm[0].adv) G.tm[0].adv = clubEdge(clubNow(), L.club.tix); if (L.club.st.roof) G.wx = 'clear'; } return G; };
  const end = startOffseason; startOffseason = function (...a) { const r = end(...a); if (clubOn() && !L.auto) clubYear(); return r; };
  const next = newSeason; newSeason = function (...a) { const r = next(...a); if (clubOn()) clubOpen(); return r; };
}
