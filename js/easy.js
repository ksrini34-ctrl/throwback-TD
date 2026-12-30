// Simpler paths through the menus: the roster's screens side by side instead of tabs inside tabs, and what the short words mean.
// Each roster screen: its title, and where it lives in UI.sub (ro, then dp or rsv). c marks the coaching screens, which are reached from Coaching.
const ROS = {
  Players: { t: 'Roster', ro: 'Offense' }, Lineup: { t: 'Lineup', s: 'Tap a spot to change who plays there', ro: 'Depth', dp: 'Depth chart', c: 1 }, Carries: { t: 'Carries', s: 'Who runs the ball, and how often', ro: 'Depth', dp: 'Carries', c: 1 }, Health: { t: 'Health', s: 'Injuries, rest and practice', ro: 'Reserve', rsv: 'Medical', c: 1 },
  Needs: { t: 'Team needs', s: 'Ranked against the league', ro: 'Depth', dp: 'Needs' }, Mentors: { t: 'Mentors', s: 'Veterans teach the young', ro: 'Reserve', rsv: 'Mentors', c: 1 }, Growth: { t: 'Player growth', ro: 'Growth', c: 1 }, Cap: { t: 'Salary cap', s: 'Where your money goes', ro: 'Cap' },
};
const rosNow = () => { const s = UI.sub, ro = s.ro || 'Offense'; return ro === 'Depth' ? { Carries: 'Carries', Needs: 'Needs' }[s.dp] || 'Lineup' : ro === 'Reserve' ? { Medical: 'Health', Mentors: 'Mentors' }[s.rsv] || 'Players' : ROS[ro] ? ro : 'Players'; };
// The words a new general manager may not know.
const WORDS = [
  ['Positions', [['OT, IOL', 'Offensive tackles, and the guards and center between them'], ['EDGE, IDL', 'Defensive line: outside rushers and inside linemen'], ['CB, S', 'Cornerbacks cover receivers, safeties play deep'], ['LB, TE', 'Linebacker, tight end']]],
  ['Players', [['Overall', 'How good he is now. 65 is the end of the bench, 80 a starter, 97 and up the best'], ['Upside', 'How much better he can still get'], ['Energy', 'Tired players play worse and get hurt more'], ['Fit', 'How well he suits your chosen scheme and his spot'], ['Reserve', 'Up to 5 men who wait. They never play or get hurt'], ['Injured reserve (IR)', 'Up to 5 injured men who do not count as reserves. They stay for at least 4 games'], ['Fill-in', 'A 1.5M stand-in when nobody healthy can play']]],
  ['Money and deals', [['Cap room', 'What you can still spend. Every team gets 185M a year'], ['Wave', 'Free agency has three. The best players decide first'], ['Franchise tag', 'Keeps one player for a year at a high price'], ['Trade block', 'Players a team would give up, a bit cheaper']]],
  ['Teams', [['Contending', 'Wants proven players now'], ['Buying', 'One or two starters short'], ['Selling', 'Gives up veterans for picks'], ['Rebuilding', 'Wants picks and young players most']]],
];
const wordsScreen = () => page({ t: 'What the words mean', foot: [closeB()], body: (w, h) => scroller('wds', h, `<div class="two aug">${WORDS.map(([t, a]) => pn(t, a.map(([k, x]) => `<div class="wd"><b>${k}</b><span>${x}</span></div>`).join(''))).join('')}</div>`) });
Object.assign(ACT, {
  ros(k) { const r = ROS[k], ro = r ? r.ro : k; UI.sub.dp = r?.dp || ''; UI.sub.rsv = r?.rsv || ''; ACT.sub('ro', ro); }, words() { screen(wordsScreen); }, needman: () => ACT.trhelp(),
});
