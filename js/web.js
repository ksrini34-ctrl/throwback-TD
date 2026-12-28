// What a normal browser needs that the preview does not: backups as files, two open tabs, keeping saves, opening without a connection.
const Web = {
  // Pages shown inside another page (the preview) may not start downloads.
  framed: (() => { try { return self.top !== self; } catch (e) { return true; } })(),
  text: () => JSON.stringify({ L, NEXT_ID }, trim),
  file() { const t = T(me()), a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([this.text()], { type: 'application/json' })); a.download = `${tname(t)} ${L.year}.json`.toLowerCase().replace(/[^a-z0-9.]+/g, '-'); a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 20000); },
  // The same franchise can be open twice: two tabs, or an app that shows the page in two places or swaps an old copy for a new one.
  // The copy you touched last is the one that plays and saves. The others wait, and never go to the title screen by themselves.
  OWN: 'rb2-own', id: Math.random().toString(36).slice(2), off: 0, stale: 0,
  heard(e) { if(typeof R23!=='undefined'&&R23.ex)return;
    if (!L) return; const [k, id] = e.key === this.OWN && e.newValue ? e.newValue.split('|') : []; if (k === slot && id !== this.id && !this.off) return this.wait();
    if (e.key !== slot || !e.newValue || e.newValue === e.oldValue || this.mine === slot) return; this.stale = 1; if (this.off) return; clearTimeout(this.tm); this.tm = setTimeout(() => this.fresh(), 800); // opened but not touched yet: show the newest save
  },
  // Another copy was touched, so this one stops and stops saving.
  wait() {
    this.mine = ''; this.off = 1; this.stale = 1; this.game = !$('#game').hidden; clearTimeout(Game.tm); F.st = 'idle'; F.rp = null; F.stop(); UI.onClose = null; closeModal(); if (Tut.on) this.game = 0;
    modal(`<h2>Paused here</h2><p>You are playing this franchise in another tab or window. Everything is saved there.</p><div class="row end">${btn('playhere', 'Play here', 'go')}</div>`); UI.onClose = () => setTimeout(() => this.touch(), 0);
  },
  // Read the save again and stand in the same place.
  fresh() {
    if (!L || !this.stale) return; const g = this.off ? this.game : !$('#game').hidden, v = UI.view; this.off = this.stale = 0; UI.onClose = null; closeModal(); clearTimeout(Game.tm); F.st = 'idle'; F.rp = null; F.ret = 0;
    try { loadSave(); } catch (e) { return Safe.note(e); } if (Tut.on) Tut.on = 0; F.stop(); $('#game').hidden = true; document.body.style.overflow = ''; UI.view = v; UI.sub = {}; try { render(); } catch (e) { UI.view = 'home'; render(); } if (g && L.live) Game.resume('back');
  },
  touch() { if (typeof R23!=='undefined'&&R23.ex)return; if (!L || this.mine === slot) return; this.mine = slot; clearTimeout(this.tm); try { localStorage.setItem(this.OWN, slot + '|' + this.id); } catch (e) { } if (this.stale) this.fresh(); this.off = 0; },
};
Object.assign(ACT, {
  playhere() { UI.onClose = null; Web.touch(); },
  backup() { modal(`<h2>Backup</h2><p>Your franchise is saved on this device only. A backup lets you move it to another device or another address.</p><div class="row bks">${Web.framed ? '' : btn('bkfile', 'Save as a file', 'go')}${btn('copy', 'Copy as text', Web.framed ? 'go' : '')}${btn('paste', 'Load a backup')}${btn('close', 'Close')}</div>`); },
  bkfile() { try { Web.file(); toast('Backup saved to your downloads.'); } catch (e) { toast('Your browser blocked the download. Copy it as text.'); } },
  paste() { modal(`<h2>Load a backup</h2><p>Choose a backup file, or paste a copied one. It opens as another franchise next to the ones you have.</p><input type="file" id="bkf" accept=".json,.txt,application/json,text/plain" aria-label="Backup file"><textarea id="bk" aria-label="Backup text" placeholder="Paste here"></textarea><div class="row end">${btn('close', 'Cancel')}${btn('dopaste', 'Load it', 'go')}</div>`); },
});
document.addEventListener('change', async e => { if (e.target.id !== 'bkf' || !e.target.files[0]) return; try { $('#bk').value = await e.target.files[0].text(); ACT.dopaste(); } catch (z) { toast('That file could not be read.'); } });
addEventListener('storage', e => Web.heard(e));
// Clicks land first, so a button on an old picture never acts on it: a copy that is behind only catches up.
for (const k of ['pointerdown', 'keydown', 'click']) document.addEventListener(k, e => { if (typeof R23!=='undefined'&&R23.ex || !L || Web.mine === slot || e.target.closest?.('[data-a=playhere]')) return; const old = Web.stale; if (Web.off && k !== 'click') return; Web.touch(); if (old) { e.stopImmediatePropagation(); e.preventDefault(); } }, true);
document.title = GAME_TITLE + " · " + GAME_VERSION;
// Ask the browser not to clear saves when space runs low, once there is something to lose.
document.addEventListener('click', () => { if (L && !Web.asked) { Web.asked = 1; navigator.storage?.persist?.().catch(() => { }); } });
if (!Web.framed && location.protocol === 'https:' && document.querySelector('link[rel=manifest]')) navigator.serviceWorker?.register('sw.js').catch(() => { });
