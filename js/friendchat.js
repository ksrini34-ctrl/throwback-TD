// 4.1.0 — friends chat is a page of its own, not a pop-up over the game.
// Opened from a friend's row on the Friends page ("Chat"). Uses the same RPCs and
// the same element ids as release322.js (fc322form, fc322text, fc322messages, fc322older),
// so sending, loading older messages and polling keep working unchanged.
{ const old = fcActive322; fcActive322 = function () { return !!olUI().chat && !!old(); }; }
{ const old = fcDraw322; fcDraw322 = function () {
  // No dock or panel any more: only keep the open chat page's messages up to date.
  fcHide322(); if (!fcActive322()) return;
  const e = document.getElementById('fc322messages'); if (!e) return;
  const h = fcMessages322(); if (e.dataset.content !== h) { const msg = e.parentElement, atBottom = !msg || msg.scrollHeight - msg.scrollTop - msg.clientHeight < 80; e.dataset.content = h; e.innerHTML = h; if (atBottom) msg && (msg.scrollTop = msg.scrollHeight); }
  const older = document.getElementById('fc322older'); if (older) older.hidden = !FC322.older;
  const err = document.getElementById('fc322error'); if (err) err.textContent = FC322.err;
}; }
function fcChatPage() {
  const u = olUI(), f = FR.who(u.chat);
  const body = polPanel(esc(f.name), '<button id="fc322older" data-a="fc322older" hidden>Load older messages</button><div id="fc322messages" class="fc40log" aria-live="polite">' + fcMessages322() + '</div><p id="fc322error" class="fc40err" role="status">' + esc(FC322.err || '') + '</p><form id="fc322form" class="fc40form"><input id="fc322text" maxlength="500" placeholder="Message ' + esc(f.name) + '" aria-label="Message" autocomplete="off"><button type="submit">Send</button></form>');
  return v2Shell('Chat with ' + esc(f.name), 'Private messages between friends. Only you two see them.', body, polBtn('olback', 'Back'), 'FRIENDS') + olBusy();
}
{ const old = frPage; frPage = function () { const u = olUI(); if (u.chat && FR.who(u.chat)) return fcChatPage(); if (u.chat) u.chat = ''; return old(); }; }
Object.assign(ACT, {
  fc322to(id) {
    if (!FR.who(id) || L || LV.id) return;
    if (FC322.user !== Cloud.who()?.id) fcReset322(); FC322.user = Cloud.who()?.id;
    FC322.who = id; FC322.open = true; FC322.messages = []; FC322.older = false; FC322.err = '';
    UI.modePick = null; UI.step = 'online'; UI.ol = { page: 'fr', chat: id }; closeModal(); FR.drawn = ''; titleScreen(); window.scrollTo?.(0, 0);
    fcLoad322();
  },
  fc322back() { const u = olUI(); u.chat = ''; FC322.who = ''; FC322.open = false; FC322.messages = []; FC322.err = ''; FR.drawn = ''; titleScreen(); FR.load(); },
});
{ const old = ACT.olback; ACT.olback = function () { if (OL.busy) return; const u = olUI(); if (u.chat) return ACT.fc322back(); return old(); }; }
// The old pop-up dock is gone: its open action goes to the Friends page instead.
ACT.fc322open = () => { if (FR.on()) ACT.friends(); };
