# Phase 2 specification: Arcade redesign and the seven-player Lineup

Status: approved direction (owner answers) + autonomous design decisions. Naming: the owner asked for a name other than "Gauntlet"; the UI says **Lineup** (`MODE_NAME` in `lib/shared/config.ts`); code, API routes and docs still use `gauntlet` internally. Branch `claude/proximo-phase2-arcade`. Phase 1 (`claude/happy-pascal-kpphc9`, PR #64) is preserved.

## Owner decisions
1. **Visual style:** arcade energy with readable data. NBA Jam attitude (bold colour, oversized type, scoreboard HUD, character-select energy, dramatic reveals), pixel art on headers/badges/sprites/effects, crisp guess data. Original artwork only.
2. **Structure:** hybrid. The daily puzzle becomes a seven-player **Daily Gauntlet** (same for everyone, shareable). A **Practice Gauntlet** can be replayed any time with fresh players.
3. **Hints:** requested by the player (up to four, broad to specific, small score cost each) plus **one free nudge after 5 guesses** on a player.
4. **Progress:** resume anywhere. Progress saves after every guess and every round; a natural stopping point after each round.

## Rules
- Seven rounds, one mystery player each, strictly increasing difficulty. **Unlimited guesses**: a round ends only when the player names the answer or chooses to **pass** (0 points, never a game over). Progress is never lost.
- Round names: 1 ROOKIE, 2 STARTER, 3 ALL-STAR, 4 ALL-NBA, 5 VETERAN, 6 LEGEND, 7 FINAL BOSS. (Names describe the *level*; the player behind a level is chosen by recognizability band, see below.)
- Rounds unlock in order. A cleared round can be reviewed but not replayed (the gauntlet is one run). A finished gauntlet shows a results screen with grade, per-round scores and a spoiler-free share card.
- Feedback per guess is unchanged in spirit: rank, zone, up to three reasons (explainable). The old rim bar / rail / half-court map is **removed** and replaced by a compact **HEAT meter** (six lit blocks beside the mystery jersey showing the closest zone reached, "CLOSEST: IN THE PAINT").

## Difficulty bands (recognizability, not obscurity)
| Round | Band | Selection rule |
|---|---|---|
| 1 ROOKIE | Icons | editorial tier 1 with stature >= 75 (all-time names) |
| 2 STARTER | Stars | remaining tier 1 |
| 3 ALL-STAR | Recognizable All-Stars | tier 2, upper half by recognizability |
| 4 ALL-NBA | Known starters | tier 2, lower half |
| 5 VETERAN | Memorable role players / modern cult figures | tier 3 debuting 1990 or later |
| 6 LEGEND | Historic names | tier 3 debuting before 1990 with HOF or 3+ All-Star selections |
| 7 FINAL BOSS | Deep cuts with strong clues | remaining tier 3 that pass the **fairness gate** |
Fairness gate for every candidate (extends Phase 1 gates): all four hints exist and pass the leak check; at least 3 of 4 hints are "strong" (honors, a famous teammate, family, college/country, a distinctive career path); >= 4 recognizable players in the top 30 neighbours; >= 12 evidence-bearing neighbours in the top 50. A deep cut that cannot be clued fairly never ships.

## Gauntlet generation
- One content engine for daily and practice. A gauntlet is 7 player ids, one per band, chosen by a deterministic generator (daily: HMAC of the secret and the day; practice: random seed sealed in an AES-GCM token).
- **Diversity constraints inside a gauntlet:** no two players with the same primary franchise, no two from the same debut decade *and* position group, at least two position groups and three decades across the seven.
- **No-repeat guard across days:** per-band cycle permutations with a guard so the same player is never repeated within a third of the band's cycle.
- Server-side only: the browser never receives an answer until a round is cleared or passed.

## Scoring (understandable, unlimited guesses)
`round points = base[round] x efficiency`, base = 400, 500, 600, 700, 800, 900, 1000; `efficiency = max(0.25, 1 - 0.04 x (guesses - 1) - 0.12 x paid hints)`. The free nudge costs nothing. A pass scores 0. Gauntlet total = sum (max 4,900). A perfect-efficiency round needs a first-guess solve, so a realistic strong run is 60-75% of max. Grades by total: ROOKIE under 1,500, STARTER 1,500, ALL-STAR 2,500, ALL-NBA 3,300, LEGEND 3,600, HALL OF FAME 4,100 (lowered after simulation: see `docs/phase2/scoring-sim-report.md`). Checked for exploits in `engine/eval/scoring-sim.ts` (brute-force guessing, hint spam, pass-farming).

## Hints (verified data only)
Four, requested one at a time: 1 **Era and role**, 2 **Career path** (teams in order), 3 **Signature** (best available of: titles/MVP/All-Star count, a famous teammate, family link, college, country), 4 **Identifier** (initials plus one remaining distinct fact). No story-style clues are written: the data has no verified playoff moments or trades, and the owner rule is not to invent accomplishments. Candidate story clues are a roadmap item needing a licensed source.

## Architecture changes
`engine/gauntlet.ts` (pure: bands, generator, diversity, schedule) · `engine/scoring.ts` (pure) · `engine/hints.ts` v2 · server `lib/server/gauntlet.ts` + routes (`/api/gauntlet`, guess/hint/reveal take a round reference) · client `useGauntlet` (checkpointing, validated storage, resume) · arcade UI (title, round intro, HUD, round clear, results) · sprite library and sound (WebAudio, off by default).

## Prototype evaluation
Three structures (A linear, B selectable rounds, C linear with escalating hints) were compared on paper and against the scoring simulation; no separate clickable prototypes were built. Result and rationale: `DECISIONS.md` D15.

## Look and feel (after owner review)
NBA Jam court palette (crowd navy, royal-blue panels, hardwood-orange input dock, scoreboard gold and red), the **Proximo Hoops** plate as header on every screen, tank-top **jersey** sprites instead of silhouettes (lettering is the player's franchise code on reveal, a number elsewhere, a question mark for the mystery), Phase 1 data layout (big rank, zone, reason chips, closest-first list), simple four-line instructions. Single dark theme by choice. `docs/ART_DIRECTION.md` palette and silhouette notes are superseded where they conflict.
