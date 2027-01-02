// The screens for contracts and free agency: the contract table, final offers, future cap, best and worst deals, and the market.
const pctW = x => `${x > 1 ? '+' : '-'}${Math.abs(Math.round((x - 1) * 100))}%`;
const inWave = p => p.tid === -1 && L.phase === 'off' && /^fa/.test(L.stage), waveOn = p => inWave(p) && !L.waveDone && waveOf(p) <= +L.stage[2];
// Who else wants him. Names only: what they offer stays secret until he visits you.
const strengthTag = (p, d) => { const o = offerW(appeal(p, me(), d)); return `<i class="${o[1]}">${o[0]}</i>`; };
function pullLine(p) { const { up, dn } = pullOf(p); return [up.length ? `For you: ${up.join(', ')}.` : '', dn.length ? `Against you: ${dn.join(', ')}.` : ''].filter(Boolean).join(' '); }
let negCard; // made in js/officelook.js
let waveCard; // made in js/officelook.js
let resignPage; // made in js/officelook.js
// ---- the contracts screen ----
const MTABS = [['Future', 'Future cap'], ['Deals', 'Your deals'], ['Market', 'Market'], ['Rivals', 'Other teams'], ['Signed', 'Signings']];
Object.assign(ACT, {
  fapos(pos) { UI.sub.fa = pos; ACT.view('fa'); },
  dyrs(y) { const p = P(UI.deal.p), a = inWave(p) ? askFor(p, me()) : talks(p).ask; UI.deal.yrs = +y; UI.deal.sal = priceFor(a, +y); negCard(p); },
  host(id) { const p = P(id); if (!hostPlayer(p)) return nope('You have no visits left.'); save(); const b = bestBid(p); negCard(p, b ? `He enjoyed the visit. ${tname(b.tid)} ${does(b.tid, 'offer')} ${money(b.sal)} for ${yrsT(b.yrs)}.` : 'He enjoyed the visit. Nobody else has made an offer yet.'); },
});
CHG.deal = v => { UI.deal.sal = +v; $('#sheet .big').textContent = money(+v); const e = $('#ofs'); if (e) e.innerHTML = strengthTag(P(UI.deal.p), UI.deal); };
// the player behind an open contract card can be gone (retired, or another franchise was loaded): close the card instead of failing
const dealGone = () => { if (UI.deal && P(UI.deal.p)) return false; UI.deal = null; closeModal(); toast('He is no longer available.'); return true; };
for (const k of ['dsal', 'dyrs', 'senddeal', 'sendoffer', 'pulloffer']) { const f = ACT[k]; ACT[k] = (...a) => dealGone() || f(...a); }
for (const k of ['neg', 'offer']) { const f = ACT[k]; ACT[k] = id => P(id) ? f(id) : (closeModal(), toast('He is no longer available.')); }
{ const f = CHG.deal; CHG.deal = v => dealGone() || f(v); }
