// After My Career: a retired quarterback goes through the hiring cycle and carries on as a coach in the same league.
// The save turns from My Career into Coach Career. The finished playing career moves from L.career to L.qbPast and is never changed again;
// L.coachCareer.qb holds the few numbers from it that coaching uses. While the first job is open, L.coachCareer.first is 1.
const saPast = () => L?.mode === 'coach' ? L.qbPast : null, saFirst = () => cc()?.first ? cc() : null;
function saAsQB(f) { // draws a page of the playing career with the pages My Career already has
  const m = L.mode, c = L.career, y = L.qbPast; if (!y) return ''; L.mode = 'player'; L.career = y; UI.saBack = 1; try { return f(); } finally { L.mode = m; UI.saBack = 0; if (c) L.career = c; else delete L.career; }
}

// ---- retiring, at any age ----
// Between seasons he can stop at once. During one he says it is his last, which can be taken back, and the question comes when it is over.
const saCanRetire = () => { const c = qc(); return !!c && !c.done && c.rookieSigned !== false && !!v2QB(); };
const saRetireSay = () => L.phase === 'off' ? 'Now, for good' : qc().last === L.year ? 'After this season' : 'When you are ready';
const saRetireBtn = () => saCanRetire() ? `<button class="v2btn qnbig ${L.phase !== 'off' && qc().last === L.year ? 'selected' : ''}" data-a="cxretire"><b>Retire</b><small>${saRetireSay()}</small></button>` : '';
const saRetirePanel = () => saCanRetire() ? v2Panel('Retirement', `<p>${L.phase === 'off' ? 'You can end your playing career now, at any age, and become a coach after it.' : qc().last === L.year ? 'You said this is your last season. You can still change your mind.' : 'You can retire after any season, at any age, and become a coach after it.'}</p><div class="v2row">${v2Button('cxretire', 'Retire')}</div>`) : '';
{ const old = careerHome; careerHome = function () { const h = old(); return h.includes('data-a="cxretire"') ? h : saRetirePanel() + h; }; }
{ const old = v2ContractsPage; v2ContractsPage = function () { const h = old(); return h.includes('data-a="cxretire"') ? h : h + saRetirePanel(); }; }
{ const old = ACT.cxretire; ACT.cxretire = () => {
  if (!saCanRetire()) return qc() ? undefined : old(); const last = qc().last === L.year; if (L.phase === 'off') return modal(`<h2>Retire for good?</h2><p>Your playing days end now, at ${v2QB().age}. This can’t be undone.</p><p>You see your farewell and your Hall of Fame vote. After that you can become a coach in the same league.</p><div class="row end">${v2Button('close', 'Keep playing')}${v2Button('cxgone', 'Yes, retire', 'v2primary')}</div>`);
  modal(last ? `<h2>Your last season</h2><p>You said you retire after this season. You will be asked once more when it is over.</p><div class="row end">${v2Button('close', 'Close')}${v2Button('salast|0', 'I want to play on', 'v2primary')}</div>` : `<h2>Retire after this season?</h2><p>You finish the ${L.year} season first. When it is over you are asked once more, and then you can become a coach.</p><div class="row end">${v2Button('close', 'Not yet')}${v2Button('salast|1', 'Make this my last season', 'v2primary')}</div>`);
}; }
ACT.salast = v => { const c = qc(); if (!saCanRetire() || L.phase === 'off') return; if (+v) { c.last = L.year; v2Note(`You told the team that ${L.year} is your last season.`); } else delete c.last; closeModal(); save(); render(); toast(+v ? 'This is your last season.' : 'You play on.'); };

// ---- what a playing career is worth on a coaching staff ----
// Every starting skill is a sum of things that happened: how he threw and ran next to the other passers of his time, his football IQ,
// and the teams and coaches he played for. The parts are kept in q.src, in tenths, so the page can show exactly where a skill came from.
const SA_V = 2, SA_STYLE = {
  prec: ['Precise passer', 'Quarterbacks you train learn 10% faster on top of that. As a play caller, your quick passing plans work better.', 'quick', p => p.pos === 'QB' ? 1.1 : 1],
  deep: ['Deep passer', 'Receivers and tight ends you train learn 12% faster. As a play caller, your deep passing plans work better.', 'air', p => ['WR', 'TE'].includes(p.pos) ? 1.12 : 1],
  run: ['Running quarterback', 'Running backs you train learn 12% faster. As a play caller, your running plans work better.', 'run', p => p.pos === 'RB' ? 1.12 : 1],
  bal: ['Balanced passer', 'Every player you train learns 4% faster. As a play caller, your balanced plans work better.', 'bal', () => 1.04],
};
const SA_NUM = { cmp: s => s.pc / s.pa, int: s => (s.pin || 0) / s.pa, ypc: s => (s.py || 0) / Math.max(1, s.pc || 0), p20: s => (s.p20s || 0) / s.pa, ryg: s => (s.ry || 0) / Math.max(1, s.gp || 0) }, SA_SD = { cmp: .02, int: .005, ypc: .6, p20: .015, ryg: 6 };
function saPlay(s) { // his career numbers next to the league's passers; few throws say little, so they count for less
  const all = Object.values(L.pl).filter(p => p.pos === 'QB' && !p.career && p.tid >= -1).map(careerOf).filter(x => x.pa > 800), out = {}, w = (s.pa || 0) / ((s.pa || 0) + 300);
  for (const k in SA_NUM) { const v = all.map(SA_NUM[k]), m = v.length ? avg(v, x => x) : { cmp: .65, int: .022, ypc: 11, p20: .1, ryg: 15 }[k], sd = v.length > 5 ? Math.sqrt(avg(v, x => (x - m) ** 2)) : 0, me = s.pa ? SA_NUM[k](s) : m; out[k] = { v: me, m, z: clamp((me - m) / Math.max(SA_SD[k], sd), -2, 2.5) * w }; } return out;
}
function saCoaches(c) { // who he played for, season by season; older careers are looked up in the coaches' own histories
  const book = {}; for (const x of [...L.teams.map(t => t.coach), ...(L.cfree || [])]) if (x?.os) for (const h of x.hx || []) if (h[2] === 'hc') book[h[0] + ':' + h[1]] = { cid: x.cid, n: cname(x), os: x.os, off: x.off, dev: x.dev };
  return c.history.map(h => h.hc || book[h.y + ':' + h.team]).filter(x => x?.cid);
}
function saTeams(c) { // { team: seasons, wins, losses, titles, tie } where tie, 0 to 10, is how much the club still thinks of him
  const a = {}; for (const h of c.history) { const x = a[h.team] ||= { y: 0, w: 0, l: 0, ti: 0 }, [w, l] = String(h.rec).split('-').map(Number); x.y++; x.w += w || 0; x.l += l || 0; x.ti += h.rings ? 1 : 0; }
  for (const x of Object.values(a)) x.tie = r2(clamp(x.y * .8 + (x.y > 1 ? (x.w / Math.max(1, x.w + x.l) - .5) * 8 : 0) + x.ti * 2, .5, 10)); return a;
}
function saBackground(c) {
  const p = c.fin, d = c.done, s = d.s, n = c.history.length, f = r2(clamp(d.sc / HALL_BAR, 0, 1.3)), iq = iqOf(p), P_ = saPlay(s), men = saCoaches(c), tms = saTeams(c), long = Math.min(n, 15), rings = p.rg || 0;
  const by = (a, k) => Object.entries(a.reduce((o, x) => (o[x[k]] = (o[x[k]] || 0) + 1, o), {})).sort((x, y) => y[1] - x[1]), sys = by(men, 'os'), boss = by(men, 'cid')[0], who = boss && men.find(x => x.cid === +boss[0]);
  const w = sum(Object.values(tms), x => x.w), l = sum(Object.values(tms), x => x.l), wp = w / Math.max(1, w + l), stay = Object.entries(tms).sort((a, b) => b[1].y - a[1].y)[0], best = Object.entries(tms).sort((a, b) => b[1].tie - a[1].tie)[0], pc = v => (v * 100).toFixed(1) + '%', T_ = v => Math.round(v * 10);
  const src = { teach: [['Every new coach', '', 34], ['Completions', `${pc(P_.cmp.v)}, other passers ${pc(P_.cmp.m)}`, T_(P_.cmp.z * .45)], ['Protecting the ball', `${pc(P_.int.v)} intercepted, other passers ${pc(P_.int.m)}`, T_(-P_.int.z * .25)], ['Football IQ', `${iq.toFixed(1)} of 10`, T_((iq - 5) * .3)], ['Experience', plural(n, 'season'), T_(long * .05)]],
    scheme: [['Every new coach', '', 28], ['Football IQ', `${iq.toFixed(1)} of 10`, T_((iq - 5) * .5)], ['Throwing deep', `${P_.ypc.v.toFixed(1)} yards a completion, other passers ${P_.ypc.m.toFixed(1)}`, T_((P_.ypc.z + P_.p20.z) / 2 * .45)]],
    lead: [['Every new coach', '', 30], ['Your teams won', `${w}-${l} with you on the roster`, T_(clamp((wp - .5) * 5, -1.5, 1.5) * n / (n + 2))], ['Longest stay', stay ? `${plural(stay[1].y, 'season')} in ${T(+stay[0]).city}` : '', T_(Math.min(stay?.[1].y || 0, 10) * .08)], ['Football IQ', `${iq.toFixed(1)} of 10`, T_((iq - 5) * .15)], ['Your coaches’ trust', '', T_(((c.tr ?? 50) - 50) / 50 * .4)]] };
  if (men.length) { const dev = avg(men, x => x.dev ?? 5.5), off = avg(men, x => x.off ?? 5.5); src.teach.push(['Coaches you learned from', `${men.length === n ? '' : `${men.length} of ${plural(n, 'season')} known. `}Most with ${who.n}`, T_((dev - 5.5) * .14)]); src.scheme.push(['Coaches you learned from', `How good they were with an offense. Most with ${who.n}`, T_((off - 5.5) * .16)], ['Systems you played in', sys.map(([k, v]) => `${k} (${v})`).join(', '), T_(Math.min(sys.length - 1, 3) * .25)]); }
  if (P_.ryg.z > 0) src.lead.push(['Running the ball yourself', `${P_.ryg.v.toFixed(0)} rushing yards a game, other passers ${P_.ryg.m.toFixed(0)}`, T_(P_.ryg.z * .3)]); if (rings) src.lead.push(['Rings', String(rings), T_(Math.min(rings, 4) * .35)]);
  const sk = {}; for (const k in src) { const a = src[k] = src[k].filter((x, i) => !i || x[2] || x[0] === 'Football IQ'), t = sum(a, x => x[2]), v = clamp(t, 20, 85); if (v !== t) a.push(['Limit for a new coach', '', v - t]); sk[k] = v / 10; }
  const score = { prec: P_.cmp.z * .7 - P_.int.z * .3, deep: (P_.ypc.z + P_.p20.z) / 2, run: P_.ryg.z }, top = Object.keys(score).sort((a, b) => score[b] - score[a])[0], style = score[top] >= .4 ? top : 'bal';
  return { v: SA_V, n, f, iq: r2(iq), rings, home: +(best?.[0] ?? d.home), long: best?.[1].y || 0, hall: d.hall, sk, src, style, tms, sys: sys.length ? { os: sys[0][0], n: sys[0][1] } : null, boss: who ? { cid: who.cid, n: who.n, y: boss[1] } : null };
}
{ const old = v2CareerYear; v2CareerYear = function () { const c = qc(), t = T(me()).coach; old(); const h = c?.history?.[0]; if (h && h.y === L.year && !h.hc && t?.os && !c.done) { known(t); h.hc = { cid: t.cid, n: cname(t), os: t.os, off: t.off, dev: t.dev }; } }; }
// Old clubs remember him, and so does the head coach he spent the most seasons with, wherever that man works now.
function saTie(tid) { const q = cc()?.qb; if (!q?.tms) return 0; const f = q.boss && findCoach(q.boss.cid); return clamp((q.tms[tid]?.tie || 0) + (f?.t?.id === tid && f.k === 'hc' && q.boss.y > 1 ? 4 : 0), 0, 12); }
const saLift = (p, tid) => { const v = saTie(tid); return v ? r2(clamp(1 / (1 + Math.exp(-Math.log(p / (1 - p)) - v * .8 / 7)), .01, .96)) : p; };
function saKnows(tid) { const q = cc()?.qb, x = q?.tms?.[tid], f = q?.boss && findCoach(q.boss.cid); return x ? `You played ${plural(x.y, 'season')} here, ${x.w}-${x.l}${x.ti ? `, ${plural(x.ti, 'ring')}` : ''}.` : saTie(tid) ? `${q.boss.n}, your old coach, runs this team.` : ''; }
// A name and a football mind open doors for a bigger job, most of all in the first years. After that the coaching has to speak for itself.
function saEdge(k) { const c = cc(), q = c?.qb; if (!q) return 0; const step = ROLE_LV[k] - ROLE_LV[c.role]; return (k === 'qb' ? 4 + q.f * 3 : 0) + (step > 0 ? (Math.min(q.n, 15) * .3 + q.f * 4 + clamp(((q.iq ?? 5) - 5) * 1.3, 0, 6)) * clamp(1 - c.history.length / 10, .3, 1) : 0); }
const saIqPace = q => 1 + clamp(((q.iq ?? 6) - 4) * .045, 0, .25);
{ const old = myCase; myCase = function (k) { return old(k) + saEdge(k); }; }
{ const old = planPace; planPace = function (p, f) { const q = cc()?.qb; return old(p, f) * (q ? (p.pos === 'QB' ? saIqPace(q) : 1) * (SA_STYLE[q.style]?.[3](p) ?? 1) : 1); }; }
{ const old = coachYearSkills; coachYearSkills = function (v) { old(v); const q = cc()?.qb; if (q?.iq > 6) learn('scheme', (q.iq - 6) * .03); }; }
{ const old = planEdge; planEdge = function (out, tid, lu) {
  old(out, tid, lu); const c = L.coachCareer, q = c?.qb; if (!q?.style || c.done || c.first || tid !== me() || !['reg', 'post'].includes(L.phase)) return; const gp = c.gp?.key === v2Clock() ? c.gp : null, calls = c.role === 'oc' || c.role === 'hc' && gp?.own;
  const v = (calls && gp && (gp.used || gp.atk) === SA_STYLE[q.style][2] ? .06 : 0) + (q.sys?.n > 1 && T(tid).coach?.os === q.sys.os ? .04 : 0); if (v) for (const k of OFF_POS) for (const p of lu[k]) if (p && !p.rand) out.lift[p.id] = clamp((out.lift[p.id] || 0) + v, -.6, .6);
}; }
{ const old = openMarket; openMarket = function () { old(); const c = cc(); if (!c?.qb?.tms || !c.mkt?.jobs) return; for (const j of c.mkt.jobs) j.p = saLift(j.p, j.t); c.mkt.jobs.sort((a, b) => ROLE_LV[b.k] - ROLE_LV[a.k] || b.p - a.p); }; }
// Coaches from before skills came from the numbers: the background is filled in. Skills change only if he has not coached a season yet.
function saRenew() { const c = L?.coachCareer; if (L?.mode !== 'coach' || !c?.qb || c.qb.v === SA_V || !L.qbPast?.fin) return; c.qb = saBackground(L.qbPast); if (!c.history.length) { c.sk = { ...c.qb.sk }; if (!c.first) v2ApplyCoach(); } }
{ const old = updateLeague; updateLeague = function (...a) { const out = old.apply(this, a); saRenew(); return out; }; }

// ---- the first hiring cycle ----
function saStart() {
  const past = L.career; if (L.mode !== 'player' || !past?.done || !past.fin || L.phase !== 'off') return false;
  L.qbPast = past; delete L.career; L.mode = 'coach'; if (past.mkt) { L.coachCareer = past.mkt; delete past.mkt; saRenew(); return true; } // you looked before and stepped back: the same jobs are waiting
  const q = saBackground(past); L.coachCareer = { name: past.name, age: past.done.age, role: 'qb', life: past.life, grade: Math.round(clamp(52 + q.f * 18 + Math.min(q.n, 15) * .4 + (q.iq - 6) * 1.5, 42, 86)), trust: 58, happiness: Math.round(past.happiness ?? 70), cash: r2(past.cash || 0), fam: past.fam ? { ...past.fam } : { st: 0 }, history: [], notes: [], event: null, trainKey: '', sessions: 0, featureYear: 0, featured: [], played: 0, lastEval: '', balance: 0, contractYears: 2, jobOffers: [], sk: { ...q.sk }, qb: q, first: 1 };
  let n = 0; while (['review', 'coach'].includes(L.stage) && n++ < 3) nextStage(); if (L.vac?.length) fillJobs(); L.inbox = []; coachReady();
  const c = cc(), home = q.home, jobs = [], used = new Set([home]);
  // Staffs change until camp. These are the jobs that a man without a day of coaching can be asked to interview for.
  const open = (k, n, by) => { for (const t of L.teams.filter(t => !used.has(t.id)).sort((a, b) => by(a) - by(b)).slice(0, n)) { used.add(t.id); const x = seatOf(t, k); if (x) L.cfree.push({ ...x, role: k, yrs: 0 }); sit(t, k, null); L.vac.push({ t: t.id, k, why: 'let go', was: x ? cname(x) : '' }); } };
  const weak = k => { const v = new Map(L.teams.map(t => [t, (seatOf(t, k)?.sk ?? 5) + rnd(0, 3)])); return t => v.get(t); }; L.vac = []; L.cfree ||= []; open('oc', 2, t => winPct(t) + rnd(0, .3)); open('qb', 3, t => -saTie(t.id) - (saTie(t.id) ? 5 : 0) + rnd(0, .1)); open('qb', 3, weak('qb')); open('wr', 2, weak('wr'));
  for (const v of L.vac) { const top = candidates(v.k, v.t)[0]?.v ?? 45, d = myCase(v.k) - top; jobs.push({ t: v.t, k: v.k, why: v.why, p: saLift(r2(clamp(1 / (1 + Math.exp(-(d + 1) / 7)), .02, .95)), v.t) }); }
  jobs.sort((a, b) => ROLE_LV[b.k] - ROLE_LV[a.k] || b.p - a.p); c.mkt = { y: L.year, first: 1, left: INTERVIEWS[opt('car')], jobs, offers: [{ t: home, role: 'qb', yrs: 2, label: q.long >= 3 ? 'Your old team wants you back' : 'An old team of yours offers you a start' }] };
  const call = jobs.filter(j => j.k === 'qb').sort((a, b) => b.p - a.p)[0]; if (call && q.f >= .55) { call.st = 1; c.mkt.offers.push({ t: call.t, role: 'qb', yrs: 3, label: 'They called you' }); } c.jobNeeded = true; c.jobOffers = c.mkt.offers; return true;
}
function saBackOut() { const c = saFirst(); if (!c) return; const past = L.qbPast; past.mkt = c; delete L.qbPast; delete L.coachCareer; L.career = past; L.mode = 'player'; }
function saTake(i) {
  const c = coachReady(), o = c.mkt?.offers[i]; if (!o) return; L.vac = (L.vac || []).filter(v => !(v.t === o.t && v.k === o.role)); L.me = o.t; Object.assign(c, { role: o.role, contractYears: o.yrs, jobNeeded: false, jobOffers: [], since: L.year + 1, trust: 58, gm: Math.round(52 + saTie(o.t) * .7), own: Math.round(54 + saTie(o.t) * 1.4), fired: 0, devN: 0, plans: [] });
  delete c.mkt; delete c.first; v2ApplyCoach(); news(`${tname(o.t)} ${does(o.t, 'hire')} former quarterback ${c.name} as ${V2ROLES[o.role].toLowerCase()}.`, { big: 1 }); v2Note(`Your first coaching job: ${V2ROLES[o.role].toLowerCase()}, ${tname(o.t)}, ${yrsT(o.yrs)}.`); fillJobs();
}
{ const old = takeJob; takeJob = function (i) { return saFirst() ? saTake(+i) : old(i); }; }
{ const old = interview; interview = function (i, a) { const c = saFirst(), had = c?.mkt?.offers.length, out = old(i, a); if (c && c.mkt.offers.length > had) c.mkt.offers.at(-1).label = 'You won the interview'; return out; }; }
{ const old = takeJob; takeJob = function (i) { const c = cc(), o = c?.mkt?.offers[i], was = me(), n = c?.history.length, out = old(i); if (o && c.qb && n && o.t !== was) { c.own = clamp(c.own + saTie(o.t) * 1.4, 0, 100); c.gm = clamp(c.gm + saTie(o.t) * .7, 0, 100); } return out; }; }
{ const old = v2BeforeMarket; v2BeforeMarket = function () { if (!saFirst()) return old(); }; }
{ const old = v2Advance; v2Advance = function () { if (saFirst()) return nope('Take a job first.'); old(); }; }

// ---- pages ----
const saSum = c => { const d = c.done, p = c.fin; return `${plural(c.history.length, 'season')}, ${v2Num(d.s.py)} yards, ${v2Num(d.s.ptd)} touchdowns, ${plural(p.rg || 0, 'ring')}`; };
function saBring() { // where each starting skill came from
  const q = cc().qb; if (!q.src) return ''; const st = SA_STYLE[q.style], tms = Object.entries(q.tms).sort((a, b) => b[1].tie - a[1].tie), col = k => v2Panel(`${SK[k]}: ${Math.round(q.sk[k] * 10)}`, v2Meter(q.sk[k] * 10) + q.src[k].map(([n, d, v]) => `<div class="cxres"><span>${esc(n)}${d ? `<small>${esc(d)}</small>` : ''}</span><i class="${v > 0 && n !== 'Every new coach' ? 'good' : v < 0 ? 'badc' : ''}">${n === 'Every new coach' ? v : v > 0 ? '+' + v : v < 0 ? '−' + -v : '0'}</i></div>`).join(''));
  return v2Panel(`The coach you become: ${st[0].toLowerCase()}`, `<p>These are your skills on day one, and what in your playing career they come from.</p><div class="cxres"><span><b>How you played</b><small>${esc(st[1])}</small></span></div><div class="cxres"><span><b>Football IQ ${q.iq.toFixed(1)}</b><small>Counts in all three skills${saIqPace(q) > 1 ? `. Quarterbacks you train learn ${Math.round((saIqPace(q) - 1) * 100)}% faster` : ''}${q.iq > 6 ? ', you keep learning schemes faster, and promotions come easier' : ''}.</small></span></div>${q.sys?.n > 1 ? `<div class="cxres"><span><b>${esc(q.sys.os)}</b><small>You played ${plural(q.sys.n, 'season')} in this system. Your offense plays a little better when your team runs it.</small></span></div>` : ''}`)
    + col('teach') + col('scheme') + col('lead') + v2Panel('Teams that know you', '<p>Winning and long stays count most. These clubs are more likely to hire you, and their owners and GMs start out on your side.</p>' + tms.map(([t, x]) => `<div class="v2offer">${helmet(T(+t), 40)}<div><b>${esc(tname(+t))}</b><small>${plural(x.y, 'season')}, ${x.w}-${x.l}${x.ti ? `, ${plural(x.ti, 'ring')}` : ''}</small></div><small>${x.tie >= 6 ? 'You are a legend there' : x.tie >= 3 ? 'Good memories' : 'They remember you'}</small></div>`).join(''));
}
function saFirstPage() {
  const c = coachReady(), m = c.mkt, y = L.qbPast, q = c.qb, odds = p => p > .7 ? 'Very likely' : p > .45 ? 'Good chance' : p > .2 ? 'Outside chance' : p > .06 ? 'Long shot' : 'Very unlikely';
  const hero = `<div class="v2hero"><div class="v2heronum">${Math.round(c.grade)}<small>REPUTATION</small>${v2Meter(c.grade)}</div><div class="v2heroname"><small>FORMER QB · AGE ${c.age}</small><h2>${esc(c.name)}</h2><p>${esc(saSum(y))}${q.hall ? ', Hall of Fame' : ''}</p></div>${helmet(T(q.home), 80)}</div>`;
  const offers = m.offers.map((o, i) => `<div class="v2offer">${helmet(T(o.t), 48)}<div><b>${esc(tname(o.t))}, ${V2ROLES[o.role].toLowerCase()}</b><small>${esc(o.label)}, ${yrsT(o.yrs)}</small><small>${recStr(T(o.t))}. GM: ${esc(gmOf(o.t).style)}. Owner: ${teamOwner(o.t).t[0].toLowerCase()}</small>${saKnows(o.t) ? `<small class="good">${esc(saKnows(o.t))}</small>` : ''}</div>${v2Button('v2job|' + i, 'Accept', 'v2primary')}</div>`).join('');
  const jobs = m.jobs.map((j, i) => `<div class="v2offer">${helmet(T(j.t), 40)}<div><b>${esc(tname(j.t))}, ${V2ROLES[j.k].toLowerCase()}</b><small>${recStr(T(j.t))}</small>${saKnows(j.t) ? `<small class="good">${esc(saKnows(j.t))}</small>` : ''}</div><small>${j.st > 0 ? '<i class="good">Offer</i>' : j.st < 0 ? '<i class="badc">No</i>' : odds(j.p)}</small>${j.st || !m.left ? '' : v2Button('cxint|' + i, 'Interview')}</div>`).join('');
  return hero + v2Panel('Offers', offers) + v2Panel(`Open jobs: ${m.left} ${m.left === 1 ? 'interview' : 'interviews'} left`, '<p>Almost everyone starts with a position group. A coordinator job right away takes a big name.</p>' + jobs)
    + saBring()
    + `<div class="v2row">${v2Button('sastay', 'Stay retired for now', 'v2subtle')}</div>`;
}
{ const old = v2Home; v2Home = function () { return saFirst() ? saFirstPage() : old(); }; }
function saPlayingPage() { const k = UI.saTab === 'stats' ? 'stats' : UI.saTab === 'bring' && !cc().first ? 'bring' : 'look'; return `<div class="v2row">${v2Button('satab|look', 'Career', k === 'look' ? 'selected' : '')}${v2Button('satab|stats', 'All stats', k === 'stats' ? 'selected' : '')}${cc().first ? '' : v2Button('satab|bring', 'What you brought', k === 'bring' ? 'selected' : '')}</div>` + (k === 'bring' ? saBring() : saAsQB(() => k === 'stats' ? ciStatsPage() : endPage() + v2HistoryPage())); }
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
