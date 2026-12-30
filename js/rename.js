// Other names: teams in a franchise and in online leagues, online leagues themselves, and saved careers.
//  - Online a manager renames their own team with the move that names a stadium: { t: 'name', k: 'team', c: city, m: name, b: letters }.
//    league_manage in supabase/schema.sql lets it through as it is. Versions before 3.9.5 find no stadium name in it and leave the league alone.
//  - The commissioner can rename any team (js/olboss.js). Past news and results keep the name a team had then.
const RN = { city: 16, name: 14 };
// No invisible characters and no half emoji, so two teams cannot look the same and the service can store it.
const rnText = (s, n) => omText(String(s ?? '').normalize('NFC').replace(/\s+/gu, ' ').replace(/[\p{Cc}\p{Cf}]/gu, ''), n).replace(/[\ud800-\udbff]$/, '').trim(), rnAb = s => String(s ?? '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 3);
const rnLettersNo = (tid, ab) => !/^[A-Z0-9]{2,3}$/.test(ab) ? 'The scoreboard needs two or three letters.' : L.teams.some(t => t.id !== tid && t.ab === ab) ? `Another team uses ${ab} already.` : '';
function rnLetters(t, ab) { // awards and records name a team by its letters, so they come along
  if (t.ab === ab) return; const from = t.ab; t.cold ??= COLD.includes(realAb(t)) ? 1 : 0; t.ab0 ||= from; t.ab = ab; clubLetters(from, ab);
}
const rnWant = g => { const c = rnText(g.c, RN.city); return { c, m: rnText(g.m, RN.name) || c, b: g.b }; };
function rnNo(tid, g) {
  const t = T(tid), { c, m, b } = rnWant(g), n = x => tname(x).toLowerCase(); if (!c) return 'The city cannot be empty.'; const want = n({ city: c, name: m });
  return L.teams.some(x => x.id !== tid && n(x) === want) ? 'Another team has that name already.' : rnLettersNo(tid, b) || (t.city === c && t.name === m && t.ab === b ? 'Nothing would change.' : '');
}
function rnDo(tid, g) {
  const t = T(tid), { c, m, b } = rnWant(g), was = tname(t), has = does(t, 'have'), nick = t.name, club = L.online ? t.club : tid === me() && L.club; t.city = c; t.name = m; t.cmn = 1; rnLetters(t, b);
  if (club && club.st.n === nick + ' Stadium') club.st.n = `${m} Stadium`; if (was !== tname(t)) news(`${was} ${has} a new name: ${tname(t)}.`, tid === me() || L.online ? { big: 1 } : undefined);
}
{ const no = OM.no.name, go = OM.do.name; OM.no.name = (a, g, p) => g.k === 'team' ? rnNo(a, g) : no(a, g, p); OM.do.name = (a, g, p) => g.k === 'team' ? rnDo(a, g) : go(a, g, p); }

// ==== the lists of leagues ====
// They show what was saved with the last sim, so newer names are added: from the league itself before you join, from this device for your own leagues.
const rnMeta = (meta, l) => { const mv = { ...meta.mv }; for (const t of l.teams) if (t.cmn) mv[t.id] = [t.city, t.name, t.ab, t.c1, t.c2]; return { ...meta, mv }; };
const RN_KEY = 'td-ol-names', rnKept = () => { try { return JSON.parse(localStorage.getItem(RN_KEY)) || {}; } catch (e) { return {}; } };
{ const old = OL.pull; OL.pull = async function (...a) {
  const r = await old.apply(this, a); if (!this.open() || !(r.any || r.rev)) return r; const { mv } = rnMeta({}, L), all = rnKept(), was = all[this.id];
  if (Object.keys(mv).length || was) { const now = { at: this.info.meta.at, mv }; if (JSON.stringify(was) !== JSON.stringify(now)) { delete all[this.id]; all[this.id] = now; for (const k of Object.keys(all).slice(0, -20)) delete all[k]; try { localStorage.setItem(RN_KEY, JSON.stringify(all)); } catch (e) { } } } return r;
}; }
{ const old = OL.rpc; OL.rpc = async function (f, ...a) { const r = await old.call(this, f, ...a); if (f === 'my_leagues' && Array.isArray(r)) { const all = rnKept(); for (const l of r) if (l.meta && all[l.id]?.at === l.meta.at) l.meta.mv = { ...l.meta.mv, ...all[l.id].mv }; } return r; }; }

// ==== the cards ====
const rnField = (id, n, v, max, more = '') => `<label>${n}<input id="${id}" type="text" maxlength="${max}" autocomplete="off" value="${esc(v)}" ${more}></label>`, rnFields = t => rnField('edc', 'City', t.city, RN.city) + rnField('edn', 'Name', solo(t) ? '' : t.name, RN.name, 'placeholder="Optional"') + rnField('eda', 'Letters on the scoreboard', t.ab, 3, 'autocapitalize="characters"');
const rnRead = () => ({ c: rnText($('#edc').value, RN.city), m: rnText($('#edn').value, RN.name), b: rnAb($('#eda').value) });
editTeam = function () {
  const e = UI.edit ?? me(), t = T(e), col = c => omCol(c) || '#ffffff';
  modal(`<h2>Rename a team</h2><div class="ed"><select data-c="edteam" aria-label="Team">${L.teams.map(x => `<option value="${x.id}" ${x.id === e ? 'selected' : ''}>${esc(tname(x))}</option>`).join('')}</select>${rnFields(t)}<label>Main color<input type="color" id="ed1" value="${col(t.c1)}"></label><label>Second color<input type="color" id="ed2" value="${col(t.c2)}"></label></div><div class="row end">${btn('close', 'Cancel')}${btn('edsave', 'Save team', 'go')}</div>`);
};
ACT.edsave = () => {
  const e = UI.edit ?? me(), t = T(e), g = rnRead(), c1 = omCol($('#ed1').value) || t.c1, c2 = omCol($('#ed2').value) || t.c2, no = rnNo(e, g), same = no === 'Nothing would change.'; if (no && !same) return nope(no);
  if (!same) rnDo(e, g); t.c1 = c1; t.c2 = c2; closeModal(); redo(); toast('Team saved.');
};
Object.assign(ACT, {
  rnteam() {
    if (!OL.open()) { UI.edit = me(); return editTeam(); } if (OL.busy) return; const t = T(OL.tid);
    foDlg(`<div class="fodh" style="--tc:${t.c1}">${helmet(t, 76)}<div><small>Your team</small><h2>${esc(tname(t))}</h2></div></div><div class="cmname">${rnFields(t)}</div>${foNote('Everybody in the league sees the new name right away. Old news and results keep the old one.')}`, [btn('close', 'Cancel'), btn('rnteamgo', 'Save name', 'go')]);
  },
  async rnteamgo() { if (!OL.open() || OL.busy) return; const g = rnRead(), no = omReady() || rnNo(OL.tid, g); if (no) return nope(no); closeModal(); await omDo('Changing the name…', { t: 'name', k: 'team', ...g }, 'Your team has a new name.'); },
  rnleague() { if (OL.open() && !OL.busy && OL.info.boss) foDlg(`<h2>Rename the league</h2><div class="cmname rnone">${rnField('rn-league', 'League name', OL.info.name, 40)}</div>`, [btn('close', 'Cancel'), btn('rnleaguego', 'Save name', 'go')]); },
  async rnleaguego() { const n = rnText($('#rn-league').value, 40); if (!n) return nope('Give the league a name.'); closeModal(); if (await OL.act('Saving the name…', () => OL.rpc('league_rename', { p_id: OL.id, p_name: n }).then(() => ({ ok: true })))) toast('The league has a new name.'); },
  // A save: from Manage saves, from the list of one mode, or from the settings while it is open.
  polrename(k, from = '') { const s = saves().find(x => x.k === k); if (s) modal(`<h2>Rename this save</h2><div class="ed">${rnField('pol-save-name', 'Save name', s.custom || s.who || savedName(s), 45)}</div><div class="row end">${btn(from ? 'close' : 'polmanage', 'Cancel')}${btn(`polname|${k}|${from}`, 'Save name', 'go')}</div>`); },
  polname(k, from) {
    const a = infos(), s = saves().find(x => x.k === k); if (!s) return; const n = rnText($('#pol-save-name').value, 45); a[k] ||= s; a[k].custom = n === (s.who || savedName(s)) ? '' : n;
    try { localStorage.setItem(INFO_KEY, JSON.stringify(a)); } catch (e) { return nope('Save name could not be stored.'); } if (!from) return ACT.polmanage(); closeModal(); if (!L) titleScreen(); toast('Name saved.');
  },
});
