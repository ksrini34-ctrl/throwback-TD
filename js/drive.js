// Their drive on screen: the field, what just happened, and the best man on each side. Everything else is one tap away under Stats.
Object.assign(Game, {
  // What the last snap looked like: a pass is an arc, a run is a straight line, and lost yards are red.
  playMark(p) {
    if (!p) return ''; const a = clamp(p.a, 0, 100), b = clamp(p.b, 0, 100), c = p.k === 'int' || p.k === 'fum' || p.k === 'inc' || b < a ? '#ff9a8a' : '#ffd23f', w = `fill="none" stroke="${c}" stroke-width="4" vector-effect="non-scaling-stroke"`;
    return `<svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">${p.k === 'inc' ? '' : p.k === 'pass' || p.k === 'int' ? `<path d="M${a} 50Q${(a + b) / 2} ${50 - Math.min(75, 20 + Math.abs(b - a) * 2)} ${b} 50" ${w}/>` : `<path d="M${a} 50L${b} 50" ${w}/>`}</svg>`;
  },
  // How long a play stays up: while the clock runs down, and then long enough to read it. Longer when a timeout would help.
  beat(l) { return ((this.ck?.ms || 0) * this.speed() + (this.canStop() ? 3000 : l?.big || /sacks|punts|field goal|stop|downs|misses/i.test(l?.x || '') ? 1800 : 1200)) / this.speed(); },
  // A timeout on defense is worth offering: late in a half, with time that ran off to get back.
  canStop() { const G = this.G; return !G.over && G.poss !== this.mine && (G.runoff > 1 || G.pend > 0) && (G.q === 2 || G.q > 3) && G.t < 150 && G.to[this.mine] > 0 && !v2OnlyOffense(); },
  // The half ends unless you stop the clock, so the drive waits for your answer.
  asking() { return !!this.G.pend && this.canStop(); },
  oppDraw() {
    const G = this.G, m = this.mine, o = T(m ? G.h : G.a), us = T(m ? G.a : G.h), theirs = G.poss !== m, live = theirs && !G.over, D = G.drive, st = p => G.box[p.id] || {}, l = this.lg.at(-1), kept = this.lg.length ? G.lp : null, y = theirs ? G.phase === 'pat' ? 100 : G.yl : 100 - G.yl; this.show(clamp(110 - y, 20, 110));
    const top = (a, k) => a.filter(p => !p.rand && k(st(p)) > 0).sort((x, y) => k(st(y)) - k(st(x)))[0], lu = G.tm[1 - m].lu, dl = G.tm[m].lu, best = top([...lu.QB, ...lu.RB, ...lu.WR, ...lu.TE], s => (s.py || 0) * .5 + (s.ry || 0) + (s.rcy || 0)), man = top([...dl.DL, ...dl.LB, ...dl.DB], s => (s.tk || 0) + (s.sk || 0) * 4 + (s.int || 0) * 5 + (s.pbu || 0) * 1.5);
    const row = (t, p) => p ? `<div><span>${t}: ${esc(nm(p))} <small>${spotOf(p)}</small></span><b>${dayLine(p.pos, st(p))}</b></div>` : '', x = l?.x || 'Your defense takes the field', good = /sacks|picked|fumbles|strips|punts|misses|downs|stop|No good|fails|breaks up|Safety/.test(x), bad = !good && (l?.big || /hits a|is good/.test(x)), third = live && G.phase !== 'pat' && G.dn > 2;
    this.panel(`<div class="drive full"><div class="row sp"><h3>${esc(teamLabel(o))} ${theirs ? (o.id > 31 ? 'have' : does(o, 'have')) + ' the ball' : 'drive over'}</h3><div class="row">${this.canStop() ? this.toBtn(1) : ''}${btn('livebox', 'Stats', 'sm')}${live ? btn('one', this.asking() ? 'Let it run' : 'Next play', 'sm') : ''}${this.asking() ? '' : btn('pause', this.paused ? live ? 'Resume' : 'Continue' : 'Pause', 'sm' + (this.paused ? ' go' : ''))}${live ? btn('skip', 'Skip', 'sm') : ''}</div></div>
      <p class="lastp ${good ? 'good' : bad ? 'bad' : ''}">${esc(x)}</p>
      <div class="fld"><span class="l" style="background:${o.c1}"></span><span class="r" style="background:${us.c1}"></span>${[10, 20, 30, 40, 50, 60, 70, 80, 90].map(v => `<s style="left:${v}%"><b>${v > 50 ? 100 - v : v}</b></s>`).join('')}${live && G.phase !== 'pat' ? `<u style="left:${G.yl}%"></u>${G.yl + G.tg < 99.9 ? `<em style="left:${G.yl + G.tg}%"></em>` : ''}` : ''}${this.playMark(kept)}<i style="left:${clamp(y, 0, 100)}%"></i></div>
      <p class="ds">${G.pend ? '<b class="flag">The clock is running out. Use a timeout?</b>' : live && G.phase !== 'pat' ? `${third ? '<b class="flag">' : ''}${['', '1st', '2nd', '3rd', '4th'][G.dn]} and ${100 - G.yl <= G.tg + .05 ? 'goal' : Math.max(1, Math.round(G.tg))}${third ? '</b>' : ''} at ${spot(G.yl)}. Drive: ${D.n} play${D.n === 1 ? '' : 's'}, ${Math.round(G.yl - D.y)} yards` : ''}</p>
      <p class="prev">${this.lg.slice(-3, -1).reverse().map(l => esc(l.x)).join(' · ')}</p>
      <div class="tdm">${row('Their best', best)}${row('Your best', man)}</div></div>`);
  },
  // The second half starts by itself. The count waits while a window is open or the page is hidden.
  auto(n) {
    clearTimeout(this.tm); const b = $('#panel [data-a=half] small'); if (!b || $('#game').hidden) return; const hold = !$('#modal').hidden || document.hidden; if (n <= 0 && !hold) return Game.act.half();
    b.textContent = `Starts in ${Math.max(1, n)}`; this.tm = setTimeout(() => this.auto(hold ? n : n - 1), 1000);
  },
});
