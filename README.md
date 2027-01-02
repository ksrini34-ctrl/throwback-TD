## 4.4 (build 4.10.11): a fair "Sim the rest"

"Sim the rest" of a game is won about as often as skipping it, at every difficulty. SIM_REST in js/sim.js. Games you play are unchanged. No database step.

## 4.4 (build 4.10.10): My stats opens again

My stats in My Career failed since build 4.10.6, because the playoff numbers were asked for but never read. No database step.

## 4.4 (build 4.10.7): more varied simulated games, award winners before awards night

- Games the computer plays by itself (NFL) are closer to real scoring and vary more: shootouts, slugfests and upsets. See SIM_REAL in js/sim.js. Online leagues use it from their next sim.
- When the regular season ends the award winners are shown, and the league pages list them. Awards night still comes later.

## 4.4 (build 4.10.6): Real NFL My Career, 2028 draft class, Pro Bowls and My awards

My Career can be started in the real NFL, drafted in 2027. The 2028 class is real. Pro Bowls show on the awards pages and My Career has a My awards page. After "Go for it" you can still punt or kick before the snap. Tapping a button no longer jumps the page to the top. No database step.

## 4.4 (build 4.10.5): edges dim under pressure

Under pressure only the edges of the screen darken; the middle of the field stays clear.

## 4.4 (build 4.10.3): online fixes
- Everybody is told when the commissioner moves the week on.
- The "simmed automatically" note on the online home page opens the schedule.
- No "something went wrong" if an online exhibition lobby repaints while the game is still loading.

## 4.4 (build 4.10.2): faster passes, pressure as a dim screen

Passes fly faster and defenders break on them sooner. Pressure shows only as a darkened screen: the blitz look, weak-side marks, rings, arrows and callouts are gone.

## 4.4 (build 4.10.1): the big update

- Draft night: pick-by-pick reveals, trade offers, trading up and grades. Malachi Toney and Caleb Hawkins in the 2028 class, Jesse Legree in 2029.
- Fantasy draft: queue, draft board, grades, and more commissioner powers online (needs supabase/draft-boss.sql).
- On the field: tight flats, costly checkdowns, the defense adjusts to what you keep calling, pressure warnings.
- Game day: a report after the game, play hurt or sit, one-bar scoreboard. New sound and crowd, prime time nights.
- Online: 4 weeks of box scores, games open from the home page, record book, new commissioner tools.
- Rivalries, coaching carousel and team plans. Season calendar, team badges and colors, no more ticket prices, simpler settings.

## 4.4.0 (build 4.9.9): Run the ball

Run like a real team (about 4 calls in 10) or the defense gets much harder. Quarterbacks and receivers on very pass-heavy teams count for less in MVP.

## 4.3.9: Surer tackling in the secondary

Cornerbacks and safeties miss far less, are harder to break tackles against and give up fewer yards after the catch and on long runs. Ratings are unchanged.

## 4.3.8: Scout choices online

In online leagues each team now has three scouts of its own. Point each at a prospect and choose film, a pro day or the medical. What they find is private.

## 4.3.7: Team and Scouting pages

The roster is now the Team page: a depth chart you can reorder, with carries, schemes, practice and health beside it. A new Scouting page holds the scouts (each can work film, a pro day or the medical), the draft board and mentors. Building, renovating and moving a stadium cost nothing.

## Version 4.3.4 (build 4.9.3): coverage in the box score

Linebackers and defensive backs show catches allowed, throws at them, yards and touchdowns in the box score (`boxLine` in js/box.js).



## 4.3.6: Same potential range, different outcomes
- Each place in a draft class has one potential range in every league; each league rolls where the prospect lands in it. Unscouted boards show the range.
## 4.3.5: Stronger first round in the 2027 class
- Jeremiah Smith is 91 now and can reach 99. Made-up classes follow the same picture, and a league with far too many players at 80 or better comes back down when opened and once a year. First rounders are better, third rounders weaker, with some variance. Leagues that already have the class, online ones too, are re-rated when opened.
## Version 4.3.3 (build 4.9.2): pixel font and old box score back, players chat

The pixel font is used everywhere again and the box score pop-up looks as it did before 4.3. In an online game both players can type in the chat (the one with the ball between plays), and what the two players write is highlighted. No database change.

## Version 4.3.2 (build 4.9.1): redo a game

Online leagues: on Commissioner, Scores, a game of this week that was played or started has "Redo game". Its score, stats and injuries are removed, nothing goes in the log. Run supabase/redo.sql once.

## Version 4.3.0 (build 4.9.0): new look

Every mode has the same pop-ups and buttons (Back left, main action right, Escape closes), a Next bar on home with the rest under More, one potential bar, and trades that lead with what the other team thinks he is worth. Phone buttons are at least 44 px and online leagues look like single player. Code: js/uipass.js, css/uipass.css. No rule, rating or database change.

## Version 4.2.8 (build 4.7.8): quarterback arms and accuracy, new potential

Real quarterbacks have hand-set arm and accuracy, and every player has a new potential. Online leagues under way get both (league_up in supabase/schema.sql, v 321).

## Version 4.2.7 (build 4.7.7): variety matters, better scrambling

Lean on passes, runs, one back or your quarterback's legs and the defense sits on it. Quarterbacks get away more often and run farther.

## Version 4.2.5 (build 4.7.5): defenses adapt and give up fewer yards

Keep feeding one receiver and the defense doubles them and fights harder for the ball. Defenses give up a bit less after contact and after the catch.

## Version 4.2.4 (build 4.7.4): game chat like a stream

Messages in an online game lie small in the top right corner. People who watch, the player without the ball included, type through a bubble in the bottom right. Spaces can be typed now. js/ingame-chat.js, tests/gamechat-browser.cjs. No database step.

## Version 4.2.3 (build 4.7.3): fairer MVP ladder

Tight ends are measured against receivers, on the same scale, for MVP, Offensive Player and Offensive Rookie of the Year. Better receiving stats rank higher.

## Version 4.2.2 (build 4.7.2): checkdowns to running backs gain much less after the catch

When two people meet in an online league, either one can hand their team to the computer for that game, and the commissioner can do it for anybody (Commissioner, Computer control). The other one then plays against the computer. js/olcpu.js, tests/olcpu-browser.cjs. Database: `live_open` and `league_cpu_side` in supabase/schema.sql.

## 3.22.0 — Player acquisition and friends

Direct player trade packages, friend DMs, invite banners and an all-new free agency browser. [Release and deployment notes](docs/UPDATE-3.22.0.md).


## 4.2.9: Real 2027 draft class, with photos
- In every NFL league that is in the 2026 season and has not reached its draft, new or existing, the 2027 class is 150 real prospects: `js/prospects27-data.js` (list, sources, how to refresh) and `js/prospects27.js`. Photos are real (ESPN). Ratings are made up and differ a little by league. Online leagues get it when opened (4.2.10), the same on every device. Later classes are made up as before.
- Check: `tests/prospects27-browser.cjs`.

## 3.21.0 — Trade Finder

Faster trade searches and target-player package builder. See [3.21.0 notes](docs/UPDATE-3.21.0.md).

## 3.20.0 — Management update

Dynamic trade valuation, reduced injuries, and cleaner management screens. See [3.20.0 notes](docs/UPDATE-3.20.0.md) for the formula, balancing and compatibility details.

# Throwback TD

A football game with a deep general manager mode. Plain HTML, CSS and JavaScript: no build step, no server, no accounts. Open `index.html` to play on your computer.

## Version 3.19.0 — Buying and selling teams more aggressive in trades

- Buying teams pay more for veterans and young players and spend picks more easily; selling teams let go of veterans aged 27 and up for less, and sell their picks for more (`TL` in js/tradelogic.js, KS 2026-12-31).
- Online: `L.tv` 10, "up" move v 315. Online leagues from 3.13.0 and older keep the old prices (`TL_V9`), so trades made before replay the same. Run `league_up` from `supabase/schema.sql` once the live site serves this version.

## Version 3.13.0 — Exhibitions with friends

- An online exhibition has the setup of one on this device: NFL, fictional, college or a saved league's rosters, uniform and starters for each player, occasion, weather, time of day, style, length and difficulty. A saved league stays on the host's device.
- Tournaments with friends (4 or 8 teams, code or invite). The computer takes the free teams. All rosters are stored once at the start. The service keeps the bracket; games between computer teams are simmed by whichever device looks first.
- Exhibition challenges show friends' stars, best results and playoff titles. Results kept on a device go to the first account that signs in there.
- `js/exonline.js`, `css/exonline.css`. Run `supabase/exhibition.sql` once, after `schema.sql` and `friends.sql`. It only adds. Test: `tests/exonline-browser.cjs` (`ONLY=1`, `2` or `3` for one part).

## Version 3.13.0 — The lines matter more

- A lineman's distance from an average starter now counts more: `TRENCH` and `trenchEdge()` in js/sim.js, used in js/field.js (each block, how fast a free rusher gets home) and in `sideUnits()` for simulated games.
- Set so that a normal matchup plays as before on every level. Measure it with `node tests/lines.cjs field 480` and `node tests/lines.cjs sim 0 960`.
- Ratings, prices and saves are unchanged. Online, only games simulated from now on differ; saved results are never replayed.

## Version 3.12.0 — KS's trade logic, picks priced after real NFL trades

- `js/tradelogic.js` (all numbers in `TL`): contending, buying, selling and rebuilding teams each see veterans, young players and picks their own way; needs, positions they are set at, contracts from -28% to +28%, 10% off a pick per year, draft week, division rivals, three pieces for one star, at most two picks of one round, firsts for veterans, quarterbacks of contenders in the season.
- A first is about 38 late, 52 in the middle and 89 at the very top (it was 66, 90 and 152), a second 25, a third 12. The part of a player's price above 50 counts for about half (`TL.TOP`), because a star costs one first and a bit in real trades and the very best cost two firsts and more.
- Every no has a reason (`tradeNo`) and a counteroffer (`waysToYes`): a pick more, a better pick, or one of their bad contracts. Trades between computer teams (`tlSell`, `dumpDeal`) follow the same rules, within 5%.
- Buying and selling teams are more aggressive (KS, 2026-12-31): a buyer spends its picks for 15% less, a seller lets a veteran go for 15% less, buyers pay more for players, sellers want picks more.
- Online: `L.tv` 9, "up" move v 314. At release run `league_up` from `supabase/schema.sql` once the live site serves this version, not before.

## Version 3.11.0 — Scrambling, coverage and dynamic ratings

- Scrambles: the quarterback looks for the way out again and again while he is behind the line and runs to it at full speed, and he can spin off the first man who reaches him back there, more often with good agility (`SCR`, `escape`, `breakOut` in `js/field.js`). Down the field he no longer runs faster than his rating. Test: `node tests/scramble.cjs`.
- Coverage: touchdowns allowed (`tda`) and the passer rating allowed (`coverRate`) are new columns in the coverage stats. Yards saved against an average defender (`coverSaved` in `js/sim.js`) count in the game score of defensive backs and linebackers and in the defensive awards.
- Dynamic ratings: a player's overall moves up to 3 points by how he has played lately, against what is normal for a player of his level (`js/form.js`, `hotPts` and `ovrNow` in `js/data.js`). It counts in games. Contracts, trades, depth charts and growth go by `raw()`, without it, so online trades replay as before. It starts from zero every season. Test: `node tests/form.cjs`.
- Online: every league has it with the next games played. No database step.

## Version 3.10.1 — No more sack and crash at the snap

- Some browsers round the time of a frame, so two frames can have the same time. The field divided by that zero, nobody had a place any more, and the quarterback was sacked at the snap before the game broke. `F.update` in `js/field.js` now skips such a frame. Test: `tests/sameframe-browser.cjs`.

## Version 3.10.0 — Online leagues move on at set times

- League settings, Automatic progress, Days: every X days at one or more times of the day (up to 8), from a first day. One step at each time. Hours works as before, and so do schedules made before.
- `league_auto_times`, `robot_next` and three columns in `supabase/auto.sql` (run it again, it only adds). The times are kept with the commissioner's time zone, so summer time does not move them. Everybody sees the next step on their own clock.

## Version 3.9.9 — A star and a first for a better star, in every league

- The deal above also goes through in a league under way (`starSwap` in `js/tradevalue.js`): a player you traded for this season is marked down 3% instead of 7%, buying and contending teams take firsts at nearly full price, and a team asks nothing extra for its star when another star comes back.
- Online: `L.tv` 8, the "up" move now has `v: 313`. Run `league_up` from `supabase/schema.sql` when this goes live.

## Version 3.9.8 — Friend requests in online leagues

- Another manager's team page and the managers page have a button that sends that manager a friend request. It says so when you are friends already, when your request is on its way, and when they asked you (`FL` in `js/friends.js`). Nothing on computer teams or your own.
- A league does not tell the device which account a manager is, so the service finds it: run `supabase/friends-league.sql` once, after `friends.sql`. It only adds two functions; until then the button does not show.

## Version 3.9.7 — First-round picks worth way more

- A first is worth about 2.5 times as much as before (`PICKV7` in `js/value.js`): about 66 late, 90 in the middle, 150 at the very top. A mid first is about a 90 overall receiver of 25. Seconds and thirds go up by about half to keep the order sensible.
- The very best players are less far apart (`tvBase` and the end of `youngWorth` in `js/tradevalue.js`), so a star and a first get a better star. KS's example: Justin Jefferson and a first for Jaxon Smith-Njigba.
- Online: `L.tv` 7. Older leagues get it when the first person opens them (`league_up`, the "up" move now has `v: 312`); trades made before stay as they were. When this goes live, run `league_up` from `supabase/schema.sql`, only at the moment the version goes live.

## Version 3.9.6 — Fantasy drafts in online leagues

- Asked by KS (2026-12-30). Create a league, turn Fantasy draft on, share the code. Friends join and pick a team, the commissioner shuffles the order or sets it by hand, then starts. 27 to 29 rounds in snake order.
- Computer teams pick at once. People have 30 seconds to 2 minutes (1 minute unless changed). Time up: the computer picks. Twice in a row: it goes on until they press "Pick myself again". Anybody can turn auto-draft on and off, the commissioner can pause, or finish the draft. "Rounds you pick yourselves" lets people pick the first 10, 15 or 20 rounds only.
- Joining while the draft is on: the new person takes over a computer team with the players it has, and is on the clock from the next pick on.
- Players keep their contracts under the league's cap. The picks follow `js/fandraft.js`: always room for a full lineup. The automatic picks (also in a franchise you play alone) no longer take a third quarterback or a second kicker.
- Nothing else can happen while the draft waits or runs: no sims, trades or signings, and automatic progress waits.
- How it works: every action is a move of kind `gm`, `t: 'fan'`, sent through `league_fan` in `supabase/fantasy.sql` (run it once, it only adds) and stamped with the time of the service. The commissioner's device saves the league after 200 moves and at the end.
- Code: `js/olfan.js`, `css/olfan.css`. Tests: `node tests/olfan.cjs real` and `fiction`, `tests/olfan-browser.cjs` (three people, needs a local Postgres).

## Version 3.9.6 — Watching live games

- The side without the ball: play is drawn about half a second behind (more on an uneven connection) along curves, so nobody jumps or turns in corners. Names on the field (receivers before the snap, who has the ball, who covers or chases him, who made the tackle), one line under the score with the last play and the drive, a slow replay of big plays while the next one is being picked, and Watch again for any play. A replay ends by itself at the snap. Stops and takeaways show as good news.
- Anybody in an online league can watch a game that is being played: a Live line on the league home page and a button under This week. Also games against the computer, whose device only sends pictures while somebody watches. The players see how many are watching.
- Somebody who watches only reads: `live_watch` never locks the game, the channel lets them listen and not send. Order: run `supabase/watch.sql` once, after `schema.sql`. It only adds. Without it the game says that watching is not switched on yet.
- Cost on the free Supabase plan (100 channel messages a second in all): a live game is about 8 a second while a play runs, each person watching about 4 more. Pictures go out every 240 ms now instead of 180.
- Code: `js/watch.js`, `css/watch.css`, `LV.fan` in `js/live.js`. Test: `tests/watch-browser.cjs`, run like `tests/live-browser.cjs`, each half under a minute.

## Version 3.9.5 — Rename teams, leagues and saves

- Online, every manager can rename their own team ("Rename team" on the league's home page, or My team, Stadium and city). The commissioner can rename any team, now with its scoreboard letters, and the league ("Rename league" on the home page). Franchise: Stadium & city, or Settings, "Rename teams". Saves: "Rename" next to each save, or Settings.
- How: `js/rename.js`. The team move is `{ t: 'name', k: 'team', c, m, b }` through `league_manage`, so there is no database step and leagues under way have it at once. Versions without it skip the move. No two teams can share a name or letters. Old news and results keep the old name.
- `realAb(t)` is the team's original letters: use it to look up real players, cold cities or the 2026 season, never `t.ab`.
- Test: `tests/rename-browser.cjs` (25 seconds, needs a local Postgres).

## Version 3.9.4 — Free agency like Retro Bowl

`js/agents.js` (loaded last) and `css/agents.css`. Every place where you sign a player is now one screen of player cards (face, position, overall, price) with one bar under it: back, cap room, roster, More. Click a card for one page about that player with the sign or offer button. Only the layout idea comes from Retro Bowl, no art or name.
- Same screen everywhere: Franchise in season (`faList`), the three offseason waves and the final offer (`waveCard`), online leagues in season and in the offseason with secret offers (`OF`, `ogOffer`), My Career's own free agency (`faClubs`, `faTalks`; there the cards are teams). No rules or prices changed, no database change.
- Behind More: search by name, best at each position, latest signings, real NFL players, auto settings (online: let the computer do it).
- Extensions of your own players keep the old contract card.
- `faFrame` draws the page, `faGrid` the cards, `faShow` one player.
- Test: `tests/olteam-browser.cjs`.

## Version 3.9.4 — Backward passes become scrambles

- A pass you aim 2 or more yards behind the QB (`BACKWARD` in js/field.js) becomes a scramble when you let go, with a finger, the mouse or the keys, in every mode. "RUN" over the QB replaces the aiming line while the aim is back there. Closer than that stays a pass, and so does a throw within 5 yards of the man a screen or trick play is for. The computer's throws are untouched.
- Test: `tests/backward-browser.cjs`, about 10 s.

## Version 3.9.3 — Online leagues that move on by themselves

- League settings, Automatic progress: the commissioner picks every so many hours or days (1 hour to 30 days) and when the first step is. Then a week, a playoff round or one step of the offseason is simmed each time, with every page closed. Everybody sees the countdown on the league's home page.
- How: the schedule is in `league_auto` (`supabase/auto.sql`), not in the league save, so no device replays anything and leagues under way have it at once. `robot_tick` runs every minute (`supabase/auto-clock.sql`), makes a one-time key for a league that is due and posts it to `api/league.js` on the site. That loads this same game without a page (`api/_game.js`) and runs `oaRobot` (`js/olauto.js`): get, sim one step, save through `league_save`. No secret is kept on the site.
- Two sims of one week are impossible: a save names the version it started from. A sim by hand moves the countdown to a step at least half the usual time away (`robot_slot`).
- It waits for a game being played (an hour at most) and for the deadline day clock. A draft with people who pick for themselves is opened at its time and gets an hour, longer while picks come in. Nobody opened the league for three days, or four steps if that is longer: it waits.
- More than two minutes late with the commissioner's page open: that page asks the site itself (`OA.late`). This is also how it runs on the testing site, because the clock only calls the live one.
- Order: run `auto.sql` once (it only adds). Run `auto-clock.sql` only when `api/league.js` is on the live site. Without them the panel says it is not switched on yet.
- Test: `tests/olauto-browser.cjs`, run like `tests/online-browser.cjs`, about 25 s.

## Version 3.9.3 — Phones play sideways

`js/sideways.js` (in the head, before anything is drawn) and `css/sideways.css` (loaded last). `PH.on` is true on phones only: the main pointer is a finger and the short side of the screen is under 600. Computers and tablets keep their pages.
- Held upright, `#turn` covers the game and asks to turn the phone; the ball and the other team's drive wait (`PH.up`), a live online game goes on. Android gets a button that goes full screen and locks the screen sideways. iPhones have neither for web pages, so there it explains the rotation lock. "Play upright" lasts until the page is loaded again.
- Held sideways, a phone narrower than 844 gets a page 844 wide through the viewport tag, so the layouts for 700 and less are only used upright.
- Layout: a narrow rail with words under the pictures, Save, Exit and the page's own buttons in the title row, nothing under the camera (`--nl`, `--nr`, `--nb`). A new `page()`, `v2Shell` or `foPage` page gets this by itself.
- `manifest-phone.webmanifest` is the same as `manifest.webmanifest` but opens sideways from an Android home screen. Change both.
- Test: `node tests/phone-browser.cjs [folder for pictures]`, about 30 s.

## Version 3.9.2 — Justin Jefferson 97

- KS set Justin Jefferson to 97, everywhere: new leagues, single-player saves in 2026, online leagues under way with the "up" move (now `v: 311`, `L.rt` 312, `league_up` 3.9.2). He shows exactly 97 in 2026 and Nick Cross exactly 84 online (`NFL_EXACT`); a rating set by the commissioner stays.

## Version 3.9.1 — Older stars keep their value, Nick Cross at safety

- Nick Cross is a safety (`NFL_SPOT`), where he plays every snap, at the 84 KS set (`nflSkillVersion` 311). New leagues have it, single-player saves in 2026 get it when opened, online leagues with the same step as the prices below (`L.rt` 311).
- Good, great and elite players keep most of their trade value when they are old (`tvStill`, `tvOld` in `js/tradevalue.js`): the better the overall, the less each year past his prime takes off, and a big contract takes at most part of it. Teams that are buying or contending pay up to a fifth more for them, and rebuilding teams take less off. Veterans who are not good any more drop off as before.
- Online: `L.tv` 6. Older leagues get both when the first person opens them (`league_up`, the "up" move now has `v: 310`); trades made before stay as they were. When this goes live, run `league_up` from `supabase/schema.sql`, only at the moment the version goes live.

## Version 3.9.0 — Trade deadline day

- Week 12 (`js/deadline.js`, `css/deadline.css`): Trades, Deadline day. In a franchise the day runs from noon to 4 PM on a clock you can pause; other teams' deals leak as rumors before they happen, so you can still take the player, offers to you run out, and in the last hour the trade block is cheaper (`ddCut`). When the clock is done, trades are closed (`ddShut` in `tradeClosed`). Skip it and week 12 goes as before. State: `L.ddl`.
- Online: the commissioner starts a real countdown (a `ddl` commissioner's move, no database change). Every device enforces the end when a trade is sent or accepted, never when moves are replayed, so all of them keep the same league. Offers of computer teams are made on your own device and are ordinary trades.
- `sellerTrade` and `needTrade` are now two steps each, `sellerDeal`/`needDeal` find a deal and `sellerMove`/`aiMove` make it. Test: `node tests/deadline-browser.cjs`, and with `online` for two people in a league.

## Version 3.9.0 — Friends and invites

- Friends (`js/friends.js`, `css/friends.css`, `supabase/friends.sql`): add somebody by username, accept or decline, and invite friends to an online league you run or to an online exhibition. Invites show on the home screen and carry the code, so nobody has to pass one on. An email account gets a username made from its name; email addresses are never shown and cannot be looked up.
- Run `supabase/friends.sql` once, after `schema.sql`. It only adds, so the live version keeps working. Without it the page says that friends are not switched on yet and everything else works as before.
- For other files: `FR.friends`, `FR.load()`, and `are_friends`, `my_friend`, `fr_me` in SQL. Test: `tests/friends-browser.cjs`, run like `tests/online-browser.cjs`.

## Version 3.9.0 — What-if seasons

`js/whatif.js` and `css/whatif.css`: single-player franchises that start in the middle of something, with a goal and an extra goal. NFL page, What-if seasons: situation, then team (with its roster), then start.
- A situation is one line in `WI`. The weeks before it are played by the engine, and your own games are replayed until the result fits, so standings, stats and box scores are real.
- The save only has `L.wif` more (situation, goal state). Without it nothing changes. What was made is in localStorage `td39-whatif`.
- Test: `node tests/whatif-browser.cjs [folder for pictures]`, under 30 s.

## Version 3.9.0 — Salary cap of 200M in online leagues

- Online leagues play with a cap of 200M (it was 185M) and the commissioner can set it from 150M to 400M (`js/olcap.js`, Commissioner, Teams, and League settings). It is a commissioner's move (`scap`) with the usual warning and line in the log. It stays the same from season to season. Under a lower cap nobody is released: a team that spends more gets the room for that season (`L.olcap`).
- `CAP` in `js/data.js` is no longer a fixed number: 185 in single-player, `L.scap` in an online league. Read it inside functions, never copy it at load time.
- Older leagues get it with the "up" move of v 309, so nothing new is needed besides the `league_up` step of 3.9.0. Tests: `tests/olboss-browser.cjs`, `tests/olup-browser.cjs`.

## Version 3.9.0 — Young players, picks and contracts in trades

- Young players are worth much more in trades: every year under 27 adds to the price (`tvYoung` in `js/tradevalue.js`), and teams pay for what a young passer may become.
- Draft picks are worth about a third more (`PICKV5` in `js/value.js`): a first is about 27 late, 36 in the middle and 75 at the very top. The scale: a mid first is an 85 overall receiver of 26 (Garrett Wilson), Ashton Jeanty is a high first.
- Contracts count both ways (`tvDeal`): a cheap deal adds up to 60%, more the longer it runs, and every million over the market comes off for every year left.
- Online: `L.tv` 5. New leagues have it, older ones get it with the next sim or when the first person opens them (`league_up`, the "up" move now has `v: 309`), so trades made before stay as they were. When this goes live, run `league_up` from `supabase/schema.sql`, only at the moment the version goes live. Test: `node tests/tradevalue.cjs`.

## Version 3.9.0 — Derrick Brown, and all ratings in every online league

- KS set Derrick Brown to 90, run stopping first (`NFL_BEST`, `nflSkillVersion` 310). Single-player saves in 2026 and online leagues under way get him and the four of 3.8.1 (KS, 2026-12-30), the leagues in the "up" move with v 309 (`L.rt` 310). Players a commissioner has changed himself stay as they are.

## Version 3.8.1 — Four ratings

- KS set Jalen Ramsey to 89 and Nick Cross, Amik Robertson and A.J. Terrell to 84. New leagues and single-player saves in 2026 have them (`nflSkillVersion` 309). Online leagues under way keep their ratings (`L.rt` 308), so `league_up` stays as it was in 3.8.0 and there is no database step.

## Version 3.8.0 — Injured reserve, no trades for injured players, ratings less inflated

- Injured players cannot be traded, in any mode or by any team, and trade finders, calls and the trade block leave them out (`noTrade` in `js/ir.js`). Only god mode and a commissioner's forced trade still can.
- Injured reserve (`js/ir.js`): 5 spots a team, apart from the 5 reserves. Any injured player can go there. He sits out at least 4 games of his team (byes do not count) and comes back when his team says so. It is empty again once free agency opens. Computer teams use it for injuries of four weeks or more; the autopilot does with its Reserves setting.
- Real players who are out for the year (`js/nflout.js`) take one of the 5 spots. Some real teams start with more than five: nobody is dropped, but nobody else gets in before there is room.
- Online: `L.irl` says a league has both rules. New leagues have it, older ones get it when the first person opens them (`league_up`, the "up" move now has `v: 308`), so trades made before stay as they were. Before this goes live, run `league_manage` and `league_up` from `supabase/schema.sql`, `league_up` last and only at the moment the version goes live. Tests: `node tests/ir.cjs`, `tests/olup-browser.cjs`.

- Real NFL overalls: earlier seasons count for a bit under half, so one bad year does not sink a proven player, and how many players sit in the 90s, 80s and 70s follows Madden's balance (`NFL_OVR`, version 308; `scripts/nfl-overalls/README.md`). Single-player saves in 2026 move by the difference and keep what players gained or lost. Online leagues under way get them too, in the same "up" move as injured reserve (`L.rt` 308, `nfl306Rerate`).
- KS set 26 players by hand (`H` in `scripts/nfl-overalls/ovr2.py`). Derwin James is a safety (`NFL_SPOT`).
- Who is out for 2026, checked on December 30: players of the roster snapshot count as well (`NFL_OUT_IN`), and whoever can still play this season only starts with 4 games on injured reserve (`NFL_OUT_BACK`, `js/nflout.js`). New leagues only.
- My Career with real rosters: rookies fit the league, which holds its level over the years like a franchise does (`setRookies`, `js/nflout.js`). Test: `node tests/nflovr.cjs`.

## Version 3.7.0 — Commissioner tools, no waiting for the next sim

- Online leagues, Commissioner (`js/olboss.js`, `css/olboss.css`): the commissioner can force a trade between any two teams, move, sign or release any player, change ratings (by overall or by ability), contracts and injuries, give or take cap room for a season, set this week's scores or correct a result of this regular season, and change a team's name and colors. There is a warning before every change, made by trying it on a copy of the league (`cmTry`), so it says exactly what will happen.
- Everybody in the league reads the log (`L.clog`, the last 500 changes): what, who, when. A manager who has the league open gets a note.
- Only the commissioner can send these moves: the service function `league_commish` checks it and stamps the name and the time. Add a tool by adding it to `CM.no` and `CM.do`; the function does not have to change.
- A commissioner's move never makes a team lose players. If it takes a team over the cap, the team gets the room for that season (`L.olcap`).
- No more waiting for the next sim: the first person who opens an older league in this version puts one "up" move in it (`league_up`, `olOld` in `js/olboss.js`), and from there signing, cutting, managing, the newer trade rules, the 2026 ratings and the commissioner tools work for everybody. Older versions are told to reload. Test: `tests/olup-browser.cjs`.
- `L.cm` says a league knows these moves. Test: `tests/olboss-browser.cjs`, run like `tests/online-browser.cjs`.

## Version 3.6.0 — Run your team online

- Online leagues, My team (`js/olmanage.js` rules and moves, `js/olrun.js` pages, `css/olrun.css`): depth chart, carries, practice, rest, rehab, mentors, training focus, new contracts during the season, the franchise tag, schemes, coordinators, private visits, stadium, tickets and moving. Every one is a small move through `league_manage` in `supabase/schema.sql`; each device checks it again (`OM.no`) and does it with the same dice (`OM.do`). Add an action by adding it to both, and its kind to the list in `league_manage`.
- `L.olmg` says a league knows these moves. It is set in a new league and at the commissioner's first sim on this version; until then the pages can only be looked at.
- What a manager sets is on the team: `dep`, `omrb`, `prac`, `osch`, `dsch`, `kn`, `vis`, `club`. A team without a manager loses them at the next sim. `L.olset` has the league rules (0 is off).
- Home, settings and the pages to create or join a league: `js/olhome.js`, `css/olhome.css`. Your own settings stay on the device (`td-live-set`), the league's go through `league_manage` (kind `set`), `league_rules` and `league_rename`.
- Left out online: stories and personal life, promises, reputation, editing teams, autopilot jobs and hiring scouts.
- Franchise setup: how it starts comes first, then the team with its whole roster.
- Test: `tests/olmanage-browser.cjs`, run like `tests/online-browser.cjs`.

## Version 3.5.1 — Mega deals

- Trade finder, alone and online: for a package worth `MEGA` (40) or more it looks for the best player each team would send, then fills the deal up with more players and picks (`megaDeals` in `js/tradevalue.js`). These come first, marked Mega deal. Every offer still has to pass the other team's answer, both rosters and both caps.
- Power rankings, awards and league scores are new pages, the same in every mode. Scores go by week, playoffs too, and every game opens its box score (or a comparison before it is played). The rankings weigh roster, results, schedule, the last four games and playoff wins, so one early win no longer lifts a weak team over the good ones; in college, bowl and playoff wins count at the end. Awards show every race, the All-Pro team as it stands and all past winners. `js/leaguepages.js`, `css/leaguepages.css`; the order is `powerVals()` in `js/league.js` and `collegeRank()` in `js/college260.js`.
- The trade finder has a new screen, the same alone and online: your package on the left with what it is worth, every team's offer on the right, the biggest name first. Offers follow by themselves when the package changes, and on a phone the two sides take turns. `js/finderlook.js`, `css/finderlook.css`.
- Packages: pieces worth 40% of the best player coming back count in full, scraps for much less, and so does every player past the third (`pkCut`, `PK_MEN`). Backups and average players are worth less on their own too. Online from the first sim on this version (`L.tv` 4, `packages()`). Test: `node tests/tradevalue.cjs`.

### Ratings from the 2026 season, and the players who are out
- Second set of real NFL overalls (`js/nfl-ovr-data.js`): how a player does in 2026 decides it, earlier seasons only fill in for games he missed. The gap between stars, average players and backups is much wider, on the field and in simmed games too. How they are made: `scripts/nfl-overalls/README.md`.
- 91 real players who are out for the rest of 2026 are on their teams (`js/nfl-out-data.js`, `js/nflout.js`). They are on injured reserve: under contract, but not one of the 24 + 5 until free agency opens after the season (`onIR`; count reserves with `benchN`). They come back in 2027. A fantasy draft starts with everybody healthy.
- Real leagues keep the gap over the years: weaker free agents and late picks, and once a year the league gives back what it climbed past its starting level (`L.lvl`). A quarterback's arm counts for less when he cannot aim it.
- Saves in 2026 move by the difference and keep what players gained or lost. An online league under way moves once, at its commissioner's next sim, in any season (`nflSkillVersion` 307). Test: `node tests/nflovr.cjs`.
- Draft pick prices go by how good a team is next to the rest of its league, so a first-round pick costs the same whatever the overall level of the ratings.

## Version 3.5.0 — Overalls, smarter trades, online rosters and free agency

- Trades and signings can take a team over the roster limit (24 active players and 5 reserves). It has to cut down before its next game: a franchise cannot play or sim until then (`rosterProblem` in `js/league.js`). The salary cap still limits every move. Computer teams cut down by themselves. Code: `mayGoOver`, `overBy` and `overT` in `js/franchise.js`.
- Online leagues: you choose who goes on the Rosters page and cannot start your own game before that. When the commissioner sims while somebody is still over, the computer cuts for them, so nobody holds up the league (`olCutDown` in `js/online.js`). It starts in a league with the first sim on this version (`L.over`).
- Whatever moves players for a person's team during a season has to run inside `olKeeping([tid], ...)`, or `tidyTeam` cuts at once. No change to the service. Test: `node tests/roster-limit.cjs`, and `tests/roster-limit-browser.cjs`, run like `tests/online-browser.cjs`.
- Trade values: computer teams price a player by his real overall, with an age curve and a weight for each position (`TV_OVR`, `TV_AGE` and `TV_POS` in `js/tradevalue.js`, which takes over `playerValue`). A cheap contract adds at most 35%. An online league keeps the old prices until its commissioner sims on this version (`L.tv`), so trades already made replay the same on every device. Test: `node tests/tradevalue.cjs`.
- Online leagues, Rosters: lineup cards, player list, contracts by year, draft picks and every team, with overall numbers. The card of your own player has Release and Put in a trade.
- Online leagues, Free agency: sign players all year for what they ask, first come, first served. In the three offseason rounds it stays secret offers. A signed player cannot be traded to the computer right away, half of a released player's salary stays on the cap, and a player you released does not come back that season. Code: `js/olteam.js`, `css/olteam.css`; moves `sign` and `drop` through the new service function `league_roster`. Signing and releasing by hand during the season needs `L.over` too, because older versions cannot replay it. Test: `node tests/olteam-browser.cjs`, run like `tests/online-browser.cjs`.
- Trades do not have to be position for position: what a team needs only nudges its price (`fitOf` in `js/tradevalue.js`), the trade finder no longer favours the spot you give up, and a franchise passer can be had for other positions if they win the deal by 10%. A spot left empty does not stop a trade: you are told, and computer teams sign somebody. Online from the first sim on this version (`L.tv` 3, `anyPos()`).
- Overalls instead of stars, everywhere: every player, prospect, coach and unit shows a number (`ovrH` and `ovrT` in `js/ui.js`), prospects a range until they are scouted. Sorting, filters, free agency waves and goals are in overalls too. Stars are left only for college recruits, school prestige, favorites and exhibition challenges.
- Every real NFL player has a new overall (`js/nfl-ovr-data.js`, made by `scripts/nfl-overalls`), and his skills are fitted to it (`nfl306Solve` in `js/nfl250.js`). Careers still in 2026 move each player by the difference and keep what he has gained or lost; later seasons are left alone; an online league moves when its commissioner sims. Test: `node tests/nflovr.cjs`.
- See a team before you take it, when you start a franchise, create an online league or join one: ratings, cap room, best players, needs, injuries and picks. It is the real team: a franchise starts with the same dice as its preview, and joining reads the league with the new service function `league_scout`. Code: `js/pickteam.js`, `css/pickteam.css`.
- Joining an online league works at any time of the year. Whoever joins takes over a computer team as it stands.

## Version 3.4.1 — Trade finder in online leagues

- Online leagues, Trades: pick who you would give up, and see what every team would send for it, like the finder of a franchise you play alone (`findOffers` in `js/finder.js`, `OT.shop` and `OT.find` in `js/oltrade.js`). Only trades both rosters and caps allow are shown. For a team run by a person it is an idea to send them, and they still answer. No change to the service.

## Version 3.4.0 — Arm strength, cuts with weight, a kicker's view and online trades

- Arm strength on the card decides how far a man can throw: 15 yards at 0.1, 65 at 10, evenly between. It also sets ball speed and how well deep throws hold up. Whoever has no arm rating throws with 0.1, except a back or receiver on a trick play: he gets an arm of 5 (about 40 yards) and an accuracy of 5.5, one less in college (`TRICK_THROW` in `js/tricks.js`). Code: `armDistance`, `armEdge` and `NO_ARM` in `js/sim.js`.
- Cuts have weight and agility decides them, field goals and extra points are seen from behind the kicker, and trades in online leagues have the look of the Trades tab.
- Careers made in 3.3.0 open as they are.

## Version 3.3.0 — New look everywhere, trick plays, weather and practice

Released 2026-12-29. The sections up to 3.2.0 below are all part of it.

### Online league chat

- Every online league has a message board that only its members can read. New messages show as a number in the menu. You can delete your own messages, the commissioner can delete any. The last 300 stay.
- The home screen says what waits for you in your online leagues: a game to play, a trade offer, the draft, free agency, new messages.
- The pages of an online league have the same menu beside them as a franchise.
- Code: `js/olchat.js`, `css/olchat.css` and the chat part of `supabase/schema.sql` (it only adds, the version before keeps working with it). Test: `tests/olchat-browser.cjs`, run like `tests/online-browser.cjs`.
- Online trades look like the Trades tab of a franchise you play alone: overview, trade table, offers, team needs, find a player, every team, past trades. `js/oltrade.js` and `css/oltrade.css` only draw it, with the parts from `js/officelook.js`; the rules stay in `js/online.js`. It has to load before `js/olchat.js`.

## Move a franchise
Franchises are saved in the browser, separately for each address and device. In the old copy: Settings, Backup, then copy it or save it as a file. In the new one: Manage saves on the title screen, then Load backup.

## On a phone
Open the site and choose Share, then Add to Home Screen. It then opens full screen, works without a connection, and the phone is less likely to clear its saves. On an iPhone, do this before you start a franchise: the home screen copy keeps its own saves, apart from Safari's.

## Change the name
`GAME_TITLE` near the top of `js/data.js` changes it inside the game. The browser tab, home screen name and link preview are in `index.html` and `manifest.webmanifest`.

Font: Jersey 15, SIL Open Font License (`fonts/LICENSE.txt`).

### One Sim button, and Load backup in Manage saves

- Sim and Jump forward (and Sim game and Sim week in college) are one Sim button that asks how far: this week or round, 2, 4 or 8 weeks, to the playoffs, or to the end of the season.
- Load backup moved from the title screen to the top of Manage saves, which also works with no saves. It replaces the two import buttons under Storage.
- Code: `polbatchmenu` and `polone` in `js/v302.js`, `hsload` in `js/home.js`. Test: `node tests/v302-parity.cjs`.

### A Retire button in My Career

- NFL My Career has a Retire button all year, at any age: on the home page, on Career > Contract and on Career > Legacy. Before, it only sat on Legacy, from age 30 or after eight seasons, and only worked between seasons.
- Between seasons it asks once and then ends the career. During a season it marks the season as your last, which you can take back, and you are asked again when the season is over.
- Code: `js/secondact.js` (saCanRetire and below). Test: `tests/secondact-browser.cjs`.

### The kicker kicks

- In every career except head coach, and in College My Career, you never aim a kick. You can send the kicker out with the Kick button late in a half (and choose on fourth down in college); the kick then plays out by itself with the odds of that kicker and distance.
- As time runs out the coach decides: tied or behind one or two he lets the clock run and kicks with seven seconds or less; down three, or with a hard kick, he first uses a timeout for another play.
- Code: `js/v2.js` (handsOff, lastKick, saveTime). Test: `tests/lastkick-browser.cjs`.

### Good and bad teams last

- Simulated leagues used to drift to 32 average teams within about five seasons, because every front office spent the same cap equally well. Now some teams are run better than others: they pay less for the same player, develop young players faster and draft better. It drifts every year, so teams still rise and fall.
- Applies to NFL leagues in every mode, older saves included. A team you run yourself gets no help and no penalty. College already had this through its programs.
- Code: `js/orgs.js` (sizes in `ORG`). Test: `node tests/spread.cjs 14`.

### Sign in with a username or an email

- Create an account or sign in with either one. An email account also asks for the name other players see; a username is that name already. Username accounts have no email, so a forgotten password cannot be reset, and the form says so.
- Show / Hide button on every password box.
- The service only knows addresses, so a username is stored as `name@players.throwback-td.invalid`, which can never receive mail. Do not change that ending (`CLD_NAMES` in `js/cloud.js`): username accounts sign in through it. No change to the database.

## Version 3.2.0 — Accounts, online play and a bigger My Career

Careers made in 3.1.0 open as they are, and nothing on one device needs an account. `tests/release-browser.cjs` checks both.

### Late field goals in the careers

- In NFL My Career and as an assistant coach, the Kick button late in a half was refused and the coach only kicked on fourth down, so the clock could run out on a winning kick. Now the button works on any down when a field goal helps, and you aim the kick.
- With seven seconds or less, tied or down three or less, the coach sends the kicker out himself on any down. Before halftime he takes the points the same way.
- Fourth down kicks that win or tie the game in the last minute are yours to aim too; others stay automatic.
- Code: `js/v2.js` (kickOk, clutch, lastKick). Test: `tests/lastkick-browser.cjs`.

### From quarterback to coach, and playing until 45

- When an NFL My Career ends, the farewell page has a Become a coach button. You go through a hiring cycle (offers, open jobs, interviews) and carry on in the same league as Coach Career. Careers that already ended in an older save get the button too.
- Starting skills are a sum of what happened in the playing career, and the page lists every part. Teaching: completions and interceptions next to the league, football IQ, seasons, the coaches you had. Scheme: football IQ most, deep passing, the systems you played in. Leadership: how much your teams won, your longest stay, running, rings, your coaches' trust.
- How you played also sets a type (precise, deep, running, balanced) that keeps helping: who learns faster from you and which game plans work better. Football IQ also speeds up quarterbacks you train, your own learning and promotions.
- Old clubs are likelier to hire you, winning ones and long stays most, and so is the club your old head coach runs. Their owner and GM start out on your side.
- Career > Legacy shows both careers together. Career > Playing career keeps the farewell page, history and all stats of the quarterback. In the save, the playing career moves from `L.career` to `L.qbPast` and `L.mode` becomes `coach`.
- The quarterback you play can go on through the season he turns 45. From 38 on he loses more every year and training cannot stop it (`OLD_QB`, `LAST_QB` in `js/universe.js`). Clubs then offer one year at a time, bring in competition every summer and can start the season with him on the bench. Computer players age as before.
- Code: `js/secondact.js`, plus `js/qblife.js` for the end of a career. Tests: `tests/secondact-skills.cjs` (a few seconds) and `tests/secondact-browser.cjs` (about a minute).

### Your contract in My Career

- NFL My Career has two contract buttons on the home page (Your contract) and on Career > Contract: Request a trade, and Talk about an extension. Each says where things stand and opens right under the buttons.
- Extension talks open with two years left, or earlier at 70 coach trust. In free agency every offer has a Negotiate button, and your agent can call more clubs once.
- In talks you name a salary and 1 to 5 years. The club agrees, moves toward you or makes its last offer after about three tries. What a club would pay at most depends on your rating, how much it needs a quarterback, its cap room, your agent, your image and, for your own club, the coach's trust. An extension replaces the old deal, so cheap years you still owe pull the price down.
- Code: `js/qbdeal.js`. Test: `tests/qbtrade-browser.cjs` goes through trade, extension and free agency.

### Smarter fourth downs

- Your coach in My Career, the Coach's pick label and every computer team now choose between going for it, kicking and punting by the chance to win after each choice: yards to go, spot, score, time left, timeouts, the kicker and the matchup. Before, your coach went for it on 4th and 4 or shorter from anywhere on the field, and short quarters made it misread the clock.
- The chances come from tables built backwards from the final whistle out of what drives do in this game's simulator (`DRIVES` in `js/fourth.js`). Times are in seconds of a full-length game, so every quarter length is judged alike. Measure `DRIVES` again after a big change to scoring in `js/sim.js`.
- Test: `node tests/fourth.cjs`.

### Asking for a trade

- NFL My Career, Career > Contract > Request a trade: ask the front office for a trade, to any club or up to three you name. The page shows which clubs would make a fair offer, how likely the front office is to agree and why. If they say no you can ask again four weeks later or go public, which works more often and costs trust, image and the locker room.
- When they agree they look for a deal every week until Week 12 and at each step of the offseason. The offers follow the same trade values and cap rules as Franchise. You hear every offer first and can take it, turn it down or stay. Your contract goes with you, and you start over with a new coach. One trade a season.
- Code: `js/qbtrade.js`. Tests: `node tests/qbtrade.cjs` (parts ask, move, hurt, real, spread, seasons) and `tests/qbtrade-browser.cjs`.

### A bigger playbook
- 22 new premade pass plays (45 in all) and 3 new runs: up the middle, a cutback and a counter that crosses behind the quarterback. Each offense calls 18 to 35 pass plays, picked to suit it.
- Two new formations: trips (three receivers on one side) and tight (the outside men closer in). The defense lines up to match, and New play keeps the formation you are in.
- Recent plays come back less often. New plays pay about the same as the old ones on Pro and GOAT.
- Plays and formations are at the top of js/field.js, who calls what is in js/schemes.js. Tests: tests/playbook.cjs, tests/playbook-browser.cjs.

### The clock between plays
- After a play that keeps the clock moving, the clock counts down in view for a moment and then stands still until the next snap. The seconds that run off are the same as before (7 in a hurry, 11 normally, 14 protecting a late lead), so games are the same length.
- Your timeout gives those seconds back, during the count or after it.
- On their drive each play stays up longer, Next play moves on at once, and late in a half there is more time to call a timeout. If the half would run out and you can stop it, the drive waits for your answer.
- Test: tests/clock-browser.cjs.

### A say in My Career, and leaving a game

- NFL My Career: once the head coach trusts you (60, and four starts for a rookie) he asks your opinion on close fourth downs, late two-point tries, onside kicks and the overtime toss. At 70 and 80 he asks about more of them and agrees more often. Between games he asks about the plan, who gets the ball, the lineup, expiring deals and the draft. He makes the final call: every choice shows how likely he is to agree, and good advice raises his trust.
- Hurt in a game, you leave it and the backup plays. Very bad days while behind bring a warning and then the bench (never with the job setting on Easy). You can watch from the sideline, sim the rest, or, with enough trust, ask to stay in. College My Career has the substitutions too; there you already make the fourth down calls.
- Code: `js/qbsay.js`. Tests: `node tests/qbsay.cjs` (parts hurt, bench, college, say, cards, seasons) and `tests/qbsay-browser.cjs`.

### Your stats and your team up front

- My Career and College My Career open on your season (eight numbers with your rank among quarterbacks) and your team (record, place, streak, points and yards with league ranks), then the division, the team leaders and the next games. Coach Career opens on the team in the same way. Before the first game the strips show ratings instead.
- My stats is a main menu button in My Career and College My Career, for your own player only: every number of this season with its rank, the game log, playoffs, career totals, season by season, best games and seasons, honors. Everything is on one page, and buttons show one part.
- Team opens on a team overview (team stats, standings, leaders, position strength, injuries, coaches). In the NFL careers Schedule and Roster moved from League to Team; Training, Contract, People and Legacy are under Career.
- Past game logs, playoff numbers by year, best games, a college quarterback's game log and the college teams' yards are kept from this version on.
- Code: `js/careerinfo.js`, `css/careerinfo.css`. Tests: `node tests/careerinfo.cjs nfl` and `college`; `tests/careerinfo-browser.cjs` opens every career page.

### Playing online games

- NFL Franchise and Exhibition ask "Single or Online" first. Two players on one device is still under Single > Exhibition.
- League games: each person can play their own game of the week against the computer. When two people meet, both open it and play live. Whatever nobody plays is simmed with the week, and an unfinished game is played out from where it stands. The commissioner sets quarter length and difficulty.
- Online exhibition: host a game, share the code, the other person joins from their own device.
- Live games: you play your offense, your friend watches it live and can call timeouts, then you trade places. After every play the device with the ball stores the whole game on the service (`live_put`), and that copy counts. The moving picture goes over a private Supabase realtime channel and is only for show; without it the result of each play still arrives. A reload or a lost connection goes on from the last stored play. If the other side is gone for a minute, you can finish against the computer. There is a 40 second play clock.
- Limits of the free Supabase plan (100 realtime messages a second): about 15 live games at the same moment. A live game sends 5 to 6 messages a second.
- Code: `js/live.js`, `css/live.css`, and the live part of `supabase/schema.sql` (run the whole file again in the SQL editor; it can be repeated). Test: `tests/live-browser.cjs`, with the stand-in service in `tests/online-service.cjs`.

### Your own offseason in online leagues

- In the offseason every manager can take over from the computer: new contracts, releases, offers to free agents and draft picks. Whoever does nothing leaves it to the computer, for that offseason.
- Free agency has three rounds. Offers are secret and settled when the commissioner moves on: every player takes the offer he likes best, computer teams included.
- The commissioner opens the draft. Computer teams pick right away, people have 60 seconds, then the computer picks for them. Two missed picks in a row and it takes over.
- Still done by the computer: coaches and undrafted players. A team whose manager took over does not use the franchise tag.
- Code: `js/olgm.js`, moves of the kind `gm`, and `league_gm`, `league_bid` and `league_market` in `supabase/schema.sql`. Test: `tests/olgm-browser.cjs`, run like `tests/online-browser.cjs`.

### Online leagues

- NFL > Franchise > Online: a signed-in player creates a league, becomes its commissioner and gets an invite code. Others join with the code and each pick a team; the computer runs the rest.
- The commissioner sims a week, several weeks, to the deadline, the playoffs or through the offseason. Everybody can trade players and picks with each other (offer, accept, decline, counter) and with computer teams. No storylines.
- The computer sets lineups and handles injuries for all teams.
- Code: `js/online.js`, `css/online.css`, and the league part of `supabase/schema.sql`. Tests: `node tests/online.cjs real` and `fiction`; `tests/online-browser.cjs` plays four people against a real Postgres.

### Fantasy draft

- A new NFL franchise, with real or fictional players, can start with a fantasy draft: every roster is emptied and all 32 teams draft again in snake order (29 rounds with real players, about 27 with fictional ones). Off by default; a normal start is unchanged. It always begins in Week 1 with traded draft picks returned to their own teams.
- Players bring their contracts. Every pick leaves at least 1.5M for each later pick and enough picks for all 24 starting spots, so every team ends under the cap with a legal roster.
- Pick yourself, let the computer pick, sim five rounds, or finish the whole draft. A draft can be left and continued.
- Code: `js/fandraft.js`, `css/fandraft.css`. Tests: `node tests/fandraft.cjs`, `node tests/fandraft-browser.cjs`.

## Version 3.1.0 — Exhibition challenges and big games

- 79 exhibition challenges (40 NFL, 39 college) in four groups: famous finishes, clutch spots, stat attacks and big tests, plus one new challenge a day for each league. Every challenge has three goals and keeps its best stars. Famous finishes use today's rosters.
- Pick the occasion for any exhibition: prime time, Thanksgiving, each playoff round and Super Bowl LXI, or a rivalry, White Out, conference title, the College Football Playoff rounds and the national championship. Each has its own intro, field art, crowd, scoreboard, sounds, coin toss, halftime and trophy finish.
- Playoff run: win every round with one team, from the first playoff game to the title. Titles go in a trophy case.
- Exhibition progress is stored under its own key (`td31-exhibition`) and never touches a career save.
- Awards: rushing and receiving touchdown leaders are shown; MVP votes favor quarterbacks, then running backs, then defensive linemen, and stats count far more than team record.
- Defenses adjust to outside runs and deep passes that are called again and again.
- Code: `js/bigstage-data.js` (challenges and occasions), `js/bigstage.js`, `css/bigstage.css`. Test: `node tests/bigstage.cjs`.

## Version 3.0.4 — Real NFL roster, defensive playbooks and presentation polish

- One tradeable NFL roster: 928 retained players (24 active and five reserves per team); supplemental-only database records removed while stable reference indexes are preserved.
- Start-of-season rosters healthy; Jump into today uses verified completed Week 16 results, real injury status (70 retained players), available individual and team stat totals, and NFL-style playoff tiebreaks.
- Imported 925 real 2026 cap charges and remaining non-void contract years; 3 explicitly labeled estimates. Existing game cap remains $185M, with imported charges scaled from the NFL's $301.2M cap. Existing career contracts are not silently rewritten.
- Nineteen distinct CPU coverage/front calls, including Cover 0, Cover 1 robber/lurk, Tampa 2, Cover 3 sky/buzz/cloud, quarters, Cover 6, two-man, bracket, QB spy, bear, fire zone, creeper, double-A pressure, edge overload, and prevent. Situational calling and receiver-specific help.
- More challenging contested/deep catches and pursuit, moderated yards after catch; original controls and player attribute ratings retained.
- No punt inside the opponent's 25; optional simulated field goal. Postgame player lines omit return yards while retaining return statistics in the game.
- Player nicknames; clearer save-highlight workflows with local, jersey-numbered tactical replay and playback controls; tighter profile, roster, box score and small-screen menu spacing.
- Compressed local saves retain the previous checksum protection and portable backup format. See [validation and source notes](docs/v3.0.4-testing.md).

## Version 3.0.3 — NFL live start, personnel, gameplay and storage

- Compressed, checksum-protected local saves; legacy JSON loading, portable JSON export and import, compressed recovery checkpoints and storage savings display.
- Healthy NFL roster start including restored IR starters. Normal in-game injuries still apply.
- Jump into today: 239 real completed 2026 NFL games through Sunday of Week 16; NYG at DET remains pending. Available player stats through Week 15 are seeded; no fabricated individual Week 16 box scores.
- Real 2027–2028 draft pick ownership in the existing three-round draft, plus known 2029 transfers when generated. Dallas/Green Bay conditional first-round rights settle at draft time.
- Real-player trade values and roster fits revised; role-based CPU RB workload and real NFL carry splits; 50% of a cut player's current salary is dead cap for the applicable cap year.
- More difficult deep throws with legal field bounds, improved defensive back leverage and reaction, mobile-QB spy and pursuit, blocking seals and hand fighting, directional field goal animation, and post-play timeouts.
- Direct save-and-exit menu action; the original field controls and other contract logic are retained.
- Older builds cannot directly read compressed in-browser entries; use JSON exports to move a save between versions. Browser storage is origin-dependent; back up existing careers before opening a different version.
- See [validation and source notes](docs/v3.0.3-testing.md).

## Version 3.0.2 — Menu navigation, player creation and NFL/college parity

- Restored illustrated mode cards for NFL and college, with a league-first selection screen.
- Put Real NFL players and Fictional players directly on new NFL Franchise and Exhibition setup screens; saved-franchise Exhibition sources remain available.
- Removed Presentation from quick career setup; full Settings retains it.
- Added 12 pixel-face presets, height (5 ft 8 in to 6 ft 8 in) and weight (160–280 lb) to NFL and college QB creation. Face is cosmetic; actual measurements persist in player profiles and across the college-to-NFL transition.
- Kept the existing roster snapshot, controls, ratings algorithms, simulation engine and contract logic.
- NFL QB starter builds now offer Balanced, Pocket passer, Dual threat and Strong arm presets, including Unlimited, using each tier's existing points and attribute caps.
- Jump forward is visible beside calendar controls in NFL Franchise, NFL My Career, NFL Coach Career, College Dynasty and College My Career. Simulate 2, 4 or 8 weeks/rounds, reach the postseason, or reach the offseason/required decision. Routine messages use existing responses; no contract or trade acceptance is automated.
- Grouped navigation: five College destinations, a Franchise Team hub, and a League hub for shared scores, standings, statistics, rankings, awards, player reference and history.
- College roster sorting, portrait/compact view, shared favorites, comparisons, depth ordering, recent box scores, program legacy and career-defining games. Detailed history is recorded prospectively; up to 16 detailed program seasons are retained. College career moments carry into the NFL history alongside the existing college statistics and identity.
- Added `tests/v302.cjs`, `tests/v302-canvas.cjs` and `tests/v302-parity.cjs` for menu actions, creation, portraits, identity carryover, multiweek simulation, required decision stops, roster ordering, league tools, and program history.

## Version 3.0.1 — Gameplay and simulation tuning

- Situational and adaptive defensive calls in both live gameplay and simulation, with no player rating boosts or knowledge of the user's current throw.
- Fixed vertical routes and expanded catch resolution: unreachable passes, overthrows, contested breakups, clean drops, diving catches and boundary catches are distinguished.
- Calibrated NFL and college pace, rush/pass balance, receiver workloads, pressure, sacks, tackles, kicking and returns. College sack accounting and extra-point distance differ from the NFL.
- Fixed several stat attribution and overtime edge cases. Kept existing controls, contract logic, roster sources and college skill scaling.
- Added season, defensive-call, stat-distribution and pointer-driven field tests. See `docs/v3.0.1-testing.md`.

## Version 3.0.0 — QB identity, tournaments, highlights and season cards

- Customize an active NFL or College My Career quarterback's jersey number, skin tone, hairstyle, hair color, facial hair, sleeves and visor. These are cosmetic and persist in the save, including the college-to-NFL transition.
- Play a four- or eight-team single-elimination tournament from Exhibition using the selected NFL or college roster source. Solo controls the first seed; local two-player hands off the device when possession changes. Simulate individual matchups or the rest of a round. Rosters are isolated from career saves; tournament progress is retained during the current session.
- Save recent played highlights from the in-game menu or final box score, then replay them in the Saved highlights library. Clips capture actual player and ball positions in a compact tactical field replay, not video; up to 20 clips are kept in separate local storage.
- Open History or the relevant career history to select a past/current season and download a 1080 × 720 PNG season card. Recorded statistics and honors are used; unavailable older records are not invented.
- Contract logic, established offensive controls, rating conversion and previous settings are unchanged.

## Version 2.7.3-preview — Cleanup and fixes

- Compact league/mode selection with the latest career first. Home dashboards show the upcoming game, essential stats, goals and recent results; records and career background remain in their existing sections.
- Smaller tabbed settings with direct presentation presets, themes, gameplay and accessibility controls. Fixed normal-growth labels are hidden; God mode remains last.
- College backup/injured QBs have one simulation action. Freshmen and sophomores can advance after their season without declaring for the NFL.
- QB scramble top speed is 12% higher at the same rating, with a small increase to simulated scramble yardage. Running gestures, passing, rating conversion and contract logic are unchanged.
- Long calendar simulation resolves routine messages and plays through routine injuries without accepting transactions. Major decisions and illegal rosters can still pause it, and it stops at the postseason boundary.
- Manual kick, simulated one-point conversion and two-point try remain distinct options; simulated extra points use the kicker's effective accuracy and record actual attempts and makes.

## Version 2.7.2-preview — College skills, NFL entry and deep-pass camera

- College high school profile now leads to a separate custom QB build screen. Recruit stars define a finite skill-point budget and per-attribute maximum; allocate points to arm, accuracy, speed, agility, poise and stamina or use a preset.
- College-to-NFL transition converts stored college-relative ratings to NFL-relative ratings using precisely the preceding college gameplay offsets (physical −1.15, technical −0.85 effective units). At the display floor, a residual offset prevents an unearned skill increase. Coaching and game context can still change effective performance; there is no draft-round rating boost for former college QBs.
- College draft evaluation weighs NFL-equivalent attributes and multi-season college performance. Undrafted players have no draft pick and enter the existing undrafted free-agent signing path (no changes to contract formulas), then compete in camp. Drafted players retain their actual draft selection. Both outcomes preserve the high-school and college history.
- The shared field camera smoothly zooms out for deep aims and deep passes and zooms back for shorter throws, running and the next play. The effect changes presentation, not aiming distance, throwing physics, or gestures. Reduced-motion mode uses an immediate framing change.
- Automated tests cover custom builds, both draft outcomes, conversion at low and high rating values and the deep camera. Interactive visual playtesting remains necessary.

## Version 2.7.1-preview — League selection and college recruiting

- Opening screen now offers NFL and College first. NFL has Franchise, My Career, Coach Career and Exhibition; College has Dynasty, My Career and Exhibition. Existing saves, backups and settings remain accessible.
- College dynasty and both college exhibition team selectors use a separate conference screen with school cards. Choose a school to commit to it.
- College My Career starts with a high school profile, 0–5 recruiting stars, QB archetype and school/hometown. Stars affect initial rating/potential and the offer pool. Zero-star players receive walk-on opportunities; three-star recruits have no elite-tier offers and only some four-tier offers. Five-star players may choose any FBS school. Offers are fictional and consistent for the same profile.
- New college quarterbacks compete for playing time; weaker programs generally offer an earlier path to starting. Backups simulate games and can train. High school history carries over to the NFL. Older saves retain their previous career behavior.
- College gameplay uses effective skill −0.85 and physical ability −1.15 on the internal 1–10 scale for all players (including AI, live play, simulation and Exhibition); displayed ratings and potential are not modified. NFL gameplay and contract calculations are not changed.

## Version 2.7.0-preview — College careers and shared football improvements

- College My Career: select a school, create a fictional quarterback, train each week, earn development points and progress through college classes. Declare after the junior or senior season, carry your college history and draft pick into the existing NFL My Career mode.
- College dynasty: evolving program prestige, performance-based development, player archetypes, draft projections, class departures, rankings, rivalry presentation, yearly award night, conference champions and school history.
- Both leagues: smarter route cuts, blocking and pocket behavior, pursuit, defensive situational formations, sideline awareness, fumble risk, CPU clock and late fourth-down decisions. The established snap, aim, release, scramble and lateral gestures remain.
- Football Reference: searchable player directory, saved favorites, sortable player lists, comparisons, scouting, historical roster snapshots and game/season/career records. Snapshots are collected going forward (four league-wide and sixteen user-team seasons); records cannot retroactively reconstruct missing history.
- Exhibition supports local pass-and-play on the same device; each participant controls their own offense, AI handles defense. No online multiplayer or save mutations.
- College presentations include ranked/rivalry/postseason announcements, original percussion, student-section color treatments and award-night screens. This is a first-pass presentation, not a stadium-by-stadium reconstruction.
- Draft prospects, recruiting and draft order are generated, not real NCAA player data. Professional contract logic is unchanged; later college draft rounds use the existing third-tier rookie contract path, with the actual pick shown in career history.
- Local browser storage remains limited; export backups before experimenting, especially when collecting historical rosters. Automated engine, menu and transition tests are included; full interactive browser playthroughs are still needed.

## Version 2.6.0 — College football and simplified settings

- College dynasty and Exhibition feature all 138 FBS schools in their 2026 conferences, including both independents. Rosters, program tiers, schedules, recruiting prospects and results are generated; uniforms use approximate school colors.
- Play 12 regular-season games, conference championships, bowl season and a 12-team playoff. The four Power Four conference winners and the highest-ranked Group of Six team receive automatic places, with remaining places from the national rankings (including Notre Dame if ranked in the top 12).
- College has its own roster/depth chart, four class years, injuries, recruiting, player development, statistics, strategy and season history. Graduating seniors are replaced by freshmen. This initial college mode does not implement the full transfer portal, redshirts, NIL, exact NCAA overtime or every professional career feature.
- All Exhibition games now open the existing complete postgame box score, including team totals, scoring and both team stat sheets. Exhibition has four roster sources: real NFL snapshot, fictional NFL, fictional college, or a saved franchise/dynasty.
- Settings: fewer sections, simple theme selector, compact game style choice, advanced controls expandable. Existing themes, controls and preferences remain.
- Existing NFL contracts and contract UI are unchanged. New college saves typically start around 1.65 million serialized characters; browser storage quotas vary. Export backups regularly.

## Version 2.5.2 — Deep passing camera, defensive reaction, NFL skills

- Camera smoothly pans beyond the QB on deep aims, then keeps the landing area in view in flight. The original snap, aim, throw, scramble and swipe controls are unchanged.
- NFL roster shortcuts sit at the top of the standard roster and depth chart, with visible counts and separate active, injured/reserve and practice squad sections. Washington's Terry McLaurin and Laremy Tunsil remain on the snapshot reserve list and cannot start while injured. No contract-roster expansion.
- Linebackers identify handoffs earlier, fill gaps, pursue without excessive lateral projection and stop doubling short-zone assignments. Outside corners maintain closer coverage and respond sooner to an airborne pass. The existing movement/coverage ratings, difficulty settings and rules remain unchanged in field AI; this is behavior tuning.
- Updated NFL real-player skill estimates using 4,691 recent role-relative statistical comparisons for 1,676 players, plus selected evidence-based scouting reviews. Physical attributes remain on the existing universal scale, with measured forty times used when available. Missing metrics retain scouting estimates instead of invented percentiles. Existing established saves retain earned ratings; untouched Week 1 saves receive the update. Details: [NFL skill model](docs/nfl252.md).
- The contract and playbook systems are unchanged.

## Version 2.5.1 — Classic gesture controls and responsive cuts

- Restores automatic forward running, pull-back passing, backward-aim scramble, separate up/down swipe jukes, and the original hesitation/dive gestures and keyboard bindings. Removes the added held steering and move buttons; retains the existing QB slide.
- Separate swipes can chain in either direction once the player plants. Agility affects cut time and recovery; reversing direction has a small additional cost. Defender-fake recovery is independent of movement, preventing swipe spam from repeatedly granting automatic tackle avoidance.
- Both game styles retain the same controls. No changes to contracts, playbooks or NFL roster data.

## Version 2.5.0 — Playable NFL depth & two game styles

- Real NFL profiles: all 2,587 snapshot records include ages, position, jersey number, estimated game ratings, and a source-linked portrait. Matched 2,586 players to stable nflverse IDs, correcting conflicting birth dates. Added 2005–2026 regular-season statistics for 2,240 matched records; missing stat rows are identified instead of invented. Portraits load online; the compact pixel artwork or number is used offline/on image failure.
- New real-player franchises and NFL exhibitions use a separate playable game-day depth pool for all supported positions. Starting lineups follow real depth order, and healthy backups can be selected from the NFL depth screen. Reserve injuries remain simulated; practice squad players are not automatically active. The supplemental pool is separate from the existing contracted roster and active for the snapshot season only; later franchise seasons use normal contract-roster progression. Existing midseason saves are not forcibly reseeded.
- Sprint is automatic. Hold WASD/arrows or drag and hold to steer in all four screen directions; release to resume forward running. Q/E juke, C hesitation, V dive, X slides when scrambling. Mobile players may tap dedicated move buttons or use quick gestures. The tutorial includes a steering lesson.
- Realistic and Arcade styles available for all four modes, in the career/gameplay settings and Exhibition setup. Arcade increases play pace, carrier speed, agility and forgiveness of difficult passes; both retain cooldowns and realistic football rules. The chosen style also changes the simulated game output modestly.
- Existing contract and playbook files are unchanged. See [NFL depth notes](docs/nfl250.md).

## Version 2.4.0 — NFL roster and passing overhaul

- December 26, 2026 roster snapshot: 32 teams, 2,587 named records including active, practice-squad and reserve players, with depth-chart order, numbers, draft data, schools and birth data where supplied.
- All 322 players designated injured reserve are available in the NFL depth / IR directory. New real-player franchises use the existing compact playable roster and reserve limits; not all reference players are playable. Included reserve players are unavailable for four simulated weeks as a gameplay abstraction, not a medical prognosis.
- Real-world performance through Week 15 is separate from simulated career statistics. Ratings and arm strength are game estimates, not official ratings. Known hometown and appearance details are provided for selected players; unknown skin tones use neutral art and unknown biography fields are not fabricated.
- Full 2026 regular-season fixtures (272 games) for new NFL franchises. Later seasons use generated schedules. Existing saves retain roster, contracts and schedule.
- QB arm strength now determines a roughly 42–74 air-yard ceiling, with progressive distance-related accuracy loss moderated by poise, in both live play and simulation. No bullet passes.
- Contract and playbook logic unchanged. See [snapshot notes](docs/nfl-2026-snapshot.md) for scope and sources.

## Version 2.3.2 — Gameplay and usability patch

- Theme-aware text, form controls, badges and menu surfaces; team colors remain on team artwork and primary actions.
- Manual Save in career page headers and the in-game menu (Ctrl/Cmd+S). Live games save the last safe between-play checkpoint.
- Direct Players navigation from Carries; no need to go through Coaching.
- Exact draft overall pick shown when known, including bundled real-player records. New fictional leagues allocate fictional historical picks; older records without picks are marked unknown.
- Healthy Pro Bowl selections rotate through active lineups, including players on championship teams; their stats remain exhibition-only.
- Simulation now targets WR1 more, distributes catches to TEs and RBs, and balances rush/pass volume.
- Jukes and hesitation have a shared 1.05-second recovery; no queued or repeat swipes, smaller cuts, fewer automatic missed tackles. Linebackers pursue and cover more effectively.
- No changes to contract or playbook logic.

## Version 2.3.1 — Settings update

- One tabbed settings surface for new careers and in-career settings: Career, Presentation, Gameplay, Audio, Accessibility, Themes, Profile and Data & saves. Franchise has God mode as the final tab, also linked at the bottom of Career.
- Player growth is fixed to Normal in Franchise and Coach Career (including loaded saves); My Career retains adjustable growth.
- New Franchise: select Fictional or Real NFL players in the Career tab. The final setup summarizes your choice. NFL starts use normal preseason; fictional-only challenge and starting-date options are not offered on an NFL start.
- Presentation presets: Simple, Medium and Everything. These select visual effects and default replay frequency, independently of gameplay difficulty, advanced movement and accessibility motion.
- Ten themes: Dark, Light, Classic retro, Midnight, Stadium, Ocean, Crimson, Slate, High contrast and Newsprint.
- Setting edits preserve scroll position; tabs remember their previous scroll position. Mobile tabs scroll horizontally.
- Apply pre-career game options to the new career instead of resetting them on start. Contract and playbook files are unchanged.
- Tests: node tests/settings231.cjs, node tests/polish.cjs, node tests/release23.cjs, node tests/engine-smoke.cjs. Browser-interactive visual tests remain outstanding.

## Version 2.3.0 — Exhibition & Reliability

- Fourth mode: play an isolated exhibition on NFL snapshot teams or a copy of an existing franchise roster.
- Franchise setup: optional real-player identities and estimated ratings from the bundled 2026 week-15 snapshot. The simulation still uses fictional contracts generated by the unchanged contract engine. Roster gaps are filled with generated players; this is not a full, live or official NFL roster.
- Uniform selection: default matchup kit, light away kit, team-secondary alternate kit. Opponents adjust for contrast. These are original pixel uniforms, not official licensed uniform artwork.
- All menu and game text uses the bundled Jersey 15 pixel typeface.
- Shared presentation, control and gameplay settings, keyboard remapping, accessibility text sizes, button alignment, and reduced camera/replay effects.
- Career save storage estimate, warning, backup reminders, validated import and version labels. IndexedDB holds a rolling prior checkpoint where supported; restore into another slot.
- Champions browser, searchable directory, persisted sorting, age profile, fictional-player birthdays, real team captain labels, and weekly news grouping.
- Profile favorite team and icon presets. Existing achievement progress remains accessible in the league hub.

## Installation and backup
Open index.html from the extracted folder. Export any existing saves before moving to a new file/address. The standalone HTML is also available separately. Browser quotas vary, and IndexedDB recovery is best effort: keep periodic exported backups.

Exhibition is intentionally unsaved; it will not progress, modify or overwrite a franchise. Core saves remain in localStorage. Historical and visual data have not been fully separated into a new database.

## Tests
Run node tests/release23.cjs, node tests/polish.cjs, and node tests/engine-smoke.cjs. These cover source/view logic, complete franchise calendar simulation, career starts, validation, real roster generation, isolated exhibition simulation, and alternate kit colors. Real browser rendering, touch positions and IndexedDB recovery require an interactive test on a browser supporting these features.

## Previous releases
See docs/HISTORY.md for the original historical release notes, with duplicated legacy labels identified rather than reused.

## News page
`js/newsroom.js` turns what the save holds (results, box scores, streaks, news lines, trades, injuries, the award race) into stories. `js/newspage.js` and `css/newsroom.css` draw them: a front page for each week, sections, one team's news, and a page for each story with a picture drawn from the game's own sprites. It works in every mode with a league, online included.
- Nothing is saved. Stories are worked out again from the save each time, so they cannot disagree with it and old saves have them too.
- Words are picked by a hash, never by dice, and online nothing depends on whose team is looking, so every device reads the same news. Online has no coach or talk stories.
- A new kind of `news()` line shows with its own words. To give it a better headline, add a case to `nwWire`.
- Test: `node tests/newsroom-browser.cjs`.

## Weekly challenge
`js/weekly.js` and `css/weekly.css`: one situation a week, the same teams, rosters, weather and difficulty for everybody, played as an exhibition. It changes on Mondays at midnight US Central standard time, NFL and college in turn. Everything follows from the week's number, so nothing has to be published.
- Three tries, used at kickoff, and the best one counts; after that it can be played for fun. Kept in localStorage `td-weekly`, per account. No account is needed to play.
- Friends' scores: `supabase/weekly.sql` (after `schema.sql` and `friends.sql`). Without it the game says scores are not switched on yet and sends them later.
- New situations go at the end of their list in `WK_CH`, otherwise a running week changes.
- Test: `node tests/weekly-browser.cjs`.

## Halftime adjustments
`js/halftime.js` and `css/halftime.css` turn the halftime panel of a played game into a page with what worked in the first half and what to change: attack, protection, who gets the ball, and one setting for the defense.
- `G.hs` counts the first half by kind of play, `G.adj` holds the changes for both teams. Both are saved with the game. `adjOn` puts the changes on the ratings before every play, and each one gives something up. Simulated games have no adjustments.
- In My Career and as a position coach the head coach decides and takes one request; a coordinator picks the offense only. A computer opponent takes its own coach's picks.
- The second half starts by itself after 20 seconds until something is touched, and always after 30 in a live game. There the side without the ball sends its changes over the channel (`adj`).
- Tests: `node tests/halftime-browser.cjs`, and `node tests/halftime-live-browser.cjs` for two people.

## One ratings change a year (4.1, build 4.6.0)
`js/offseason.js`. Ratings do not move during the season. When contracts run out every player gets one step: the season's growth, a year of age, lasting injuries, and the form he finished with (`p.dy`, so +2 and a drop of 3 is a drop of 1). The yearly give-back of a league that climbed too far is part of it (`L.lvUp`), and training camp only reports. Training you choose yourself (XP in My Career, sessions as a coach) still counts right away.
- `oneStep()` (js/data.js): every single-player save, and online leagues with `L.gv` 3 (made in 4.6.0 or later). Older online leagues change over at their next sim from build 4.6.1 on (`olSim` in js/offseason.js, no database step): growth they already had this year is not given twice, and they get ratings set 313 and the two-way player.
- Travis Hunter starts at cornerback and receiver (`p.two`); `twoOf(p)` is the same man seen as a receiver. Team ratings: `TEAM_WT` in js/sim.js. Ratings set 313 lifts quarterbacks and rookies; `NFL_OVR5` has their numbers before it.
- Test: `node tests/offseason.cjs`.

## Situation plays, backups and exhibition moments (4.2, build 4.7.0)
- js/situations.js: the `SIT` list (Hail Mary and the others), the coach's own calls (`sitWeight`, `SIT_OFTEN`), backups in a blowout (`G.bench`, `side()` is wrapped) and the moments (`SIT_FIRST`, `bsNeed`). Test: node tests/situations-browser.cjs

## Checking a release

- `node tests/run.cjs` is the short check before a release: 18 tests, about 3 minutes. `node tests/run.cjs all` runs everything, `rules`, `browser` and `online` one kind, and `failed` what failed last time. The head of `tests/run.cjs` says what it needs (Playwright, a local Postgres, a checkout of the live version in `OLD`). A test that cannot run is listed as not run, and the check then does not pass.
- Chance is fixed: rule tests use one seed (`SEED=2` tries another), so a failure means the game or the test changed. `SOFT=1` goes on after a failed check.
- Browser tests use `tests/page.cjs`: accounts are on, as on the real site, but nothing outside this computer is reached.

## The testing site and the real database

- `js/cloud-config.js` picks the database by address. Only `LIVE_SITES` uses the real one. A new address for the real site has to be added there. `api/league.js` follows the same file. `tests/address.cjs` checks it.
- `node supabase/testing.cjs https://<testing site> > /tmp/testing.sql` writes everything a new testing database needs, in order. New SQL files have to be added to its list.
