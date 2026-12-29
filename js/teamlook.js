// The team page in every mode, apart from the roster: the team on its color, offense against defense, every unit, leaders, division, schedule,
// injuries and coaches. The numbers come from careerinfo.js; only the drawing lives here.

const tmAct = p => L.college || !v2Franchise() ? ciBtn(p) : `data-a="p|${p.id}"`;
const tmBox = (title, body, cl = '') => `<section class="tmbox ${cl}"><h2>${title}</h2>${body}</section>`;
function tmFacts(t) { // [label, value, small print, good or bad]
  const on = played(t) > 0, g = ciGroup(t), place = on ? ciOrd(g.indexOf(t) + 1) : '—', streak = ['Streak', ciStreak(t.id), ''];
  if (L.college) return [['National', on ? '#' + (collegeRank().indexOf(t) + 1) : '—', `of ${L.teams.length}`], ['Conference', place, `${t.dw}-${t.dl}, ${esc(ciGroupName(t))}`], streak];
  const [v, c] = on ? ciSeed(t) : ['—', '']; return [['Division', place, `${t.dw}-${t.dl}, ${esc(ciGroupName(t))}`], [['post', 'off'].includes(L.phase) ? 'Playoffs' : 'Conference', v, L.phase === 'reg' && on ? c ? 'In the playoffs' : 'Not in yet' : CONFS[t.conf], c], streak];
}
function tmBand(t) {
  const a = ciStrength(), i = L.teams.indexOf(t), all = a.map(x => avg(x.slice(0, 7), v => v)), v = all[i], r = 1 + all.filter(x => x > v + 1e-9).length;
  return `<section class="tmband" style="--tc:${t.c1};--tc2:${t.c2}">${helmet(t, 150)}<div class="tmname"><small>${esc(ciGroupName(t))}</small><h2>${ciTeamTitle(t)}</h2><p>Team rating ${Math.round(v)}, ${ciOrd(r)} of ${L.teams.length}</p></div><strong>${recStr(t)}</strong><div class="tmfacts">${tmFacts(t).map(([n, x, s, c]) => `<div><small>${n}</small><b>${x}</b><em class="${c || ''}">${s}</em></div>`).join('')}</div></section>`;
}
// A bar is as long as the rank is good: full for the best team, empty for the last.
const tmBar = (r, n) => `<i class="tmbar ${ciHeat(r, n)}"><i style="width:${Math.max(3, (n - r) / Math.max(1, n - 1) * 100).toFixed(0)}%"></i></i>`;
const TM_SIDES = [['Offense', [[0, 'Points a game'], [2, 'Yards a game'], [4, 'Passing yards'], [6, 'Rushing yards'], [10, 'Giveaways']]], ['Defense', [[1, 'Points allowed'], [3, 'Yards allowed'], [5, 'Passing allowed'], [7, 'Rushing allowed'], [9, 'Takeaways'], [8, 'Sacks']]]];
function tmStats(t) {
  if (!CI_TEAM.some((_, i) => ciTeamStat(i, t))) return ''; const m = ciTeamStat(11, t);
  return TM_SIDES.map(([n, a]) => tmBox(n, [...a, ...(n === 'Offense' && m ? [[11, 'Turnover margin']] : [])].map(([i, label]) => { const x = ciTeamStat(i, t); return x ? `<div class="tmstat"><span>${label}</span><b>${x.v}</b>${tmBar(x.r, x.n)}<em class="${ciHeat(x.r, x.n)}">${ciOrd(x.r)}</em></div>` : ''; }).join(''))).join('');
}
function tmUnits(t) {
  const a = ciStrength(), mine = a[L.teams.indexOf(t)]; return tmBox('Starters by position', `<div class="tmunits">${CI_GROUPS.map(([n], i) => { const r = 1 + a.filter(x => x[i] > mine[i] + 1e-9).length; return `<div><small>${n}</small><b>${Math.round(mine[i])}</b>${tmBar(r, a.length)}<em class="${ciHeat(r, a.length)}">${ciOrd(r)}</em></div>`; }).join('')}</div>`, 'tmwide');
}
function tmLeaders(t) {
  const r = roster(t.id), a = CI_LEAD.map(([n, k, u]) => { const p = r.filter(p => p.st?.[k] > 0).sort((x, y) => y.st[k] - x.st[k])[0]; return p ? `<button class="plain" ${tmAct(p)}>${face(p)}<span class="slpname"><small>${n}</small><b>${esc(full(p))}</b></span><strong>${v2Num(p.st[k])}${u ? `<small>yards</small>` : ''}</strong></button>` : ''; }).join('');
  return tmBox('Team leaders', a ? `<div class="tmleads">${a}</div>` : '<p class="v2muted">Leaders show up after the first game.</p>');
}
function tmPlace(t) { // your division, or the schools around you
  if (!L.college) { const s = standings(t.conf); return tmBox('Division', `<div class="slk">${slDivision(s.divs[t.div], esc(ciGroupName(t)), s.seeds)}</div>`); }
  const g = ciGroup(t); return tmBox(esc(ciGroupName(t)), `<div class="slk"><div class="slconf"><table class="sltab">${slHead('School', 1, 'Conf')}<tbody>${g.map((x, i) => slTeamRow(x, i + 1)).join('')}</tbody></table></div></div>`);
}
const tmPart = h => h.replace(/<section class="v2panel[^"]*">\s*<h2>/, '<section class="tmbox"><h2>');
function tmPage(links = '') {
  const t = T(me()), box = v2Franchise() && !L.college ? ciNext(6).replace(/<button[^>]*data-a="v2last"[\s\S]*?<\/button>/, '') : ciNext(6), hurt = v2Franchise() && !L.college ? ciInjured().replace(/v2profile\|/g, 'p|') : ciInjured();
  return `<div class="tmpage">${tmBand(t)}${links ? `<div class="tmwide">${links}</div>` : ''}${tmStats(t)}${tmUnits(t)}${tmPlace(t)}${tmLeaders(t)}${tmPart(box)}<div class="tmcol">${tmPart(ciStaff(t))}${tmPart(hurt)}</div></div>`;
}
// Any team, above its players.
const tmStrip = t => `<div class="tmstrip" style="--tc:${t.c1};--tc2:${t.c2}">${helmet(t, 74)}${[['Record', recStr(t), `${t.dw}-${t.dl} division`], ['Offense', offRate(t.id).toFixed(1) + '★', ''], ['Defense', defRate(t.id).toFixed(1) + '★', ''], ['Points', t.pf + '-' + t.pa, slSigned(t)], ['Cap space', money(capRoom(t.id)), '']].map(([n, v, s]) => `<div><small>${n}</small><b>${v}</b>${s ? `<em>${esc(s)}</em>` : ''}</div>`).join('')}</div>`;
