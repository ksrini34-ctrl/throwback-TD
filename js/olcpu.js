// Online leagues: two people meet this week, and one of them hands his team to the computer for that game. The other one then plays against
// the computer whenever he likes. A manager does it for his own team, the commissioner for any team (the log says so).
//  - It is kept with the league on the service (meta.cpu, league_cpu_side in supabase/schema.sql), by game, and is gone once the week is simmed.
//    live_open then seats nobody on that side. Before that function is there, the buttons say that it is not switched on yet.
//  - It can be taken back until the game starts.
const cuOn = (g, tid) => !!g && !!OL.info?.meta?.cpu?.[olSlot(g)]?.includes(tid), cuBoth = g => !!(OL.who(g.h) && OL.who(g.a) && g.h !== g.a);
// Can it still be changed: both sides are people, nothing is played or being played.
const cuFree = g => !!g && L.phase !== 'off' && cuBoth(g) && g.hs === undefined && !olRes(g) && !['live', 'done'].includes(olLive(g)?.status);
const cuGames = () => L.phase === 'off' ? [] : olWeek().filter(g => cuBoth(g) && g.hs === undefined);

// ==== the home page ====
{ const old = ohPlay; ohPlay = function (g) {
  const o = g.h === OL.tid ? g.a : g.h, me = cuOn(g, OL.tid), it = cuOn(g, o), n = esc(OL.who(o)?.name || tname(o)); if (!me && !it || !cuBoth(g) || olRes(g) || olLive(g)?.status === 'live') return old(g);
  if (me) return { t: it ? 'The computer runs both teams in this game. It is played when the week is simmed.' : `The computer runs your team in this game. ${n} plays against it, or it is simmed with the week.` };
  return { t: `The computer runs ${n}’s team in this game, so you can play it whenever you like.`, go: 'Play against the computer' };
}; }
const cuBtn = g => !cuFree(g) || !Cloud.signedIn() ? '' : cuOn(g, OL.tid) ? ohBtn(`cuset|${OL.tid}|0`, 'Play it myself', 1) : ohBtn(`cuset|${OL.tid}|1`, 'Let the computer play for me'); // used by ohStage
{ const old = ocWaits; ocWaits = function (l) { // the note on the home screen: no turn for somebody who handed it over
  const a = old(l), m = l.meta, mine = Object.entries(m.cpu || {}).some(([k, v]) => v.includes(l.tid) && k.startsWith(`${m.year}-${m.ph === 'post' ? 'p' + (m.round || 0) : 'w' + (m.ph === 'pre' ? 1 : m.wk)}-`)); return mine ? a.filter(x => !/: play /.test(x[0])) : a;
}; }

// ==== the commissioner ====
CM_KIND.cpu = 'Computer';
CM.no.cpu = d => { const x = cmGame(d.slot); return !x || ![x.g.h, x.g.a].includes(d.tid) ? 'That game cannot be changed any more.' : ''; };
CM.do.cpu = d => { const { g, w } = cmGame(d.slot), o = g.h === d.tid ? g.a : g.h, wk = L.phase === 'post' ? ROUND[L.round] : 'Week ' + w; return d.on ? `The computer runs ${tname(d.tid)} in the ${wk} game against ${tname(o)}.` : `${tname(d.tid)} ${does(d.tid, 'are')} back with their manager for the ${wk} game against ${tname(o)}.`; };
CB.cpu = () => cmPage('cpu', 'Computer control', { sub: 'Games between two people this week', body: cuGames().map(g => foBox(`${esc(tname(g.a))} at ${esc(tname(g.h))}`, [g.a, g.h].map(t => `<div class="cmcap"><span><b>${cmName(t)}</b><small>${cuOn(g, t) ? 'The computer runs this team' : 'Their manager plays'}</small></span>${cuFree(g) ? foBtn(`cuset|${t}|${cuOn(g, t) ? 0 : 1}`, cuOn(g, t) ? 'Give it back' : 'Let the computer play') : ''}</div>`).join('') + (cuFree(g) ? '' : foNote(olRes(g) ? 'This game has been played.' : 'This game has started.')))).join('') + (cuGames().length ? foNote('The other manager can then play against the computer at any time. It counts for this game only, and can be changed until the game starts.') : foNone('No two people play each other this week.')) });

{ const old = olWhy; olWhy = e => ({ cpu_late: 'That game has already started.', cpu_mine: 'The computer runs your team in this game. Take it back first.', cpu_wait: 'You were just in that game. Try again in a few seconds.' })[e.message] || old(e); }
// The league is drawn again when somebody changed it.
{ const old = OL.pull; OL.pull = async function (...a) { const was = this.open() && this.id, had = was && JSON.stringify(this.info.meta?.cpu || 0), out = await old.apply(this, a); if (was && this.open() && this.id === was && had !== JSON.stringify(this.info.meta?.cpu || 0)) out.any = true; return out; }; }
ACT.cuset = async (t, on) => {
  const tid = +t, g = OL.open() && !LV.id && olWeek().find(g => g.h === tid || g.a === tid); if (!g || OL.busy || tid !== OL.tid && !OL.info.boss) return; if (!cuFree(g)) return nope('That game has already started.'); const slot = olSlot(g), v = on === '1';
  const r = await OL.act('Changing the game…', () => { const now = olWeek().find(x => olSlot(x) === slot); if (!cuFree(now)) { nope('That game cannot be changed any more.'); return false; } return OL.rpc('league_cpu_side', { p_id: OL.id, p_slot: slot, p_tid: tid, p_on: v, p_rev: OL.info.rev, p_move: OL.last }); });
  if (r) toast(v ? tid === OL.tid ? 'The computer plays this one for you.' : `The computer runs ${tname(tid)} this week.` : tid === OL.tid ? 'You play this one yourself again.' : `${tname(tid)} ${does(tid, 'are')} back with their manager.`);
};
