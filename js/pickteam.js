// See a team before you take it: when you start a franchise, create an online league or join one. A dialog with its ratings, cap
// room, picks and whole roster, arrows to the next team, and the button that takes it. Loads after js/olteam.js.
// What it shows is the real thing: a franchise is started with the same dice as its preview, a new online league is the very one
// that gets stored, and a running league is read from the service (`league_scout`) with everything that happened since the last sim.
const TP = { kind: '', tid: 0, sum: {} };

// Look into a league that is not open. o = { L, id }; everything is put back afterwards.
function tpIn(o, tid, f) {
  const was = [L, NEXT_ID], own = o.L.me; L = o.L; NEXT_ID = o.id; L.me = tid; NEED.key = '';
  try { return f(); } finally { o.L.me = own; [L, NEXT_ID] = was; NEED.key = ''; }
}
const tpDiv = (tid, names) => `${(CONF_SETS[names] || CONFS)[tid >> 4]} ${DIVS[tid >> 2 & 3]}`;
function tpTeam(tid) { // L is set: the page about this team
  const rank = f => L.teams.filter(x => f(x.id) > f(tid) + 1e-9).length + 1, num = (n, f) => [n, ovrOf(f(tid)), ciOrd(rank(f)) + ' of 32'], a = roster(tid), room = capRoom(tid), n = needsOf(tid);
  const hurt = a.filter(p => p.inj && !p.inj.play), pk = L.picks.filter(x => x.own === tid && !usedPick(x)), years = [...new Set(pk.map(x => x.y))].sort().slice(0, 2);
  // The whole roster: who starts on each side of the ball, then the bench.
  const lu = lineup(tid), on = new Set(POS.flatMap(k => lu[k])), best = (x, y) => raw(y) - raw(x), list = l => `<div class="tplist">${l.map(p => `<div>${foChip(p.pos, foSpot(p))}<span><b>${esc(full(p))}</b><small>Age ${p.age}${p.inj ? `, <i class="badc">${onIR(p) ? 'out for the year' : `out ${p.inj.w}w`}</i>` : ''}</small></span><strong>${polOverall(p)}</strong></div>`).join('')}</div>`;
  const side = ks => ks.flatMap(k => lu[k].filter(p => !p.rand).sort(best)), rest = a.filter(p => !on.has(p)).sort((x, y) => POS.indexOf(x.pos) - POS.indexOf(y.pos) || best(x, y));
  return foFacts([num('Overall', teamRate), num('Offense', offRate), num('Defense', defRate), ['Cap room', money(room), `${a.length} players`, '', room < 0 ? 'badc' : '']])
    + `<h3>Offense</h3>${list(side(OFF_POS))}<h3>Defense and kicker</h3>${list(side([...DEF_POS, 'K']))}${rest.length ? `<h3>Bench</h3>${list(rest)}` : ''}`
    + `<div class="tprows">${[['Needs', n.length ? n.map(k => POS_NAME[k]).join(', ') : 'No big needs'], ['Hurt', hurt.length ? hurt.map(p => `${esc(nm(p))} (${p.pos}, ${irYear(p) ? 'year' : p.inj.w + 'w'})`).join(', ') : 'Nobody'], ...years.map(y => [`${y} picks`, [1, 2, 3, 4, 5, 6, 7].map(r => [r, pk.filter(x => x.y === y && x.r === r).length]).filter(x => x[1]).map(([r, k]) => `Round ${r}${k > 1 ? ` (${k})` : ''}`).join(', ')])].map(([k, v]) => `<div><small>${k}</small><span>${v}</span></div>`).join('')}</div>`;
}
// t: colors and names, o: { sub, body, yes, act }
function tpShow(t, o) {
  const n = t.city === t.name ? t.city : t.city + ' ' + t.name;
  foDlg(`<div class="fodh tphead" style="--tc:${t.c1}"><button class="ar" data-a="tpgo|-1" aria-label="Previous team">${icon('left', 20)}</button>${helmet(t, 84)}<div><small>${esc(o.sub)}</small><h2>${esc(n)}</h2></div><button class="ar" data-a="tpgo|1" aria-label="Next team">${icon('right', 20)}</button></div>${o.body}`, [btn('close', 'Back'), o.yes ? btn('tpok', o.yes, 'go') : '']);
  $('#sheet .dlg')?.classList.add('tpdlg');
}
const tpName = t => t.city === t.name ? t.city : 'the ' + t.name;

// ---- a franchise of your own ----
// Same dice for the look and for the start, until you start one.
const tpSeed = () => UI.nw.dice ||= 1 + Math.floor(Math.random() * 2 ** 30);
function tpOwn(tid) {
  const s = UI.nw, key = JSON.stringify([tid, s.real, s.today, s.start, s.when, s.chal, s.diff, s.gd, tpSeed(), UI.god]); if (TP.sum[key]) return TP.sum[key];
  const was = [L, NEXT_ID, R23.seedReal, UI.modePick, s.tid]; UI.modePick = 'franchise'; s.tid = tid; R23.seedReal = !!s.real; let o;
  try { olDice(tpSeed(), () => { if (s.when && !s.chal) return newEarly(s, s.when); createLeague(tid, s.diff, s.gd, s.chal ? CHALS[s.chal] : s.start); if (s.chal) startChallenge(s.chal); }); o = { L, id: NEXT_ID }; } finally { [L, NEXT_ID, R23.seedReal, UI.modePick, s.tid] = was; }
  const k = Object.keys(TP.sum); if (k.length > 40) delete TP.sum[k[0]]; return TP.sum[key] = tpIn(o, tid, () => ({ rec: L.phase === 'reg' ? recStr(T(tid)) : '', body: tpTeam(tid) }));
}
function tpFranchise(tid) {
  const d = TEAM_DATA[tid], s = UI.nw, t = { city: d[0], name: d[1], c1: d[3], c2: d[4] }, o = { sub: tpDiv(tid), yes: 'Start with ' + tpName(t) };
  const skip = s.fan ? 'You draft this roster yourself: the fantasy draft empties every team first.' : '';
  TP.kind = 'own'; TP.tid = tid; if (skip) return tpShow(t, { ...o, body: `<p class="tpwait">${skip}</p>` });
  tpShow(t, { ...o, body: `<p class="tpwait">${s.when ? 'Playing last season to see who is on the team…' : 'Looking at the team…'}</p>` });
  setTimeout(() => { if (TP.kind !== 'own' || TP.tid !== tid || L || $('#modal').hidden || !$('.tpdlg')) return; let x; try { x = tpOwn(tid); } catch (e) { console.warn('Team preview', e); x = { body: '<p class="tpwait">The roster shows once you start.</p>' }; } tpShow(t, { ...o, sub: o.sub + (x.rec ? ', ' + x.rec : ''), body: x.body }); }, 30);
}
{ const old = ACT.begin; ACT.begin = () => { const r = olDice(tpSeed(), old); if (UI.nw) delete UI.nw.dice; TP.sum = {}; return r; }; }

// ---- online leagues ----
// The league you are about to create, made once, so what you looked at is what everybody gets.
function tpMade(real) {
  const u = olUI(), k = real ? 1 : 0; u.made ||= {}; if (u.made[k]) return u.made[k];
  try { olMake(!!real); u.made[k] = { L, id: NEXT_ID }; } finally { L = null; NEXT_ID = 1; } return u.made[k];
}
// The league you want to join, as it stands right now.
async function tpScout(u) {
  try {
    const d = await OL.rpc('league_scout', { p_code: u.code.trim() }); if (!d) throw Error('bad_code'); const x = JSON.parse(await Cloud.unpack(d.data)); if (UI.ol !== u || L) return; const o = { L: x.L, id: x.NEXT_ID }, was = NEXT_ID;
    L = o.L; NEXT_ID = o.id; try { if (L.build !== R23.version) olDice(d.rev, () => olAs(L.nobody, updateLeague)); olReady(); for (const m of d.moves) olReplay(m); o.L = L; o.id = NEXT_ID; } finally { L = null; NEXT_ID = was; }
    u.look = o; if (u.peek) u.peek.meta = rnMeta(u.peek.meta, o.L);
  } catch (e) { console.warn('Team preview', e); if (UI.ol === u) u.look = null; }
  if (UI.ol !== u || L || u.page !== 'pick') return; if (!$('#modal').hidden && $('.tpdlg')) tpOnline(TP.tid); olKeep(); titleScreen();
}
function tpOnline(tid) {
  const u = olUI(), join = u.page === 'pick', meta = join ? u.peek.meta : { names: u.real ? 'nfl' : TEAM_SET }, t = olData(meta, tid), draw = o => {
    const rec = o ? tpIn(o, tid, () => recStr(T(tid))) : meta.rec?.[tid] || '', on = join && !(meta.ph === 'pre' && rec === '0-0');
    tpShow(t, { sub: tpDiv(tid, meta.names) + (on && rec ? ', ' + rec : ''), yes: join ? (on ? 'Take over ' : 'Join as ') + tpName(t) : 'Choose ' + tpName(t), body: (on ? '<p class="fonote">You take over the team as it stands: record, roster, injuries, cap and picks.</p>' : '') + (o ? tpIn(o, tid, () => tpTeam(tid)) : `<p class="tpwait">${join && u.look === undefined ? 'Looking at the team…' : 'The roster shows once you are in the league.'}</p>`) });
  };
  TP.kind = 'online'; TP.tid = tid; if (join) return draw(u.look); if (u.made?.[u.real ? 1 : 0]) return draw(tpMade(u.real));
  tpShow(t, { sub: tpDiv(tid, meta.names), yes: '', body: '<p class="tpwait">Looking at the team…</p>' }); setTimeout(() => { if (UI.ol === u && !L && $('.tpdlg') && TP.kind === 'online' && TP.tid === tid) draw(tpMade(u.real)); }, 30);
}
const tpPick = ACT.olpick; // an online exhibition picks without a look: nobody's roster is known there
Object.assign(ACT, {
  nt(i) { tpFranchise(+i); },
  olpick(i) { if (OL.busy) return; if (!['new', 'pick'].includes(olUI().page)) return tpPick(i); olKeep(); tpOnline(+i); },
  tpgo(d) { const used = TP.kind === 'online' && olUI().page === 'pick' ? olUI().peek.people.map(p => p.tid) : []; let t = TP.tid; do t = (t + +d + 32) % 32; while (used.includes(t) && t !== TP.tid); TP.kind === 'own' ? tpFranchise(t) : tpOnline(t); },
  tpok() {
    closeModal(); if (TP.kind === 'own') { UI.nw.tid = TP.tid; UI.step = 'setup'; return ACT.begin(); } // the team is the last choice
    const u = olKeep(); u.tid = TP.tid; const y = $('.v2body')?.scrollTop, w = window.scrollY; titleScreen(); const b = $('.v2body'); if (b) b.scrollTop = y || 0; window.scrollTo?.(0, w || 0); if (u.page === 'pick') return ACT.oljoin();
  },
});
