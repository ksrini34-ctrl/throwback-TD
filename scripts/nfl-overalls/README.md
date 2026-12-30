# Overalls of the real NFL players
1. Put the nflverse files into /tmp/nfl (the names are at the top of model.py): players, stats 2024 to 2026, advanced stats, snap counts, contracts, rosters.
2. `node bios.cjs` writes the game's roster to /tmp/nfl/bios.json.
3. `python3 model.py` gives every player a score within his position: production, this season, best year, honors, contract or draft slot, snaps.
4. `ovr.py` (first set, gone) turns rank into an overall, applies the calls made by hand (H) and writes js/nfl-ovr-data.js.
The game then moves a player's skills until his overall is that number (nfl306Solve in js/nfl250.js).

## Second set (December 30, 2026): the 2026 season drives it
`out.py` (players out for the year) → `bios.cjs` → `model2.py` (takes the data part of `model.py`; 2026 counts up to about 84%, earlier seasons fill in for
missed games) → `ovr2.py -w` (rank to overall with a wide gap, writes `keep.json` and the `NFL_OVR` line of `js/nfl-ovr-data.js`) → `out.py x` (keeps
only the players in `keep.json`). Only Pat Surtain II and Jaxon Smith-Njigba are set by hand (`H` in `ovr2.py`). `ovr.py`, which made the first set, is gone.
Never change `NFL_OVR1`: saves with the first set need it. The refs in `out.py` (2700 and up) are in saves too. Online leagues under way took this
set once, on KS's word; a later set must leave them alone.

## Third set (December 30, 2026): balance
KS found the ratings inflated and too much about this one season, and pointed at Madden's balance of overalls. Two changes:
- `model2.py`: 2026 counts up to 56% (50% for corners and safeties, 52% for linebackers) instead of 84%. Paid veterans without any numbers go by their contract.
- `ovr2.py`: rank to overall follows the shape of Madden NFL 27 by position (`M`, from the position lists on maddenratings.com, only how many players sit at
  each number, never who). Below 87 it falls a third faster, because KS wants backups and mid players clearly behind.
42 players at 95 or better instead of 84, about 100 at 90 or better instead of 175. `NFL_OVR2` is the second set: saves and online leagues move from it
(KS allowed the online ones for 3.8.0). Players KS moved by hand are in `H`. `keep.json` got 2711, 2749 and 2968.

3.8.1 (version 309): KS set Jalen Ramsey 89, Nick Cross, Amik Robertson and A.J. Terrell 84. `NFL_OVR3` keeps their 3.8.0 numbers, because online leagues
under way stay on 308. A later set needs `NFL_OVR3` to hold every player it changes (the 3.8.0 number) and a full `NFL_OVR4` for this one.

3.9.0 (version 310): KS set Derrick Brown 90, run stopping first (`NFL_BEST`). `NFL_OVR4` has his 3.8.1 number. Online leagues under way got 310 on KS's word
(the "up" move with v 309, `L.rt` 310).

3.9.1 (version 311): Nick Cross moved to safety at the same 84. `NFL_WAS` says for every set since 308 who differs from a later one; add 311 there for the next change.

3.9.2 (version 312): KS set Justin Jefferson 97, for leagues under way too. He and Nick Cross get exactly their number there (`NFL_EXACT`), except when a
commissioner has set them by hand. The next change adds 312 to `NFL_WAS`.
