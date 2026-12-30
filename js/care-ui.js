// Screens for injuries, mentors and scouts.
const reserveTabs = cur => tabs('rsv', ['Reserve', 'Medical', 'Mentors'], cur);
function medicalPage(w, h) {
  const r = roster(me()), hurt = r.filter(p => p.inj && !onIR(p)).sort((a, b) => a.inj.w - b.inj.w), off = r.filter(onIR), risk = r.filter(p => !p.inj && !p.res && (injRisk(p) >= 1.6 || p.lag || p.rest)).sort((a, b) => injRisk(b) - injRisk(a)), lost = r.filter(p => (p.hi || []).some(x => x[0] === L.year)).length;
  UI.list = [...hurt, ...risk].map(p => p.id);
  const row = p => { const j = p.inj, x = injOf(p), ok = x?.[5] && j.w <= Math.max(2, Math.ceil(j.t / 2)); return `<div class="med">${pcard(p, { foot: j.play ? '<i class="flag">Plays hurt</i>' : `Out ${j.w}w` })}<div class="grow"><b>${esc(full(p))}</b><p>${j.n[0].toUpperCase() + j.n.slice(1)}, ${wks(j.w)} left${j.t > j.w ? ` of ${j.t}` : ''}. ${REHAB[j.r ?? 1][1]}.</p>${bar(Math.max(0, (j.t || j.w) - j.w), j.t || j.w, 'g')}<div class="row nw">${REHAB.map((z, i) => btn(`rehab|${p.id}|${i}`, z[0], 'sm' + ((j.r ?? 1) === i ? ' on' : ''))).join('')}${ok ? btn(`hurt|${p.id}`, j.play ? 'Sit him' : 'Play hurt', 'sm' + (j.play ? ' on' : '')) : ''}${irNo(p) ? '' : btn('ir|' + p.id, 'Put on IR', 'sm')}</div></div></div>`; };
  return scroller('med', h, `<div class="two">${weekPanel()}${hurt.length ? hurt.map(p => `<section class="pn"><div class="in">${row(p)}</div></section>`).join('') : pn('Injuries', `<p class="dim">${off.length ? 'Nobody else is hurt.' : 'Everyone is healthy.'}</p>`)}${off.length ? pn('Injured reserve', off.map(p => `<div class="row nw"><button class="tl" data-a="p|${p.id}"><em class="w3">${p.spot || p.pos}</em><span>${esc(nm(p))}</span><em class="w2">${irYear(p) ? 'Out for the year' : p.irg > 0 ? plural(p.irg, 'game') + ' to go' : p.inj ? `Out ${p.inj.w}w` : 'Healthy'}</em></button>${irBtns(p).join('')}</div>`).join('')) : ''}${pn('Watch list', risk.length ? risk.slice(0, 8).map(p => `<div class="row nw"><button class="tl" data-a="p|${p.id}"><em class="w3">${p.spot || p.pos}</em><span>${esc(nm(p))}</span><em class="w2">${p.lag ? `Slowed, ${p.lag}w` : `${riskW(p)} risk`}, ${Math.round(p.cond)}%</em></button>${restBtn(p)}</div>`).join('') + '<p class="dim">Tired and sore players get hurt more. A week off brings back a lot of energy.</p>' : `<p class="dim">Nobody stands out. ${lost ? `${lost} of your players have been hurt this year.` : 'Tired and sore players show up here.'}</p>`)}</div>`);
}
function mentorPage(w, h) {
  const r = roster(me()), old = r.filter(canTeach).sort((a, b) => raw(b) - raw(a)), kids = r.filter(canLearn).sort((a, b) => b.pot - a.pot); UI.list = [];
  const k = p => { const m = mentorOf(p); return `<div class="med">${pcard(p, { foot: p.exp ? `Age ${p.age}` : 'Rookie' })}<div class="grow"><b>${esc(full(p))}</b><p>${m ? `Learns from ${esc(full(m))} (${m.pos}, ${m.age}). Grows ${Math.round(teachRate(m, p) * 100)}% faster and works on ${ATTR[topSkill(m)].toLowerCase()}.` : old.some(m => pairs(m, p)) ? 'No mentor yet.' : 'Nobody on his side of the ball is 30 or older.'}</p><div class="row nw">${old.some(m => pairs(m, p)) ? btn('ment|' + p.id, m ? 'Change' : 'Pick a mentor', 'sm') : ''}${m ? btn('unment|' + p.id, 'End it', 'sm') : ''}</div></div></div>`; };
  return scroller('men', h, `<div class="two">${kids.length ? kids.map(p => pn('', k(p))).join('') : pn('Mentors', '<p class="dim">You have no rookies, and no reserves under 25.</p>')}</div><p class="dim ctr">Players of 30 and up can teach a rookie, or a reserve under 25. The same position works best.</p>`);
}
function mentorPick(p) {
  const a = roster(me()).filter(m => pairs(m, p)).sort((x, y) => teachRate(y, p) - teachRate(x, p));
  modal(`<h2>Who should teach ${esc(full(p))}?</h2>${a.slice(0, 8).map(m => { const o = pupilOf(m); return `<button class="tl" data-a="setment|${m.id}|${p.id}"><em class="w3">${m.pos}</em><span>${esc(nm(m))}, ${m.age}${o ? `, teaches ${esc(o.ln)}` : ''}</span><em class="w2">+${Math.round(teachRate(m, p) * 100)}%, ${ATTR[topSkill(m)].toLowerCase()}</em></button>`; }).join('')}<div class="row end">${btn('close', 'Cancel')}</div>`);
}
// ---- scouting ----
function scoutsPage(w, h, port) {
  const opts = ['Best', 'Starred', ...POS], open = L.phase === 'off' && L.stage === 'coach';
  const one = (s, i) => pn(`${esc(s.fn[0])}. ${esc(s.ln)}`, `${ovrH(clamp((s.sk) / 2, .5, 5))}${line('Knows', s.sp)}<label>Looks at<select data-c="scat|${i}">${opts.map(o => `<option value="${o}" ${s.at === o ? 'selected' : ''}>${{ Best: 'The best left', Starred: 'My starred players' }[o] || o}</option>`).join('')}</select></label>${open ? btn('repsc|' + i, 'Replace', 'sm') : ''}`, 'sct');
  const rep = (L.reps || []).filter(r => P(r.p)?.tid === -2); return scroller('scts', h, `<div class="three">${L.scs.map(one).join('')}</div>${pn('Latest reports', rep.length ? rep.map(r => { const p = P(r.p); return `<button class="tl" data-a="p|${p.id}"><em class="w3">${spotOf(p)}</em><span>${esc(nm(p))}</span><em class="w2">${esc(r.s)}, ${readW(p).toLowerCase().replace('a guess', 'early')} read</em></button>`; }).join('') : '<p class="dim">Each scout files one report every week of the season. The combine follows, then your private visits.</p>')}`);
}
// The words a scout would use for what he has seen so far.
function scoutNote(p) {
  const ks = Object.keys(WEIGHT[p.pos]).filter(k => k !== 'pnt' && knowsAtt(p, k)), v = k => positionLevel(p,k), n = k => ATTR[k].toLowerCase(), up = ks.filter(k => v(k) >= 6).sort((a, b) => v(b) - v(a)).slice(0, 2), dn = ks.filter(k => v(k) < 4).sort((a, b) => v(a) - v(b)).slice(0, 2);
  return [up.length ? 'Likes: ' + up.map(n).join(', ') : '', dn.length ? 'Worries: ' + dn.map(n).join(', ') : ''].filter(Boolean).join('. ');
}
function prosLines(p) {
  const d = p.cb ? drill(p) : {}, r = projections()[p.id]; return line('Projected', r > 3 ? 'Undrafted' : `Rd ${r}, no. ${lgRank()[p.id]}`) + line('Our read', readW(p)) + (d.forty ? line('40 and shuttle', `${d.forty.toFixed(2)}, ${d.shuttle.toFixed(2)}`) : d.shuttle ? line('Shuttle', d.shuttle.toFixed(2)) : '') + (d.bench ? line('Bench press', d.bench) : '') + (d.kick ? line('Longest kick', d.kick) : '') + (p.vis || p.fog < .15 ? line('Durability', durW(p)) : '');
}
const DSORT = { board: ['Our board', (a, b) => boardVal(b) - boardVal(a)], up: ['Upside', (a, b) => gradeRange(b)[1] - gradeRange(a)[1] || boardVal(b) - boardVal(a)], fav: ['Starred', (a, b) => (b.fav || 0) - (a.fav || 0) || boardVal(b) - boardVal(a)], fast: ['Fastest', (a, b) => (a.cb && drill(a).forty || 9) - (b.cb && drill(b).forty || 9) || boardVal(b) - boardVal(a)] };
Object.assign(ACT, {
  rehab(id, r) { P(id).inj.r = +r; redo(); }, hurt(id) { const j = P(id).inj; j.play = j.play ? 0 : 1; redo(); toast(j.play ? `${nm(P(id))} will play hurt. He is weaker, and it could get worse.` : `${nm(P(id))} sits until he is healthy.`); },
  ment(id) { mentorPick(P(id)); }, setment(m, p) { const e = setMentor(P(m), P(p)); closeModal(); redo(); toast(e || `${nm(P(m))} takes ${nm(P(p))} under his wing.`); }, unment(id) { P(id).ment = 0; redo(); },
  mentors() { closeModal(); ACT.ros('Mentors'); },
  fav(id) { const p = P(id); if (!p) return redraw(); p.fav = p.fav ? 0 : 1; redo(p); }, dsort() { const k = Object.keys(DSORT); UI.sub.dso = k[(k.indexOf(UI.sub.dso || 'board') + 1) % k.length]; UI.pg.dr = 0; redraw(); },
  repsc(i) { if (!L.scm) L.scm = [0, 1, 2].map(() => makeScout()); modal(`<h2>Replace ${esc(L.scs[i].fn)} ${esc(L.scs[i].ln)}</h2>${L.scm.length ? L.scm.map((s, k) => `<button class="tl" data-a="hiresc|${i}|${k}"><span>${esc(s.fn)} ${esc(s.ln)}</span><em class="w2">${s.sp}, skill ${s.sk}</em></button>`).join('') : '<p>Nobody else is free this year.</p>'}<div class="row end">${btn('close', 'Keep him')}</div>`); },
  hiresc(i, k) { const s = L.scm.splice(+k, 1)[0]; L.scs[i] = s; closeModal(); redo(); toast(`${s.fn} ${s.ln} joins your scouts.`); },
});
CHG.scat = (v, i) => { L.scs[i].at = v; save(); };
