// Screens for the depth chart, the week, reserves, needs and the coaching staff.
const plusT = v => `<i class="${v > .045 ? 'good' : v < -.045 ? 'badc' : ''}">${Math.abs(v) < .045 ? '0' : (v > 0 ? '+' : '') + v.toFixed(1)}</i>`, wordT = ([w, c]) => `<i class="${c}">${w}</i>`;
const DTABS = ['Depth chart', 'Carries', 'Needs'];
function depthPage(w, h, port) {
  const cur = UI.sub.dp || 'Depth chart', top = ''; if (cur === 'Carries') return top + carriesPage(h); if (cur === 'Needs') return top + needsView(w, h, port);
  const d = depthChart(), c = coach(), ups = callUps(); UI.list = POS.flatMap(k => d[k]).map(x => x.p).filter(p => !p.rand).map(p => p.id);
  const who = p => esc(port ? p.ln : nm(p)), row = x => { const p = x.p, v = p.rand ? 0 : schemeFit(p, schemeOf(c, x.pos)) + seatSay(p, x.i); return `<button class="tl dp" data-a="seat|${x.pos}|${x.i}"><em>${x.lab}</em><span>${p.rand ? `<i class="dim">Fill-in${x.forWho ? ' for ' + esc(x.forWho.ln) : ''}</i>` : who(p) + (p.inj ? ' <i class="badc">hurt</i>' : '')}</span>${p.rand ? '' : starH(stars(p)) + bar(p.cond, 100, p.cond < 60 ? 'b' : 'g')}<em class="fw">${p.rand ? '' : x.pos === 'K' ? '' : wordT(fitW(v))}</em></button>`; };
  const side = (t, ps, sc) => pn(`${t}${sc ? ': ' + sc : ''}`, `<div class="tl dp dh"><em>Spot</em><span>Player</span><i>Rating</i><i class="e">${port ? '' : 'Energy'}</i><em class="fw">Fit</em></div>` + ps.flatMap(k => d[k]).map(row).join(''), 'dpn');
  const call = ups.length ? pn('Ready to step in', `<div class="cups">${ups.slice(0, port ? 3 : 4).map(u => `<div class="row nw cup"><span class="grow">${spotOf(u.in)} ${esc(nm(u.in))} ${stars(u.in)}★ for ${esc(nm(u.out))}${u.hurt ? u.out.inj ? `, out ${u.out.inj.w}w` : ', out' : ` ${stars(u.out)}★`}</span>${btn(`callup|${u.out.id}|${u.in.id}`, 'Swap', 'sm')}</div>`).join('')}</div>`) : '';
  return top + scroller('dpt', h, `${call}<div class="two">${side('Offense', OFF_POS, c?.os)}${side('Defense', [...DEF_POS, 'K'], c?.ds)}</div><div class="row ctr" style="margin-top:.8rem">${btn('bestup', 'Set the best lineup', 'sm')}${canOffense() ? btn('schemes|o', 'Change offense', 'sm') : ''}</div><p class="dim ctr">Fit is how well he suits the scheme and the spot.</p>`);
}
function seatCard(pos, i) {
  const row = depthChart()[pos][i], cur = row.p, c = coach(), a = roster(me()).filter(p => p.pos === pos).sort((x, y) => (x.res ? 1 : 0) - (y.res ? 1 : 0) || raw(y) - raw(x));
  const v = p => schemeFit(p, schemeOf(c, pos)) + seatSay(p, i);
  modal(`<h2>${pos === 'DL' || !SEATS[pos] && !['RB', 'OT', 'IOL'].includes(pos) ? POS_NAME[pos] : row.lab}</h2>${SEATS[pos] ? `<p class="dim">Asks for ${seatAsk(pos, i, cur).map(k => ATTR[k].toLowerCase()).join(' and ')}.</p>` : ''}${a.length ? a.map(p => `<button class="tl dp" data-a="seatin|${pos}|${i}|${p.id}"><em>${p === cur ? '<i class="flag">Now</i>' : p.res ? 'Reserve' : healthy(p) ? 'Starts' : 'Out'}</em><span>${pos === 'DB' ? `<i class="dim">${p.nat}</i> ` : ''}${esc(space().port ? p.ln : nm(p))}</span>${starH(stars(p))}${pos === 'DB' && space().port ? '' : bar(p.cond, 100, p.cond < 60 ? 'b' : 'g')}<em class="fw">${p.inj && !p.inj.play ? `<i class="badc">${p.inj.w}w</i>` : pos === 'K' ? '' : wordT(fitW(v(p)))}</em></button>`).join('') : '<p>You have nobody at this position.</p>'}<div class="row end">${!cur.rand ? btn('p|' + cur.id, 'See ' + esc(cur.ln)) : ''}${pos === 'DL' && !cur.rand ? btn('dlside|' + cur.id, cur.spot === 'EDGE' ? 'Move inside' : 'Move to edge') : ''}${pos === 'DB' && !cur.rand ? btn('dbside|' + cur.id, cur.spot === 'CB' ? 'Move to safety' : 'Move to corner') : ''}${btn('close', 'Close')}</div>`);
}
// ---- who gets the ball ----
const SPLITS = [['Workhorse', 85], ['Lead back', 70], ['Committee', 50]];
function carriesPage(h) {
  const f = backsForm(); return f ? scroller('car', h, f) : '<p class="none">You need two healthy running backs to split carries.</p>';
}
// The same controls open over any screen, and over a game, where a change counts from the next play.
function backsCard() { const f = backsForm(1); modal(`<div class="bkc${space().port ? ' port' : ''}">${f || '<p>You need two healthy running backs to split carries.</p>'}</div><div class="row end">${$('#game').hidden ? btn('ros|Players', 'Players') : ''}${btn('close', 'Done', 'go')}</div>`); }
const backsLive = () => { const G = !$('#game').hidden && Game.G, sd = G && G.tm[Game.mine]; if (sd && sd.tid === me()) sd.rb = rbRoles(me(), sd.lu); return !!G; };
function backsSet() {
  const live = backsLive();
  if ($('#modal').hidden || !$('#sheet .bkc')) return redo(); save(); const y = $('#sheet').scrollTop; if (!live) render(); backsCard(); $('#sheet').scrollTop = y;
}
UISND.backs = 'open';
function backsForm(card) {
  const rb = roster(me()).filter(p => p.pos === 'RB' && !p.res && healthy(p)), t = T(me()); if (rb.length < 2) return '';
  const r = rbRoles(me(), lineup(me())), ids = [...rb].sort((a, b) => (b === r.main) - (a === r.main)), sel = (k, n) => `<label>${n}<select data-c="rb|${k}">${ids.map(p => `<option value="${p.id}" ${r[k].id === p.id ? 'selected' : ''}>${esc(nm(p))}</option>`).join('')}</select></label>`, tot = sum(ids, p => p.st.ra || 0);
  return `${pn('Who gets the ball', `<div class="bk four">${sel('main', 'Main back')}${sel('goal', 'Goal line')}${sel('power', 'Short yardage')}${sel('third', 'Passing downs')}</div><div class="sg"><span>Plan</span><div>${SPLITS.map(([n, v]) => btn('splt|' + v, n, t.rb.split === v ? 'on' : '')).join('')}</div></div><label>Main back gets <b id="splitv">${t.rb.split}%</b> of normal snaps<input type="range" min="50" max="95" step="5" value="${t.rb.split}" data-c="split"></label><button class="tg" role="switch" aria-checked="${!!t.rb.fresh}" data-a="rbfresh"><span>Rest him when he is tired</span><i>${t.rb.fresh ? 'On' : 'Off'}</i></button><p class="dim">Goal line: the last 4 yards. Short yardage: 3 or less to go. Passing downs: 2nd and 9, 3rd and 4, 4th and 4, or longer. Those backs play most or all of these snaps. The split covers the rest.</p>`, 'set')}
  ${pn('This season', ids.map(p => `<button class="tl dp" data-a="p|${p.id}"><em>${p === r.main ? 'Main back' : 'Back 2'}</em><span>${esc(nm(p))}</span>${bar(p.cond, 100, p.cond < 60 ? 'b' : 'g')}<em class="w2">${p.st.ra || 0} for ${p.st.ry || 0}${p.st.ra ? `${space().port ? '' : `, ${((p.st.ry || 0) / p.st.ra).toFixed(1)} a carry`}, ${Math.round(p.st.ra / Math.max(1, tot) * 100)}%` : ''}</em></button>`).join('') + (card ? '' : '<p class="dim">The bar is energy. Every carry costs a back some of it, and tired backs get hurt more.</p>'), 'set')}`;
}
// ---- needs ----
function needsView(w, h, port) {
  const word = x => x.open ? ['Open spot', 'badc'] : x.rank <= 8 ? ['Strong', 'good'] : x.rank <= 16 ? ['Fine', ''] : x.rank <= 23 ? ['Thin', ''] : ['Need', 'badc'];
  return table('need', `<th></th><th>State</th><th class="num">Rank</th><th class="num">Stars</th><th class="num">Age</th><th class="num">Out</th><th class="num">${port ? 'Ends' : 'Deals ending'}</th>`, needsBoard().map(x => `<tr class="click" data-a="needat|${x.pos}"><td><b class="ps" style="background:${POS_COL[x.pos]}">${x.pos}</b></td><td>${wordT(word(x))}</td><td class="num">${x.rank}</td><td class="num">${x.v.toFixed(1)}</td><td class="num ${x.age > DECLINE[x.pos] ? 'badc' : ''}">${x.age ? x.age.toFixed(0) : '-'}</td><td class="num ${x.out ? 'badc' : ''}">${x.out || '-'}</td><td class="num">${x.up || '-'}</td></tr>`), w, h - 3) + '<p class="dim ctr">Biggest need first. Tap one to look for help.</p>';
}
// ---- the week, on the medical page ----
function weekPanel() {
  const a = roster(me()).filter(p => !p.res), e = a.length ? avg(a, p => p.cond) : 100, g = L.phase === 'reg' || L.phase === 'post' ? myGame() : null, o = g && g.h !== undefined ? T(g.h === me() ? g.a : g.h) : null, out = o ? roster(o.id).filter(p => !healthy(p) && raw(p) >= 2.5).sort((x, y) => raw(y) - raw(x)) : [];
  return pn('Practice this week', `<div class="sg one"><div>${PRAC.map((x, i) => btn('prac|' + i, x[0], (L.prac ?? 1) === i ? 'on' : '')).join('')}</div></div><p class="dim">${PRAC[L.prac ?? 1][1]}</p>${line('Starters\' energy', `${Math.round(e)}%`)}`) + (o ? pn(`Next: ${esc(o.name)}`, out.length ? out.slice(0, 4).map(p => `<button class="tl" data-a="p|${p.id}"><em class="w3">${p.spot || p.pos}</em><span>${esc(nm(p))} ${stars(p)}★</span><em class="w2">${p.inj ? `Out ${p.inj.w}w` : 'Suspended'}</em></button>`).join('') : '<p class="dim">They have nobody important out.</p>') : '');
}
const restBtn = p => canRest(p) ? btn('rest|' + p.id, p.rest ? 'Play him' : 'Rest', 'sm' + (p.rest ? ' on' : '')) : '';
// ---- reserve ----
function reserveRows(res, h) {
  const row = p => { const a = roster(me()).filter(x => x.pos === p.pos && !x.res), low = a.filter(healthy).sort((x, y) => raw(x) - raw(y))[0], hole = a.length < LIMIT[p.pos], out = a.find(x => !healthy(x)), m = mentorOf(p), d = low ? raw(p) - raw(low) : 0;
    const job = !healthy(p) ? 'Heals here at the normal speed.' : hole ? `There is an open ${p.pos} spot for him.` : out ? `Can step in for ${esc(nm(out))}.` : d > .25 ? `Better than ${esc(nm(low))}, who starts.` : d > -.3 ? `Close to ${esc(nm(low))}, who starts.` : `Behind ${esc(nm(low))}, ${stars(low)} stars.`;
    const gr = p.age > 27 || raw(p) >= p.pot - .03 ? 'Done growing.' : p.exp < 4 ? 'Grows faster here.' : 'Grows slower here.', md = p.morale < 45 ? ' <i class="badc">Wants to play.</i>' : '';
    return pn('', `<div class="med">${pcard(p, { mood: 1 })}<div class="grow"><b>${esc(full(p))}</b><p>${job} ${gr}${m ? ` Learns from ${esc(nm(m))}.` : ''}${md}</p><div class="row nw">${healthy(p) ? hole ? btn('res|' + p.id, 'Activate', 'sm') : btn('swap|' + p.id, 'Swap in', 'sm') : ''}${canLearn(p) && roster(me()).some(x => pairs(x, p)) ? btn('ment|' + p.id, 'Mentor', 'sm') : ''}</div></div></div>`); };
  return scroller('rsv', h, `<div class="two">${res.map(row).join('')}</div>`);
}
// ---- staff ----
const sysT = (t, off) => { const y = sysYears(t, off), n = ['', 'First', 'Second', 'Third', 'Fourth', 'Fifth', 'Sixth', 'Seventh', 'Eighth', 'Ninth', 'Tenth'][y]; return `${n || y + 'th'} season in it${Math.abs(sysLift(y)) < .05 ? '' : ' ' + plusT(sysLift(y))}`; };
function schemePanel(x, off, cand) {
  const s = off ? x.os : x.ds, v = schemeWorth(me(), s), t = T(me()), keep = cand && t.sys && (off ? t.sys.o : t.sys.d) === s;
  return pn(`${s} ${off ? 'offense' : 'defense'}`, `<p>${off ? PLAYBOOK[s].t : schemeTxt(D_SCHEME[s])}</p>${off ? `<p class="dim">Needs ${PLAYBOOK[s].need}.</p>${NEED_MID[s] ? line('Your players for it', wordT(needW(schemeNeed(s, lineup(me()))))) : ''}` : ''}${line('For your starters', plusT(v.v))}${line('Good fits', `${v.fit} of ${v.n}`)}<p class="dim">${cand ? keep ? 'You already run this, so nobody starts over.' : 'New for your players: the first season is a little worse.' : sysT(t, off) + '.'}</p>${!cand && (off ? canOffense() : canSwitch()) ? btn('schemes|' + (off ? 'o' : 'd'), 'Change scheme', 'sm') : ''}`);
}
const careerT = c => { const m = c.tot; return m && m[0] + m[1] ? `${m[0]}-${m[1]}${m[3] ? `, ${plural(m[3], 'title')}` : ''}` : 'New to the job'; };
function schemesCard(side) {
  const off = side === 'o', c = coach(), cur = off ? c?.os : c?.ds; if (!c) return nope('You need a head coach first.'); if (off) return offenseCard(c); modal(`<h2>Choose your defense</h2><p class="dim">You can change your scheme between games. A new system takes time to learn. The number shows what it does for your starters.</p>${Object.keys(off ? O_SCHEME : D_SCHEME).map(s => { const v = schemeWorth(me(), s); return `<button class="tl" data-a="setsch|${s}"><span>${s}${s === cur ? ' <i class="flag">Now</i>' : ''}</span><em class="w2">${plusT(v.v)}, fits ${v.fit} of ${v.n}</em></button>`; }).join('')}<div class="row end">${btn('close', 'Close')}</div>`);
}
// The five offenses side by side: what each looks like, what it needs and whether your players have it.
function offenseCard(c) {
  const free = freeScheme(), lu = lineup(me()), best = bestScheme(me());
  modal(`<h2>Pick your offense</h2><p class="dim">It decides the plays you get. The word on the right is how well your players suit it. You can change it between games. A new system takes time to learn.</p><div class="xl sch${space().port ? ' port1' : ''}">${Object.keys(O_SCHEME).map(s => { const b = PLAYBOOK[s]; return `<button class="${s === c.os ? 'on' : ''}" data-a="setsch|${s}"><b>${s}${s === c.os ? ' <i class="flag">Now</i>' : s === best ? ' <i class="flag">Best fit</i>' : ''}<em>${NEED_MID[s] ? wordT(needW(schemeNeed(s, lu))) : 'Fits anyone'}</em></b><small>${b.t} ${NEED_MID[s] ? `Needs ${b.need}.` : ''}</small></button>`; }).join('')}</div><div class="row end">${btn('close', 'Close')}</div>`);
}
// Every head coach in the league, best record first.
function coachesScreen() {
  const all = t => { const m = t.coach.tot || [0, 0], now = t.coach.hs?.[0]?.[0] !== L.year; return [m[0] + (now ? t.w : 0), m[1] + (now ? t.l : 0)]; }, pct = t => { const [w, l] = all(t); return w + l ? w / (w + l) : 0; };
  const a = L.teams.filter(t => t.coach).sort((x, y) => winPct(y) - winPct(x) || pct(y) - pct(x)), hot = t => t.w + t.l > 5 && (winPct(t) < .32 || (t.coach.yrs <= 1 && winPct(t) < .45)), good = c => clamp(Math.round((c.off + c.def + c.dev + c.mot) / 4) / 2, .5, 5);
  return page({ t: 'Head coaches', sub: 'Around the league', r: dateChip(), foot: [closeB()], body: (w, h, port) => table('hcs', `<th></th><th>Coach</th><th class="num">Now</th><th class="num">Career</th>${port ? '' : '<th>Offense</th><th>Defense</th>'}<th>${port ? 'Skill' : 'Rating'}</th>`, a.map(t => { const c = t.coach; return `<tr class="click ${t.id === me() ? 'me' : ''}" data-a="team|${t.id}"><td>${helmet(t, 24)}</td><td>${esc(c.ln)}${t.id !== me() && hot(t) ? ' <i class="badc">hot seat</i>' : ''}</td><td class="num">${recStr(t)}</td><td class="num">${all(t).join('-')}</td>${port ? '' : `<td>${c.os}</td><td>${c.ds}</td>`}<td>${starH(good(c))}</td></tr>`; }), w, h) });
}
const pastInj = p => (p.hi || []).length ? `<p class="dim">Past injuries: ${p.hi.slice(0, 3).map(x => `${INJ[x[1]]?.[0]} ${x[0]}`).join(', ')}.</p>` : '';
Object.assign(ACT, {
  seat(pos, i) { seatCard(pos, +i); }, seatin(pos, i, id) { const e = takeSpot(pos, +i, +id); if (e) return nope(e); closeModal(); redo(); }, dbside(id) { const p = P(id); moveBack(p); closeModal(); redo(); toast(`${nm(p)} plays ${p.spot === 'CB' ? 'corner' : 'safety'}.${p.spot === p.nat ? '' : ' It is not his natural spot.'}`); }, dlside(id) { const p = P(id); p.spot = p.spot === 'EDGE' ? 'IDL' : 'EDGE'; closeModal(); redo(); toast(`${nm(p)} lines up ${p.spot === 'EDGE' ? 'on the edge' : 'inside'}.${p.spot === p.nat ? '' : ' It is not his natural spot.'}`); },
  callup(a, b) { swapPlayers(P(a), P(b)); redo(); toast(`${nm(P(b))} is active.`); }, bestup() { const n = bestLineup(); redo(); toast(n ? 'Your best healthy players are in, each where he fits.' : 'Nothing to change. This is your best lineup.'); },
  splt(v) { T(me()).rb.split = +v; backsSet(); }, rbfresh() { const r = T(me()).rb; r.fresh = r.fresh ? 0 : 1; backsSet(); }, backs() { backsCard(); },
  prac(i) { L.prac = +i; redo(); }, rest(id) { const p = P(id); if (!canRest(p)) return; p.rest = p.rest ? 0 : 1; redo(); toast(p.rest ? `${nm(p)} sits out the next game and gets his energy back.` : `${nm(p)} plays.`); },
  needat(pos) { if (ACT.trhelp) { UI.sub.hp = pos; UI.sub.ts = 'help'; return ACT.view('trade'); } UI.sub.fa = pos; ACT.view('fa'); },
  schemes(s) { schemesCard(s); }, setsch(s) { const same = coach()?.os === s, e = switchScheme(s); if (e) return nope(e); save(); closeModal(); redo(); toast(same ? `You stay with ${s}.` : O_SCHEME[s] ? `Your team now runs the ${s} offense.` : 'Your defense has a new playbook.'); }, promo(k) { const x = T(me())[k]; modal(`<h2>Make ${esc(x.fn)} ${esc(x.ln)} head coach?</h2><p>He brings his ${x.sc} ${k === 'oc' ? 'offense' : 'defense'} and keeps the other side as it is. You will need a new ${COORD[k].n.toLowerCase()}.${coach() ? ` Coach ${esc(coach().ln)} leaves.` : ''}</p><div class="row end">${btn('close', 'Cancel')}${btn('dopromo|' + k, 'Promote him', 'go')}</div>`); }, dopromo(k) { const e = promote(k); if (e) return nope(e); UI.ci = 0; UI.sub.stf = 'hc'; closeModal(); redo(); toast('You have a new head coach.'); },
  coaches() { screen(coachesScreen); },
});
