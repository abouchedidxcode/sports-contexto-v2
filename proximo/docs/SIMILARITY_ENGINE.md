# Similarity engine (v3.1)

Pure TypeScript, synchronous, no network, no clock. `engine/similarity.ts` + `engine/weights.ts`.

## Principle
A guess's rank is the position of that guess in the list of all guessable players sorted by `score(mystery, player)`. The score is a sum of **named components**, so every rank can be explained. There is **no clamp**, **no popularity boost**, and **no randomness**.

## Components (weights in `engine/weights.ts`)
| Component | What it measures | Points |
|---|---|---|
| teammate | seasons together (17 x sqrt(seasons), cap 9), scaled by games together, +8 if both are stars | up to ~59 before salience |
| franchise | shared franchise without being teammates | <=12 |
| era | Gaussian on distance between primes (first 14 seasons) + overlapping years | <=18 |
| debutClass | same / adjacent / two-apart rookie season | 10 / 5 / 2 |
| college, country (non-USA) | shared college / country | 8 / 14 |
| position | same G/F/C group, adjacent group, shared precise position | <=9.5 |
| stature | similarity of career stature + "both famous" term, faded across eras | <=18 |
| accolades | both MVP / FMVP / multi-champion / HOF, faded across eras; plus 8 (unfaded) when both won Defensive Player of the Year | <=14 (+8) |
| family | father-son / brothers / other | 52 / 46 / 30 |
| tags | shared roles (defender, shooter, high-flyer, sixth man, ...) | <=8 |
| coTeammates | notable shared teammates (2-hop) | <=10 |

Teammate, franchise and co-teammate points are multiplied by a **salience** factor (0.45 to 1.0, full at stature 30) driven by the lesser player's stature, so a ten-day-contract teammate cannot outrank a Hall of Famer of the same era. This fixes the legacy "teammate cliff".

## Ranking
Sort by score, then evidence-component count, teammate points, stature, id. Rank 1 is always the mystery player. A tiny stature epsilon orders the long tail so famous players precede unknowns when nothing else separates them.

## Rank zones (fixed bands)
1 target · 2-5 At the rim · 6-15 In the paint · 16-40 Mid-range · 41-120 Three-point line · 121-400 Deep · 401+ Far end.

## Explanations
`engine/explain.ts` returns up to three reasons per guess (teammates with franchise and years, family, shared franchise, college, country, rookie class, shared honors, similar role, shared circle). They come from the same components as the score. For far guesses (rank above 150, or no evidence) it adds a *contrast* fact that rules things out ("Different eras: their careers barely overlap", "Not the same position group"), so no guess is silent; shared-franchise reasons across eras are labelled "(in different eras)".

## Validation
1. **Fan-judged ordinal suite** (`engine/eval/fan-pairs.ts`, 114 triples, every 4th a holdout) plus a **blind suite** authored by an independent reviewer who had not seen the algorithm (`blind-pairs.ts`, 150 triples, 32 marked HARD). The first blind run scored **87%**; after fixing three generalizable failure clusters it scores 94%, but it is no longer blind. History in `BLIND_RESULTS.md`.
2. **Property tests**: symmetry, finiteness, tenure monotonicity, star-over-bench, determinism, unique ranks, speed.
3. **Golden data facts** for teammate edges.
4. **Gameplay simulations** (`sim.ts`, `human-sim.ts`, `ceiling.ts`) to check solvability.

## Known limits
- No statistical style signal (no per-player stats in the sources). Role similarity comes from editorial tags and position group only.
- Stature uses editorial honors for ~350 players and a tenure estimate for the rest.
- "Rookie class" stands in for draft class.
- Weights were set by hand against the authored suites; they are not fitted. A logistic fit against human-labelled triples is the next step once real play data exists.
