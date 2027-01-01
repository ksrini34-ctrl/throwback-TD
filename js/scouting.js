// Scouting in an NFL franchise: sending scouts to a prospect, what they bring back, and your round against the league's.
// The rules for one report are in care.js (scoutWeek), the frame of the pages in officelook.js. This file loads after both.

// ---- your board against the league's ----
// Our number is the place he would have on the league's list if the league knew what our scouts know.
const scOurs = p => ((p.pot + p.bias * p.fog * .35) * .6 + (newPrices() ? raw(p) : stars(p)) * .4) * (.75 + posW(p) * .25) - (p.pos === 'K' ? 1 : 0);
function scBoard() {
  const r = lgRank(), ps = prospects().sort((a, b) => (r[a.id] || 999) - (r[b.id] || 999)), v = ps.map(lgVal).sort((a, b) => b - a), lg = {}, me = {};
  ps.forEach((p, i) => { lg[p.id] = i + 1; const o = scOurs(p); let n = 0; while (n < v.length && v[n] > o + 1e-9) n++; me[p.id] = Math.max(1, n + (o < lgVal(p) - 1e-9 ? 0 : 1)); });
  return { me, lg, off: L.draft?.i || 0 };
}
const scKnown = p => p.fog < .5, scRd = n => n > 96 ? 4 : Math.ceil(n / 32), scRdW = r => r > 3 ? 'Undrafted' : 'Round ' + r;
const scMine = (p, B) => scRd(B.me[p.id] + B.off), scLeague = (p, B) => scRd(B.lg[p.id] + B.off);
// Better than the league thinks, or worse. Only once your scouts know enough to say so.
function scSay(p, B) {
  if (!scKnown(p) || p.pos === 'K') return ''; const m = B.me[p.id], l = B.lg[p.id], d = l - m;
  return d >= 12 && m + B.off <= 96 ? 'Sleeper' : d <= -12 && l + B.off <= 80 ? 'Overrated' : '';
}
const scTag = (p, B, need = []) => { const s = scSay(p, B); return { tag: s || (p.fav ? 'Starred' : need.includes(p.pos) ? 'Need' : ''), tagc: s === 'Overrated' ? 'fored' : s || p.fav ? '' : 'foquiet' }; };
const scBand = p => gradeShown(p).map(v => ovrOf(v));

// ---- who looks at whom ----
const scSent = p => L.scs.findIndex(s => scoutOn(s) === p), scWorks = () => L.phase === 'pre' || L.phase === 'reg';
ACT.scsend = (i, id) => {
  const s = L.scs[+i], p = P(id); if (!s || !p || p.tid !== -2) return; const off = scoutOn(s) === p; s.at = off ? 'Best' : '#' + p.id; save(); render();
  if (!$('#modal').hidden || UI.scOpen) ACT.foscout(p.id); toast(off ? `${s.fn} ${s.ln} goes back to the best prospects.` : `${s.fn} ${s.ln} watches ${full(p)} until the report is complete.`);
};
ACT.scback = i => { L.scs[+i].at = 'Best'; redo(); };
ACT.scvisit = id => { const p = P(id); if (!p || p.tid !== -2) return; const a = scBand(p); if (!scoutPlayer(p)) return nope(p.fog < .15 ? 'You already know everything about him.' : 'You have no private visits left.'); L.reps = [{ w: 0, p: p.id, s: '', a, b: scBand(p) }, ...(L.reps || [])].slice(0, 30); save(); render(); ACT.foscout(id); toast(`${full(p)} came to see you. You know everything about him now.`); };
ACT.scfav = id => { const p = P(id); if (!p) return; p.fav = p.fav ? 0 : 1; save(); render(); ACT.foscout(id); };
ACT.scflip = d => { const a = UI.list.filter(id => P(id)?.tid === -2), i = a.indexOf(UI.scid); if (a.length > 1) ACT.foscout(a[(i + +d + a.length) % a.length]); };

// ---- what a report says ----
const scLevel = v => v >= 8 ? ['Elite', 'good'] : v >= 6.4 ? ['Strong', 'good'] : v >= 4.6 ? ['Fine', ''] : v >= 3.4 ? ['Weak', 'badc'] : ['Poor', 'badc'];
const scSkill = (p, k) => { const [w] = scLevel(positionLevel(p, k)), n = ATTR[k].toLowerCase(); return { Elite: `elite ${n}`, Strong: `strong ${n}`, Fine: `average ${n}`, Weak: `weak ${n}`, Poor: `poor ${n}` }[w]; };
function scLine(r, p) {
  if (!r.w) return 'He came for a private visit. Nothing about him is a secret now.'; const ks = (r.k || []).filter(k => p.att[k] !== undefined); if (r.f === 'med') return `Medical check: ${durW(p).toLowerCase()}.`; if (r.f === 'pro' && !ks.length) return 'Worked him out in person.'; if (!ks.length) return `${readW(p) === 'Sure' ? 'We know him well' : 'A closer look at the same skills'}.`;
  return foCaps(ks.map(k => scSkill(p, k)).join(', ')) + '.';
}
const scMove = r => { if (!r.a || !r.b) return ''; const t = x => x[0] === x[1] ? x[0] : `${x[0]} to ${x[1]}`, d = r.b[0] + r.b[1] - r.a[0] - r.a[1]; return `<span class="scmove"><small>${t(r.a)}</small><b class="${d > 2 ? 'good' : d < -2 ? 'badc' : ''}">${t(r.b)}</b></span>`; };
const scReports = n => (L.reps || []).filter(r => P(r.p)?.tid === -2).slice(0, n);
const scReport = r => { const p = P(r.p); return `<button class="screp" data-a="foscout|${p.id}">${face(p)}<span class="fon"><small>${r.w ? `${esc(r.s)}, week ${r.w}` : 'Private visit'}</small><b>${foChip(p.pos, foSpot(p))} ${esc(full(p))}</b><span>${esc(scLine(r, p))}</span></span>${scMove(r)}</button>`; };
const scList = n => { const a = scReports(n); return a.length ? `<div class="screps">${a.map(scReport).join('')}</div>` : ''; };

// ---- one prospect ----
// The scale: what your scouts think he can reach, and where the league has him once you know enough to compare.
function scScale(p) {
  const [a, b] = scBand(p), lo = 55, hi = 99, x = v => clamp((v - lo) / (hi - lo) * 100, 0, 100), lg = ovrOf(clamp(lgPot(p), .5, 5));
  return `<div class="scscale" role="img" aria-label="Could become ${gradeT(p)}"><div class="sctrack"><i style="left:${x(a)}%;width:${Math.max(2.5, x(b) - x(a))}%"></i>${scKnown(p) ? `<u style="left:${x(lg)}%"></u>` : ''}</div><div class="scticks">${[60, 70, 80, 90].map(v => `<small style="left:${x(v)}%">${v}</small>`).join('')}</div>${foNote(scKnown(p) ? 'The bar is what we think he can become. The line is where the league sees him.' : 'The bar is what he could become. It gets shorter with every report.')}</div>`;
}
ACT.foscout = id => {
  const p = P(id); if (!p) return; if (p.tid !== -2 || !L.scs) return ACT.p(id); UI.scid = p.id; UI.from = null;
  const B = scBoard(), say = scSay(p, B), c = college(p), d = p.cb ? drill(p) : {}, k = onClock(), off = L.phase === 'off', draft = off && L.stage === 'draft', udfa = off && L.stage === 'udfa', known = p.fog < .15, many = UI.list.length > 1 && UI.list.includes(p.id);
  const skills = Object.keys(WEIGHT[p.pos]).filter(x => x !== 'pnt').sort((x, y) => knowsAtt(p, y) - knowsAtt(p, x) || positionLevel(p, y) - positionLevel(p, x)).map(x => { if (!knowsAtt(p, x)) return `<div class="scno"><span>${ATTR[x]}</span>${foMeter(0, 10)}<b>?</b></div>`; const v = positionLevel(p, x), [w, cl] = scLevel(v); return `<div><span>${ATTR[x]}</span>${foMeter(v, 10, cl)}<b class="${cl}">${w}</b></div>`; }).join('');
  const send = scWorks() && !known ? `<h3>Send a scout</h3><div class="scsend">${L.scs.map((s, i) => { const on = scoutOn(s), here = on === p, best = SCOUT_SP[s.sp].includes(p.pos); return `<button class="${here ? 'foon' : ''}" aria-pressed="${here}" data-a="scsend|${i}|${p.id}"><b>${esc(s.fn[0])}. ${esc(s.ln)}</b><small>${here ? 'On his way. Press to call him back' : on ? `Now on ${esc(nm(on))}` : best ? 'Knows his position best' : 'Free'}</small></button>`; }).join('')}</div>` : '';
  const verdict = say === 'Sleeper' ? `Our scouts like him more than the league does. ${scLeague(p, B) > scMine(p, B) ? scLeague(p, B) > 3 ? 'The league may not draft him at all.' : `He should last until ${scRdW(scLeague(p, B)).toLowerCase()}.` : `We would take him ${B.lg[p.id] - B.me[p.id]} places higher.`}` : say === 'Overrated' ? 'The league likes him more than we do. Let somebody else take him.' : '';
  foDlg(`<div class="fodh schead" style="--tc:${POS_COL[p.pos]}">${face(p)}<div><small>${POS_NAME[p.pos]}, age ${p.age}, ${esc(c.n)}</small><h2>${esc(full(p))}</h2>${ovrH(...scRange(p))}${say ? ` <u class="fotag ${say === 'Overrated' ? 'fored' : ''}">${say}</u>` : ''}</div>${many ? `<div class="scflip"><button class="ar" data-a="scflip|-1" aria-label="Previous prospect">${icon('left', 20)}</button><button class="ar" data-a="scflip|1" aria-label="Next prospect">${icon('right', 20)}</button></div>` : ''}</div>
    ${foFacts([['We say', scKnown(p) ? scRdW(scMine(p, B)) : 'Not sure yet', scKnown(p) ? readW(p) === 'Sure' ? 'We know him well' : 'A good idea of him' : p.sc ? 'One more look would help' : 'Nobody has seen him yet', '', say === 'Sleeper' ? 'good' : say === 'Overrated' ? 'badc' : ''], ['The league says', scRdW(scLeague(p, B)), `Number ${B.lg[p.id] + B.off} on their list`], ['Can help', readyW(p) || 'Unknown', readyW(p) ? 'When he is ready to start' : 'Needs a report'], known || p.med ? ['Body', durW(p), 'From the medical check'] : null])}
    ${foNote(`His file: film ${p.sc ? 'done' : 'missing'}, workout ${p.cb ? 'done' : 'missing'}, medical ${p.med || known ? 'done' : 'missing'}. All three tell you nearly everything.`)}${verdict ? `<blockquote>${verdict}</blockquote>` : ''}${scScale(p)}<div class="sccols"><div><h3>Skills</h3><div class="scskills">${skills}</div></div><div><h3>On paper</h3><p>${c.line}${c.small ? ', at a small school' : ''}.</p><p>${sizeOf(p)}</p>${d.forty || d.bench || d.kick ? `<p>${[d.forty ? `${d.forty.toFixed(2)} in the 40` : '', d.shuttle ? `${d.shuttle.toFixed(2)} in the shuttle` : '', d.bench ? `${d.bench} on the bench press` : '', d.kick ? `kicks from ${d.kick}` : ''].filter(Boolean).join(', ')}.</p>` : foNote('Combine numbers come after the season.')}</div></div>${send}`,
    [btn('close', 'Back'), btn('p|' + p.id, 'Full page'), btn('scfav|' + p.id, p.fav ? 'Unstar' : 'Star', p.fav ? 'on' : ''), !known && L.scout > 0 && !udfa ? btn('scvisit|' + p.id, `Private visit (${L.scout})`, draft && k?.own === me() ? '' : 'go') : '', draft && k?.own === me() ? btn('pick|' + p.id, 'Draft him', 'go') : '', udfa ? btn('udfa|' + p.id, `Call him (${Math.round(udfaOdds(p) * 100)}% yes)`, 'go') : '']);
};
const scRange = p => { const g = gradeShown(p); return [g[1], g[0]]; };

// ---- the scouting page ----
function scCombine() {
  const a = prospects().filter(p => p.cb); if (!a.length) return ''; const by = (k, up) => a.filter(p => drill(p)[k]).sort((x, y) => (drill(x)[k] - drill(y)[k]) * (up ? -1 : 1)).slice(0, 3);
  const box = (n, k, up, f) => `<div><h3>${n}</h3>${by(k, up).map(p => `<button class="fores" data-a="foscout|${p.id}">${foChip(p.pos, foSpot(p))}<span class="fon"><b>${esc(full(p))}</b></span><strong>${f(drill(p)[k])}</strong></button>`).join('')}</div>`;
  return foBox('Best at the combine', `<div class="sccomb">${box('Fastest', 'forty', 0, v => v.toFixed(2))}${box('Quickest', 'shuttle', 0, v => v.toFixed(2))}${box('Strongest', 'bench', 1, v => v)}</div>`);
}
// Prospects at positions you need, near one of your picks, that nobody has looked at closely.
function scIdeas(B, n) {
  const need = needsOf(me()), t = L.teams.map(x => x).sort((x, y) => winPct(x) - winPct(y)).findIndex(x => x.id === me()), mine = L.picks.filter(k => k.own === me() && k.y === L.year + 1).map(k => (k.r - 1) * 32 + (k.o === me() ? t + 1 : 16)), near = p => Math.min(...(mine.length ? mine : [48]).map(x => Math.abs(B.lg[p.id] - x)));
  return prospects().filter(p => !scKnown(p) && p.pos !== 'K' && scSent(p) < 0).sort((x, y) => near(x) - (need.includes(x.pos) ? 25 : 0) - near(y) + (need.includes(y.pos) ? 25 : 0)).slice(0, n);
}
const scRow = (p, B, need, o = {}) => foRow(p, { a: 'foscout|' + p.id, note: `${esc(college(p).n)}, age ${p.age}`, ...scTag(p, B, need), val: scRdW(scLeague(p, B)).replace('Round', 'Rd').replace('Undrafted', 'UDFA'), sub: scKnown(p) ? `We say ${scRdW(scMine(p, B)).replace('Round', 'Rd').replace('Undrafted', 'UDFA')}` : p.sc ? 'Seen' : 'Not seen yet', ...o });
foScouts = function () {
  const B = scBoard(), ps = prospects(), need = needsOf(me()), open = L.phase === 'off' && L.stage === 'coach', works = scWorks(), by = s => ps.filter(p => scSay(p, B) === s).sort((x, y) => B[s === 'Sleeper' ? 'me' : 'lg'][x.id] - B[s === 'Sleeper' ? 'me' : 'lg'][y.id]), up = by('Sleeper'), dn = by('Overrated'), ideas = scIdeas(B, 6), reps = scReports(8), opts = ['Best', 'Late', 'Starred', ...POS]; UI.list = [...new Set([...reps.map(r => r.p), ...up.slice(0, 6).map(p => p.id), ...dn.slice(0, 6).map(p => p.id), ...ideas.map(p => p.id)])];
  const card = (s, i) => { const on = scoutOn(s); return `<section class="${on ? 'scon' : ''}"><div class="scwho"><b>${esc(s.fn)} ${esc(s.ln)}</b><small>Knows ${s.sp.toLowerCase()} best</small></div>${foMeter(s.sk, 10)}${on ? `<button class="sctarget" data-a="foscout|${on.id}">${face(on)}<span class="fon"><small>Watching</small><b>${esc(full(on))}</b><small>${on.pos}, ${readW(on) === 'A guess' ? 'no report yet' : readW(on).toLowerCase() + ' read so far'}</small></span></button>${foBtn('scback|' + i, 'Call him back')}` : works ? `<label><span>Looks at</span><select data-c="scat|${i}">${opts.map(o => `<option value="${o}" ${s.at === o ? 'selected' : ''}>${{ Best: 'The best left', Late: 'Hidden talent', Starred: 'My starred players' }[o] || POS_NAME[o]}</option>`).join('')}</select></label>` : ''}${works || on ? `<label class="scfocus"><span>Work</span><select data-c="scfocus|${i}">${Object.entries(SC_FOCUS).map(([k, [n]]) => `<option value="${k}" ${(s.f || '') === k ? 'selected' : ''}>${n}</option>`).join('')}</select><small>${SC_FOCUS[s.f || ''][1]}</small></label>` : ''}${open ? foBtn('repsc|' + i, 'Replace him') : ''}</section>`; };
  return foFacts([['Know well', ps.filter(p => p.fog < .35).length, 'Prospects you can judge'], ['Sleepers', up.length || 'None yet', 'Better than the league thinks', '', up.length ? 'good' : ''], ['Private visits', L.scout, 'Each one tells you everything'], ['You need', need.slice(0, 3).join(', ') || 'Nobody', 'Weakest positions', 'fogo|needs']])
    + foBox('Your scouts', `<div class="foscouts">${L.scs.map(card).join('')}</div>${works ? foNote('Each scout files a report after every week. To send one to a certain player, open the player and press the scout.') : ''}`, foBtn('fogo|pros', 'Choose a prospect'))
    + foBox('Latest reports', scList(8) || foNone(L.phase === 'pre' || L.week < 2 ? 'The first reports come in after week 1.' : 'No reports yet.'))
    + (up.length || dn.length ? `<div class="fotwo">${foBox('Sleepers', up.length ? foList(up.slice(0, 6).map(p => scRow(p, B, need)), 1) : foNone('None found yet.'))}${foBox('Overrated', dn.length ? foList(dn.slice(0, 6).map(p => scRow(p, B, need)), 1) : foNone('None found yet.'))}</div>` : '')
    + scCombine() + (ideas.length ? foBox('Worth a look', foList(ideas.map(p => scRow(p, B, need))) + foNote('Near your picks, first at the positions you need, and still a question mark.')) : '');
};
DSORT.gap = ['Sleepers first', (a, b) => { const B = DSORT.gap.B ||= scBoard(), v = p => scKnown(p) ? B.lg[p.id] - B.me[p.id] : -500; return v(b) - v(a); }];
{ const old = V.draft; V.draft = (...a) => { DSORT.gap.B = 0; return old(...a); }; }

// A scout who is sure about a surprise says so in the news, one a week at most.
{ const old = scoutWeek; scoutWeek = function () {
  old(); if (L.online || !v2Franchise() || L.college) return; const B = scBoard(), now = (L.reps || []).filter(r => r.w === L.week).map(r => [r, P(r.p)]).filter(([, p]) => p && !p.sl && scSay(p, B)); if (!now.length) return;
  const [r, p] = now[0], up = scSay(p, B) === 'Sleeper', m = scRdW(scMine(p, B)).toLowerCase(), l = scRdW(scLeague(p, B)).toLowerCase(); p.sl = 1;
  news(`Your scout ${r.s} on ${full(p)} (${spotOf(p)}): ${up ? 'better than' : 'not as good as'} the league thinks. ${m === l ? `We have him ${Math.abs(B.lg[p.id] - B.me[p.id])} places ${up ? 'higher' : 'lower'}.` : `We say ${m}, the league says ${l}.`}`, { p: p.id });
}; }
