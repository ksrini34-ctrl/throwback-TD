// The trophy room, under League, Career: a ring for every championship, the awards your players and coaches won with you, and the numbers you retired.
// Everything is worked out from the season history (L.legacy, L.hist) and your legends (L.hof), so franchises from before it existed fill it too.

// ---- art ----
// A and B are the team's two colors, Y and y gold, W and w silver.
const TROPHY = {
  ring: ['....KKKKKKK....', '...KBBBBBBBK...', '...KBAWWAABK...', '...KBAWAAABK...', '..KKBBBBBBBKK..', '.KYYKKKKKKKYYK.', '.KYYyK...KyYYK.', 'KYYyK.....KyYYK', 'KYYK.......KYYK', 'KYYK.......KYYK', 'KYYyK.....KyYYK', '.KYYyKKKKKyYYK.', '..KYYyyyyyYYK..', '...KKYYYYYKK...', '.....KKKKK.....'],
  cup: ['..KKKKKKKKK..', '.KWWWwwwwwBK.', 'KKWWWwwwwBKKK', 'K.KWWwwwBK..K', 'KKKWWwwwBKKK.', '...KWwwBK....', '....KWBK.....', '.....KK......', '....KWBK.....', '...KWwwBK....', '..KAAAAAAK...', '..KAAAAAAK...', '..KKKKKKKK...'],
  flag: ['K.............', 'YKKK..........', 'YKAAKKK.......', 'YKAAAAAKKK....', 'YKABBAAAAAKKK.', 'YKABBAAAAAAAAK', 'YKAAAAAKKKKK..', 'YKAAKKK.......', 'YKKK..........', 'Y.............', 'Y.............', 'Y.............', 'Y.............'],
  man: ['....KKKK.....', '...KYYYYK....', '...KYYyyK.KK.', '...KKYyK.KyyK', '..KYYYYYKYyyK', '.KYKYYyKYYKK.', '.KYKYYyKKK...', '..KKYYyK.....', '...KYKyyK....', '..KYK.KyK....', '..KYK..KyK...', '.KAAAAAAAAK..', '.KABBBBBBAK..', '.KKKKKKKKKK..'],
  headset: ['...KKKKKKK...', '..KyYYYYYyK..', '.KyKKKKKKKyK.', '.KyK.....KyK.', 'KYYK.....KYYK', 'KYyK.....KYyK', 'KYyK.....KYyK', '.KKK.....KyK.', '.....KKKKyK..', '....KYyyKK...', '....KKKKK....', '.KAAAAAAAAAK.', '.KABBBBBBBAK.', '.KKKKKKKKKKK.'],
  // one for each award
  mvp: ['.......K.......', '......KWK......', '......KYK......', '..KKKKYYYKKKK..', '..KYYYYYYYYyK..', '...KYYWYYYyK...', '....KYYYYyK....', '....KYYYYyK....', '...KYYyKYYyK...', '...KYyKYKYyK...', '...KKKKYKKKK...', '......KYK......', '.....KYYyK.....', '...KAAAAAAAK...', '..KABBBBBBBAK..', '..KKKKKKKKKKK..'],
  off: ['......KKK......', '.....KYYYK.....', '....KYYYYyK....', '...KYYYWYYyK...', '...KYYWWWYyK...', '...KYYYWYYyK...', '...KYYWWWYyK...', '...KYYYWYYyK...', '....KYYYYyK....', '.....KYYyK.....', '......KKK......', '......KYK......', '.....KYYyK.....', '...KAAAAAAAK...', '..KABBBBBBBAK..', '..KKKKKKKKKKK..'],
  def: ['..KKKKKKKKKKK..', '..KYYYYYYYYYK..', '..KYAAAAAAAyK..', '..KYBAAAAAByK..', '..KYBBAAABByK..', '..KYABBABBAyK..', '..KYAABBBAAyK..', '...KYAABAAyK...', '...KYAAAAAyK...', '....KYAAAyK....', '.....KYYyK.....', '......KYK......', '.....KYYyK.....', '...KAAAAAAAK...', '..KABBBBBBBAK..', '..KKKKKKKKKKK..'],
  rook: ['......KKKK.....', '.....KYYYK.....', '....KYYYyK.....', '...KYYYYyK.....', '...KYKYYyK.....', '.K..KKYYyK...K.', 'KyK..KYYyK..KyK', 'KyyK.KYYyK.KyyK', '.KyyKKYYyKKyyK.', '..KyyKYYyKyyK..', '...KKYYYYyKK...', '....KYYYYyK....', '....KKKKKKK....', '...KAAAAAAAK...', '..KABBBBBBBAK..', '..KKKKKKKKKKK..'],
  rookd: ['..KKKKKKKKKKK..', '..KYYYYYYYYYK..', '..KYAAKWKAAyK..', '..KYAKWWKAAyK..', '..KYAAKWKAAyK..', '..KYAAKWKAAyK..', '..KYAAKWKAAyK..', '...KYKWWWKyK...', '...KYAKKKAyK...', '....KYAAAyK....', '.....KYYyK.....', '......KYK......', '.....KYYyK.....', '...KAAAAAAAK...', '..KABBBBBBBAK..', '..KKKKKKKKKKK..'],
  back: ['....KK.........', '...KYK.........', '..KYYKKKKKK....', '.KYYYYYYYYYK...', '..KYYKKKKYYYK..', '...KYK...KYYyK.', '....KK....KYyK.', '..........KYyK.', '...KKK...KYYyK.', '..KYYYKKKYYyK..', '..KyyyyyyyyK...', '...KKKKYKKK....', '.....KYYyK.....', '...KAAAAAAAK...', '..KABBBBBBBAK..', '..KKKKKKKKKKK..'],
  block: ['.KKKKKKKKKKKKK.', '.KYYYKYYYYKYyK.', '.KYYyKYYYyKYyK.', '.KKKKKKKKKKKKK.', '.KYKYYYYKYYYyK.', '.KyKYYYyKYYYyK.', '.KKKKKKKKKKKKK.', '.KYYYKYYYYKYyK.', '.KYYyKYYYyKYyK.', '.KKKKKKKKKKKKK.', '......KYK......', '......KYK......', '.....KYYyK.....', '...KAAAAAAAK...', '..KABBBBBBBAK..', '..KKKKKKKKKKK..'],
  phone: ['..KKKKKKKKKKK..', '.KYYYYYYYYYYYK.', 'KYYYyyyyyyyYYYK', 'KYYyKKKKKKKyYYK', 'KYYyK.KKK.KyYYK', '.KKKKKYYYKKKKK.', '....KYYYYYK....', '...KYYKKKYYK...', '..KYYKWKWKYYK..', '..KYYKKKKKYYK..', '..KYYYKKKYYYK..', '..KyyyyyyyyyK..', '...KAAAAAAAK...', '..KABBBBBBBAK..', '..KKKKKKKKKKK..'],
  bust: ['.....KKKKK.....', '....KyyyyyK....', '...KyYYYYYyK...', '...KyYYYYYyK...', '...KYKYYYKYK...', '...KYYYyYYYK...', '....KYyyyYK....', '....KYYYYYK....', '.....KYYYK.....', '...KKYYYYYKK...', '..KYYYYYYYYYK..', '.KYYYYYYYYYYYK.', '.KKKKKKKKKKKKK.', '...KAAAAAAAK...', '...KBBBBBBBK...', '..KKKKKKKKKKK..'],
  shield: ['KKKKKKKKKKKKK', 'KYYYYYYYYYYYK', 'KYAAAAAAAAAYK', 'KYAAAAAAAAAYK', 'KYAAAAAAAAAYK', 'KYAAAAAAAAAYK', 'KYAAAAAAAAAYK', 'KYAAAAAAAAAYK', 'KYAAAAAAAAAYK', '.KYAAAAAAAYK.', '..KYYAAAYYK..', '...KKYYYKK...', '.....KKK.....'],
  star: ['......K......', '.....KYK.....', '.....KYK.....', '....KYYYK....', 'KKKKKYYYKKKKK', 'KYYYYYYYYYYYK', '.KYYYYYYYYYK.', '..KYYYYYYYK..', '..KYYYYYYYK..', '.KYYYYYYYYYK.', '.KYYYKKKYYYK.', '.KYKK...KKYK.', '..K.......K..'],
  shirt: ['....KK...KK....', '..KKAAKKKAAKK..', '.KAAAAAAAAAAAK.', 'KAAAAAAAAAAAAAK', 'KBBKAAAAAAAKBBK', 'KAAKAAAAAAAKAAK', '.KKKAAAAAAAKKK.', '...KAAAAAAAK...', '...KAAAAAAAK...', '...KAAAAAAAK...', '...KAAAAAAAK...', '...KBBBBBBBK...', '...KKKKKKKKK...'],
};
// n is written on the piece: a jersey number, or how many players made All-Pro. It sits at row y, centered on column x.
const NUM_AT = { shirt: [7, 5], shield: [6, 4] };
function trophyURL(k, t, n = '') {
  const id = ['t', k, t.c1, t.c2, n].join(); if (ART[id]) return ART[id]; const c = bake(TROPHY[k], { K: '#0b1512', A: t.c1, B: t.c2, Y: '#ffd23f', y: '#c98a1e', W: '#ffffff', w: '#b9c6cf' });
  if (n !== '' && NUM_AT[k]) { const g = c.getContext('2d'), s = String(n), [x, y] = NUM_AT[k]; g.fillStyle = inkOn(t.c1); [...s].forEach((d, i) => DIGIT[d].forEach((r, j) => { for (let b = 0; b < 3; b++) if (r & (4 >> b)) g.fillRect(x - Math.floor((s.length * 4 - 1) / 2) + i * 4 + b, y + j, 1, 1); })); }
  return ART[id] = c.toDataURL();
}
const trophy = (k, t, n) => `<img class="tro" src="${trophyURL(k, t, n)}" style="aspect-ratio:${TROPHY[k][0].length}/${TROPHY[k].length}" alt="">`;

// ---- what is in the room ----
// Kept with each finished season, because the league forgets it when the next one starts.
function stampSeason() {
  const x = L.legacy.at(-1); if (!x || x.y !== L.year || L.phase !== 'off' || x.id !== me() || x.sd !== undefined) return; x.sd = L.seeds?.[T(x.id).conf]?.indexOf(x.id) ?? -1;
  if (L.stars?.y === L.year) x.as = L.stars.c[T(x.id).conf].QB ? myStars().length : 0; const c = L.night?.y === L.year && L.night.list.find(a => a.k === 'Coach of the year'), w = c && c.nom[c.w]; if (w?.tid === x.id) x.coy = w.n;
  if (x.f === 'Champions') { const g = L.po?.[3]?.[0]; if (g) x.g = g.h === x.id ? [g.hs, g.as, g.a] : [g.as, g.hs, g.h]; x.top = roster(x.id).filter(p => p.st?.gp).sort((a, b) => impact(b, b.st) - impact(a, a.st)).slice(0, 3).map(p => [full(p), p.pos, seasonLine(p)]); }
}
const legTeam = x => T(x.id) || L.teams.find(t => tname(t) === x.t) || T(me());
function trophies() {
  const won = [], aw = [], num = []; for (const x of [...L.legacy].reverse()) {
    const t = legTeam(x), h = L.hist.find(z => z.y === x.y)?.aw || {}, mine = a => a && (a.tid === undefined ? a.t === t.ab : a.tid === t.id), add = (to, o) => to.push({ t, y: x.y, x, ...o });
    if (x.f === 'Champions') add(won, { k: 'ring', n: 'Champions', d: x.r }); else if (x.f === 'Lost in ' + ROUND[3].toLowerCase()) add(won, { k: 'cup', n: 'Conference title', d: x.r }); if (x.sd >= 0 && x.sd < 4) add(won, { k: 'flag', n: 'Division title', d: x.r });
    for (const k in h) if (k !== 'pro' && mine(h[k])) add(aw, { k: 'man', art: awardOf(k).art, n: k, d: h[k].n, a: h[k] }); if (x.coy) add(aw, { k: 'headset', n: 'Coach', d: x.coy }); if (h.x?.gm?.tid === t.id) add(aw, { k: 'phone', n: 'General manager', d: h.x.gm.n }); const ts = L.hist.find(z => z.y === x.y)?.tm; if (ts?.tid === t.id) add(aw, { k: 'man', art: 'man', n: 'Title game star', d: ts.n, a: ts });
    const rk = Object.entries(h.x?.rk || {}).flatMap(([pos, l]) => l.filter(a => a.t === t.ab).map(a => [a.n, pos])); if (rk.length > 1) add(aw, { k: 'shield', art: 'rook', n: 'All-Rookies', d: `${rk.length} players`, pro: rk });
    const pro = Object.entries(h.pro || {}).flatMap(([pos, l]) => l.filter(a => a.t === t.ab).map(a => [a.n, pos])); if (pro.length) add(aw, { k: 'shield', c: pro.length, n: 'All-Pro', d: pro.length > 1 ? `${pro.length} players` : pro[0][0], pro }); if (x.as) add(aw, { k: 'star', c: x.as, n: 'Pro Bowlers', d: `${x.as} player${x.as > 1 ? 's' : ''}` });
  }
  for (const x of L.hof || []) if (x.rn) num.push({ k: 'shirt', c: x.num, t: T(x.rt ?? x.tid) || T(me()), y: x.y, n: `${x.fn[0]}. ${x.ln}`, d: x.pos, hof: x }); const hall = (L.hof || []).filter(x => x.my >= 3 && inHall(x)).map(x => ({ k: 'bust', t: T(x.tid) || T(me()), y: x.hy || x.y, n: `${x.fn[0]}. ${x.ln}`, d: x.pos, hof: x })); return { won, aw, num, hall };
}

// ---- the screen ----
function roomPage(w, h, port) {
  const r = trophies(), cols = Math.max(3, Math.floor((w - 1) / 11.2)), t = T(me()), wait = (L.hof || []).filter(x => x.my >= 3 && !x.rn).length;
  const shelf = (k, title, none, ghost, extra = []) => {
    const a = r[k], c = a.map((o, i) => `<button class="tr1 full" data-a="troph|${k}|${i}"><span>${trophy(o.art || o.k, o.t, o.c)}</span><b>${esc(awardOf(o.n).s)}</b><small>${esc(k === 'num' || k === 'hall' || o.k === 'phone' ? o.d : o.a || o.k === 'headset' ? o.d.split(' ').slice(1).join(' ') : o.c === 1 && o.pro ? '1 player' : o.d)}${k === 'num' ? '' : ', ' + o.y}</small></button>`).concat(extra);
    if (!c.length) c.push(`<div class="tr1 gh"><span>${trophy(ghost, t, ghost === 'shirt' ? '' : undefined)}</span></div><p class="trn" style="grid-column:span ${cols - 1}"><span>${none}</span></p>`); else while (c.length % cols) c.push('<div class="tr1"><span></span></div>');
    return `<h4>${title}${a.length ? ` <i>${a.length}</i>` : ''}</h4><div class="trs" style="grid-template-columns:repeat(${cols},minmax(0,1fr))">${c.join('')}</div>`;
  };
  return scroller('room', h, `<div class="room">${r.won.length + r.aw.length + r.hall.length ? `<div class="sumr">${[[r.won.filter(o => o.k === 'ring').length, 'ring'], [r.won.filter(o => o.k === 'flag').length, 'division title'], [r.aw.filter(o => o.k === 'man').length, 'player award'], [sum(r.aw.filter(o => o.k === 'shield' && !o.art), o => o.c), 'All-Pro pick'], [sum(r.aw.filter(o => o.k === 'star'), o => o.c), 'Pro Bowler pick'], [r.hall.length, 'Hall of Famer']].filter(x => x[0]).map(([n, w]) => `<span><b>${n}</b> ${w}${n === 1 ? '' : 's'}</span>`).join('')}</div>` : ''}${shelf('won', 'Rings and titles', 'Win the championship and your first ring goes here.', 'ring')}${shelf('aw', 'Awards', `MVPs, rookies of the year and All-Pros ${qbOnly() ? 'from your team' : 'you had on your team'} go here.`, 'man')}${shelf('hall', 'Your Hall of Famers', 'Players who spent three seasons or more with you and were voted in get a bust here.', 'bust')}${qbOnly() ? '' : shelf('num', 'Retired numbers', 'When a player spends three seasons or more with you and retires, you can hang up his number.', 'shirt', wait ? [`<button class="tr1 gh" data-a="sub|his|leg"><span>${trophy('shirt', t)}</span><b>${wait} to retire</b><small>See legends</small></button>`] : [])}</div>`);
}
function trophyCard(o) {
  const x = o.x, big = `<div class="trb">${trophy(o.art || o.k, o.t, o.c)}</div>`, end = `<div class="row end">${o.a && P(o.a.id) ? btn('p|' + o.a.id, 'See player') : ''}${btn('close', 'Close', 'go')}</div>`; if (o.k === 'bust') return plaque(o.hof.id); if (o.hof) return modal(`<h2>Number ${o.c} is retired</h2>${hofCard(o.hof)}<div style="height:1rem"></div>${end}`);
  const names = { ring: 'Champions', cup: 'Conference title', flag: 'Division title', headset: 'Coach of the year', phone: 'General manager of the year', shield: o.art ? 'All-Rookies' : 'All-Pros', star: 'Pro Bowlers', man: awardOf(o.n).n };
  const g = x.g, b = o.k === 'ring' ? (g ? line('Title game', `${g[0]}-${g[1]} over ${esc(T(g[2]).ab)}`) : '') + (x.top || []).map(p => `<p class="trp"><b>${p[1]} ${esc(p[0])}</b><small>${p[2]}</small></p>`).join('') : o.k === 'man' ? line(o.a.pos, esc(o.a.n)) : o.k === 'headset' ? line('Coach', esc(x.coy)) : o.k === 'phone' ? line('Winner', esc(o.d)) : o.pro ? o.pro.map(p => line(p[1], esc(p[0]))).join('') : o.k === 'star' ? line('Players picked', x.as) : '';
  modal(`<h2>${names[o.k]}, ${o.y}</h2><div class="trd1">${big}<div class="grow">${line('Team', esc(tname(o.t)))}${line('Record', x.r)}${b}</div></div>${end}`);
}
// The bar on the home screen after a season that added something.
const roomBar = () => { if (L.phase !== 'off' || L.stage !== 'review') return ''; const r = trophies(), a = [...r.won, ...r.aw].filter(o => o.y === L.year); return a.length ? `<button class="msg" data-a="room"><span class="tri">${trophy(a[0].art || a[0].k, a[0].t, a[0].c)}</span><span class="grow"><small>New in the trophy room</small>${a[0].k === 'ring' ? 'Your championship ring' : a.length > 1 ? `${a.length} new pieces` : esc(`${a[0].n}, ${a[0].d}`)}</span><u>Open</u></button>` : ''; };
Object.assign(ACT, { room() { UI.sub.his = 'room'; UI.pg.room = 0; UI.view = 'league'; UI.sub.lg = 'History'; closeModal(); render(); }, troph(k, i) { const o = trophies()[k][+i]; if (o) trophyCard(o); } });
