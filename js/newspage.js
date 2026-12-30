// How the news looks: the pictures, the front page, the sections and a story on its own page. What the stories say is in newsroom.js.

// ---- pictures, 192 by 108, drawn with the players, helmets and fans of the game ----
const NP_W = 192, NP_H = 108;
function npScene(g, s) {
  const r = HS.rnd((s.n || 1) * 13 + 5), A = T(s.a) || L.teams[0], B = T(s.b) || A, night = (s.n || 0) % 5 < 3, sk = s.sk ?? (s.n || 0) % 4, W = NP_W, H = NP_H, box = (c, x, y, w, h) => { g.fillStyle = c; g.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); };
  const field = (up = 0) => { const h = T(s.home ?? s.a) || A, o = h === A ? B : A; HS.sky(g, W, 24, night ? '#0a1130' : '#5aa9d6', night ? '#2f3a78' : '#cde9ef', night, r); HS.towers(g, [22, 170], 9, 18); HS.crowd(g, W, 22, 37, h, o, r, night, up); HS.wall(g, W, 58, h); HS.grass(g, W, 63, H - 63, night, 46, (s.n || 0) % 40); };
  const home = t => t === T(s.home ?? s.a), man = (t, sk1, f, x, y, z, left, st = 0) => HS.man(g, HS.kit(t, !home(t) || t === B && A === B), sk1, f, x, y, z, left, st), ball = (x, y, z = 2) => { box('#3d1c0c', x - 1, y, 5 * z + 2, 3 * z); box('#a5592c', x, y, 5 * z, 3 * z - 1); box('#ffffff', x + z, y + z - 1, 3 * z, 1); };
  const paper = t => { const c = [t.c1, lum(t.c2) > .12 ? t.c2 : '#f4f4f0']; for (let i = 0; i < 40; i++) { const x = r() * W, y = r() * H * (s.k === 'cup' ? 1 : .6); box([...c, '#ffd23f'][r() * 3 | 0], x, y, 2, r() < .5 ? 3 : 2); } };
  const rays = (t, x0 = W / 2, y0 = H * .62) => { const a = lum(t.c1) < .04 ? mix(t.c1, '#ffffff', .14) : t.c1, b = mix(a, lum(a) > .6 ? '#000000' : '#ffffff', .13); box(a, 0, 0, W, H); g.fillStyle = b; for (let i = 0; i < 12; i += 2) { const p = i / 12 * Math.PI * 2 + .16, q = (i + 1) / 12 * Math.PI * 2 + .16; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x0 + Math.cos(p) * 300, y0 + Math.sin(p) * 300); g.lineTo(x0 + Math.cos(q) * 300, y0 + Math.sin(q) * 300); g.fill(); } g.fillStyle = 'rgba(0,0,0,.13)'; for (let y = 0; y < H; y += 3) g.fillRect(0, y, W, 1); };
  const halves = () => { for (let y = 0; y < H; y++) { const x = W / 2 + (H / 2 - y) * .34; box(mix(A.c1, '#000000', (y % 6 < 3) * .07), 0, y, x, 1); box(mix(B.c1, '#ffffff', .04 + (y % 6 < 3) * .05), x, y, W - x, 1); box('#f4f4f0', x - 2, y, 4, 1); } };
  const step = (s.n || 0) % 8, other = (sk + 2) % 4;
  switch (s.k) {
    case 'run': field(); man(B, other, 'run', 136, 84, 2, 1, step + 3); man(B, 1, 'reach', 4, 106, 3, 0); man(A, sk, step % 2 ? 'stiff' : 'ball', 66, 105, 3, 0, step); break;
    case 'pass': field(); man(A, 2, 'block', 70, 92, 2); man(B, other, 'block', 96, 92, 2, 1); man(A, sk, 'aim', 10, 105, 3); for (let i = 0; i < 9; i++) box('rgba(255,255,255,.5)', 70 + i * 9, 34 - Math.sin(i / 8 * 2) * 14, 4, 1); ball(152, 18); break;
    case 'sack': field(1); man(B, other, 'down', 18, 105, 3); man(A, sk, 'flex', 108, 104, 3, 1); break;
    case 'pick': field(1); man(B, other, 'reach', 6, 104, 3); man(A, sk, 'ball', 92, 105, 3, 0, step); break;
    case 'kick': field(); box('#ffd23f', 150, 6, 3, 40); box('#ffd23f', 182, 6, 3, 40); box('#ffd23f', 150, 43, 35, 3); box('#ffd23f', 166, 43, 3, 27); man(A, sk, 'kick', 40, 105, 3); ball(118, 22); break;
    case 'joy': field(1); paper(A); man(A, (sk + 1) % 4, 'cheer', 6, 98, 2); man(A, other, 'dance', 142, 98, 2, 1); man(A, sk, 'cheer', 66, 106, 3); break;
    case 'rout': field(1); man(B, other, 'sad', 18, 102, 3); man(A, sk, step % 2 ? 'dance' : 'flex', 104, 105, 3, 0, 1); break;
    case 'sad': field(); man(A, sk, 'sad', 34, 105, 3); man(A, other, 'kneel', 104, 104, 3, 1); break;
    case 'hurt': { field(); man(A, sk, 'down', 60, 104, 3); const c = [0, 1].map(l => crewSprite('coach', (s.n + l * 2) % 4, '#f4f4f0', l)); g.drawImage(c[0], 16, 50, 40, 48); g.drawImage(c[1], 136, 50, 40, 48); break; }
    case 'duel': halves(); HS.hat(g, A, 14, 30, 4); HS.hat(g, B, W - 78, 30, 4, 1); break;
    case 'trade': { halves(); HS.hat(g, A, 8, 8, 2); HS.hat(g, B, W - 40, 8, 2, 1); const arrow = (y, d) => { box('#0c1816', W / 2 - 17, y - 3, 34, 9); box('#ffd23f', W / 2 - 14, y, 28, 3); for (let i = 0; i < 5; i++) box('#ffd23f', W / 2 + d * (14 - i) - (d < 0 ? 0 : 1), y + 1 - i, 2, 1 + i * 2); }; arrow(38, 1); arrow(56, -1); break; }
    case 'one': rays(A); HS.hat(g, A, 48, 20, 6); if (s.up) for (let i = 0; i < 4; i++) box('#ffd23f', 160 + i * 7, 92 - i * 9, 5, 8 + i * 9); break;
    case 'press': { box(mix(A.c1, '#0b1330', .55), 0, 0, W, H); for (let y = 0; y < 5; y++) for (let x = 0; x < 7; x++) if (!((x + y) % 2)) HS.hat(g, A, 6 + x * 28, 4 + y * 19, 1); box('#4b3524', 0, 88, W, 20); box('#6b4c33', 0, 88, W, 3); for (const x of [78, 94, 110]) { box('#c9d1dc', x, 78, 2, 11); box('#20242a', x - 2, 71, 6, 8); box('#5b6a86', x - 1, 72, 4, 2); } break; }
    case 'talk': { rays(A); box('#20242a', 78, 18, 36, 46); box('#2f3640', 80, 20, 32, 42); for (let y = 24; y < 58; y += 5) box('#5b6a86', 84, y, 24, 2); box('#c9d1dc', 72, 50, 3, 20); box('#c9d1dc', 117, 50, 3, 20); box('#c9d1dc', 72, 70, 48, 3); box('#c9d1dc', 94, 73, 4, 18); box('#c9d1dc', 80, 91, 32, 4); for (const d of [-1, 1]) for (let i = 1; i < 4; i++) box('#ffd23f', W / 2 + d * (24 + i * 12), 41 - i * 7, 3, i * 14); break; }
    case 'cup': rays(A); paper(A); break;
    default: rays(A);
  }
}
function npPic(s, big) {
  const a = s.art || { k: 'talk', a: 0 }, id = JSON.stringify([a, L.college ? 1 : 0, T(a.a)?.c1, T(a.a)?.c2, T(a.b)?.c1]); let src = NW.pics.get(id);
  if (src === undefined) { try { const c = document.createElement('canvas'); c.width = NP_W; c.height = NP_H; const g = c.getContext('2d'); g.imageSmoothingEnabled = false; npScene(g, a); src = c.toDataURL(); } catch (e) { console.error(e); src = ''; } if (NW.pics.size > 90) NW.pics.delete(NW.pics.keys().next().value); NW.pics.set(id, src); }
  const over = [], p = P(a.p), q = P(a.q), t = T(a.a), G = s.g;
  if (a.k === 'man' && p) over.push(`<span class="npface npmid">${face(p)}</span>`); if (a.k === 'trade') { if (p) over.push(`<span class="npface npl">${face(p)}</span>`); if (q) over.push(`<span class="npface npr">${face(q)}</span>`); }
  if (a.k === 'press' && a.c && t?.coach) over.push(`<span class="npface npmid">${coachFace(t.coach, t)}</span>`); if (a.k === 'cup' || a.cup) over.push(`<span class="npcup">${trophy('cup', t)}</span>`);
  if (G) over.push(`<span class="npscore">${[[G.a, G.y, G.x], [G.h, G.x, G.y]].map(([i, x, y]) => `<i class="${x > y ? 'npwon' : ''}" style="--tc:${T(i).c1};--ti:${inkOn(T(i).c1)}">${esc(T(i).ab)}<b>${x}</b></i>`).join('')}</span>`);
  return `<span class="nppic ${big ? 'npbig' : ''}" aria-hidden="true">${src ? `<img class="npbg" src="${src}" alt="">` : ''}${over.join('')}</span>`;
}

// ---- small parts ----
const npWhen = (s, N) => s.e === 0 && s.y === L.year - 1 ? 'Offseason' : s.w || N.label(s.e), npKick = (s, N) => `<small class="npkick"><b>${NW.cats[s.c]}</b><span>${esc(npWhen(s, N))}</span></small>`, npGo = s => `data-a="nw|read|${s.id}"`;
const npCut = (x, n) => x.length > n ? x.slice(0, x.lastIndexOf(' ', n)).replace(/[,.:;]$/, '') + '…' : x, npDek = s => s.p[0] && s.p[0].replace(/\.$/, '') !== s.h ? s.p[0] : s.p[1] || '';
const npHot = s => !L.online && s.t.includes(me()) ? 'npown' : '';
const npCard = (s, N, cl = '') => `<button class="plain npcard ${cl} ${npHot(s)}" ${npGo(s)}>${npPic(s)}<span class="npcopy">${npKick(s, N)}<strong>${esc(s.h)}</strong>${cl ? '' : `<em>${esc(npCut(npDek(s), 120))}</em>`}</span></button>`;
const npRow = (s, N, when) => `<li><button class="plain nprow ${npHot(s)}" ${npGo(s)}>${s.t[0] >= 0 && T(s.t[0]) ? helmet(T(s.t[0]), 30) : '<i></i>'}<span><strong>${esc(s.h)}</strong><small>${NW.cats[s.c]}${when ? `, ${esc(npWhen(s, N))}` : ''}</small></span></button></li>`;
const npHead = t => `<h3 class="nphead">${t}</h3>`, npWho = (p, cl, body) => L.college ? `<div class="${cl}">${body}</div>` : `<button class="plain ${cl}" data-a="p|${p.id}">${body}</button>`;
const npMan = (p, l) => npWho(p, 'npman', `${face(p)}<span><b>${esc(full(p))}</b><small>${spotOf(p)}${p.tid >= 0 ? `, ${esc(nwName(T(p.tid)))}` : ''}</small><em>${esc(l)}</em></span>`);

function npTicker(d, N) { // the scores of the week, each opens its story
  if (!d) return ''; let a = [...d.g]; if (L.college) a = a.map(g => [g, Math.min(N.rank.indexOf(g.h), N.rank.indexOf(g.a)) - (g.h === me() || g.a === me() ? 999 : 0)]).sort((x, y) => x[1] - y[1]).slice(0, 26).map(x => x[0]); else if (!L.online) a.sort((x, y) => (y.h === me() || y.a === me()) - (x.h === me() || x.a === me()));
  return `<div class="nptick" role="group" aria-label="Scores, ${esc(d.w)}" tabindex="0">${a.map(g => `<button class="plain ${!L.online && (g.h === me() || g.a === me()) ? 'npown' : ''}" data-a="nw|read|${g.id}">${[[g.a, g.y, g.x], [g.h, g.x, g.y]].map(([i, x, y]) => `<span class="${x > y ? 'npwon' : ''}">${helmet(T(i), 20)}${esc(T(i).ab)}<b>${x}</b></span>`).join('')}</button>`).join('')}</div>`;
}
function npOut(N) { // who is out right now
  const a = Object.values(L.pl).filter(p => p.tid >= 0 && p.inj && !p.inj.play && p.inj.w > 0 && (raw(p) >= 3.6 || !L.online && inMe(p))).sort((x, y) => (!L.online && inMe(y)) - (!L.online && inMe(x)) || raw(y) - raw(x)).slice(0, 16);
  return `${npHead('Out right now')}${a.length ? `<div class="npmen">${a.map(p => npMan(p, `${p.inj.n[0].toUpperCase() + p.inj.n.slice(1)}, ${plural(p.inj.w, 'more week')}`)).join('')}</div>` : '<p class="npnone">No big names are hurt.</p>'}`;
}
function npTop(U, N, e) {
  const i = N.eds.indexOf(e), name = N.label(e), week = !U.sec || U.sec === 'games', teams = [...L.teams].sort((a, b) => nwName(a) < nwName(b) ? -1 : 1), turn = (d, t) => `<button class="npturn" data-a="nw|ed|${N.eds[i + d]}" aria-label="${t}" ${N.eds[i + d] === undefined ? 'disabled' : ''}>${d < 0 ? '◀' : '▶'}</button>`, on = U.team != null;
  const lab = L.college ? 'College Football News' : 'Football News'; return `<header class="npmast"><div><h2>${lab}</h2><p>${on ? `Everything about ${esc(nwThe(T(U.team)))}, ${L.year}` : week ? `${esc(name)}, ${L.year}` : `The ${L.year} season`}</p></div><div class="nptools">${week && !on && N.eds.length > 1 ? `<span class="npweek">${turn(-1, 'Earlier')}<b>${esc(name)}</b>${turn(1, 'Later')}</span>` : ''}<select id="npteam" aria-label="News about one team"><option value="">All teams</option>${teams.map(t => `<option value="${t.id}" ${U.team === t.id ? 'selected' : ''}>${esc(L.college ? t.city : tname(t.id))}</option>`).join('')}</select></div></header>
<nav class="npsecs" aria-label="Sections">${[['', 'Front page'], ...(L.online ? [] : [['mine', 'My team']]), ...NW.secs().filter(([k]) => !L.college || k === 'games' || U.sec === k || N.wire.some(s => s.c === k) || N.day(e).some(s => s.c === k))].map(([k, n]) => `<button class="plain ${!on && U.sec === k || on && k === 'mine' && U.team === me() && !L.online ? 'npon' : ''}" data-a="nw|sec|${k}">${n}</button>`).join('')}</nav>`;
}
const npMore = (a, U, n, draw) => a.slice(0, n).map(draw).join('') + (a.length > n ? `<li class="npmore"><button class="v2btn" data-a="nw|more|1">Show more</button></li>` : '');

// ---- the pages ----
function npFront(U, N, e) {
  const all = N.day(e), d = N.days.find(d => d.e === e), pick = nwFront(all, 13), [lead, ...rest] = pick; if (!lead) return `${npTicker(d, N)}<p class="npnone">The first stories come in after the first games.</p>`;
  if (!L.online) { const own = all.find(s => s.t.includes(me()) && (s.c === 'games')); if (own && !pick.slice(0, 5).includes(own)) { const i = rest.indexOf(own); if (i >= 0) rest.splice(i, 1); rest.splice(3, 0, own); } } // your own game is always near the top
  const side = rest.slice(0, 5), cards = rest.slice(5, 11), used = new Set([lead, ...side, ...cards]), wire = all.filter(s => !used.has(s)), prev = N.eds[N.eds.indexOf(e) - 1], old = cards.length < 3 && prev !== undefined ? nwFront(N.day(prev), 6).filter(s => !used.has(s)) : [], n = 12 + 14 * (U.more || 0);
  return `${npTicker(d, N)}<div class="nplead"><button class="plain npmain ${npHot(lead)}" ${npGo(lead)}>${npPic(lead, 1)}<span class="npcopy">${npKick(lead, N)}<strong>${esc(lead.h)}</strong><em>${esc(npCut(npDek(lead), 230))}</em></span></button><div class="npside">${side.map(s => npCard(s, N, 'npthin')).join('')}</div></div>${cards.length ? `<div class="npcards">${cards.map(s => npCard(s, N)).join('')}</div>` : ''}${wire.length ? `${npHead('More news')}<ul class="nplist">${npMore(wire, U, n, s => npRow(s, N, s.e !== e))}</ul>` : ''}${old.length ? `${npHead(`From ${esc(/^(Week|Pre|Off)/.test(N.label(prev)) ? N.label(prev) : 'the ' + N.label(prev)[0].toLowerCase() + N.label(prev).slice(1))}`)}<div class="npcards">${old.map(s => npCard(s, N)).join('')}</div>` : ''}`;
}
function npSection(U, N, e) {
  const mine = U.team ?? (U.sec === 'mine' ? me() : null), games = U.sec === 'games' && mine == null, a = mine != null ? nwOf(mine, N) : games ? N.day(e).filter(s => s.c === 'games') : [...N.wire.filter(s => s.c === U.sec), ...N.eds.flatMap(x => N.day(x).filter(s => s.c === U.sec && !N.wire.includes(s)))].sort((x, y) => y.e - x.e || y.s - x.s);
  const top = mine != null ? npTeam(mine, N) : U.sec === 'inj' ? npOut(N) : games ? npTicker(N.days.find(d => d.e === e), N) : ''; if (!a.length) return top + '<p class="npnone">Nothing here yet. It fills up as the season goes on.</p>';
  const big = a.slice(0, 6), rest = a.slice(6), n = 16 + 20 * (U.more || 0), groups = []; for (const s of rest.slice(0, n)) { const w = npWhen(s, N); groups.at(-1)?.w === w ? groups.at(-1).a.push(s) : groups.push({ w, a: [s] }); }
  return `${top}${U.sec === 'inj' ? npHead('Injury news') : ''}<div class="npcards">${big.map(s => npCard(s, N)).join('')}</div>${groups.map(g => `${npHead(esc(g.w))}<ul class="nplist">${g.a.map(s => npRow(s, N)).join('')}</ul>`).join('')}${rest.length > n ? '<div class="npmore"><button class="v2btn" data-a="nw|more|1">Show more</button></div>' : ''}`;
}
function npTeam(id, N) { // the band on top of a team's own page
  const t = T(id), r = N.st[id], g = N.days.flatMap(d => d.g).filter(g => g.h === id || g.a === id), nx = nwNext(id), last = g.slice(-6).map(g => { const h = g.h === id, x = h ? g.x : g.y, y = h ? g.y : g.x; return `<button class="plain" data-a="nw|read|${g.id}" title="${esc(g.w)}"><i class="${x > y ? 'good' : x < y ? 'badc' : ''}">${x > y ? 'W' : x < y ? 'L' : 'T'}</i>${h ? 'vs' : 'at'} ${esc(T(h ? g.a : g.h).ab)} ${x}-${y}</button>`; }).join('');
  return `<div class="npteam" style="--tc:${t.c1}">${helmet(t, 92)}<div><h3>${esc(L.college ? t.city + ' ' + t.name : tname(id))}</h3><p>${nwRec(r)}${L.college ? `, No. ${N.rank.indexOf(id) + 1}` : ''}${Math.abs(r.s) > 1 ? `, ${r.s > 0 ? 'won' : 'lost'} ${Math.abs(r.s)} in a row` : ''}${nx ? `. Next: ${nx.h === id ? 'vs' : 'at'} ${esc(nwName(T(nx.h === id ? nx.a : nx.h)))}` : ''}</p>${last ? `<div class="nplast">${last}</div>` : ''}</div></div>`;
}
function npStory(s, U, N) {
  const by = s.c === 'games' || s.id[0] !== 'n' ? PRESS[nwHash(s.id) % PRESS.length] : null, G = s.g, box = G ? nwBox(G, N) : [], men = G ? [G.a, G.h].map(t => [t, box.filter(x => x.t === t && Math.max(x.q.off, x.q.def) > 3).sort((x, y) => Math.max(y.q.off, y.q.def * 1.1) - Math.max(x.q.off, x.q.def * 1.1)).slice(0, 5)]) : [];
  const who = P(s.who), now = who && who.tid >= -1 && !s.rows && !G ? npMan(who, [who.st?.gp ? `${L.year}: ${seasonLine(who)}` : `Age ${who.age}`, who.inj?.w > 0 ? `Out ${plural(who.inj.w, 'more week')}` : ''].filter(Boolean).join('. ')) : '', teams = s.t.slice(0, 3).map(i => T(i)).filter(Boolean);
  const asset = z => `<li>${z.pick ? '<i class="nppick">Pick</i>' : z.p ? face(z.p) : '<i></i>'}<span><b>${esc(z.pick ? z.n[0].toUpperCase() + z.n.slice(1) : z.n)}</b>${z.pick ? '' : `<small>${z.pos}${z.o ? `, ${z.o} overall` : ''}</small>`}</span></li>`;
  const near = [...(s.t.length ? nwOf(s.t[0], N) : []), ...N.day(N.eds.includes(s.e) ? s.e : N.last)].filter((x, i, a) => x.id !== s.id && a.indexOf(x) === i).sort((x, y) => Math.abs(x.e - s.e) - Math.abs(y.e - s.e) || y.s - x.s).slice(0, 4);
  const more = G && !L.college && !G.po && L.polish?.boxes?.[G.key + ':' + G.i] ? ['polscore|' + G.key + '|' + G.i, 'Full box score'] : G && L.college && L.preview270?.collegeBoxes?.[(G.po ? '' : 'w') + G.key + ':' + G.i] ? ['c302collegeBox|' + (G.po ? '' : 'w') + G.key + '|' + G.i, 'Full box score'] : s.go;
  return `<article class="npread"><div class="npback"><button class="v2btn" data-a="nw|back">Back to the news</button></div>${npKick(s, N)}<h2>${esc(s.h)}</h2>${by ? `<p class="npby">By ${by.fn} ${by.ln}</p>` : ''}${npPic(s, 1)}<div class="nptext">${(s.p.length ? s.p : [s.h + '.']).map(x => `<p>${esc(x)}</p>`).join('')}
${s.deal ? `<div class="npdeal">${s.deal.map(([t, l]) => `<div style="--tc:${T(t).c1}"><h3>${helmet(T(t), 34)}${esc(nwName(T(t)))} ${nwDo(T(t), 'get')}</h3><ul>${l.map(asset).join('') || '<li><i></i><span><b>Nothing</b></span></li>'}</ul></div>`).join('')}</div>` : ''}
${men.some(m => m[1].length) ? `<div class="npbox">${men.map(([t, l]) => `<div><h3>${helmet(T(t), 28)}${esc(nwName(T(t)))}</h3>${l.map(x => npMan(x.p, x.l)).join('') || '<p class="npnone">No numbers kept.</p>'}</div>`).join('')}</div>` : ''}
${s.rows ? `<div class="npmen">${s.rows.map(([p, l]) => npMan(p, l)).join('')}</div>` : ''}${now ? `${npHead(who.tid >= 0 ? 'Where he is today' : 'Without a team today')}<div class="npmen">${now}</div>` : ''}
<div class="npacts">${more ? `<button class="v2btn" data-a="${more[0]}">${more[1]}</button>` : ''}${teams.map(t => `<button class="v2btn" data-a="nw|team|${t.id}">More about ${esc(nwThe(t))}</button>`).join('')}</div></div>${near.length ? `${npHead('Read next')}<div class="npcards npfour">${near.map(x => npCard(x, N, 'npsmall')).join('')}</div>` : ''}</article>`;
}
function nwPage() {
  const U = NW.ui(), N = nwAll(), e = N.eds.includes(U.ed) ? U.ed : N.last, s = nwFind(U.id, N); if (U.id && !s) U.id = null;
  return `<section class="nw">${s ? npStory(s, U, N) : npTop(U, N, e) + (U.team != null || U.sec ? npSection(U, N, e) : npFront(U, N, e))}</section>`;
}
// The three stories on the franchise home page.
function nwHome() { try { const N = nwAll(); return nwFront(N.day(N.last), 3).map(s => `<button class="plain npmini" data-a="nw|open|${s.id}">${npPic(s)}<span><strong>${esc(s.h)}</strong><small>${NW.cats[s.c]}</small></span></button>`).join('') + '<button class="v2btn npall" data-a="nw|open">All news</button>'; } catch (e) { console.error(e); return ''; } }

// ---- buttons ----
const npSpots = () => [...document.querySelectorAll('.v2body,#sheet,#app,#mc>main')];
function npDraw(at) { slDraw(); if (at === undefined) return; for (const [i, b] of npSpots().entries()) b.scrollTop = at?.[i] || 0; window.scrollTo?.(0, at?.w || 0); }
ACT.nw = (k, v) => {
  if (!L) return; const U = NW.ui(), keep = () => { if (!U.id) U.at0 = Object.assign(npSpots().map(b => b.scrollTop), { w: window.scrollY }); };
  if (k === 'open') { U.id = v || null; U.sec = ''; U.team = null; U.ed = undefined; U.more = 0; U.at0 = null; if (L.college) return ACT.c302collegeLeague('news'); if (L.online) { ACT.oltab('league'); return ACT.ollg('polleague', 'news'); } UI.polLeague = 'news'; screen(polLeagueScreen); return; }
  if (k === 'read') { keep(); U.id = v; return npDraw(null); }
  if (k === 'back') { U.id = null; return npDraw(U.at0 || null); }
  if (k === 'sec') { Object.assign(U, { sec: v || '', team: null, id: null, more: 0 }); return npDraw(null); }
  if (k === 'team') { Object.assign(U, { team: v === '' || v == null ? null : +v, id: null, more: 0 }); return npDraw(null); }
  if (k === 'ed') { Object.assign(U, { ed: +v, id: null, more: 0 }); if (+v === nwAll().last) U.ed = undefined; return npDraw(null); }
  if (k === 'more') { keep(); U.more = (U.more || 0) + 1; return npDraw(U.at0); }
};
document.addEventListener('change', e => { if (e.target?.id === 'npteam') ACT.nw('team', e.target.value); });
ACT.news = () => ACT.nw('open');
// Escape and the back button leave a story first, then the page.
const npOpen = () => L && UI.nwr?.id ? [...document.querySelectorAll('.npread .npback button')].find(b => b.offsetParent) : null;
{ const old = pvBackButton; pvBackButton = () => npOpen() || old(); }
{ const old = Menus.back; Menus.back = function () { const b = requiredOpen() || POL.batch ? null : npOpen(); if (b) { b.click(); return true; } return old.call(this); }; }
{ const old = c302LeagueMenu; c302LeagueMenu = function (...a) { const h = old(...a); return L ? h.replace('<div class="c302-menu-grid">', '<div class="c302-menu-grid"><button class="c302-menu" data-a="nw|open"><strong>News</strong><small>Front page, trades, injuries and your team, week by week</small></button>') : h; }; }
if (L) render();
