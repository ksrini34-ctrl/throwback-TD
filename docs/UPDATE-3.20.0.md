# Throwback TD 3.20.0 — Management update

## Trade valuation

A single formula in `js/tradelogic.js` computes player trade points whenever any screen, trade finder, AI team, or counteroffer requests a value. It does not look at names, player IDs, NFL reference IDs, hand-assigned trade values, or named-player exceptions. It uses real game attributes and potential, not a separate trade rating.

For each of the next four seasons:

- Quality = max(0, (projected overall − replacement overall) / (97 − replacement overall)) ^ 2.65, capped at 1.12 before exponentiation.
- Football points = 95 × quality × position weight × age factor × contract control × season weight.
- Season weights: 40%, 26%, 20%, and 14%. Projected attributes move toward potential gradually while the player is young.
- Position weights are relative to replacement availability; QBs command a premium and RBs/kickers command less.
- Age factor uses a continuous position-specific decline curve. Youth adds a small, continuous premium.
- Contract control gives a team more value for seasons already under contract (uncontrolled seasons count 55%).
- Contract adjustment reflects salary versus the in-game market, remaining term, and an additional burden for expensive deals. Contracts can have negative value.
- The health factor reduces positive value for an active injury, by up to 30%.

Trade points are not overall ratings, and their scale is shared with draft picks. Pick values use projected draft position and future-year discount; a typical middle first is about 52 points. Existing trading-team needs, rebuild/contend stage, cap rules, package discounts and difficulty are still applied when deciding whether to accept. Base points displayed in the trade builder intentionally do not include those team-specific adjustments.

## Injuries

All random injury rolls (including QB contact, in-play injuries, and postgame injuries) run at 40% of the previous probability. Serious injury types with a minimum recovery of 10 weeks or more have half their former selection weight. Durability, fatigue, rehabbing and playing injured still matter; injuries can still be disabled in online settings. Historical IR snapshots and injuries already recorded in saves are not silently removed.

## UI

- Calmer team-color accents, less heavy borders and clearer hierarchy on management pages.
- Trade table has base point totals and calculated per-asset point values; salary remains visible.
- Empty trade slots use smaller action buttons. The office rail drops redundant descriptions.
- Franchise home shows a shorter schedule strip and collapsible team leaders.
- Title menu tiles, career panels, team headers and offer cards share the same restrained surface treatment.

## Compatibility and testing

Offline saves use the new formula automatically. Online leagues carry a trade-rules version so historical moves can replay using their original rules. New leagues use rules version 15. For an existing hosted league, apply the included Supabase schema update for the new upgrade move (320), or have the commissioner advance it using the updated game. The live service was not redeployed here.

Run `node tests/formula320.cjs` to verify current formula invariants, injury tuning, online version gating and trade table markup. The pre-existing legacy trade regression retains its original rules. The full engine smoke test, injury reserve test and patch232 regression passed during development. Browser visual testing requires a working Chromium installation (unavailable in the editing environment).
