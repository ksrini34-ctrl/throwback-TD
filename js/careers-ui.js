// Career Mode Update: the screens. The setup screen that comes right after picking a mode, the same choices in Settings,
// and the pages for plans, people, jobs, the offseason, legacy and storylines. The rules live in universe.js, coaching.js,
// qblife.js and storylines.js. A page for a system that is off is not in the menu at all.

// ---- choose how deep the career goes, before anything else ----
const optList = mode => OPTS.filter(o => o[3].includes(mode)), setupOpt = () => UI.opt ||= { ...OPT_BASE };
const optGet = k => L ? opt(k) : setupOpt()[k];
const cxSeg = (a, list, v, off) => `<div class="v2row" role="group">${list.map((n, i) => `<button class="v2btn ${i === v ? 'selected' : ''}" aria-pressed="${i === v}" ${off ? 'disabled' : ''} data-a="${a}|${i}">${n}</button>`).join('')}</div>`;
const cxRow = (n, d, ctl) => `<div class="v2setting"><div><b>${n}</b><small>${d}</small></div>${ctl}</div>`;
const cxSwitch = (k, n, d) => `<button class="cxsw ${optGet(k) ? 'on' : ''}" role="switch" aria-checked="${!!optGet(k)}" data-a="cxopt|${k}|${optGet(k) ? 0 : 1}"><span><b>${n}</b><small>${d}</small></span><i>${optGet(k) ? 'On' : 'Off'}</i></button>`;
let systemsHtml; // made in js/settings231.js
const nwPlain = () => !!(UI.nw?.real || UI.nw?.fan); // real players and a fantasy draft leave nothing to choose on the second page
const customPage = mode => v2Shell('New ' + (mode === 'franchise' ? 'franchise' : 'career'), 'You can change these later in Settings.', `<div class="cxsetup">${systemsHtml(mode)}</div>`, v2Button('cxback', 'Back') + v2Button('cxgo', 'Continue', 'v2primary'), v2ModeTitle(mode).toUpperCase());
{
  const title = titleScreen; titleScreen = function () { if (!L && UI.step === 'custom' && UI.modePick) { theme(); $('#app').innerHTML = customPage(UI.modePick); return; } title(); };
  const fresh = v2NewSetup; v2NewSetup = function (m) { const o = setupOpt(); fresh(m); UI.v2.diff = UI.cxDiff ?? 1; UI.v2.life = !!o.life; titleScreen(); };
  const mode = ACT.v2mode; ACT.v2mode = k => { UI.opt = null; UI.cxDiff = undefined; mode(k); if (!saves().some(s => (s.mode || 'franchise') === k) && freeSlot()) ACT.cu(k); };
  const old = updateLeague; updateLeague = function (...a) { old(...a); if (L.live && L.fresh2) delete L.fresh2; };
}
function sysNote() { delete L.fresh2; modal(`<h2>New in this version</h2><p>These are now part of every save: ${CORE[L.mode || 'franchise'].map(o => o[0]).join(', ')}.</p><p>Storylines and life off the field are up to you.</p><div class="row end">${v2Button('cxsys', 'Open settings')}${v2Button('close', 'Play on', 'v2primary')}</div>`); save(); }
{ const go = openGame; openGame = function (...a) { go(...a); if (L?.fresh2 && !L.live) { if (pendingMoment()) delete L.fresh2; else sysNote(); } }; }
Object.assign(ACT, {
  cu(m) { if (!freeSlot()) return nope('All six save slots are occupied. Delete a save first.'); UI.modePick = m; UI.step = 'custom'; setupOpt(); titleScreen(); },
  cxback() { UI.step = ''; if (saves().some(s => (s.mode || 'franchise') === UI.modePick)) titleScreen(); else ACT.v2hub(); },
  cxgo() { const m = UI.modePick; if (m === 'franchise') return ACT.step(nwPlain() ? 'team' : 'setup'); if (UI.v2?.mode === m) { UI.v2.diff = UI.cxDiff ?? 1; UI.v2.life = !!setupOpt().life; UI.step = 'v2setup'; return titleScreen(); } v2NewSetup(m); },
  cxopt(k, v) { if (!OPTS.some(o => o[0] === k)) return; if (!L) { setupOpt()[k] = +v; return titleScreen(); } setLive(k, +v); save(); redoAny(); },
  cxlev(k, v) { if (!['car', 'real'].includes(k)) return; if (!L) { setupOpt()[k] = +v; return titleScreen(); } L.opt[k] = +v; save(); redoAny(); },
  cxdiff(i) { if (!L) { if (UI.modePick === 'franchise') UI.nw.diff = +i; else UI.cxDiff = +i; return titleScreen(); } L.diff = +i; save(); redoAny(); },
  cxsys() { closeModal(); if (v2Franchise()) { UI.sub.set = 'sys'; ACT.view('more', 'sys'); } else v2ChangeTab('settings'); },
});
const redoAny = () => v2Franchise() ? redo() : render();
function setLive(k, v) {
  L.opt[k] = v; const c = v2Career(); if (k === 'life' && c) { c.life = !!v; if (!v && c.event?.personal) c.event = null; } if (k === 'life' && !v && !c) L.inbox = L.inbox.filter(x => x.done || !OFF_FIELD.has(x.k));
  if (k === 'stories' && !v) L.st = [];
}
// A save from an earlier version: seat the coach you play among the new staff.
function careerSetup() {
  const c = v2Career(); if (!c) return; L.opt.life = +!!c.life; if (L.mode === 'player') { qbReady(); meetStaff(); return; } coachReady(); c.cid ||= (L.cid = (L.cid || 0) + 1); const t = T(me());
  if (c.role === 'hc') { if (t.coach) t.coach.cid = c.cid; } else if (c.role === 'oc') Object.assign(t.oc ||= makeCoord('oc', 6), { ...v2Identity(c.name), cid: c.cid, you: 1 }); else { L.cfree.push({ ...t.pc[c.role], role: c.role }); t.pc[c.role] = { ...v2Identity(c.name), age: c.age, sk: 5, yrs: 9, you: 1, cid: c.cid, hx: [], rp: 50 }; }
}
{ const f = V.more; V.more = () => UI.sub.set === 'sys' ? page({ t: 'Story and difficulty', sub: 'Changes count right away', foot: [ib('sub|set|', 'back', 'Settings')], body: (w, h) => scroller('sys', h, `<div class="cxsetup cxin">${systemsHtml('franchise')}</div>`) }) : f(); }

// ---- the menu: only what is switched on ----
function careerNav() {
  const p = L.mode === 'player', c = v2Career(); if (c.done) return [['home', 'Farewell'], ...(p ? [['stats', 'My stats'], ['awards', 'Awards']] : []), ['history', 'Legacy'], ['league', 'League'], ['settings', 'Settings']];
  return p ? [['home', 'Home'], ['stats', 'My stats'], ['awards', 'Awards'], ['training', 'Career', [['training', isTest(v2QB()) ? 'Ratings' : 'Training'], ['contracts', 'Contract'], ['people', 'People'], ['history', 'Legacy']]], ['team', 'Team', [['team', 'Overview'], ['roster', 'Roster'], ['schedule', 'Schedule']]], ['league', 'League'], ['settings', 'Settings']] : [['home', 'Home'], ['team', 'Team', [['team', 'Overview'], ['plan', 'Plan'], ['training', 'Develop'], ['schemes', 'Schemes'], ['roster', 'Roster'], ['schedule', 'Schedule']]], ['jobs', 'Career', [['jobs', 'Job'], ['people', 'People'], ['history', 'Legacy']]], ['league', 'League'], ['settings', 'Settings']];
}
const careerPages = () => careerNav().flatMap(n => n[2] || [n]);
const careerTabs = { plan: () => planPage(), people: () => peoplePage(), offs: () => offPage() }, careerTitles = { plan: 'Game plan', people: 'People', offs: 'Offseason' };
{ const go = v2ChangeTab; v2ChangeTab = function (k) { if (!v2Franchise() && careerTabs[k] && (k === 'offs' || careerPages().some(n => n[0] === k))) { UI.v2tab = k; closeModal(); return render(); } go(k); }; ACT.v2tab = v2ChangeTab; }
const cxBar = (n, v, w, cls = '') => `<div class="cxbar ${cls}"><span><b>${n}</b><small>${w}</small></span>${v2Meter(v)}<em>${Math.round(v)}</em></div>`;
const cxPick = (a, list, v, off) => `<div class="cxpick">${Object.entries(list).map(([k, [n, d]]) => `<button class="${k === v ? 'on' : ''}" aria-pressed="${k === v}" ${off ? 'disabled' : ''} data-a="${a}|${k}"><b>${n}</b><small>${d}</small></button>`).join('')}</div>`;
const okMark = ok => ok === 1 ? '<i class="good">✓</i>' : ok === 0 ? '<i class="badc">✗</i>' : '<i>–</i>';

// ---- home: what matters this week, above everything that was already there ----
function careerHome() {
  const c = v2Career(), on = L.phase === 'reg' || L.phase === 'post', a = [];
  if (L.mode === 'player') {
    qbReady(); const wg = on ? weekGoals() : null, g = c.gg, s = qbSafety(); if (c.bench) a.push(v2Panel('You are on the bench', `<p>${esc(full(rivalQB() || {}) || 'The backup')} starts for now. Your coach will look again in ${plural(c.bench, 'week')}. Practice and time with him help.</p>`, 'v2gold'));
    const goals = wg ? `<div class="cxgoals">${wg.a.map(x => `<div><b>${esc(x.x)}</b><small>${esc(x.why)}</small></div>`).join('')}</div>` : '', last = g ? `<div class="cxgrade"><strong>${gradeW(g.n)}</strong><div><b>${esc(g.w)}, ${g.won ? 'won' : 'lost'} ${g.sc.join('-')} against ${esc(theT(T(g.foe)))}</b><small>${esc(g.line)}</small><small>Execution ${gradeW(g.exe)} · Decisions ${gradeW(g.dec)} · Third downs and pressure ${gradeW(g.sit)}${g.xp ? ` · +${g.xp} XP` : ''}</small>${g.few ? '<small>Few throws, so the grade moves less.</small>' : ''}</div></div>${g.goals.map(x => `<div class="cxres">${okMark(x.ok)}<span>${esc(x.x)}</span><small>${esc(x.got)}</small></div>`).join('')}` : '';
    if (opt('weekly') && (goals || last)) a.push(`<div class="cxtwo">${goals ? v2Panel('Goals this week', goals) : ''}${last ? v2Panel('Last game', last) : ''}</div>`); if (opt('car')) a.push(v2Panel('', cxBar('Your job', s, safeWord(s)[0]) + cxBar('Head coach’s trust', c.tr, relWord(c.tr))));
  } else {
    coachReady(); const x = c.ex, s = jobSafety(), z = on && opt('weekly') ? gpAdvice() : null, foe = gpFoe(), t = T(me());
    const plan = z ? `<p>${esc(tname(foe))}: ${Object.entries(z.z).sort((a, b) => Math.abs(b[1]) - Math.abs(a[1])).slice(0, 2).map(([k, v]) => `${rankWord(v)[0].toLowerCase()} ${SCOUT[k].toLowerCase()}`).join(', ')}.</p><p class="v2muted">${planLine()}</p><div class="v2row">${v2Button('v2tab|plan', 'Open game plan')}${gamePlan().locked ? '' : v2Button('cxrec', 'Use the staff’s plan', 'v2primary')}</div>` : '';
    const last = x && opt('weekly') ? `<div class="cxgrade"><strong>${gradeW(x.n)}</strong><div><b>${esc(x.w)}, ${x.won ? 'won' : 'lost'} ${x.sc.join('-')} against ${esc(theT(T(x.foe)))}</b><small>70 is what this lineup should do against that opponent. You got ${x.n}.${x.big ? ' It was a big game and counts for more.' : ''}</small></div></div>${x.why.map(([n, v]) => `<div class="cxres"><i class="${v >= 74 ? 'good' : v < 62 ? 'badc' : ''}">${gradeW(v)}</i><span>${esc(n)}</span></div>`).join('')}` : '';
    if (plan || last) a.push(`<div class="cxtwo">${plan ? v2Panel('This week', plan) : ''}${last ? v2Panel('Last game', last) : ''}</div>`); if (opt('car')) a.push(v2Panel('', cxBar('Job security', s, `${safeWord(s)[0]}. This roster should win about ${Math.round(wantPct() * 17)}${L.phase !== 'off' && t.w + t.l ? `, you are ${recStr(t)}` : ''}`)));
  }
  if (L.phase === 'off' && !c.contractNeeded && !c.jobNeeded && c.history[0]?.y === L.year) { const o = offYear(), left = offMax() - o.a.length; a.push(v2Panel('Your offseason', `<p>${left ? `You have ${plural(left, 'free block')} before the season.` : 'Your offseason is planned.'}</p>${v2Button('v2tab|offs', left ? 'Plan your offseason' : 'See your offseason', left ? 'v2primary' : '')}`)); }
  if (opt('stories') && storyRows(1).length) a.push(v2Panel('Storylines', storyHtml(1))); return a.join('');
}
const planLine = () => { const c = cc(), g = gamePlan(); return isPosCoach(c.role) ? `Your unit: ${GP_UNIT[c.role][g.unit][0]}` : c.role === 'hc' && !g.own ? `Offense: your coordinator. Defense: ${GP_DEF[g.def][0].toLowerCase()}. ${GP_PRAC[g.prac][0]}.` : `Offense: ${GP_ATK[g.atk][0].toLowerCase()}, ${GP_PERS[g.pers][0].toLowerCase()}, ${GP_PROT[g.prot][0].toLowerCase()}${g.feat && P(g.feat) ? `, through ${esc(nm(P(g.feat)))}` : ''}.${c.role === 'hc' ? ` Defense: ${GP_DEF[g.def][0].toLowerCase()}.` : ''}`; };

// ---- the week's game plan: each job has its own page ----
let planPage; // made in js/coachlook.js

// ---- development ----
let devPage; // made in js/coachlook.js
function qbTraining(prep) { // My Career with advanced development
  const c = qbReady(), p = v2QB(), rows = [...V2ATTR, 'iq'], can = k => c.xp >= v2UpgradeCost(k) && (k === 'iq' ? iqOf(p) : p.att[k]) < qbCap(k) - .01;
  return `<div class="v2statgrid">${v2Stat('XP available', c.xp)}${v2Stat('Condition', Math.round(p.cond) + '%')}${v2Stat('Overall', polOverall(p))}${v2Stat('Potential', reachBar(p))}</div>` + prep + v2Panel('Upgrade attributes', `<p class="v2muted">Each step costs more than the last. The mark on the bar is your limit for now. Great seasons can raise it, age lowers it. Only ${XP_KEEP} XP carries over to next season.</p><div class="v2attributes">${rows.map(k => { const v = k === 'iq' ? iqOf(p) : p.att[k], m = qbCap(k); return `<div class="v2attribute"><span>${k === 'iq' ? 'Football IQ' : ATTR[k]}</span><div class="cxcap" style="--cap:${m * 10}%">${v2Meter(v, 10)}</div><strong>${v.toFixed(1)}</strong><button data-a="v2upgrade|${k}" ${can(k) ? '' : 'disabled'}>${v >= m - .01 ? 'At limit' : `+ ${k === 'iq' ? .25 : v2UpgradeStep(k)} / ${v2UpgradeCost(k)} XP`}</button></div>`; }).join('')}</div>`);
}

// ---- people ----
function peoplePage() {
  const c = v2Career(), t = T(me()); if (L.mode === 'player') {
    qbReady(); const fx = c.fx?.k === v2Clock() ? c.fx.a : [], left = FOCUS_N - fx.length, on = L.phase !== 'off', ld = leaderOf(me()), b = (k, n, v, w, e) => `<div class="cxperson"><div>${cxBar(esc(n), v, w)}<p class="v2muted">${e}</p></div>${on ? v2Button('cxfoc|' + k, fx.includes(k) ? 'Done' : 'Spend time', fx.includes(k) || !left ? 'disabled' : '') : ''}</div>`;
    return v2Panel(on ? `Your time this week: ${left} of ${FOCUS_N} left` : 'The people around you', b('hc', `${cname(t.coach)}, head coach`, c.tr, relWord(c.tr), 'Decides who starts. His trust also gives you more of the offense.') + b('oc', `${t.oc ? cname(t.oc) : 'Open job'}, coordinator`, c.rl.oc, relWord(c.rl.oc), 'A good connection sharpens your play and puts the ball in your hands more.') + b('ld', `${ld ? full(ld) : 'Nobody yet'}, team leader`, c.rl.ld, relWord(c.rl.ld), 'When he believes in you, the whole team plays a little better.') + b('ag', `${agentName()}, agent`, c.rl.ag, relWord(c.rl.ag), 'Brings more offers and better money.')) + v2Panel('Chemistry with your targets', wide().map(p => cxBar(`${esc(full(p))} ${p.pos}`, chemOf(p), chemOf(p) > 65 ? 'He plays above his rating with you' : chemOf(p) < 40 ? 'You are not on the same page' : 'Getting there')).join('') + (on ? v2Button('cxfoc|rec', fx.includes('rec') ? 'Done this week' : 'Extra throws with all of them', fx.includes('rec') || !left ? 'disabled' : '') : ''));
  }
  coachReady(); const g = gmOf(me()), o = teamOwner(me()), hc = t.coach; return v2Panel('Front office', `${cxBar(`${esc(g.n)}, general manager`, c.gm, relWord(c.gm))}<p class="v2muted">Style: ${esc(g.style)}. He makes the roster decisions. ${c.role === 'hc' ? 'You can argue, and a good relationship makes him listen.' : 'Your voice counts more with trust, results and a bigger job.'} Today you would change his mind about ${Math.round(sway() * 100)}% of the time.</p>${cxBar(`${esc(o.n)}, owner`, c.own, relWord(c.own))}<p class="v2muted">${o.t[0]}. ${o.t[1]}. ${c.goal?.y === L.year ? `You agreed on ${c.goal.w} wins.` : ''}</p>`) + v2Panel('The staff', ['hc', 'oc', 'dc', ...PCS].map(k => { const x = seatOf(t, k); return x ? `<div class="cxres"><span><b>${isYou(x) ? 'You' : esc(cname(x))}</b> ${JOB_NAME[k]}</span><small>${isYou(x) ? '' : `${x.age}, skill ${Math.round(x.sk ?? (x.off + x.def) / 2)} of 10`}</small></div>` : ''; }).join('') + (c.role === 'hc' ? '<p class="v2muted">You hire and replace assistants after the season, once your own job is settled.</p>' : ''));
}

// ---- jobs ----
let jobsPage; // made in js/coachlook.js

// ---- the offseason ----
function offPage() {
  if (L.phase !== 'off') return v2Panel('Your offseason', '<p>This opens after the season.</p>'); const o = offYear(), left = offMax() - o.a.length;
  return v2Panel(`Your offseason: ${left} of ${offMax()} blocks left`, `<div class="cxpick">${offList().map(([k, n, d]) => `<button class="${o.a.includes(k) ? 'on' : ''}" ${o.a.includes(k) || !left ? 'disabled' : ''} data-a="cxoff|${k}"><b>${n}</b><small>${o.a.includes(k) ? 'Done' : d}</small></button>`).join('')}</div>`) + (opt('life') ? lifePanel() : '');
}
function lifePanel() { const c = v2Career(), f = c.fam || {}, st = f.st || (cc() && !c.fam ? 2 : 0); return v2Panel('Away from football', `<div class="v2statgrid">${v2Stat('Happiness', Math.round(c.happiness))}${qc() ? v2Stat('Public image', Math.round(c.brand)) : ''}${v2Stat('Home', ['Single', 'In a relationship', 'Married', 'Married'][st] + (f.kids ? `, ${plural(f.kids, 'child', '').replace(/childs/, 'children')}` : ''))}${qc() ? v2Stat('Endorsements', money(c.side || 0)) : ''}</div>${(c.deals || []).map(d => `<div class="cxres"><span>${esc(d.n)}</span><small>${money(d.v)} a year until ${d.end}. Needs a public image of ${d.need}</small></div>`).join('')}`); }

// ---- legacy ----
const rankHtml = (n = 10) => { const { a, i } = qbRank(), top = a.slice(0, n), row = (x, j) => `<div class="cxres ${x.you ? 'own' : ''}"><i>${j + 1}</i><span>${esc(x.n)}<small>${x.y0}–${x.on ? 'now' : x.y1}${x.old ? ', before your time' : ''}</small></span><small>${(x.s.py || 0).toLocaleString('en-US')} yards, ${x.s.ptd || 0} TD, ${plural(x.rg, 'ring')}, ${x.mvp} MVP</small></div>`; return top.map(row).join('') + (i > n ? row(a[i - 1], i - 1) : ''); };
const marksHtml = () => CREC.map(([k, n]) => { const m = L.mark?.[k]; return m ? `<div class="cxres"><span>Most ${n}</span><small>${esc(m.n)}, ${m.v.toLocaleString('en-US')}</small></div>` : ''; }).join('');
const aidesHtml = () => (L.aides || []).slice(-8).reverse().map(x => { const f = findCoach(x.cid), h = f?.c.hx || [], w = sum(h.filter(z => z[2] === 'hc'), z => z[3]), l = sum(h.filter(z => z[2] === 'hc'), z => z[4]); return `<div class="cxres"><span>${esc(x.n)}<small>Your ${JOB_NAME[x.from]}, left in ${x.y}</small></span><small>${f ? f.t ? `Now ${JOB_NAME[f.k]}, ${f.t.ab}` : 'Between jobs' : 'Out of the league'}${w + l ? `. ${w}-${l} as a head coach` : ''}</small></div>`; }).join('');
function legacyPage(plain) {
  const c = v2Career(); if (L.mode === 'player') { const p = v2QB(), sc = Math.round(hofScore(p) * 10) / 10, r = qbRank(); return (c.done ? '' : v2Panel('Hall of Fame', cxBar('Your case', clamp(sc / HALL_BAR * 100, 0, 100), sc >= HALL_BAR ? 'You are in Hall of Fame range' : sc >= HALL_CASE ? 'Voters are talking about you' : 'Awards, All-Pro seasons and titles build it')) + saRetirePanel()) + plain + v2Panel('Highlights', (c.hl || []).slice(0, 14).map(h => `<div class="v2newsrow"><small>${h.y}, ${esc(h.w)}</small><p>${esc(h.x)}</p></div>`).join('') || '<p class="v2muted">Your first big games will be kept here.</p>') + v2Panel(`Greatest quarterbacks: you are ${r.i ? '#' + r.i + ' of ' + r.a.length : 'not ranked yet'}`, rankHtml(10)) + v2Panel('Biography', bioHtml(p)); }
  const b = coachBook(); return v2Panel('Hall of Fame', cxBar('Your case', clamp(b.sc / b.bar * 100, 0, 100), b.sc >= b.bar ? 'You have done enough' : 'Results, titles, player development and the coaches you raised all count. Head coach or not')) + plain + v2Panel('Record by job', Object.entries(b.by).map(([k, x]) => `<div class="cxres"><span><b>${V2ROLES[k]}</b></span><small>${plural(x.y, 'season')}, ${x.w}-${x.l}, average grade ${gradeW(x.ev / x.y)}${x.ti ? ', ' + plural(x.ti, 'title') : ''}</small></div>`).join('') + `<div class="cxres"><span>Players who broke through with you</span><small>${b.great}${b.found ? `, ${b.found} of them overlooked before` : ''}</small></div>${b.coy ? `<div class="cxres"><span>Coach of the year</span><small>${b.coy}</small></div>` : ''}`) + (aidesHtml() ? v2Panel('Coaches who worked for you', aidesHtml()) : '');
}
function endPage() { // the last page of a career
  const c = v2Career(), d = c.done; if (L.mode === 'player') { const p = c.fin; return `<div class="v2hero cxend"><div class="v2heroname"><small>${esc(tname(d.home))} · ${c.history.at(-1)?.y ?? d.y}–${d.y}</small><h2>${esc(c.name)}</h2><p>Retired at ${d.age} after ${plural(c.history.length, 'season')}.</p></div>${helmet(T(d.home), 90)}</div><div class="v2statgrid">${v2Stat('Passing yards', v2Num(d.s.py))}${v2Stat('Touchdowns', v2Num(d.s.ptd))}${v2Stat('Rings', p.rg || 0)}${v2Stat('All-time rank', '#' + d.rank)}</div>` + v2Panel('How it ends', `<p>${d.hall ? `The voters put you in the Hall of Fame with ${d.votes}% of the vote.` : d.sc >= HALL_CASE ? `You fell short of the Hall of Fame with ${d.votes}% of the vote. People will argue about it for years.` : 'You were not a Hall of Famer. You were a professional quarterback, and very few people can say that.'}</p><p>${d.jersey ? `${tname(d.home)} retired number ${p.num}. Nobody will wear it again.` : d.long >= 4 ? `You will always be remembered in ${esc(T(d.home).city || tname(d.home))}.` : 'You played for many crowds.'}</p><p>You earned ${money(d.earned)}${d.side ? `, ${money(d.side)} of it away from football` : ''}.</p>`, 'v2gold') + (UI.saBack ? '' : v2Panel('Life after football', `<p>${bioBit(p, 'after', ['You stay close to the game as a voice in the broadcast booth.', 'You go home and coach high school quarterbacks for free.', 'You open a camp for kids who cannot afford one.', 'You take a year off. Then you buy a boat.'])}</p>`)); }
  const b = coachBook(); return `<div class="v2hero cxend"><div class="v2heroname"><small>${V2ROLES[d.role]} · ${esc(tname(d.t))}</small><h2>${esc(c.name)}</h2><p>Retired at ${d.age} after ${plural(c.history.length, 'season')}.</p></div>${helmet(T(d.t), 90)}</div>` + v2Panel('How it ends', `<p>${d.hall ? 'The Hall of Fame opens its doors to you.' : 'The Hall of Fame passes on you, but the players you coached do not forget.'}</p><p>${b.great ? `${plural(b.great, 'player')} had a breakthrough working with you.` : ''} ${b.tree ? `${plural(b.tree, 'assistant')} of yours became ${b.tree === 1 ? 'a head coach' : 'head coaches'}.` : ''} ${b.ti ? `You won ${plural(b.ti, 'title')}.` : ''}</p>`, 'v2gold');
}

// ---- franchise: storylines and history next to the front office ----
V.lore = () => { const k = UI.sub.lore || (opt('stories') ? 'st' : 'qb'), tab = [...(opt('stories') ? [['st', 'Storylines']] : []), ...(opt('legacy') ? [['qb', 'Greatest QBs'], ['mk', 'All-time marks'], ['tr', 'Your coaches']] : [])]; return page({ t: 'Around the league', sub: 'Stories and history', r: dateChip(), foot: [officeB()], body: (w, h, port) => tabs('lore', tab, k) + scroller('lore' + k, h - tabH(port, 1), `<div class="cxin">${pn('', k === 'st' ? storyHtml(12) : k === 'qb' ? rankHtml(20) : k === 'mk' ? marksHtml() : aidesHtml() || '<p class="dim">When one of your coordinators gets a bigger job, his career shows up here.</p>')}</div>`) }); };

Object.assign(ACT, {
  lore() { ACT.view('lore'); }, cxrec() { const a = gpAdvice(), g = gamePlan(); if (!a || g.locked) return; Object.assign(g, isPosCoach(cc().role) ? { unit: a.unit } : { atk: a.atk, pers: a.pers, prot: a.prot, feat: a.feat, def: a.def }); save(); render(); toast('Plan set.'); },
  cxgp(k, v) { const g = gamePlan(), ok = { atk: GP_ATK, pers: GP_PERS, prot: GP_PROT, def: GP_DEF, prac: GP_PRAC, unit: GP_UNIT.qb }; if (!g || g.locked) return; if (k === 'feat' || k === 'own') g[k] = +v; else if (ok[k]?.[v]) g[k] = v; save(); render(); }, cxask() { const y = askForWork(); save(); render(); toast(y ? 'He agrees.' : 'Not this week.'); },
  cxplan(id) { const p = P(+id), c = cc(); if (!p || !c) return; modal(`<h2>A plan for ${esc(full(p))}</h2><p>${phaseOf(p)}. ${stuck(p) ? 'He looks stuck this year, so skill work will be slow.' : ''}</p><div class="cxpick">${Object.entries(PLAN_KIND).filter(([f]) => planRoom(p.id, f)).map(([f, [n, d]]) => { const w = paceWord(planPace(p, f)); return `<button data-a="cxstart|${p.id}|${f}"><b>${n}${f === 'tech' && planAttr(p) ? ': ' + ATTR[planAttr(p)].toLowerCase() : ''}</b><small>${d}</small><small class="${w[1]}">Outlook: ${w[0].toLowerCase()}</small></button>`; }).join('')}</div><div class="row end">${v2Button('close', 'Cancel')}</div>`); },
  cxstart(id, f) { const e = startPlan(+id, f); closeModal(); if (e) return nope(e); save(); render(); }, cxstop(id, f) { const c = cc(); if (!c) return; c.plans = c.plans.filter(x => x.p !== +id || x.f !== f); const p = P(+id); moodUp(p, -4); save(); render(); },
  cxfoc(k) { const e = focusOn(k); if (e) return nope(e); save(); render(); }, cxoff(k) { offDo(k); save(); render(); },
  cxint(i) { const j = cc()?.mkt?.jobs[+i]; if (!j) return; modal(`<h2>${esc(tname(j.t))}</h2><p>${esc(gmOf(j.t).n)} and ${esc(teamOwner(j.t).n)} ask what you would do first. They went ${recStr(T(j.t))}, and the roster is ${['below average', 'about average', 'better than most'][clamp(Math.round((teamRate(j.t) - avg(L.teams, t => teamRate(t.id))) * 3) + 1, 0, 2)]}, ${avg(roster(j.t), p => p.age).toFixed(1)} years old on average.</p><div class="cxpick">${PITCH.map(([n], a) => `<button data-a="cxsay|${i}|${a}"><b>${n}</b></button>`).join('')}</div>`); },
  cxsay(i, a) { const x = interview(+i, +a); closeModal(); save(); render(); if (x) toast(x); }, cxhire(k, i) { hireStaff(k, +i); save(); render(); }, cxstaff() { if (cc()?.staff) staffDone(); save(); render(); }, cxfire(k) { fireAide(k); save(); render(); },
  cxretire() { modal(`<h2>Retire?</h2><p>${qc() ? 'Your playing days end for good. After that you can become a coach in the same league.' : 'Your career ends for good. You can still look back at everything in this save.'}</p><div class="row end">${v2Button('close', 'Not yet')}${v2Button('cxgone', 'Retire', 'v2primary')}</div>`); }, cxgone() { if (L.phase !== 'off') return; closeModal(); if (cc()) { if (canRetire()) retireCoach(); } else if (qc()) retireQB(); UI.v2tab = 'home'; save(); render(); },
});
{ const go = ACT.v2answer; ACT.v2answer = i => { UI.say = ''; go(i); if (UI.say) toast(UI.say); }; }
{ const go = ACT.v2upgrade; ACT.v2upgrade = k => { const c = qc(); if (k !== 'iq' && (!opt('dev') || v2QB()?.att[k] < qbCap(k) - .01)) return go(k); if (k !== 'iq' || !opt('dev') || !c || c.xp < v2UpgradeCost('iq') || iqOf(v2QB()) >= 9.99) return; c.xp -= v2UpgradeCost('iq'); trainRating(v2QB(), 'iq', .25); save(); render(); toast('Football IQ improved.'); }; }
for (const k of ['v2drill', 'v2train', 'v2unit']) { const go = ACT[k]; ACT[k] = (...a) => opt('dev') ? nope('Use a development plan instead.') : go(...a); }
{ const go = Menus.back; Menus.back = function () { if (!L && UI.step === 'custom') { ACT.cxback(); return true; } return go.call(Menus); }; }
render();
