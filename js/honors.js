// Honors: the Pro Bowl, the Hall of Fame, your legends and the achievements.

// ---- awards night ----
// The voting is in awards.js and the show itself in night.js.
const seasonLine = (p, s = p.st) => { const f = k => (s[k] || 0).toLocaleString('en-US'), tot = () => ((s.ry || 0) + (s.rcy || 0)).toLocaleString('en-US'), td = () => (s.rtd || 0) + (s.rctd || 0); return { QB: `${f('pc')} completions, ${f('py')} yards, ${f('ptd')} TD`, RB: `${tot()} yards, ${td()} TD`, WR: `${tot()} yards, ${td()} TD`, TE: `${tot()} yards, ${td()} TD`, DL: `${f('sk')} sacks, ${f('tk')} tackles`, LB: `${f('tk')} tackles, ${f('sk')} sacks`, DB: `${f('int')} picks, ${f('tk')} tackles`, K: `${f('fgm')} field goals` }[p.pos] || `${f('gp')} games`; };
const nightOn = () => L.night && !L.night.done && L.night.y === L.year && (L.phase === 'off' || L.phase === 'post' && (L.round === 3 || L.night.i >= 0));
const starsOn = () => L.stars && !L.stars.done && L.stars.y === L.year && L.phase === 'post' && L.round === 3;
const myStars = () => L.stars ? POS.flatMap(x => L.stars.c[T(me()).conf][x]).map(P).filter(p => p && inMe(p)) : [];
const honorsBar = () => { const m = (a, s, t) => `<button class="msg" data-a="${a}">${icon('fa', 30)}<span class="grow"><small>${s}</small>${t}</span><u>Open</u></button>`; return nightOn() ? m('night', 'Tonight', 'Awards night') : starsOn() ? m('starcard', `${myStars().length} ${qbOnly() ? 'from your team' : 'of yours'} made it`, 'The Pro Bowl') : ''; };

// ---- the Pro Bowl: the best of each conference, played for fun before the title game ----
const PB_LIMIT = { QB:3, RB:3, TE:2, WR:4, OT:3, IOL:4, DL:6, LB:4, DB:6, K:1 };
function pickStars(sc) {
  const c = [0,1].map(cf => Object.fromEntries(POS.map(pos => {
    const list = Object.values(L.pl).filter(p => p.tid >= 0 && T(p.tid).conf === cf && p.pos === pos && p.st.gp > 6).sort((a,b) => sc(b)-sc(a));
    let chosen = ['DL','DB'].includes(pos) ? NAT[pos].flatMap(sp => list.filter(p => p.spot === sp).slice(0,3)) : list.slice(0, PB_LIMIT[pos]);
    return [pos, chosen.map(p => { p.as = (p.as || 0) + 1; (p.pb || (p.pb = [])).push(L.year); return p.id; })];
  })));
  L.stars = { y: L.year, c }; L.pbLast = { y: L.year, c: pbSheets(c) }; const n = myStars(); if (n.length) { news(`${n.length > 1 ? n.length : 'One'} ${qbOnly() ? 'from your team' : 'of your players'} ${n.length > 1 ? 'are Pro Bowlers' : 'is a Pro Bowler'}: ${n.map(nm).join(', ')}.`, { big: 1 }); for (const p of n) p.morale = clamp(p.morale + 4, 0, 100); }
  if (typeof skillsNight === 'function') skillsNight();
}
// The two Pro Bowl teams as plain names, kept after the next season clears the game: { pos: [{ n, id, ab }] } for each conference.
const pbSheets = c => c.map(x => Object.fromEntries(POS.map(pos => [pos, (x[pos] || []).map(P).filter(Boolean).map(p => ({ n: full(p), id: p.id, ab: T(p.tid)?.ab || 'FA' }))])));
function buildStars() {
  const out = new Set(L.bracket && L.round === 3 ? L.bracket.flatMap(g => [g.h,g.a]) : []);
  [0, 1].forEach(c => {
    const mine = L.teams.filter(t => t.conf === c), lu = {};
    for (const pos of POS) {
      const eligible = p => p && healthy(p) && p.tid >= 0 && T(p.tid).conf === c ;
      const chosen = L.stars.c[c][pos].map(P).filter(eligible).sort((a,b)=>Number(b.tid===me())-Number(a.tid===me()));
      const more = Object.values(L.pl).filter(p => eligible(p) && p.pos === pos && !chosen.includes(p)).sort((x,y) => seasonWorth(y) - seasonWorth(x));
      const a = [...chosen, ...more]; const got = [];
      const slots = ['DL','DB'].includes(pos) ? NAT[pos].map(sp => [sp,2]) : [['',LIMIT[pos]]];
      for (const [sp,n] of slots) {
        let count = 0;
        for (const q of a.filter(p => !got.includes(p) && (!sp || p.spot === sp))) { got.push(q); if (++count === n) break; }
        while (count < n) { const q = a.find(p => !got.includes(p)); if (!q) break; got.push(q); count++; }
      }
      // Extremely depleted conferences use the best healthy players even if a title-game player must fill in.
      while(got.length < LIMIT[pos]) { const q = Object.values(L.pl).filter(p => p.tid >= 0 && T(p.tid).conf === c && p.pos === pos && healthy(p) && !got.includes(p)).sort((x,y) => raw(y)-raw(x))[0]; if (!q) break; got.push(q); }
      while (got.length < LIMIT[pos]) got.push(randomGuy(pos, got.length));
      lu[pos] = got;
    }
    const best = mine.filter(t => !out.has(t.id)).sort((a,b) => winPct(b)-winPct(a))[0] || mine[0];
    STAR_TEAM[c] = { id: 32+c, city: CONFS[c], name: 'Pro Bowl', ab: CONFS[c].slice(0,3).toUpperCase(), c1: ['#b3202c','#1f4ea1'][c], c2: ['#ffffff','#ffd23f'][c], conf:c, div:9, w:0,l:0,t:0,coach:best.coach,oc:best.oc,dc:best.dc, rb:{split:50},lu, pbBase: Object.fromEntries(POS.map(pos=>[pos,lu[pos].map(p=>p.id)])) };
  });
}
function starDone(G, quiet) {
  const w = G.sc[0] === G.sc[1] ? -1 : G.sc[0] > G.sc[1] ? 0 : 1, win = w < 0 ? null : T(w ? G.a : G.h), S = L.stars || {}; S.done = 1; const side = id => 32 + (P(id)?.tid >= 0 ? T(P(id).tid).conf : 0); // by the side he played for: he may have changed teams since
  const b = Object.keys(G.box).filter(id => P(id) && (!win || side(id) === win.id)).map(id => [P(id), impact(P(id), G.box[id])]).sort((x, y) => y[1] - x[1])[0]; if (b) { S.mvp = b[0].id; b[0].asm = (b[0].asm || 0) + 1; if (inMe(b[0])) b[0].morale = clamp(b[0].morale + 8, 0, 100); }
  S.r = win ? `${win.city} wins the Pro Bowl ${Math.max(...G.sc)}-${Math.min(...G.sc)}` : `The Pro Bowl ends ${G.sc[0]}-${G.sc[1]}`; (L.asl || (L.asl = [])).unshift({ y: L.year, s: win ? `${win.city} ${Math.max(...G.sc)}-${Math.min(...G.sc)}` : `Tied ${G.sc[0]}-${G.sc[1]}`, m: b ? nm(b[0]) : '' }); if (L.asl.length > 20) L.asl.pop(); news(`${S.r}.${b ? ` ${full(b[0])} (${T(b[0].tid)?.ab || 'FA'}) is the game's MVP.` : ''}`, { p: b?.[0].id, big: 1 });
  if (quiet) return; if (G.played && win?.id === 32 + T(me()).conf) unlock('asg');
  const l = { h: G.h, a: G.a, sc: G.sc, line: G.line, x: S.r, ...boxLines(G, side) }; save(); render(); boxCard(l);
}

// ---- Hall of Fame and your legends ----
const countAw = (p, x) => (p.aw || []).filter(a => a.includes(x) || (x === 'Blocker' && a.includes('Protector of the Year'))).length;
const hofScore = p => countAw(p, 'MVP') * 9 + (countAw(p, 'Offensive player') + countAw(p, 'Defensive player')) * 5 + countAw(p, 'rookie') * 2 + countAw(p, 'Blocker') * 4 + countAw(p, 'Comeback') + (p.ap || 0) * 3 + (p.ap2 || 0) + (p.as || 0) * 1.3 + (p.rg || 0) * 2 + (p.asm || 0) + (p.cw || 0) * .9 + (p.tm || 0) * 2;
function retireTo(p) { // called for everyone who retires
  const mine = p.car.filter(c => (c.t === me() && !c.e) || c.mine).length + (p.car[0]?.my || 0), sc = Math.round(hofScore(p) * 10) / 10, hall = sc >= HALL_CASE, legend = mine >= 3 && (sc >= 16 || (p.pk || raw(p)) >= 3.4 || (p.ap || 0) > 0); if (!hall && !legend) return;
  const s = addSt(p.car.map(c => c.s)), c = typeof comp === 'function' ? comp(p) : null, x = { id: p.id, fn: p.fn, ln: p.ln, pos: p.pos, spot: p.nat, num: p.num, sk: p.sk, age: p.age, tid: p.car.at(-1)?.t >= 0 ? p.car.at(-1).t : p.lastTid ?? p.tid, y: L.year, exp: p.exp, s: seasonLine(p, s), g: s.gp || 0, ap: p.ap || 0, as: p.as || 0, rg: p.rg || 0, mvp: countAw(p, 'MVP'), aw: (p.aw || []).length, my: mine, cn: c?.name, hall: 0, sc, aws: p.aw, st: statTiles(p, s), tm: p.tms || [], tid: p.tid >= 0 ? p.tid : p.tms?.at(-1) ?? (p.car.at(-1)?.t >= 0 ? p.car.at(-1).t : p.lastTid ?? -1) }, top = p.car.filter(c => c.y).sort((a, b) => seasonWorth(p, b.s) - seasonWorth(p, a.s))[0];
  if (top) x.bs = [top.y, seasonLine(p, top.s)]; if (hall) x.bl = { n: 0, pct: 0 };
  if (legend) x.tid = me(); if (legend && !L.auto) later('goodbye', { h: x.id }, 0); (L.hof || (L.hof = [])).unshift(x); if (L.hof.length > 140) { let i = L.hof.findLastIndex(z => !z.hall && !z.bl && !z.rn); if (i < 0) i = L.hof.findLastIndex(z => !(z.my >= 3)); L.hof.splice(i < 0 ? L.hof.length - 1 : i, 1); }
}
const hofCard = x => `<div class="hof"><div class="hf" data-a="plaque|${x.id}" style="background-color:${POS_COL[x.pos]}">${face(x)}</div><div class="grow"><b>${esc(x.fn)} ${esc(x.ln)} ${inHall(x) ? '<i class="flag">★</i>' : ''}</b><small>${spotOf(x)}, ${T(x.tid).ab}, ${x.exp} seasons, retired ${x.y}</small><small>${x.s}</small><small>${[x.mvp && `${x.mvp} MVP`, x.ap && `${x.ap} All-Pro`, x.as && `${x.as} Pro Bowler`, x.rg && `${x.rg} ring${x.rg > 1 ? 's' : ''}`].filter(Boolean).join(', ') || 'No honors'}${x.cn && typeof comp === 'function' ? `. Played like ${esc(x.cn)}` : ''}</small></div>${x.my >= 3 ? x.rn ? `<em class="num0">${x.num}</em>` : btn('retnum|' + x.id, `Retire ${x.num}`, 'sm') : ''}</div>`;
// A retired number is never worn again by one of your players.
function fixNumbers() { const rn = T(me()).rn || []; if (rn.length) for (const p of roster(me())) { let n = 0; while (rn.includes(p.num) && n++ < 60) p.num = n > 40 ? ri(1, 99) : jersey(p.pos); } }

// ---- achievements ----
// w: when it is checked. game: after a game you played or simmed, season: when a season ends, any: after every step. c holds the facts.
const boxTop = (c, k) => Math.max(0, ...Object.values(c.mine).map(b => b[k] || 0)), boxSum = (c, k) => sum(Object.values(c.mine), b => b[k] || 0);
const wins = () => T(me()).w + sum(L.legacy.filter(x => !(x.y === L.year && L.phase !== 'pre')), x => +x.r.split('-')[0]), titles = () => L.legacy.filter(x => x.f === 'Champions').length;
const ACHV = [
  ['win1', 'First of many', 'Win a game', 'game', c => c.won], ['big', 'Blowout', 'Win by 30 or more', 'game', c => c.d >= 30], ['fifty', 'Half a hundred', 'Score 50 points in a game', 'game', c => c.a >= 50], ['shut', 'Shutout', 'Win without giving up a point', 'game', c => c.won && c.b === 0],
  ['one', 'By a nose', 'Win by a single point', 'game', c => c.d === 1], ['back14', 'Never out of it', 'Win after trailing by 14', 'game', c => c.won && c.down >= 14], ['back21', 'The great escape', 'Win after trailing by 21', 'game', c => c.won && c.down >= 21], ['ot', 'Bonus football', 'Win in overtime', 'game', c => c.won && c.ot],
  ['py300', 'Air show', 'Throw for 300 yards in a game', 'game', c => boxTop(c, 'py') >= 300], ['py450', 'Sky is the limit', 'Throw for 450 yards in a game', 'game', c => boxTop(c, 'py') >= 450], ['td5', 'Five alive', 'Throw 5 touchdowns in a game', 'game', c => boxTop(c, 'ptd') >= 5], ['perf', 'Perfect day', 'Complete every pass, with at least 10', 'game', c => Object.values(c.mine).some(b => b.pa >= 10 && b.pc === b.pa)],
  ['ry150', 'Workhorse', 'Run for 150 yards with one player', 'game', c => boxTop(c, 'ry') >= 150], ['ry200', 'Unstoppable', 'Run for 200 yards with one player', 'game', c => boxTop(c, 'ry') >= 200], ['rtd3', 'Hat trick', 'Run for 3 touchdowns with one player', 'game', c => boxTop(c, 'rtd') >= 3],
  ['rcy150', 'Cannot be covered', 'Catch 150 yards with one player', 'game', c => boxTop(c, 'rcy') >= 150], ['rctd3', 'Triple catch', 'Catch 3 touchdowns with one player', 'game', c => boxTop(c, 'rctd') >= 3], ['deep', 'Gone', 'Score or gain on a catch of 60 yards', 'game', c => boxTop(c, 'rclg') >= 60], ['long', 'Off to the races', 'Break a run of 50 yards', 'game', c => boxTop(c, 'rlg') >= 50],
  ['fg55', 'Big leg', 'Make a field goal from 55 or more', 'game', c => boxTop(c, 'fgl') >= 55], ['sk6', 'Meet at the quarterback', 'Your defense gets 6 sacks in a game', 'game', c => boxSum(c, 'sk') >= 6], ['int3', 'Ball hawks', 'Your defense gets 3 interceptions in a game', 'game', c => boxSum(c, 'int') >= 3], ['noint', 'Clean sheet', 'Win with 3 passing touchdowns and no interceptions', 'game', c => c.won && boxTop(c, 'ptd') >= 3 && !boxSum(c, 'pin')],
  ['rival', 'Bragging rights', 'Beat a division rival', 'game', c => c.won && c.rival], ['legend', 'Legendary', 'Win a game you played on Legend or GOAT', 'game', c => c.won && c.played && dLv() >= 3], ['immo', 'Living forever', 'Win a game you played on GOAT', 'game', c => c.won && c.played && dLv() === 4], ['snow', 'Snow day', 'Win a game you played in the snow', 'game', c => c.won && c.played && c.wx === 'snow'], ['aud', 'Changed my mind', 'Score a touchdown on a route or play you changed', 'game', c => c.audTd], ['simd', 'Hands off', 'Win a game you simmed', 'game', c => c.won && !c.played],
  ['po', 'January football', 'Make the playoffs', 'season', c => c.in], ['div', 'Kings of the division', 'Win your division', 'season', c => c.seed >= 0 && c.seed < 4], ['seed1', 'Home field', 'Earn the first seed', 'season', c => c.seed === 0], ['sweep', 'Swept the division', 'Go 6-0 against your rivals', 'season', c => T(me()).dw === 6 && T(me()).dl === 0], ['ten', 'Double digits', 'Win 10 games in a season', 'season', c => T(me()).w >= 10], ['perf17', 'Perfect season', 'Finish 17-0', 'season', c => T(me()).w === 17],
  ['ring', 'Champions', 'Win the championship', 'season', c => c.champ], ['ring2', 'Back to back', 'Win two championships in a row', 'season', c => c.champ && L.legacy.at(-2)?.f === 'Champions'], ['ring3', 'Dynasty', 'Win three championships', 'season', () => titles() >= 3], ['ring5', 'One for each finger', 'Win five championships', 'season', () => titles() >= 5], ['ringl', 'Hardest road', 'Win it all with gameplay on Legend or GOAT', 'season', c => c.champ && dLv() >= 3], ['ringi', 'Nothing left to prove', 'Win it all with gameplay on GOAT', 'season', c => c.champ && dLv() === 4], ['ringg', 'Master of the deal', 'Win it all with trades and contracts on Legend or GOAT', 'season', c => c.champ && L.gd >= 3],
  ['udqb', 'Nobody wanted him', 'Win it all with an undrafted quarterback', 'season', c => c.champ && lineup(me()).QB[0].dr?.r > 3 && !lineup(me()).QB[0].dr?.n], ['worst', 'Worst to first', 'Win 11 games after winning 5 or fewer the year before', 'season', c => T(me()).w >= 11 && +(L.legacy.at(-2)?.r.split('-')[0] ?? 9) <= 5], ['mvp', 'The best there is', 'Have the MVP on your team', 'season', () => L.aw?.MVP?.tid === me()], ['roty', 'Instant impact', 'Have a rookie of the year', 'season', () => ['Offensive rookie', 'Defensive rookie'].some(k => L.aw?.[k]?.tid === me())], ['pro5', 'All-Pro factory', 'Have 5 All-Pros in one season', 'season', () => sum(POS, x => (L.aw?.pro?.[x] || []).filter(a => P(a.id) && inMe(P(a.id))).length) >= 5], ['as8', 'Star power', 'Have 8 Pro Bowlers in one season', 'season', () => myStars().length >= 8],
  ['goal', 'Promise kept', 'Meet a bigger goal you promised the owner', 'season', () => L.card?.goal?.ok && L.card.goal.bold], ['gm1', 'Best in the business', 'Rank first among general managers', 'season', () => L.card?.gm === 1], ['aaa', 'Straight A', 'Get four A grades on a report card', 'season', () => L.card && ['season', 'trades', 'rookies', 'deals'].every(k => L.card[k] === 'A')], ['y5', 'Settling in', 'Finish 5 seasons', 'season', () => L.legacy.length >= 5], ['y15', 'Lifer', 'Finish 15 seasons', 'season', () => L.legacy.length >= 15],
  ['krtd', 'House call', 'Take a kickoff all the way back', '', null], ['c0', 'From nothing', 'Make the playoffs after the 0-17 start', 'season', c => L.chal === 1 && c.in], ['cc', 'Out of the hole', 'Win it all after the no cap start', 'season', c => L.chal === 2 && c.champ], ['cq', 'One more ring', 'Win it all with the 36-year-old from the last ride start', 'season', c => L.chal === 3 && c.champ && lineup(me()).QB[0].age >= 36],
  ['w50', 'Fifty wins', 'Win 50 games in your career', 'any', () => wins() >= 50], ['w100', 'Hundred wins', 'Win 100 games in your career', 'any', () => wins() >= 100], ['trade', 'Wheeling', 'Make a trade', 'any', () => (L.tlog || []).length > 0], ['steal', 'Highway robbery', 'Win a trade by a mile', 'any', () => (L.tlog || []).some(t => t.gave > 15 && t.got > t.gave * 1.4)], ['five', 'Superstar', 'Have a player rated 97 or better', 'any', () => roster(me()).some(p => polOverall(p) >= 97)], ['gem', 'Diamond in the rough', 'Have an undrafted player rated 88 or better', 'any', () => roster(me()).some(p => p.dr?.r > 3 && polOverall(p) >= 88)],
  ['cap', 'To the penny', 'Start a season within 0.5M of the cap', 'kick', () => capRoom(me()) >= 0 && capRoom(me()) <= .5], ['cheap', 'Bargain bin', 'Start a season with 50M of cap room', 'kick', () => capRoom(me()) >= 50], ['rep', 'Household name', 'Reach a reputation of 90', 'any', () => L.rep >= 90], ['happy', 'Good vibes', 'Get team morale to 90%', 'any', () => avg(roster(me()), p => p.morale) >= 90], ['staff', 'Brain trust', 'Have two coordinators with a skill of 8 or more', 'any', () => T(me()).oc?.sk >= 8 && T(me()).dc?.sk >= 8],
  ['tree', 'Coaching tree', 'Lose a coach to a head coaching job', 'any', () => L.tree.length > 0], ['num', 'In the rafters', 'Retire a number', 'any', () => (T(me()).rn || []).length > 0], ['hof', 'Immortal', 'See one of your players enter the Hall of Fame', 'season', () => (L.hof || []).some(x => x.hall && x.my >= 3 && (x.hy || x.y) === L.year)], ['asg', 'Best of the best', 'Win the Pro Bowl yourself', '', null],
  ['gmy', 'Front office genius', 'Be voted general manager of the year', 'season', () => L.aw?.x?.gm?.tid === me()], ['aw3', 'Full table', 'Win three awards on one awards night', 'season', () => awWon(L.night) >= 3], ['ap5', 'Stacked', 'Have five first-team All-Pros in a season', 'season', () => proMine(L.aw) >= 5], ['unan', 'No argument', 'Have an MVP on your team by a unanimous vote', 'season', () => { const a = L.night?.list.find(x => x.k === 'Most valuable player'), w = a?.nom[a.w]; return w?.tid === me() && w.fv === VOTERS; }], ['rk3', 'Youth movement', 'Put three players on the All-Rookie team', 'season', () => rookMine(L.aw) >= 3], ['g95', 'Best in the business end', 'Have a player with a season grade of 95', 'season', () => grades().some(x => x.g >= 95 && inMe(P(x.id)))],
  ['ten10', 'Ten out of ten', 'Have a player with a game score of 10', 'game', c => Object.keys(c.mine).some(id => gameScore(P(id).pos, c.mine[id]) === 10)], ['fg60', 'From another zip code', 'Make a field goal from 60 or more', 'game', c => boxTop(c, 'fgl') >= 60], ['aw25', 'Crowded shelf', 'Fill the trophy room with 25 awards', 'season', () => trophies().aw.length >= 25], ['skl', 'Show off', 'Have a player win a skills contest', 'season', () => (L.stars?.sk || []).some(x => P(x.id) && inMe(P(x.id)))], ['hof3', 'Wing of your own', 'Have three of your players in the Hall of Fame', 'season', () => (L.hof || []).filter(x => x.hall && x.my >= 3).length >= 3],
].map(([id, n, d, w, f]) => ({ id, n, d, w, f }));
// How far along the countable ones are, and which kind each one is.
const ACH_PROG = { w50: () => [wins(), 50], w100: () => [wins(), 100], ring3: () => [titles(), 3], ring5: () => [titles(), 5], y5: () => [L.legacy.length, 5], y15: () => [L.legacy.length, 15], rep: () => [Math.round(L.rep), 90], happy: () => [Math.round(avg(roster(me()), p => p.morale)), 90], ten: () => [T(me()).w, 10], aw25: () => [trophies().aw.length, 25], hof3: () => [(L.hof || []).filter(x => x.hall && x.my >= 3).length, 3] };
const ACH_KIND = [['', 'All'], ['game', 'Games'], ['season', 'Seasons'], ['any', 'Career'], ['left', 'To do']], achKind = a => a.w === 'game' || ['krtd', 'asg'].includes(a.id) ? 'game' : a.w === 'season' ? 'season' : 'any';
const awWon = N => N?.y === L.year ? N.list.filter(a => a.nom[a.w].tid === me()).length : 0, inTeam = s => sum(POS, x => (s?.[x] || []).filter(a => a.t === T(me()).ab).length), proMine = a => inTeam(a?.pro), rookMine = a => inTeam(a?.x?.rk);
// Unlocked ones count for every franchise on this device; each franchise also remembers its own, so a backup keeps them.
const ACH_KEY = 'rb2-ach', achAll = () => { try { return { ...JSON.parse(localStorage.getItem(ACH_KEY)), ...L?.ach }; } catch (e) { return { ...L?.ach }; } };
function unlock(id) { if (L.auto) return; const A = L.ach || (L.ach = {}); if (A[id]) return; const all = achAll(), old = all[id]; A[id] = { y: L.year, t: T(me()).ab }; all[id] ??= A[id]; try { localStorage.setItem(ACH_KEY, JSON.stringify(all)); } catch (e) {} if (!old) { UI.won = [...(UI.won || []), ACHV.find(a => a.id === id).n]; clearTimeout(UI.wonT); UI.wonT = setTimeout(showWon, 500); } }
function showWon() { const a = UI.won || []; UI.won = []; if (!a.length) return; toast(a.length > 3 ? `${a.length} achievements unlocked. See League, History` : `Achievement${a.length > 1 ? 's' : ''} unlocked: ${a.join(', ')}`); SND.play('prize'); }
// What the front office does is not yours to earn as a player or a coach.
const ACH_GM = new Set(['ringg', 'goal', 'gm1', 'aaa', 'trade', 'steal', 'cap', 'cheap', 'staff', 'tree', 'num', 'gmy']), achFits = a => !L || runsTeam() || !ACH_GM.has(a.id);
function checkAch(w, c = {}) { if (L.auto) return; for (const a of ACHV) if (achFits(a) && a.w === w && a.f && !L.ach?.[a.id]) { let ok = false; try { ok = a.f(c); } catch (e) {} if (ok) unlock(a.id); } }
function gameFacts(g, G) { // everything the game achievements look at
  const m = g.h === me() ? 0 : 1, a = G.sc[m], b = G.sc[1 - m], mine = {}; for (const id in G.box) if (P(id)?.tid === me()) mine[id] = G.box[id];
  return { a, b, d: a - b, won: a > b, mine, ot: G.q > 4, played: !!G.played, wx: G.wx, audTd: !!G.audTd, rival: isRival(g), down: Math.max(0, ...G.log.map(l => l.sc[1 - m] - l.sc[m])) };
}
function seasonFacts() { const s = L.seeds.flat(), i = L.seeds[T(me()).conf].indexOf(me()); return { in: s.includes(me()), seed: i, champ: L.champ === me() }; }

// ---- the pages under League, History ----
const teamLabel = t => t.id > 31 ? tname(t) : t.name; // both Pro Bowler teams share a name
const histTabs = port => [['', 'Career'], ['sea', 'Seasons'], ['room', port ? 'Trophies' : 'Trophy room'], ['hof', port ? 'Hall' : 'Hall of Fame'], ['leg', port ? 'Legends' : 'Your legends'], ['ach', port ? 'Goals' : 'Achievements']];
function honorsPage(k, w, h, port) {
  if (k === 'room') return roomPage(w, h, port); if (k === 'sea') return seasonsPage(w, h, port);
  if (k === 'hof') return hallPage1(w, h, port);
  if (k === 'ach') {
    const all = achAll(), fit = ACHV.filter(achFits), n = fit.filter(a => all[a.id]).length, kd = UI.sub.ak || '', list = fit.filter(a => !kd || (kd === 'left' ? !all[a.id] : achKind(a) === kd));
    return tabs('ak', ACH_KIND, kd).replace('class="tabs', 'class="tabs one') + `<div class="achb"><span>${n} of ${fit.length} on this device</span>${bar(n, fit.length)}</div>` + scroller('ach', h - tabH(port) - 2.6, `<div class="achs">${list.sort((a, b) => !!all[b.id] - !!all[a.id]).map(a => { const x = all[a.id], g = !x && ACH_PROG[a.id]?.(); return `<div class="ach ${x ? 'on' : ''}"><b>${a.n}</b><small>${a.d}</small>${x ? `<em>${x.t} ${x.y}</em>` : g ? `<u>${bar(g[0], g[1])}${Math.min(g[0], g[1])}/${g[1]}</u>` : ''}</div>`; }).join('')}</div>`);
  }
  const a = (L.hof || []).filter(x => x.my >= 3); return a.length ? scroller(k, h, `<div class="hofs">${a.map(hofCard).join('')}</div>`) : `<p class="none">Good players who spend three seasons or more with you are remembered here when they retire. You can retire their numbers.</p>`;
}
Object.assign(ACT, {
  starcard: () => screen(starCard), starsim() { closeModal(); buildStars(); starDone(simOut(newGame(32, 33, {}))); }, starplay() { closeModal(); buildStars(); Game.start({ h: 32, a: 33, star: 1 }); },
  retnum(id) { const x = L.hof.find(z => z.id === +id); if (!x) return; hangNumber(x); redo(); toast(`Number ${x.num} is retired.`); },
});
