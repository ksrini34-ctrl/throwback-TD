// Two ways to bend the rules. The Unlimited quarterback in My Career is a test player: you set his ratings whenever you like
// and nothing in the league changes them. God mode in Franchise is four powers, each one off until you turn it on.
const isTest = p => !!p?.career && qc()?.tier === 'unlimited';
const slideRow = (act, name, v, min = 1, max = 10, step = .5, show = v => v) => `<label class="cxsl"><span>${name}</span><input type="range" min="${min}" max="${max}" step="${step}" value="${v}" data-sl="${act}"><strong>${show(v)}</strong></label>`;
const SLIDE = {}; // what each kind of slider does. Returns the text next to it.
document.addEventListener('input', e => { const a = e.target.dataset?.sl; if (!a) return; const [k, ...r] = a.split('|'), t = SLIDE[k](+e.target.value, ...r); e.target.parentNode.querySelector('strong').textContent = t; });
document.addEventListener('change', e => { if (e.target.dataset?.sl && L) save(); });

// ---- My Career, Unlimited: a test player ----
const TEST_SETS = { max: ['Best', 10], star: ['Star', 7], avg: ['Average', 5], raw: ['Rookie', 2] };
const testAtt = v => Object.fromEntries(V2ATTR.map(k => [k, v]));
const testRows = (att, iq) => `<div class="cxsls">${V2ATTR.map(k => slideRow('tq|' + k, ATTR[k], r2(att[k]))).join('')}${slideRow('tq|iq', 'Football IQ', r2(iq))}</div><div class="v2row cxquick">${Object.entries(TEST_SETS).map(([k, x]) => v2Button('tqset|' + k, x[0])).join('')}</div>`;
SLIDE.tq = (v, k) => { if (L) testSet(k, v); else if (k === 'iq') UI.v2.iq = v; else UI.v2.atts[k] = v; const o = document.querySelector('#tqo'); if (o) o.textContent = v2Overall(L ? v2QB().att : UI.v2.atts); if (!L) testDraft(); return v; };
function testSet(k, v) { const p = v2QB(); if (!isTest(p)) return; v = clamp(v, 1, 10); if (k === 'iq') p.iq = v; else if (V2ATTR.includes(k)) { p.att[k] = v; if (ABS_ATTR[k]) (p.athCap ||= {})[k] = v; } testHold(p); }
// He has no ceiling to grow into and no limits left from an earlier version.
function testHold(p) { p.pot = raw(p); delete p.pk; delete p.tcap; delete p.lag; delete p.rk0; }
const testDraft = () => { const e = document.querySelector('#tqd'); if (e) { const pr = v2Projection(UI.v2.atts, v2Tier()); e.textContent = `R${pr.round} · P${pr.pick}`; } };
ACT.tqset = k => { const x = TEST_SETS[k]; if (!x) return; if (!L) { v2CaptureName(); UI.v2.atts = testAtt(x[1]); UI.v2.iq = x[1]; return titleScreen(); } if (!isTest(v2QB())) return; for (const a of [...V2ATTR, 'iq']) testSet(a, x[1]); save(); render(); };
const testSetup = x => `<div class="v2builder">${v2Panel('Set his ratings', v2Field('Player name', 'v2name', x.name) + testRows(x.atts, x.iq))}${v2Panel('Draft projection', `<div class="v2project"><small>Unlimited • QB</small><strong id="tqd">R1 · P${v2Projection(x.atts, v2Tier()).pick}</strong><div class="v2ovr"><span id="tqo">${v2Overall(x.atts)}</span><small> overall</small></div></div><p>You can change every rating later, at any time, on the Ratings page. He never improves, ages or gets worse on his own.</p>`)}</div>`;
function testPage() {
  const p = v2QB(), c = qc(), done = c.lastTrain === v2Clock() || L.phase === 'off';
  return v2Panel('Set your ratings', `<div class="cxgrade"><strong id="tqo">${v2Overall(p.att)}</strong><div><b>Overall</b><small>Changes count right away. Nothing else moves your ratings.</small></div></div>${testRows(p.att, iqOf(p))}`) + v2Panel('Rest', `<p>Condition ${Math.round(p.cond)}%. You can take one recovery day a week.</p>${v2Button('v2practice|rest', 'Recovery, +12 condition', done ? 'disabled' : '')}`);
}
{
  const train = trainRating; trainRating = (p, k, n) => { if (!isTest(p)) train(p, k, n); };
  const up = grow; grow = (p, n) => { if (!isTest(p)) up(p, n); };
  const week = weeklyDev; weeklyDev = p => { if (!isTest(p)) week(p); };
  const year = ageYear; ageYear = p => { if (!isTest(p)) year(p); };
  const top = ceilingYear; ceilingYear = p => { if (!isTest(p)) top(p); };
  const mw = mentorWeek; mentorWeek = p => { if (!isTest(p)) mw(p); };
  const my = mentorYear; mentorYear = p => { if (!isTest(p)) my(p); };
  // A long injury heals without a lasting mark.
  const back = comeBack; comeBack = p => { if (!isTest(p)) return back(p); const att = { ...p.att }; back(p); p.att = att; testHold(p); };
  const fx = v2Effect; v2Effect = (k, n) => { if (k !== 'xp' || !isTest(v2QB())) fx(k, n); };
  // XP means nothing to him, so choices do not promise any.
  const card = v2EventCard; v2EventCard = function () {
    const e = v2Career()?.event; if (!e || !isTest(v2QB())) return card();
    const o = e.o; e.o = o.map(x => [x[0], String(x[1]).split(/ · |, (?=[A-Z+\-−])/).filter(t => !/\bXP\b/.test(t)).join(' · ').replace(/^./, c => c.toUpperCase()) || 'No effect', ...x.slice(2)]); try { card(); } finally { e.o = o; }
  };
}

// ---- Franchise: God mode ----
const GOD = [
  ['con', 'Edit contracts', 'Set the pay and years of any player on any team. Open a player and tap Edit contract.'],
  ['rate', 'Edit ratings', 'Change any player on any team. Open a player and tap Edit ratings.'],
  ['fa', 'Sign anyone', 'Any free agent signs the deal you choose. Open him and tap Sign him.'],
  ['trade', 'Force trades', 'Every team says yes to any trade, at any time of the year. Build it on the Trades page.'],
];
const god = k => v2Franchise() && !!L?.god?.[k], godNow = () => L ? L.god || {} : UI.god || {};
const godHtml = () => v2Panel('God mode', `<p>Pick the powers you want. Computer teams never get them.</p><div class="cxsws">${GOD.map(([k, n, d]) => { const on = godNow()[k] ? 1 : 0; return `<button class="cxsw ${on ? 'on' : ''}" role="switch" aria-checked="${!!on}" data-a="godset|${k}|${on ? 0 : 1}"><span><b>${n}</b><small>${d}</small></span><i>${on ? 'On' : 'Off'}</i></button>`; }).join('')}</div><p class="v2muted">You still need to be under the salary cap, with no more than ${MAX_RESERVE} reserves, before your next game.</p>`, 'cxwide');
ACT.godset = (k, v) => { if (!GOD.some(x => x[0] === k)) return; if (!L) { (UI.god ||= {})[k] = +v; return titleScreen(); } if (!v2Franchise()) return; (L.god ||= {})[k] = +v; save(); redo(); };
{
  const make = createLeague; createLeague = function (...a) { const r = make(...a); L.god = UI.modePick === 'franchise' ? { ...(UI.god || {}) } : {}; return r; };
  const mode = ACT.v2mode; ACT.v2mode = k => { UI.god = null; mode(k); };
  const f = V.more; V.more = () => UI.sub.set === 'god' ? page({ t: 'God mode', sub: 'Changes count right away', foot: [ib('sub|set|', 'back', 'Settings'), btn('view|trade', 'Trades'), btn('view|fa', 'Free agents'), btn('view|roster', 'Roster')], body: (w, h) => scroller('god', h, `<div class="cxsetup cxin">${godHtml()}</div>`) }) : f();
}
// Buttons on a player's page.
const godFoot = p => [p.tid === -1 && god('fa') ? btn('gdcon|' + p.id, 'Sign him', 'go') : '', p.tid >= 0 && p.con && god('con') ? btn('gdcon|' + p.id, 'Edit contract') : '', p.tid >= -1 && god('rate') ? btn('gdrate|' + p.id, 'Edit ratings') : ''].filter(Boolean);
const GOD_PAY = 60, GOD_YRS = 10, mayDeal = p => p && (p.tid === -1 ? god('fa') : p.tid >= 0 && p.con && god('con'));
const godRoom = (p, sal) => { const t = p.tid === -1 ? me() : p.tid, was = p.tid === -1 ? (activeN(t, p.pos) < LIMIT[p.pos] ? RANDOM_COST : 0) : p.con.yrs === 0 && L.phase === 'off' ? 0 : p.con.sal; return `${money(capRoom(t) + was - sal)}`; };
SLIDE.gdc = (v, k) => { const d = UI.gd; d[k] = v; const e = document.querySelector('#gdr'); if (e) e.textContent = godRoom(P(d.p), d.sal); return k === 'sal' ? money(v) : yrsT(v); };
SLIDE.gdr = (v, k) => { const d = UI.gd; if (k === 'pot') d.pot = v; else if (k === 'iq') d.iq = v; else d.att[k] = v; const e = document.querySelector('#gds'); if (e) e.innerHTML = starH(stars({ ...P(d.p), att: d.att })); return k === 'pot' ? v + '★' : v; };
Object.assign(ACT, {
  gdcon(id) {
    const p = P(id); if (!mayDeal(p)) return; const fa = p.tid === -1, a = fa || !p.con.yrs ? askFor(p, me()) : p.con, from = UI.from; UI.gd = { p: p.id, sal: a.sal, yrs: clamp(a.yrs, 1, GOD_YRS) };
    modal(`<h2>${fa ? 'Sign' : 'Contract of'} ${esc(full(p))}</h2><div class="lsx">${line('Market value', money(market(p)))}${line(fa || inMe(p) ? 'Cap room' : 'Their cap room', `<span id="gdr">${godRoom(p, a.sal)}</span>`)}</div><div class="cxsls">${slideRow('gdc|sal', 'Pay a year', a.sal, 0, GOD_PAY, .1, money)}${slideRow('gdc|yrs', 'Length', UI.gd.yrs, 1, GOD_YRS, 1, yrsT)}</div><div class="row end">${btn('p|' + p.id, 'Back')}${btn('gdcok', fa ? 'Sign him' : 'Save', 'go')}</div>`); UI.from = from;
  },
  gdcok() {
    const d = UI.gd, p = P(d?.p); if (!mayDeal(p)) return closeModal(); const sal = Math.round(clamp(d.sal, 0, GOD_PAY) * 10) / 10, yrs = Math.round(clamp(d.yrs, 1, GOD_YRS)), fa = p.tid === -1; UI.gd = null;
    if (fa) { signTo(p, me(), sal, yrs); delete L.offers[p.id]; if (L.final) L.final = L.final.filter(x => x.p !== p.id); news(`${full(p)} signs with ${tname(me())}: ${yrsT(yrs)}, ${money(sal)} a year.`, { p: p.id }); } else { p.con = { sal, yrs }; p.neg = null; }
    closeModal(); redo(p); toast((p.tid === me() && rosterProblem()) || (fa ? `${full(p)} is yours.` : 'Contract saved.'));
  },
  gdrate(id) {
    const p = P(id); if (!p || p.tid < -1 || !god('rate')) return; const from = UI.from, half = v => Math.round(v * 2) / 2; UI.gd = { p: p.id, att: { ...p.att }, iq: iqOf(p), pot: p.pot };
    modal(`<h2>${esc(full(p))}, ${spotOf(p)}</h2><div class="lsx">${line('Rating', `<span id="gds">${starH(stars(p))}</span>`)}</div><div class="cxsls">${Object.keys(WEIGHT[p.pos]).map(k => slideRow('gdr|' + k, ATTR[k], half(p.att[k]))).join('')}${slideRow('gdr|iq', 'Football IQ', half(iqOf(p)))}${slideRow('gdr|pot', 'Could become', half(p.pot), .5, 5, .5, v => v + '★')}</div><div class="row end">${btn('p|' + p.id, 'Back')}${btn('gdrok', 'Save', 'go')}</div>`); UI.from = from;
  },
  gdrok() {
    const d = UI.gd, p = P(d?.p); if (!p || !god('rate')) return closeModal(); const was = raw(p); for (const k of Object.keys(WEIGHT[p.pos])) { p.att[k] = clamp(d.att[k], 1, 10); if (ABS_ATTR[k] && p.athCap) p.athCap[k] = Math.max(p.athCap[k] || 0, p.att[k]); }
    p.iq = clamp(d.iq, 1, 10); p.pot = clamp(Math.max(d.pot, raw(p)), .5, 5); if (p.r0 !== undefined) p.r0 += raw(p) - was; UI.gd = null; if (p.tid >= 0 && !inMe(p)) tidyTeam(p.tid); closeModal(); redo(p); toast('Ratings saved.');
  },
});
// A forced trade only has to be possible. Whether they like it, the deadline and the cap do not matter at the table.
function forceProblem(tid, mine, theirs) {
  const e = badAssets(tid, mine, theirs); if (e) return e; if (!mine.length && !theirs.length) return 'Add players or picks.';
  const rt = [...mine, ...theirs].map(asset).find(p => p && p.ret); if (rt) return `${full(rt)} is about to retire.`; return [...mine, ...theirs].map(asset).some(a => isPick(a) && usedPick(a)) ? 'That pick has already been used.' : '';
}
const wouldSay = s => !tradeProblem(s.tid, s.mine, s.theirs) && tradeEval(s.tid, s.mine, s.theirs).ratio >= 1;
{
  const ask = ACT.trgo; ACT.trgo = () => {
    const s = UI.tr; if (!god('trade') || wouldSay(s)) return ask(); const e = forceProblem(s.tid, s.mine, s.theirs); if (e) return nope(e); const rel = L.rel[s.tid];
    doTrade(s.tid, s.mine, s.theirs); L.rel[s.tid] = rel; if (L.phase !== 'off') v2FillTeam(s.tid); if (L.phase === 'off' && L.stage === 'draft') draftToMe(); UI.tr = { tid: s.tid, mine: [], theirs: [] }; redo(); showDeal(s); const r = rosterProblem(); if (r) toast(r);
  };
}
