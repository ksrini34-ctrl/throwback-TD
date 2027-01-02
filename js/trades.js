// The trade table: your side and their side face each other, players on top and picks along the bottom.
const ageTone = p => p.age <= 25 ? 'yng' : p.age >= DECLINE[p.pos] ? 'old' : '';
// Trade cards have their own look: age, stars, salary and years left, which are what a deal turns on.
function tradeCard(p, o = {}) {
  const b = `<span class="ta" style="background-color:${POS_COL[p.pos]}"><b>${p.spot || p.pos}</b>${face(p)}<span class="fl">${o.flags || (p.inj || onIR(p) ? `<span class="chip r">${onIR(p) ? 'IR' : p.inj.w + 'w'}</span>` : '')}</span></span><span class="age ${ageTone(p)}"><small>Age</small>${p.age}</span><span class="tb"><strong class="${p.ln.length > 9 ? 'l2' : p.ln.length > 6 ? 'l1' : ''}">${esc(p.ln)}</strong>${ovrHP(p)}<em>${money(p.con?.sal || 0)}, ${p.con?.yrs || 0}y</em>${o.rm && o.a ? '<u>✕</u>' : ''}</span>`, c = `tc ${o.sel ? 'sel' : ''}`;
  return o.a ? `<button class="${c}" data-a="${o.a}" title="${o.rm ? 'Remove ' : ''}${esc(full(p))}, age ${p.age}">${b}</button>` : `<div class="${c}">${b}</div>`;
}
const pickTag = (x, a) => { const b = `<b>R${x.r}</b><span>${x.y}<small>${x.o !== x.own ? 'from ' + T(x.o).ab : 'own pick'}</small></span>${a ? '<u>✕</u>' : ''}`; return a ? `<button class="pk" data-a="${a}" title="Remove ${pickName(x)}">${b}</button>` : `<div class="pk">${b}</div>`; };
// s: { tid, mine, theirs }. o.edit: cards can be added and removed. o.done: the deal has been made.
function tradeTable(s, h, port, o = {}) {
  const side = k => {
    const us = k === 'mine', tid = us ? me() : s.tid, t = T(tid), A = s[k].map(asset).filter(Boolean), ps = A.filter(a => !isPick(a)), pk = A.filter(isPick), act = a => o.edit ? `tr|${k}|${a.id}` : '';
    const room = o.done ? capRoom(tid) : roomAfter(tid, s[us ? 'mine' : 'theirs'], s[us ? 'theirs' : 'mine']);
    const none = o.edit ? `<button class="tadd" data-a="tradd|${k}|All">+ Add ${us ? 'your' : 'their'} players</button>` : '<p class="none">No players</p>';
    return `<section class="ts"><header style="background:${t.c1};color:${inkOn(t.c1)};border-color:${t.c2}">${helmet(t, 48)}<span><b>You ${us ? o.done ? 'sent' : 'send' : o.done ? 'got' : 'get'}</b><small>${room < -.01 ? `${money(-room)} over` : port ? `${money(Math.max(0, room))} left` : `${esc(t.ab)} cap ${o.done ? 'now' : 'after'} ${money(Math.max(0, room))}`}</small></span>${o.edit ? `<button data-a="tradd|${k}|All" aria-label="Add ${us ? 'your' : 'their'} players">+</button>` : ''}</header>
      <div class="tcs${ps.length ? '' : ' n0'}">${ps.length ? ps.map(p => tradeCard(p, { a: act(p), rm: 1, flags: !us && !o.done && upgrade(p) ? '<span class="chip y">+</span>' : '' })).join('') : none}</div>
      <div class="pks">${o.edit ? `<button class="pk add" data-a="tradd|${k}|Picks">+ Pick</button>` : pk.length ? '' : '<p class="none">No picks</p>'}${pk.map(x => pickTag(x, act(x))).join('')}</div></section>`;
  };
  // On a tall, wide window the table stays only as tall as its rows of cards need.
  const rows = Math.ceil(Math.max(1, ...[s.mine, s.theirs].map(a => a.filter(id => !isPick(asset(id))).length)) / 4), tall = port ? h : Math.min(h, 28 + (rows - 1) * 11.2);
  return `<div class="trt" style="height:${tall}rem">${o.top || ''}<div class="tsd">${side('mine')}${side('theirs')}</div></div>`;
}
const sayBar = (txt, r, bad, why) => `<div class="sy"><div class="say${bad ? ' no' : ''}">${txt}${why ? ' <button class="why" data-a="trwhy">Why?</button>' : ''}</div>${r === undefined ? '' : bar(clamp(r, 0, 1.4), 1.4, r >= 1 ? 'g' : r < .6 ? 'b' : '')}</div>`;
// After a yes: the same table, showing who went where.
const dealScreen = () => page({ t: 'Trade complete', sub: `With ${esc(theT(UI.done.tid))}`, l: capChip(), r: dateChip(), foot: [btn('close', 'Done', 'go')], body: (w, h, port) => tradeTable(UI.done, h, port, { done: 1, top: sayBar('Deal. Pleasure doing business.') }) });
const showDeal = s => { SND.play('trade'); UI.done = s; screen(dealScreen); const n = overT(overBy(me())); if (n) toast(n); };
// Another team calls: their offer on the same table. An offer whose pieces have moved falls back to the plain message.
const callLive = it => it && it.k === 'call' && !it.done && it.d.mine.length && [[it.d.mine, me()], [it.d.theirs, it.d.tid]].every(([a, t]) => a.every(id => { const x = asset(id); return x && (isPick(x) ? x.own : x.tid) === t; }));
const callScreen = (it, n) => page({ t: 'Trade offer', sub: `From ${esc(theT(it.d.tid))}, ${STG[stageOf(it.d.tid)].v}${n > 1 ? `, message 1 of ${n}` : ''}`, l: capChip(), r: dateChip(), foot: [...it.o.map((o, i) => btn(`ans|${it.id}|${i}`, esc(o[0]), i ? '' : 'go'))], body: (w, h, port) => tradeTable(it.d, h, port, { top: sayBar(tradeProblem(it.d.tid, it.d.mine, it.d.theirs) || 'Here is our offer. ' + it.d.theirs.map(P).filter(Boolean).slice(0, 1).map(starterLine).join('')) }) });
