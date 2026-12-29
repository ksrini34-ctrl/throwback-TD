// After My Career: a retired quarterback goes through the hiring cycle and carries on as a coach in the same league.
// The save turns from My Career into Coach Career. The finished playing career moves from L.career to L.qbPast and is never changed again;
// L.coachCareer.qb holds the few numbers from it that coaching uses. While the first job is open, L.coachCareer.first is 1.
const saPast = () => L?.mode === 'coach' ? L.qbPast : null, saFirst = () => cc()?.first ? cc() : null;
function saAsQB(f) { // draws a page of the playing career with the pages My Career already has
  const m = L.mode, c = L.career, y = L.qbPast; if (!y) return ''; L.mode = 'player'; L.career = y; UI.saBack = 1; try { return f(); } finally { L.mode = m; UI.saBack = 0; if (c) L.career = c; else delete L.career; }
}

// ---- what a playing career is worth on a coaching staff ----
function saBackground(c) {
  const p = c.fin, d = c.done, n = c.history.length, f = r2(clamp(d.sc / HALL_BAR, 0, 1.3)), long = Math.min(n, 15), rings = p.rg || 0, trust = ((c.tr ?? 50) - 50) / 50;
  return { n, f, rings, home: d.home, long: d.long, hall: d.hall, sk: { teach: r2(clamp(4.4 + long * .1 + f * .6, 3, 7.2)), scheme: r2(clamp(2.2 + iqOf(p) * .42 + long * .05, 3, 7.2)), lead: r2(clamp(3.4 + Math.min(4, rings) * .35 + f + trust * .6 + long * .05, 3, 7.2)) } };
}
// A name opens doors for a bigger job. It counts most in the first years; after that the coaching has to speak for itself.
function saEdge(k) { const c = cc(), q = c?.qb; if (!q) return 0; const step = ROLE_LV[k] - ROLE_LV[c.role]; return (k === 'qb' ? 4 + q.f * 3 : 0) + (step > 0 ? (Math.min(q.n, 15) * .4 + q.f * 6) * clamp(1 - c.history.length / 10, .3, 1) : 0); }
{ const old = myCase; myCase = function (k) { return old(k) + saEdge(k); }; }
{ const old = planPace; planPace = function (p, f) { return old(p, f) * (cc()?.qb && p.pos === 'QB' ? 1.15 : 1); }; }

// ---- the first hiring cycle ----
function saStart() {
  const past = L.career; if (L.mode !== 'player' || !past?.done || !past.fin || L.phase !== 'off') return false;
  L.qbPast = past; delete L.career; L.mode = 'coach'; if (past.mkt) { L.coachCareer = past.mkt; delete past.mkt; return true; } // you looked before and stepped back: the same jobs are waiting
  const q = saBackground(past); L.coachCareer = { name: past.name, age: past.done.age, role: 'qb', life: past.life, grade: Math.round(clamp(52 + q.f * 20 + Math.min(q.n, 15) * .5, 45, 85)), trust: 58, happiness: Math.round(past.happiness ?? 70), cash: r2(past.cash || 0), fam: past.fam ? { ...past.fam } : { st: 0 }, history: [], notes: [], event: null, trainKey: '', sessions: 0, featureYear: 0, featured: [], played: 0, lastEval: '', balance: 0, contractYears: 2, jobOffers: [], sk: q.sk, qb: q, first: 1 };
  let n = 0; while (['review', 'coach'].includes(L.stage) && n++ < 3) nextStage(); if (L.vac?.length) fillJobs(); L.inbox = []; coachReady();
  const c = cc(), home = q.long >= 3 ? q.home : me(), jobs = [], used = new Set([home]);
  // Staffs change until camp. These are the jobs that a man without a day of coaching can be asked to interview for.
  const open = (k, n, by) => { for (const t of L.teams.filter(t => !used.has(t.id)).sort((a, b) => by(a) - by(b)).slice(0, n)) { used.add(t.id); const x = seatOf(t, k); if (x) L.cfree.push({ ...x, role: k, yrs: 0 }); sit(t, k, null); L.vac.push({ t: t.id, k, why: 'let go', was: x ? cname(x) : '' }); } };
  const weak = k => { const v = new Map(L.teams.map(t => [t, (seatOf(t, k)?.sk ?? 5) + rnd(0, 3)])); return t => v.get(t); }; L.vac = []; L.cfree ||= []; open('oc', 2, t => winPct(t) + rnd(0, .3)); open('qb', 5, weak('qb')); open('wr', 2, weak('wr'));
  for (const v of L.vac) { const top = candidates(v.k, v.t)[0]?.v ?? 45, d = myCase(v.k) - top; jobs.push({ t: v.t, k: v.k, why: v.why, p: r2(clamp(1 / (1 + Math.exp(-(d + 1) / 7)), .02, .95)) }); }
  jobs.sort((a, b) => ROLE_LV[b.k] - ROLE_LV[a.k] || b.p - a.p); c.mkt = { y: L.year, first: 1, left: INTERVIEWS[opt('car')], jobs, offers: [{ t: home, role: 'qb', yrs: 2, label: q.long >= 3 ? 'Your old team wants you back' : 'Your last team offers you a start' }] };
  const call = jobs.filter(j => j.k === 'qb').sort((a, b) => b.p - a.p)[0]; if (call && q.f >= .55) { call.st = 1; c.mkt.offers.push({ t: call.t, role: 'qb', yrs: 3, label: 'They called you' }); } c.jobNeeded = true; c.jobOffers = c.mkt.offers; return true;
}
function saBackOut() { const c = saFirst(); if (!c) return; const past = L.qbPast; past.mkt = c; delete L.qbPast; delete L.coachCareer; L.career = past; L.mode = 'player'; }
function saTake(i) {
  const c = coachReady(), o = c.mkt?.offers[i]; if (!o) return; L.vac = (L.vac || []).filter(v => !(v.t === o.t && v.k === o.role)); L.me = o.t; Object.assign(c, { role: o.role, contractYears: o.yrs, jobNeeded: false, jobOffers: [], since: L.year + 1, trust: 58, gm: 52, own: 54, fired: 0, devN: 0, plans: [] }); if (o.t === c.qb.home && c.qb.long >= 3) { c.own = 66; c.gm = 58; }
  delete c.mkt; delete c.first; v2ApplyCoach(); news(`${tname(o.t)} ${does(o.t, 'hire')} former quarterback ${c.name} as ${V2ROLES[o.role].toLowerCase()}.`, { big: 1 }); v2Note(`Your first coaching job: ${V2ROLES[o.role].toLowerCase()}, ${tname(o.t)}, ${yrsT(o.yrs)}.`); fillJobs();
}
{ const old = takeJob; takeJob = function (i) { return saFirst() ? saTake(+i) : old(i); }; }
{ const old = interview; interview = function (i, a) { const c = saFirst(), had = c?.mkt?.offers.length, out = old(i, a); if (c && c.mkt.offers.length > had) c.mkt.offers.at(-1).label = 'You won the interview'; return out; }; }
{ const home = takeJob; takeJob = function (i) { const c = cc(), o = c?.mkt?.offers[i], was = me(), out = home(i); if (o && c.qb && c.history.length && o.t !== was && o.t === c.qb.home && c.qb.long >= 3) { c.own = clamp(c.own + 12, 0, 100); c.gm = clamp(c.gm + 6, 0, 100); } return out; }; }
{ const old = v2BeforeMarket; v2BeforeMarket = function () { if (!saFirst()) return old(); }; }
{ const old = v2Advance; v2Advance = function () { if (saFirst()) return nope('Take a job first.'); old(); }; }

// ---- pages ----
const saSum = c => { const d = c.done, p = c.fin; return `${plural(c.history.length, 'season')}, ${v2Num(d.s.py)} yards, ${v2Num(d.s.ptd)} touchdowns, ${plural(p.rg || 0, 'ring')}`; };
function saFirstPage() {
  const c = coachReady(), m = c.mkt, y = L.qbPast, q = c.qb, odds = p => p > .7 ? 'Very likely' : p > .45 ? 'Good chance' : p > .2 ? 'Outside chance' : p > .06 ? 'Long shot' : 'Very unlikely';
  const hero = `<div class="v2hero"><div class="v2heronum">${Math.round(c.grade)}<small>REPUTATION</small>${v2Meter(c.grade)}</div><div class="v2heroname"><small>FORMER QB · AGE ${c.age}</small><h2>${esc(c.name)}</h2><p>${esc(saSum(y))}${q.hall ? ', Hall of Fame' : ''}</p></div>${helmet(T(q.home), 80)}</div>`;
  const offers = m.offers.map((o, i) => `<div class="v2offer">${helmet(T(o.t), 48)}<div><b>${esc(tname(o.t))}, ${V2ROLES[o.role].toLowerCase()}</b><small>${esc(o.label)}, ${yrsT(o.yrs)}</small><small>${recStr(T(o.t))}. GM: ${esc(gmOf(o.t).style)}. Owner: ${teamOwner(o.t).t[0].toLowerCase()}</small></div>${v2Button('v2job|' + i, 'Accept', 'v2primary')}</div>`).join('');
  const jobs = m.jobs.map((j, i) => `<div class="v2offer">${helmet(T(j.t), 40)}<div><b>${esc(tname(j.t))}, ${V2ROLES[j.k].toLowerCase()}</b><small>${recStr(T(j.t))}</small></div><small>${j.st > 0 ? '<i class="good">Offer</i>' : j.st < 0 ? '<i class="badc">No</i>' : odds(j.p)}</small>${j.st || !m.left ? '' : v2Button('cxint|' + i, 'Interview')}</div>`).join('');
  return hero + v2Panel('Offers', offers) + v2Panel(`Open jobs: ${m.left} ${m.left === 1 ? 'interview' : 'interviews'} left`, '<p>Almost everyone starts with a position group. A coordinator job right away takes a big name.</p>' + jobs)
    + v2Panel('What you bring from playing', cxBar(SK.teach, c.sk.teach * 10, 'From your seasons and how well you played') + cxBar(SK.scheme, c.sk.scheme * 10, 'From your football IQ') + cxBar(SK.lead, c.sk.lead * 10, 'From rings, honors and your coaches’ trust') + '<p class="v2muted">Quarterbacks you train learn faster because you played the position. Your name also helps you get promoted, most of all in your first years.</p>')
    + `<div class="v2row">${v2Button('sastay', 'Stay retired for now', 'v2subtle')}</div>`;
}
{ const old = v2Home; v2Home = function () { return saFirst() ? saFirstPage() : old(); }; }
function saPlayingPage() { const k = UI.saTab === 'stats' ? 'stats' : 'look'; return `<div class="v2row">${v2Button('satab|look', 'Career', k === 'look' ? 'selected' : '')}${v2Button('satab|stats', 'All stats', k === 'stats' ? 'selected' : '')}</div>` + saAsQB(() => k === 'stats' ? ciStatsPage() : endPage() + v2HistoryPage()); }
Object.assign(careerTabs, { playing: () => saPlayingPage() }); Object.assign(careerTitles, { playing: 'Playing career' });
{ const old = careerNav; careerNav = function () {
  const a = old(); if (!saPast()) return a; const mine = ['playing', 'Playing career']; if (saFirst()) return [['home', 'Coaching jobs'], mine, ['league', 'League'], ['settings', 'Settings']];
  if (cc().done) { a.splice(2, 0, mine); return a; } return a.map(n => n[0] === 'jobs' ? [n[0], n[1], [...n[2], mine]] : n);
}; }
{ const old = v2CareerPage; v2CareerPage = function () { const h = old(); return saFirst() ? h.replace(' · ' + V2ROLES[cc().role], ' · Former quarterback') : h; }; }
{ const old = ACT.polcareerGames; ACT.polcareerGames = () => saPast() ? screen(() => v2Shell('Career-defining games', 'Your years as a quarterback', polPanel('Career moments', (L.qbPast.hl || []).slice(0, 60).map(h => polRow(esc(h.y + ' · ' + h.w), esc(h.x))).join('') || '<p>No moments were recorded.</p>'), polBtn('close', 'Back'))) : old(); }

// ---- one legacy, both careers ----
function saLegacy() {
  const y = L.qbPast, d = y.done, b = coachBook(), c = cc(), coachHall = c.done ? !!c.done.hall : b.sc >= b.bar, rings = (y.fin.rg || 0) + b.ti, seasons = y.history.length + c.history.length, w = sum(Object.values(b.by), x => x.w), l = sum(Object.values(b.by), x => x.l), v = d.sc / HALL_BAR + b.sc / b.bar;
  const word = d.hall && coachHall ? 'A Hall of Famer on the field and on the sideline. Almost nobody has done that.' : coachHall ? 'You became a greater coach than you were a player.' : d.hall ? b.sc >= b.bar * .5 ? 'A Hall of Fame quarterback who is building a real coaching career too.' : 'A Hall of Fame quarterback. The coaching half is still being written.' : v >= 1.2 ? 'Two very good careers. Together they are hard to match.' : v >= .6 ? 'A respected football life, on both sides of the headset.' : 'Your story is still early.';
  const row = (n, small, v) => `<div class="cxres"><span><b>${n}</b><small>${small}</small></span><small>${v}</small></div>`;
  return v2Panel('Your football life', `<p>${word}</p>` + row('Quarterback', `${esc(saSum(y))}. No. ${d.rank} all time`, d.hall ? 'Hall of Fame' : `${d.votes}% of the Hall vote`) + row('Coach', c.history.length ? `${plural(c.history.length, 'season')}, ${w}-${l}, ${plural(b.ti, 'title')}` : 'Your first season is ahead', coachHall ? c.done ? 'Hall of Fame' : 'Hall of Fame range' : `${Math.round(clamp(b.sc / b.bar * 100, 0, 99))}% of a Hall case`) + row('Together', plural(seasons, 'season') + ' in the league', plural(rings, 'ring')) + (L.mode === 'coach' ? `<div class="v2row">${v2Button('v2tab|playing', 'See your playing career')}</div>` : ''), 'v2gold');
}
{ const old = v2HistoryPage; v2HistoryPage = function () { return (saPast() && !cc().first ? saLegacy() : '') + old(); }; }
{ const old = endPage; endPage = function () {
  const h = old(), c = v2Career(); if (saPast()) return h + saLegacy(); if (L.mode !== 'player' || UI.saBack || !c?.done || L.phase !== 'off') return h;
  return v2Panel('What comes next: coaching', `<p>${c.mkt ? 'The same teams are still waiting for your answer.' : 'Teams want to talk to you about a job on their staff. You start near the bottom, and your years as a quarterback count.'}</p><p class="v2muted">This save then moves from My Career to Coach Career. Your playing career stays in it.</p><div class="v2row">${v2Button('sago', c.mkt ? 'Go back to the job offers' : 'Become a coach', 'v2primary')}</div>`, 'v2gold') + h;
}; }
Object.assign(ACT, {
  sago() { if (!saStart()) return; UI.v2tab = 'home'; save(); render(); }, sastay() { if (!saFirst()) return; saBackOut(); UI.v2tab = 'home'; save(); render(); }, satab(k) { UI.saTab = k; render(); },
});
if (L) render();
