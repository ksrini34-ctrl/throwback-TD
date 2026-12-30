// Online leagues: the home page of a league in the look of the franchise home, the settings, and the pages where you pick, create or
// join a league. Loads after js/olchat.js. Only drawing, except the settings a player keeps on this device (LV.PREFS).
MC_ART.crown = '........... #....#....# ##..###..## ##..###..## ########### ########### ########### ########### ........... ########### ###########';
OL_TABS.push(['set', 'Settings']);
Object.assign(OC_ICON, { run: 'board', set: 'settings', gm: 'deal' });
const OH_ORDER = ['home', 'gm', 'run', 'team', 'trades', 'fa', 'league', 'chat', 'people', 'set'], OH_MORE = ['team', 'league', 'people', 'set'], ohSort = k => (OH_ORDER.indexOf(k) + 1 || 50); // OH_MORE: not in the bar of a phone
const ohTabs = () => { const n = olOffers().length; return [OL_TABS[0], ...olMore(), ...OL_TABS.slice(1)].map(([k, t]) => [k, k === 'trades' && n ? `Trades (${n})` : t]).sort((a, b) => ohSort(a[0]) - ohSort(b[0])); };
const ohRail = () => { const t = T(OL.tid); return `<div class="mcid">${helmet(t, 56)}<div><b>${esc(t.name)}</b><small>${recStr(t)}, ${POL_RANK()}</small></div></div><div class="mcsave"><button class="r232-save" data-a="olexit">All leagues</button></div><nav class="cxnav mcnav gpnav" aria-label="Online league">${ohTabs().map(([k, n]) => `<button class="v2btn ${OH_MORE.includes(k) ? 'gpwide' : ''} ${k === 'home' ? 'selected' : ''}" ${k === 'home' ? 'aria-current="page"' : ''} data-a="oltab|${k}">${mcIcon(OC_ICON[k] || 'star')}<span>${esc(n)}</span></button>`).join('')}</nav>`; };

// ==== the home page ====
const ohBtn = (a, n, go) => `<button class="v2btn ${go ? 'v2primary' : ''}" data-a="${a}">${n}</button>`, ohName = tid => { const w = OL.who(tid); return w ? w.you ? 'You' : esc(w.name) : ''; };
const ohLast = () => { const wk = (L.sched || []).slice(1).map((w, i) => ['Week ' + (i + 1), w]), po = ['post', 'off'].includes(L.phase) ? (L.po || []).map((w, i) => [ROUND[i], w]) : []; return [...wk, ...po].map(([n, w]) => [n, w.filter(g => g.hs !== undefined)]).filter(x => x[1].length).at(-1); };
// Your next game: what to say about it and the button that goes with it.
function ohPlay(g) {
  const home = g.h === OL.tid, o = home ? g.a : g.h, them = OL.who(o), r = olRes(g), x = olLive(g), i = home ? 0 : 1, up = x?.here[1 - i], n = them ? esc(them.name) : esc(tname(o));
  if (r) return { t: `${r.sc[i] > r.sc[1 - i] ? 'You won' : r.sc[i] < r.sc[1 - i] ? 'You lost' : 'You tied'} ${r.sc[i]}-${r.sc[1 - i]}. It counts when the commissioner sims the week.`, done: 1 };
  if (x && !x.mine && x.status !== 'open') return { t: `${n} is finishing this game against the computer. ${olBrief(x)}` };
  if (x?.status === 'live') return { t: `Your game is still going. ${olBrief(x)}${them && x.live !== false && up ? ` ${n} is there.` : ''}`, go: 'Back to the game' };
  if (them) return { t: up ? `${n} is ready and waiting for you.` : `You both have to be here to play. ${n} sees when you are waiting.`, go: up ? `Play ${n} now` : `Play ${n} live` };
  return { t: 'You play your offense, the computer runs the other team.', go: 'Play this game' };
}
const ohSide = tid => { const t = T(tid), n = ohName(tid); return clSide(t, `${recStr(t)}${n ? `, ${n}` : ''}`); };
function ohStage() {
  const g = L.phase === 'off' ? null : olMine(), t = T(OL.tid), boss = OL.info.boss, p = g && ohPlay(g), runs = boss ? Object.entries(OL_RUNS).filter(([, r]) => r.on()) : [], who = esc(OL.info.people.find(p => p.boss)?.name || 'The commissioner'); let text = '', acts = '', title = '';
  if (g) { text = `${p.t} ${L.set.q / 60} minute quarters, ${DIFF[L.diff].n.toLowerCase()} difficulty.`; if (p.go && Cloud.signedIn()) acts = ohBtn('lvplay', p.go, 1); }
  else if (L.phase === 'off') {
    title = STAGE_NAME[L.stage]; text = 'The computer looks after your team in this step.';
    if (olOffOn()) { const b = document.createElement('div'); b.innerHTML = ogHandPanel(1); text = b.querySelector('p')?.innerHTML || text; acts = [...b.querySelectorAll('button')].map(e => ohBtn(e.dataset.a, e.innerHTML, e.classList.contains('v2primary'))).join(''); }
  } else { title = L.phase === 'post' ? L.alive?.flat().includes(t.id) ? 'You rest this round' : 'Your season is over' : L.phase === 'pre' ? 'Preseason' : 'Bye week'; text = L.phase === 'post' ? 'The playoffs go on.' : 'No game this week.'; }
  const main = /v2primary/.test(acts); acts += runs.map(([k, r], i) => ohBtn('olsim|' + k, esc(r.n()), !main && !i)).join('');
  if (!boss && !oaOn()) text += ` ${who} decides when the league moves on.`; const small = esc(olWhen().replace(/^\d+ · /, '').replace(/^Offseason: .*/, L.year + ' offseason').replace('Preseason', 'Week 1'));
  return `<section class="clstage ohstage ${g ? '' : 'solo'}" style="--tc:${t.c1};--oc:${g ? T(g.h === t.id ? g.a : g.h).c1 : t.c1}">${ohSide(t.id)}<div class="clvs"><small>${small}</small><h2>${g ? g.h === t.id ? 'vs' : 'at' : title}</h2>${g ? '' : `<p>${text}</p>`}</div>${g ? ohSide(g.h === t.id ? g.a : g.h) : ''}<div class="clgo">${acts}${g ? `<p>${text}</p>` : ''}</div></section>`;
}
// What waits for you besides the game: [text, where, button].
function ohWaits() {
  const out = [], n = olOverNow(), of = olOffers(), ups = L.phase !== 'off' && L.olmg && T(OL.tid).dep ? omUps(OL.tid) : [], men = OL.info.boss && L.phase !== 'off' ? olWeek().filter(g => OL.who(g.h) && OL.who(g.a) || g.hs === undefined && (OL.who(g.h) || OL.who(g.a))) : [];
  if (n) out.push([`You are ${n} over the roster limit. Choose who to cut before your next game, or the computer does it when the week is simmed.`, 'team', 'Your roster']);
  if (olDrafting()) out.push(['The draft is on.', 'gm', 'Open the draft']);
  if (of.length) out.push([of.length === 1 ? `${esc(OL.who(of[0].a)?.name || tname(of[0].a))} sent you a trade offer.` : `You have ${of.length} trade offers.`, 'trades', 'See the offer' + (of.length > 1 ? 's' : '')]);
  if (ups.length) out.push([`${esc(full(ups[0].in))} is better than ${ups[0].out.rand ? 'the fill-in' : esc(nm(ups[0].out))} in your lineup.`, 'run', 'Depth chart']);
  if (men.length && men.every(g => olRes(g))) out.push(['Everybody has played. You can sim the week.', '', '']); else if (OL.info.boss) { const o = olOverWho().trim(); if (o) out.push([o, '', '']); }
  return out;
}
let ohGame = (g, st) => { const row = (t, s, o) => `<span class="${s !== undefined && s > o ? 'won' : ''} ${t === OL.tid ? 'me' : ''}">${helmet(T(t), 26)}<b>${esc(tname(t))}</b>${OL.who(t) ? `<i>${ohName(t)}</i>` : ''}<strong>${s ?? recStr(T(t))}</strong></span>`; return `<div class="ohgame">${row(g.a, g.as, g.hs)}${row(g.h, g.hs, g.as)}${st ? `<small>${st}</small>` : ''}</div>`; };
function ohNow() { // this week's games with people in them
  const ppl = OL.people(), a = L.phase === 'off' ? [] : olWeek().filter(g => g.hs === undefined && (ppl.has(g.h) || ppl.has(g.a))); if (!a.length) return '';
  const st = g => { const r = olRes(g), x = olLive(g); return r ? 'Final' : x?.status === 'live' ? x.here.some(Boolean) ? 'Being played' : 'Started' : x?.here.some(Boolean) ? 'Waiting to start' : 'Not played yet'; };
  return clBox('This week', `<div class="ohgames">${a.map(g => { const r = olRes(g); return ohGame(r ? { ...g, hs: r.sc[0], as: r.sc[1] } : g, st(g)); }).join('')}</div><p>Games nobody plays are simmed with the week.</p>`);
}
const ohChat = () => { if (OC.off) return '<p>The message board is not switched on yet.</p>'; const a = OC.id === OL.id ? OC.msgs.slice(-4) : []; return a.length ? a.map(m => `<div class="ohmsg">${helmet(T(m.tid), 28)}<span><small><b>${esc(m.you ? 'You' : m.name)}</b> ${esc(ocTime(m.at))}</small>${esc(m.body)}</span></div>`).join('') : `<p>${OC.id === OL.id && OC.at ? 'No messages yet. Everybody in this league can read what you write.' : 'Loading the messages…'}</p>`; };
function ohPage() {
  const t = T(OL.tid), W = innerWidth, thin = W <= 700, st = standings(t.conf), dv = st.divs.find(d => d.includes(t)), di = st.divs.indexOf(dv), at = dv.indexOf(t) + 1, cap = capRoom(t.id), last = ohLast(), ppl = OL.people(), men = OL.info.people, blk = Object.values(L.pl).filter(p => p.olb !== undefined && p.olb === p.tid && p.tid !== OL.tid).sort((a, b) => raw(b) - raw(a));
  const fact = (n, v, sub, a, c = '') => `<button data-a="${a}"><small>${n}</small><b class="${c}">${v}</b><em>${sub}</em></button>`, side = (a, n) => `<button class="v2btn" data-a="${a}">${n}</button>`, won = L.phase === 'off' && L.champ >= 0;
  const facts = `<div class="gpfacts">${fact('Division', at + sfx(at), DIVS[di], 'oltab|league')}${fact('Offense', ovrH(offRate(t.id)), 'Starters', 'oltab|run')}${fact('Defense', ovrH(defRate(t.id)), 'Starters', 'oltab|run')}${fact('Energy', Math.round(avg(roster(t.id).filter(p => !p.res), p => p.cond)) + '%', 'Starters', 'omgo|health')}${fact('Cap room', money(Math.abs(cap)), cap < 0 ? 'Over the cap' : 'Left to spend', 'oltab|fa', cap < 0 ? 'badc' : '')}</div>`;
  const weeks = strip(thin ? 3 : W < 1000 ? 5 : 7).replace(/data-a="prev"/g, 'data-a="oltab|run"').replace(/data-a="team\|/g, 'data-a="ohteam|'), res = last && (last[1].filter(g => ppl.has(g.h) || ppl.has(g.a))), line = n => `<${n.p && P(n.p) ? `button data-a="olcard|${n.p}"` : 'div'} class="nl">${esc(n.x)}</${n.p && P(n.p) ? 'button' : 'div'}>`;
  const box = {
    champ: won ? clBox(L.year + ' champion', `<div class="ohchamp">${helmet(T(L.champ), 64)}<b>${esc(tname(L.champ))}</b><span>${ohName(L.champ)}</span></div>`) : '', now: ohNow(), last: last ? clBox(last[0] + ' results', `<div class="ohgames">${(res.length ? res : last[1].slice(0, 6)).map(g => ohGame(g)).join('')}</div>`, '', side('oltab|league', 'All scores')) : '',
    news: clBox('News', L.news.slice(0, thin ? 5 : 8).map(line).join('') || '<p>Nothing yet.</p>'), chat: clBox('League chat', `<div id="ohchat">${ohChat()}</div>`, '', side('oltab|chat', 'Write')),
    div: clBox(`${esc(CONFS[t.conf])} ${DIVS[di]}`, dv.map(x => `<button class="tl ${x.id === t.id ? 'me' : ''}" data-a="ohteam|${x.id}">${helmet(x, 30)}<span>${esc(x.name)}${OL.who(x.id) ? ` <i>${ohName(x.id)}</i>` : ''}</span><strong>${recStr(x)}</strong></button>`).join(''), 'ohdiv', side('oltab|league', 'Standings')),
    men: clBox('Managers', men.map(p => `<button class="tl ${p.you ? 'me' : ''}" data-a="${p.you ? 'oltab|run' : 'olwith|' + p.tid}">${helmet(T(p.tid), 30)}<span>${esc(p.name)}${p.boss ? ' <i>commissioner</i>' : ''}</span><strong>${recStr(T(p.tid))}</strong></button>`).join('') + (OL.info.boss ? `<div class="ohcode"><span>Invite code <b class="ol-code">${esc(OL.info.code)}</b></span>${ohBtn('olcopy', 'Copy code')}</div>` : ''), 'ohdiv', side('oltab|people', 'Everybody')),
    blk: blk.length ? clBox('On the trade block', blk.slice(0, 5).map(p => `<button class="gplead" data-a="olcard|${p.id}">${face(p)}<span><b>${esc(full(p))}</b><small>${spotOf(p)}, ${esc(T(p.tid).name)}</small></span><strong>${polOverall(p)}</strong></button>`).join('')) : '',
  };
  const stack = ks => `<div class="clstack">${ks.map(k => box[k]).join('')}</div>`, waits = ohWaits().map(([x, k, n]) => k ? `<button class="msg ol-alert" data-a="${k.includes('|') ? k : 'oltab|' + k}"><span>${x}</span><u>${n}</u></button>` : `<div class="msg"><span>${x}</span></div>`).join('');
  return `<div class="pg gp mcgrid gphome olrail ohome" id="mc">${ohRail()}<header><div class="ti"><h1>${esc(OL.info.name)}</h1><div class="sub">${esc(olWhen().replace(' · ', ', '))}${OL.err ? `. <span class="badc">${esc(OL.err)}</span>` : ''}</div></div><div class="rnbtns">${ohBtn('rnteam', 'Rename team')}${OL.info.boss ? ohBtn('rnleague', 'Rename league') : ''}</div></header><main class="scr" data-s="ol:home"><div class="cl clf gph">${ohStage()}${waits}${weeks}${facts}<div class="cltwo">${stack(['champ', 'now', 'last', 'news'])}${stack(thin ? ['chat', 'men', 'div', 'blk'] : ['chat', 'men', 'blk', 'div'])}</div>${thin ? `<div class="gpmore">${ohTabs().filter(x => OH_MORE.includes(x[0])).map(([k, n]) => `<button class="v2btn" data-a="oltab|${k}">${mcIcon(OC_ICON[k])}${esc(n)}</button>`).join('')}</div>` : ''}</div></main></div>` + olBusy();
}
{ const old = olPage; olPage = function () { return olUI().page === 'home' ? ohPage() : old(); }; }
{ const old = OC.badge; OC.badge = function () { old.call(this); const e = document.getElementById('ohchat'), h = e && ohChat(); if (e && e.innerHTML !== h) e.innerHTML = h; }; }
ACT.ohteam = id => { if (OL.open() && !OL.busy) otRoster(+id); };

// ==== settings: your own stay on this device, the league's are the commissioner's ====
const OH_PREF = { sound: 1, crowd: 1, assist: 1, kr: 0, pu: 0 }, ohPrefs = () => { let p = {}; try { p = JSON.parse(localStorage.getItem(LV.PREFS)) || {}; } catch (e) { } return { ...OH_PREF, ...p }; };
{ const old = s231Game; s231Game = k => OL.open() && k in OH_PREF ? ohPrefs()[k] : old(k); }
{ const old = ACT.r23set; ACT.r23set = (k, v) => { if (!OL.open() || LV.on) return old(k, v); if (!(k in OH_PREF)) return; try { localStorage.setItem(LV.PREFS, JSON.stringify({ ...ohPrefs(), [k]: +v ? 1 : 0 })); } catch (e) { } olDraw(); }; }
for (const a of ['s231preset', 's231replay']) { const old = ACT[a]; ACT[a] = k => { const s = OL.open() && L.set; if (!s) return old(k); L.set = { ...s }; try { old(k); } finally { L.set = s; } }; } // looks of the game belong to the device, not to the league
{ const old = SND.on; SND.on = function () { return OL.open() && !LV.on ? !!ohPrefs().sound : old.call(this); }; }
const OH_RULES = [['dead', 'Trade deadline', 'Without one, trades stay open until the season is over.', ['None', 'After week 12']], ['cpu', 'Trades with computer teams', 'When this is off, managers can only trade with each other.', ['Off', 'On']], ['inj', 'Injuries', 'When this is off, nobody gets hurt in simmed games or in practice.', ['Off', 'On']], ['move', 'Moving to another city', 'When this is off, every team stays where it is. Stadiums can still be built.', ['Off', 'On']]];
olBodies.set = () => {
  const u = olUI(), boss = OL.info.boss, tab = u.oset === 'league' ? 'league' : 'you', tabs = `<div class="gptabs ohtabs" role="group" aria-label="Settings">${[['you', 'Your settings'], ['league', 'League settings']].map(([k, n]) => `<button class="${k === tab ? 'on' : ''}" aria-pressed="${k === tab}" data-a="ohset|${k}">${n}</button>`).join('')}</div>`;
  if (tab === 'you') return tabs + `<p class="v2muted">These are only for you, on this device.</p><div class="ohcols"><div>${polPanel('Games you play', s231Row('Throw help', 'Leads your receivers for you.', s231Toggle('r23set|assist', s231Game('assist'))) + s231Row('Kick returns', 'Run kicks back yourself.', s231Toggle('r23set|kr', s231Game('kr'))) + s231Row('Aim punts', '', s231Toggle('r23set|pu', s231Game('pu'))) + s231Row('Advanced movement', '', s231Toggle('polset|advanced', POL.prefs.advanced)))}${s231Access()}</div><div>${s231Present()}</div></div>`;
  const row = (n, d, ctl, v) => s231Row(n, d, boss ? ctl : `<b class="ohval">${v}</b>`), name = `<div class="ohname"><input id="oh-name" type="text" maxlength="40" autocomplete="off" aria-label="League name" value="${esc(u.lname ?? OL.info.name)}">${polBtn('ohrename', 'Save')}</div>`, wait = omReady();
  return tabs + `<p class="v2muted">${boss ? 'You are the commissioner. What you change here counts for everybody.' : `Only the commissioner, ${esc(OL.info.people.find(p => p.boss)?.name || '')}, can change these.`}</p><div class="ohcols"><div>${polPanel('Rules', (wait && boss ? `<p>${wait}</p>` : '') + OH_RULES.map(([k, n, d, o]) => row(n, d, s231Choices('ohrule|' + k, [[1, o[1]], [0, o[0]]], +omSet(k)), o[+omSet(k)])).join('') + olCapRow())}</div><div>${oaPanel()}${polPanel('Games people play', row('Quarter length', '', s231Choices('lvrule|q', [120, 180, 240, 300].map(q => [q, q / 60 + ' min']), L.set.q), L.set.q / 60 + ' minutes') + row('Difficulty', 'How good the computer’s defense is.', s231Choices('lvrule|diff', DIFF.map((d, i) => [i, d.n]), L.diff), DIFF[L.diff].n))}${polPanel('The league', (boss ? `<label class="ol-field" for="oh-name">League name</label>${name}` + polRow('Invite code', `<b class="ol-code">${esc(OL.info.code)}</b>`) + `<div class="v2row">${polBtn('olcopy', 'Copy code')}${polBtn('olcode', 'Get a new code')}</div>` : polRow('League name', esc(OL.info.name))) + polRow('Players', L.realRoster ? 'Real NFL rosters' : 'Fictional players') + polRow('Stories and personal life', 'Not in online leagues') + `<div class="v2row">${polBtn('oltab|people', 'Managers')}</div>`)}</div></div>`;
};
Object.assign(ACT, {
  ohset(k) { olUI().oset = k; olDraw(1); }, async ohrule(k, v) { if (OL.info?.boss) await omDo('Changing the rules…', { t: 'set', k, on: +v }, 'The rule is changed for everybody.'); },
  async ohrename() { const n = omText($('#oh-name')?.value, 40); if (!n) return nope('Give the league a name.'); if (await OL.act('Saving the name…', () => OL.rpc('league_rename', { p_id: OL.id, p_name: n }).then(() => ({ ok: true })))) { olUI().lname = undefined; await OL.check?.(); toast('Name saved.'); } },
});
document.addEventListener('input', e => { if (e.target.id === 'oh-name' && OL.open()) olUI().lname = e.target.value; });

// ==== pick, create or join a league ====
olGrid = function (meta, sel, people = []) { // the eight divisions, every club on its own color, taken ones with their manager's name
  const by = new Map(people.map(p => [p.tid, p.name])), cf = CONF_SETS[meta.names] || CONFS, tile = i => { const t = olData(meta, i), who = by.get(i), rec = meta.rec?.[i]; return `<button data-a="olpick|${i}" class="${sel === i ? 'selected' : ''}" aria-pressed="${sel === i}" style="--tc:${t.c1};--tc2:${t.c2}" ${who ? 'disabled' : ''} aria-label="${esc(t.city === t.name ? t.city : t.city + ' ' + t.name)}"><span>${helmet(t, 96)}</span><b>${esc(t.name)}<small>${who ? esc(who) : rec && rec !== '0-0' ? esc(rec) : ''}</small></b></button>`; };
  return `<div class="hsdivs ohdivs">${[0, 1].map(c => DIVS.map((n, d) => `<section><h2>${esc(cf[c])} ${n}</h2>${[0, 1, 2, 3].map(j => tile(c * 16 + d * 4 + j)).join('')}</section>`).join('')).join('')}</div>`;
};
const ohTile = (a, i, t, d) => `<button class="ohtile" data-a="${a}">${hsIcon(i)}<span><b>${t}</b><small>${d}</small></span></button>`;
function ohLeague(l) {
  const m = l.meta, t = olData(m, l.tid), n = OC.news?.find(x => x.id === l.id), w = n ? ocWaits(n)[0] : l.offers ? [l.offers === 1 ? 'You have a trade offer.' : `You have ${l.offers} trade offers.`] : null;
  return `<button class="ohleague" data-a="olopen|${esc(l.id)}" style="--tc:${esc(t.c1)};--tc2:${esc(t.c2)}"><span class="ohhelm">${helmet(t, 112)}</span><span class="ohtext"><b>${esc(l.name)}</b><small>${esc(t.city === t.name ? t.city : t.city + ' ' + t.name)}${m.rec?.[l.tid] ? `, ${esc(m.rec[l.tid])}` : ''}</small><small>${esc(olWhen(m).replace(' · ', ', '))}, ${l.people} ${l.people === 1 ? 'manager' : 'managers'}${l.boss ? ', you are the commissioner' : ''}</small>${w ? `<em>${esc(w[0])}</em>` : ''}</span>${hsIcon('go')}</button>`;
}
{ const old = olPages; olPages = function () {
  const u = olUI(), back = polBtn('olback', 'Back'); if (!Cloud.signedIn() || /^ex/.test(u.page)) return old();
  if (u.page === 'new') return olShell('Create a league', 'You are the commissioner: you invite people and decide when a week is simmed.', `<div class="ol-form">${olField('ol-name', 'League name', u.name, 'maxlength="40"')}${olField('ol-who', 'Your name', u.who, 'maxlength="30"')}<div class="ol-field">Players${s231Choices('olreal', [[1, 'Real NFL rosters'], [0, 'Fictional players']], u.real)}</div>${olfField(u)}</div>${olfAbout(u)}` + polPanel('Your team', (u.fan ? '' : '<p>Press a team to see its roster first.</p>') + olGrid({ names: u.real ? 'nfl' : TEAM_SET }, u.tid)), back + polBtn('olmake', 'Create league', 'v2primary'));
  if (u.page === 'join') return olShell('Join a league', 'You can join at any time of the year.', `<div class="ohjoin">${olField('ol-code', 'Invite code', u.code, 'maxlength="12" autocapitalize="characters" spellcheck="false"')}<ol><li>Ask the commissioner for the code. It is on their home page.</li><li>Pick a team nobody has, and look at its roster.</li><li>You take the team over as it stands.</li></ol></div>`, back + polBtn('olfind', 'Find league', 'v2primary'));
  if (u.page === 'pick') return old(); if (!u.asked && !u.list && !u.err) { u.asked = 1; OL.list(); }
  const a = u.list, make = ohTile('olgo|new', 'crown', 'Create a league', 'You are the commissioner and get an invite code'), join = ohTile('olgo|join', 'people', 'Join with a code', 'Take over a team in a friend’s league');
  return olShell('Online leagues', 'Run a team in the same league as your friends.', (u.err ? `<p class="cld-err">${esc(u.err)}</p>` : '') + (a?.length ? `<div class="ohleagues">${a.map(ohLeague).join('')}</div>` : a ? '<p>You are not in a league yet.</p>' : u.err ? '' : '<p class="v2muted">Loading your leagues…</p>') + `<div class="ohtiles">${make}${join}</div>`, back);
}; }
{ const old = OL.list; OL.list = async function (...a) { const r = await old.apply(this, a), u = UI.ol; if (u?.list?.length && Date.now() - OC.newsAt > 5000) { await OC.look(); if (UI.ol === u && !L && UI.step === 'online' && u.page === 'list') titleScreen(); } return r; }; } // for "your turn" on the cards
