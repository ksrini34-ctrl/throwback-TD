# Historical release notes

These notes preserve the original build sequence. Duplicate legacy numbering is identified explicitly; forward releases use increasing version numbers.

## Historical Career Mode Update (legacy label: 2.0.0)
This release continues from version 2.1.0. The name was reset on purpose, so an earlier build further down carries the same number. Saves from 2.1.0 open here and keep playing.

**Always on, in every mode.** Weekly goals, player development, aging and decline, relationships, injuries that leave a mark, rankings and career history run in Franchise, My Career and Coach Career, for your players and every computer player. Body, technique and football IQ move separately, gains shrink near the top, and players peak at different ages. A save that had any of this turned off gets it back when you open it, with a note.

**What you choose.** Two switches, Storylines and Off the field, plus how hard games, keeping your job and growth should be. Change any of it later in Settings.

**My Career (quarterbacks)**
- Weekly goals from the opponent, scheme, expectations and career stage. The grade covers execution, decisions and pressure downs, and a run-heavy game counts for less.
- The head coach decides who starts, and you can be benched. Coordinator, receivers, team leader and agent change play-calling, ratings in games, offers and money.
- Rookie ratings follow the round, yours and the computer's: about 80 overall in round 1, 73 in round 2 and 70 in round 3, against about 77 for a normal starting quarterback. Potential is a separate choice, from Backup to No limit. Other modes keep their draft classes.
- A first-round pick starts right away. A second-round pick has a three-day camp competition when storylines are on, and starts when they are off. A third-round pick always has to win the job in camp. Whoever loses sits for 3 to 5 weeks.
- Simulated teams in every mode throw about 32 times a game and run a little more often than that. Teams that lead run more.
- Each attribute has a personal limit, upgrades get more expensive, and age takes the body before the head.
- Three offseason blocks a year. Endorsements depend on public image.
- All-time quarterback rankings, highlights, retirement, Hall of Fame vote and a possible retired number.
- Unlimited is a test player. You set every rating with no point limit, at any time, on the Ratings page. He does not develop, age or get worse. The rest of the league does.

**Coach Career**
- Five menu buttons: Home, Team (plan, develop, schemes, roster), Career (job, people, legacy), League, Settings.
- Jobs open when teams fire, lose or promote someone, for you and for every CPU coach. Interviews, offers, demotions and firings follow results and reputation.
- A position coach develops his unit, a coordinator owns the offense and its weekly plan, a head coach hires staff, delegates and answers to the owner.
- Eight-week development plans can break through, level off or fail.
- Scouting reports and game plans change both simulated and live games.
- Reviews compare you with what this roster should have done.
- The GM decides on personnel. You can argue, and he remembers.
- Record by job, coaching tree, Hall of Fame. A career position coach can get in.

**Franchise**
- Coaching and GM office are separate. Coaching holds schemes, lineup, carries, growth, mentors, health and staff. GM office holds trades, the trade block, free agents, contracts, the draft and team needs.
- The trade block is highlighted in the GM office and first on the Trades page.
- Three goals for each game. Meeting them moves your reputation a little.

- God mode (setup, Settings or GM office) has four powers, each off until you pick it: edit contracts, edit ratings, sign any free agent to any deal, force trades. The cap and roster limits still apply before a game.

**Every mode**
- Storylines grow out of real events: position battles, returns to a former team, record chases, hot seats, breakouts, former assistants.
- Body, technique and football IQ grow and fade separately for every player in the league.
- Short biographies on every player profile.

**What changed on purpose:** in the two career modes, games you simulate now follow career difficulty, not gameplay difficulty. In 2.1.0 the default setting gave your team about three extra wins a season. Franchise games are unchanged.

### Order this was built in
1. Setup screen and difficulty. 2. Coaching carousel. 3. Weekly goals and evaluations. 4. Development and aging. 5. Separate coaching jobs. 6. Storylines. 7. Relationships and the GM. 8. Game planning. 9. Personal life and legacy. Rules live in `js/universe.js`, `js/coaching.js`, `js/qblife.js`, `js/goals.js` and `js/storylines.js`; the Unlimited player and God mode in `js/powers.js`; `js/fit.js` keeps short labels on one line; screens in `js/careers-ui.js` and `css/career.css`.

### Better left for a later version
- Trade requests in My Career, and firings in the middle of a season.
- A year out of football between coaching jobs.
- My Career for other positions, and a player who becomes a coach.
- Defensive position coaches and defensive coordinator as playable jobs.

## Version 1.3.0
- You are the permanent head coach and general manager of your original franchise; no job changes, firings, or personal contract renewals.
- Offensive and defensive schemes are your decision. Coordinators retain development and general football benefits, not scheme-fit modifiers.
- NFL-style finalist ballots and a Protector of the Year award restricted to qualifying offensive linemen.
- AFC/NFC Pro Bowl picks, alternates and a playable classic all-star game; annual award presentation.
- Expanded league leaders with category filters, qualified percentage/rate stats and ranked tables.
- Required decision prompts and offseason checkpoints, including re-signing, free-agency results, the draft clock and draft-class recap. Explicit delegation remains available.

For an existing franchise, export a backup from the previous version and import it here. Back up regularly: browsers may limit or clear local storage. Open the extracted `index.html` or host all files on a static server.

## Historical three-mode build (legacy label: 2.0.0)
- Franchise retains the permanent GM/head coach role from Version 1.3.0.
- My Career: create a QB using one of four skill budgets, see draft projections change, choose a club or enter the draft, sign contracts, train, play offense and build a personal career. The computer controls personnel and defense. Personal-life events are optional.
- Coach Career: start at age 35 as QB, RB or receiver coach, offensive coordinator or head coach. Develop your group, set or recommend schemes, work toward promotions and take control of assigned games. The computer handles GM duties.
- Head coaches control offensive play and game-management/defensive calls; defense uses the existing simulation engine.
- All career modes save locally. Older franchise backups remain importable; keep copies of saves before upgrading.

## Version 2.0.1 — Player rating and athleticism rebalance
- Technical ratings are position-relative NFL skill deciles; a low number represents a lower-ranked professional, not a novice. Gameplay uses a compressed professional ability range.
- Speed is shared by every position, including linemen and kickers. Agility and strength also use common physical scales. Fast deep threats and elusive backs top the speed distribution; heavy IOL and interior DL are slower and stronger. Edge rushers remain distinct.
- Athletic profiles are not tied to star rating: faster backups and highly skilled slow players are possible. The same speed maps to the same base sprint velocity and estimated 40-yard time at every position. Difficulty, fatigue and injuries can affect game speed.
- Football ability still drives positional overall rating. Training athletic attributes is slower and subject to individual ceilings. QB creation allows any attribute as low as 1 and previews estimated 40-yard time.
- Existing leagues migrate generated attributes once on load; created career QBs retain their explicitly chosen ratings. Career stats, contracts, and teams do not reset. Estimated ratings and forty times are game-balance values, not exact scouting measurements.

## Version 2.1.0 — Dynasty update
- **Franchise dynasty:** Front Office → Dynasty. Permanent-coach record, winning percentage (ties count as half a win), championship banners, division/conference titles, playoff appearances, yearly results, Hall of Fame / club legends, career leaders, record seasons, and draft-class history. League and existing record books remain available.
- **Draft day:** a compact live strip, detailed tracker, recent selections, publicly ranked prospects, falling prospects, steals/reaches, calibrated occasional trade-down offers, per-pick scouting-based grades and required class recap. Re-evaluation after at least three seasons uses actual career peak versus draft round. The three-round draft and private scouting visits are unchanged.
- **Development:** existing potential and annual ceiling variation are retained; hidden, modest individual development-rate differences add unpredictability without guaranteed superstar traits. Physical attributes keep 2.0.1's common athletic scales.
- **Media:** actual matchups, standings, streaks, emerging young players, former-team matchups, deadline speculation, combine sleepers and championship coverage. Routine stories remain optional.
- **Rival GMs:** six distinct philosophies modify contract retention and bidding, draft choices, trade valuations and pick spending. Existing contention/rebuilding decisions remain dynamic; franchise QBs and future capital are harder to pry away. Duplicate, invalid, and over-cap trade assets are rejected.
- **Offseason:** required review, retirement notices, staff/schemes, scouting/combine, franchise tag, re-signing, three free-agency waves, draft, undrafted signings, camp report and final roster deadline. Calendar is available from Front Office. You may pass stages without making deals, but cannot start a season with an illegal roster. Delegation remains available.
- **Compatibility:** same local-storage save slots and backup format. Existing complete yearly results and saved record books are preserved. New club totals are exact from the update onward; older compressed career rows or mid-season trades may prevent full attribution of pre-update statistics. Pre-update draft picks have retrospective results but no fabricated initial grade.
- **Scope:** no separate visible development tiers, defensive coordinator career mode, or optional preseason games added. My Career and Coach Career retain their existing mode-specific calendars. Trade rumors are speculation, and draft evaluations are intentionally subjective.

### Run the tests
With Node.js 22+ (no dependencies), from this directory:
- `node tests/careers.cjs` — the career update: firing and the way back, benching, retirement, the two switches, aging and development in all three modes, weekly goals, real 2.1.0 saves from all three modes, league balance. Add `jobs`, `market`, `bench`, `end`, `off`, `old`, `league`, `rookie`, `dev`, `goals`, `test`, `god` or `menu` to run one part.
- `node tests/engine-smoke.cjs` — franchise lifecycle, migration of a pre-2.1 state, awards, Pro Bowl, draft uniqueness and grades, stage rendering, roster validation and career-mode game smoke tests.
- `node tests/long-sim.cjs 50` — full simulated franchise generations, checking postseason awards, Pro Bowl, calendar, permanent coach, roster count, cap, finite ratings and serialized save size after every complete year. The full run may take several minutes.

### Release QA results (2.1.0)
- Core-engine continuous simulation: 50 seasons (2026–2075), 13,600 regular-season games plus all playoff/postseason and offseason cycles. 50 draft classes; three championships for the automated franchise.
- All 32 teams passed the end-of-cycle cap and roster assertions in all 50 seasons (maximum salary-cap accounting 185.0M, maximum five reserves and 24 active players).
- League mean player rating: 2.93 → 3.08 stars; 4.5+ star players: 23 → 20; mean combined score 43.1 points/game. No runaway rating inflation in this sample.
- Raw serialized league size: 917,258 → 1,315,025 bytes (actual browser save is smaller after rounding). This is one stochastic league, not a guarantee of every possible seed.
- Separate interactive-cycle test with manual franchise control, real v1.3.0 migration and invalid trade tests passed. A prior v2.0.1 browser save also loaded correctly. Real desktop and 390×844 mobile-size Chrome layouts were checked. Draft-day acknowledgement, individual grade, delegation, class recap, camp and over-cap roster block were exercised interactively.

## Version 2.2.0 — Polish update

New presentation settings (theme, receiver nameplates, advanced movement,
stadium atmosphere, broadcast presentation, reduced motion, volume channels),
save naming and management, depth chart and player comparison, league hub,
franchise history snapshots, career development, biographical choices, coaching
unit comparison and simulation checkpoints.

**Controls:** Shift or the Sprint button to accelerate; X or Slide after
scrambling with the QB. There is no bullet-pass control. Existing playbook and
contract logic are unchanged. Advanced movement is optional. All career save
slots continue to use the original storage keys; export backups before upgrading.

Historical tracking starts when this build records games and seasons. Existing
legacy history and career records remain available. Older saves may not have a
creation date. Detailed league box scores are retained for the four most recent
weeks plus your own regular-season games. Season simulation stops at mandatory
decisions and phase changes rather than bypassing offseason rules. Depth swaps
are between starters/reserves at the same position, not arbitrary substitutions.

The player-to-coach handoff, optional coaching gap year, fully unique stadium
architecture, and additional postgame/gang tackle cinematics are not yet added.
The rendering and control changes have not been tested interactively in a real
browser in this environment; the provided Node engine and menu tests cover
the underlying simulation and new view generation.
