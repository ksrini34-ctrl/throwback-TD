// Awards night: an opening, one award at a time with the nominees, a sealed envelope and the vote, the All-Pro team, and your honor roll.
// L.night: { y, i, open, pro, list: [{ k, nom: [...], w }] }. i is -1 on the opening page and list.length on the last one.
// Saves from before the voting have nominees without st, why and pts, and show without them.
const nightTeam = x => T(x.tid) || T(me()), bust = x => { const p = x.id && P(x.id), t = nightTeam(x); return x.c ? coachFace(x.c, t) : p ? face({ ...p, tid: x.tid }) : helmet(t, 60); };
const mineN = x => x.tid === me(), shortName = n => { const a = n.split(' '); return a.length > 1 ? `${a[0][0]}. ${a.slice(1).join(' ')}` : n; };
// Every page of the show stands on the same stage: curtains, two spotlights and a wooden floor.
const stage = (o, c = '', glow = '#ffd23f') => page(o).replace('class="pg', `style="--gl:${glow}" class="ngt ${c} pg`).replace('<header>', '<i class="beam"></i><i class="beam b2"></i><header>');
const dots = N => `<span class="dts">${N.list.map((a, i) => `<i class="${i < N.i || (i === N.i && N.open) ? 'on' : i === N.i ? 'now' : ''}"></i>`).join('')}</span>`;
const nightLine = N => N.i < 0 ? '' : dots(N);

function nightScreen() {
  const N = L.night; if (N.i < 0) return nightOpening(); const a = N.list[N.i]; if (!a) return N.hall?.length && !N.hd ? hallClassPage() : nightEnd();
  const at = nightStop(N, a); if (at) return at === 'rk' ? rookPage() : proPage(); return N.open ? winnerPage(a) : UI.env ? envelopePage(a) : nomineesPage(a);
}
function nightOpening() {
  const N = L.night, up = N.list.flatMap(a => a.nom.filter(mineN).map(x => [a, x]));
  return stage({ t: esc(tname(me())), sub: 'You have a table near the front', foot: [btn('nightskip', 'View all winners'), btn('nightnext', 'Start the show', 'go')], body: (w, h, port) => `<div class="opn"><div class="marq"><small>The ${N.y} season</small><b>Awards night</b></div><div class="shelf">${N.list.map(a => trophy(awardOf(a.k).art, T(me()))).join('')}</div><div class="upf">${up.length ? `<h4>${up.length > 1 ? `You have ${up.length} nominations` : 'One of yours is nominated'}</h4><div class="${up.length > 2 ? 'c2' : ''}">${up.slice(0, up.length > (port ? 8 : 6) ? (port ? 8 : 5) : 8).map(([a, x]) => `<p><b>${esc(x.n)}</b> ${port ? awardOf(a.k).n : awardOf(a.k).s}</p>`).join('')}${up.length > (port ? 8 : 6) ? `<p>and ${up.length - (port ? 8 : 5)} more</p>` : ''}</div>` : '<h4>None of yours is nominated this year</h4><p>The best seat in the house to see who is.</p>'}</div></div>` }, 'op');
}
const whyH = x => x.why.map((s, i) => `<i class="y${i}">${esc(s)}.</i>`).join(' ').replace(/\d+-\d+(-\d+)?/g, '<nobr>$&</nobr>'); // a record never breaks over two lines
const tiles = x => x.st ? `<div class="s3">${x.st.map(([v, n]) => `<span><b>${v}</b>${n}</span>`).join('')}</div>` : '';
const nomCard = (x, i) => { const t = nightTeam(x); return `<div class="nmc ${mineN(x) ? 'mine' : ''}" style="--tc:${t.c1};--tk:${t.c2};--d:${i * .09}s"><div class="ph">${bust(x)}${helmet(t, 30)}</div><div class="tx"><b>${esc(x.n)}</b><small>${x.gm ? 'General manager' : x.c ? 'Coach' : x.pos || P(x.id)?.pos || ''}, ${mineN(x) ? 'your team' : esc(tname(t))}</small>${tiles(x) || `<p>${esc(x.l)}</p>`}${x.why ? `<p>${whyH(x)}</p>` : ''}</div></div>`; };
function nomineesPage(a) {
  const N = L.night; return stage({ t: awardOf(a.k).n, sub: `<span class="finalist-label">${a.nom.length} FINALISTS</span> ${nightLine(N)}`, foot: [btn('nightskip', 'View all winners'), btn('nightopen', 'Open the envelope', 'go')], body: () => `<div class="nms n${a.nom.length}">${a.nom.map(nomCard).join('')}</div>` });
}
function envelopePage(a) { return stage({ t: awardOf(a.k).n, sub: nightLine(L.night), foot: [btn('nightopen', 'Show the winner', 'go')], body: () => `<div class="envw"><div class="env"><i class="card">${trophy(awardOf(a.k).art, T(me()))}</i><i class="bk"></i><i class="flp"></i><i class="seal"></i></div><p>And the winner is...</p></div>` }, 'dk'); }

// How close it was, in one sentence.
function voteTalk(a) {
  const o = [...a.nom].sort((x, y) => y.pts - x.pts), w = a.nom[a.w], r = o.find(x => x !== w); if (w.pts === undefined) return ''; if (w.fv === VOTERS) return `Unanimous. All ${VOTERS} voters had ${w.gm ? 'the same name' : w.c ? 'the same coach' : 'him'} first.`; if (!r) return `${w.fv} of ${VOTERS} first-place votes.`;
  const m = w.pts - r.pts, g = m / w.pts; return m === 0 ? `Tied on points with ${shortName(r.n)}. First-place votes broke the tie.` : g < .06 ? `${plural(m, 'point')}. That is as close as it gets.` : r.fv > w.fv ? `${shortName(r.n)} had more first-place votes, but ${shortName(w.n)} was on more ballots.` : g < .2 ? `A tight race, decided by ${plural(m, 'point')}.` : g < .5 && w.fv < 45 ? `A clear win, with ${w.fv} of ${VOTERS} first-place votes.` : `It was never close: ${w.fv} of ${VOTERS} first-place votes.`;
}
// A few words at the microphone.
const SPEECH = {
  MVP: ['There are a lot of people in that locker room who earned a piece of this.', 'I would trade it for the other trophy. We still have games to play.', 'I remember every person who told me this could happen. Thank you.'], 'Offensive player': ['Somebody had to block for all of that. This is theirs too.', 'I just kept asking for the ball.', 'Every one of those yards had ten other people in it.'], 'Defensive player': ['To every offense we played: thank you for the business.', 'Defense wins some hardware too.', 'My teammates did the dirty work. I got the picture taken.'],
  'Offensive rookie': ['A year ago I was hoping somebody would call my name.', 'I am told the second year is harder. Good.', 'The veterans made me carry the bags. It was worth it.'], 'Defensive rookie': ['A year ago I was watching this at home.', 'They came right at the rookie. I am glad they did.', 'I still have a lot to learn. This helps.'], 'Comeback player': ['This belongs to the trainers. They saw me every morning at six.', 'There were days I did not think I would play again.', 'It is good to be back.'],
  'General manager': ['I just answer the phone. The players do the rest.', 'My scouts drove a lot of miles for this.', 'Ask me again when those rookies want to be paid.'],
  Blocker: ['This is for the entire offensive line. Protection is a team job.', 'If you did not hear my name all year, I did my job.', 'Dinner is on the quarterback tonight.'], Coach: ['The players win the games. I get to stand there and look worried.', 'My staff has not slept since July. This is for them.', 'Nobody outside our building saw this coming.'],
};
function winnerPage(a) {
  const N = L.night, w = a.nom[a.w], t = nightTeam(w), A = awardOf(a.k), o = [...a.nom].sort((x, y) => y.pts - x.pts), top = o[0]?.pts, q = SPEECH[A.k], say = (w.gm || w.c?.player) && w.tid === me() ? 'The owner is on his feet. This one has your name on it.' : q && q[(w.id || w.n.length) % q.length], fr = UI.fresh; UI.fresh = 0;
  const conf = fr ? `<div class="cfs">${Array.from({ length: 44 }, (_, i) => `<i style="left:${rnd(0, 100).toFixed(1)}%;background:${[t.c1, t.c2, '#ffd23f'][i % 3]};animation-delay:${rnd(0, 1.1).toFixed(2)}s;animation-duration:${rnd(2, 3.6).toFixed(2)}s"></i>`).join('')}</div>` : '';
  return stage({ t: A.n, sub: nightLine(N), foot: [btn('nightskip', 'View all winners'), btn('nightnext', N.i < N.list.length - 1 ? 'Next' : N.hall?.length ? 'The Hall of Fame' : 'See the honor roll', 'go')], body: () => `${conf}<div class="wnr v${o.length} ${fr ? 'fr' : ''}" style="--tc:${t.c1};--tk:${t.c2}"><div class="pod"><div class="fig">${trophy(A.art, t)}${bust(w)}</div><div class="ped"><b>${esc(w.n)}</b><small>${helmet(t, 26)}${esc(tname(t))}${mineN(w) ? '<i>Yours</i>' : ''}</small></div></div><div class="inf">${tiles(w) || `<p>${esc(w.l)}</p>`}${w.why ? `<p class="why">${whyH(w)}</p>` : ''}${say ? `<p class="spk">${say}</p>` : ''}${top ? `<div class="vts"><h4>The vote <i>${esc(voteTalk(a))}</i></h4>${o.map(x => `<div class="${x === w ? 'w' : ''} ${mineN(x) ? 'me' : ''}"><span>${esc(shortName(x.n))}</span><em>${x.fv ? x.fv + ' first' : ''}</em><b>${x.pts}</b><u><i style="width:${Math.max(1, x.pts / top * 100)}%"></i></u></div>`).join('')}</div>` : ''}</div></div>` }, 'wn', t.c1);
}
function proPage() {
  const N = L.night, one = L.aw.pro, two = L.aw.x?.pro2 || {}, n = (s) => sum(POS, x => (s[x] || []).filter(a => a.t === T(me()).ab).length), cell = a => a ? `<span class="${a.t === T(me()).ab ? 'me' : ''}">${esc(shortName(a.n))} <i>${a.t}</i></span>` : '<span></span>';
  const side1 = (t, ps) => pn(t, `<div class="apr"><small></small><small>First team</small><small>Second team</small>${ps.flatMap(x => (one[x] || []).map((a, i) => `<b>${i ? '' : x}</b>${cell(a)}${cell(two[x]?.[i])}`)).join('')}</div>`), c = [n(one), n(two)];
  return stage({ t: 'The All-Pro team', sub: c[0] + c[1] ? `Yours: ${c[0]} on the first team, ${c[1]} on the second` : 'The best at every position', foot: [btn('nightskip', 'View all winners'), btn('nightnext', 'Next award', 'go')], body: (w, h, port) => `<div class="two">${side1('Offense', OFF_POS)}${side1('Defense and kicker', [...DEF_POS, 'K'])}</div>` });
}
function nightEnd() {
  const N = L.night, pro = [['All-Pro', L.aw.pro], ['Second team', L.aw.x?.pro2 || {}], ['All-Rookie', L.aw.x?.rk || {}]].flatMap(([k, s]) => POS.flatMap(x => (s[x] || []).filter(a => a.t === T(me()).ab).map(a => ({ ...a, pos: x, k })))), hl = (N.hall || []).map(id => L.hof.find(x => x.id === id)).filter(x => x?.my >= 3), st = myStars(), won = N.list.filter(a => mineN(a.nom[a.w]));
  return stage({ t: 'Honor roll', sub: `The ${N.y} season`, foot: [btn('nightagain', 'Watch again'), btn('nightskip', 'Done', 'go')], body: (w, h, port) => `<div class="two">${pn('Winners', `<div class="wns">${[...N.list].reverse().map(a => { const x = a.nom[a.w]; return `<div class="${mineN(x) ? 'me' : ''}">${trophy(awardOf(a.k).art, nightTeam(x))}<span><small>${awardOf(a.k).s}</small>${esc(x.n)}</span><em>${T(x.tid).ab}</em></div>`; }).join('')}</div>`)}${pn('Your people', scroller('hon', port ? h - 32 : h - 4, (won.map(a => line(awardOf(a.k).s, `<i class="flag">${esc(a.nom[a.w].n)}</i>`)).join('') + hl.map(x => line('Hall of Fame', `<i class="flag">${esc(x.fn)} ${esc(x.ln)}</i>`)).join('') + pro.map(a => line(`${a.k}, ${a.pos}`, esc(a.n))).join('') + (st.length ? st.map(p => line(`Pro Bowler, ${spotOf(p)}`, esc(full(p)))).join('') + '<p class="dim">The Pro Bowl is before the title game.</p>' : '')) || '<p class="none">No honors this year. There is always next season.</p>'))}</div>` });
}
const calm = () => matchMedia('(prefers-reduced-motion:reduce)').matches;
function revealNow() { clearTimeout(UI.envT); UI.env = 0; UI.fresh = 1; const N = L.night, a = N.list[N.i], w = a.nom[a.w]; N.open = 1; save(); redraw(); SND.play(mineN(w) ? 'mine' : 'award'); if (mineN(w)) buzz([30, 40, 60]); }
const nightNews = () => { const N = L.night; if (N?.news && !N.told) { N.told = 1; news(N.news, { p: N.np }); if (N.hall?.length) hallNews(); } }; // the headline waits until you know
Object.assign(ACT, {
  night() { if (!L.night) return; UI.env = 0; UI.fresh = 0; screen(nightScreen); },
  nightopen() { if (UI.env || calm()) return revealNow(); UI.env = 1; redraw(); SND.play('drum'); UI.envT = setTimeout(() => { if (UI.env && UI.scr === nightScreen && L?.night) revealNow(); }, 1900); },
  nightnext() { const N = L.night; if (!N) return closeModal(); const a = N.list[N.i]; const at = nightStop(N, a); if (at) N[at] = 1; else if (!a && N.i >= 0) N.hd = 1; else { N.open = 0; N.i++; } if (N.i >= N.list.length) nightNews(); save(); redraw(); },
  nightskip() { const N = L.night; if (!N) return closeModal(); clearTimeout(UI.envT); UI.env = 0; nightNews(); if (N.i < N.list.length || N.hall?.length && !N.hd) { N.i = N.list.length; N.hd = 1; save(); return redraw(); } N.done = 1; closeModal(); redo(); },
  nightagain() { if (!L.night) return closeModal(); Object.assign(L.night, { i: L.night.v ? -1 : 0, open: 0, pro: 0, rk: 0, hd: 0 }); save(); redraw(); }, race(k) { UI.race = k; redraw(); },
});

// ---- the race, under League, Stats ----
let RACE = {}; // counted once a week, not on every redraw
function racePage(w, h, port) {
  const k = UI.race || 'MVP', bar1 = `<div class="tabs rct">${[...AWARDS].reverse().filter(a => a.k !== 'Comeback player' || L.phase !== 'pre').map(a => btn('race|' + a.k, { MVP: 'MVP', 'Offensive player': 'Off.', 'Defensive player': 'Def.', 'Offensive rookie': 'Rookie O', 'Defensive rookie': 'Rookie D', 'Comeback player': 'Comeback', Blocker: 'Protector', Coach: 'Coach', 'General manager': 'GM' }[a.k], a.k === k ? 'on' : '')).join('')}</div>`, N = L.night; let l = [], note = '';
  if (L.phase === 'pre' || (L.phase === 'reg' && L.week < 5)) return `<p class="none">The awards races open after Week 4, when there is enough to vote on.</p>`;
  if (L.phase === 'reg') { const id = [L.me, L.year, L.week, T(me()).w, T(me()).l].join(); if (RACE.id !== id) { const { out, R } = runVotes(); RACE = { id, l: {} }; for (const a of AWARDS) RACE.l[a.k] = out[a.k].filter(x => x.pts).slice(0, 5).map(x => nominee(a.k, x, R)); } l = RACE.l[k]; note = `If the ${VOTERS} voters had to choose today`; }
  else if (N && !N.done && N.v && N.i < N.list.length) return `<div class="none">The votes are in, and the envelopes are sealed until awards night.<br><br>${nightOn() ? btn('night', 'Go to awards night', 'go') : ''}</div>`;
  else { const a = N?.list.find(x => awardOf(x.k).k === k); l = a && a.nom[0].pts !== undefined ? [...a.nom].sort((x, y) => y.pts - x.pts) : []; note = `How the ${VOTERS} voters saw it`; }
  const top = l[0]?.pts || 1; return bar1 + scroller('race', h - tabH(port, 2), l.length ? `<div class="rcs"><p class="dim ctr">${awardOf(k).n}. ${note}.</p>${l.map((x, i) => { const t = nightTeam(x); return `<button class="${mineN(x) ? 'me' : ''}" data-a="${x.id && P(x.id) ? 'p|' + x.id : 'team|' + t.id}"><em>${i + 1}</em>${helmet(t, 30)}<span><b>${esc(x.n)}</b><small>${esc([x.pos, x.gm ? [recStr(t), ...x.why.filter(s => !/^\d+-\d+/.test(s)).map(s => s[0].toLowerCase() + s.slice(1))].join(', ') : x.c ? recStr(t) : `${t.ab} ${recStr(t)}`, ...x.st.slice(0, x.c ? 0 : 3).map(([v, n]) => `${v} ${n.toLowerCase().replace('td', 'TD').replace(/s$/, v === '1' || v === 1 ? '' : 's')}`)].filter(Boolean).join(', '))}</small><u><i style="width:${x.pts / top * 100}%"></i></u></span><strong>${x.pts}</strong></button>`; }).join('')}</div>` : '<p class="none">Nobody has a strong case yet.</p>');
}
