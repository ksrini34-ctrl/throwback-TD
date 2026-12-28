# NFL and College review — December 28, 2026

Data checked against the December 28, 2026 nflverse files (weekly rosters, injuries, player stats, contracts), ESPN depth charts through nflverse, NBC Sports' post-Week 16 playoff picture, and CBS Sports' 2027 first-round order. All before Giants at Lions on Monday night.

## Matched
- All 928 players: right team, on the roster in Week 16. Season passing, rushing, receiving, sack and interception totals identical.
- Records, seeds 1–16 in both conferences, and clinched or eliminated labels.
- 2027 and 2028 first-round pick owners, including the conditional Dallas/Green Bay pick. Second- and third-round trades were only partly confirmed.
- 927 of 928 players have a matching active contract. Individual 2026 cap hits were not re-checked one by one.

## Changed
- Running back, receiver and tight end ratings are pulled 65% toward each player's overall evaluation, other positions to within 0.6 stars. Fullbacks no longer rate or play as lead backs. Untouched new saves get the new ratings; careers under way keep theirs.
- `js/nfl305-data.js`: 19 real backups who replace unnamed fill-ins in Jump into today. Each takes the place of the team's least valuable reserve.
- Riq Woolen and Josh Jobe added to the injury list; 104 newer player photos; ages as of December 28.
- After 2026, computer teams split carries by rating and fatigue.
- College rankings weigh opponents by program strength; draft boards use position value; juniors declare by draft stock; the Heisman considers team success; program prestige drifts back toward its starting level.

Test: `node tests/nflcollege305.cjs`

## College draft and the move to the NFL (played in Chromium)

Five college quarterbacks were played by clicking from freshman year to the draft (first round, second round, undrafted). Three of them then went through an NFL season. The declare page, draft card, contract, training camp, reload and career history all worked. Fixed: the drafting club was picked by its position in the team list, so one club always held the same pick. The weakest club now picks first.
