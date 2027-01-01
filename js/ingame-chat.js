// Chat during an online game, like the chat over a stream: one board for the two players and everybody from the league who watches.
// The newest messages lie small in the top right corner for everybody and never catch a tap. Everybody has a bubble in the bottom right
// that opens one line to type in. The player with the ball has it between plays; it goes away while the ball is moving. What the two
// players write is highlighted.
// Messages come from live_chat_get / live_chat_say in supabase/ingame-chat.sql. It does not touch the game itself. Loads after js/watch.js.
const IC = { id: '', msgs: [], last: 0, tried: 0, busy: 0, off: 0, open: false, sending: 0, SHOW: 5, STAY: 20000 };
(() => {
  const st = document.createElement('style');
  st.textContent = '#icfeed{position:fixed;right:calc(8px + max(var(--nr,0px),env(safe-area-inset-right)));top:90px;z-index:30;width:min(270px,34vw);display:flex;flex-direction:column;align-items:flex-end;gap:3px;pointer-events:none;font:400 17px/1.15 "Jersey 15",monospace}' +
    '#icfeed p{margin:0;max-width:100%;padding:3px 8px;border-radius:8px;background:rgba(8,12,24,.62);color:#fff;overflow-wrap:anywhere;text-shadow:0 1px 2px #000;transition:opacity .6s}' +
    '#icfeed p.old{opacity:0}#icfeed b{margin-right:6px;font-weight:400}#icfeed p.play{background:rgba(74,54,0,.86);box-shadow:inset 3px 0 #ffd23f;padding-left:11px}' +
    '#icbox{position:fixed;right:calc(8px + max(var(--nr,0px),env(safe-area-inset-right)));bottom:calc(8px + env(safe-area-inset-bottom));z-index:30;display:flex;align-items:center;gap:6px;font:400 18px/1.3 "Jersey 15",monospace}' +
    '#icbox[hidden],#icbox .icsay[hidden]{display:none}' +
    '#icbox button{flex:none;width:44px;height:44px;min-height:0;padding:0;display:grid;place-items:center;border:1px solid rgba(255,255,255,.35);border-radius:50%;background:rgba(8,12,24,.85);color:#fff;box-shadow:none;cursor:pointer}' +
    '#icbox svg{width:22px;height:22px;fill:currentColor}' +
    '#icbox .icsay{display:flex;gap:6px}#icbox input{width:min(300px,48vw);height:44px;box-sizing:border-box;padding:0 14px;border:1px solid rgba(255,255,255,.35);border-radius:22px;background:rgba(8,12,24,.92);color:#fff;font:19px "Jersey 15",monospace;user-select:text;-webkit-user-select:text}' +
    '@media(orientation:landscape){body:has(#icbox:not([hidden])) #pre{right:calc(60px + max(var(--nr,0px),env(safe-area-inset-right)))}}' + // the timeout button makes room
    'body:has(#icbox .icsay:not([hidden])) #pre{visibility:hidden}' + // and is out of the way while typing
    '@media(max-height:480px),(max-width:600px){#icfeed{font-size:16px;gap:2px;max-height:66px;overflow:hidden;justify-content:flex-end;-webkit-mask-image:linear-gradient(transparent,#000 24px);mask-image:linear-gradient(transparent,#000 24px)}#icfeed p{flex:none;padding:2px 7px;line-height:16px}}';
  document.head.append(st);
})();

const icBox = () => document.getElementById('icbox'), icFeed = () => document.getElementById('icfeed');
const icMay = () => !!LV.id && (LV.fan || LV.watching || !['live', 'air', 'kick'].includes(F.st)); // who gets the bubble: not the player with the ball during a play
const icPlays = m => !!LV.info?.names?.includes(m.name) || m.you && !LV.fan; // one of the two players wrote it
const icWhy = e => ({ chat_fast: 'That is a lot of messages. Wait a minute.', chat_empty: 'Write something first.' })[e.message] || 'Could not send that. Try again.';
const icColor = n => ['#ffd23f', '#7af095', '#7cc7ff', '#ff9d8a', '#d9a8ff', '#ffb347', '#6fe3d6', '#ff9ed2'][[...n].reduce((a, c) => a * 31 + c.charCodeAt(0) >>> 0, 7) % 8];

function icDraw() {
  const f = icFeed(), b = icBox(); if (!f || !b) return; const may = icMay();
  if (!may && IC.open) { IC.open = false; b.querySelector('input').blur(); } // a play is on: the keys belong to the game again, and what was typed stays for later
  b.hidden = !may; b.querySelector('.icsay').hidden = !IC.open; b.querySelector('.icopen').setAttribute('aria-expanded', IC.open);
  f.replaceChildren(...IC.msgs.slice(-IC.SHOW).map(m => {
    const p = document.createElement('p'), n = document.createElement('b'); n.textContent = m.name; n.style.color = icColor(m.name); p.append(n, m.body); if (icPlays(m)) p.classList.add('play');
    if (!IC.open && Date.now() - m.t > IC.STAY) p.classList.add('old'); return p;
  }));
  icPlace();
}

// Under the score (and the watching line), and above a phone's keyboard.
function icPlace() {
  const f = icFeed(), b = icBox(); if (!f || !b) return;
  const low = Math.max(0, ...['#sb', '#game .lv-bar'].map(q => document.querySelector(q)?.getBoundingClientRect().bottom || 0)), v = window.visualViewport, up = v && IC.open ? Math.max(0, innerHeight - v.height - v.offsetTop) : 0;
  f.style.top = Math.round(low + 6) + 'px'; b.style.transform = up ? `translateY(${-Math.round(up)}px)` : '';
}

function icOpen(on) { IC.open = on && icMay(); icDraw(); const i = icBox()?.querySelector('input'); if (IC.open) i?.focus(); else i?.blur(); }

function icMount() {
  if (icBox()) return;
  const f = document.createElement('div'); f.id = 'icfeed'; f.setAttribute('role', 'log'); f.setAttribute('aria-label', 'Game chat');
  const b = document.createElement('div'); b.id = 'icbox'; b.hidden = true;
  b.innerHTML = '<div class="icsay" hidden><input type="text" maxlength="200" autocomplete="off" enterkeyhint="send" placeholder="Say something" aria-label="Chat message"><button type="button" class="icsend" aria-label="Send"><svg viewBox="0 0 24 24"><path d="M3 20.5 21.5 12 3 3.5v6.6L15 12 3 13.9z"/></svg></button></div><button type="button" class="icopen" aria-label="Chat"><svg viewBox="0 0 24 24"><path d="M4 3h16a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2h-8l-6 5v-5H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2z"/></svg></button>';
  document.body.append(f, b);
  b.querySelector('.icopen').onclick = () => icOpen(!IC.open);
  b.querySelector('.icsend').onclick = icSend;
}
// The line to type in keeps its keys: the game's own shortcuts (Space, letters, arrows, Escape) must not see them.
addEventListener('keydown', e => {
  if (!e.target.closest?.('#icbox input')) return; e.stopImmediatePropagation();
  if (e.key === 'Enter' && !e.isComposing) { e.preventDefault(); icSend(); } else if (e.key === 'Escape') { e.preventDefault(); icOpen(false); }
}, true);
for (const k of ['resize', 'scroll']) window.visualViewport?.addEventListener?.(k, icPlace);

async function icPull() {
  if (IC.busy || !LV.id) return; IC.busy = 1; const id = LV.id;
  try {
    const d = await OL.rpc('live_chat_get', { p_id: id, p_after: IC.last }); if (LV.id !== id) return;
    IC.off = 0; const inn = (d.msgs || []).map(m => ({ ...m, t: Date.now() }));
    IC.msgs = [...IC.msgs, ...inn].slice(-30); IC.last = Math.max(IC.last, ...inn.map(m => m.id)); if (inn.length) icDraw();
  } catch (e) {
    if (/does not exist|schema cache|Could not find/i.test(e.message)) IC.off = 1;
    else if (e.message === 'game_gone') IC.id = '';
  } finally { IC.busy = 0; IC.tried = Date.now(); }
}

async function icSend() {
  const b = icBox(), inp = b?.querySelector('input'), t = (inp?.value || '').trim(), id = LV.id;
  if (!id || IC.sending || !inp) return; if (!t) return inp.focus();
  IC.sending = 1;
  try { await OL.rpc('live_chat_say', { p_id: id, p_body: t }); if (inp.value.trim() === t) inp.value = ''; IC.tried = 0; await icPull(); }
  catch (e) { toast(icWhy(e)); }
  finally { IC.sending = 0; if (IC.open) inp.focus(); }
}

function icTick() {
  if (!LV.id || !Cloud.signedIn()) { icBox()?.remove(); icFeed()?.remove(); IC.id = ''; IC.msgs = []; IC.last = 0; IC.open = false; return; }
  icMount();
  if (IC.id !== LV.id) { IC.id = LV.id; IC.msgs = []; IC.last = 0; IC.off = 0; IC.open = false; IC.tried = 0; }
  icDraw();
  if (!document.hidden && !IC.off && Date.now() - IC.tried > 3000) { IC.tried = Date.now(); icPull(); }
}
setInterval(icTick, 1000);
