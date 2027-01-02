// v1.3.0: permanent franchise, required calendar events and decision flow.
// Simulation uses the original strategy schema; only the player's club is permanent.
const REMOVED_STORIES = ['feud','need','extend','clash','ocrow','exjob'];
for (const k of REMOVED_STORIES) delete S[k];
for (const k of ['camp','tired','skid']) if (S[k]) delete S[k].who;
const stageKey = () => L.year + ':' + L.stage;
const waveKey = () => L.year + ':' + L.stage + ':result';
const draftKey = () => L.year + ':draft:' + (L.draft?.i ?? 0);
const stageView = { review:'home', coach:'coach', resign:'home', fa1:'fa', fa2:'fa', fa3:'fa', draft:'draft', udfa:'draft' };
const stageIntro = {
  review: ['Season review','Review your report card, the championship result and your team’s offseason priorities. Your franchise stays with you.','Review season'],
  coach: ['Staff & schemes','You are the head coach and GM. Set your own offensive and defensive schemes, and review coordinator staffing before player contracts expire.','Review staff & schemes'],
  resign: ['Re-signing period','Negotiate with your expiring players now. Anyone without a new deal can enter free agency when you advance.','Review expiring deals'],
  fa1: ['Free agency · Wave 1','The biggest stars hit the market first. Review cap space, make offers and decide when to end the wave.','Open free agency'],
  fa2: ['Free agency · Wave 2','The next group of free agents is ready to negotiate. You can review the market and submit new offers.','Open wave 2'],
  fa3: ['Free agency · Wave 3','This is the final bidding wave. Fill remaining needs or preserve your cap for the draft.','Open wave 3'],
  draft: ['Draft day','Three rounds of prospects, trades and picks. Review your board when you are on the clock. You can also explicitly delegate your remaining picks.','Enter draft'],
  udfa: ['Undrafted free agents','The draft is over. Sign any remaining rookies you want, check your roster limits, then prepare for next season.','Review undrafted players']
};
let momentTimer;
function pendingMoment() {
  if(L?.college)return "";
  if (!L || L.auto || L.live || !$('#game').hidden || (typeof Web !== 'undefined' && Web.off)) return '';
  if (L.mode && L.mode!=='franchise') return typeof v2Moment==='function'?v2Moment():'';
  if (winnersDue()) return 'winners';
  if (starsOn()) return 'stars';
  if (nightOn()) return 'night';
  if (L.phase==='off' && L.stage==='retire' && L.momentStage!==stageKey()) return 'stage'; if (pendingStories().length) return 'mail';
  if (L.phase !== 'off') return '';
  if (L.final?.length) return 'final';
  if (/^fa/.test(L.stage) && L.waveDone && L.momentResults !== waveKey()) return 'results';
  if (L.momentStage !== stageKey() && stageIntro[L.stage]) return 'stage';
  if (L.stage === 'draft' && onClock()?.own === me() && L.momentPick !== draftKey()) return 'pick';
  if (L.stage === 'draft' && !onClock() && L.momentDraftDone !== stageKey()) return 'draftdone';
  return '';
}
function requiredOpen() {
  if (!L || $('#modal').hidden || !$('#game').hidden) return '';
  if ($('#sheet [data-required]')) return $('#sheet [data-required]').dataset.required;
  if (UI.scr === mailScreen && pendingStories().length) return 'mail';
  if (UI.scr === winnersPage && winnersDue()) return 'winners';
  if (UI.scr === nightScreen && nightOn()) return 'night';
  if (UI.scr === starCard && starsOn()) return 'stars';
  return '';
}
function showMoment(kind = pendingMoment()) {
  if (!kind || !$('#modal').hidden) return;
  if (kind === 'winners') return screen(winnersPage);
  if (kind === 'night') return ACT.night();
  if (kind === 'stars') { UI.sub.asc = 'mine'; return ACT.starcard(); }
  if (kind === 'mail') { UI.mid = null; return screen(mailScreen); }
  if (kind === 'final' || kind === 'results') return waveCard();
  if (kind === 'stage') {
    const [title,desc,action] = stageIntro[L.stage], i=STAGES.indexOf(L.stage);
    UI.view=stageView[L.stage] || 'home'; if (L.stage==='coach') UI.sub.stf='hc';
    if (L.stage==='draft'||L.stage==='udfa') UI.sub.dv='';
    render();
    return modal(`<div class="moment" data-required="stage"><small class="moment-kicker">${L.year} OFFSEASON · STEP ${i+1} OF ${STAGES.length}</small><div class="moment-track">${STAGES.map((s,j)=>`<i class="${j<i?'done':j===i?'now':''}" title="${STAGE_NAME[s]}"></i>`).join('')}</div><h2>${title}</h2><p>${desc}</p><div class="moment-facts">${line('Cap space',money(capRoom(me())))}${line('Roster',roster(me()).length+' / '+ROSTER)}${line('Draft picks',L.picks.filter(k=>k.y===L.year+1&&k.own===me()&&!usedPick(k)).length)+line('Needs',needsOf(me()).slice(0,4).join(', ')||'None')+line('Next',STAGE_NAME[STAGES[i+1]]||'Regular season')}</div><div class="row end">${btn('ackstage',action,'go')}</div></div>`);
  }
  UI.view='draft'; UI.sub.dv=''; render();
  if (kind==='pick') return modal(`<div class="moment" data-required="pick"><small class="moment-kicker">DRAFT DAY · ROUND ${onClock().r}</small><h2>You are on the clock</h2><p class="draft-clock">${helmet(T(me()),60)} <b>Pick ${L.draft.i+1}</b></p><p>Choose a prospect, consider a trade, or deliberately auto-pick the rest. The draft will wait for you.</p><div class="row end">${btn('ackpick','Open draft board','go')}</div></div>`);
  if (kind==='draftdone') {
    const picks=(L.draft?.log||[]).filter(x=>x.t===me()).map(x=>[x,P(x.p)]);
    return modal(`<div class="moment" data-required="draftdone"><small class="moment-kicker">DRAFT COMPLETE</small><h2>Your draft class</h2>${picks.length?v21DraftSummary(picks.map(([x])=>x)):'<p>You did not make any selections.</p>'}<p class="dim">Review your selections before signing undrafted players.</p><div class="row end">${btn('ackdraftdone','Continue','go')}</div></div>`);
  }
}
function scheduleMoment() {
  clearTimeout(momentTimer);
  momentTimer=setTimeout(()=>{if (!(typeof POL!=='undefined'&&POL.batch) && pendingMoment() && $('#modal').hidden) showMoment();},0);
}
{
  const draw=render; render=()=>{draw(); scheduleMoment();};
}
Object.assign(ACT,{
  ackstage(){ L.momentStage=stageKey(); if(L.stage==='draft'&&onClock()?.own===me()) L.momentPick=draftKey(); closeModal(); redo(); },
  ackpick(){L.momentPick=draftKey();closeModal();redo();},
  ackdraftdone(){L.momentDraftDone=stageKey();closeModal();redo();},
  ackresults(){L.momentResults=waveKey();closeModal();redo();},
  hire(){nope('You are the permanent head coach.');},
  extcoach(){nope('Your franchise has no contract expiration.');},
  job(){nope('You stay with this franchise.');},
  jobx(){nope('You stay with this franchise.');},
  promo(){nope('You are the head coach.');},
});
// The event itself cannot be dismissed by backdrop, Escape, browser back or a different menu.
const momentActions = {
  winners:['winnersok'],
  mail: ['ans'], stars:['sub','starsim','starplay'], night:['nightnext','nightopen','nightskip','nightagain'],
  stage:['ackstage'], pick:['ackpick'], draftdone:['ackdraftdone'], final:['final','nofinal'], results:['ackresults']
};
function blockMoment(e) {
  const kind=requiredOpen(); if(!kind)return;
  const b=e.target.closest?.('[data-a]'), action=b?.dataset.a.split('|')[0];
  if (e.target.id==='modal'||(b && (!$('#sheet').contains(b)||!momentActions[kind]?.includes(action)))) {
    e.preventDefault();e.stopImmediatePropagation();toast('Complete this decision to continue.');
  }
}
document.addEventListener('click',blockMoment,true);
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&requiredOpen()){e.preventDefault();e.stopImmediatePropagation();toast('Complete this decision to continue.');}},true);
{
  const close=ACT.close,leave=ACT.leave,back=Menus.back;
  ACT.close=()=>requiredOpen()?toast('Complete this decision to continue.'):close();
  ACT.leave=()=>requiredOpen()?toast('Complete this decision to continue.'):leave();
  Menus.back=()=>requiredOpen()?(toast('Complete this decision to continue.'),true):back.call(Menus);
}
for (const k of ['stage','skipahead','autoDraft','startSeason','simGame','play','bye']) {
  const original=ACT[k]; ACT[k]=(...r)=>{
    const kind=pendingMoment();
    if(kind){if($('#modal').hidden)showMoment(kind);return toast('Complete this decision before advancing.');}
    original(...r); scheduleMoment();
  };
}
// Do not let the assistant draft before the user has seen Draft Day.
{
  const draft = Auto.aDraft; Auto.aDraft=function(...r){if(L.phase==='off'&&L.stage==='draft'&&L.momentStage!==stageKey())return;return draft.apply(this,r);};
}
ACT.autoDraft = () => {
  if(pendingMoment()){showMoment();return;}
  modal(`<h2>Delegate remaining draft picks?</h2><p>Your scouting staff will select the remaining prospects. You will still review the completed draft class.</p><div class="row end">${btn('close','Keep drafting')}${btn('confirmAutoDraft','Auto-pick remaining players','go')}</div>`);
};
ACT.confirmAutoDraft = () => {closeModal();while(onClock())aiPick();UI.view='draft';redo();};
document.addEventListener('click',()=>scheduleMoment());
