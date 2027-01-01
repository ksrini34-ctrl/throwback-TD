// More commissioner powers (4.4.0). Same road as every tool in js/olboss.js: CM.no says why not, CM.do does it, every device replays it.
//  - hurt: sit a player for some weeks, as an injury or a suspension.   - healall: end every injury on one team, or everywhere.
//  - edit: a player's name, age and number.                            - note: an announcement everybody sees on the league home page.
//  - market: freeze trades or signings, or leave trades open past the deadline (L.olmk).
const CMP = { WEEKS: 24, NOTE: 200 }, cmpWhy = { inj: 'injury', sus: 'suspension' };
const cmpName = s => omText(s, 14), cmpTeams = tid => tid === -1 ? L.teams.map(t => t.id) : [tid];
const cmpHurt = tid => Object.values(L.pl).filter(p => p.inj && cmMan(p.id) && (tid === -1 ? p.tid >= 0 : p.tid === tid));
const cmpMarket = () => ({ trade: 0, sign: 0, ...L.olmk });
Object.assign(CM.no, {
  hurt: d => { const p = cmMan(d.p); return !p ? cmGone : p.tid < 0 ? 'He is not on a team.' : L.phase === 'off' ? 'There are no games to miss in the offseason.' : p.inj ? 'He is out already. Heal him first.' : !Object.hasOwn(cmpWhy, d.why) || !Number.isInteger(d.w) || !cmNum(d.w, 1, CMP.WEEKS) ? 'Pick how long.' : ''; },
  healall: d => d.tid !== -1 && !cmTeam(d.tid) ? 'Pick a team.' : cmpHurt(d.tid).length ? '' : 'Nobody there is hurt or suspended.',
  edit: d => { const p = cmMan(d.p); return !p ? cmGone : p.rand ? 'A fill-in cannot be edited.' : !cmpName(d.fn) || !cmpName(d.ln) ? 'He needs a first and a last name.' : !Number.isInteger(d.age) || !cmNum(d.age, 18, 45) || !Number.isInteger(d.num) || !cmNum(d.num, 0, 99) ? 'Age is 18 to 45, the number 0 to 99.' : cmpName(d.fn) === p.fn && cmpName(d.ln) === p.ln && d.age === p.age && d.num === p.num ? 'Nothing would change.' : ''; },
  note: d => { const x = omText(d.x, CMP.NOTE); return !x && !L.olnote ? 'Write something first.' : x && x === L.olnote?.x ? 'That is the announcement already.' : ''; },
  market: d => { const m = cmpMarket(); return ![0, 1, 2].includes(d.trade) || ![0, 1].includes(d.sign) ? 'Pick what is allowed.' : d.trade === m.trade && d.sign === m.sign ? 'Nothing would change.' : ''; },
});
Object.assign(CM.do, {
  hurt(d) {
    const p = cmMan(d.p), sus = d.why === 'sus', extra = cmWith([p.tid], () => { p.inj = { n: cmpWhy[d.why], w: d.w, t: d.w, r: 1, fresh: 1 }; });
    return `${sus ? 'Suspended' : 'Ruled out'} ${cmWho(p)}, ${tname(p.tid)}, for ${d.w} week${d.w > 1 ? 's' : ''}.${extra}`;
  },
  healall(d) {
    const men = cmpHurt(d.tid), extra = cmWith(cmpTeams(d.tid), () => { for (const p of men) { p.inj = null; delete p.ir; delete p.irg; delete p.irn; delete p.sore; delete p.lag; p.cond = 100; } });
    return `Ended every injury and suspension ${d.tid === -1 ? 'in the league' : 'on ' + tname(d.tid)}: ${men.length} player${men.length > 1 ? 's are' : ' is'} back.${extra}`;
  },
  edit(d) {
    const p = cmMan(d.p), was = `${full(p)}, age ${p.age}, number ${p.num}`; p.fn = cmpName(d.fn); p.ln = cmpName(d.ln); p.age = d.age; p.num = d.num;
    return `Edited a player: ${was} is now ${full(p)}, age ${p.age}, number ${p.num}.`;
  },
  note(d) { const x = omText(d.x, CMP.NOTE); if (x) L.olnote = { x, y: L.year }; else delete L.olnote; return x ? `Announcement: ${x}` : 'Took the announcement down.'; },
  market(d) {
    const was = cmpMarket(), say = []; L.olmk = { trade: d.trade, sign: d.sign };
    if (d.trade !== was.trade) say.push(['Trades are back to the usual rules.', 'Froze all trades.', 'Trades stay open past the deadline and through the playoffs.'][d.trade]);
    if (d.sign !== was.sign) say.push(d.sign ? 'Froze free agent signings.' : 'Free agent signings are open again.');
    return say.join(' ');
  },
});
Object.assign(CM_KIND, { hurt: 'Injury', healall: 'Injury', edit: 'Player', note: 'News', market: 'Rules' });
// The freeze counts for managers and for the computer alike. The commissioner's own forced trade still goes through.
{ const old = olProblem; olProblem = (a, b, give, get) => L.online && L.olmk?.trade === 1 ? 'The commissioner has frozen trades.' : old(a, b, give, get); }
{ const old = oeCan.sign; oeCan.sign = (p, tid, y) => L.olmk?.sign ? 'The commissioner has frozen signings.' : old(p, tid, y); }
{ const old = ohWaits; ohWaits = function () { const n = L.olnote; return [...(n && n.y === L.year ? [[`<b>Commissioner:</b> ${esc(n.x)}`, '', '']] : []), ...old()]; }; }

// ==== the pages ====
{ const d = Object.getOwnPropertyDescriptor(OT_TABS.boss, 'nav'); Object.defineProperty(OT_TABS.boss, 'nav', { configurable: true, get: () => { const n = d.get.call(OT_TABS.boss); return OL.info?.boss ? n.map(([h, a]) => [h, h === 'Tools' ? [...a, ['market', 'Trades and signings'], ['note', 'Announcement']] : a]) : n; } }); }
const cmpChoice = (a, list, on) => `<div class="cmend">${list.map(([v, n]) => foBtn(a + '|' + v, n, v === on ? 'fogo' : '')).join('')}</div>`;
CB.market = () => { const m = cmpMarket(); return cmPage('market', 'Trades and signings', { sub: 'What managers may do right now', body: `<h3>Trades</h3>${cmpChoice('cmtrmk', [[0, 'Usual rules'], [1, 'Frozen'], [2, 'Open all year']], m.trade)}${foNote('Open all year ignores the trade deadline. Frozen stops every trade except the ones you force.')}<h3>Free agent signings</h3>${cmpChoice('cmsgmk', [[0, 'Open'], [1, 'Frozen']], m.sign)}` }); };
CB.note = () => cmPage('note', 'Announcement', { sub: 'Shown on the league home page for everybody', body: `<div class="cmname"><label>Your message<input id="cm-note" type="text" maxlength="${CMP.NOTE}" value="${esc(L.olnote?.x || '')}"></label></div><div class="cmend">${foBtn('cmnoteok', 'Post it', 'fogo')}${L.olnote ? foBtn('cmnotedrop', 'Take it down') : ''}</div>` });
Object.assign(ACT, {
  cmtrmk(v) { cmAsk({ k: 'market', trade: +v, sign: cmpMarket().sign }); }, cmsgmk(v) { cmAsk({ k: 'market', trade: cmpMarket().trade, sign: +v }); },
  cmnoteok() { cmAsk({ k: 'note', x: omText($('#cm-note').value, CMP.NOTE) }); }, cmnotedrop() { cmAsk({ k: 'note', x: '' }); },
  cmhealall(tid) { cmAsk({ k: 'healall', tid: +tid }); },
  cmhurt(id) {
    const p = cmMan(+id); if (!p || !cmOk()) return; CM.d = { p: p.id, w: 2 };
    foDlg(`${cmHead(p)}<div class="cxsls cmsls">${slideRow('cmw|w', 'Weeks out', 2, 1, CMP.WEEKS, 1)}</div>`, [btn('cmman|' + p.id, 'Back'), btn('cmhurtok|sus', 'Suspend him'), btn('cmhurtok|inj', 'Injure him', 'go')]);
  },
  cmhurtok(why) { cmAsk({ k: 'hurt', p: CM.d.p, w: CM.d.w, why }); },
  cmedit(id) {
    const p = cmMan(+id); if (!p || !cmOk()) return; CM.d = { p: p.id };
    foDlg(`${cmHead(p)}<div class="cmname"><label>First name<input id="cm-fn" type="text" maxlength="14" value="${esc(p.fn)}"></label><label>Last name<input id="cm-ln" type="text" maxlength="14" value="${esc(p.ln)}"></label><label>Age<input id="cm-age" type="number" min="18" max="45" value="${p.age}"></label><label>Number<input id="cm-num" type="number" min="0" max="99" value="${p.num}"></label></div>`, [btn('cmman|' + p.id, 'Back'), btn('cmeditok', 'Continue', 'go')]);
  },
  cmeditok() { const v = id => $(id).value.trim(); cmAsk({ k: 'edit', p: CM.d.p, fn: omText(v('#cm-fn'), 14), ln: omText(v('#cm-ln'), 14), age: v('#cm-age') ? +v('#cm-age') : NaN, num: v('#cm-num') ? +v('#cm-num') : NaN }); },
});
SLIDE.cmw = v => { CM.d.w = v; return String(v); };
