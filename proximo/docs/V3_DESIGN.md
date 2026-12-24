# Proximo v3: design spec (proposal)

Status: **Revision B approved and built (2026-11-21, D45).** Sections 3 to 8 remain shelved proposals. Drafted 2026-11-21 from the owner's direction and the Kabloom/Krillion reference brief. Every rule here is a scoring or product change and needs owner sign-off before implementation (see `.claude/rules/multi-agent-workflow.md`, approval gate). Numbers come from simulation (`engine/eval/v3/`), not real play.

> **Revision B (2026-11-21, later the same day): owner direction is now "original Proximo plus a shot clock".** Sections 3 to 8 (fits, Called Shot, clock modes, record) are shelved, not deleted. Revision B is in section 12.

## 1. What v3 changes, in one line

v2 rewards only the final solve. v3 makes **every good guess worth something**, so deep cuts, foresight and partial knowledge all score, while the hunt for the one mystery player stays the main event.

## 2. Problems it answers (owner, 2026-11-21)

| Problem | v3 answer |
|---|---|
| No reward for naming a deep cut | **Fits**: any guess that satisfies the starting clue scores, more for rarer players |
| No reward for naming a later round's player early | **Called Shot** |
| Too niche; easy to get discouraged in a 2,400-player pool | Fits pay out on most rounds even without the solve; a win-loss **record** gives a verdict that is not all-or-nothing |
| Wants Kabloom-style timing and progression | **Clock modes** (College / Pro / Expert) and **heat** |

What does not change: the loop (guess any player, get a rank and reasons), Connected 7 chains, unlimited guesses, the four-hint ladder, pass never ends the run, rank zones, the no-leak rule.

## 3. The night

Seven games, every one played, easiest to hardest. Each game opens with the existing starting clue ("Shared a roster with [Game 2 answer] (Spurs)"). Game 1 has no link; it keeps today's free era-and-role line.

Each guess returns, as today, a rank, a zone and reasons. New in v3, each guess may also return:

| Result | When | Copy (draft) |
|---|---|---|
| **Fit** | The guess satisfies the starting clue (today's FITS badge) and the game is live | `FITS +20` / `DEEP BENCH +60` |
| **Called Shot** | The guess is the answer to a game at least two games ahead, it ranked 120 or better in this game, and no Called Shot has been used today | "That name comes back later tonight." |
| **Heating up / On fire** | Two / three guesses in a row each beat your best rank | Steady glow on the court, no flashing |
| **Make** | The mystery player | Today's reveal, plus the multipliers |

## 4. Scoring

All points are whole tens.

**Make** = today's `base x efficiency` (base 400 to 1,000 by game; minus 4% per extra guess and 12% per paid hint; floor 25%), then:
- x mode multiplier: College 1.0, Pro 1.1, Expert 1.25
- x 1.25 if on fire at the make
- x 2 in Game 7 (Money Ball)

**Fits** (per game, first 5 scoring fits only, live games only; a fit after the make earns nothing):

| Fame rank of the guessed player (of ~2,400 guessable) | Tier | Points |
|---|---|---|
| 1 to 150 | ASSIST | 10 |
| 151 to 500 | ROLE PLAYER | 20 |
| 501 to 1,200 | DEEP BENCH | 40 |
| 1,201 and up | DEEP BENCH | 60 |

Fame rank is the engine's existing stature-plus-page-views measure. When a database exists, it can be replaced by how often players actually submit each name (the Krillion signal), without changing the rules.

**Called Shot**: the later game is credited as a one-guess make (no heat) plus **+250**, and counts as a win.

**Pass**: 0 make points; fits already earned are kept.

**Grades**: retire the six v2 grades. The record (section 6) is the verdict; the score is the number.

## 5. Clock modes

| Mode | Shot clock | Make multiplier |
|---|---|---|
| College (default) | 35 s | 1.0 |
| Pro | 24 s | 1.1 |
| Expert | 14 s | 1.25 |

- Chosen on first launch (College preselected), changeable in settings, **locked once the day's run starts**.
- The clock runs per guess. Requesting a hint resets it.
- **Expiry: heat resets and the expiry counts as a used guess** (efficiency and par). Simulation showed that with a heat-only penalty, Expert was a free +21% (section 8). This reverses the earlier "heat only" recommendation.
- Nothing flashes; the clock is a quiet bar, not a countdown number.

## 6. The record

- A game is a **win** if made within par, or credited by a Called Shot. Each paid hint counts as **3 guesses** against par. A make over par still scores; it is just not a win. A pass is not a win.
- **Par: 8, 10, 12, 14, 16, 18, 20** (Games 1 to 7).
- No series logic: a 7-0 is the best night, not an early finish.

| Wins | Headline |
|---|---|
| 7 | UNDEFEATED |
| 6 | DOMINANT |
| 5 | CONTENDER |
| 4 | WINNING RECORD |
| 3 | EVEN FIGHT |
| 2 | GRINDER |
| 1 | REBUILDING |
| 0 | ROOKIE SEASON |

## 7. End screen

- Headline record ("5-2 CONTENDER") and total score.
- Box score: makes, fits (with Deep Bench count), Called Shot, best heat, shot-clock expiries.
- **Hindsight line**, from real data only:
  - "You named [player] in Game 2. They were Game 5. Called it."
  - "You named [player] in Game 3. They were Game 4, one game too early to call." (the next-game near miss)
  - "Your deepest cut: [player], Deep Bench in Game 6."
- Seven shot charts in a row (the series tracker art).
- No percentile until real player data exists.
- Share text stays spoiler-free: record, score, a seven-cell strip.

## 8. Simulation results

`npx tsx engine/eval/v3/report.ts 150 v3-sim` and `npx tsx engine/eval/v3/sweep.ts 150 v3-sim`. 150 seeded Connected 7 practice chains, real engine, final config above, College mode unless noted.

**Archetypes**: casual (knows the 250 most famous players, gives up after 10 flat guesses, no paid hints), casual + hints (same, buys 3 hints), avid (900 players), expert (everyone, low noise), fit farmer (avid who lists every fit they know, deepest first, before hunting), spammer (names every player in fame order), passer.

| Archetype | Mean score | Median record | 7-0 | Fits share | Nights with a Called Shot |
|---|---|---|---|---|---|
| Casual | 1,248 | 2-5 | 0% | 21% | 1% |
| Casual + hints | 2,740 | 3-4 | 0% | 5% | 1% |
| Avid | 3,979 | 5-2 | 3% | 18% | 11% |
| Expert (model) | 3,258 | 3-4 | 0% | 28% | 10% |
| Fit farmer | 4,183 | 4-3 | 1% | 24% | 15% |
| Spammer | 1,932 | 0-7 | 0% | 15% | 6% |
| Passer | 0 | 0-7 | 0% | 0% | 0% |

**What the sweeps decided**

| Question | Tested | Finding | Decision |
|---|---|---|---|
| Called Shot frequency | Rank cutoff 120 vs 40; cap 2 vs 1; next game eligible vs skipped | With the next game eligible, avid players hit a Called Shot on **66% of nights** (chain neighbours are linked by construction, so the next answer surfaces naturally). Skipping the next game drops it to **11%**; the rank cutoff barely matters | Two or more games ahead, rank 120 or better, one per day |
| Hints vs the record | 0, 3 or 5 guesses of par per paid hint | With no par cost, a casual who buys hints goes **7-0 83% of the time** | 3 guesses per hint: hint-buyers land around 3-4 |
| Par | Four sets | Rising par 8 to 20 gives avid 5-2 median, 7-0 rare (3 to 4%), about 85% winning records | 8, 10, 12, 14, 16, 18, 20 |
| Expert mode | Multipliers 1.1/1.25 vs 1.05/1.1; expiry as heat-only vs a used guess | Heat-only expiry made Expert **+21% for free**. Counting expiry as a guess leaves Pro +6% and Expert +12% (assumed expiry rates), with fewer 7-0s: real risk for real reward | Keep 1.1/1.25; expiry costs a guess |
| Fit points | Scale x0 to x2 | At x1, fits lift a casual night by 23% and are 18% of an avid night; the farmer gains about 5% over the avid player | x1, cap 5 per game |

**Model limits (read before trusting the numbers)**

- **The "expert" scores below the avid player.** It considers every obscure player who fits the clue, so it takes more guesses. That is a model artifact, not a design signal; real experts also prune by fame.
- **The casual model hits a recall wall.** It cannot name answers outside the 250 most famous players, so it rarely solves Games 4 to 7 without hints. Real casual players use the free hint, so expect them between the casual and casual + hints rows.
- **Spammers outscore casual players on points** (1,932 vs 1,248), as in v2 (D16): the 25% floor pays every make and a spammer always makes. The spammer needs about 2,400 guesses a night, goes 0-7, and a shot clock makes that hours of typing. Accepted unless the owner wants the floor revisited.
- **Shot-clock expiry rates are assumed** (2% / 6% / 15% of guesses), not measured.
- **Heat rarely triggers** (on fire at 3 to 18% of makes). It is flavour more than a points lever, which suits the calm brief.
- Simulations model deduction, not memory. Recalibrate par, fit tiers and mode multipliers from real play within the first weeks.

## 9. Constraints and how v3 keeps them

- **No-leak rule.** The server already holds the chain. A Called Shot is treated as the **early solve** of that later game: the later game is credited (sealed in the progress proof, D44) at the moment the guess is made, so nothing is revealed for a game that is still unsolved. Fit checks use the current game's clue only.
- **Language.** No "wrong", "invalid", "failed", "incorrect" or "game over". Over-par makes are "made", not "lost"; record names never frame a loss.
- **Rule overrides needing sign-off.** `CLAUDE.md` lists timers and difficulty modes as out of scope; clock modes override both. Update `CLAUDE.md`, `.claude/rules/project-context.md` and `docs/DECISIONS.md` on approval.
- **No new external data.** Fits use existing qualifying sets (D32) and fame data; Called Shot uses the chain.

## 10. Build plan (after approval)

1. Move `engine/eval/v3/rules.ts` into `engine/scoring.ts` (or `engine/scoring-v3.ts`) behind a flag; v2 scoring stays until launch.
2. Server: fit and Called Shot evaluation in the guess endpoint; Called Shot credit in the sealed progress proof; mode lock per run.
3. Client: shot chart, heat glow, clock bar, fit and Called Shot callouts, record end screen, hindsight lines.
4. Tests: rules (done, `tests/v3-rules.test.ts`), no-leak tests for the new guess fields, e2e copy guard.
5. Art: the master court, tile and heat variant (see art notes in this session).

## 11. Open decisions for the owner

1. Approve the scoring and record rules above, including the reversal on shot-clock expiry.
2. Retire v2 grades in favour of the record? (Recommended.)
3. Spammer vs casual: accept as in v2, or raise the efficiency floor question?
4. Fit tier names: "ASSIST / ROLE PLAYER / DEEP BENCH" are drafts.

## 12. Revision B: original Proximo plus a shot clock

**Owner direction:** keep original Proximo. Add one shot clock; when it expires, the next hint drops automatically. No clock modes.

**Rules (proposal)**
- One clock per game, 24 seconds. Each expiry drops the next hint (Era and role, Career path, Signature, Identifier) and restarts the clock. After the fourth hint the clock stops.
- Paid hints and the free nudge after five guesses go away: the clock is the only hint source. A "hint now" button can skip the rest of the current clock (same result as waiting).
- Guesses stay unlimited; pass stays 0 and never ends the run.
- The clock only ever helps you (it hands out hints), which keeps the calm brief.

**Scoring: a fixed points menu, read like a basketball score where 100 is the benchmark**

*Revision C (D46): scale x10, out of 1,000. Every number below is 10 times larger in the shipped game (menu 220/150/110/70/40, ceiling 1,540, benchmark 1,000, HUNDRED CLUB is now THOUSAND CLUB, anchor line "Break 1,000."). The tables below keep the original Revision B scale.*

| Hints showing at the make | Points | Label (draft) |
|---|---|---|
| 0 | 22 | SWISH |
| 1 | 15 | BUCKET |
| 2 | 11 | WORKED IT |
| 3 | 7 | LATE CLOCK |
| 4 | 4 | BUZZER BEATER |
| Pass | 0 | PASS |

Seven games, every one weighted the same. 100 is not a cap: it is the line a great night clears. The ceiling (seven swishes) is 154. Getting past 100 takes finding nearly every player within one clock (seven BUCKETs is 105), which is what makes it an accomplishment. A first menu (20/16/12/8/4, out of 140) put three of the six bands above 100; owner asked for 100 to mean something.

**Update (D49):** every round now opens with a free era-and-role clue, so the clock drops three hints and the menu is 220/130/80/40; the table below is the earlier four-clock-hint calibration. **Simulation** (`CLOCK_MENU=22,15,11,7,4 npx tsx engine/eval/v3/clock-sim.ts 150 v3-sim`; a 24-second clock at about 6 seconds a guess is 4 guesses a clock, 5 for a faster player):

| Archetype | p10 | Median | p90 | Nights over 100 |
|---|---|---|---|---|
| Casual | 42 | 57 | 75 | 0% |
| Avid | 65 | 77 | 92 | 0.7% |
| Avid, faster | 77 | 88 | 100 | 6.7% |
| Spammer | 28 | 28 | 46 | 0% |

Menus with a bigger swish premium (25 or 30 points) let casual players clear 100 by luck on the easy opening games, so the premium is kept at 22. Flatter menus (16 to 18 points top) made 100 unreachable.

The clock also fixes the spam problem from v2 and section 8: spamming can only go as fast as typing, so a spammer reaches every hint and scores the least.

**Bands, shown on every end screen (as Krillion shows its "Bearing")**

| Score | Band |
|---|---|
| 0 to 39 | BENCH |
| 40 to 59 | ROTATION |
| 60 to 79 | STARTER |
| 80 to 99 | ALL-STAR |
| 100 to 119 | HUNDRED CLUB |
| 120 and up | MVP |

Anchor line: "Break 100."

**A "today's players" curve** needs aggregate scores, and there is no database (D4). It needs a small anonymous score histogram store, which is new infrastructure and needs owner approval. Until then the fixed bands carry the meaning.
