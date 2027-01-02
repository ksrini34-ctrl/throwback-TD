// Online leagues that move on by themselves, every so many hours, or every so many days at set times. The commissioner sets it in the league settings.
//  - The schedule is kept by the service (supabase/auto.sql), not in the league, so it works at once in every league and no device replays anything.
//  - When a step is due the service calls api/league.js on the site, with every device closed. That runs this same game and does what the
//    commissioner's device does when they press Sim: oaRobot below. It may decide to wait: a game is being played, the deadline clock is running.
//  - Two sims of the same week are impossible: every save names the version it started from, and a second one is refused.
//  - A step more than two minutes late, with the commissioner's page open: that page asks the site itself.
const OA = { id: '', d: null, at: 0, rev: 0, skew: 0, ed: null, off: 0, busy: 0, HOLD: 3600 };

// ==== on the site: one step for one league ====
// It gets the answer of robot_get, as text. Says what to do: save this, open the draft, or wait.
async function oaRobot(raw) {
  const d = JSON.parse(raw), g = d.league; if (Cloud.tooNew({ meta: { build: g.meta?.build } })) return { wait: 3600, why: 'version' };
  OL.rest = () => Promise.resolve(); OL.rpc = async f => f === 'league_get' ? g : f === 'league_market' ? d.market : { ok: false }; await OL.pull(g.id, true);
  if (d.late < OA.HOLD && OL.info.games.some(x => x.status === 'live' ? x.here.some(Boolean) : x.status === 'open' && x.here.every(Boolean))) return { wait: 300, why: 'game' };
  if (ddRuns()) return { wait: Math.ceil(ddLeft() / 1000) + 5, why: 'deadline' };
  const at = { rev: OL.info.rev, move: OL.last };
  if (L.phase === 'off' && L.stage === 'draft') {
    if (L.oldraft !== L.year && olHands().some(t => OL.who(t))) return { draft: 1, ...at };
    if (olDrafting() && OL.info.clock !== null && OL.info.clock < 150 && d.late < 3 * OA.HOLD) return { wait: 120, why: 'draft' };
  }
  OL.unfinished = []; for (const x of d.live) OL.unfinished.push([x.slot, await Cloud.unpack(x.state)]);
  await olSim(L.phase === 'off' ? 'stage' : 'week'); return { save: 1, ...at, meta: olMeta(), data: await Cloud.pack(olPack()), bids: OL.market || 0, now: olWhen() };
}

// ==== in the game ====
const oaOn = () => OL.open() && OA.id === OL.id && !!OA.d?.on, oaNow = () => Date.now() + OA.skew, oaMany = (n, w) => n === 1 ? w : `${n} ${w}s`;
const oaEvery = h => h % 24 ? 'every ' + oaMany(h, 'hour') : 'every ' + oaMany(h / 24, 'day');
const oaTime = t => { const d = new Date(t - OA.skew), days = Math.round((new Date(d).setHours(0, 0, 0, 0) - new Date().setHours(0, 0, 0, 0)) / 864e5), h = d.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' }); return (days === 0 ? 'today' : days === 1 ? 'tomorrow' : days > 1 && days < 7 ? d.toLocaleDateString([], { weekday: 'long' }) : d.toLocaleDateString([], { month: 'long', day: 'numeric' })) + ' at ' + h; };
const oaLeft = () => { const m = Math.ceil((OA.d.next - oaNow()) / 60000), h = Math.floor(m / 60), n = (v, w) => `${v} ${w}${v === 1 ? '' : 's'}`; return m <= 0 ? 'any moment now' : 'in ' + (h >= 48 ? n(Math.round(h / 24), 'day') : h ? n(h, 'hour') + (h < 6 && m % 60 ? ' ' + n(m % 60, 'minute') : '') : n(m, 'minute')); };
let oaWhat = () => { // the next step, in words
  if (L.phase !== 'off') return L.phase === 'post' ? `The ${ROUND[L.round].toLowerCase()} will be simmed` : `Week ${L.phase === 'pre' ? 1 : L.week} will be simmed`;
  if (L.stage === 'draft') return olDrafting() ? 'The draft ends' : L.oldraft !== L.year && olHands().some(t => OL.who(t)) ? 'The draft starts' : 'The league moves on from the draft';
  const n = STAGES[STAGES.indexOf(L.stage) + 1]; return n ? `The next step, ${STAGE_NAME[n].toLowerCase()}, comes` : `The ${L.year + 1} season starts`;
};
const OA_WHY = { game: 'It waits for a game that is being played right now, for an hour at most.', draft: 'It waits until the draft is done.', deadline: 'It waits until the trade deadline clock runs out.', sim: 'The last try did not work. It tries again, and the commissioner can always sim by hand.', version: 'It goes on when the game has been updated.' };
const oaLine = () => OA.d.why && OA.d.next < oaNow() ? `${oaWhat()} automatically soon. ${OA_WHY[OA.d.why]}` : `${oaWhat()} automatically ${esc(oaTime(OA.d.next))}, <span data-oaleft>${oaLeft()}</span>.`;
Object.assign(OA, {
  async look(force) {
    if (this.busy || this.off || !OL.open() || !Cloud.signedIn() || document.hidden || !force && this.id === OL.id && this.rev === OL.info.rev && Date.now() - this.at < 60000) return; this.busy = 1; const id = OL.id;
    try { const t0 = Date.now(), d = await OL.rpc('league_auto_get', { p_id: id }); if (OL.open() && OL.id === id) { this.take(d, t0); if (d.late && OL.info.boss) this.late(id); } }
    catch (e) { if (/does not exist|schema cache|Could not find/i.test(e.message)) this.off = 1; else this.at = Date.now(); } finally { this.busy = 0; }
  },
  take(d, t0) { const old = this.id === OL.id && JSON.stringify({ ...this.d, now: 0, late: 0 }), s = d.now - (t0 + Date.now()) / 2; this.skew = Math.abs(s) > 2000 ? s : 0; this.id = OL.id; this.d = d; this.rev = OL.info.rev; this.at = Date.now(); if (old !== JSON.stringify({ ...d, now: 0, late: 0 })) this.draw(); },
  draw() { if (OL.open() && !OL.busy && ['home', 'set', 'gm'].includes(olUI().page) && !/^(INPUT|SELECT|TEXTAREA)$/.test(document.activeElement?.tagName || '')) olDraw(); },
  async late(id) { // the service has not been heard of: ask the site from here
    if (this.asked > Date.now() - 240000) return; this.asked = Date.now();
    try { const key = await OL.rpc('league_auto_late', { p_id: id }); if (!key) return; const r = await fetch('api/league', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ id, key }) }); if (r.ok && OL.id === id) { await OL.check(); this.look(1); } } catch (e) { console.warn('Automatic sim', e.message); }
  },
});
setInterval(() => { OA.look(); if (oaOn()) for (const e of document.querySelectorAll('[data-oaleft]')) { const t = oaLeft(); if (e.textContent !== t) e.textContent = t; } }, 5000);
{ const old = OL.enter; OL.enter = async function (...a) { const r = await old.apply(this, a); OA.ed = null; OA.look(1); return r; }; }
{ const old = ohWaits; ohWaits = function () { return oaOn() ? [[oaLine(), 'oasched|league', 'Schedule'], ...old()] : old(); }; }
ACT.oasched = p => { olUI().oset = p; ACT.oltab('set'); }; // the home page banner (other wrappers of oltab drop a second argument)
{ const old = olBossText; olBossText = () => (oaOn() ? oaLine() + ' ' : '') + old(); }

// ==== the setting ====
const oaLocal = t => { const d = new Date(t), p = n => String(n).padStart(2, '0'); return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}`; };
const oaHours = e => Math.round(+e.n) * (e.u === 'd' ? 24 : 1), oaDay = t => oaLocal(t).slice(0, 10), oaTz = () => Intl.DateTimeFormat().resolvedOptions().timeZone;
// Hours: every so many hours from a moment. Days: every so many days at one or more times of the day.
const oaForm = () => OA.ed ||= (h => { const at = OA.d?.on && OA.d.next - OA.skew; return { on: at ? 1 : 0, u: h % 24 ? 'h' : 'd', n: h % 24 ? h : h / 24, first: at ? oaLocal(at) : '', day: at ? oaDay(at) : '', times: OA.d?.times ? [...OA.d.times] : [at ? oaLocal(at).slice(11) : '20:00'] }; })(OA.d?.hours || 24);
const oaBad = e => {
  if (!Number.isInteger(+e.n) || oaHours(e) < 1 || oaHours(e) > 720) return 'Pick between 1 hour and 30 days.';
  if (e.u === 'h') return e.first && !(+new Date(e.first) > Date.now()) ? 'The first one has to be in the future.' : e.first && +new Date(e.first) > Date.now() + 30 * 864e5 ? 'The first one can be at most 30 days away.' : '';
  if (e.times.some(t => !/^\d\d:\d\d$/.test(t))) return 'Fill in every time, or remove it.'; if (new Set(e.times).size < e.times.length) return 'The same time is there twice.';
  return !e.day ? '' : !e.times.some(t => +new Date(e.day + 'T' + t) > Date.now()) ? 'All times on that first day have passed. Pick a later day.' : +new Date(e.day + 'T00:00') > Date.now() + 30 * 864e5 ? 'The first day can be at most 30 days away.' : '';
};
const oaClock = t => new Date('2026-01-15T' + t).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' }); // '20:00' as 8:00 PM
const oaPlan = () => oaEvery(OA.d.hours).replace(/^e/, 'E') + (OA.d.times ? ' at ' + andList(OA.d.times.map(oaClock)) + (OA.d.tz === oaTz() ? '' : ` (${OA.d.tz.split('/').pop().replace(/_/g, ' ')} time)`) : '');
const oaInfo = () => `<details class="oahow"><summary>How it works</summary><ul><li>Each time, the league moves one step: a week, a playoff round, or one step of the offseason. Nobody has to have the game open.</li><li>Games nobody played by then are simmed. A game being played gets up to an hour to finish.</li><li>Teams over the roster limit get cut down by the computer, and trade deadline day runs to its end first.</li><li>If somebody makes their own draft picks, the draft starts at the set time and gets at least an hour.</li><li>The commissioner can still sim by hand. The next automatic step is then at least half the usual time away.</li><li>If nobody opens the league for three days (or four steps, if that is longer), it waits until somebody is back.</li></ul></details>`;
function oaPanel() {
  const t = 'Automatic progress'; if (OA.off) return polPanel(t, '<p>This is not switched on yet.</p>'); if (OA.id !== OL.id || !OA.d) return polPanel(t, '<p>Loading…</p>');
  const now = oaOn() ? `<p>${OL.info.boss && OA.d.times ? esc(oaPlan()) + '. ' : ''}${oaLine()}</p>` : ''; if (!OL.info.boss) return polPanel(t, s231Row('Moves on by itself', '', `<b class="ohval">${oaOn() ? esc(oaPlan()) : 'Off'}</b>`) + now + (oaOn() ? oaInfo() : ''));
  const e = oaForm(), hours = `<label class="ol-field">${oaOn() ? 'Next one' : 'First one'}<input id="oa-first" type="datetime-local" value="${esc(e.first)}"></label><p class="v2muted">${oaOn() ? 'Later ones follow from this time.' : 'Leave the time empty to start one full step from now.'}</p>`;
  const days = `<div class="ol-field"><span>At ${e.times.length > 1 ? 'these times' : 'this time'}</span><div class="oatimes">${e.times.map((t, i) => `<span><input type="time" data-oatime="${i}" aria-label="Time ${i + 1}" value="${esc(t)}">${e.times.length > 1 ? polBtn('oatime|' + i, 'Remove') : ''}</span>`).join('')}${e.times.length < 8 ? polBtn('oatime|add', 'Add a time') : ''}</div></div><label class="ol-field">First day<input id="oa-day" type="date" value="${esc(e.day)}"></label><p class="v2muted">${e.day ? '' : 'Leave the day empty to start as soon as possible. '}The times are on your clock. With more than one, the league moves one step at each of them.</p>`;
  const on = `<div class="oarow"><label class="ol-field">Every<input id="oa-n" type="number" inputmode="numeric" min="1" max="${e.u === 'd' ? 30 : 720}" step="1" value="${esc(String(e.n))}"></label>${s231Choices('oaunit', [['h', 'Hours'], ['d', 'Days']], e.u)}</div>${e.u === 'd' ? days : hours}`;
  return polPanel(t, s231Row('Move on by itself', 'The league sims itself, even when nobody is online.', s231Choices('oaon', [[1, 'On'], [0, 'Off']], e.on)) + now + (e.on ? on + `<div class="v2row">${polBtn('oasave', oaOn() ? 'Save' : 'Start', 'v2primary')}</div>` : '') + oaInfo());
}
async function oaSet(on, hours, first, say, days) {
  const r = await OL.act('Saving the schedule…', async () => { const t0 = Date.now(), d = days ? await OL.rpc('league_auto_times', { p_id: OL.id, ...days }) : await OL.rpc('league_auto_set', { p_id: OL.id, p_on: !!on, p_hours: hours, p_first: first }); OA.ed = null; OA.take(d, t0); return { ok: true }; }); if (r) { olDraw(); toast(say()); }
}
Object.assign(ACT, {
  oaon(v) { if (!OL.info?.boss || OL.busy) return; const e = oaForm(); e.on = +v; if (!+v && oaOn()) return oaSet(0, OA.d.hours, null, () => 'The league waits for you again.'); olDraw(); },
  oaunit(u) { const e = oaForm(); if (e.u !== u) { e.u = u; olDraw(); } },
  oasave() { const e = oaForm(), no = oaBad(e); if (!OL.info?.boss || OL.busy) return; if (no) return nope(no); const say = () => `${oaWhat()} automatically ${oaTime(OA.d.next)}.`; if (e.u === 'd') return oaSet(1, 0, null, say, { p_days: +e.n, p_times: `{${e.times.join()}}`, p_tz: oaTz(), p_day: e.day || null }); const same = oaOn() && e.first === oaLocal(OA.d.next - OA.skew); return oaSet(1, oaHours(e), same ? new Date(OA.d.next).toISOString() : e.first ? new Date(+new Date(e.first) + OA.skew).toISOString() : null, say); },
  oatime(k) { const e = oaForm(); if (k === 'add') { const [h, m] = (e.times.at(-1) || '20:00').split(':').map(Number); let n = (h + 12) % 24; const t = v => `${String(v).padStart(2, '0')}:${String(m).padStart(2, '0')}`; while (e.times.includes(t(n))) n = (n + 1) % 24; e.times.push(t(n)); } else e.times.splice(+k, 1); olDraw(); },
});
document.addEventListener('input', e => { if (!OL.open()) return; if (e.target.id === 'oa-n') oaForm().n = e.target.value; if (e.target.id === 'oa-first') oaForm().first = e.target.value; if (e.target.id === 'oa-day') oaForm().day = e.target.value; if (e.target.dataset.oatime) oaForm().times[+e.target.dataset.oatime] = e.target.value; });
{ const old = olWhy; olWhy = e => e.message === 'bad_auto' ? 'That schedule is not possible. Pick a time in the future.' : old(e); }
