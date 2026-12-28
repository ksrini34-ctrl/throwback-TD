// League life: more storylines, stories that come back later, the owner, career milestones and the record books.
// Loaded after stories.js and adds to its list S. Everything it remembers is plain data on L, so old saves work without a change:
//   L.soon  stories that come back: { k, d, at }          L.bets  answers that wait for the next result: { k, d, id }
//   L.grec  best single games in the league               L.mrec  best games and seasons by your players, by team
//   L.crec  the career top five of each stat              L.prw, L.prn  power ranking last week and this week
//   t.own   the owner of a team                           t.nick  the name your defense goes by

// ---- small helpers ----
const repBy = d => { L.rep = clamp(L.rep + d, 0, 100); }, trustBy = d => { const c = coach(); if (c) c.trust = clamp(c.trust + d, 0, 100); }, restAll = d => roster(me()).forEach(p => p.cond = clamp(p.cond + d, 30, 100));
const now20 = () => L.year * 20 + L.week, later = (k, d, w) => (L.soon || (L.soon = [])).push({ k, d, at: now20() + w });
const bet = (k, d) => { const it = L.inbox.find(x => x.d === d); (L.bets || (L.bets = [])).push({ k, d, id: it?.id, w: L.week, y: L.year }); };
const gameOn = w => (L.sched?.[w] || []).find(g => g.h === me() || g.a === me()), oppOf = g => g ? T(g.h === me() ? g.a : g.h) : null;
const nextOpp = () => L.phase === 'reg' ? oppOf(gameOn(L.week + 1)) : null; // stories are dealt before the week turns over
const wonIt = g => { if (!g || g.hs === undefined || g.hs === g.as) return null; return (g.h === me()) === (g.hs > g.as); };
const carSum = (p, k) => p.car.reduce((a, c) => a + (c.s[k] || 0), 0) + (p.st[k] || 0);
const beenWith = (p, tid) => p.car.some(c => c.y && c.t === tid) && p.tid !== tid;
const upTo = (a, n) => shuffle([...a]).slice(0, n), kids = () => roster(me()).filter(p => p.age <= 25 && p.pot > raw(p) + .2);
const ownerOf = (t = T(me())) => t.own || (t.own = { fn: pick(FN), ln: pick(LN), age: ri(51, 79) });
const NICKS = [['The Wall', 'Night Shift', 'The Toll Booth'], ['No Vacancy', 'The Undertow', 'Closing Time'], ['The Blackout', 'Dead End', 'The Wrecking Crew'], ['The Landlords', 'Cold Front', 'The Vault']];

// ---- the stories ----
// Same shape as in stories.js. w: how often it is dealt (0: only when something else brings it up). who: whose face is on the message.
Object.assign(S, {
  // rookies and young players
  debut: {
    w: 2.2, find: () => { const p = L.week < 5 && some(p => !p.res && healthy(p) && p.dr?.y === L.year && p.pos !== 'K'); return p ? { p: p.id } : null; }, t: d => `${full(P(d.p))} is not sleeping`, b: d => `The rookie ${spotOf(P(d.p))} is starting, and he has been at the building since four in the morning. ${coach().ln} asks how much to put on him.`,
    o: [['Give him the whole playbook', 'He grows faster. It can swamp him', d => { const p = P(d.p); grow(p, .16); p.cond = clamp(p.cond - 10, 30, 100); later('rookwk', { p: d.p, hard: 1 }, 5); return 'He takes the binder home. You will hear how it went in about five weeks.'; }], ['Keep it simple', 'Less growth, a happier rookie', d => { mor(P(d.p), 9); later('rookwk', { p: d.p, hard: 0 }, 5); return 'Ten plays, done well. He finally sleeps.'; }]],
  },
  rookwk: {
    w: 0, t: d => `Five weeks in: ${full(P(d.p))}`, b: d => { const p = P(d.p); return `${statBits(p, p.st).join(', ')} so far. ${d.hard ? 'He knows every play by now, and he looks tired.' : 'He has the basics down and wants more.'}`; },
    o: [[d => d.hard ? 'Give him two light days' : 'Open up the playbook', d => d.hard ? 'Energy and morale up' : 'He grows', d => { const p = P(d.p); if (d.hard) { p.cond = clamp(p.cond + 20, 0, 100); mor(p, 6); return 'He comes back fresh.'; } grow(p, .16); return 'He was ready for it.'; }], ['Tell him he belongs', 'Morale up, and a small lift on Sunday', d => { mor(P(d.p), 10); P(d.p).boost = .3; return 'He calls his college coach right after.'; }]],
  },
  rookwall: {
    w: 1.4, find: () => { const p = L.week > 9 && some(p => !p.res && healthy(p) && p.dr?.y === L.year); return p ? { p: p.id } : null; }, t: d => `${full(P(d.p))} hits the rookie wall`, b: () => 'In college his season would be over by now. His legs know it.',
    o: [['Cut his practice in half', 'Energy up', d => { const p = P(d.p); p.cond = clamp(p.cond + 25, 0, 100); mor(p, 4); return 'By Friday he is bouncing again.'; }], ['Push him through', 'He grows, but he is worn down', d => { const p = P(d.p); grow(p, .14); p.cond = clamp(p.cond - 12, 30, 100); mor(p, -4); return 'He will thank you next year. Not today.'; }]],
  },
  dinner: {
    w: 1.1, find: () => { const p = some(p => p.dr?.y === L.year && p.dr.r <= 2), q = p && some(x => x !== p && x.age > 28); return p && q ? { p: p.id, q: q.id, n: ri(9, 31) } : null; }, t: () => 'The rookie dinner got expensive', b: d => `The veterans ordered everything on the menu and handed ${nm(P(d.p))} a bill for ${d.n},000 dollars. ${nm(P(d.q))} says it is tradition.`,
    o: [['Split it with him', 'The rookie is relieved', d => { mor(P(d.p), 11); mor(P(d.q), -2); return 'He frames his half of the receipt.'; }], ['Traditions are traditions', 'Veterans approve', d => { mor(P(d.p), -5); roster(me()).filter(p => p.age > 28).forEach(p => mor(p, 3)); return 'He pays. Next year he will be the one ordering.'; }], ['End the tradition', 'The young players are glad', d => { roster(me()).forEach(p => mor(p, p.age < 26 ? 4 : -3)); return 'From now on it is pizza at the facility.'; }]],
  },
  filmclub: {
    w: 1.3, find: () => { const p = some(p => p.exp >= 6 && raw(p) >= 3); return p && kids().length > 1 ? { p: p.id } : null; }, t: d => `${full(P(d.p))} starts a film club`, b: () => 'Every Tuesday night, one room, no phones. He wants to know if you will pay for the food.',
    o: [['Pay, and send the young players', 'Up to four of them grow a little', d => { const a = upTo(kids(), 4); a.forEach(p => grow(p, .09)); mor(P(d.p), 7); return `${andList(a.map(nm))} ${a.length > 1 ? 'are' : 'is'} there every week.`; }], ['Tell him to rest instead', 'His energy goes up', d => { P(d.p).cond = 100; mor(P(d.p), -3); return 'He goes home. He watches film there.'; }]],
  },
  // the schedule: former teams, rivals and the results that follow
  revenge: {
    w: 3, find: () => { const o = nextOpp(), p = o && some(p => !p.res && healthy(p) && beenWith(p, o.id)); return p ? { p: p.id, t: o.id } : null; }, t: d => `${full(P(d.p))} has this game circled`, b: d => `${tname(d.t)} ${does(d.t, 'are')} next, and he used to play there. "They let me go. I kept the date."`,
    o: [['Make him captain for the day', 'A lift on Sunday. Win and he glows, lose and it stings', d => { P(d.p).boost = .5; bet('revenge', d); return 'He walks out alone for the coin toss.'; }], ['Keep it business', 'Nothing gained, nothing risked', d => { mor(P(d.p), 1); return 'He nods. The date stays circled.'; }]],
  },
  exjob: {
    w: 6, find: () => { const o = nextOpp(); return o && L.legacy.some(x => x.id === o.id) && o.id !== me() ? { t: o.id } : null; }, who: 'press', t: d => `You face your old team this week`, b: d => `You used to run ${theT(d.t)}. Every reporter in the building has the same question.`,
    o: [['"I left them in good shape."', 'Safe. Reputation +1', () => { repBy(1); return 'A polite answer. Nobody prints it.'; }], ['"They will see what they lost."', 'Win: reputation +6. Lose: -5', d => { bet('exjob', d); return 'It is on their locker room wall within the hour.'; }]],
  },
  board: {
    w: 2.6, find: () => { const g = gameOn(L.week + 1), o = nextOpp(); return o && isRival(g) ? { t: o.id } : null; }, who: 'press', t: d => `Rivalry week: ${tname(d.t)}`, b: d => { const r = L.riv?.[d.t]; return `${r ? `You are ${r.slice(0, 2).join('-')} against them. ` : ''}A reporter asks if you expect to win on Sunday.`; },
    o: [['"We will win. Print it."', 'Win: reputation +4, morale up. Lose: the reverse', d => { bet('board', d); return 'It is the only thing anyone talks about all week.'; }], ['"They are a good team."', 'Safe. Respect the opponent', () => { trustBy(3); return 'The staff gets back to work.'; }]],
  },
  curse: {
    w: 3, find: () => { const g = gameOn(L.week + 1), o = nextOpp(); return o && isRival(g) && (L.riv?.[o.id]?.[2] || 0) <= -3 ? { t: o.id, n: -L.riv[o.id][2] } : null; }, who: 'fans', t: d => `${d.n} straight losses to ${theT(d.t)}`, b: d => `Fans have started calling it a curse. ${tname(d.t)} is next, and nobody in town talks about anything else.`,
    o: [['Put the scores up in the locker room', 'Win: morale and reputation jump. Lose: morale drops', d => { bet('curse', d); return 'Nobody says a word walking past them.'; }], ['Give everyone a quiet week', 'Everyone recovers 8% energy', () => { restAll(8); return 'No interviews, no speeches, more sleep.'; }]],
  },
  bully: {
    w: 2, find: () => { const g = gameOn(L.week + 1), o = nextOpp(); return o && isRival(g) && (L.riv?.[o.id]?.[2] || 0) >= 3 ? { t: o.id, n: L.riv[o.id][2] } : null; }, who: 'press', t: d => `${d.n} straight wins over ${theT(d.t)}`, b: () => 'A reporter wonders if it still counts as a rivalry.',
    o: [['"Ask them."', 'Reputation +2. They will play harder', d => { repBy(2); T(d.t).coach && roster(d.t).forEach(p => p.boost = Math.max(p.boost || 0, .08)); return 'The quote reaches their locker room before lunch.'; }], ['"It always counts."', 'Morale up a little', () => { teamMor(2); return 'Your captains nod along.'; }]],
  },
  hotrun: {
    w: 3, find: () => (T(me()).strk || 0) >= 4 ? {} : null, t: () => `${T(me()).strk} wins in a row`, b: () => 'Strangers are paying for lunch. The players have started talking about January.',
    o: [['Let them enjoy it', 'Morale up', () => { teamMor(5); return 'There is music at practice all week.'; }], ['Show the film of every mistake', 'Young players grow, morale down', () => { trustBy(5); kids().forEach(p => grow(p, .04)); teamMor(-3); return 'Forty minutes, no jokes. The staff gets back to work.'; }]],
  },
  socks: {
    w: 1.2, find: () => { const p = (T(me()).strk || 0) >= 2 && some(p => !p.res && healthy(p)); return p ? { p: p.id } : null; }, t: d => `${full(P(d.p))} will not wash his socks`, b: () => `He has worn the same pair since the winning started, ${T(me()).strk} games ago. The room has opinions, and a smell.`,
    o: [['Never argue with a streak', 'He is happy. It rides on the next game', d => { mor(P(d.p), 6); bet('socks', d); return 'The equipment man buys a second air freshener.'; }], ['Laundry. Today', 'Everyone else is happy', d => { mor(P(d.p), -7); teamMor(2); return 'The whole room applauds.'; }]],
  },
  // the building
  camp: {
    w: 0, who: 'coach', t: () => 'How should camp run?', b: () => `As head coach, choose the emphasis for training camp.`,
    o: [['Hard and physical', 'Players 25 and under grow. Everyone starts a little tired', () => { kids().forEach(p => grow(p, .1)); restAll(-14); return 'Two practices a day. Nobody complains out loud.'; }], ['Teach, teach, teach', 'A small step for the young', () => { trustBy(6); kids().forEach(p => grow(p, .05)); return 'More whiteboard than grass this year.'; }], ['Keep everyone fresh', 'Morale up', () => { teamMor(6); return 'Veterans call it the best camp of their lives.'; }]],
  },
  standout: {
    w: 0, find: () => { const p = some(p => p.res && p.age < 27 && p.pos !== 'K'); return p ? { p: p.id } : null; }, t: d => `${full(P(d.p))} is the talk of camp`, b: d => `Nobody had the ${spotOf(P(d.p))} on their list, and he keeps winning his drills. The coaches want to know if he is part of the plan.`,
    o: [['Give him every extra rep', 'He grows. The veterans at his position grumble', d => { const p = P(d.p); grow(p, .22); mor(p, 9); roster(me()).filter(x => x.pos === p.pos && x !== p && x.age > 27).forEach(x => mor(x, -4)); return 'He is taking snaps with the starters by Friday.'; }], ['It is only camp', 'He stays hungry', d => { grow(P(d.p), .08); return 'He keeps winning his drills anyway.'; }]],
  },
  tired: {
    w: 2, find: () => L.week > 6 && avg(starters(), p => p.cond) < 88 ? {} : null, who: 'coach', t: () => `Your team is feeling the grind`, b: () => 'Half the starters are running on fumes. You can take Wednesday and Thursday off the schedule, but the young players lose the work.',
    o: [['Cancel two practices', 'Everyone recovers 12% energy', () => { restAll(12); teamMor(3); return 'The parking lot is empty by noon.'; }], ['Keep the schedule', 'Young players grow, everyone is tired', () => { kids().forEach(p => grow(p, .06)); restAll(-3); trustBy(3); return 'They practice in full pads.'; }]],
  },
  coordx: {
    w: 2, find: () => { const k = ['oc', 'dc'].find(k => { const c = T(me())[k]; return c && c.yrs <= 1 && c.asked !== L.year; }); return k && L.week > 5 ? { c: k } : null; }, who: d => T(me())[d.c], t: d => `${COORD[d.c].ab} ${T(me())[d.c]?.ln || ''} is in the last year of his deal`, b: d => { const c = T(me())[d.c]; return `His skill is ${c.sk} of 10, and other teams have asked about him. If nothing happens he is gone after the season.`; },
    o: [['Extend him 3 years', 'He stays', d => { const c = T(me())[d.c]; if (!c) return 'He has already moved on.'; c.yrs = 4; return 'Signed in the hallway between meetings.'; }], ['Let him coach for it', 'You decide later', d => { const c = T(me())[d.c]; if (c) c.asked = L.year; return 'He understands. He updates his resume too.'; }]],
  },
  ocrow: {
    w: 1.4, find: () => { const c = coach(), t = T(me()), k = pick(['oc', 'dc']); return c && t[k] && L.week > 2 ? { c: k } : null; }, who: 'coach', t: d => `${coach().ln} and ${T(me())[d.c]?.ln || 'his coordinator'} disagree on the plan`, b: d => `The head coach wants it simple. ${T(me())[d.c]?.ln || 'The coordinator'} has forty new ${d.c === 'oc' ? 'plays' : 'coverages'} for Sunday. They are both in your office.`,
    o: [['Head coach has the last word', 'Coach trust up', () => { trustBy(6); return 'Simple it is.'; }], [d => `Let ${T(me())[d.c]?.ln || 'him'} try it`, d => `A gamble: his ${d.c === 'oc' ? 'offense' : 'defense'} plays above itself on Sunday, or gets lost`, d => { const g = chance(.35 + (T(me())[d.c]?.sk || 5) * .05); starters().filter(p => (d.c === 'oc' ? OFF_POS : DEF_POS).includes(p.pos)).forEach(p => p.boost = g ? .25 : -.2); trustBy(-5); return g ? 'By Friday it looks unstoppable.' : 'By Friday nobody knows where to line up.'; }]],
  },
  rehab: {
    w: 2, find: () => { const p = some(p => p.inj && !p.inj.play && p.inj.w >= 4 && raw(p) >= 3); return p ? { p: p.id } : null; }, t: d => `${full(P(d.p))} hates sitting still`, b: d => `He is out ${P(d.p).inj?.w || 4} more weeks and has asked for something to do.`,
    o: [['Put a headset on him', 'He helps coach the young players at his position', d => { const p = P(d.p), a = kids().filter(x => x.pos === p.pos && x !== p); a.forEach(x => grow(x, .13)); mor(p, 9); return a.length ? `${andList(a.map(nm))} ${a.length > 1 ? 'have' : 'has'} a new favorite coach.` : 'He turns out to be loud, and good at it.'; }], ['Rehab only', 'Back a week sooner', d => { const p = P(d.p); if (p.inj && p.inj.w > 1) p.inj.w--; mor(p, -2); return 'Twice a day, every day. The trainers move his return up a week.'; }]],
  },
  kicks: {
    w: 2, find: () => { const p = some(p => p.pos === 'K' && !p.res && (p.st.fga || 0) >= 8 && (p.st.fgm || 0) / p.st.fga < .72); return p ? { p: p.id } : null; }, t: d => `${full(P(d.p))} has lost his kick`, b: d => `${P(d.p).st.fgm || 0} of ${P(d.p).st.fga} this season. He has started looking at the uprights before he looks at the ball.`,
    o: [['Leave him alone', 'Kickers fix themselves, most of the time', d => { P(d.p).boost = chance(.65) ? .5 : -.2; return P(d.p).boost > 0 ? 'He makes thirty in a row on Thursday.' : 'He misses the first one on Thursday.'; }], ['Bring in a kicking coach', 'A sure, small step', d => { grow(P(d.p), .16); mor(P(d.p), -2); return 'It was his plant foot. It is always the plant foot.'; }]],
  },
  qbs: {
    w: 2, find: () => { const a = roster(me()).filter(p => p.pos === 'QB' && !p.res && healthy(p))[0], b = roster(me()).filter(p => p.pos === 'QB' && p.res && healthy(p) && a && raw(p) > raw(a) - .35)[0]; return b && L.week > 2 ? { p: b.id, q: a.id } : null; }, who: 'press', t: d => `Fans want ${nm(P(d.p))} at quarterback`, b: d => `${full(P(d.q))} is the starter. ${full(P(d.p))} is on reserve, and there are signs in the stands with his name on them.`,
    o: [[d => `Stay with ${nm(P(d.q))}`, 'The starter is grateful', d => { mor(P(d.q), 12); mor(P(d.p), -8); return 'Settled, until the next interception.'; }], [d => `Start ${nm(P(d.p))}`, 'They swap places now', d => { const a = P(d.p), b = P(d.q); swapPlayers(b, a); mor(a, 14); mor(b, -16); return `${full(a)} is your quarterback.`; }]],
  },
  nick: {
    w: 1.6, find: () => { const t = T(me()); if (t.nick || L.week < 6) return null; const all = [...L.teams].sort((a, b) => a.pa / Math.max(1, played(a)) - b.pa / Math.max(1, played(b))); return all.indexOf(t) < 10 ? { o: pick(NICKS), n: all.indexOf(t) + 1 } : null; }, who: 'fans', t: () => 'Your defense needs a name', b: d => `They allow the ${d.n === 1 ? 'fewest' : ['', 'second-fewest', 'third-fewest'][d.n - 1] || d.n + 'th-fewest'} points in the league, and the T-shirts are ready to print. All they need is what to put on them.`,
    o: [0, 1, 2].map(i => [d => d.o[i], 'Defense morale up', d => { T(me()).nick = d.o[i]; roster(me()).filter(p => DEF_POS.includes(p.pos)).forEach(p => mor(p, 7)); return `${d.o[i]} it is. The shirts sell out by the weekend.`; }]),
  },
  tradetalk: {
    w: 1.8, find: () => { const p = L.week > 6 && L.week < 11 && some(p => !p.blk && !justSigned(p) && raw(p) >= 3 && p.exp > 2); return p ? { p: p.id } : null; }, t: d => `${full(P(d.p))} saw his name in a trade rumor`, b: () => 'It was a made-up post with a blurry photo, but his family has been calling him all day. He asks you straight: is he safe?',
    o: [['"You are not going anywhere."', 'Morale up. Trade him this season and the room will remember', d => { mor(P(d.p), 13); later('kept', { x: d.p, n: full(P(d.p)) }, 13 - L.week); return 'He believes you.'; }], ['"I can never promise that."', 'Honest. He takes it better if he is happy', d => { const p = P(d.p), ok = chance(p.morale / 110); mor(p, ok ? 2 : -9); return ok ? 'He appreciates the straight answer.' : 'He starts looking at houses in other cities.'; }]],
  },
  kept: { w: 0, auto: d => { const p = P(d.x); if (p && inMe(p)) { mor(p, 8); trustBy(2); news(`The deadline has passed and ${d.n} is still here, as you told him.`, { p: p.id }); } else { teamMor(-6); repBy(-4); news(`You told ${d.n} he was safe, and he is gone. The locker room noticed.`, { bad: 1 }); } } },
  // the outside world
  owner: {
    w: 2, find: () => L.goal && L.week > 7 && L.week < 14 ? {} : null, who: 'owner', t: () => `${ownerOf().fn} ${ownerOf().ln} wants an update`, b: () => `Your owner has one question: are you going to ${GOALS[L.goal?.k ?? 0]}? You are ${recStr(T(me()))}.`,
    o: [['"Yes. Count on it."', 'Reputation +3 now. It costs you more if you miss', () => { repBy(3); L.vow = L.year; return 'You get a firm handshake and a long look.'; }], ['"It will be close."', 'Honest, nothing changes', () => 'You get a slow nod.'], ['"I need more scouts."', '2 extra private visits, reputation -3', () => { L.scout = Math.min(18, L.scout + 2); repBy(-3); return 'You get the money, and a remark about results.'; }]],
  },
  hospital: {
    w: 1.1, find: () => { const p = some(p => healthy(p)); return p ? { p: p.id } : null; }, t: d => `${full(P(d.p))} asks for Tuesday off`, b: () => 'He promised a kid at the children\'s hospital a visit, and it is the only day that works. Practice is the same morning.',
    o: [['Go, and take some teammates', 'Morale and reputation up, a little energy down', d => { mor(P(d.p), 8); teamMor(2); repBy(1.5); restAll(-3); return 'Eleven players show up. They stay until dinner.'; }], ['After practice', 'He goes later, on his own', d => { mor(P(d.p), -2); return 'He makes it just before visiting hours end.'; }]],
  },
  podcast: {
    w: 1.1, find: () => { const p = some(p => p.exp > 1 && !p.res); return p ? { p: p.id } : null; }, t: d => `${full(P(d.p))} has a podcast now`, b: () => 'Episode one runs two hours. He would like you to be the guest on episode two.',
    o: [['Go on the show', 'It can go very well or very badly', d => { const g = chance(.6); repBy(g ? 4 : -4); mor(P(d.p), 10); return g ? 'You tell the story about the lost playbook. Everyone loves it.' : 'You say one thing about a referee. It is the only clip anyone plays.'; }], ['No game plans on the air', 'He agrees, mostly', d => { later('leak', { p: d.p }, ri(2, 4)); mor(P(d.p), 2); return 'He promises. He sounds like he means it.'; }], ['Ask him to stop', 'Quiet, and he is not happy', d => { mor(P(d.p), -9); trustBy(3); return 'The final episode is four minutes long.'; }]],
  },
  leak: {
    w: 0, t: d => `${nm(P(d.p))} said too much`, b: () => 'On this week\'s episode he explained, in detail, how your team disguises its third-down plays. He is very sorry.',
    o: [['Change the plays', 'The offense and defense lose a little sharpness this week', d => { starters().forEach(p => p.boost = Math.min(p.boost || 0, -.12)); mor(P(d.p), 2); return 'A long week, but nobody can use the tape.'; }], ['Fine him and move on', 'He sulks', d => { mor(P(d.p), -9); trustBy(6); return 'He plays the sound of the fine being paid on the next episode.'; }]],
  },
  film: {
    w: 1.2, find: () => L.rep >= 58 && L.week < 9 ? {} : null, who: 'press', t: () => 'A film crew wants the season', b: () => 'Cameras in every meeting until December. It would make you famous. It would also be cameras in every meeting.',
    o: [['Let them in', 'Reputation +5 now, and an episode to worry about later', () => { repBy(5); later('episode', {}, ri(4, 6)); return 'There is a microphone in the salad bar.'; }], ['No cameras', 'Keep practices private', () => { trustBy(5); return 'They go and bother somebody else.'; }]],
  },
  episode: {
    w: 0, who: 'press', t: () => 'The big episode is out', b: () => 'It ends with a heated discussion of your fourth-down decision. Every word is clear. Half the league has watched it.',
    o: [['Laugh about it publicly', 'Depends on your reputation', () => { const g = chance(L.rep / 100); trustBy(g ? 8 : -8); repBy(g ? 3 : -1); return g ? 'You act it out again at the press conference. People love it.' : 'He does not laugh.'; }], ['Own the call', 'Reputation -2', () => { trustBy(5); repBy(-2); return 'You move on to the next game.'; }]],
  },
  billboard: {
    w: 1.1, find: () => { const p = P(lineup(me()).QB[0].id), w = winPct(T(me())); return p && L.week > 4 && (w > .65 || w < .35) ? { p: p.id, g: w > .5 ? 1 : 0 } : null; }, who: 'fans', t: d => d.g ? `A mural of ${nm(P(d.p))} goes up downtown` : 'A billboard has some advice for you', b: d => d.g ? 'Four floors tall. The nose is not right, but the feeling is.' : 'It is next to the highway, it is paid for through December, and it spells your name correctly.',
    o: [[d => d.g ? 'Sign it together' : 'Take a photo under it', d => d.g ? 'Morale and reputation up' : 'Reputation up if people like a good sport', d => { if (d.g) { mor(P(d.p), 9); repBy(2); return 'Two thousand people come to watch you hold a marker.'; } const g = chance(.6); repBy(g ? 4 : -2); return g ? 'You post it with the word "Fair." The city softens.' : 'They buy a second billboard.'; }], ['Ignore it', 'Focus on Sunday', () => { trustBy(3); return 'The coach never noticed it was there.'; }]],
  },
  alum: {
    w: 1.6, find: () => { const x = (L.hof || []).filter(x => x.my >= 3); const y = x.length && pick(x), a = y && roster(me()).filter(p => p.pos === y.pos); return a && a.length ? { h: y.id, pos: y.pos } : null; }, t: d => `${hofName(d.h)} is back in the building`, b: d => `Your old ${POS_NAME[d.pos].toLowerCase()} is in town and stopped by to say hello. The players at his position have not looked away from him.`,
    o: [['Ask him to run a practice', 'Your players at his position grow', d => { roster(me()).filter(p => p.pos === d.pos).forEach(p => { grow(p, p.age < 28 ? .12 : .05); mor(p, 5); }); return 'He still wins the first drill.'; }], ['Ask him to speak to the team', 'Morale up for everyone', () => { teamMor(6); return 'Eight minutes, no notes. You could hear the lights.'; }]],
  },
  gotaway: {
    w: 1.2, find: () => { const p = Object.values(L.pl).filter(p => p.um && p.tid >= 0 && !inMe(p) && raw(p) >= 4 && healthy(p)).sort((a, b) => raw(b) - raw(a))[0]; return p && L.week > 5 ? { x: p.id, n: full(p), t: p.tid } : null; }, who: 'press', t: d => `${d.n} is having a year`, b: d => `He used to be yours. Now he does it for ${theT(d.t)}, and somebody asks if you regret it.`,
    o: [['"I am happy for him."', 'Reputation +2', () => { repBy(2); return 'He texts you a heart. You keep that to yourself.'; }], ['"We are better now."', 'Your players like it. It had better be true', () => { const g = winPct(T(me())) >= .5; teamMor(g ? 4 : -2); repBy(g ? 1 : -3); return g ? 'The record backs you up.' : 'Someone reads your record back to you.'; }]],
  },
  mile: {
    w: 0, t: d => `${full(P(d.p))} reaches ${d.x}`, b: () => 'Very few players ever get there. The ball is on your desk, and the stadium crew asks what you want to do on Sunday.',
    o: [['Stop the game and honor him', 'Everyone lifts', d => { mor(P(d.p), 14); teamMor(3); return 'He waves to all four sides of the stadium.'; }], ['Give him the ball, quietly', 'Just as he would want it', d => { mor(P(d.p), 9); P(d.p).boost = .3; return 'It goes on a shelf next to his kids\' trophies.'; }]],
  },
  // the end of the year
  january: {
    w: 0, t: () => 'The playoffs start now', b: () => `${recStr(T(me()))} means nothing from here on. The team is waiting for you in the meeting room.`,
    o: [['Talk about the ring', 'A lift for everyone, or tight shoulders', () => { const g = chance(.5 + (coach().mot - 5) * .05); starters().forEach(p => p.boost = g ? .22 : -.1); return g ? 'They nearly take the door off on the way out.' : 'It gets quiet. Too quiet.'; }], ['Say it is just another week', 'Everyone rests', () => { restAll(10); return 'Shoulders drop. Somebody laughs.'; }], ['Let the captain talk', 'Works if you have one', () => { const c = some(p => p.cap === L.year); teamMor(c ? 7 : -2); return c ? `${full(c)} says four sentences. It is enough.` : 'Nobody stands up.'; }]],
  },
  bigeve: {
    w: 0, who: 'owner', t: () => `The night before the ${TITLE_GAME}`, b: () => { const o = oppOf((L.bracket || [])[0]); return `${ownerOf().fn} ${ownerOf().ln} is at your hotel door${o ? `, looking at a photo of ${theT(o)}` : ''}. "Do they need anything?"`; },
    o: [['Fly in the families', 'Morale up for everyone', () => { teamMor(9); return 'Breakfast is loud and full of children.'; }], ['Lights out at ten', 'Everyone is rested', () => { restAll(18); return 'The hallway is silent by five past.'; }]],
  },
  goodbye: {
    w: 0, t: d => `${hofName(d.h)} says goodbye`, b: d => { const x = hofOf(d.h); return x ? `${x.exp} seasons, ${x.my} of them with you. ${x.s}. ${x.hall ? 'The Hall of Fame has already called. ' : ''}He came by to hand in his playbook.` : ''; },
    o: [[d => `Retire number ${hofOf(d.h)?.num ?? ''}`, 'Nobody here wears it again', d => { const x = hofOf(d.h); if (!x || x.rn) return 'It is already in the rafters.'; hangNumber(x); teamMor(3); return `Number ${x.num} goes up to the rafters.`; }], ['Offer him a job as a scout', '2 extra private visits', () => { L.scout = Math.min(18, L.scout + 2); return 'He starts on Monday. He already has opinions.'; }], ['Throw him a party', 'Morale up', () => { teamMor(6); return 'He dances badly and for a long time.'; }]],
  },
});
for (const k of ['need', 'extend', 'skid']) S[k].who = 'coach';
S.goal.who = 'owner'; S.goal.t = () => `${ownerOf().fn} ${ownerOf().ln} sets a goal`;
const hofOf = id => (L.hof || []).find(x => x.id === id), hofName = id => { const x = hofOf(id); return x ? `${x.fn} ${x.ln}` : 'An old friend'; };
function hangNumber(x) { const t = T(me()); x.rn = 1; x.rt = me(); (t.rn || (t.rn = [])).push(x.num); fixNumbers(); news(`${tname(me())} ${does(me(), 'retire')} number ${x.num} for ${x.fn} ${x.ln}.`, { big: 1 }); }

// ---- what the next result does to something you said ----
const BETS = {
  revenge: (won, d) => { const p = P(d.p); if (!p) return ''; mor(p, won ? 14 : -7); return won ? `${full(p)} beats his old team and keeps the ball.` : `${full(p)} loses to his old team and leaves without a word.`; },
  exjob: (won, d) => { repBy(won ? 6 : -5); return won ? `You said ${theT(d.t)} would see what they lost. They did.` : `${tname(d.t)} ${does(d.t, 'read')} your quote out loud in the locker room after beating you.`; },
  curse: (won, d) => { teamMor(won ? 9 : -6); if (won) repBy(4); return won ? `The curse is over. You beat ${theT(d.t)}.` : `Another loss to ${theT(d.t)}. The scores stay on the wall.`; },
  board: (won, d) => { repBy(won ? 4 : -4); teamMor(won ? 5 : -4); return won ? `You said you would beat ${theT(d.t)}, and you did.` : `You promised a win over ${theT(d.t)}. The clip plays all night.`; },
  socks: (won, d) => { const p = P(d.p); if (!p) return ''; teamMor(won ? 2 : -1); return won ? `The streak lives, and so do ${nm(p)}'s socks.` : `The streak is over. ${full(p)} burns the socks in the parking lot.`; },
};
function settleBets(g) {
  const won = wonIt(g); if (won === null) { L.bets = (L.bets || []).filter(b => b.y === L.year && L.week - b.w < 3); return; }
  for (const b of L.bets || []) { const x = BETS[b.k]?.(won, b.d); if (!x) continue; news(x, { bad: !won, p: b.d.p }); const it = L.inbox.find(z => z.id === b.id); if (it) it.after = x; } L.bets = [];
}
// Stories that were set up earlier come back when their week is here.
function comeBackStories() {
  const due = [], keep = []; for (const s of L.soon || []) (s.at <= now20() ? due : keep).push(s); L.soon = keep;
  for (const s of due) { if (now20() - s.at > 8 || !S[s.k]) continue; if (S[s.k].auto) { S[s.k].auto(s.d); continue; } if (['p', 'q'].every(k => !s.d[k] || (P(s.d[k]) && inMe(P(s.d[k]))))) post(s.k, s.d); }
}

// ---- milestones ----
const MILES = [['py', 'passing yards', [10000, 20000, 30000, 40000, 50000]], ['ptd', 'touchdown passes', [100, 200, 300, 400]], ['ry', 'rushing yards', [5000, 7500, 10000]], ['rcy', 'receiving yards', [5000, 7500, 10000]], ['rtd', 'rushing touchdowns', [50, 75, 100]], ['rctd', 'touchdown catches', [50, 75, 100]], ['sk', 'sacks', [50, 75, 100]], ['int', 'interceptions', [25, 40]], ['tk', 'tackles', [750, 1500]], ['fgm', 'field goals', [150, 300]]];
const mileSkip = { int: OFF_POS, sk: OFF_POS, tk: OFF_POS };
function milestones() {
  for (const p of Object.values(L.pl)) {
    if (p.tid < 0 || !p.st.gp || !p.car.length) continue; // it takes more than one season to reach any of them
    for (const [k, n, steps] of MILES) {
      if (!p.st[k] || mileSkip[k]?.includes(p.pos)) continue; const tot = carSum(p, k); if (tot < steps[0]) continue; const m = p.mk?.y === L.year ? p.mk : (p.mk = { y: L.year }), lv = steps.filter(s => s <= tot).length, old = m[k] ?? steps.filter(s => s <= tot - p.st[k]).length;
      if (lv <= old) continue; m[k] = lv; const x = `${steps[lv - 1].toLocaleString('en-US')} career ${n}`; if (inMe(p) || lv >= Math.max(2, steps.length - 1)) news(`${full(p)} (${T(p.tid).ab}) reaches ${x}.`, { p: p.id }); if (inMe(p) && !pendingStories().some(z => z.k === 'mile')) post('mile', { p: p.id, x });
    }
  }
}
const nextMile = p => { let best = null; for (const [k, n, steps] of MILES) { if (mileSkip[k]?.includes(p.pos)) continue; const tot = carSum(p, k), s = steps.find(s => s > tot); if (!tot || !s || tot < s * .35) continue; const r = tot / s; if (!best || r > best.r) best = { r, n, s, left: Math.ceil(s - tot) }; } return best; };

// ---- the record books ----
const RECK = [['py', 'Passing yards'], ['ptd', 'Passing TDs'], ['ry', 'Rushing yards'], ['rtd', 'Rushing TDs'], ['rc', 'Catches'], ['rcy', 'Receiving yards'], ['rctd', 'Receiving TDs'], ['tk', 'Tackles'], ['sk', 'Sacks'], ['int', 'Interceptions']];
const recSkip = (p, k) => k === 'int' && !DEF_POS.includes(p.pos), myBook = (id = me()) => (L.mrec || (L.mrec = {}))[id] || (L.mrec[id] = { g: {}, s: {} });
const REC_SAY = { py: 'passing yards', ptd: 'touchdown passes', ry: 'rushing yards', rtd: 'rushing touchdowns', rc: 'catches', rcy: 'receiving yards', rctd: 'touchdown catches', tk: 'tackles', sk: 'sacks', int: 'interceptions' };
function gameRecords(g, G) { // called for every game that counts, right after its stats are added up
  if (L.auto) return; const R = L.grec || (L.grec = {}), B = myBook(), old = L.legacy.length > 0 || L.week > 8;
  for (const id in G.box) {
    const p = P(id); if (!p) continue; const b = G.box[id], opp = p.tid === g.h ? g.a : g.h, row = k => ({ v: b[k], n: full(p), t: T(p.tid)?.ab || 'FA', y: L.year, w: weekLabel(), o: T(opp).ab });
    for (const [k] of RECK) { const v = b[k]; if (!v || recSkip(p, k)) continue; if (v > (R[k]?.v || 0)) { if (old && R[k]) news(`Record: ${full(p)} (${T(p.tid)?.ab || 'FA'}) has ${v} ${REC_SAY[k]} against ${theT(opp)}, the most ever in one game.`, { p: p.id }); R[k] = row(k); } if (inMe(p) && v > (B.g[k]?.v || 0)) B.g[k] = row(k); }
  }
  if (G.po && L.round === 3 && g.hs !== g.as) { // the best player of the title game comes from the winning side
    const w = g.hs > g.as ? g.h : g.a, a = Object.keys(G.box).map(P).filter(p => p && p.tid === w).map(p => [p, impact(p, G.box[p.id]) * (p.pos === 'QB' ? 1 : 1.1)]).sort((x, y) => y[1] - x[1])[0]?.[0];
    if (a) { g.mvp = { id: a.id, n: full(a), pos: a.pos, t: T(w).ab, tid: w, l: typeof dayLine === 'function' ? dayLine(a.pos, G.box[a.id]) : '' }; a.tm = (a.tm || 0) + 1; (a.aw || (a.aw = [])).push(`${L.year} Title game star`); if (inMe(a)) mor(a, 10); }
  }
}
function seasonRecords() { // your own team's best seasons, once the regular season is over
  const B = myBook(); if(v21Franchise()&&L.dyn&&(!L.dyn.partial||L.year>L.dyn.start)){for(const [id,s] of Object.entries(L.dyn.season)){const p=L.dyn.players[id];if(!p)continue;for(const [k] of RECK){const v=s[k];if(v&&!recSkip(p,k)&&v>(B.s[k]?.v||0))B.s[k]={v,n:p.n,t:T(me()).ab,y:L.year};}}return;} for (const p of roster(me())) for (const [k] of RECK) { const v = p.st[k]; if (v && !recSkip(p, k) && v > (B.s[k]?.v || 0)) B.s[k] = { v, n: full(p), t: T(me()).ab, y: L.year }; }
}
// The career top five in each stat. Retired players stay on it, because their rows are kept here.
function careerTop(k) {
  const m = new Map((L.crec?.[k] || []).map(r => [r.id, r])); for (const p of Object.values(L.pl)) { if (p.tid < -1 || recSkip(p, k)) continue; const v = carSum(p, k); if (v) m.set(p.id, { id: p.id, v, n: full(p), t: p.tid >= 0 ? T(p.tid).ab : m.get(p.id)?.t || 'FA' }); }
  return [...m.values()].sort((a, b) => b.v - a.v).slice(0, 5);
}
function stampYear() { // everything the league history shows about a finished season
  const h = L.hist[0]; if (!h || h.y !== L.year) return; const g = L.po?.[3]?.[0]; if (g && g.hs !== undefined) { const w = g.hs > g.as; h.g = { w: w ? g.h : g.a, l: w ? g.a : g.h, a: Math.max(g.hs, g.as), b: Math.min(g.hs, g.as) }; if (g.mvp) h.tm = g.mvp; }
  const top = [...L.teams].sort((a, b) => winPct(b) - winPct(a) || (b.pf - b.pa) - (a.pf - a.pa))[0], all = Object.values(L.pl).filter(p => p.tid >= -1 && p.st?.gp); h.top = { id: top.id, r: recStr(top) }; h.ld = {};
  for (const k of ['py', 'ry', 'rcy', 'tk', 'sk', 'int']) { const b = all.reduce((x, y) => (y.st[k] || 0) > (x?.st[k] || 0) && !recSkip(y, k) ? y : x, null); if (b) h.ld[k] = [full(b), b.tid >= 0 ? T(b.tid).ab : 'FA', b.st[k]]; }
  L.crec = Object.fromEntries(RECK.map(([k]) => [k, careerTop(k)])); if (h.tm) news(`${h.tm.n} (${h.tm.t}) is named the best player of the ${TITLE_GAME}${h.tm.l ? `: ${h.tm.l}` : ''}.`, { p: h.tm.id });
}

// ---- called from the calendar ----
function lifeWeek(g) { // every week of the season, before new stories are dealt
  const hc = coach(); if (hc) hc.trust += (58 - hc.trust) * .025; // trust drifts to the middle, so it has to be looked after
  settleBets(g); if (L.auto) return; L.prw = L.prn; L.prn = power().map(t => t.id); if (L.phase !== 'reg') return; milestones(); comeBackStories();
  const t = T(me()); if (t.nick && g && wonIt(g) && (g.h === me() ? g.as : g.hs) <= 7 && L.phase === 'reg') news(`${t.nick} ${/s$/.test(t.nick) ? 'allow' : 'allows'} ${plural(g.h === me() ? g.as : g.hs, 'point')} in a win over ${theT(oppOf(g))}.`);
}
function lifePlayoffs() { if (!L.auto && L.seeds.flat().includes(me())) post('january', {}); }
function lifeTitleGame() { if (!L.auto && myGame()) post('bigeve', {}); }
function lifePreseason() { for (const s of (L.soon || []).filter(s => s.k === 'goodbye').slice(0, 2)) post(s.k, s.d); L.soon = []; L.bets = []; L.vow = 0; if (chance(.5)) { const d = S.standout.find(); if (d) return void post('standout', d); } if (coach()) post('camp', {}); }
// The owner remembers a promise you repeated in the middle of the season.
function vowDue(ok) { if (L.vow !== L.year) return; L.vow = 0; if (!ok) { repBy(-5); news(`${ownerOf().fn} ${ownerOf().ln} remembers you saying "count on it".`, { bad: 1 }); } }
function jobsPassed() { const n = L.jobs?.length; if (!n) return; teamMor(4); news(`You stay in ${T(me()).city} and turn down ${n === 1 ? 'an offer' : n + ' offers'}. The locker room likes that.`); }
