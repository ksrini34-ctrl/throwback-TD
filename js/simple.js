// Simpler menus: fewer buttons along the bottom with the rest one press away, one list of what needs you, the front office
// as a menu, and the page in Settings where jobs are handed to the assistant (its rules are in auto.js).
// ---- the More button ----
// Buttons that go behind More when a row is crowded, with a line on what each one opens.
const ASIDE = [
  [/^trhelp$/, 'Good players at a spot where you are weak'],
  [/^sub\|lg\|Power$/, 'Team strength, stages and the best general managers'], [/^sub\|lg\|Records$/, 'The best games, seasons and careers'], [/^sub\|lg\|History$/, 'Your trophies, past seasons and the Hall of Fame'],
  [/^sub\|mn\|Market$/, 'What each position costs right now'], [/^sub\|mn\|Rivals$/, 'How much the other teams can spend'], [/^sub\|mn\|Signed$/, 'The biggest deals of the offseason'],
  [/^coaches$/, 'Every head coach in the league'], [/^promo\|/, 'Your coordinator takes over the team'], [/^sub\|dv\|past$/, 'How your earlier picks turned out'],
  [/^res\|/, 'Starters play, reserves wait and learn'], [/^swap\|/, 'With another man at his position'], [/^spot\|/, 'Change where he lines up'], [/^pt\|story$/, 'His career, awards and injuries'],
];
const aboutBtn = a => ASIDE.find(x => x[0].test(a))?.[1], actOf = b => b.match(/data-a="([^"]*)"/)?.[1] || '', wordOf = b => b.replace(/^<button[^>]*>|<\/button>$/g, '');
const FOLD = { on: 0, 0: [], 1: [] }; // what is behind More on the page (0) and on a screen over it (1), like a player
function foldFoot(foot) {
  if (typeof GP === 'object' && GP.on()) return foot; // the new frame has room for them all
  const big = foot.filter(b => !/class="ib"/.test(b)), out = big.filter(b => aboutBtn(actOf(b))); if (big.length < 5 || out.length < 2) return foot;
  const fold = FOLD[FOLD.on] = out.map(b => ({ a: actOf(b), t: wordOf(b), on: /class="on"/.test(b) })); const cur = fold.find(x => x.on), dot = !cur && fold.some(x => /dotr/.test(x.t));
  const keep = foot.filter(b => !out.includes(b)), i = keep.findIndex(b => /data-a="(stage|skipahead|startSeason|autoDraft)"/.test(b)); keep.splice(i < 0 ? keep.length : i, 0, btn('extra', `${cur ? (innerHeight > innerWidth && cur.t.length > 9 ? '' : 'More: ') + cur.t : 'More'}${dot ? ' <i class="dotr"></i>' : ''}`, cur ? 'on more' : 'more')); return keep;
}
{ const plain = page; page = o => plain({ ...o, foot: foldFoot(o.foot.filter(Boolean)) }); const open = screen; screen = f => { FOLD.on = 1; try { open(f); } finally { FOLD.on = 0; } }; }
function extraCard() {
  UI.under = UI.scr ? { f: UI.scr, from: UI.from } : null; modal(`<h2>More</h2><div class="xl">${FOLD[UI.under ? 1 : 0].map(x => `<button class="${x.on ? 'on' : ''}" data-a="goto|${x.a}"><b>${x.t}</b><small>${aboutBtn(x.a)}</small></button>`).join('')}</div><div class="row end">${btn('goto', 'Back')}</div>`);
}
// ---- what needs you ----
// Everything waiting for a decision, most urgent first: what it is, where to go, and the job that can do it for you.
function todo() {
  const out = [], add = (t, s, a, k) => out.push({ t, s, a, k }), off = L.phase === 'off', bad = prob(), mail = pendingStories(), t = T(me());
  const ideas = Auto.ideas(), has = k => ideas.some(x => x.k === k); if (ideas.length) add(ideas.length > 1 ? `${ideas.length} ideas from your assistant` : 'An idea from your assistant', esc(ideas[0].x) + (ideas.length > 1 ? ' and more' : ''), 'ideas');
  if (t.coach && freeScheme() && !pickedScheme()) add('Pick your offense', `Five schemes, each with its own plays. You run ${t.coach.os}`, 'schemes|o');
  if (bad && !off) add('Fix your roster', bad, 'ros|Reserve', 'aCut');
  for (const k of ['oc', 'dc']) if (!t[k] && (k !== 'coach' || off) && (off ? L.stage === 'coach' : true)) add(`Hire ${k === 'coach' ? 'a head coach' : k === 'oc' ? 'an offensive coordinator' : 'a defensive coordinator'}`, 'The job is open', 'staff|' + (k === 'coach' ? 'hc' : k), k === 'coach' ? 'aStaff' : 'aCord');
  if (!off) {
    const up = callUps(); if (up.length && !has('aRes')) add(up.length > 1 ? `${up.length} reserves should be playing` : `${nm(up[0].in)} should be playing`, up.some(u => u.hurt) ? 'A starter is out' : 'Better than the man who starts', 'todepth', 'aRes');
    const gap = POS.filter(k => { const a = roster(me()).filter(p => p.pos === k); return a.filter(p => !p.res && healthy(p)).length < LIMIT[k] && !a.some(p => p.res && healthy(p)); }); if (gap.length && !has('aSign')) add(`No healthy starter at ${andList(gap)}`, 'A 1.5M fill-in plays there until you sign someone', 'fapos|' + gap[0], 'aSign');
  }
  const call = mail.filter(x => x.k === 'call').length, rest = mail.length - call; if (rest && !has('aMail')) add(rest > 1 ? `${rest} messages` : 'A message', esc(mail.find(x => x.k !== 'call').t), 'mail', 'aMail'); if (call && !has('aCall')) add(call > 1 ? `${call} trade offers` : 'A trade offer', esc(mail.find(x => x.k === 'call').t), 'mail', 'aCall'); return out;
}
// One bar on Home. With only messages waiting it opens them, as before.
function todoBar() {
  const a = todo(); if (a.every(x => x.a === 'mail')) return storyBar();
  return `<button class="msg" data-a="todo">${icon('fa', 30)}<span class="grow"><small>${a.length > 1 ? `${a.length} things need you` : 'Needs you'}</small>${a[0].t}</span><u>Open</u></button>`;
}
function todoCard(done) {
  const a = todo(); if (!a.length) { closeModal(); return toast(done || 'Nothing needs you right now.'); }
  modal(`<h2>What needs you</h2>${done ? `<p class="good">${esc(done)}</p>` : ''}${a.map(x => `<div class="row nw nd2"><div class="grow"><b>${x.t}</b><small>${x.s}</small></div>${x.k ? btn('doit|' + x.k, 'Do it for me', 'sm') : ''}${btn(x.a, 'Open', 'sm')}</div>`).join('')}<div class="row end">${btn('view|more|auto', 'Auto settings')}${btn('close', 'Close')}</div>`);
}
// ---- GM office: six doors and where you stand ----
V.office = () => {
  const c = coach(), best = faPool()[0], mine = L.picks.filter(x => x.own === me() && x.y === L.year + 1).sort((a, b) => a.r - b.r), end = roster(me()).filter(p => p.con && p.con.yrs <= (L.phase === 'off' && !['review','retire','coach','scout'].includes(L.stage) ? 0 : 1)).length, need = needsBoard().filter(x => x.pos !== 'K').slice(0, 3).map(x => x.pos), pr = L.promises.filter(x => P(x.p)).length + (L.cneed && c ? 1 : 0);
  const door = (a, n, s, cls = '') => `<button class="${cls}" data-a="${a}"><b>${n}</b><small>${s}</small></button>`;
  return page({ t: 'GM office', sub: 'Trades, contracts and the draft', l: capChip(), r: dateChip(), foot: [homeB(), btn('view|more|auto', Auto.busy() ? `Auto settings (${Auto.count() + Auto.asks()} on)` : space().port ? 'Auto' : 'Auto settings'), btn('view|dynasty', 'Dynasty'), btn('lore', 'Stories'), btn('view|more|god', 'God mode'), L.phase==='off'?btn('view|calendar','Calendar'):'', typeof compLine === 'function' && btn('reals', 'Real players'), ...advOff()], body: (w, h, port) => `<div class="ofc"><div class="tiles">${
    door('view|trade', 'Trades', god('trade') ? 'Any trade works' : tradeClosed() ? 'Closed until after the season' : L.phase === 'reg' ? 'Open until Week 12' : 'Open')}${
    door('tblock', 'Trade block', `${myBlock().length ? `${myBlock().length} of yours listed` : 'Players teams will trade'}`, 'hot')}${
    door('view|fa', 'Free agents', best ? `Best: ${best.pos} ${esc(nm(best))}, ${stars(best)}★` : 'Nobody left')}${
    door('view|money', 'Contracts', end ? `${end} deal${end > 1 ? 's' : ''} ending` : 'No deals ending')}${
    door('view|draft', 'Draft', `${mine.length ? 'Picks: ' + mine.map(x => 'R' + x.r).join(' ') : 'No picks'}, ${L.scout} visit${L.scout === 1 ? '' : 's'}`)}${
    door('needs', 'Team needs', `Weakest: ${need.join(', ')}`)}</div>${
    tapPn('stand', 'Where you stand', `<div class="std"><div><span>Morale</span>${bar(morale(), 100, morale() < 45 ? 'b' : '')}<b>${Math.round(morale())}%</b></div><div><span>Reputation</span>${bar(L.rep)}<b>${Math.round(L.rep)}</b></div></div><div class="nl">${L.goal ? `Owner goal: ${GOALS[L.goal.k]}. ` : ''}${pr ? `${pr} promise${pr > 1 ? 's' : ''} to keep.` : 'No promises to keep.'}</div>`)}</div>` });
};
// ---- ideas: what the assistant would do, for you to say yes or no to ----
function ideasCard(msg, go) { // go: you were about to move on
  const a = Auto.ideas(); UI.igo = go ? 1 : 0; if (!a.length) { closeModal(); return go ? ACT.stage(1) : toast(msg || 'No ideas right now.'); }
  modal(`<h2>${a.length > 1 ? `${a.length} ideas` : 'An idea'} from your assistant</h2>${msg ? `<p class="good">${esc(msg)}</p>` : go ? '<p class="dim">Before you move on: these are gone after this step.</p>' : ''}${a.map((x, i) => `<div class="row nw nd2"><button class="grow look" data-a="idealook|${i}"><b>${esc(x.x)}</b><small>${esc(x.s)}</small></button>${btn(`ideay|${i}`, 'Yes', 'sm go')}${btn(`idean|${i}`, 'No', 'sm')}</div>`).join('')}<div class="row end">${a.length > 1 ? btn('ideaall', 'Yes to all') : ''}${go ? btn('ideaskip', 'Move on', 'go') : btn('close', 'Close')}</div>`);
}
// Draft picks and visits come one after another, so the next idea is worked out as soon as you answer.
function nextIdea() { if (L.phase === 'off' && L.stage === 'draft') { draftToMe(); Auto.run(['aVis', 'aDraft']); Auto.fresh(['aVis', 'aDraft']); } }
// ---- Settings: how much of each job is yours ----
const LEVELS = [[0, 'Me', 'You do it'], [2, 'Ask me', 'It has an idea, you say yes or no'], [1, 'Auto', 'It does it']];
// Five plans in one press first. Under them one row for each kind of job, and only the kind you open shows its single jobs.
function autoPage() {
  const tab = UI.sub.au || 'Jobs', plan = Auto.plan(), log = L.alog || [], three = (a, v, b) => `<div class="lv" role="group">${b.map(([n, t, d]) => `<button class="${n === v ? 'on' : ''}" aria-pressed="${n === v}" ${d ? `title="${d}"` : ''} data-a="${a}|${n}">${t}</button>`).join('')}</div>`;
  const job = ([k, n, d]) => `<div class="au one"><span><b>${n}</b><small>${d}</small></span>${three('autolv|' + k, Auto.lvl(k), LEVELS)}</div>`, lim = ([k, n, d, o]) => { const on = o.find(x => x[0] === Auto.lim(k)) || o[0]; return `<div class="au lm"><span><b>${n}</b>${on[2] || d ? `<small>${on[2] || d}</small>` : ''}</span>${three('autolim|' + k, on[0], o)}</div>`; };
  const group = g => { const a = AUTO.filter(x => x[3] === g), v = a.map(x => Auto.lvl(x[0])), same = v.every(x => x === v[0]), open = UI.sub.aug === g; return `<div class="au"><span><b>${AUTO_GROUP[g]}</b><small>${same ? a.map(x => x[1].toLowerCase()).join(', ').replace(/^./, c => c.toUpperCase()) : `${v.filter(x => x === 1).length} on auto, ${v.filter(x => x === 2).length} ask you, ${v.filter(x => !x).length} yours`}</small></span>${three('autogrp|' + g, same ? v[0] : -1, LEVELS)}<button class="sm ${open ? 'on' : ''}" aria-expanded="${open}" data-a="sub|aug|${open ? '' : g}">${open ? 'Close' : 'Each job'}</button></div>${open ? `<div class="ones">${a.map(job).join('')}</div>` : ''}`; };
  return page({ t: 'Auto settings', sub: { Limits: 'What your assistant may spend and trade', Keepers: 'Tap players it may never trade', Diary: 'What your assistant did' }[tab] || 'How much do you want to do?', foot: [ib('sub|set|', 'back', 'Settings'), ...[['Jobs', 'Jobs'], ['Limits', 'Its limits'], ['Keepers', 'Keepers'], ['Diary', 'Diary']].map(([k, n]) => btn('sub|au|' + k, n, k === tab ? 'on' : '')), Auto.ideas().length ? btn('ideas', `Ideas (${Auto.ideas().length})`, 'go') : ''], body: (w, h, port) =>
    tab === 'Jobs' ? scroller('auto', h, `<div class="how">${AUTO_PLAN.map(([n, d], i) => `<button class="${i === plan ? 'on' : ''}" aria-pressed="${i === plan}" data-a="autopre|${i}"><b>${n}</b><small>${d}</small></button>`).join('')}</div>${pn('Or choose for yourself', Object.keys(AUTO_GROUP).map(group).join(''), 'aup')}`)
    : tab === 'Limits' ? scroller('autol', h, `<div class="two aug">${pn('Money and style', AUTO_LIMIT.slice(0, 5).map(lim).join(''), 'aup')}${pn('Players and trades', AUTO_LIMIT.slice(5).map(lim).join(''), 'aup')}</div>`)
    : tab === 'Keepers' ? pgrid('kp', roster(me()).sort((a, b) => (b.hold || 0) - (a.hold || 0) || raw(b) - raw(a)), w, h, p => ({ a: 'autokeep|' + p.id, sel: p.hold, flags: p.hold ? '<span class="chip y">Keeper</span>' : '' }))
    : scroller('autod', h, pn('', log.length ? log.map(x => `<div class="nl"><span class="dim">${x.w === 'Preseason' || /^Week/.test(x.w) ? x.w : x.y + ' ' + x.w}:</span> ${esc(x.x)}</div>`).join('') : '<p class="dim">Nothing yet. It starts with your next game, or your next step in the offseason.</p>', 'aul')) });
}
{ const plain = V.more; V.more = () => UI.sub.set === 'auto' ? autoPage() : plain(); }
// ---- the offseason in one press ----
{ const plain = advance; advance = () => { const a = plain(), n = L.phase === 'off' ? Auto.ideas().length : 0; if (n) a.unshift(btn('ideas', `Ideas (${n})`)); return Auto.canSkip() ? [btn('skipahead', 'Skip ahead'), ...a.filter(b => !/"autoDraft"/.test(b)), ...(a.some(b => /"autoDraft"/.test(b)) ? [btn('stage', 'Next', 'go')] : [])] : a; }; }
// The assistant gets the team ready before a game or the season, so a change you made in the menus counts.
for (const k of ['play', 'simGame', 'bye', 'startSeason']) { const plain = ACT[k]; ACT[k] = (...r) => { if (Auto.busy()) Auto.ready(); return plain(...r); }; }
{ const plain = ACT.view; ACT.view = (v, s = '') => { if (v === 'more') UI.sub.set = s; plain(v); }; }
Object.assign(ACT, {
  extra: extraCard, goto(...r) { const u = UI.under; UI.under = null; closeModal(); if (u) { screen(u.f); UI.from = u.from; } if (r[0]) ACT[r[0]](...r.slice(1)); },
  todo: () => todoCard(), todepth() { closeModal(); ACT.ros('Lineup'); }, needs() { ACT.ros('Needs'); },
  doit(k) { const was = L.alog?.[0]; Auto.force = 1; Auto.job(k, 1); Auto.force = 0; Auto.fresh([k]); const n = (L.alog || []).indexOf(was), a = (L.alog || []).slice(0, was ? n < 0 ? 30 : n : 30); redo(); todoCard(a.length ? a.slice(0, 3).map(x => x.x).reverse().join(' ') : 'There was no good move to make. This one is yours.'); },
  autolv(k, v) { Auto.set(k, +v); redo(); }, autopre(i) { const f = AUTO_PLAN[i][2]; for (const a of AUTO) L.set[a[0]] = f(a[0]); L.sug = []; Auto.fresh(AUTO.map(a => a[0])); redo(); const n = Auto.ideas().length; toast(AUTO_PLAN[i][1] + (n ? ` ${n} idea${n > 1 ? 's' : ''} already.` : '')); },
  autogrp(g, v) { for (const a of AUTO) L.set[a[0]] = a[3] === g ? +v : Auto.lvl(a[0]); Auto.fresh(AUTO.filter(a => a[3] === g).map(a => a[0])); redo(); }, autolim(k, v) { L.set[k] = +v; Auto.fresh(AUTO.map(a => a[0])); redo(); }, autokeep(id) { const p = P(id); p.hold = p.hold ? 0 : 1; Auto.fresh(['aCall', 'aTrade', 'aCut', 'aDeal']); redo($('#modal').hidden ? null : p); },
  ideas: () => ideasCard(), ideay(i) { const go = UI.igo, x = Auto.ideas()[i]; if (!x) return ideasCard('', go); const e = Auto.yes(x); nextIdea(); redo(); if (e) nope(e); ideasCard(e ? '' : x.d, go); }, idean(i) { const go = UI.igo, x = Auto.ideas()[i]; if (x) Auto.nope(x); nextIdea(); redo(); ideasCard('', go); },
  ideaall() { const go = UI.igo, a = Auto.ideas(); let n = 0; for (const x of a) if (!Auto.yes(x)) n++; nextIdea(); redo(); ideasCard(n === a.length ? 'All done.' : `${n} of ${a.length} worked out.`, go); }, ideaskip() { closeModal(); ACT.stage(1); },
  idealook(i) { const x = Auto.ideas()[i]; if (!x) return; const [a, b, c] = x.a; if (x.f === 'trade') { closeModal(); UI.sub.ts = ''; UI.tr = { tid: a, mine: [...b], theirs: [...c] }; return ACT.view('trade'); } if (x.f === 'ans') { UI.mid = a; return ACT.mail(); } if (['hc', 'xhc', 'co', 'xco'].includes(x.f)) { closeModal(); return ACT.staff(x.f === 'hc' || x.f === 'xhc' ? 'hc' : a); } if (x.f === 'split') return ACT.backs(); if (x.f === 'line') return ACT.todepth(); const id = x.f === 'foc' ? a[0][0] : x.f === 'visit' ? a[0] : ['swap', 'ment'].includes(x.f) ? b : a; if (x.f !== 'prac' && P(id)) { UI.list = []; ACT.p(id); } },
  skipahead() { freshLists(); const w = Auto.skip(); UI.view = L.phase === 'pre' ? 'home' : { coach: 'coach', fa1: 'fa', fa2: 'fa', fa3: 'fa', draft: 'draft', udfa: 'draft' }[L.stage] || 'home'; if (w && L.stage === 'udfa') UI.view = 'roster'; redo(); if (L.final?.length) return waveCard(); toast(w || (L.phase === 'pre' ? `Welcome to ${L.year}. Auto settings lists what your assistant did.` : 'This step is yours.')); },
});
// Moving on with ideas still open shows them first. A new pick on the clock brings a new idea.
{ const plain = ACT.stage; ACT.stage = sure => { if (sure !== 1 && Auto.ideas().length) return ideasCard('', 1); plain(); }; }
for (const k of ['pick', 'td', 'scout']) { const plain = ACT[k]; ACT[k] = (...r) => { plain(...r); if (Auto.busy() && L.stage === 'draft') { nextIdea(); if (Auto.ideas().length || Auto.on('aDraft')) redo(k === 'scout' ? P(r[0]) : null); } }; }
