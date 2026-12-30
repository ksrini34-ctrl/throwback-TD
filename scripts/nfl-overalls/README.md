# Overalls of the real NFL players
1. Put the nflverse files into /tmp/nfl (the names are at the top of model.py): players, stats 2024 to 2026, advanced stats, snap counts, contracts, rosters.
2. `node bios.cjs` writes the game's roster to /tmp/nfl/bios.json.
3. `python3 model.py` gives every player a score within his position: production, this season, best year, honors, contract or draft slot, snaps.
4. `python3 ovr.py .4` turns rank into an overall, applies the calls made by hand (H) and writes js/nfl-ovr-data.js.
The game then moves a player's skills until his overall is that number (nfl306Solve in js/nfl250.js).
