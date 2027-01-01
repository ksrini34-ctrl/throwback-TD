// More in the fantasy draft (KS, 2027-01-01): a queue, the draft board as a grid, live grades with steals and reaches, position runs,
// a card for each pick, and the commissioner's tools in an online draft. Loads after js/draftnight.js.
// ---- the queue: kept on this device only ----
const fdqKey = () => 'td-fdq-' + (L.online ? OL.id : slot) + '-' + L.year;
const fdQueue = () => { try { return JSON.parse(localStorage.getItem(fdqKey())) || []; } catch (e) { return []; } };
const fdqSet = a => { try { localStorage.setItem(fdqKey(), JSON.stringify(a)); } catch (e) { } };
const fdqLive = () => fdQueue().map(P).filter(p => p?.tid === FD_POOL);
const fdStar = p => { const on = fdQueue().includes(p.id); return `<button class="fd-star ${on ? 'on' : ''}" data-a="fdq|${p.id}" aria-pressed="${on}" aria-label="${on ? 'Take off' : 'Add to'} your queue">★</button>`; };
const fdqPick = tid => { const ok = fdChoices(tid).ok; return fdqLive().find(p => ok.includes(p)); };

// ---- what a pick was worth ----
let FDV = null;
function fdValueRank() { // every player's place on one list, by what he is worth in this draft
  const S = fdState(); if (FDV?.L !== L || FDV.n !== Object.keys(S.v).length) { FDV = { L, n: Object.keys(S.v).length, r: {} }; Object.entries(S.v).sort((a, b) => b[1] - a[1]).forEach(([id], i) => { FDV.r[id] = i + 1; }); } return FDV.r;
}
function fdGrade(i) { const id = L.fd.log[i], rank = fdValueRank()[id] || i + 1, diff = i + 1 - rank, slack = 1 + fdRound(i) * .35; return { rank, diff, grade: v21Letter(Math.round(clamp(80 + clamp(diff / slack * .6, -28, 18), 45, 98))), badge: diff >= 12 * slack ? ['steal', 'Steal'] : diff <= -16 * slack ? ['reach', 'Reach'] : '' }; }
const fdNext = tid => { for (let i = L.fd.i; i < fdTotal(); i++) if (fdTeam(i) === tid) return i; return -1; };

// ---- the top of the page in a franchise's own draft ----
function fdHero() {
  const i = L.fd.i, t = T(fdTeam(i)), mine = t.id === me(), strip = Array.from({ length: Math.min(12, fdTotal() - i) }, (_, k) => { const x = fdTeam(i + k); return `<span class="${x === me() ? 'me' : ''}" title="${esc(tname(x))}">${teamLogo(T(x), 30)}<small>${i + k + 1}</small></span>`; }).join('');
  return `<section class="olfhero ${mine ? 'me' : ''}" style="--tc:${t.c1}"><div class="olfup">${teamLogo(t, 60)}<div><small>Round ${fdRound(i)} of ${L.fd.r}, pick ${i + 1}</small><h2>${mine ? 'You are on the clock' : esc(tname(t.id)) + ' are picking'}</h2><p>${fdqLive().length ? `Top of your queue: ${esc(full(fdqLive()[0]))}.` : 'Star players to build a queue.'}</p></div><b></b></div><div class="olfnext" aria-label="Next picks">${strip}</div></section>`;
}
// ---- beside the list ----
function fdPlusSide() {
  const q = fdqLive(), recent = L.fd.log.slice(-10).map(P).filter(Boolean), run = POS.map(k => [k, recent.filter(p => p.pos === k).length]).sort((a, b) => b[1] - a[1])[0];
  const alert = run && run[1] >= 4 ? `<p class="fd-run"><b>Run on ${run[0]}</b> ${run[1]} of the last ${recent.length} picks.</p>` : '';
  const S = fdState(), v = fdValueRank(), fall = S.pool.filter(p => L.fd.i + 1 - v[p.id] >= 15).sort((a, b) => v[a.id] - v[b.id]).slice(0, 3);
  const queue = polPanel(`Your queue (${q.length})`, q.length ? q.slice(0, 8).map((p, n) => `<div class="fd-qrow">${fdPos(p)}<button data-a="fdcard|${p.id}">${esc(full(p))}</button><button data-a="fdqup|${p.id}" aria-label="Move up" ${n ? '' : 'disabled'}>▲</button><button data-a="fdq|${p.id}" aria-label="Take off">✕</button></div>`).join('') + (L.online ? '<p class="v2muted">If your clock is about to run out, the top one is picked for you.</p>' : '') + (fdTurn() && !olfForcing() ? `<div class="v2row">${polBtn('fdqgo', 'Draft the top one', 'v2primary')}</div>` : '') : '<p class="v2muted">Tap ★ next to a player.</p>');
  return (alert || fall.length ? polPanel('Draft watch', alert + fall.map(p => `<div class="fd-fall">${fdPos(p)}<button data-a="fdcard|${p.id}">${esc(full(p))}</button><i>Falling: rank ${v[p.id]}</i></div>`).join('')) : '') + queue + (L.fd.log.length ? `<div class="v2row">${polBtn('fdshow|0', 'Replay the picks')}</div>` : '');
}
// ---- the board: rounds down, teams across ----
function fdGrid() {
  const f = L.fd, cols = f.order, last = Math.min(f.r, fdRound(Math.min(f.i, fdTotal() - 1)) + (f.done ? 0 : 2)), mineT = L.online ? OL.tid : me(), rows = [];
  for (let r = 1; r <= last; r++) { const cell = Object.fromEntries(cols.map(t => [t, []])); for (let i = (r - 1) * 32; i < r * 32; i++) cell[fdTeam(i)].push(i);
    rows.push(`<tr><th>${r}</th>${cols.map(t => `<td class="${t === mineT ? 'me' : ''}">${cell[t].map(i => { const p = P(f.log[i]); return p ? `<button style="--pc:${POS_COL[p.pos]}" data-a="fdcard|${p.id}"><small>${i + 1} · ${spotOf(p)}</small><b>${esc(p.ln)}</b></button>` : `<span class="${i === f.i ? 'now' : ''}">${i + 1}</span>`; }).join('')}</td>`).join('')}</tr>`); }
  return `<div class="fd-grid"><table><thead><tr><th></th>${cols.map(t => `<th class="${t === mineT ? 'me' : ''}">${teamLogo(T(t), 28)}<small>${esc(T(t).ab)}</small></th>`).join('')}</tr></thead><tbody>${rows.join('')}</tbody></table></div>`;
}
// ---- grades, while it happens ----
function fdRanks() {
  const S = fdState(), mineT = L.online ? OL.tid : me(); if (!L.fd.log.length) return '<p>Grades appear after the first picks.</p>';
  const rows = L.teams.map(t => { const a = L.fd.log.map((id, i) => ({ p: P(id), i })).filter(x => x.p && fdTeam(x.i) === t.id), g = a.map(x => ({ ...x, ...fdGrade(x.i) })); return { t, v: sum(a, x => Math.max(0, S.v[x.p.id] || 0)), g }; });
  const mean = avg(rows, x => x.v), sd = Math.sqrt(avg(rows, x => (x.v - mean) ** 2)) || 1, all = rows.flatMap(x => x.g.map(g => ({ ...g, t: x.t })));
  const line = g => `<button class="fd-pick ${g.t.id === mineT ? 'me' : ''}" data-a="fdcard|${g.p.id}"><em>${g.i + 1}</em>${teamLogo(g.t, 26)}<span>${esc(g.t.ab)}</span><b>${esc(full(g.p))}</b><i>${spotOf(g.p)} · ${g.grade}</i></button>`;
  const slack = g => g.diff / (1 + fdRound(g.i) * .35), steals = [...all].sort((a, b) => slack(b) - slack(a)).filter(g => g.diff > 0).slice(0, 5), reaches = [...all].sort((a, b) => slack(a) - slack(b)).filter(g => g.diff < 0).slice(0, 5);
  const table = rows.sort((a, b) => b.v - a.v).map((x, n) => `<div class="fd-rank ${x.t.id === mineT ? 'me' : ''}"><em>${n + 1}</em>${teamLogo(x.t, 30)}<b>${esc(tname(x.t.id))}</b><small>${x.g.length ? esc(full([...x.g].sort((a, b) => (S.v[b.p.id] || 0) - (S.v[a.p.id] || 0))[0].p)) : ''}</small><strong>${x.g.length ? v21Letter(Math.round(clamp(78 + (x.v - mean) / sd * 9, 45, 98))) : '-'}</strong></div>`).join('');
  return polPanel('Power rankings of the draft so far', table) + `<div class="fd-top">${polPanel('Biggest steals', steals.map(line).join('') || '<p>None yet.</p>')}${polPanel('Biggest reaches', reaches.map(line).join('') || '<p>None yet.</p>')}</div>`;
}
// ---- the card for a pick ----
function fdShow(i, auto) {
  const p = P(L.fd?.log[i]); if (!p) return; const t = fdTeam(i), g = fdGrade(i), need = g.diff >= 0 ? `The list had him at ${g.rank}.` : `Taken ${-g.diff} spots ahead of where the list had him (${g.rank}).`;
  modal(`<div class="fd-reveal">${dnCardHTML({ tid: t, n: i + 1, r: fdRound(i), p, mine: t === (L.online ? OL.tid : me()), grade: g.grade, badge: g.badge, sub: p.lastTid >= 0 && L.fd.was?.[i]?.[0] >= 0 ? 'From ' + tname(L.fd.was[i][0]) : POS_NAME[p.pos], facts: `Age ${p.age} · ${p.con ? fdDeal(p) : 'Free agent'}`, ovr: `<b>${polOverall(p)}</b><small>overall</small>${upBar(p)}`, talk: [need, roster(t).filter(x => x.pos === p.pos).length > LIMIT[p.pos] ? `Depth at ${POS_NAME[p.pos].toLowerCase()} for ${T(t).name}.` : `A starter at ${POS_NAME[p.pos].toLowerCase()} for ${T(t).name}.`] })}<div class="v2row">${i ? polBtn('fdshow|' + (i - 1), 'Previous pick') : ''}${i + 1 < L.fd.log.length ? polBtn('fdshow|' + (i + 1), 'Next pick', 'v2primary') : ''}${polBtn('close', 'Close', i + 1 < L.fd.log.length ? '' : 'v2primary')}</div></div>`);
  SND.play(auto ? 'draft' : 'tap');
}
// ---- commissioner ----
function olfCommish() {
  const f = L.fd, u = fdUI(), i = f.i, up = fdTeam(i), person = f.on[up] === 1;
  const later = Array.from({ length: Math.min(96, fdTotal() - i) }, (_, k) => i + k), opt = sel => later.map(n => `<option value="${n}" ${n === sel ? 'selected' : ''}>Pick ${n + 1}: ${esc(T(fdTeam(n)).ab)}${OL.who(fdTeam(n)) ? ', ' + olfWho(fdTeam(n)) : ''}</option>`).join('');
  const men = OL.info.people.map(p => polRow(`${teamLogo(T(p.tid), 22)} ${esc(p.name)}`, polBtn(`olfman|${p.tid}|${f.on[p.tid] === 2 ? 0 : 1}`, f.on[p.tid] === 2 ? 'Auto-draft is on' : 'Picks for themself'))).join('');
  return `<details class="fd-commish" ${u.boss ? 'open' : ''}><summary data-a="olfboss">Commissioner tools</summary><div class="fd-cgrid">
    ${polPanel('This pick', `<p>${esc(tname(up))}${person ? '' : ' (computer)'} at number ${i + 1}.</p><div class="v2row">${polBtn('olfforce', 'Pick the best for them', 'v2primary')}${polBtn('olfchoose', olfForcing() ? 'Cancel choosing' : 'Choose their player')}${polBtn('olftime|60', '+60 seconds')}</div>${olfForcing() ? '<p class="fd-why">Press Give next to a player in the list below.</p>' : ''}`)}
    ${polPanel('Fix things', `<div class="v2row">${polBtn('olfundo', 'Take back a pick')}${polBtn('olfrestart', 'Start the draft over', 'pol-danger')}</div><p class="v2muted">Taking back goes to the last pick a person made, and pauses the draft.</p>`)}
    ${polPanel('Swap two picks', `<div class="fd-tools"><select id="fdswa" aria-label="First pick">${opt(u.swa ?? i)}</select><select id="fdswb" aria-label="Second pick">${opt(u.swb ?? i + 1)}</select></div><div class="v2row">${polBtn('olfswap', 'Swap them')}</div>`)}
    ${polPanel('Managers', men)}${olfRules()}</div></details>`;
}
const olfBossSend = (d, say) => { if (olfBoss()) return olfSend(d, say, () => d.i !== undefined && L.fd.i !== d.i ? 'That pick is over.' : ''); };
const olfSure = (h, p, go) => modal(`<h2>${h}</h2><p>${p}</p><div class="v2row">${polBtn('close', 'Back', 'v2primary')}${polBtn(go, 'Yes', 'pol-danger')}</div>`);
Object.assign(ACT, {
  fdq(id) { if (!fdOn()) return; const a = fdQueue(), i = a.indexOf(+id); if (i >= 0) a.splice(i, 1); else a.push(+id); fdqSet(a.filter(x => P(x)?.tid === FD_POOL)); L.online ? olDraw() : fdDraw(); },
  fdqup(id) { const a = fdqLive().map(p => p.id), i = a.indexOf(+id); if (i > 0) { [a[i - 1], a[i]] = [a[i], a[i - 1]]; fdqSet(a); L.online ? olDraw() : fdDraw(); } },
  fdqgo() { if (!fdOn()) return; const p = fdqPick(L.online ? OL.tid : me()); if (!p) return nope('Nobody in your queue can be picked now.'); ACT.fdpick(p.id); },
  fdshow(i) { if (fdOn()) return fdShow(+i); },
  olfboss() { fdUI().boss = !fdUI().boss; olDraw(); },
  olfforce() { return olfBossSend({ k: 'force', i: L.fd.i }, 'Making the pick…'); },
  olfchoose() { const u = fdUI(); u.force = olfForcing() ? null : L.fd.i; if (u.force !== null) u.tab = 'players'; olDraw(); },
  olftime(s) { return olfBossSend({ k: 'time', i: L.fd.i, add: +s }, 'Adding time…'); },
  olfman(t, on) { return olfBossSend({ k: 'auto', tid: +t, on: +on }, 'One moment…'); },
  olfswap() { const u = fdUI(), a = u.swa ?? L.fd.i, b = u.swb ?? L.fd.i + 1; if (a === b || fdTeam(a) === fdTeam(b)) return nope('Pick two different teams.'); return olfBossSend({ k: 'swap', a, b }, 'Swapping…'); },
  olfundo() { if (olfBoss()) olfSure('Take back a pick?', 'The last pick a person made, and every computer pick after it, go back into the pool. The draft pauses until you press Go on.', 'olfundogo'); },
  olfundogo() { closeModal(); return olfBossSend({ k: 'undo' }, 'Taking it back…'); },
  olfrestart() { if (olfBoss()) olfSure('Start the draft over?', 'Every pick goes back into the pool and you are at the start again.', 'olfrestartgo'); },
  olfrestartgo() { closeModal(); return olfBossSend({ k: 'restart' }, 'Starting over…'); },
});
// A franchise draft: "Pick for me" takes the top of your queue, and your picks get their card.
{ const old = ACT.fdpick; ACT.fdpick = id => { const at = L.fd?.i; old(id); if (!L.online && fdOn() && P(+id)?.tid === me() && L.fd.log[at] === +id) fdShow(at, 1); }; }
{ const old = ACT.fdauto; ACT.fdauto = n => { if (+n !== 1 || L.online || !fdOn() || L.fd.done || fdTeam(L.fd.i) !== me()) return old(n); const p = fdqPick(me()); if (p) return ACT.fdpick(p.id); const at = L.fd.i; old(n); if (fdOn() && P(L.fd.log[at])?.tid === me()) fdShow(at, 1); }; }
// Online: the queue saves you when the clock is about to run out.
let fdqSent = '';
if (typeof setInterval === 'function') setInterval(() => { if (typeof OL === 'undefined' || !OL.open() || document.hidden || OL.busy || !olfUp() || L.fd.stop || olfLeft() > 3) return; const key = OL.id + L.fd.i, p = fdqPick(OL.tid); if (p && fdqSent !== key) { fdqSent = key; olfPick(p.id); } }, 500);
document.addEventListener('change', e => { const k = { fdswa: 'swa', fdswb: 'swb' }[e.target.id]; if (k && fdOn()) fdUI()[k] = +e.target.value; });
