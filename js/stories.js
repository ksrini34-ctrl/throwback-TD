// Storylines. Each story has a condition, text and choices. Inbox items only store the key and data, so saves stay simple.
const mor = (p, d) => { if (p) p.morale = clamp(p.morale + d, 0, 100); };
const teamMor = d => roster(me()).forEach(p => mor(p, d));
const coach = () => T(me()).coach;
const starters = () => roster(me()).filter(p => !p.res && healthy(p));
const some = f => { const a = roster(me()).filter(f); return a.length ? pick(a) : null; };
const S = {
  role: {
    w: 3, find: () => { const p = some(p => p.res && healthy(p) && p.morale < 52 && !promiseFor(p.id, 'start')); return p && { p: p.id }; },
    t: d => `${full(P(d.p))} is tired of reserve`, b: d => { const p = P(d.p); return p.exp < 3 ? `"I know I'm young, but I need to know there is a plan for me."` : `"I did not come here to watch." He wants to know where he fits.`; },
    o: [['Promise he starts by next season', 'He stays patient if you keep it', d => { promise(d.p, 'start', { y: L.year + 1, w: 3 }); mor(P(d.p), 18); return 'He buys in. He must be active by Week 3 next season.'; }], ['Explain the plan honestly', 'Works better on young players', d => { const p = P(d.p); if (chance(p.exp < 3 ? .8 : .5)) { mor(p, 10); return 'He respects the honesty.'; } mor(p, -8); return 'He has heard that speech before.'; }], ['Put him on the trade block', 'Teams will start calling', d => { const p = P(d.p); p.blk = true; mor(p, 4); return 'He is on the block.'; }]],
  },
  touches: {
    w: 2, find: () => { const p = some(p => !p.res && healthy(p) && ['WR', 'RB', 'TE'].includes(p.pos) && raw(p) >= 3 && L.week > 3 && ((p.st.tg || 0) + (p.st.ra || 0)) / L.week < (p.pos === 'RB' ? 10 : 5.5)); return p && { p: p.id }; },
    t: d => `${full(P(d.p))} wants the ball more`, b: d => { const p = P(d.p); return `He has ${(p.st.tg || 0)} targets and ${(p.st.ra || 0)} carries through ${L.week} weeks. "Look at the tape. I'm open."`; },
    o: [['Feature him in the game plan', 'He gets a boost and feels heard', d => { const p = P(d.p); p.boost = .6; mor(p, 14); coach().trust = clamp(coach().trust - 7, 0, 100); return 'The first play on Sunday is for him.'; }], ['Preach team first', 'Happy players take it better', d => { const p = P(d.p), ok = chance(p.morale / 100); mor(p, ok ? 3 : -12); return ok ? 'He nods and gets back to work.' : 'He unfollows the team account.'; }]],
  },
  feud: {
    w: 2, find: () => { const c = coach(), p = some(p => !p.res && raw(p) >= 3.3 && ((O_SCHEME[c.os][p.pos] || 0) < 0 || p.morale < 50)); return p && { p: p.id }; },
    t: d => `Coach ${coach().ln} and ${nm(P(d.p))} are feuding`, b: d => `They argued in front of the whole team about the ${coach().os} offense and effort in practice. Both want you to take a side.`,
    o: [['Back the coach', 'Coach trust up, player morale down', d => { mor(P(d.p), -20); coach().trust = clamp(coach().trust + 14, 0, 100); return 'The coach has the room. The player is stewing.'; }], ['Back the player', 'Player morale up, coach trust down', d => { mor(P(d.p), 16); coach().trust = clamp(coach().trust - 18, 0, 100); return 'The player feels heard. The coach feels undercut.'; }], ['Sit them both down', 'Best outcome, but it can blow up', d => { if (chance(.35 + coach().mot * .035)) { mor(P(d.p), 10); coach().trust = clamp(coach().trust + 6, 0, 100); teamMor(2); return 'They leave laughing. Crisis over.'; } mor(P(d.p), -12); coach().trust = clamp(coach().trust - 10, 0, 100); return 'It ends with a slammed door.'; }]],
  },
  need: {
    w: 1.4, find: () => { if (tradeClosed()) return null; const lu = lineup(me()), w = POS.filter(x => x !== 'K').map(pos => [pos, Math.min(...lu[pos].map(raw))]).sort((a, b) => a[1] - b[1])[0]; return w[1] < 2.3 ? { pos: w[0], s: w[1] } : null; },
    t: d => `Coach ${coach().ln} wants help at ${d.pos}`, b: d => `"I can scheme around a lot. I can't scheme around that." He wants a better ${d.pos} within four weeks.`,
    o: [['Promise to get one', 'Trust jumps now, then depends on you', d => { L.cneed = { pos: d.pos, s: d.s, w: L.week + 4, y: L.year }; coach().trust = clamp(coach().trust + 8, 0, 100); return `He is counting on you to upgrade ${d.pos} in the next four weeks.`; }], ['Tell him to coach up who we have', 'Trust drops a little', d => { coach().trust = clamp(coach().trust - 6, 0, 100); const p = roster(me()).filter(p => p.pos === d.pos)[0]; if (p) { grow(p, .1); return `Fine. He stays late with ${nm(p)}, who improves slightly.`; } return 'He walks out shaking his head.'; }]],
  },
  extend: {
    w: 2.5, find: () => coach().yrs <= 1 && L.week > 5 && !coach().asked ? {} : null, t: () => `Coach ${coach().ln} wants an extension`, b: () => `His deal ends after this season (${coach().w}-${coach().l} with you). ${winPct(T(me())) >= .5 ? 'Other teams are already asking around.' : 'He says he needs more time to turn this around.'}`,
    o: [['Extend him 3 years', 'He is locked in', () => { coach().yrs = 4; coach().trust = clamp(coach().trust + 16, 0, 100); return 'Signed. He tells the team the same day.'; }], ['Talk after the season', 'He may leave if you win and trust is low', () => { coach().asked = 1; coach().trust = clamp(coach().trust - 9, 0, 100); return 'He says he understands. He does not look like it.'; }]],
  },
  friends: {
    w: 1, find: () => { const a = some(p => !friendOf(p.id)), b = some(p => p !== a && !friendOf(p.id)); return a && b ? { p: a.id, q: b.id } : null; }, t: d => { const a = P(d.p), b = P(d.q), n = nm(a) === nm(b) ? full : nm; return `${n(a)} and ${n(b)} are inseparable`; }, b: () => `They carpool, share a playlist and bring out the best in each other. Trading or cutting one would hurt the other.`,
    o: [['Good to know', 'They become close friends', d => { L.links.push({ a: d.p, b: d.q, k: 'friend' }); mor(P(d.p), 5); mor(P(d.q), 5); return 'The locker room is better for it.'; }]],
  },
  fight: {
    w: 1.2, find: () => { const a = some(p => !p.res), b = some(p => p !== a); return a && b ? { p: a.id, q: b.id } : null; }, t: d => `${nm(P(d.p))} and ${nm(P(d.q))} fight at practice`, b: () => 'It started with a late hit and ended with helmets on the ground.',
    o: [['Fine them both', 'Order restored, small morale hit', d => { mor(P(d.p), -7); mor(P(d.q), -7); coach().trust = clamp(coach().trust + 4, 0, 100); return 'Practice is quiet the next day.'; }], ['Let the captain handle it', 'Works if you have a captain', d => { const c = some(p => p.cap === L.year && p.id !== d.p && p.id !== d.q); if (c) { teamMor(3); return `${nm(c)} gets them to hug it out.`; } teamMor(-3); return 'Nobody steps up. The tension lingers.'; }], ['Suspend the instigator a game', `Strong message`, d => { const p = P(d.p); p.susp = 1; mor(p, -14); mor(P(d.q), 6); return `${nm(p)} sits out the next game.`; }]],
  },
  breakout: {
    w: 1.3, find: () => { const p = some(p => p.age <= 25 && p.pot > raw(p) + .4 && healthy(p)); return p && { p: p.id }; }, t: d => `${full(P(d.p))} is breaking out`, b: d => `Coaches say something clicked for the ${P(d.p).age}-year-old ${spotOf(P(d.p))}. Extra reps now could speed it up.`,
    o: [['Give him extra reps', 'Big growth, less rest', d => { grow(P(d.p), .3); P(d.p).cond = clamp(P(d.p).cond - 12, 30, 100); mor(P(d.p), 8); return 'He is a different player this month.'; }], ['Let it come naturally', 'Steady growth', d => { grow(P(d.p), .15); mor(P(d.p), 3); return 'No rush. He keeps getting better.'; }]],
  },
  slump: {
    w: 1.2, find: () => { const p = some(p => { const s = p.st, w = Math.max(1, L.week - 1); return !p.res && healthy(p) && raw(p) >= 3 && L.week > 3 && (p.pos === 'QB' ? (s.pin || 0) > (s.ptd || 0) * .8 : p.pos === 'RB' ? (s.ra || 0) > 25 && s.ry / s.ra < 3.6 : ['WR', 'TE'].includes(p.pos) ? (s.rcy || 0) / w < 30 : p.pos === 'DL' ? !(s.sk > 0) : p.pos === 'DB' && !(s.int > 0) && !(s.pbu > 2)); }); return p && { p: p.id }; }, t: d => `${full(P(d.p))} is in a slump`, b: () => 'He is pressing, and the talk shows have noticed.',
    o: [['Back him in public', 'Morale up', d => { mor(P(d.p), 9); P(d.p).boost = chance(.6) ? .3 : -.3; return P(d.p).boost > 0 ? 'He plays loose again.' : 'It helped his mood, not his play.'; }], ['Extra film and practice', 'Fixes it, costs energy', d => { P(d.p).cond = clamp(P(d.p).cond - 14, 30, 100); P(d.p).boost = .35; return 'He finds the flaw. He is a little worn down.'; }], ['Say nothing', 'It may drag on', d => { P(d.p).boost = -.5; return 'He has to work it out himself.'; }]],
  },
  comeback: {
    w: .9, find: () => { const p = faPool().filter(p => p.age > 29 && healthy(p) && raw(p) > 1.5 && raw(p) <= 2.6)[0]; return p && canAdd(p) && capRoom(me()) > 1 ? { p: p.id } : null; }, t: d => `${full(P(d.p))} wants one more shot`, b: d => `The ${P(d.p).age}-year-old ${spotOf(P(d.p))} (${stars(P(d.p))} stars) will play for the minimum to prove he still has it.`,
    o: [['Sign him for 1.5M', 'One year', d => { const p = P(d.p); if (p.tid !== -1 || !roomFor(p)) return 'He already found a team, or you ran out of room.'; signTo(p, me(), 1.5, 1); p.boost = .6; mor(p, 25); return 'He shows up at 5 in the morning on day one.'; }], ['Pass', 'Wish him well', () => 'He thanks you for the call.']],
  },
  tour: {
    w: 1.4, find: () => { const p = some(p => p.age >= DECLINE[p.pos] + 2 && !p.tour && raw(p) >= 2); return p && { p: p.id }; }, t: d => `${full(P(d.p))} says this is his last season`, b: () => 'He wants to go out as part of this team. Opposing stadiums are planning tributes.',
    o: [['Celebrate the farewell tour', 'Whole team lifts', d => { P(d.p).tour = 1; teamMor(5); mor(P(d.p), 15); return 'Every road trip becomes a thank you.'; }], ['Keep it quiet', 'Fewer distractions', d => { P(d.p).tour = 1; mor(P(d.p), -4); return 'Business as usual until the final whistle.'; }]],
  },
  cryptic: {
    w: 1.2, find: () => { const p = some(p => p.morale < 60); return p && { p: p.id }; }, t: d => `${full(P(d.p))} posts an hourglass and nothing else`, b: () => 'Fans are losing their minds. It could be about the coach, his playing time or a sandwich.',
    o: [['Call him', 'Find out what is wrong', d => { if (chance(.65)) { mor(P(d.p), 9); return 'It was about a video game. He appreciates the call.'; } mor(P(d.p), -3); return '"You know what it is about."'; }], ['Ignore it', 'Could fade, could grow', d => { mor(P(d.p), chance(.5) ? 0 : -9); return 'The internet moves on. Mostly.'; }], ['Post an hourglass back', 'Risky and funny', d => { const g = chance(.55); mor(P(d.p), g ? 13 : -10); L.rep = clamp(L.rep + (g ? 2 : -2), 0, 100); return g ? 'He laughs. The post gets two million likes.' : 'He did not find it funny.'; }]],
  },
  press: {
    w: 1.3, find: () => { const p = P(lineup(me()).QB[0].id); return p && L.week > 1 ? { p: p.id } : null; }, t: d => `Reporters ask if ${nm(P(d.p))} is your long-term QB`, b: () => 'Every camera in the room is pointed at you.',
    o: [['"He is our guy."', 'QB morale up, a reserve QB may not love it', d => { mor(P(d.p), 11); const r = some(p => p.pos === 'QB' && p.res); mor(r, -10); return r ? `${nm(r)} heard that too.` : 'He sends you a thumbs up.'; }], ['"We evaluate every position."', 'Honest and cold', d => { mor(P(d.p), -12); P(d.p).boost = chance(.5) ? .5 : -.2; return P(d.p).boost > 0 ? 'He plays angry, in a good way.' : 'He reads every word of it.'; }]],
  },
  late: {
    w: 1.1, find: () => { const p = some(p => healthy(p) && !p.res); return p && { p: p.id }; }, t: d => `${full(P(d.p))} missed a team meeting`, b: () => 'He says his alarm did not go off. It is the second time this month.',
    o: [['Fine him', 'Fair and small', d => { mor(P(d.p), -4); teamMor(1); return 'He buys three alarm clocks.'; }], ['Sit him one game', 'The room notices', d => { P(d.p).susp = 1; mor(P(d.p), -12); teamMor(3); return 'Nobody is late the next week.'; }], ['Let it slide', 'He is grateful, others are not', d => { mor(P(d.p), 5); teamMor(-3); return 'A few veterans roll their eyes.'; }]],
  },
  mentor: {
    w: 1.6, find: () => { const y = some(p => canLearn(p) && !p.ment && roster(me()).some(m => pairs(m, p) && !pupilOf(m))); const v = y && some(m => pairs(m, y) && !pupilOf(m)); return v ? { p: v.id, q: y.id } : null; }, t: d => `${nm(P(d.p))} offers to mentor ${nm(P(d.q))}`, b: d => `The veteran ${P(d.p).pos} sees himself in the kid.`,
    o: [['Set it up', 'The young player develops faster and stays patient', d => { setMentor(P(d.p), P(d.q)); mor(P(d.q), 6); return 'They are the last two in the building every night.'; }], ['Keep the veteran focused', 'Small boost to the veteran', d => { P(d.p).boost = .3; return 'He understands.'; }]],
  },
  hurt: {
    w: 1.6, find: () => { const p = some(p => p.inj && !p.inj.play && p.inj.w <= 2 && injOf(p)?.[5] && raw(p) >= 3); return p && { p: p.id }; }, t: d => `${full(P(d.p))} wants to play hurt`, b: d => `Doctors say he needs ${P(d.p).inj?.w || 1} more week${P(d.p).inj?.w > 1 ? 's' : ''} for his ${P(d.p).inj?.n || 'injury'}. He says he is fine.`,
    o: [['Let him play', 'He is weaker while hurt, and it could get worse', d => { const p = P(d.p); if (p.inj) p.inj.play = 1; mor(p, 10); return 'He is taped up and ready.'; }], ['Protect him', 'He heals fully', d => { mor(P(d.p), -3); return 'He watches from the sideline, pacing.'; }]],
  },
  skid: {
    w: 5, find: () => (T(me()).strk || 0) <= -3 ? {} : null, t: () => `${-T(me()).strk} losses in a row`, b: () => 'The locker room is silent. Somebody has to say something.',
    o: [['Call a team meeting yourself', 'Depends on your reputation', () => { const g = chance(.35 + L.rep / 200); teamMor(g ? 7 : -4); return g ? 'It lands. Heads come up.' : 'It feels forced.'; }], ['Let your team captain rally the room', 'Works best if you have a captain', () => { const g = chance(some(p => p.cap === L.year) ? .65 : .35); teamMor(g ? 6 : -3); coach().trust = clamp(coach().trust + 4, 0, 100); return g ? 'He throws a chair. It works.' : 'Same speech as last week.'; }]],
  },
  captain: {
    w: 0, find: () => { const a = roster(me()).filter(p => !p.res && p.exp > 2).sort((x, y) => raw(y) - raw(x)); return a.length > 2 ? { p: a[0].id, q: a[1].id } : null; }, t: () => 'Pick a team captain', b: d => `The vote is tied between ${full(P(d.p))} and ${full(P(d.q))}. You break the tie.`,
    o: [[d => full(P(d.p)), 'The team rallies, the other one is let down', d => cap(d.p, d.q)], [d => full(P(d.q)), 'The team rallies, the other one is let down', d => cap(d.q, d.p)]],
  },
  chase: {
    w: 1.4, find: () => { const k = pick([['py', 1], ['ry', 1], ['rcy', 1], ['sk', 1]])[0], b = Object.values(L.pl).filter(p => p.tid >= 0).sort((a, c) => (c.st[k] || 0) - (a.st[k] || 0)).slice(0, 4).find(inMe); return b && L.week > 8 ? { p: b.id, k } : null; }, t: d => `${full(P(d.p))} is chasing the league lead`, b: d => `He has ${P(d.p).st[d.k]} ${{ py: 'passing yards', ry: 'rushing yards', rcy: 'receiving yards', sk: 'sacks' }[d.k]} and knows exactly how many he needs.`,
    o: [['Go for it', 'He plays harder, others may grumble', d => { P(d.p).boost = .6; mor(P(d.p), 10); teamMor(-1); return 'He is locked in.'; }], ['Wins over numbers', 'Team first', d => { mor(P(d.p), -4); teamMor(2); return 'The room respects it.'; }]],
  },
  goal: {
    t: () => 'The owner sets a goal', b: d => `He expects you to ${GOALS[d.k]} this year. You can also promise more. Hitting the goal lifts your reputation, morale and next year's scouting budget. Missing it hurts, but your job is safe.`,
    o: [[d => `Agree: ${GOALS[d.k]}`, 'Reputation +7, or -6 if you miss', d => { L.goal = { k: d.k, bold: 0 }; return 'He nods. "That is the job."'; }], [d => `Promise more: ${GOALS[d.k + 1]}`, 'Reputation +14, or -9 if you miss', d => { L.goal = { k: d.k + 1, bold: 1 }; return 'He writes it down and underlines it.'; }]],
  },
  call: {
    t: d => `${tname(d.tid)} ${does(d.tid, 'call')} with a trade offer`, b: d => `${STG[stageOf(d.tid)].say} They want ${d.mine.map(id => descAsset(id)).join(', ')}. They would send ${d.theirs.map(id => descAsset(id)).join(', ')}. ${d.theirs.map(P).filter(Boolean).slice(0, 1).map(starterLine).join('')}`,
    o: [['Accept', 'The trade happens now', d => { if ([...d.mine].some(id => !asset(id) || (isPick(asset(id)) ? asset(id).own : asset(id).tid) !== me()) || d.theirs.some(id => !asset(id) || (isPick(asset(id)) ? asset(id).own : asset(id).tid) !== d.tid)) return 'The deal fell apart because one of the pieces moved.'; const e = tradeProblem(d.tid, d.mine, d.theirs); return e || doTrade(d.tid, d.mine, d.theirs); }], ['Counter', 'Open it in the trade screen', d => ({ go: 'trade', d })], ['Hang up', 'No deal', () => 'You pass.']],
  },
};
// How a player compares with the man who starts at his position for you now.
const starterOf = pos => { const a = roster(me()).filter(p => p.pos === pos && !p.res).sort((x, y) => raw(x) - raw(y)); return a.length < LIMIT[pos] ? null : a[0]; };
const starterLine = p => { const s = starterOf(p.pos); return s && s !== p ? `Your ${p.pos} now: ${nm(s)}, ${stars(s)} stars, ${money(s.con?.sal || 0)}.` : s ? '' : `You have an open ${p.pos} spot.`; };
const upgrade = p => { const s = starterOf(p.pos); return !s || raw(p) > raw(s) + .4; };
const descAsset = id => { const a = asset(id); return !a ? 'a player who has moved' : isPick(a) ? `a ${pickName(a)} pick` : `${full(a)} (${spotOf(a)}, ${stars(a)} stars, age ${a.age}, ${money(a.con?.sal || 0)})`; };
function cap(a, b) { const p = P(a); p.cap = L.year; mor(p, 14); mor(P(b), -7); teamMor(3); return `${full(p)} puts on the captain's patch.`; }
function post(k, d) { if(L.mode && L.mode!=="franchise")return {done:true,k,d}; const it = { id: L.eid++, k, d, w: weekLabel(), y: L.year }; it.t = S[k].t(d); it.b = S[k].b(d); const say = x => typeof x === 'function' ? x(d) : x; it.o = S[k].o.map(o => [say(o[0]), say(o[1])]); if (d.p) it.p = d.p; L.inbox.unshift(it); if (L.inbox.length > 40) L.inbox = L.inbox.filter((x, i) => !x.done || i < 25); return it; }
const storyLive = it => ['p', 'q'].every(k => !it.d[k] || (P(it.d[k]) && (it.k === 'comeback' || inMe(P(it.d[k])))));
function answer(it, i) { if (it.done) return ''; let r; if (!storyLive(it)) r = 'This one sorted itself out. The player has moved on.'; else r = S[it.k].o[i][2](it.d); it.done = true; it.c = it.o[i][0]; if (typeof r === 'object') { it.r = 'You opened the trade screen.'; return r; } it.r = r; return r; }
const pendingStories = () => L.inbox.filter(x => !x.done);
function weeklyStories(g) {
  if(L.mode && L.mode!=="franchise"){lifeWeek(g); if(chance(.3))flavor(g);return;}
  for (const it of pendingStories()) { it.age = (it.age || 0) + 1; if (!storyLive(it) || it.age > 3 || it.k === 'goal' || (it.k === 'call' && it.age > 1)) { it.done = true; it.c = 'No answer'; if (it.k !== 'call' && storyLive(it) && it.d.p) mor(P(it.d.p), -5); it.r = it.k === 'goal' ? 'The season started, so his goal stands.' : 'You never answered.'; } }
  if (L.cneed && L.phase === 'reg' && L.week >= L.cneed.w) { const s = Math.min(...lineup(me())[L.cneed.pos].map(raw)), ok = s > L.cneed.s + .25; coach().trust = clamp(coach().trust + (ok ? 12 : -18), 0, 100); news(ok ? `Coach ${coach().ln} is thrilled with the help at ${L.cneed.pos}.` : `Coach ${coach().ln} never got the ${L.cneed.pos} he was promised.`, { bad: !ok }); L.cneed = null; }
  lifeWeek(g); checkPromises(); if (L.phase !== 'reg') return;
  if (chance(.78)) rollStory(); if (L.week % 4 === 0 && chance(.5)) rollStory();
  if (typeof refreshBlock === 'function') refreshBlock(); const listed = roster(me()).filter(p => p.blk).length; for (const c of listed ? [.85, Math.min(.6, .3 + listed * .1)] : [.28]) if (L.week < 12 && chance(L.week > 9 ? Math.min(.95, c * 1.25) : c)) { const o = makeCall(); if (o && !pendingStories().some(x => x.k === 'call' && x.d.mine[0] === o.mine[0])) post('call', o); }
  if (chance(.35)) flavor(g);
}
// Moments that have nothing to do with football decisions. The Off the field switch turns these off.
const OFF_FIELD = new Set(['friends', 'fight', 'cryptic', 'press', 'late', 'dinner', 'filmclub', 'socks', 'nick', 'hospital', 'podcast', 'film', 'billboard', 'alum', 'gotaway', 'exjob']);
function rollStory() { if (L.told?.y !== L.year) L.told = { y: L.year, k: [], old: L.told?.k || [] }; const y = L.told, c = Object.keys(S).filter(k => S[k].w && (opt('life') || !OFF_FIELD.has(k)) && (k === 'skid' ? !L.inbox.slice(0, 7).some(x => x.k === k) : !y.k.includes(k))); if (!c.length) return; for (let i = 0; i < 9; i++) { const k = wpick(c, k => S[k].w * (y.old?.includes(k) ? .4 : 1)), d = S[k].find(); if (d) { y.k.push(k); return post(k, d); } } }
function flavor(g) {
  const pw = power(), i = pw.findIndex(t => t.id === me()) + 1; const fr = pw[ri(2, 9)], o = [`Power rankings: ${pw.slice(0, 3).map(t => t.name).join(', ')} lead the way. ${tname(me())} ${does(me(), 'are')} number ${i}.`, `Hot take: "${tname(fr)} ${does(fr, 'are')} ${solo(fr) ? 'a fraud' : 'frauds'}, and I will not be taking questions."`, `Fans in ${T(me()).city} are ${winPct(T(me())) > .55 ? 'already booking January flights' : 'asking hard questions about the front office'}.`]; news(pick(o));
}
function preseasonStories() {
  if(L.mode && L.mode!=="franchise"){L.goal=null;return;}
  const d = S.captain.find(); if (d) post('captain', d); post('goal', { k: setGoals() }); lifePreseason();
}
function kickoffSeason() { L.phase = 'reg'; L.week = 1; }
function offseasonStories() { for (const x of L.tree) { const ex = roster(me()).filter(p => p.con?.yrs === 0 && raw(p) > 3)[0]; if (ex && T(x.tid).coach?.tree && x.tid !== me()) { news(`Your former coordinator ${x.n} is recruiting ${full(ex)} to ${T(x.tid).name}.`, { p: ex.id, bad: 1 }); break; } } }
// Talk to a player from his card, once every three weeks.
function talkTo(p, how) {
  const now = L.year * 20 + L.week; if (p.talk && now - p.talk < 3) return 'You talked recently. Give it a few weeks.'; p.talk = now;
  if (how === 'praise') { mor(p, 6); return `${nm(p)} stands a little taller.`; }
  if (how === 'challenge') { const ok = chance(clamp(.3 + p.morale / 200, .3, .8)); mor(p, ok ? 2 : -9); p.boost = ok ? .45 : -.1; return ok ? `${nm(p)} takes it as fuel.` : `${nm(p)} takes it personally.`; }
  promise(p.id, 'start', { y: L.year + 1, w: 3 }); mor(p, 14); return `You promise ${nm(p)} an active spot by Week 3 next season.`;
}
