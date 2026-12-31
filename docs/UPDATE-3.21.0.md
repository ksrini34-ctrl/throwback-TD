# 3.21.0 — Trade Finder and Target Packages
- Search-scoped roster index, cached raw attributes/values and draft-slot projections. No stale values between trades or roster changes. Offer evaluation and package requirements are unchanged.
- Shortened finder debounce from 350 to 70 ms. The same search works across computer opponents in both local and online franchises.
- Find a player: searchable by name, team or position, with sort by overall and calculated trade value; click a target to generate packages for that exact player.
- Find packages: bounded, multi-asset search evaluates singles and several promising combinations through six total assets. It returns up to eight legal packages, including picks-only, players-only, mixed and fewest-asset alternatives where found. Keep a selected offer or replace it. Protect any available player or pick.
- All accepted packages pass the actual trade evaluation and ownership, injury, cap, deadline, roster and online checks. A close but rejected offer is clearly labeled; the UI never submits a deal automatically. Human online managers approve their own trades.
- Search is heuristic, not an exhaustive global optimizer. No result does not prove no possible deal. If found, the nearest legal rejected package and common blocking constraint are shown.
- No changes to the 3.20 valuation coefficients or injury settings. Online rule version stays 15. No server deployment needed for this UI/search revision.
- Run `node tests/target321.cjs` for speed, valid packages, filters, protected assets, locks, and preview-only behavior. Real browser visual checks were not available.
