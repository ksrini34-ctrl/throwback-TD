// Fast read-only trade searches and the target-player package builder (3.21).
// These memo tables are scoped to a single synchronous search, never a save or a roster mutation.
let tradeWorthMemo = null;
function withTradeSearch(f) {
  if (tradeRosterMemo) return withPicksPriced(f);
  tradeRosterMemo = new Map();
  if (L.college) for (const t of L.teams) tradeRosterMemo.set(t.id, (t.ids || []).map(P).filter(Boolean));
  else for (const p of Object.values(L.pl)) { if (!tradeRosterMemo.has(p.tid)) tradeRosterMemo.set(p.tid, []); tradeRosterMemo.get(p.tid).push(p); }
  tradeRawMemo = new Map(); tradeWorthMemo = new Map();
  try { return withPicksPriced(f); } finally { tradeRosterMemo = tradeRawMemo = tradeWorthMemo = null; }
}
{ const old = playerValue; playerValue = function(p) { if (!tradeWorthMemo) return old(p); if (!tradeWorthMemo.has(p)) tradeWorthMemo.set(p, old(p)); return tradeWorthMemo.get(p); }; }
{ const old = findOffers; findOffers = function(mine, pos = 'All') { return withTradeSearch(() => old(mine, pos)); }; }
{ const old = targetsAt; targetsAt = function(pos) { return withTradeSearch(() => old(pos)); }; }
{ const old = waysToYes; waysToYes = function(...a) { return withTradeSearch(() => old(...a)); }; }
{ const old = offersNow; offersNow = function(...a) { return withTradeSearch(() => old(...a)); }; }
{ const old = foFinder; foFinder = function(...a) { return withTradeSearch(() => old(...a)); }; }
const targetViewer321 = f => OL.open() ? olAs(OL.tid, f) : f();
const targetDeal321 = () => OL.open() ? otDeal(olDeal()) : UI.tr;
const targetProblem321 = (tid, mine, theirs) => (OL.open() ? olProblem(OL.tid,tid,mine,theirs) : '') || tradeProblem(tid,mine,theirs);


// Generate diverse packages, rank candidates cheaply, and run the real trade evaluator
// and every legality check on finalists. No package is presented as accepted unless
// the exact evaluator says so. Bounded beam search avoids enumerating millions of sets.
function targetPackages(tid, theirs, fixed = [], mode = 'all', excluded = []) {
  return withTradeSearch(() => {
    const invalid = badAssets(tid, fixed, theirs);
    if (!theirs.length || invalid || tradeClosed()) return { offers: [], close: null, why: invalid || (tradeClosed() ? tfShut : 'Select an asset to acquire.'), checked: 0 };
    if (theirs.map(asset).some(noTrade)) return { offers: [], close: null, why: noTradeSay(theirs.map(asset).find(noTrade)), checked: 0 };
    const locked = new Set(fixed), skip = new Set(excluded), ctx = dealCtx(fixed, theirs);
    const all = tradeIds(me()).map(asset).filter(a => a && !a.nflExtra && !a.ret && (isPick(a) || !justSigned(a)) && !skip.has(a.id));
    if (fixed.some(id => !all.some(a => a.id === id))) return { offers: [], close: null, why: 'A selected asset cannot be traded. Remove it and try again.', checked: 0 };
    const price = a => Math.max(0, isPick(a) ? pickValue(a) : playerValue(a)), goal = tradeEval(tid, fixed, theirs), big = Math.max(0, ...theirs.map(id => valueTo(asset(id), tid, true, ctx)));
    const need = Math.max(1, realTrade() ? tlRead(tid, fixed, theirs).need : goal.give * DIFF[L.gd].trade), candidates = all.filter(a => !locked.has(a.id) && (mode === 'all' || (mode === 'picks' ? isPick(a) : !isPick(a)))).map(a => ({ a, id: a.id, cost: price(a), sal: a.con?.sal||0, v: valueTo(a, tid, false, ctx) })).filter(x => x.v > .25);
    candidates.sort((a, b) => b.v - a.v || a.cost - b.cost);
    const baseCost = sum(fixed, id => price(asset(id))), baseV = goal.get, seen = new Set(), accepted = [], near = [];
    let checked = 0; const blocked = new Map();
    const score = x => x.cost + x.ids.length * .7, key = ids => ids.map(String).sort().join('|');
    function examine(s) {
      const ids = [...fixed, ...s.ids], k = key(ids); if (!ids.length || seen.has(k)) return; seen.add(k);
      const ev = tradeEval(tid, ids, theirs); checked++;
      // Do not run expensive roster checks for distant offers; retain best legal near miss.
      if (ev.ratio < .35 || !Number.isFinite(ev.ratio)) return;
      const bad = targetProblem321(tid, ids, theirs);
      if (bad) { if(ev.ratio >= .90) blocked.set(bad,(blocked.get(bad)||0)+1); return; }
      const picks = ids.filter(id => isPick(asset(id))).length, men = ids.length - picks, item = { mine: ids, theirs: [...theirs], tid, ratio: ev.ratio, get: ev.get, give: ev.give, cost: baseCost + s.cost, picks, men, room: roomAfter(me(), ids, theirs), extra: s.ids.length };
      (ev.ratio >= 1 ? accepted : near).push(item);
    }
    examine({ids: [], cost: 0});
    // A second/third pass favors distinct types of deal; in all mode no player or pick is forced.
    const types = mode === 'all' ? ['mixed', 'picks', 'players'] : [mode];
    for (const type of types) {
      const pool = candidates.filter(x => type === 'mixed' || (type === 'picks' ? isPick(x.a) : !isPick(x.a)));
      if (!pool.length) continue;
      let beam = [{ ids: [], cost: 0, sal: 0, v: 0, end: -1 }];
      for (let d = 1; d <= Math.max(0, 6 - fixed.length); d++) {
        const next = [];
        for (const b of beam) for (let i = b.end + 1; i < pool.length; i++) {
          const x = pool[i], v = b.v + x.v * (b.ids.length ? pkCut(x.a, x.v, big) : 1);
          next.push({ ids: [...b.ids, x.id], cost: b.cost + x.cost, sal: b.sal + x.sal, v, end: i });
        }
        if (!next.length) break;
        const target = Math.max(0, need - baseV), rank = x => Math.abs(x.v - target) + (x.v >= target ? .10 * x.cost : .04 * x.cost);
        next.sort((a,b) => rank(a)-rank(b) || a.cost-b.cost);
        // Evaluate singles exhaustively and the best approximate multi-asset deals.
        const high = [...next].sort((a,b)=>Math.abs(a.v-target*1.24)-Math.abs(b.v-target*1.24)||a.cost-b.cost);
        const cap = [...next].sort((a,b)=>(rank(a)-a.sal*.12)-(rank(b)-b.sal*.12));
        const shortlist = d === 1 ? next : [...new Map([...next.slice(0,48),...high.slice(0,24),...cap.slice(0,16)].map(x=>[key(x.ids),x])).values()];
        for (const x of shortlist) examine(x);
        // Retain partial offers with room for another piece, plus near-target cases;
        // this is what allows both stars-for-picks and multi-player packages.
        const partial = next.filter(x=>x.v < target * 1.28 + 4);
        beam = [...new Map([...partial.slice(0, 36), ...next.slice(0, 12), ...high.slice(0, 12), ...cap.slice(0, 10)].map(x=>[key(x.ids),x])).values()];
        if (!beam.length) break;
      }
    }
    const rank = (a,b) => score({cost:a.cost,ids:a.mine})-score({cost:b.cost,ids:b.mine}) || a.ratio-b.ratio;
    accepted.sort(rank); near.sort((a,b)=>b.ratio-a.ratio || rank(a,b));
    const result = [], add = (x,label) => { if (!x || result.some(y=>key(y.mine)===key(x.mine))) return;result.push({...x,label}); };
    add(accepted[0],'Lowest cost found');
    add(accepted.filter(x=>!x.men)[0],'Picks only');
    add(accepted.filter(x=>!x.picks)[0],'Players only');
    add(accepted.filter(x=>x.picks&&x.men)[0],'Players + picks');
    add([...accepted].sort((a,b)=>a.mine.length-b.mine.length||rank(a,b))[0],'Fewest assets');
    for (const a of accepted) { if(result.length>=8) break; if(a.cost <= (accepted[0]?.cost||0)*1.4+12) add(a,'Alternative'); }
    return { offers: result, close: near[0] || null, checked, why: !result.length ? ('No acceptable legal package found in this search.' + (blocked.size ? ' Common obstacle: ' + [...blocked].sort((a,b)=>b[1]-a[1])[0][0] : ' Try allowing other assets or reducing the target package.')) : '' };
  });
}

// ---- Target player browser ----
const TP321 = { q:'', pos:'All', team:'All', sort:'rating', mode:'all', keep:true, excluded:[], protectOpen:false, state:null };
function targetRows321() {
  return targetViewer321(() => withTradeSearch(() => {
    const q=TP321.q.trim().toLowerCase(), items=Object.values(L.pl).filter(p=>p.tid>=0&&p.tid!==me()&&!p.nflExtra&&(!L.jobs?.includes(p.tid))&&(TP321.pos==='All'||p.pos===TP321.pos)&&(TP321.team==='All'||p.tid===+TP321.team)&&(!q||q.split(/\s+/).every(k=>(full(p)+' '+tname(p.tid)+' '+T(p.tid).ab+' '+p.pos).toLowerCase().includes(k))));
    items.sort(TP321.sort==='value'?(a,b)=>playerValue(b)-playerValue(a):TP321.sort==='cheap'?(a,b)=>playerValue(a)-playerValue(b)||raw(b)-raw(a):(a,b)=>raw(b)-raw(a));
    return '<p class="targetcount">'+items.length+' players · showing '+Math.min(50,items.length)+'</p>'+ (items.length?foList(items.slice(0,50).map(p=>foRow(p,{a:'target321|'+p.id,note:esc(tname(p.tid))+' · Age '+p.age,tag:noTrade(p)?'Unavailable':OL.open()&&OL.who(p.tid)?'Human-managed':p.blk?'On block':'',tagc:noTrade(p)?'fored':'',sub:playerValue(p).toFixed(1)+' pts'}))):foNone('No matching players.'));
  }));
}
function targetBrowser321() {
  const select=(key,arr,value,label)=>'<select data-c="'+key+'" aria-label="'+label+'">'+arr.map(([v,n])=>'<option value="'+v+'" '+(String(v)===String(value)?'selected':'')+'>'+esc(n)+'</option>').join('')+'</select>';
  return (OL.open()?otPage:foPage)({...(OL.open()?{}:{tab:'t'}),sec:'help',key:'target321',t:'Find a player',sub:'Choose a target to see packages the other team would accept.',tools:'<div class="targetfilters"><input id="target321q" type="search" aria-label="Search player or team" placeholder="Search player or team" value="'+esc(TP321.q)+'">'+select('target321pos',[['All','All positions'],...POS.map(p=>[p,p])],TP321.pos,'Position')+select('target321team',[['All','All teams'],...L.teams.filter(t=>t.id!==me()).map(t=>[t.id,tname(t.id)])],TP321.team,'Team')+select('target321sort',[['rating','Highest overall'],['value','Highest trade value'],['cheap','Lowest trade value']],TP321.sort,'Sort')+'</div>',foot:OL.open()?[btn('otgo|trade','Trade table'),btn('otgo|find','Shop your players')]:[btn('fogo|trade','Trade table'),btn('trfind','Shop your players')],body:'<div id="target321list">'+targetRows321()+'</div>'});
}
foHelp = targetBrowser321; OT.help = targetBrowser321;
document.addEventListener('input', e=>{if(e.target.id==='target321q'){TP321.q=e.target.value;const el=$('#target321list');if(el)el.innerHTML=targetRows321();}});
for(const key of ['pos','team','sort']) CHG['target321'+key]=v=>{TP321[key]=v;redraw();};

// ---- What would work: full deal options, never automatic execution ----
function packageModal321() { return targetViewer321(() => withTradeSearch(packageModal321Inner)); }
function packageModal321Inner() {
  const s=targetDeal321(); if(!s?.theirs?.length)return nope('First choose the player or picks you want.');
  const fixed=TP321.keep?[...s.mine]:[], state=targetPackages(s.tid,s.theirs,fixed,TP321.mode,TP321.excluded);
  TP321.state={...state,at:JSON.stringify([s.tid,s.mine,s.theirs])};
  const lines=state.offers.map((x,i)=>'<button class="targetdeal" data-a="target321apply|'+i+'"><span class="tdhead"><b>'+esc(x.label)+'</b><small class="good">Would accept</small></span><span class="tdassets">'+x.mine.map(id=>'<span>'+esc(giveName(id))+' <small>'+ (isPick(asset(id))?pickValue(asset(id)):playerValue(asset(id))).toFixed(1)+' pts</small></span>').join('')+'</span><span class="tdfoot"><span>'+x.cost.toFixed(1)+' base pts · '+Math.round(x.ratio*100)+'% match</span><span>Cap room '+money(x.room)+'</span></span></button>').join('');
  const extra=fixed.length?'Add ':''; const mode=[['all',extra+'any assets'],['picks',extra+'picks only'],['players',extra+'players only']].map(([k,n])=>'<button class="fob '+(TP321.mode===k?'foon':'')+'" data-a="target321mode|'+k+'">'+n+'</button>').join('');
  const near=state.close&&!state.offers.length?'<div class="targetnear"><b>Closest legal offer found · '+Math.floor(state.close.ratio*100)+'% match</b><p>'+esc(state.close.mine.map(giveName).join(' + '))+'</p><button class="fob" data-a="target321near">Review this offer</button></div>':'';
  const protect=tradeIds(me()).map(asset).filter(p=>p&&!fixed.includes(p.id)&&!p.nflExtra).sort((a,b)=>(isPick(b)?pickValue(b):playerValue(b))-(isPick(a)?pickValue(a):playerValue(a)));
  foDlg('<h2>Trade packages</h2><p class="targetsubtitle">Acquire '+esc(s.theirs.map(giveName).join(' + '))+' from '+esc(tname(s.tid))+'.</p><div class="targetcontrols">'+mode+(s.mine.length?'<button class="fob '+(TP321.keep?'foon':'')+'" data-a="target321keep">'+(TP321.keep?'Keep current offer ✓':'Replace current offer')+'</button>':'')+'</div><details class="targetprotect" '+(TP321.protectOpen?'open':'')+'><summary>Protect assets ('+TP321.excluded.length+')</summary><div>'+protect.map(p=>'<button class="fob '+(TP321.excluded.includes(p.id)?'foon':'')+'" data-a="target321protect|'+p.id+'">'+esc(isPick(p)?giveName(p.id):nm(p))+(TP321.excluded.includes(p.id)?' ✓':'')+'</button>').join('')+'</div></details><div class="targetdeals">'+(lines||foNone(state.why))+near+'</div><p class="fonote">Base points are before team needs and negotiation adjustments. Select a package to review it on the trade table; nothing is traded automatically.</p>',[btn('close','Back')]);
}
const resetTarget321=()=>{TP321.keep=true;TP321.mode='all';TP321.excluded=[];TP321.protectOpen=false;};
Object.assign(ACT,{
 target321(id){const p=P(+id);if(!p||p.tid===(OL.open()?OL.tid:me()))return; if(noTrade(p))return nope(noTradeSay(p));closeModal();resetTarget321();if(OL.open()){if(OL.busy)return;Object.assign(olDeal(),{tid:p.tid,give:[],get:[p.id],side:'get',q:''});otGo('trade');if(!OL.who(p.tid))packageModal321();return;}UI.tr={tid:p.tid,mine:[],theirs:[p.id]};UI.sub.ts='';UI.view='trade';render();packageModal321();},
 target321mode(k){TP321.mode=k;packageModal321();},
 target321keep(){TP321.keep=!TP321.keep;packageModal321();},
 target321protect(id){TP321.protectOpen=true;const n=String(id)[0]==='k'?id:+id;TP321.excluded=TP321.excluded.includes(n)?TP321.excluded.filter(x=>x!==n):[...TP321.excluded,n];packageModal321();},
 target321apply(i){return targetViewer321(()=>{const w=TP321.state,s=targetDeal321(),x=w?.offers[+i];if(!x||w.at!==JSON.stringify([s.tid,s.mine,s.theirs]))return nope('The offer changed. Search again.');if(targetProblem321(x.tid,x.mine,x.theirs)||tradeEval(x.tid,x.mine,x.theirs).ratio<1)return nope('The team no longer accepts this package. Search again.');if(OL.open()){olDeal().give=[...x.mine];closeModal();olDraw();}else{s.mine=[...x.mine];closeModal();render();}});},
 target321near(){const w=TP321.state,s=targetDeal321();if(!w?.close||w.at!==JSON.stringify([s.tid,s.mine,s.theirs]))return;if(OL.open()){olDeal().give=[...w.close.mine];closeModal();olDraw();}else{s.mine=[...w.close.mine];closeModal();render();}}
});
{ const old=askTeam;askTeam=function(lead){const s=UI.tr;if(!s?.theirs?.length||s.mine.length&&tradeEval(s.tid,s.mine,s.theirs).ratio>=1.1)return old(lead);resetTarget321();return packageModal321();}; }

{ const old=ACT.otmore;ACT.otmore=function(){const s=olDeal();if(!OL.open()||OL.busy||!s.get.length||OL.who(s.tid))return old();resetTarget321();packageModal321();}; }

{ const old=ACT.needat;ACT.needat=function(pos){TP321.pos=pos;return old(pos);}; }
{ const old=ACT.otneed;ACT.otneed=function(pos){TP321.pos=pos;return old(pos);}; }
