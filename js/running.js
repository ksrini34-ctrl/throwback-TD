// The running game: how each block goes, who pulls, what open field is worth, and the dive. Loads after field.js and adds to F.
// Most runs are decided at the line. A block can be won outright, held or lost at once, so some runs are stuffed and some split the defense.
const RUN = {
  read: .68, // how long the defense takes to see a handoff, against the old game; lower = less room
  win: .24, lose: .22, edge: .04, // chance a block is won or lost at once by even men, and what each rating point adds or takes away
  flat: .4, // share of the won blocks that put the defender on the ground
  crease: .36, // how often the linebackers and a safety guess the wrong gap, which opens a real hole
  past: 2.5, room: 4.2, // open field: this far past the line with nobody free in front inside this many yards
  gas: 1.08, chase: .97, arm: .27, // open field speed, how fast the defense closes in there, and the extra chance to run through one man there
  dive: 2.6, diveT: .3, // yards of a dive for a slow back, and how long he is in the air
};
Object.assign(F, {
  // Who pulls. Picked at the handoff: a double team that climbs, a guard pulling through the hole, or blockers leading around the end.
  scheme() {
    this.sch = ''; this.gap = 0; if (this.giveAt > .05 || this.jam > .5 || this.ret || this.ol.length < 5) return; this.crease(); const h = this.hole, s = Math.sign(h - MID) || 1, run = this.play.run || 'inside', [LT, LG, C, RG, RT] = this.ol, near = s > 0 ? [RG, RT] : [LG, LT], far = s > 0 ? LG : RG;
    const pull = (e, y, x = 1.9) => { e.job = { y: clamp(y, 1, W - 1), x: this.los - x }; };
    if (run === 'inside') this.sch = chance(.6) ? 'double' : 'trap'; else if (run === 'dive' || run === 'cutback') this.sch = chance(.7) ? 'double' : 'trap'; else if (run === 'counter') this.sch = 'power'; else if (run === 'tackle') this.sch = chance(.6) ? 'power' : 'double'; else this.sch = chance(.6) || (this.ws.y - MID) * s < 0 ? 'toss' : 'crack'; // in trips the slot man is on the far side
    if (this.sch === 'trap') pull(far, h + s * .9); else if (this.sch === 'power') pull(far, h, 1.6);
    else if (this.sch === 'toss') { pull(near[0], h, 1.5); pull(far, h - s * 1.2, 2.4); }
    else if (this.sch === 'crack') { pull(near[0], h + s * .6, 1.5); const m = this.def.filter(e => e.r === 'LB' || e.r === 'DL').sort((a, b) => (b.y - a.y) * s)[0]; if (m) this.ws.hit = m; }
    if (this.sch === 'double') { const d = this.def.filter(e => e.r === 'DL').sort((a, b) => Math.abs(a.y - h) - Math.abs(b.y - h))[0]; if (d) d.two = 1; }
  },
  // Sometimes the defense fits the run wrong: the men behind the line step to the wrong gap, and the hole goes all the way through.
  // Better run blocking makes it likelier, a loaded box and the goal line make it rarer.
  crease() {
    const D = this.def.filter(e => e.r === 'DL'), e = avg(this.ol.map(o => o.rb)) - avg(D.map(d => d.rn)); if (!chance(clamp(RUN.crease + e * .03 - (this.box ? .05 : 0) - IQ.fit * this.iq() - .08 * this.gl, .06, .42) * (1 - this.jam))) return; this.gap = 1;
    const lbs=this.def.filter(d=>d.r==='LB'&&!d.rush).sort((a,b)=>Math.abs(a.y-this.hole)-Math.abs(b.y-this.hole)),miss=lbs.slice(0,chance(.35)?2:1);
    // A single missed fit can create a crease; the other LBs remain responsible for pursuit.
    const db=this.def.filter(d=>d.r==='DB'&&!d.cb&&Math.abs(d.y-this.hole)<9&&d.x<this.los+12).sort((a,b)=>Math.abs(a.y-this.hole)-Math.abs(b.y-this.hole))[0];
    if(db&&chance(.35))miss.push(db);
    for(const d of miss){d.delay=0;d.bite=rnd(.30,.62);d.by=d.y+(Math.sign(d.y-this.hole)||1)*2.2;}
  },
  // A pulling lineman runs flat behind the line, then turns up and takes the first man he meets. True while he is on his way.
  pulling(e, dt) {
    if (e.hit) { if (e.hit.eng || e.hit.stun > 0 || this.t0 > 1.4) e.hit = null; else { this.go(e, e.hit.x, e.hit.y, dt, e.spd * .95, 22); return true; } }
    const j = e.job; if (!j) return false; if (this.t0 > 1.5 || Math.abs(e.y - j.y) < .8) { e.job = null; return false; }
    this.go(e, j.x, j.y, dt, e.spd + 1.7, 30); return true;
  },
  // How one run block goes, rolled when the two men meet. Returns the seconds it holds.
  runBlock(o, d, t) {
    d.drv = 0; if (!this.gave || this.ret) return t; const e = o.rb - d.rn + this.late + (d.two ? 1.8 : 0) + (o.r === 'OL' && this.t0 > .5 ? .5 : 0), r = Math.random(), far = 1 - this.jam, win = clamp(RUN.win + e * RUN.edge, .03, .42) * far, lose = clamp(RUN.lose - e * RUN.edge - .1 * this.gl, .05, .5) * far; // near the goal line the pile decides it (JAM in field.js)
    if (r < win) { if (chance(RUN.flat)) { d.eng = o.eng = null; d.blk = null; d.stun = 1.5; d.vx = 1.5; o.vx *= .4; this.dust(d, 7); return 0; } d.drv = 1.3; return Math.max(t, 3.2); }
    if (r > 1 - lose) { d.drv = -1.5; return rnd(.12, .4); } return t;
  },
  // Open field: past the line and nobody free in front of him nearby.
  inSpace(c) { return !!this.gave && !this.ret && c.x > this.los + RUN.past && !this.def.some(d => !d.eng && !(d.stun > 0) && !(d.bite > 0) && d.x > c.x - .5 && this.dist(d, c) < RUN.room); },
  // ---- the dive (c.dive = seconds left in the air, for the drawing): he leaves his feet for a yard or two more, and the play is over when he lands ----
  dive() {
    if (!this.canMove() || this.jukeT > 0) return; const c = this.carrier, pw = c.p.att.pow ? this.O.e(c.p, 'pow') : 4;
    this.hes = null; this.nextJ = 0; this.carry = 0; this.path = 0; this.hole = null; this.cutT = 0; this.moves++; const go = clamp(Math.max(c.vx, 0) / c.spd, .35, 1);
    c.dive = RUN.diveT; this.dv = { t: 0, yds: (RUN.dive + .5 * agi01(c.ag) + clamp((pw - 5) * .07, -.2, .35)) * go }; c.vy = 0; this.dust(c, 8); SND.play('dive'); buzz(15);
  },
  diving(e, dt) {
    const V = this.dv; V.t += dt; e.dive = Math.max(0, RUN.diveT - V.t); e.vx = V.yds / RUN.diveT; e.vy = 0; if (V.t < RUN.diveT) return; const d = this.def.filter(q => !q.eng && !(q.stun > 0) && this.dist(q, e) < 1.7).sort((a, b) => this.dist(a, e) - this.dist(b, e))[0];
    if (!d) SND.play('land'); this.dead('tackle', d); e.stun = 9; this.dust(e, 10);
  },
  // Hit in the air: he still falls forward for part of what was left.
  diveHit(d) { const c = this.carrier, V = this.dv, x = c.x; if (!this.hitAt) this.hitAt = x; c.x += V.yds * clamp(1 - V.t / RUN.diveT, 0, 1) * .8; this.dead(c.x >= 110 ? 'td' : 'tackle', d); c.fall = c.x; c.x = x; },
});
