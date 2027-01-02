// A fantasy draft for an online league: every roster is emptied and the 32 teams draft again in snake order. Loads after js/olauto.js.
//  - The commissioner turns it on when making the league. Everybody gets the code and picks a team, the commissioner shuffles the order or sets it by hand, and starts.
//  - Computer teams pick at once. People have a clock. When it runs out the computer picks for them, and after two in a row it goes on doing that until they are back.
//  - Whoever joins while the draft is on takes over a computer team with the players it has, and picks from there on.
//  - Everything is a move of the kind 'gm', t 'fan' (league_fan in supabase/fantasy.sql), replayed with the same dice on every device. The service stamps the time, so
//    all devices agree on whether a clock had run out. The picks themselves follow the rules of js/fandraft.js: contracts, cap room, a full lineup for everybody.
//  - While it is on, L.fd holds it and the league can do nothing else. Afterwards L.olfd keeps the picks for the season, and the commissioner's device shares a fresh save.
// L.fd on top of js/fandraft.js: st 1 once it is on, clk seconds a pick, hand rounds people pick in, on {team: 1 picks, 2 on auto-draft}, miss {team: missed in a row},
// at when the clock started, k the pick it runs for, stop 1 paused, mv moves since the last save.
const OLF = { CLK: [[30, '30 sec'], [60, '1 min'], [90, '90 sec'], [120, '2 min']], KEEP: 200, told: '', seen: {}, at: 0, tried: 0 };
const olfOn = () => !!L?.online && fdOn(), olfLive = () => olfOn() && !!L.fd.st, olfUp = () => olfLive() && !L.fd.stop && fdTeam(L.fd.i) === OL.tid && L.fd.on[OL.tid] === 1;
const olfForcing = () => !!(olfLive() && OL.info?.boss && fdUI().force === L.fd.i);
const olfHands = r => [10, 15, 20].filter(n => n < r).map(n => [n, 'First ' + n]).concat([[r, 'All ' + r]]), olfLeft = () => Math.max(0, Math.ceil((L.fd.at + L.fd.clk * 1000 - ddNow()) / 1000)), olfTime = () => { const s = Math.min(L.fd.clk + (L.fd.ext?.k === L.fd.i ? L.fd.ext.s : 0), olfLeft()); return L.fd.stop ? 'Paused' : `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };

// ==== the rules ====
function olfAuto() { // for a computer team with a little guessing, for a person the best fit
  const f = L.fd, S = fdState(), tid = fdTeam(f.i), eye = f.on[tid] ? 0 : .5; let best = null, top = -1e9;
  for (const p of fdChoices(tid, S).ok) { const v = fdScore(p, tid, S) + (eye ? gauss(0, 3 + Math.abs(S.v[p.id]) * .05) * eye : 0); if (v > top) { top = v; best = p; } } return fdTake(best);
}
function olfRoll(at) { // everybody the computer picks for, until a person is up
  const f = L.fd; while (f.i < fdTotal() && !(f.on[fdTeam(f.i)] === 1 && fdRound(f.i) <= f.hand)) olfAuto(); if (f.i >= fdTotal()) return olfClose(); if (f.k !== f.i) { f.k = f.i; f.at = at; }
}
function olfClose() {
  const f = L.fd; fdClose(); const top = P(f.log[0]); L.fan = L.year; L.olfd = { y: L.year, order: f.order, ov: f.ov, r: f.r, i: f.i, log: f.log }; delete L.fd; FDS = null; NEED.key = '';
  for (const t of Object.keys(f.on).map(Number)) { const p = P(f.log.find((id, i) => fdSlot(f, i) === t)); if (p && p !== top) news(`${tname(t)} build around ${full(p)}.`, { p: p.id }); }
  news(`The fantasy draft is over. ${full(top)} went first overall, to ${tname(top.tid)}.`, { p: top.id, big: 1 }); olTidy();
}
// The commissioner takes the last pick back: the player returns to the pool with the contract he had.
function olfBack() { const f = L.fd, i = f.i - 1, p = P(f.log[i]), was = f.was?.[i]; if (!p || !was) return false; [p.lastTid, p.con.sal, p.morale] = was; p.tid = FD_POOL; f.log.pop(); f.was.length = i; f.i = i; f.k = -1; return true; }
const OLF_DO = {
  force(f, d) { if (!f.st || d.i !== f.i) return false; const t = fdTeam(f.i); if (d.p) { const p = P(d.p); if (p?.tid !== FD_POOL || !fdTake(p)) return false; } else if (olfAuto() === false) return false; delete f.miss[t]; },
  time(f, d) { if (!f.st || d.i !== f.i) return false; f.at += d.add * 1000; f.ext = { k: f.i, s: (f.ext?.k === f.i ? f.ext.s : 0) + d.add }; },
  undo(f) { // back to the last pick a person had, and the draft waits
    if (!f.st) return false; let j = f.i - 1; while (j >= 0 && !f.on[fdTeam(j)]) j--; if (j < 0) j = f.i - 1; if (j < 0 || !Array.from({ length: f.i - j }, (_, n) => f.was?.[j + n]).every(Boolean)) return false; while (f.i > j) olfBack(); f.stop = 1; f.miss = {}; },
  swap(f, d) { const { a, b } = d, n = fdTotal(); if (![a, b].every(x => Number.isInteger(x) && x >= f.i && x < n)) return false; const x = fdTeam(a), y = fdTeam(b); if (x === y) return false; f.ov = { ...f.ov, [a]: y, [b]: x }; if (a === f.i || b === f.i) f.k = -1; },
  restart(f) { if (!f.st || !Array.from({ length: f.i }, (_, n) => f.was?.[n]).every(Boolean)) return false; while (f.i > 0) olfBack(); f.st = 0; f.stop = 0; f.miss = {}; f.ov = {}; f.k = -1; },
  shuf(f) { if (f.st) return false; f.order = shuffle([...f.order]); },
  order(f, d) { const a = d.ids; if (f.st || !Array.isArray(a) || a.length !== 32 || new Set(a).size !== 32 || !a.every(t => Number.isInteger(t) && T(t))) return false; f.order = [...a]; },
  set(f, d) { f.clk = d.clk; f.hand = clamp(d.hand, 1, f.r); },
  start(f, d, a, at) { if (f.st) return false; f.st = 1; for (const t of d.who || []) f.on[t] ||= 1; return at + 10000; }, // ten seconds more for the first pick
  in(f, d, a) { if (!f.st || f.on[a]) return false; f.on[a] = 1; },
  gone(f, d) { if (!f.on[d.tid]) return false; delete f.on[d.tid]; delete f.miss[d.tid]; },
  auto(f, d) { if (f.on[d.tid] === (d.on ? 2 : 1)) return false; f.on[d.tid] = d.on ? 2 : 1; delete f.miss[d.tid]; },
  pause(f, d, a, at) { if (!f.st || !!f.stop === !!d.on) return false; f.stop = d.on ? 1 : 0; if (!d.on) f.at = at; },
  end(f) { if (!f.st) return false; f.hand = 0; f.stop = 0; },
  pick(f, d, a) { if (!f.st || f.stop || d.i !== f.i || fdTeam(f.i) !== a || f.on[a] !== 1) return false; const p = P(d.p); if (p?.tid !== FD_POOL || !fdTake(p)) return false; delete f.miss[a]; },
  skip(f, d, a, at) { if (!f.st || f.stop || d.i !== f.i || at < f.at + f.clk * 1000) return false; const t = fdTeam(f.i), n = (f.miss[t] || 0) + 1; olfAuto(); f.miss[t] = n; if (n > 1) f.on[t] = 2; }, // twice in a row: not there
};
function olfMove(m) {
  const d = m.get.do, at = +m.get.at || 0, f = L.fd; if (!f || !d || !Object.hasOwn(OLF_DO, d.k)) return false; FDS = null; f.mv = (f.mv || 0) + 1; f.was ||= []; // FDS: every device works from the same numbers, whenever it joined
  const r = OLF_DO[d.k](f, d, m.a, at); if (r === false) return false; if (f.st && !f.stop) olfRoll(r || at); FDS = null; return true;
}
{ const old = olGm; olGm = m => m.get?.t === 'fan' ? olfMove(m) : old(m); }
// Nothing else happens to rosters while the draft waits or runs. Names, colors, rules and the cap (before it starts) can still be changed.
const olfFree = m => m.kind === 'rules' || m.kind === 'gm' && (['fan', 'up', 'set', 'name'].includes(m.get.t) || m.get.t === 'boss' && (m.get.do?.k === 'team' || m.get.do?.k === 'scap' && !L.fd.st));
{ const old = olApply; olApply = function (m) { return olfOn() && !olfFree(m) ? false : old(m); }; }
for (const r of Object.values(OL_RUNS)) { const old = r.on; r.on = () => !olfOn() && old(); }
{ const old = olStep; olStep = function () { if (L.phase === 'off') delete L.olfd; return old(); }; }
{ const old = oaRobot; oaRobot = async raw => { const r = await old(raw); return olfOn() ? { wait: 3600, why: 'draft' } : r; }; }
{ const old = olMeta; olMeta = () => olfOn() ? { ...old(), fd: L.fd.st ? 2 : 1 } : old(); }
{ const old = olWhen; olWhen = (x = L) => x.fd ? x.year + ' · Fantasy draft' : old(x); }
{ const old = oaWhat; oaWhat = () => olfOn() ? 'After the draft, week 1 will be simmed' : old(); }
function olfReady() { // L is a new league: empty it and wait for the start
  fdEmpty(shuffle(L.teams.map(t => t.id))); Object.assign(L.fd, { st: 0, clk: 60, hand: L.fd.r, on: {}, miss: {}, at: 0, k: -1, stop: 0, mv: 0, was: [], ov: {} });
}

// ==== sending ====
const OLF_BOSS = ['force', 'time', 'undo', 'swap', 'restart']; // supabase/draft-boss.sql
async function olfSend(d, say, ok) { // ok: why not any more, looked at again when somebody else was faster
  if (!OL.open()) return false; const go = () => { const no = !olfOn() ? 'The draft is over.' : ok?.(); if (no) { if (say) nope(no); return false; } return OL.rpc(OLF_BOSS.includes(d.k) ? 'league_fan_boss' : 'league_fan', { p_id: OL.id, p_do: d, p_rev: OL.info.rev, p_move: OL.last }); };
  if (say) return OL.act(say, go);
  return OL.turn(async () => { if (OL.busy || !OL.open()) return; const r = await go(); if (r === false) return; await OL.pull(); if (OL.open()) olDraw(); return r; });
}
// The commissioner's device shares a save with the picks in it when there are many, and when the draft is over.
async function olfSave() {
  await OL.turn(async () => {
    if (!OL.open() || OL.busy) return; await OL.pull(); if (!olfDue()) return; const { rev } = OL.info, move = OL.last; OL.clean(); if (L.fd) L.fd.mv = 0; else L.olfd.sv = 1; L.build = R23.version;
    await OL.rpc('league_save', { p_id: OL.id, p_rev: rev, p_move: move, p_meta: olMeta(), p_data: await Cloud.pack(olPack()), p_bids: 0 }); await OL.pull(OL.id, true); if (OL.open()) olDraw();
  });
}
const olfDue = () => OL.info?.boss && (olfOn() ? L.fd.mv >= OLF.KEEP : L.olfd && !L.olfd.sv && L.phase === 'pre' && !OL.info.games.length);
OLF.tick = async function () {
  if (!OL.open() || !Cloud.signedIn() || this.busy || OL.busy || document.hidden) return; if (!olfOn() && !olfDue()) return;
  const f = L.fd, wait = (k, ms) => { if (Date.now() - (this.seen[k] || 0) < ms) return true; this.seen = { [k]: Date.now() }; };
  const run = async g => { this.busy = 1; try { await g(); } catch (e) { OL.trouble(e); } finally { this.busy = 0; } };
  if (olfDue()) { if (!wait('save' + OL.info.rev, 8000)) await run(olfSave); if (!olfOn()) return; }
  if (f && f === L.fd && f.st) {
    ddSync(); const e = $('#olf-clock'), up = fdTeam(f.i), mine = up === OL.tid, key = OL.id + f.i; if (e) { const t = olfTime(); if (e.textContent !== t) e.textContent = t; e.classList.toggle('late', !f.stop && olfLeft() <= 10); }
    if (!f.on[OL.tid]) { if (!wait('in', 5000)) return run(() => olfSend({ k: 'in' })); }
    else if (!OL.who(up)) { if (!wait('gone' + up, 4000)) return run(() => olfSend({ k: 'gone', tid: up })); }
    else if (!f.stop) {
      if (this.up?.key !== key) this.up = { key, t: Date.now() };
      if (mine && this.told !== key) { this.told = key; SND.play('trade'); toast('You are on the clock.'); if (olUI().page !== 'home') olDraw(); }
      const over = ddNow() - f.at - f.clk * 1000; // coming back to the page gives you your full time, unless somebody else is there and waiting
      if (over > 1500 && (!mine || Date.now() - this.up.t > f.clk * 1000) && !wait('skip' + key, 4000)) return run(() => olfSend({ k: 'skip', i: f.i }));
    }
  }
  if (Date.now() - OL.at > (f?.st ? 2500 : 5000)) OL.check();
};
if (OL.on()) setInterval(() => OLF.tick(), 1000);
{ const old = OL.tell; OL.tell = function (d) { const was = OLF.was; OLF.was = olfOn() ? this.id : ''; return olfOn() ? '' : was === this.id ? 'The fantasy draft is over.' : d.rev && L.olfd && L.phase === 'pre' ? '' : old.call(this, d); }; }
{ const old = olWhy; olWhy = e => /league_fan_boss/.test(e.message) && /does not exist|schema cache|Could not find/i.test(e.message) ? 'These commissioner powers are not switched on yet.' : /league_fan/.test(e.message) && /does not exist|schema cache|Could not find/i.test(e.message) ? 'Online fantasy drafts are not switched on yet.' : old(e); }

// ==== making the league, and looking at it before you join ====
const olfField = u => `<div class="ol-field">Fantasy draft${s231Choices('olfan', [[0, 'Off'], [1, 'On']], +!!u.fan)}</div>`;
const olfAbout = u => u.fan ? '<p class="olfabout">Every roster is emptied and all 32 teams draft again. You get the invite code first, so your friends can join and pick a team. Then you set the order and start the draft. Computer teams pick right away.</p>' : '';
ACT.olfan = v => { olKeep().fan = +v; titleScreen(); };
{ const old = ACT.olmake; ACT.olmake = async function () { // the league everybody looked at stays as it was in case something goes wrong
  const u = olKeep(), k = u.real ? 1 : 0; if (!u.fan || OL.busy || !u.name?.trim() || !u.who?.trim() || u.tid < 0) return old.call(this);
  const o = tpMade(k), copy = { L: JSON.parse(JSON.stringify(o.L)), id: o.id }; tpIn(copy, 0, olfReady); u.made = { ...u.made, [k]: copy }; try { return await old.call(this); } finally { u.made[k] = o; }
}; }
{ const old = tpOnline; tpOnline = function (tid) {
  const u = olUI(); if (u.page !== 'new' || !u.fan) return old(tid); const m = { names: u.real ? 'nfl' : TEAM_SET }, t = olData(m, tid); TP.kind = 'online'; TP.tid = tid;
  tpShow(t, { sub: tpDiv(tid, m.names), yes: 'Choose ' + tpName(t), body: '<p class="tpwait">You draft this roster yourself: the fantasy draft empties every team first.</p>' });
}; }
{ const old = tpTeam; tpTeam = function (tid) {
  if (!olfOn()) return old(tid); const f = L.fd, a = f.log.map((id, i) => [P(id), i]).filter(([p, i]) => p && fdTeam(i) === tid);
  return `<p class="fonote">${f.st ? `The fantasy draft is on, in round ${fdRound(f.i)} of ${f.r}. You take over the players this team has and pick from there on.` : 'The fantasy draft has not started. You pick this team’s players yourself.'}</p>` + (a.length ? `<div class="tplist">${a.map(([p, i]) => `<div>${foChip(p.pos, foSpot(p))}<span><b>${esc(full(p))}</b><small>Round ${fdRound(i)}, age ${p.age}</small></span><strong>${polOverall(p)}</strong></div>`).join('')}</div>` : '');
}; }
{ const old = ocWaits; ocWaits = l => l.meta.fd ? [[l.meta.fd === 2 ? 'The fantasy draft is on.' : l.boss ? 'Start the fantasy draft when everybody is in.' : 'The fantasy draft has not started yet.', 'home'], ...(l.chat ? [[l.chat === 1 ? '1 new message.' : `${l.chat} new messages.`, 'chat']] : [])] : old(l); }

// ==== the pages ====
const OLF_TABS = ['home', 'chat', 'people', 'set'], olfWho = tid => { const w = OL.who(tid); return w ? esc(w.you ? 'You' : w.name) : ''; }, olfAutoOn = tid => L.fd.on[tid] === 2;
const olfTeamRow = (t, i, acts = '') => `<div class="olfteam ${t === OL.tid ? 'me' : ''} ${OL.who(t) ? 'man' : ''}"><em>${i + 1}</em>${helmet(T(t), 30)}<span><b>${esc(T(t).name)}</b><small>${OL.who(t) ? olfWho(t) + (olfAutoOn(t) ? ', auto-draft' : '') : 'Computer'}</small></span>${acts}</div>`;
const olfRules = () => { const f = L.fd, b = OL.info.boss; return polPanel('Draft settings', s231Row('Time for each pick', 'When it runs out, the computer picks.', b ? s231Choices('olfset|clk', OLF.CLK, f.clk) : `<b class="ohval">${OLF.CLK.find(x => x[0] === f.clk)?.[1] || f.clk + ' sec'}</b>`) + s231Row('Rounds you pick yourselves', 'The computer fills the rest of every roster.', b ? s231Choices('olfset|hand', olfHands(f.r), f.hand) : `<b class="ohval">${f.hand} of ${f.r}</b>`)); };
const olfHow = () => polPanel('Good to know', `<ul class="olfhow"><li>${L.fd.r} rounds in snake order: whoever picks last in round 1 picks first in round 2.</li><li>Players keep their contracts, and every team has to stay under the ${money(CAP)} cap. A pick that would leave you without room for a full lineup is not allowed.</li><li>Computer teams pick right away, so you only wait for each other.</li><li>With auto-draft the computer picks for you, by what your team needs. You can turn it off again at any time.</li><li>If you miss two picks in a row, auto-draft goes on until you are back.</li><li>People can still join after the start. They take over a computer team with the players it has.</li></ul>`);
const olfAutoBtn = () => olfAutoOn(OL.tid) ? polBtn('olfauto|0', 'Pick myself again', 'v2primary') : polBtn('olfauto|1', 'Auto-draft for me');
function olfLobby() {
  const f = L.fd, u = olUI(), boss = OL.info.boss, men = OL.info.people, ed = boss && u.olford, a = ed || f.order, who = esc(men.find(p => p.boss)?.name || 'The commissioner');
  const pos = (t, i) => `<select class="olfat" data-t="${t}" aria-label="Pick of ${esc(T(t).name)}">${a.map((_, n) => `<option value="${n}" ${n === i ? 'selected' : ''}>${n + 1}</option>`).join('')}</select><button class="v2btn" data-a="olfmv|${t}|-1" aria-label="Earlier" ${i ? '' : 'disabled'}>▲</button><button class="v2btn" data-a="olfmv|${t}|1" aria-label="Later" ${i < 31 ? '' : 'disabled'}>▼</button>`;
  const tools = !boss ? `<p class="v2muted">${who} sets the order.</p>` : ed ? `<div class="v2row">${polBtn('olfordok', 'Save this order', 'v2primary')}${polBtn('olford|0', 'Cancel')}</div><p class="v2muted">Pick a number for a team, or move it up and down.</p>` : `<div class="v2row">${polBtn('olfshuf', 'Shuffle', 'v2primary')}${polBtn('olford|1', 'Set it by hand')}</div>`;
  const start = polPanel(boss ? 'Start the draft' : 'Waiting for the start', `<p>${boss ? `${men.length === 1 ? 'You are the only one here so far. Share the code first, or start now and let people join later.' : `${men.length} people are in. Start when everybody is ready.`}` : `${who} starts the draft when everybody is in. Keep this page open.`}</p><div class="v2row">${boss ? polBtn('olfstart', 'Start the draft', 'v2primary') : ''}${olfAutoBtn()}</div>${olfAutoOn(OL.tid) ? '<p class="fd-why">Auto-draft is on: the computer makes your picks.</p>' : ''}`);
  const invite = boss ? polPanel('Invite people', `<p>They choose Online leagues, Join with a code, and pick a team.</p>${polRow('Invite code', `<b class="ol-code">${esc(OL.info.code)}</b>`)}<div class="v2row">${polBtn('olcopy', 'Copy code', 'v2primary')}${FR.off ? '' : polBtn('frhome', 'Invite friends')}</div>`) : '';
  const inn = polPanel(`In the league (${men.length})`, men.map(p => polRow(`${helmet(T(p.tid), 24)} ${esc(p.name)}${p.you ? ' (you)' : ''}${p.boss ? ', commissioner' : ''}`, `${esc(T(p.tid).name)}, pick ${f.order.indexOf(p.tid) + 1}`)).join(''));
  return `<div class="olflobby"><div>${start}${invite}${inn}${olfRules()}${olfHow()}</div><div>${polPanel('Draft order', tools + `<div class="olforder">${a.map((t, i) => olfTeamRow(t, i, ed ? `<span class="olfmove">${pos(t, i)}</span>` : '')).join('')}</div>`)}</div></div>`;
}
function olfRoom() {
  const f = L.fd, u = fdUI(), tid = OL.tid, i = f.i, S = fdState(), up = fdTeam(i), mine = olfUp(), left = f.r - S.n[tid], auto = olfAutoOn(tid), boss = OL.info.boss, t = T(up);
  let next = i + (mine ? 1 : 0); while (next < fdTotal() && fdTeam(next) !== tid) next++; const away = next - i;
  const say = mine ? 'You are on the clock' : `${olfWho(up) || esc(tname(up))} ${up === tid ? 'are' : 'is'} picking`, sub = auto ? 'The computer picks for you.' : next < fdTotal() ? mine ? `Your next pick after this is number ${next + 1}.` : `You pick in ${away} ${away === 1 ? 'pick' : 'picks'}, number ${next + 1}.` : 'You have no picks left.';
  const strip = Array.from({ length: Math.min(9, fdTotal() - i) }, (_, k) => { const x = fdTeam(i + k); return `<span class="${x === tid ? 'me' : OL.who(x) ? 'man' : ''}" title="${esc(tname(x))}">${helmet(T(x), 30)}<small>${i + k + 1}</small></span>`; }).join('');
  const hero = `<section class="olfhero ${mine ? 'me' : ''}" style="--tc:${t.c1}"><div class="olfup">${helmet(t, 64)}<div><small>Round ${fdRound(i)} of ${f.r}, pick ${i + 1}</small><h2>${say}</h2><p>${f.stop ? `The draft is paused${boss ? '' : ' by the commissioner'}.` : sub}</p></div><b id="olf-clock">${olfTime()}</b></div><div class="olfnext" aria-label="Next picks">${strip}</div>
    <div class="v2row">${mine ? polBtn('olfbest', 'Pick the best for me', 'v2primary') : ''}${olfAutoBtn()}${boss ? polBtn('olfpause|' + (f.stop ? 0 : 1), f.stop ? 'Go on' : 'Pause') + polBtn('olfend', 'Finish the draft') : ''}</div></section>`;
  const slots = POS.map(k => { const n = Math.max(0, LIMIT[k] - S.have[tid][k]); return `<button class="fd-slot ${n ? 'open' : ''}" data-a="fdpos|${k}"><small>${k}</small><b>${S.have[tid][k]}/${LIMIT[k]}</b></button>`; }).join(''), feed = f.log.slice(-24).map((_, k, a) => fdLine(f.log.length - a.length + k)).reverse().join('');
  const side = `<aside class="fd-side">${polPanel('Your team', `<div class="fd-slots">${slots}</div><div class="fd-cap"><span>Cap space <b>${money(CAP - S.pay[tid])}</b></span><span>Most for one player <b>${money(Math.max(0, fdMax(S, tid)))}</b></span><span>Picks left <b>${left}</b></span></div>`)}${fdPlusSide()}${polPanel('Latest picks', `<div class="fd-feed">${feed || '<p>Nobody yet.</p>'}</div>`)}</aside>`;
  const pick = (skip, cur) => `<div class="fd-tools"><select id="fdteam" aria-label="Team">${L.teams.filter(x => x.id !== skip).sort((a, b) => !!OL.who(b.id) - !!OL.who(a.id)).map(x => `<option value="${x.id}" ${x.id === cur ? 'selected' : ''}>${esc(tname(x.id))}${OL.who(x.id) ? ', ' + olfWho(x.id) : ''}</option>`).join('')}</select></div>`;
  let body = ''; if (u.tab === 'players') body = polPanel('Available players (' + S.pool.length + ')', `<div class="fd-find">${polTabs([['All', 'All'], ['Need', 'Needs'], ...POS.map(k => [k, k])], u.pos, 'fdpos')}<div class="fd-tools"><input id="fdq" type="search" placeholder="Search by name" aria-label="Search by name" value="${esc(u.q)}"><select id="fdsort" aria-label="Sort players">${Object.entries(FD_SORTS).map(([k, x]) => `<option value="${k}" ${k === u.sort ? 'selected' : ''}>Sort: ${x[0]}</option>`).join('')}</select></div></div><div id="fdlist">${fdList()}</div>`);
  if (u.tab === 'grid') body = fdGrid(); if (u.tab === 'rank') body = fdRanks(); if (u.tab === 'mine') body = fdSquad(tid); if (u.tab === 'teams') { const x = u.team ?? OL.info.people.find(p => !p.you)?.tid ?? f.order.find(x => x !== tid); body = pick(tid, x) + polRow('Cap space', money(CAP - S.pay[x])) + fdSquad(x); } if (u.tab === 'picks') body = fdBoard(u, i);
  return hero + (boss ? olfCommish() : '') + `<div class="fd-page olfpage">${side}<div class="fd-main">${polTabs(FD_TABS, u.tab, 'fdtab')}${body}</div></div>`;
}
// The picks, afterwards. The drawing of the draft page reads L.fd, so it gets it back for a moment.
function olfResults() {
  const u = fdUI(), tid = OL.tid, tab = ['picks', 'teams', 'grid', 'rank'].includes(u.tab) ? u.tab : 'mine', order = L.teams.map(t => [t, teamRate(t.id)]).sort((a, b) => b[1] - a[1]); L.fd = { ...L.olfd, done: 1 };
  try {
    const got = t => L.fd.log.map((id, i) => [id, i]).filter(([, i]) => fdTeam(i) === t).map(([, i]) => fdLine(i)).join(''), x = u.team ?? OL.info.people.find(p => !p.you)?.tid ?? L.fd.order.find(k => k !== tid);
    return (`<div class="fd-top">${polPanel('Managers', OL.info.people.map(p => [p, order.findIndex(o => o[0].id === p.tid) + 1]).sort((a, b) => a[1] - b[1]).map(([p, n]) => polRow(`${helmet(T(p.tid), 24)} ${esc(p.name)}${p.you ? ' (you)' : ''}`, `${ciOrd(n)} of 32`)).join(''))}${polPanel('Strongest rosters', order.slice(0, 5).map(([t], k) => polRow(`${k + 1}. ${esc(tname(t.id))}`, olfWho(t.id) || 'Computer')).join(''))}</div>` + polTabs([['mine', 'Your picks'], ['grid', 'Draft board'], ['rank', 'Grades'], ['picks', 'All picks'], ['teams', 'Other teams']], tab, 'fdtab')
      + (tab === 'grid' ? fdGrid() : tab === 'rank' ? fdRanks() : tab === 'picks' ? fdBoard(u, L.fd.i) : tab === 'teams' ? `<div class="fd-tools"><select id="fdteam" aria-label="Team">${L.teams.filter(k => k.id !== tid).map(k => `<option value="${k.id}" ${k.id === x ? 'selected' : ''}>${esc(tname(k.id))}</option>`).join('')}</select></div>` + polPanel(esc(tname(x)), got(x)) : polPanel('Your picks', got(tid)))).replace(/data-a="fdcard\|/g, 'data-a="olcard|');
  } finally { delete L.fd; }
}
{ const old = olPage; olPage = function () {
  const u = olUI(); if (u.page === 'fan' && !olfOn() && !L.olfd) u.page = 'home'; if (!olfOn()) return u.page === 'fan' ? ocFrame(olShell('Fantasy draft', `${L.olfd.i} picks are in. Undrafted players are free agents.`, polTabs(ohTabs(), 'home', 'oltab') + olfResults(), polBtn('oltab|home', 'Home'))) : old();
  if (!OLF_TABS.includes(u.page)) u.page = 'home'; const k = u.page, body = k === 'home' ? L.fd.st ? olfRoom() : olfLobby() : k === 'people' ? olPeople().replace(/<button[^>]*data-a="olwith\|[^>]*>[^<]*<\/button>/g, '') : olBodies[k]();
  return ocFrame(olShell(esc(OL.info.name), (L.fd.st ? 'The fantasy draft is on' : 'The fantasy draft has not started') + (OL.err ? ` · <span class="fd-why">${esc(OL.err)}</span>` : ''), polTabs([['home', 'Draft'], ['chat', ocLabel()], ['people', 'Managers'], ['set', 'Settings']], k, 'oltab') + body, polBtn('olexit', 'All leagues')));
}; }
{ const old = ohWaits; ohWaits = function () { return L.olfd && L.olfd.y === L.year && (L.phase === 'pre' || L.phase === 'reg' && L.week < 3) ? [['The fantasy draft is over. See every pick and how the rosters compare.', 'fan', 'Draft results'], ...old()] : old(); }; }

// ==== the buttons ====
const olfBoss = () => olfOn() && OL.info.boss && !OL.busy;
Object.assign(ACT, {
  olfshuf() { if (olfBoss()) return olfSend({ k: 'shuf' }, 'Shuffling the order…', () => L.fd.st ? 'The draft has started.' : ''); },
  olford(v) { if (!olfBoss()) return; olUI().olford = +v ? [...L.fd.order] : null; olDraw(); },
  olfmv(t, d) { const a = olUI().olford, i = a?.indexOf(+t); if (i >= 0) olfPlace(+t, i + +d); },
  async olfordok() { const u = olUI(); if (!olfBoss() || !u.olford) return; if (await olfSend({ k: 'order', ids: [...u.olford] }, 'Saving the order…', () => L.fd.st ? 'The draft has started.' : '')) { u.olford = null; olDraw(); toast('Order saved.'); } },
  olfset(k, v) { if (olfBoss()) return olfSend({ k: 'set', clk: L.fd.clk, hand: L.fd.hand, [k]: +v }, 'Saving…'); },
  olfstart() { if (olfBoss()) modal(`<h2>Start the draft?</h2><p>${OL.info.people.length === 1 ? 'You are the only one in the league. Others can still join and take over a computer team.' : `${OL.info.people.length} people pick for themselves. Others can still join later.`} The order cannot be changed after this.</p>${olUI().olford ? '<p class="fd-why">You have not saved the new order.</p>' : ''}<div class="v2row">${polBtn('close', 'Not yet')}${polBtn('olfgo', 'Start', 'v2primary')}</div>`); },
  olfgo() { closeModal(); if (olfBoss()) { olUI().olford = null; return olfSend({ k: 'start' }, 'Starting the draft…', () => L.fd.st ? 'The draft has started already.' : ''); } },
  async olfauto(v) { if (!olfOn() || OL.busy) return; if (await olfSend({ k: 'auto', tid: OL.tid, on: +v }, 'One moment…')) toast(+v ? 'The computer picks for you.' : 'You pick for yourself again.'); },
  olfpause(v) { if (olfBoss()) return olfSend({ k: 'pause', on: +v }, 'One moment…'); },
  olfend() { if (olfBoss()) modal(`<h2>Finish the draft?</h2><p>The computer makes every pick that is left, for everybody. This cannot be undone.</p><div class="v2row">${polBtn('close', 'Back', 'v2primary')}${polBtn('olfendgo', 'Finish it', 'pol-danger')}</div>`); },
  olfendgo() { closeModal(); if (olfBoss()) return olfSend({ k: 'end' }, 'Finishing the draft…'); },
  olfbest() { if (!olfUp() || OL.busy) return; const S = fdState(), p = fdChoices(OL.tid, S).ok.map(p => [p, fdScore(p, OL.tid, S)]).sort((a, b) => b[1] - a[1])[0]?.[0]; if (p) return olfPick(p.id); },
});
function olfPlace(t, to) { const a = olUI().olford, i = a.indexOf(t); if (to < 0 || to > 31) return; a.splice(i, 1); a.splice(to, 0, t); olDraw(); }
async function olfPick(id) {
  const at = L.fd.i, no = () => !olfUp() || L.fd.i !== at ? 'It is not your turn.' : P(id)?.tid !== FD_POOL ? 'He is gone already.' : fdChoices(OL.tid).ok.includes(P(id)) ? '' : fdBlock(P(id), OL.tid) || 'Another player has to come first.'; if (OL.busy) return; if (no()) return nope(no());
  const n = full(P(id)); closeModal(); if (await olfSend({ k: 'pick', p: id, i: at }, 'Making your pick…', no)) { fdUI().q = ''; SND.play('trade'); toast(`You drafted ${n}.`); if (OL.open()) olDraw(); }
}
{ const old = ACT.fdpick; ACT.fdpick = id => { if (!OL.open()) return old(id); if (!olfForcing()) return olfPick(+id); const i = L.fd.i; closeModal(); fdUI().force = null; return olfSend({ k: 'force', i, p: +id }, 'Making the pick…', () => L.fd.i !== i ? 'That pick is over.' : ''); }; }
for (const a of ['fdauto', 'fdall', 'fdgo']) { const old = ACT[a]; ACT[a] = (...x) => { if (!OL.open()) return old(...x); }; }
{ const old = ACT.oltab; ACT.oltab = function (k, ...a) { return old.call(this, olfOn() && !OLF_TABS.includes(k) ? 'home' : k, ...a); }; }
document.addEventListener('change', e => { if (!OL.open()) return; const s = e.target; if (s.classList?.contains('olfat')) olfPlace(+s.dataset.t, +s.value); else if (!fdOn() && olUI().page === 'fan' && ['fdround', 'fdteam'].includes(e.target.id)) { fdUI()[e.target.id === 'fdround' ? 'rd' : 'team'] = +e.target.value; olDraw(); } });
