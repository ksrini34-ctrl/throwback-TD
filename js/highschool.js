// The start of College My Career: build your quarterback, his high school, the homecoming game, the offers it brings and signing day.
// Everything before the first college page lives here. The homecoming game borrows an exhibition's league (R23.ex), so no save is touched,
// and what has been earned waits in its own small storage key until he signs. x is UI.c260setup, hs is x.hs, hs.game is the finished game.
const HC_TOWNS = ['Odessa, TX', 'Massillon, OH', 'Valdosta, GA', 'Mobile, AL', 'Belle Glade, FL', 'Aliquippa, PA', 'Concord, CA', 'Tulsa, OK', 'Gary, IN', 'Monroe, LA', 'Yakima, WA', 'Rock Hill, SC', 'Joplin, MO', 'Provo, UT', 'Newport News, VA', 'Dearborn, MI', 'Kenosha, WI', 'Fargo, ND'];
const HC_SCHOOLS = ['Cedar Ridge', 'Lincoln', 'North Valley', 'Eastlake', 'Pine Bluff', 'Riverside', 'Mill Creek', 'Union', 'West Fork', 'Lakeview', 'Fairmont', 'Stone Bridge', 'Oak Hill', 'Summit', 'Harbor', 'Prairie View'];
const HC_MASCOTS = ['Hawks', 'Bobcats', 'Rams', 'Stallions', 'Vikings', 'Cougars', 'Wolves', 'Mustangs', 'Falcons', 'Titans', 'Knights', 'Scorpions'];
const HC_COLORS = [['#7a1f2b', '#f0c75e'], ['#1f3f7a', '#f4f4f0'], ['#1f5a48', '#f0c75e'], ['#c4551f', '#f4f4f0'], ['#4a2a6b', '#e8b64c'], ['#17131c', '#e8b64c'], ['#b8433c', '#f4f4f0'], ['#2b6f8a', '#f7e3a6'], ['#2f7a3f', '#f4f4f0'], ['#3a3f4a', '#ef8a3c']];
const HC_BEST = { balanced: 'Does a bit of everything', pocket: 'Accurate and calm under pressure', dual: 'Runs as well as he throws', strong: 'Throws it further than anyone' };
const HC_POSE = { balanced: ['ready', 0], pocket: ['aim', 0], dual: ['run', 2], strong: ['thrown', 0] };
const HC = { key: 'td36-recruit', on: 0, S: null, pid: 0, keep(x) { try { x ? localStorage.setItem(this.key, JSON.stringify({ x, adapt: !!UI.adapt })) : localStorage.removeItem(this.key); } catch { } }, kept() { try { const d = JSON.parse(localStorage.getItem(this.key) || 'null'); return d?.x?.hs?.game && d.x.career ? d : null; } catch { return null; } } };
const hcX = () => UI.c260setup?.career ? UI.c260setup : null, hcSchool = hs => ({ city: hs.school || 'Home', name: hs.mascot, c1: HC_COLORS[hs.colors][0], c2: HC_COLORS[hs.colors][1] });
const hcAb = s => s.replace(/[^a-z]/gi, '').slice(0, 3).toUpperCase() || 'HS';
const hcInk = t => lum(t.c2) > .35 ? t.c2 : lum(t.c1) > .35 ? t.c1 : '#ffe08a'; // the brighter color of a school, for words on the dark stage

// ---- 1. the quarterback ----
for (const [k, [pose, step]] of Object.entries(HC_POSE)) HS_PICS['qb' + k] = (g, w, h, r) => { const hs = hcX()?.hs, a = hs ? hcSchool(hs) : HS.sides()[0], b = HS.sides()[1], z = h > 88 && w > 62 ? 3 : 2, y = h - 7; HS.night(g, w, h, a, b, Math.round(h * .55), r); HS.man(g, HS.kit(a), 1, pose, w / 2 - 10 * z, y, z, 0, step); if (k === 'strong') HS.ball(g, w * .8, h * .22); };
c272Build = function () {
  const hs = hcX().hs, a = hs.skills, cap = C272_MAX[hs.stars], left = C272_BUDGET[hs.stars] - c272Spend(a), open = UI.hcSkills || left > 0;
  const cards = Object.entries(C271_PROFILES).map(([k, p]) => `<button class="hc-arch ${hs.archetype === k ? 'selected' : ''}" data-a="c272preset|${k}" aria-pressed="${hs.archetype === k}">${hsPic('qb' + k)}<span><b>${esc(p.name)}</b><em>${HC_BEST[k]}</em></span></button>`).join('');
  const skills = `<div class="v2attributes">${V2ATTR.map(k => `<div class="v2attribute"><span>${esc(ATTR[k])}</span><div>${v2Meter(a[k], 10)}</div><button data-a="c272skill|${k}|-1" aria-label="Less ${esc(ATTR[k])}" ${a[k] <= 1 ? 'disabled' : ''}>−</button><b>${a[k]}</b><button data-a="c272skill|${k}|1" aria-label="More ${esc(ATTR[k])}" ${left <= 0 || a[k] >= cap ? 'disabled' : ''}>+</button></div>`).join('')}</div>`;
  return mcSetup(v2Shell('Build your quarterback', left ? left + (left === 1 ? ' point' : ' points') + ' remaining' : '', polPanel('Archetype', `<div class="hc-archs">${cards}</div>`)
    + polPanel('How good are you?', s231Row('Recruit rating', 'What scouts say before homecoming', s231Choices('c271stars', [0, 1, 2, 3, 4, 5].map(n => [n, n ? n + '★' : 'Walk-on']), hs.stars)) + s231Row('Overall', '', `<strong class="hc-ovr">${v2Overall(a, true)}</strong>`) + s231Row('Skills', left ? left + ' points remaining' : 'Set for you by the archetype', polBtn('hcskills', open ? 'Hide' : 'Customize')) + (open ? skills : '')), polBtn('close', 'Back') + polBtn('hcprofile', 'Make your player', left ? 'disabled' : 'v2primary')));
};
ACT.hcskills = s231Position(() => { UI.hcSkills = !UI.hcSkills; screen(c272Build); });
ACT.hcbuild = () => { c271Capture(); screen(c272Build); };
ACT.hcprofile = () => { const hs = hcX()?.hs; if (!hs) return; if (c272Spend(hs.skills) !== C272_BUDGET[hs.stars]) { UI.hcSkills = 1; screen(c272Build); return nope('Use your remaining skill points first.'); } screen(c271Setup); };
ACT.c271stars = s231Position(v => { const hs = hcX()?.hs; if (!hs || hs.game) return; hs.stars = clamp(+v || 0, 0, 5); hs.skills = c272Preset(hs); hs.skillStars = hs.stars; screen(c272Build); });
for (const k of ['c272preset', 'c272skill']) ACT[k] = s231Position(ACT[k]);
ACT.c270career = () => {
  const kept = HC.kept(); if (kept) { UI.adapt = kept.adapt; UI.c260setup = kept.x; return screen(hcOffers); } if (!freeSlot()) return nope('No free save slots.');
  UI.adapt = false; UI.hcSkills = 0; const hs = { name: 'Jordan Mercer', school: pick(HC_SCHOOLS), hometown: pick(HC_TOWNS), mascot: pick(HC_MASCOTS), colors: ri(0, HC_COLORS.length - 1), num: 12, stars: 3, archetype: 'balanced' };
  hs.skills = c272Preset(hs); hs.skillStars = 3; UI.c260setup = { tid: -1, diff: 1, style: 'realistic', career: true, name: hs.name, hs }; c302Profile(UI.c260setup, 'college'); screen(c272Build);
};

// ---- 2. who he is and where he plays ----
{ const old = c271Setup; c271Setup = function () {
  const x = hcX(); if (!x) return old(); const hs = x.hs, t = hcSchool(hs);
  return mcSetup(v2Shell('High school profile', '', polPanel('Your player', `<div class="hc-fields">${v2Field('Player name', 'c271name', hs.name)}${v2Field('Hometown', 'c271town', hs.hometown)}<label class="v2label">Number<select id="hcnum">${Array.from({ length: 20 }, (_, i) => `<option ${i === hs.num ? 'selected' : ''}>${i}</option>`).join('')}</select></label></div>`)
    + c302CreatePanel('college', x).replace(/<p class="v2muted">.*?<\/p>/, '').replace('Appearance &amp; measurements', 'Looks').replace('Appearance & measurements', 'Looks')
    + polPanel('Your high school', `<div class="hc-fields two">${v2Field('School', 'c271school', hs.school)}${v2Field('Team name', 'hcmascot', hs.mascot)}</div><div class="hc-colors" role="group" aria-label="Team colors">${HC_COLORS.map((c, i) => `<button data-a="hccolor|${i}" class="${i === hs.colors ? 'selected' : ''}" aria-pressed="${i === hs.colors}" aria-label="Colors ${i + 1}">${helmet({ c1: c[0], c2: c[1] }, 58)}</button>`).join('')}</div>`), polBtn('hcbuild', 'Back') + polBtn('hcgame', 'Homecoming', 'v2primary')));
}; }
{ const old = c271Capture; c271Capture = function () { old(); const hs = hcX()?.hs, m = $('#hcmascot'), n = $('#hcnum'); if (!hs) return; if (m?.id === 'hcmascot') hs.mascot = m.value.trim().slice(0, 20) || hs.mascot; if (n?.id === 'hcnum') hs.num = clamp(+n.value || 0, 0, 99); }; }
ACT.hccolor = s231Position(i => { const hs = hcX()?.hs; if (!hs || !HC_COLORS[+i]) return; c271Capture(); hs.colors = +i; screen(c271Setup); });
ACT.c272profile = () => { if (hcX()) screen(c271Setup); };
// Difficulty and style sit on the homecoming page in a career, so they redraw the page that is open.
for (const [k, f] of [['c271diff', 'diff'], ['c271style', 'style']]) { const old = ACT[k]; ACT[k] = s231Position(v => { const x = hcX(); if (!x) return old(v); x[f] = f === 'diff' ? +v : v; screen(UI.scr); }); }

// ---- 3. homecoming ----
function hcMatch(hs) { // another school from down the road, drawn once
  if (hs.opp) return hs.opp; const far = (a, b) => [1, 3, 5].reduce((n, i) => n + Math.abs(parseInt(a.slice(i, i + 2), 16) - parseInt(b.slice(i, i + 2), 16)), 0), mine = HC_COLORS[hs.colors][0], cs = HC_COLORS.filter(c => far(c[0], mine) > 130), c = pick(cs.length ? cs : HC_COLORS), w = ri(4, 7);
  return hs.opp = { city: pick(HC_SCHOOLS.filter(s => s.toLowerCase() !== (hs.school || '').toLowerCase())), name: pick(HC_MASCOTS.filter(s => s !== hs.mascot)), c1: c[0], c2: c[1], rec: `${w}-${8 - w}` };
}
function hcGamePage() {
  const x = hcX(), hs = x.hs, t = hcSchool(hs), o = hcMatch(hs), side = (t, sub) => `<div style="--tc:${t.c1};--tc2:${t.c2}">${helmet(t, 116)}<b>${esc(t.city)}</b><span>${esc(t.name)}</span><em>${esc(sub)}</em></div>`;
  return mcSetup(v2Shell('Homecoming', '', `<section class="hc-match">${side(t, hs.name + ', #' + hs.num)}<strong>vs</strong>${side(o, o.rec + ' this season')}</section><p class="hc-say">College scouts are in the stands. Play well and bigger schools call. Play badly and some hang up.</p>`
    + polPanel('Game settings', s231Row('Difficulty', '', s231Choices('c271diff', DIFF.map((d, i) => [i, d.n]), x.diff)) + s231Auto(x.diff) + s231Row('Game style', '', s231Choices('c271style', [['realistic', 'Realistic'], ['arcade', 'Arcade']], x.style))), polBtn('c272profile', 'Back') + polBtn('hcsim', 'Sim the game') + polBtn('hcplay', 'Play the game', 'v2primary')));
}
ACT.hcgame = () => { const x = hcX(); if (!x || x.hs.game) return; c271Capture(); const hs = x.hs; if (!hs.school) hs.school = pick(HC_SCHOOLS); if (hs.opp && hs.opp.city.toLowerCase() === hs.school.toLowerCase()) delete hs.opp; screen(hcGamePage); };
function hcLeague(x) { // two high school teams and nothing else. The better he is, the better the school they line up against him.
  const hs = x.hs, o = hcMatch(hs), tier = .6 + hs.stars * .34, theirs = tier + .35; collegeCreate(0, x.diff, [-1]); L.set.style = x.style; L.set.q = 180; L.diff = x.diff;
  for (const [i, d] of [[0, hcSchool(hs)], [1, o]]) { const t = T(i); Object.assign(t, { city: d.city, name: d.name, ab: hcAb(d.city), c1: d.c1, c2: d.c2, tier: i ? theirs : tier, prestige: i ? theirs : tier }); for (const pos of POS) for (let n = 0; n < LIMIT[pos] + (C260_BACKUPS[pos] || 0); n++) { const p = collegePlayer(t, pos, ri(1, 4), n >= LIMIT[pos], NAT[pos]?.[n % NAT[pos].length]); p.age -= 4; collegeAdd(t, p); } }
  if (T(1).ab === T(0).ab) T(1).ab = T(1).ab.slice(0, 2) + 'X';
  const p = makePlayer('QB', 3, 17, 3.5); Object.assign(p, v2Identity(hs.name || 'Jordan Mercer'), { tid: 0, cy: 4, exp: 3, college: T(0).city, con: null, res: false, num: hs.num, att: { ...hs.skills } }); setAthleticCeilings(p); c302ApplyProfile(p, x, 'college'); collegeAdd(T(0), p); T(0).cDepth = { QB: [p.id] }; HC.pid = p.id;
  HC.S = { lvl: 2, c: [T(0).c1, hcInk(T(0))], art: 'star', big: 'HOMECOMING', tag: '', eyebrow: 'Homecoming', sky: 'night', wx: 'clear', wind: 0, half: 1 };
}
const HC_GRADES = [[9.3, 'A+'], [8.4, 'A'], [7.6, 'A-'], [6.9, 'B+'], [6.2, 'B'], [5.5, 'B-'], [4.8, 'C+'], [4.1, 'C'], [3.4, 'C-'], [2.2, 'D'], [-99, 'F']];
function hcBook(G, x) { // what the scouts wrote down. An average game leaves the rating where it was, the best ones are worth a whole star.
  if (G.sc[0] === G.sc[1]) collegeResolveTie(G); const hs = x.hs, b = G.box[HC.pid] || {}, score = gameScore('QB', b), won = G.sc[0] > G.sc[1], lift = clamp((score - 5.6 - hs.stars * .33) / 3.2 + (won ? .1 : -.1), -1, 1);
  hs.before = hs.stars; hs.level = clamp(hs.stars + lift, 0, 5); hs.stars = Math.round(hs.level); hs.game = { us: G.sc[0], them: G.sc[1], won, opp: T(1).city, line: dayLine('QB', b), grade: HC_GRADES.find(g => score >= g[0])[1], score }; hs.final = []; HC.keep(x);
}
ACT.hcplay = () => {
  const x = hcX(); if (!x || x.hs.game || R23.ex) return; const prior = { L, id: NEXT_ID, slot };
  try { R23.ex = prior; hcLeague(x); HC.on = 1; UI.onClose = null; closeModal(); SND.init(); Game.start({ h: 0, a: 1 }); } catch (e) { HC.on = 0; L = prior.L; NEXT_ID = prior.id; slot = prior.slot; R23.ex = null; $('#game').hidden = true; document.body.style.overflow = ''; nope(e.message || 'The game could not start.'); }
};
ACT.hcsim = () => {
  const x = hcX(); if (!x || x.hs.game || R23.ex) return; const prior = { L, id: NEXT_ID, slot };
  try { R23.ex = prior; hcLeague(x); hcBook(simOut(newGame(0, 1, {})), x); } finally { L = prior.L; NEXT_ID = prior.id; slot = prior.slot; R23.ex = null; } screen(hcOffers); SND.play(x.hs.game.won ? 'win' : 'lose');
};
{ const old = F.start; F.start = function (G, ...a) { if (HC.on === 1) { HC.on = 2; const S = HC.S; Object.assign(G, { bs: S, wx: S.wx, wind: S.wind, sky: S.sky }); } return old.call(this, G, ...a); }; }
{ const old = Game.end; Game.end = function () { if (!HC.on) return old.call(this); const x = hcX(), G = this.G; clearTimeout(this.tm); F.stop(); hcBook(G, x); r23ExExit(); SND.play(x.hs.game.won ? 'win' : 'lose'); }; }
{ const old = r23ExExit; r23ExExit = function () { const was = HC.on, x = was && hcX(); HC.on = 0; old(); if (x) screen(x.hs.game ? hcOffers : hcGamePage); }; } // leaving early goes back to the kickoff
{ const old = Game.act.menu; Game.act.menu = function (...a) { old.apply(this, a); const b = HC.on && document.querySelector('[data-a=quitgame]'); if (b) b.textContent = 'Leave the game'; }; }

// ---- 4. the offers ----
// Chance of an offer in percent: a row for each star rating, a column for each school prestige. In-between ratings count too, so every good drive helps.
const HC_ODDS = [[45, 0, 0, 0, 0], [75, 15, 0, 0, 0], [90, 60, 12, 0, 0], [90, 85, 45, 8, 0], [90, 90, 85, 50, 18], [100, 100, 100, 100, 100]];
{ const old = c271Offers; c271Offers = function (hs) { if (!hs.game) return old(hs); const v = clamp(hs.level, 0, 5), n = Math.min(4, Math.floor(v)), k = v - n, seed = c271Hash([hs.name, hs.school, hs.hometown].join('|')); return C260_TEAMS.filter(t => c271Hash(seed + ':' + t.id) % 100 < HC_ODDS[n][t.tier - 1] * (1 - k) + HC_ODDS[n + 1][t.tier - 1] * k).map(t => t.id); }; }
const HC_GROUPS = [['Bigger schools', 'You would likely sit behind someone at first.', f => f < 0], ['Your level', 'You would fight for the job.', f => f === 0], ['Play early', 'A good chance to start as a freshman.', f => f > 0]];
const hcCard = (t, hs) => `<button class="c271-school ${hs.final.includes(t.id) ? 'selected' : ''}" data-a="c271school|${t.id}" aria-pressed="${hs.final.includes(t.id)}" style="--school:${t.c1}">${helmet(t, 52)}<div><b>${esc(t.city)}</b><span>${esc(t.name)} · ${t.tier}★ prestige</span></div></button>`;
function hcOffers() {
  const x = hcX(), hs = x.hs, g = hs.game, ids = c271Offers(hs), up = hs.stars - hs.before, order = c271Hash(hs.name + hs.school), star = n => n ? n + '★' : 'Walk-on';
  const groups = HC_GROUPS.map(([n, d, f]) => [n, d, C260_TEAMS.filter(t => ids.includes(t.id) && f(hs.stars - t.tier)).sort((a, b) => b.tier - a.tier || c271Hash(order + ':' + a.id) - c271Hash(order + ':' + b.id)).slice(0, 4)]).filter(q => q[2].length);
  const slots = [0, 1, 2].map(i => { const t = C260_TEAMS[hs.final[i]]; return t ? `<button data-a="c271school|${t.id}" style="--tc:${t.c1}" aria-label="Take ${esc(t.city)} off the table">${helmet(t, 64)}<b>${esc(t.city)}</b></button>` : '<span>Empty</span>'; }).join('');
  return mcSetup(v2Shell('Your offers', '', `<section class="hc-result ${g.won ? 'won' : ''}"><div class="hc-grade"><b>${g.grade}</b><span>scouts’ grade</span></div><div><h2>${g.won ? 'Won' : 'Lost'} ${g.us}-${g.them} ${g.won ? 'over' : 'to'} ${esc(g.opp)}</h2><p>${esc(g.line)}</p></div><div class="hc-stars"><b>${up ? `${star(hs.before)} <i>to</i> ` : ''}${star(hs.stars)}</b><span>${up > 0 ? 'Your rating went up' : up < 0 ? 'Your rating went down' : 'Your rating held'}</span></div></section>`
    + polPanel(`${ids.length} ${hs.stars ? ids.length === 1 ? 'offer' : 'offers' : 'walk-on spots'}`, `<p class="hc-say">Pick up to three schools to bring to signing day.</p><div class="hc-slots">${slots}</div>`)
    + groups.map(([n, d, ts]) => polPanel(n, `<p class="hc-say">${d}</p><div class="c271-schools">${ts.map(t => hcCard(t, hs)).join('')}</div>`)).join('') + (ids.length > groups.reduce((n, q) => n + q[2].length, 0) ? polBtn('hcall', `See all ${ids.length}`) : ''), polBtn('close', 'Back') + polBtn('hcover', 'Start over') + polBtn('hcsign', 'Signing day', hs.final.length ? 'v2primary' : 'disabled')));
}
ACT.hcoffers = () => { if (hcX()?.hs.game) screen(hcOffers); };
ACT.hcall = () => { UI.c271Picker = { kind: 'career' }; screen(c271Picker); };
ACT.hcover = () => { modal('<h2>Start over?</h2><p>Your player, the homecoming game and the offers are gone for good.</p>' + polBtn('hcoverdo', 'Start over', 'pol-danger') + polBtn('hcoffers', 'Keep this player', 'v2primary')); };
ACT.hcoverdo = () => { HC.keep(null); ACT.c270career(); };
{ const old = ACT.c271school; ACT.c271school = v => { const x = hcX(), hs = x?.hs; if (UI.c271Picker?.kind === 'ex' && UI.scr === c271Picker || !hs?.game) return old(v); const id = +v, i = hs.final.indexOf(id); if (i >= 0) hs.final.splice(i, 1); else { if (!c271Offers(hs).includes(id)) return nope('This school has not offered you a place.'); if (hs.final.length > 2) return nope('Three schools at most. Take one off first.'); hs.final.push(id); } HC.keep(x); UI.scr === hcOffers ? hcRedo() : screen(hcOffers); }; }
const hcRedo = s231Position(() => screen(hcOffers));
{ const old = ACT.c271pickback; ACT.c271pickback = () => UI.c271Picker?.kind === 'career' && UI.c271Picker.conf === undefined && hcX()?.hs.game ? screen(hcOffers) : old(); }

// ---- 5. signing day ----
function hcSignPage() {
  const x = hcX(), hs = x.hs, t = C260_TEAMS[hs.pick], home = hcSchool(hs), im = (c, z) => `<img class="hc-face" src="${portrait({ ...hsFaceOf(x), num: hs.num, c1: c.c1, c2: c.c2 })}" width="${z}" alt="">`, who = esc(hs.name || 'Jordan Mercer');
  if (!t) return bsWrap({ lvl: 3, c: [home.c1, hcInk(home)] }, 'hc-sign', `<header><small>${esc(home.city)} ${esc(home.name)}</small><h1>Signing day</h1></header><div class="hc-desk">${im(home, 190)}<div class="hc-hats">${hs.final.map(id => { const q = C260_TEAMS[id]; return `<button data-a="hcpick|${id}" style="--tc:${q.c1}">${helmet(q, 120)}<b>${esc(q.city)}</b></button>`; }).join('')}</div></div><p>${hs.final.length > 1 ? 'Pick up the helmet of your new school.' : 'Pick up the helmet to make it official.'}</p>`, polBtn('hcoffers', 'Back to offers'));
  const bits = POL.prefs.motion ? `<div class="bs-conf" aria-hidden="true">${Array.from({ length: 46 }, (_, i) => `<i style="left:${spin(i, 5) % 100}%;background:${[t.c1, t.c2, hcInk(t), '#ffffff'][i % 4]};animation-delay:${-(spin(i, 9) % 50) / 10}s;animation-duration:${3 + spin(i, 2) % 30 / 10}s"></i>`).join('')}</div>` : '';
  return bsWrap({ lvl: 3, c: [t.c1, hcInk(t)] }, 'hc-sign done', `${bits}<header><small>It’s official</small><h1>${esc(t.city)}</h1></header><div class="hc-new">${im(t, 210)}${helmet(t, 150)}</div><p><b>${who}</b>, ${hs.stars ? hs.stars + '★ ' : 'walk-on '}quarterback from ${esc(home.city)}, is joining the ${esc(t.city)} ${esc(t.name)}.</p>`, polBtn('hcunpick', 'Pick again') + polBtn('hcstart', 'Start freshman year', 'v2primary'));
}
ACT.hcsign = () => { const hs = hcX()?.hs; if (!hs?.final?.length) return nope('Pick at least one school first.'); delete hs.pick; SND.init(); screen(hcSignPage); SND.play('bsband'); };
ACT.hcpick = v => { const hs = hcX()?.hs; if (!hs?.final?.includes(+v)) return; hs.pick = +v; screen(hcSignPage); SND.play('champ'); };
ACT.hcunpick = () => { delete hcX()?.hs.pick; screen(hcSignPage); };
ACT.hcstart = () => { const x = hcX(); if (!C260_TEAMS[x?.hs.pick] || L) return; x.tid = x.hs.pick; ACT.c260start(); if (L?.collegeCareer) HC.keep(null); };
{ const old = c270StartCareer; c270StartCareer = function (x) {
  const p = old(x), hs = x.hs; if (!hs?.game) return p; p.num = hs.num; const t = T(me()), kept = L.collegeCareer.highSchool, over = hs.final.filter(i => i !== hs.pick).map(i => C260_TEAMS[i].city);
  for (const h of [kept, p.highSchool]) { h.offers = c271Offers(hs).length; h.over = over; delete h.final; delete h.pick; delete h.opp; } news(`${hs.stars ? hs.stars + '★ quarterback' : 'Walk-on quarterback'} ${full(p)} signs with ${t.city}${over.length ? ` over ${over.join(' and ')}` : ''}.`, { big: 1, p: p.id }); return p;
}; }
if (!L && $('#game').hidden) render();
