# Cleaning up the layers

The game is 184 scripts in one shared scope, loaded in the order of index.html. New work was mostly added as a new file that changes functions of earlier files
(`{ const old = render; render = function () { ...old()... }; }`). Before the cleanup 597 functions were changed after they were made, 1,123 layers in all; after step 1 it is 546 and 1,042.

Look before touching a function: `NODE_PATH=$(npm root -g) node scripts/layers.cjs render` names every layer, first to last. Without a name: a summary. `--dead`: what nothing can reach.

## Rules
- No rule, number, save field or page changes in a cleanup step. Online leagues replay the same moves on every device, so dice must be rolled in the same order and version checks (`L.gv`, `L.tv`, `TL_V9`, move versions) stay.
- One function family per commit. `tests/same-game.cjs` against the version before must say SAME for all six careers, and `tests/same-plays.cjs` for anything on the field; for online files also run the matching `tests/ol*-browser.cjs`.
- The order of the layers is the order they run in. Merge from the first file down, never by guess.
- Two traps found in step 1: the title page is drawn several times while the files load, so early versions of `v2ModePage` are used; and the order of the keys in `LG` is the order of its tabs.
- A name kept as `let x; // made in js/y.js` marks where a function used to be made and where it is made now.

## Steps
1. Done, on a branch: out go 134 functions that were replaced whole or never used (about 110 KB). A press on the title page while files still load waits for the rest.
2. After the phone thread lands: draw the title page once, when everything is loaded. Then the three old `v2ModePage` layers can go, and `v2ModePage`, `titleScreen`, `v2SavePage` become one page each.
3. After the phone thread lands: `render`, `screen` and `Menus.back` (15, 6 and 19 layers) become one function each with a list that files add themselves to. Pages by mode follow: college (`collegeHub`, `c270CollegeHome`), career (`v2Home`, `v2Setup`, `v2HistoryBase`), exhibition (`r23ExScreen`).
4. After the long-run and difficulty threads land: `createLeague`, `updateLeague`, `finishWeek`, `bookResult`, `startOffseason` (14, 20, 10, 12 and 9 layers) become an ordered list of named steps in one file. Highest risk: old saves and dice order.
5. Field: 15 functions of field.js have taken in 25 layers from tricks, situations, trenches, clips, release23, tt303, tt304-game and v2 (`F.dead` had five; the old body is now `F.whistle`). `tests/same-plays.cjs` plays eight whole games in both versions and says SAME. Still layered: drawing, camera and start (after the phone thread), `F.update` (after the online thread), `Game.*`, and the sim (after the long-run thread).
6. After the online thread lands: `olSim`, `olMake`, `olWhy`, `olPage`, `olGm`, `olApply`. Each needs two-person tests, and a league half way through a season from the live version.
7. Last: files named after versions (patch232, preview270 to 272, release23, tt303, v302, ...) are split into files named after what they do. index.html, sw.js and api/_game.js change together.

Steps 2 to 7 wait for the threads named, one release each, so a fault can be traced to one step.
