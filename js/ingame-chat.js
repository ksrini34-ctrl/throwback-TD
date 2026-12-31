// Chat during an online game: one board for the two players and everybody from the league who watches. A small box in the corner
// while a live game is open (LV.id is set). Messages come from live_chat_get / live_chat_say in supabase/ingame-chat.sql.
// It does not touch the game itself. Loads after js/watch.js.
const IC = { id: '', msgs: [], last: 0, unread: 0, tried: 0, busy: 0, off: 0, open: false, sending: 0 };
(() => {
  const st = document.createElement('style');
  st.textContent = '#icbox{position:fixed;right:10px;bottom:10px;z-index:60;font:600 15px/1.25 system-ui,sans-serif;color:#fff}' +
    '#icbox button{background:#0b1224;color:#fff;border:1px solid #5b6b8c;border-radius:6px;padding:6px 12px;cursor:pointer}' +
    '#icbox .icpanel{width:min(320px,88vw);height:260px;margin-bottom:6px;display:flex;flex-direction:column;background:rgba(8,12,24,.94);border:1px solid #5b6b8c;border-radius:8px;overflow:hidden}' +
    '#icbox .iclist{flex:1;overflow-y:auto;padding:8px;display:flex;flex-direction:column;gap:6px}' +
    '#icbox .icmsg small{color:#9fb0cc;font-weight:500}#icbox .icmsg p{margin:0;word-break:break-word}' +
    '#icbox .icsay{display:flex;gap:6px;padding:6px;border-top:1px solid #33405c}' +
    '#icbox .icsay input{flex:1;min-width:0;background:#141d33;color:#fff;border:1px solid #33405c;border-radius:5px;padding:6px}' +
    '#icbox .icnote{color:#9fb0cc;margin:8px}';
  document.head.append(st);
})();

const icBox = () => document.getElementById('icbox');
const icEsc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const icWhy = e => ({ chat_fast: 'That is a lot of messages. Wait a minute.', chat_empty: 'Write something first.' })[e.message] || 'Could not send that. Try again.';

function icDraw() {
  const b = icBox(); if (!b) return;
  b.querySelector('.iccount').textContent = IC.unread ? `Chat (${IC.unread})` : 'Chat';
  const p = b.querySelector('.icpanel'); if (!p) return;
  p.hidden = !IC.open;
  const list = p.querySelector('.iclist'), low = list.scrollHeight - list.scrollTop - list.clientHeight < 60;
  list.innerHTML = IC.off ? '<p class="icnote">The in-game chat is not switched on yet.</p>' :
    IC.msgs.map(m => `<div class="icmsg"><small>${icEsc(m.you ? 'You' : m.name)}</small><p>${icEsc(m.body)}</p></div>`).join('') ||
    '<p class="icnote">No messages yet. The players and the people watching can all read this.</p>';
  if (low) list.scrollTop = list.scrollHeight;
}

function icMount() {
  if (icBox()) return;
  const b = document.createElement('div'); b.id = 'icbox';
  b.innerHTML = '<div class="icpanel" hidden><div class="iclist"></div><div class="icsay"><input type="text" maxlength="200" autocomplete="off" placeholder="Say something" aria-label="Chat message"><button type="button" class="icsend">Send</button></div></div><button type="button" class="icopen"><span class="iccount">Chat</span></button>';
  document.body.append(b);
  b.querySelector('.icopen').onclick = () => { IC.open = !IC.open; IC.unread = IC.open ? 0 : IC.unread; icDraw(); if (IC.open) icPull(); };
  b.querySelector('.icsend').onclick = icSend;
  const inp = b.querySelector('input');
  inp.addEventListener('keydown', e => { e.stopPropagation(); if (e.key === 'Enter' && !e.isComposing) { e.preventDefault(); icSend(); } });
}

async function icPull() {
  if (IC.busy || !LV.id) return; IC.busy = 1; const id = LV.id;
  try {
    const d = await OL.rpc('live_chat_get', { p_id: id, p_after: IC.last }); if (LV.id !== id) return;
    IC.off = 0; const inn = d.msgs || [];
    IC.msgs = [...IC.msgs, ...inn].slice(-100); IC.last = Math.max(IC.last, ...inn.map(m => m.id));
    if (!IC.open) IC.unread += inn.filter(m => !m.you).length; icDraw();
  } catch (e) {
    if (/does not exist|schema cache|Could not find/i.test(e.message)) { IC.off = 1; icDraw(); }
    else if (e.message === 'game_gone') IC.id = '';
  } finally { IC.busy = 0; IC.tried = Date.now(); }
}

async function icSend() {
  const b = icBox(), inp = b?.querySelector('input'), t = (inp?.value || '').trim(), id = LV.id;
  if (!id || IC.sending || !inp) return; if (!t) return inp.focus();
  IC.sending = 1;
  try { await OL.rpc('live_chat_say', { p_id: id, p_body: t }); if (inp.value.trim() === t) inp.value = ''; IC.tried = 0; await icPull(); }
  catch (e) { toast(icWhy(e)); }
  finally { IC.sending = 0; inp.focus(); }
}

function icTick() {
  if (!LV.id || !Cloud.signedIn()) { if (icBox()) icBox().remove(); if (IC.id) { IC.id = ''; IC.msgs = []; IC.last = 0; IC.unread = 0; } return; }
  icMount();
  if (IC.id !== LV.id) { IC.id = LV.id; IC.msgs = []; IC.last = 0; IC.unread = 0; IC.off = 0; icDraw(); }
  if (!document.hidden && !IC.off && Date.now() - IC.tried > (IC.open ? 2500 : 6000)) { IC.tried = Date.now(); icPull(); }
}
setInterval(icTick, 1000);
