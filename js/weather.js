// Weather: what the sky does to a game. Every game has its weather fixed by who plays, where and when, so the forecast on
// the home page is the weather you get. Both teams feel it: the numbers here are used on the field and in simulated plays.
// G.wx is 'clear', 'rain' or 'snow'. G.wind is the crosswind in miles an hour: above 0 it blows down the screen, below 0 up.
const WX = {
  clear: { n: 'Clear', slip: 0, hands: 0, hawk: 0, fum: 1.25, throw: 1, bite: 0, late: 1, pc: 0, simFum: 1, kick: 0 },
  // slip: chance an average runner loses his footing on a cut. hands: added drops. hawk: what it takes off a defender's hands.
  // fum: fumbles on a tackle. throw: how far throws scatter. bite, late: defenders slip on your moves and react late too. The rest is for simulated plays.
  rain: { n: 'Rain', slip: .035, hands: .05, hawk: .8, fum: 1.85, throw: 1.16, bite: .05, late: 1.12, pc: .026, simFum: 1.7, kick: .02 },
  snow: { n: 'Snow', slip: .055, hands: .034, hawk: .5, fum: 1.65, throw: 1.1, bite: .08, late: 1.2, pc: .02, simFum: 1.4, kick: .035 },
};
const WX_CALM = 8; // below this many miles an hour nobody notices the wind
const wxCold = (t, wk) => (t.cold ?? ((L.college ? BS_COLD : COLD).includes(realAb(t)) ? 1 : 0)) && (L.phase === 'post' || wk > (L.college ? 9 : 12));
// The same draw every time it is asked about the same game. r gives numbers from 0 to 1.
function wxRoll(r, cold) {
  const s = r(), k = cold && s < .42 ? 'snow' : (cold ? s > .97 : s < .07) ? 'rain' : 'clear', gust = r(), a = r(), side = r() < .5 ? -1 : 1;
  return { k, w: side * Math.round(k === 'clear' ? gust < (cold ? .24 : .15) ? 13 + a * 11 : 2 + a * 6 : 6 + a * 14) };
}
function wxOf(h, a) {
  const t = T(h); if (allStarTeam(h) || t.dome) return { k: 'clear', w: 0, dome: t.dome ? 1 : 0 };
  const post = L.phase === 'post', at = post ? 40 + (L.round || 0) : L.week || 0, neutral = post && !L.college && L.round === 3; let n = 0; const key = L.year * 7919 + at * 613 + h * 131 + a;
  return wxRoll(() => spin(key, 11 + n++) / 4294967296, !neutral && wxCold(t, at));
}
const wxRule = G => WX[G?.wx] || WX.clear;
const wxPush = G => Math.max(0, Math.abs(G?.wind || 0) - WX_CALM + 3) * Math.sign(G?.wind || 0) * (Math.abs(G?.wind || 0) < WX_CALM ? 0 : 1);
// How many yards the wind carries a throw of d yards. Nothing under 12, and a strong arm cuts through part of it.
const wxDrift = (G, d, arm) => G?.tut ? 0 : wxPush(G) * Math.max(0, d - 12) * .008 * (1 - .4 * armEdge(arm));
// Gusts also make long throws scatter a little more.
const wxGust = (G, d) => G?.tut ? 1 : 1 + Math.abs(wxPush(G)) * .012 * clamp((d - 12) / 20, 0, 1);
// A kick has its own gust on top of the day's wind. One unit is about 2.5 miles an hour.
const wxKick = (G, lv) => { const g = gauss(0, lv + 1) * 2, w = G?.wind || 0; return +(G?.tut || Math.abs(w) < WX_CALM ? g : Math.sign(w) * (Math.abs(g) * .5 + Math.abs(w) * .3)).toFixed(0); };
const wxMph = u => Math.round(Math.abs(u) * 2.5);
// What it takes off a simulated completion and a field goal try.
const wxSim = (G, air) => wxRule(G).pc * (1 + Math.max(0, air) * .03) + Math.abs(wxPush(G)) * Math.max(0, air - 10) * .00024;
const wxFg = (G, d) => G ? (wxRule(G).kick + Math.abs(wxPush(G)) * .005) * clamp((d - 20) / 20, 0, 1.4) : 0;
// ---- the forecast in words and a small picture ----
const wxWords = f => f.dome ? 'Indoors, no wind' : `${WX[f.k].n}, ${Math.abs(f.w) < WX_CALM ? 'light wind' : `${Math.abs(f.w) > 17 ? 'strong ' : ''}wind ${Math.abs(f.w)} mph`}`;
const wxMeans = f => [f.k === 'clear' ? '' : 'Slippery ball, sharp cuts can slip', Math.abs(f.w) < WX_CALM ? '' : 'Deep throws drift'].filter(Boolean).join('. ');
function wxIcon(f) {
  const px = (k, a) => a.map(([x, y, w = 1, h = 1]) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${k}"/>`).join(''), cloud = px('#c9d6e4', [[4, 3, 6, 1], [3, 4, 9, 1], [2, 5, 11, 3]]), breeze = px('#c9d6e4', [[1, 5, 10, 1], [10, 3, 1, 2], [8, 3, 2, 1], [3, 8, 11, 1], [13, 9, 1, 2], [11, 11, 2, 1], [1, 11, 7, 1]]);
  const art = f.k === 'rain' ? cloud + px('#6fb7ff', [[4, 9, 1, 2], [8, 9, 1, 2], [11, 10, 1, 2], [6, 12, 1, 2], [9, 13, 1, 2]]) : f.k === 'snow' ? cloud + px('#ffffff', [[4, 9], [8, 10], [11, 9], [6, 12], [10, 13], [3, 13]]) : Math.abs(f.w) >= WX_CALM ? breeze : px('#ffd23f', [[5, 4, 5, 7], [4, 5, 7, 5], [7, 1, 1, 2], [7, 12, 1, 2], [1, 7, 2, 1], [12, 7, 2, 1], [3, 3], [11, 3], [3, 11], [11, 11]]);
  return `<svg class="wxi" viewBox="0 0 15 15" width="24" height="24" shape-rendering="crispEdges" aria-hidden="true">${art}</svg>`;
}
// One line for the page that shows your next game. Nothing once the game is played.
function wxLine(g) { if (!g || g.hs !== undefined || L.phase === 'off' || L.phase === 'pre') return ''; const f = wxOf(g.h, g.a), m = wxMeans(f); return `<div class="wxline">${wxIcon(f)}<span><b>${wxWords(f)}</b>${m ? `<small>${m}</small>` : ''}</span></div>`; }
const wxNow = G => ({ k: G.wx || 'clear', w: G.wind || 0 });
