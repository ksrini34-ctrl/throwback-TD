// The Hall of Fame vote, the general manager's award, the All-Rookie team, and the Pro Bowler rosters and skills contest.
// Loads after night.js. The awards themselves are voted on in awards.js and shown in night.js.

// ---- the Hall of Fame ----
// Everyone who retires with a real case goes on the ballot. Every year on awards night the same fifty voters say yes or no to each man.
// 40 of 50 gets him in. At most five a year, five tries each, and anyone under 10% drops off. L.hof keeps members, your legends and
// the ballot together: bl { n: tries, pct } while he is on it, then hall, hy (the year) and hp (his share of the vote).
const HALL_CASE = 11, HALL_BAR = 19, HALL_TRIES = 5, HALL_MAX = 5;
const HOF_AT = HALL_BAR; // the Story tab on player pages reads this name
const inHall = x => x.hall && !(x.hy === L.year && sealed()); // the class is a secret until the show gets to it
const sealed = () => L.night && !L.night.done && L.night.v && !L.night.hd && (L.night.hall || []).length > 0;
const hallYes = x => LEAN.reduce((n, v, i) => n + (x.sc * (.88 + .24 * hash01(i, x.id, 5)) + (x.bl.n - 1) * .7 + (hash01(i, x.id, L.year) - .5) * 3 > HALL_BAR ? 1 : 0), 0);
function hallVote() {
  const on = (L.hof || []).filter(x => x.bl && x.y < L.year); for (const x of on) { x.bl.n++; x.bl.pct = hallYes(x) * 100 / VOTERS; }
  const got = on.filter(x => x.bl.pct >= 80).sort((a, b) => b.bl.pct - a.bl.pct || b.sc - a.sc).slice(0, HALL_MAX);
  for (const x of got) { x.hall = 1; x.hy = L.year; x.hp = x.bl.pct; x.hn = x.bl.n; delete x.bl; }
  for (const x of on) if (x.bl && (x.bl.pct < 10 || x.bl.n >= HALL_TRIES)) delete x.bl;
  if (on.length) L.hof = L.hof.filter(x => x.hall || x.bl || x.my >= 3); return got.map(x => x.id);
}
const hallNews = () => { const a = (L.hof || []).filter(x => x.hall && x.hy === L.year); if (a.length) news(`Hall of Fame class of ${L.year}: ${andList(a.map(x => `${x.fn} ${x.ln} (${spotOf(x)})`))}.`, { big: 1 }); };
const times = n => ['', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine'][n] || String(n), cap1 = s => s[0].toUpperCase() + s.slice(1);
// The words on his plaque.
function citation(x) {
  const best = x.mvp ? x.mvp > 1 ? `${times(x.mvp)}-time MVP` : 'a league MVP' : x.ap ? x.ap > 1 ? `${times(x.ap)}-time All-Pro` : 'an All-Pro' : x.as ? x.as > 1 ? `${times(x.as)}-time Pro Bowler` : 'a Pro Bowler' : `a ${GROUP[x.pos][0]} teams could count on`;
  const at = (x.tm?.length ? x.tm : [x.tid]).filter(i => i >= 0 && T(i)).map(i => tname(i)), work = /games$/.test(x.s) ? `${x.s} on the line` : x.s;
  return `${cap1(best)}, with ${work} in ${plural(x.exp, 'season')}${at.length ? ` for ${at.length > 3 ? `${at.length} teams` : andList(at)}` : ''}.${x.rg ? ` He won ${x.rg > 1 ? times(x.rg) + ' championships' : 'a championship'}.` : ''}${x.hall && x.hn === 1 && x.hp ? ' Voted in on his first try.' : ''}`;
}
function plaque(id) {
  const x = (L.hof || []).find(z => z.id === +id); if (!x) return; const aw = (x.aws || []).slice().reverse();
  modal(`<div class="plq ${inHall(x) ? 'gold' : ''}"><div class="hf" style="background-color:${POS_COL[x.pos]}">${face(x)}</div><div class="grow"><h2>${esc(x.fn)} ${esc(x.ln)}</h2><small>${spotName(x)}, number ${x.num}${inHall(x) ? `. Hall of Fame${x.hy ? `, class of ${x.hy}` : ''}` : ''}</small><p>${esc(citation(x))}</p></div></div>${x.st ? `<div class="s3 plt">${[[x.g, 'Games'], ...x.st].map(([v, n]) => `<span><b>${v}</b>${n}</span>`).join('')}</div>` : ''}
    <div class="lsx">${x.bs ? line('Best year', x.bs[0]) : ''}${line('All-Pro', x.ap || 0)}${line('Pro Bowler', x.as || 0)}${line('Rings', x.rg || 0)}${line('Retired', `${x.y}, age ${x.age}`)}${x.hp ? line('Hall vote', `${x.hp}%${x.hn > 1 ? `, try ${x.hn}` : ''}`) : x.bl ? line('Last vote', x.bl.n ? x.bl.pct + '%' : 'Not yet') : ''}${x.my ? line('Years with you', x.my) : ''}</div>${x.bs ? `<p class="dim">${x.bs[0]}: ${esc(x.bs[1])}.</p>` : ''}${aw.length ? `<p class="flag">${esc(aw.slice(0, 8).join(', '))}</p>` : ''}${x.cn ? `<p class="dim">Played like ${esc(x.cn)}.</p>` : ''}
    <div class="row end">${x.my >= 3 && !x.rn ? btn('retnum|' + x.id, `Retire ${x.num}`) : ''}${btn('close', 'Close', 'go')}</div>`);
}
// How strong a player's case is today.
const hallCase = s => s >= HALL_BAR + 2 ? ['In if he stopped today', 'good'] : s >= HALL_BAR - 1.5 ? ['One more good year', 'flag'] : s >= HALL_CASE ? ['Building a case', ''] : ['A long way to go', 'dim'];
function hallPage1(w, h, port) {
  const k = UI.sub.hl || '', all = L.hof || [], mem = all.filter(inHall), bal = all.filter(x => x.bl || x.hall && !inHall(x)).sort((a, b) => b.sc - a.sc), top = tabs('hl', [['', `Members ${mem.length}`], ['bal', `Ballot ${bal.length}`], ['way', port ? 'Active' : 'Still playing']], k); h -= tabH(port);
  if (k === 'bal') return top + (bal.length ? scroller('hbal', h, `<div class="hofs">${bal.map(x => { const n = (x.bl?.n ?? x.hn - 1), last = x.bl ? n : n > 0; return hofRow(x, last && x.bl ? `${x.bl.pct}% last time` : 'New this year', x.bl && n ? `${plural(HALL_TRIES - n, 'try').replace('trys', 'tries')} left` : 'First try'); }).join('')}</div><p class="dim ctr">The ${VOTERS} voters decide on awards night. 80% gets a man in.</p>`) : '<p class="none">Nobody is on the ballot. Players go on it when they retire with awards, All-Pro and Pro Bowler years, or a long career near the top.</p>');
  if (k === 'way') {
    const a = Object.values(L.pl).filter(p => p.tid >= -1 && p.exp > 2).map(p => [p, hofScore(p)]).filter(x => x[1] >= 5).sort((x, y) => y[1] - x[1]).slice(0, 30); UI.list = a.map(x => x[0].id);
    return top + (a.length ? scroller('hway', h, `<div class="rcs">${a.map(([p, s], i) => { const c = hallCase(s), t = p.tid >= 0 ? T(p.tid) : null; return `<button class="${inMe(p) ? 'me' : ''}" data-a="p|${p.id}"><em>${i + 1}</em>${t ? helmet(t, 30) : '<i></i>'}<span><b>${esc(full(p))}</b><small>${[p.pos, t ? t.ab : 'FA', `age ${p.age}`, countAw(p, 'MVP') && `${countAw(p, 'MVP')} MVP`, p.ap && `${p.ap} All-Pro`, p.as && `${p.as} Pro Bowler`, p.rg && plural(p.rg, 'ring')].filter(Boolean).join(', ')}</small><u><i style="width:${Math.min(100, s / (HALL_BAR + 2) * 100)}%"></i></u></span><strong class="hcs ${c[1]}">${c[0]}</strong></button>`; }).join('')}</div>`) : '<p class="none">Nobody has built a case yet. Awards, All-Pro years and long careers near the top all count.</p>');
  }
  const by = [...mem].sort((a, b) => (b.hy || b.y) - (a.hy || a.y)); let last;
  return top + (by.length ? scroller('hof', h, `<div class="hofs">${by.map(x => { const y = x.hy || x.y, hd = y !== last ? `<h4 class="cls">Class of ${y}</h4>` : ''; last = y; return hd + hofRow(x, [x.mvp && `${x.mvp} MVP`, x.ap && `${x.ap} All-Pro`, x.as && `${x.as} Pro Bowler`, x.rg && plural(x.rg, 'ring')].filter(Boolean).join(', '), x.my >= 3 && !qbOnly() ? 'Yours' : x.hp ? x.hp + '%' : ''); }).join('')}</div>`) : '<p class="none">Nobody is in yet. Retired players with a case go on the ballot, and the vote is on awards night.</p>');
}
const hofRow = (x, l, r) => `<button class="hof hb" data-a="plaque|${x.id}"><div class="hf" style="background-color:${POS_COL[x.pos]}">${face(x)}</div><div class="grow"><b>${esc(x.fn)} ${esc(x.ln)}</b><small>${spotOf(x)}, ${T(x.tid) ? T(x.tid).ab + ', ' : ''}${plural(x.exp, 'season')}</small><small>${x.s}</small><small>${l}</small></div>${r ? `<em class="hr1 ${r === 'Yours' ? 'flag' : ''}">${r}</em>` : ''}</button>`;
// The last stop on awards night.
function hallClassPage() {
  const N = L.night, a = N.hall.map(id => L.hof.find(x => x.id === id)).filter(Boolean), one = a.length === 1;
  return stage({ t: 'The Hall of Fame', sub: `The class of ${N.y}`, foot: [btn('nightskip', 'Skip the show'), btn('nightnext', 'See the honor roll', 'go')], body: () => `<div class="nms hcl n${a.length}">${a.map((x, i) => `<div class="nmc ${x.my >= 3 ? 'mine' : ''}" style="--tc:${T(x.tid)?.c1 || '#2b3245'};--tk:#ffd23f;--d:${i * .15}s"><div class="ph">${face(x)}${T(x.tid) ? helmet(T(x.tid), 30) : ''}</div><div class="tx"><b>${esc(x.fn)} ${esc(x.ln)}</b><small>${spotName(x)}${x.my >= 3 ? (qbOnly() ? ', your team' : ', one of yours') : ''}</small><div class="s3"><span><b>${x.hp}%</b>Vote</span><span><b>${x.ap || 0}</b>All-Pro</span><span><b>${x.rg || 0}</b>Rings</span></div>${one || a.length < 4 ? `<p>${esc(citation(x))}</p>` : `<p>${esc(x.s)}</p>`}</div></div>`).join('')}</div>` });
}

// ---- general manager of the year ----
// Wins against last year, what the money buys, the rookies he brought in, and the standings. You are judged like the other 31.
const gmFace = t => !runsTeam() ? { fn: gmName(t).split(' ')[0], ln: gmName(t).split(' ').slice(1).join(' '), age: 40 + t.id } : t.id === me() ? { fn: 'The', ln: 'Boss', age: 44 } : { fn: gmName(t), ln: 'GM', age: 40 + t.id };
function gmCases(R) {
  const z = f => { const v = L.teams.map(f), m = avg(v, x => x), sd = Math.sqrt(avg(v, x => (x - m) ** 2)) || 1; return v.map(x => (x - m) / sd); };
  const val = z(t => { const a = roster(t.id).filter(p => p.con); return sum(a, market) / Math.max(1, sum(a, p => p.con.sal)); }), rk = z(t => sum(roster(t.id).filter(p => p.exp === 0 && p.dr?.y === L.year), p => Math.max(0, raw(p) - 1.6)));
  return L.teams.filter(t => winPct(t) > .5).map(t => { const up = t.lp === undefined ? 0 : winPct(t) - clamp(t.lp, 0, 1), sd = R.seeds[t.conf].indexOf(t); return { id: 6000 + t.id, tid: t.id, conf: t.conf, gm: 1, up: Math.round(up * played(t)), v: val.filter(x => x > val[t.id]).length + 1, r: rk.filter(x => x > rk[t.id]).length + 1, d: clamp(val[t.id], -2, 2) * .17 + clamp(rk[t.id], -2, 2) * .12, w: (winPct(t) - .5) * 1.5 + (sd === 0 ? .12 : sd < 4 ? .06 : sd > 6 ? -.35 : 0), s: clamp(up, -.2, .5) * .9 }; });
}
function gmReasons(c) { const t = T(c.tid), a = [], s = seedTalk(standings(t.conf).seeds.indexOf(t)); if (c.up >= 3) a.push(`${plural(c.up, 'more win')} than last year`); if (c.v <= 3) a.push(['The best value for money in the league', 'The second-best value for money', 'The third-best value for money'][c.v - 1]); if (c.r <= 3) a.push(['The best rookie class in the league', 'The second-best rookie class', 'The third-best rookie class'][c.r - 1]); if (a.length < 2) a.push(`${recStr(t)}${s ? ' and ' + s : ''}`); return a.slice(0, 2); }
function gmNominee(x) { const t = T(x.tid); return { c: gmFace(t), gm: 1, n: isMine(t.id) ? 'You' : gmName(t), tid: t.id, l: `${t.ab}, ${recStr(t)}`, st: [[t.w, 'Wins'], [money(capUsed(t.id)), 'Payroll'], [(x.up > 0 ? '+' : '') + x.up, 'Vs last yr']], why: gmReasons(x), pts: x.pts, fv: x.fv }; }

// ---- the All-Rookie team ----
function rookieTeam(F, merit) {
  const out = {}, a = Object.values(F).filter(f => f.p.exp === 0 && f.p.st.gp >= played(f.t) * .4).map(f => f.p).sort((x, y) => merit(y) - merit(x));
  for (const pos of POS) { const l = a.filter(p => p.pos === pos).slice(0, LIMIT[pos]); if (l.length) out[pos] = l.map(p => { p.ar = 1; return { n: full(p), t: T(p.tid).ab, id: p.id }; }); } return out;
}
function rookPage() {
  const rk = L.aw.x.rk, ab = T(me()).ab, n = sum(POS, x => (rk[x] || []).filter(a => a.t === ab).length), box = (t, ps) => pn(t, `<div class="apr ro1">${ps.flatMap(x => (rk[x] || []).map((a, i) => `<b>${i ? '' : x}</b><span class="${a.t === ab ? 'me' : ''}">${esc(a.n)} <i>${a.t}</i></span>`)).join('') || '<b></b><span class="dim">Nobody</span>'}</div>`);
  return stage({ t: 'The All-Rookie team', sub: n ? `${n} ${qbOnly() ? 'from your team' : 'of yours'} made it` : 'The best of the new class', foot: [btn('nightskip', 'Skip the show'), btn('nightnext', 'Next award', 'go')], body: () => `<div class="two">${box('Offense', OFF_POS)}${box('Defense and kicker', [...DEF_POS, 'K'])}</div>` });
}
// Pages that come between two awards: the rookies before the front office awards, the All-Pros before the big three.
const nightStop = (N, a) => !N.v || !a ? '' : !N.rk && L.aw?.x?.rk && awardOf(a.k).k === 'General manager' ? 'rk' : !N.pro && awardOf(a.k).k === (L.aw?.x?.rk ? 'Defensive player' : 'Coach') ? 'pro' : '';

// ---- the Pro Bowler rosters and the skills contest ----
const SKILLS = [ // name, who enters, the rating that decides it, his number for a rating of 1 to 10, how much luck, lower wins
  ['Fastest man', ['WR', 'RB', 'DB', 'TE'], 'spd', v => 4.66 - level('spd', v) * .042, .035, 'in the 40', 2, 1], ['Longest throw', ['QB'], 'arm', v => armDistance(v), 1.5, 'yards', 0], ['Best hands', ['WR', 'TE', 'RB'], 'hnd', v => 11 + v * .8, 1.6, 'of 20 caught one-handed', 0],
  ['Strongest man', ['OT', 'IOL'], 'str', v => 18 + v * 2, 2.6, 'bench reps', 0], ['Longest kick', ['K'], 'leg', v => 50 + v * 1.8, 2, 'yards', 0]];
function skillsNight() {
  const all = [0, 1].flatMap(c => POS.flatMap(x => L.stars.c[c][x])).map(P).filter(p => p && healthy(p));
  L.stars.sk = SKILLS.map(([n, who, k, f, luck, u, dec, low1]) => { const a = all.filter(p => who.includes(p.pos)).map(p => [p, f(p.att[k] ?? 4) + clamp(gauss(0, luck), -2 * luck, 2 * luck)]).sort((x, y) => low1 ? x[1] - y[1] : y[1] - x[1]), w = a[0]; if (!w) return null; if (inMe(w[0])) w[0].morale = clamp(w[0].morale + 3, 0, 100); const v = n === 'Best hands' ? Math.min(20, w[1]) : w[1]; return { n, id: w[0].id, p: nm(w[0]), t: T(w[0].tid).ab, v: `${v.toFixed(dec)} ${u}` }; }).filter(Boolean);
}
function starCard() {
  const S = L.stars, mine = myStars(), my = T(me()).conf, k = UI.sub.asc || 'mine', other = c => { buildStars(); return [...new Set([...POS.flatMap(x => STAR_TEAM[c].lu[x]).filter(p => !p.rand), ...POS.flatMap(x => S.c[c][x]).map(P).filter(Boolean)])]; }, past = L.asl || [];
  const row = p => `<button class="tl ${inMe(p) ? 'me' : ''}" data-a="p|${p.id}"><em>${spotOf(p)}</em>${p.tid >= 0 ? helmet(T(p.tid), 20) : '<i></i>'}<span>${esc(full(p))}</span><em class="w2">${S.c[T(p.tid)?.conf]?.[p.pos]?.includes(p.id) ? '' : 'Alt. · '}${healthy(p) ? stars(p) + '★' : 'Hurt'}</em></button>`;
  const note = '<p class="dim ctr">Conference exhibition: healthy selections rotate into the game, including title-game players. Unavailable selections are replaced by alternates. No injuries or regular-season stats.</p>';
  return page({ t: 'Pro Bowl', sub: `${CONFS[0]} against ${CONFS[1]}`, r: dateChip(), foot: [btn('starsim', 'Sim Pro Bowl'), btn('starplay', `Play for the ${CONFS[my]}`, 'go')], body: (w, h, port) => {
    const top = tabs('asc', [['mine', qbOnly() ? 'Your team' : 'Yours'], ['0', CONFS[0]], ['1', CONFS[1]], ...(S.sk || past.length ? [['sk', port ? 'Skills' : 'Skills contest']] : [])], k); h -= tabH(port);
    if (k === '0' || k === '1') { const a = other(+k); return top + scroller('asr', h, `<div class="two">${pn('Offense', a.filter(p => OFF_POS.includes(p.pos)).map(row).join(''))}${pn('Defense and kicker', a.filter(p => !OFF_POS.includes(p.pos)).map(row).join(''))}</div>`); }
    if (k === 'sk') return top + scroller('ask', h, `<div class="two">${pn('Skills contest', (S.sk || []).map(x => `<button class="as ${P(x.id) && inMe(P(x.id)) ? 'me' : ''}" data-a="p|${x.id}"><span><strong>${esc(x.p)} ${x.t}</strong><small>${x.n}, ${x.v}</small></span></button>`).join('') || '<p class="dim">Not held this year.</p>')}${pn('Past games', past.length ? past.slice(0, 8).map(x => line(x.y, `${esc(x.s)}${x.m ? `, MVP ${esc(x.m)}` : ''}`)).join('') : '<p class="dim">This is the first one.</p>')}</div>`);
    return top + (mine.length ? pgrid('ast', mine, w, h - 3, () => ({})) + note : `<p class="none">${qbOnly() ? 'Nobody from your team' : 'None of your players'} made it, but you can still run the offense for your conference.</p>${note}`);
  } });
}
Object.assign(ACT, { plaque });
