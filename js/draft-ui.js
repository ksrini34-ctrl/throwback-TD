// Screens for the draft (prospects, this class, mock draft, past picks) and for player growth.
const nrow = (pos, cells, a) => `<tr class="click" data-a="${a}"><td><b class="ps" style="background:${POS_COL[pos]}">${pos}</b></td>${cells}</tr>`;
const DRT = [['', 'Players'], ['class', 'Class'], ['mock', 'Mock draft'], ['scouts', 'Scouts']];
DSORT.need = ['Needs', (a, b) => boardVal(b) + needAt(me(), b.pos) - boardVal(a) - needAt(me(), a.pos)];
DSORT.league = ['League rank', (a, b) => lgVal(b) - lgVal(a)];
// ---- growth ----
const gainTxt = d => d === null ? '<i class="dim">New</i>' : Math.abs(d) < .005 ? '<i class="dim">0.00</i>' : `<i class="${d > .04 ? 'good' : d < -.04 ? 'badc' : 'dim'}">${d > .004 ? '+' : ''}${d.toFixed(2)}</i>`;
const ceilTxt = p => p.dv === undefined || Math.abs(p.dv) < .08 ? '' : p.dv > 0 ? ' <i class="good" title="His ceiling went up">▲</i>' : ' <i class="badc" title="His ceiling went down">▼</i>';
const upsideTxt = p => (p.age <= 27 ? upside(p) : 'At peak') + ceilTxt(p);
function growthPage(w, h, port) {
  const lg = UI.sub.gw === 'lg', top = tabs('gw', [['', 'Your team'], ['lg', 'Best in the league']], lg ? 'lg' : ''); h -= tabH(port) + 2.6;
  const a = lg ? Object.values(L.pl).filter(p => p.tid >= 0 && !p.res && gainOf(p) > .1).sort((x, y) => gainOf(y) - gainOf(x)).slice(0, 40) : roster(me()).sort((x, y) => (canGrow(y) ? 1 : 0) - (canGrow(x) ? 1 : 0) || (y.pot - raw(y)) - (x.pot - raw(x)) || raw(y) - raw(x)); UI.list = a.map(p => p.id);
  return top + (a.length ? table('grow', `<th></th><th>Player</th><th class="num">Age</th><th class="num">OVR</th><th class="num">${port ? 'Year' : 'This year'}</th>${lg ? '<th>Team</th>' : `<th>Next</th>${port ? '' : '<th>Upside</th><th>Works on</th>'}`}`, a.map(p => nrow(p.pos, `<td>${esc(nm(p))}</td><td class="num">${p.age}</td><td class="num">${polOverall(p)}</td><td class="num">${gainTxt(gainOf(p))}</td>${lg ? `<td>${T(p.tid).ab}</td>` : `<td class="${outlook(p)[1]}">${outlook(p)[0]}${port ? ceilTxt(p) : ''}</td>${port ? '' : `<td>${upBar(p, upsideTxt(p))}</td><td>${canGrow(p) ? p.foc ? ATTR[p.foc] : 'Everything' : '-'}</td>`}`}`, (!lg && canGrow(p) ? 'foc|' : 'p|') + p.id)), w, h) + `<p class="dim ctr">${lg ? 'Biggest gains since the start of the season.' : 'Tap a player to choose what he works on.'}</p>` : '<p class="none">Nobody has moved much yet. Look again in a few weeks.</p>');
}
// What is lifting or holding back his ceiling right now.
function pushTxt(p) { const w = p.age <= 26 ? pushes(p, p.st.gp || 0, L.phase === 'reg' ? L.week - 1 : 0) : [], up = w.filter(x => x[1] > 0).map(x => x[0]), dn = w.filter(x => x[1] < 0).map(x => x[0]); return [up.length ? 'Lifts his ceiling: ' + andList(up) : '', dn.length ? 'Holds him back: ' + andList(dn) : ''].filter(Boolean).join('. '); }
function focusPick(p) {
  const x = pushTxt(p); modal(`<h2>What should ${esc(full(p))} work on?</h2><p class="dim">He improves faster in one rating and more slowly in the rest. Speed and agility are hard to teach.${x ? ` ${x}.` : ''}</p><div class="focs">${[['', 'Everything'], ...Object.keys(WEIGHT[p.pos]).map(k => [k, ATTR[k]])].map(([k, n]) => btn(`setfoc|${p.id}|${k}`, `${n}${k ? ` <small>${p.att[k].toFixed(1)}</small>` : ''}`, (p.foc || '') === k ? 'on' : '')).join('')}</div><div class="row end">${btn('p|' + p.id, 'His page')}${btn('close', 'Close')}</div>`);
}
// On a prospect's page: where he played and what he did there.
const collegeTxt = p => { const c = college(p), n = scoutNote(p); return `<p>${esc(c.n)}${c.small ? ', a small school' : ''}: ${c.line}. <span class="dim">${n ? n + '.' : 'Your scouts have not seen him yet.'}</span></p>`; };
Object.assign(ACT, {
  foc(id) { focusPick(P(id)); }, setfoc(id, k) { const p = P(id); p.foc = k; closeModal(); redo(); toast(k ? `${nm(p)} works on ${ATTR[k].toLowerCase()} from now on.` : `${nm(p)} works on everything.`); },
  drpos(k) { UI.sub.dr = k; UI.sub.dv = ''; ACT.view('draft'); },
  udfa(id) { const p = P(id); if (!p || p.tid !== -2) return; if (!mayGoOver() && roster(me()).length >= 33) return nope('Cut someone first.'); if (capRoom(me()) + 1.5 < 1) return nope('No cap room.'); const r = callUdfa(p); closeModal(); redo(); (r.ok ? toast : nope)(r.x + (r.ok ? overT(overBy(me()), 1) : '')); },
});
