// The Team page (depth chart you can reorder, carries, schemes, practice and health) and the Scouting page (scout desk, draft,
// mentors, team report). Single-player NFL franchise only; online leagues have their own pages in js/olrun.js.

// ---- where things live ----
ROS.Players = { t: 'Team', s: 'Tap a player, then tap where he goes. Or use the arrows', ro: 'Offense' };
ROS.Lineup = { ...ROS.Players, ro: 'Depth', dp: 'Depth chart' };
ROS.Carries.c = ROS.Health.c = ROS.Growth.c = 0; ROS.Health.t = 'Practice and health';
ROS.Schemes = { t: 'Schemes', s: 'What you run on each side of the ball', ro: 'Schemes' };
ROS.Reserve = { t: 'Reserves', ro: 'Reserve' };
const thTeam = () => !!L && !L.college && v2Franchise();
const TH_TABS = [['Players', 'Roster'], ['Carries', 'Carries'], ['Schemes', 'Schemes'], ['Health', 'Practice & health'], ['Reserve', 'Reserves'], ['Needs', 'Needs'], ['Growth', 'Growth'], ['Cap', 'Cap']];

// ---- the depth chart ----
const TH_NAMES = { QB: 'Quarterback', RB: 'Running backs', WR: 'Receivers', TE: 'Tight end', OT: 'Tackles', IOL: 'Guards and center', DL: 'Defensive line', LB: 'Linebackers', DB: 'Defensive backs', K: 'Kicker' };
const thBench = (pos, ids) => roster(me()).filter(p => p.pos === pos && !ids.includes(p.id) && !onIR(p)).sort((a, b) => (healthy(b) ? 1 : 0) - (healthy(a) ? 1 : 0) || ovrNow(b) - ovrNow(a));
// Moves the man to a starting spot. Says why when nothing can change.
function thTake(pos, i, id) {
  const row = depthChart()[pos]; if (!row?.[i]) return; const before = JSON.stringify(row.map(x => x.p.id)), e = takeSpot(pos, i, +id); if (e) return nope(e);
  if (JSON.stringify(depthChart()[pos].map(x => x.p.id)) === before) toast('He cannot play that spot. Open him to change his side.');
  UI.dc = null; redo();
}
// A picked player and a second one: whoever of the two has a starting spot gives it to the other.
function thSwap(pos, a, b) {
  const row = depthChart()[pos], i = row.findIndex(x => x.p.id === a), j = row.findIndex(x => x.p.id === b);
  if (j >= 0) return thTake(pos, j, a); if (i >= 0) return thTake(pos, i, b);
  UI.dc = null; toast('Move one of them into a starting spot.'); redraw();
}
function thMove(pos, id, d) {
  const row = depthChart()[pos], i = row.findIndex(x => x.p.id === id), bench = thBench(pos, row.map(x => x.p.id));
  if (i < 0) return d < 0 ? thTake(pos, row.length - 1, id) : undefined;
  if (d < 0) return i > 0 ? thTake(pos, i - 1, id) : undefined;
  if (i < row.length - 1) return thTake(pos, i + 1, id);
  const next = bench.find(healthy); return next ? thTake(pos, i, next.id) : nope('There is nobody healthy behind him.');
}
function thRow(pos, p, lab, up, down, c, i) {
  const sel = UI.dc?.id === p.id, v = i === undefined || pos === 'K' ? null : schemeFit(p, schemeOf(c, pos)) + seatSay(p, i);
  return `<div class="thr ${sel ? 'sel' : ''} ${i === undefined ? 'bk' : ''}" draggable="true" data-dc="${pos}|${p.id}"><em>${lab}</em><button class="thwho" data-a="dcpick|${pos}|${p.id}" aria-pressed="${sel}">${face(p)}<span><b>${esc(space().port ? p.ln : nm(p))}</b><small>Age ${p.age}${p.inj ? `, <i class="badc">${esc(outT(p))}</i>` : p.res ? ', reserve' : ''}${v === null ? '' : `, ${wordT(fitW(v))}`}</small></span></button>${ovrHP(p)}${bar(p.cond, 100, p.cond < 60 ? 'b' : 'g')}<span class="tharr"><button data-a="dcup|${pos}|${p.id}" aria-label="Move ${esc(p.ln)} up" ${up ? '' : 'disabled'}>▲</button><button data-a="dcdn|${pos}|${p.id}" aria-label="Move ${esc(p.ln)} down" ${down ? '' : 'disabled'}>▼</button><button data-a="p|${p.id}" aria-label="Open ${esc(p.ln)}">›</button></span></div>`;
}
function thDepth(w, h) {
  const side = UI.sub.ro === 'Defense' ? 'Defense' : 'Offense', d = depthChart(), c = coach(), ups = callUps(true), list = side === 'Offense' ? OFF_POS : [...DEF_POS, 'K'];
  UI.list = list.flatMap(k => d[k]).map(x => x.p).filter(p => !p.rand).map(p => p.id);
  const group = pos => { const ids = d[pos].map(x => x.p.id), bench = thBench(pos, ids), spare = bench.some(healthy);
    return `<section class="thg"><h2><b class="ps" style="background:${POS_COL[pos]}">${pos}</b>${TH_NAMES[pos] || pos}</h2>`
      + d[pos].map(x => x.p.rand ? `<div class="thr empty" data-dc="${pos}|0|${x.i}"><em>${x.lab}</em><span class="dim">Nobody healthy. A fill-in plays</span></div>` : thRow(pos, x.p, x.lab, x.i > 0, x.i < d[pos].length - 1 || spare, c, x.i)).join('')
      + bench.map(p => thRow(pos, p, healthy(p) ? 'Backup' : 'Out', healthy(p), false, c)).join('') + '</section>'; };
  const call = ups.length ? `<div class="thcall"><b>Ready to step in</b>${ups.slice(0, 4).map(u => `<div><span>${esc(nm(u.in))} ${ovrT(u.in)} for ${esc(nm(u.out))}</span>${btn(`callup|${u.out.id}|${u.in.id}`, 'Swap', 'sm')}</div>`).join('')}</div>` : '';
  return `<div class="thbar"><div class="tabs">${['Offense', 'Defense'].map(n => btn('sub|ro|' + n, n, n === side ? 'on' : '')).join('')}</div>${btn('bestup', 'Set the best lineup', 'sm')}</div>` + scroller('th' + side, h - 5, `${call}<div class="thgrid">${list.map(group).join('')}</div>`);
}
Object.assign(ACT, {
  dcpick(pos, id) { const a = UI.dc; if (a && a.pos === pos && a.id !== +id) return thSwap(pos, a.id, +id); UI.dc = a?.id === +id ? null : { pos, id: +id }; redraw(); },
  dcup(pos, id) { thMove(pos, +id, -1); }, dcdn(pos, id) { thMove(pos, +id, 1); },
});
if (typeof document !== 'undefined' && document.addEventListener) {
  const at = e => e.target.closest?.('[data-dc]');
  document.addEventListener('dragstart', e => { const r = at(e); if (!r) return; const [pos, id] = r.dataset.dc.split('|'); UI.dc = { pos, id: +id }; e.dataTransfer?.setData('text/plain', r.dataset.dc); });
  document.addEventListener('dragover', e => { const r = at(e); if (r && UI.dc && r.dataset.dc.split('|')[0] === UI.dc.pos) e.preventDefault(); });
  document.addEventListener('drop', e => { const r = at(e), a = UI.dc; if (!r || !a) return; const [pos, id, slot] = r.dataset.dc.split('|'); if (pos !== a.pos) return; e.preventDefault(); if (+id) { if (+id !== a.id) thSwap(pos, a.id, +id); } else thTake(pos, +slot, a.id); });
}

// ---- the Team page ----
function thPage() {
  let now = rosNow(); const ro = UI.sub.ro; if (now === 'Players' && (ro === 'Reserve' || ro === 'IR')) now = 'Reserve'; if (now === 'Lineup') now = 'Players';
  const r = roster(me()), res = r.filter(p => p.res && !onIR(p)), x = prob(), sick = r.filter(p => p.inj && !p.inj.play).length, up = callUps().length, dot = k => (k === 'Health' && sick) || (k === 'Players' && up) || (k === 'Reserve' && irReady(me()).length) ? ' <i class="dotr"></i>' : '';
  return page({ t: ROS[now].t, sub: now === 'Reserve' ? `${benchN(me())} of ${MAX_RESERVE} reserves${irNote(me())}` : ROS[now].s || '', l: capChip(), r: chip(`${Math.round(morale())}% ${moodFace(morale())}`), foot: [homeB(), ...TH_TABS.map(([k, n]) => btn('ros|' + k, n + dot(k), k === now ? 'on' : '')), ...advOff()], body(w, h, port) {
    const note = x ? `<div class="note">${x}</div>` : ''; if (x) h -= 4;
    if (now === 'Carries') return note + carriesPage(h);
    if (now === 'Schemes') return note + scroller('thsch', h, `<div class="cl clf"><div class="clschemes two">${clOwnScheme(1)}${clOwnScheme(0)}</div><div class="cltwo">${clCoord('oc')}${clCoord('dc')}</div></div>`);
    if (now === 'Health') return note + medicalPage(w, h);
    if (now === 'Needs') return note + needsView(w, h, port);
    if (now === 'Growth') return note + growthPage(w, h, port);
    if (now === 'Cap') return note + capPage(r, w, h, port);
    if (now === 'Reserve') { const tab = ro === 'IR' ? 'IR' : 'Reserve', bar3 = `<div class="tabs wide">${btn('sub|ro|Reserve', `Reserve (${res.length})`, tab === 'Reserve' ? 'on' : '')}${btn('sub|ro|IR', `Injured reserve (${irN(me())})`, tab === 'IR' ? 'on' : '')}${L.realRoster ? btn('nflsnapshot|ir', 'Unavailable players') : ''}</div>`;
      if (tab === 'IR') return note + bar3 + irPage(w, h); UI.list = res.map(p => p.id); return note + bar3 + (res.length ? reserveRows(res, h - 3) : '<p class="none">Nobody on reserve.</p>'); }
    return note + thDepth(w, h);
  } });
}
{ const old = V.roster; V.roster = function () { if (!thTeam()) return old(); if (rosNow() === 'Mentors') { UI.view = 'foment'; return V.foment(); } return thPage(); }; }

// ---- the Scouting page ----
FO.c.s = [FO.c.s[0], ['Draft', [['picks', 'Past picks']]]]; FO.c.d = 'Contracts and picks';
FO.s = { n: 'Scouting', d: 'Scouts, draft board, mentors', v: 'scouting', s: [
  ['', [['scouts', 'Scouting desk'], ['mentors', 'Mentors']]],
  ['The draft', [['pros', 'Draft board'], ['class', 'This class'], ['mock', 'Mock draft']]],
  ['The team', [['report', 'Team report']]]] };
FO_GO.mentors = () => ACT.view('foment'); FO_GO.report = () => ACT.c302team();
V.scouting = () => { UI.view = 'draft'; UI.sub.dv = foDrafting() ? '' : 'scouts'; return V.draft(); };
{ const old = foPage; foPage = function (o) { if (o.tab === 'c' && ['scouts', 'pros', 'class', 'mock'].includes(o.sec)) o = { ...o, tab: 's', up: o.sec === 'scouts' || foDrafting() ? 'view|home' : 'view|scouting' }; const h = old(o); return o.tab === 's' ? h.replace(/(<div class="foswaps"[^>]*>)[\s\S]*?<\/div>/, '$1</div>') : h.replace(/<button class="foswap [^>]*data-a="view\|scouting">[\s\S]*?<\/button>/, ''); }; } // Scouting has its own place in the menu, so it is not one of the swap buttons
V.foment = () => {
  const r = roster(me()), kids = r.filter(canLearn).sort((a, b) => b.pot - a.pot), teach = r.filter(canTeach).sort((a, b) => raw(b) - raw(a)), paired = kids.filter(mentorOf).length; UI.list = [...kids, ...teach].map(p => p.id);
  const kid = p => { const m = mentorOf(p), can = teach.some(x => pairs(x, p)); return foRow(p, { a: can ? 'ment|' + p.id : 'p|' + p.id, note: m ? `Learns from ${esc(full(m))}. Works on ${ATTR[topSkill(m)].toLowerCase()}` : can ? 'No mentor yet. Press to pick one' : 'Nobody can teach him', val: m ? '+' + Math.round(teachRate(m, p) * 100) + '%' : '–', sub: m ? 'faster' : '', tag: m ? '' : can ? 'Pick one' : '' }); };
  const vet = m => { const k = pupilOf(m); return foRow(m, { note: k ? `Teaches ${esc(full(k))}` : 'Free to teach', val: ATTR[topSkill(m)], sub: 'best skill' }); };
  return foPage({ tab: 's', sec: 'mentors', up: 'view|scouting', t: 'Mentors', sub: 'A veteran helps a young player grow faster', foot: advOff(), body: foFacts([['Pairs', paired || 'None', 'Teacher and student', '', paired ? 'good' : ''], ['Without a mentor', kids.length - paired, 'Young players'], ['Teachers', teach.length, '30 or older']])
    + `<div class="fotwo">${foBox('Young players', kids.length ? foList(kids.map(kid), 1) : foNone('You have no rookies, and no reserves under 25.'))}${foBox('Veterans', teach.length ? foList(teach.map(vet), 1) : foNone('Nobody is 30 or older.'))}</div>` });
};
{ const old = ACT.mentors; ACT.mentors = function () { if (!thTeam()) return old(); closeModal(); ACT.view('foment'); }; }

// What each scout does with his week.
const SC_FOCUS = { '': ['Film', 'Shows two more skills'], pro: ['Pro day', 'Narrows his range fastest. Shows speed and strength, no new skills'], med: ['Medical', 'Shows durability. His range narrows slowly'] };
CHG.scfocus = (v, i) => { L.scs[+i].f = v; save(); redraw(); };

// ---- online leagues: three scouts of your own ----
// T(tid).scw is what each is asked to do, T(tid).sf[id] = [film weeks, pro day, medical] what has come back. Only the team that sent them sees it.
const olSeen = p => (L.online && p.tid === -2 && T(me())?.sf?.[p.id]) || null;
const olKnows = (p, k) => { const x = olSeen(p); return !!x && (!!(x[1] && PHYS[k]) || (k !== 'pnt' && scoutOrder(p).slice(0, ((p.sc || 0) + x[0]) * 2).includes(k))); };
function olRange(p) { const x = olSeen(p), was = p.fog; p.fog = was * .55 ** x[0] * (x[1] ? .42 : 1) * (x[2] ? .75 : 1); try { return gradeRange(p); } finally { p.fog = was; } }
{ const old = scoutWeek; scoutWeek = function () {
  old(); if (!L.online) return;
  for (const t of L.teams) for (const s of t.scw || []) {
    const p = s && s.p && P(s.p); if (!p || p.tid !== -2 || t.kn?.[p.id]) continue; const x = (t.sf ||= {})[p.id] ||= [0, 0, 0];
    if (s.f === 'pro' && !x[1]) x[1] = 1; else if (s.f === 'med' && !x[2]) x[2] = 1; else x[0]++;
    if (x[0] && x[1] && x[2]) (t.kn ||= {})[p.id] = 1; // film, workout and medical make a full file
  }
}; }
function olScouts() {
  const t = T(OL.tid), rk = lgRank(), fav = omFav.get(), a = prospects().sort((x, y) => (fav.includes(y.id) ? 1 : 0) - (fav.includes(x.id) ? 1 : 0) || rk[x.id] - rk[y.id]).slice(0, 80);
  if (!a.length) return '';
  const card = i => { const s = t.scw?.[i] || { p: 0, f: "" }, p = s.p && P(s.p), on = p && p.tid === -2 ? p : null, x = on && t.sf?.[on.id], done = on && t.kn?.[on.id], list = on && !a.includes(on) ? [on, ...a] : a;
    return `<section class="${on ? 'scon' : ''}"><div class="scwho"><b>Scout ${i + 1}</b></div><label class="scfocus"><span>Looks at</span><select data-c="omscp|${i}"><option value="0">Nobody</option>${list.map(q => `<option value="${q.id}" ${q === on ? 'selected' : ''}>${esc(q.pos + ' ' + full(q))}</option>`).join('')}</select></label><label class="scfocus"><span>Work</span><select data-c="omscf|${i}">${Object.entries(SC_FOCUS).map(([k, [n]]) => `<option value="${k}" ${s.f === k ? 'selected' : ''}>${n}</option>`).join('')}</select><small>${SC_FOCUS[s.f][1]}</small></label>${on ? `<p class="scfile">${done ? 'Full file. ' : ''}${ogReach(on)}.${done || x?.[2] ? ` Durability: ${durW(on).toLowerCase()}.` : ''}${done ? '' : ` Film ${x?.[0] ? 'done' : 'missing'}, workout ${x?.[1] ? 'done' : 'missing'}, medical ${x?.[2] ? 'done' : 'missing'}.`}</p>` : ''}</section>`; };
  return foBox('Your scouts', `<div class="foscouts">${[0, 1, 2].map(card).join('')}</div>${foNote('Each scout files a report after every week of the season.')}`);
}
const omScoutSet = (i, p, f) => omDo('Sending your scout…', { t: 'scout', i: +i, p: +p, f }, p ? 'Scout sent.' : 'Scout called back.').finally(() => OL.open() && olDraw());
CHG.omscp = (v, i) => omScoutSet(i, v, T(OL.tid).scw?.[i]?.f || '');
CHG.omscf = (v, i) => omScoutSet(i, T(OL.tid).scw?.[i]?.p || 0, v);
