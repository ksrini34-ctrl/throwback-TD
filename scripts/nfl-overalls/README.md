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
