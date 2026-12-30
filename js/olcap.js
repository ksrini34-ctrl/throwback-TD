// The salary cap of an online league. It is 200M for every team, and the commissioner can change it. It stays the same from season to season.
// L.scap is the cap of this league. CAP in js/data.js reads it, so every rule and every page goes by it. Single-player keeps its own cap.
// A league from before 3.9.0 has no L.scap and plays under the old cap until the "up" move (v 309, see js/olboss.js), so earlier moves replay the same.
const OLCAP = { NEW: 200, MIN: 150, MAX: 400 };
{ const old = olMake; olMake = function (...a) { const r = old(...a); L.scap = OLCAP.NEW; return r; }; }
{ const old = olSim; olSim = async function (...a) { L.scap ||= OLCAP.NEW; return old(...a); }; }
{ const old = olGm; olGm = m => { if (m.get?.t !== 'up' || !(m.get.v >= 309) || L.scap) return old(m); old(m); L.scap = OLCAP.NEW; NEED.key = ''; return true; }; }

CM.no.scap = d => !L.scap ? 'The league is being brought up to date. Try again in a moment.' : !Number.isInteger(d.v) || !cmNum(d.v, OLCAP.MIN, OLCAP.MAX) ? `The cap can be from ${OLCAP.MIN}M to ${OLCAP.MAX}M.` : d.v === L.scap ? 'Nothing would change.' : '';
CM.do.scap = d => { // nobody is released: a team that spends more than the new cap gets the room for this season
  const was = L.scap, ts = L.teams.map(t => [t.id, Math.min(0, capRoom(t.id))]); L.scap = d.v; let n = 0;
  for (const [t, r] of ts) { const short = r - capRoom(t); if (short > .01) { cmGive(t, cmExtra(t) + Math.floor(short * 10 + 1) / 10); n++; } }
  return `Changed the salary cap for every team: ${money(was)} to ${money(d.v)}.${n ? ` ${n === 1 ? 'One team already spends' : n + ' teams already spend'} more and ${n === 1 ? 'gets' : 'get'} extra room for the ${thisYear()} season.` : ''}`;
};
CM_KIND.scap = 'Salary cap';

SLIDE.cmscap = v => { CM.d.v = v; const e = document.getElementById('cmcaproom'); if (e) e.textContent = money(capRoom(OL.tid) + v - CAP); return money(v); };
Object.assign(ACT, {
  cmscap() { if (!cmOk()) return; CM.d = { v: CAP }; foDlg(`<h2>Salary cap</h2><p>What every team can spend on players in a season. It stays like this until you change it again.</p><div class="cxsls cmsls">${slideRow('cmscap|v', 'Cap for every team', CAP, OLCAP.MIN, OLCAP.MAX, 5, money)}</div><p class="oesay">Your team would have <b id="cmcaproom">${money(capRoom(OL.tid))}</b> left to spend.</p>`, [btn('close', 'Back'), btn('cmscapok', 'Continue', 'go')]); },
  cmscapok() { cmAsk({ k: 'scap', v: CM.d.v }); },
});
const olCapRow = () => s231Row('Salary cap', 'What every team can spend on players.', `<b class="ohval">${money(CAP)}</b>${OL.info.boss ? polBtn('cmscap', 'Change') : ''}`);
