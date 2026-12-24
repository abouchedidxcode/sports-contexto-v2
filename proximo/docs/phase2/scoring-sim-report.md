# Scoring simulation report

Run: `npx tsx engine/eval/scoring-sim.ts 300 report-v1` equivalent (300 seeded practice lineups, real `rankAll`/`zoneFor`/`explain`, real `roundPoints`/`gradeFor`). Code: `engine/eval/scoring-sim.ts`; fast invariants: `tests/scoring-sim.test.ts` (20 lineups).

## Player models (simplified, not calibrated against real humans)
| Archetype | Model |
|---|---|
| expert | knows all 2,435 guessable names; next guess = best of the 25 nearest neighbours of best-so-far, triangulated against every rank seen, reasons used as hard constraints, noise 0.3, free nudge only |
| avid | same, recall top 900 by fame, no reasons, noise 0.8, gives up after 40 guesses without a zone gain |
| casual | recall top 250; 65% random famous name, 35% neighbour of best; passes after 10 guesses with no zone gain (cap 40) |
| spammer | guesses in descending fame order until solved (no cap) |
| hintSpammer | 4 paid hints at once (pool narrows to target's top 40), then neighbour guessing, recall 600 |
| passer | passes all |

## Totals (max 4,900)
| Archetype | mean | median | p10 | p90 | max seen |
|---|---|---|---|---|---|
| expert | 2945 | 2940 | 2470 | 3400 | 4000 |
| avid | 2913 | 2900 | 2490 | 3400 | 3850 |
| hintSpammer | 2095 | 2090 | 1960 | 2230 | 2330 |
| spammer | 1306 | 1240 | 1240 | 1480 | 1540 |
| casual | 486 | 420 | 0 | 990 | 1770 |
| passer | 0 | 0 | 0 | 0 | 0 |

## Grade distribution (% of lineups)
| Archetype | ROOKIE | STARTER | ALL-STAR | ALL-NBA | LEGEND | HALL OF FAME |
|---|---|---|---|---|---|---|
| expert | 0 | 11.7 | 68.0 | 20.0 | 0.3 | 0 |
| avid | 0 | 10.3 | 74.3 | 15.3 | 0 | 0 |
| hintSpammer | 0 | 100 | 0 | 0 | 0 | 0 |
| spammer | 93.7 | 6.3 | 0 | 0 | 0 | 0 |
| casual | 98.7 | 1.3 | 0 | 0 | 0 | 0 |

## Mean guesses per round (incl. unsolved rounds' guesses before passing)
| Archetype | R1 | R2 | R3 | R4 | R5 | R6 | R7 |
|---|---|---|---|---|---|---|---|
| expert | 10.9 | 11.9 | 14.9 | 14.4 | 14.6 | 11.9 | 11.4 |
| avid | 11.0 | 11.4 | 16.4 | 13.1 | 13.8 | 12.3 | 10.8 |
| casual | 14.3 | 14.6 | 14.5 | 15.5 | 15.3 | 16.8 | 15.8 |
| spammer | 27.4 | 89.3 | 131.8 | 228.1 | 231.4 | 299.2 | 445.1 |
| hintSpammer | 3.3 | 3.4 | 4.1 | 3.7 | 3.5 | 3.4 | 3.2 |

Casual solve rate by round: 53, 39, 32, 19, 19, 6, 0 (%). Expert/avid solve 96-100% every round.

## Share of rounds solved within k guesses (all rounds pooled)
| Archetype | 5 | 10 | 20 | 50 |
|---|---|---|---|---|
| expert | 16% | 53% | 88% | 98% |
| avid | 14% | 52% | 88% | 98% |
| casual | 2% | 8% | 20% | 24% |
| spammer | 2% | 3% | 6% | 14% |
| hintSpammer | 92% | 98% | 100% | 100% |
Round 7 only: expert 10 / 55 / 92 / 99%, avid 8 / 57 / 96 / 100%, spammer 0 / 0 / 0 / 0%.

## Answers
1. **Can brute force beat an honest casual player? Yes.** The 0.25 floor guarantees any solve is worth 25% of base, so the spammer banks about 1,225-1,300 (93.7% ROOKIE, 6.3% STARTER) and beats the quitting casual in 96% of lineups (1306 vs 486). It never beats expert or avid (0.0% of lineups) and uses about 1,450 guesses per lineup (expert: 90), so it is a bot/script exploit, not a realistic human strategy. Lowering the floor alone does not fix it: floor 0.15 gives spammer 835, floor 0.10 gives 585, both still above casual 486 (casual barely moves, 466 at 0.10). A cap works: spammer solves only 14% of rounds within 50 guesses (84% of R1, 8% of R2, ~0% beyond).
2. **Is Round 7 solvable by a sensible player? Yes.** Expert/avid solve 99-100%, median 10 guesses, 92-96% within 20. A casual (top-250 names) cannot name R7 players at all (0%), which is intended for a "Deep cuts" band. Hint-assisted play solves R7 in about 3 guesses.
3. **Grade thresholds.** Modeled engaged play centres on ALL-STAR (68-74%), ALL-NBA is the top 15-20%, LEGEND is 0.3% and HALL OF FAME 0 in 600 simulated expert+avid runs (max 4,000). HOF at 4,600 needs 94% average efficiency, i.e. almost every round in 1-2 guesses; LEGEND at 4,000 needs an average of about 5 guesses per round with no hints, versus about 12 modeled. Taken as written both top grades are effectively unreachable. The model is a plausible but untested stand-in for a strong human who reads the reasons; real players may do better, so confirm with real play data before final numbers.
4. **Is difficulty monotonic across rounds 1..7?** For recognizability, yes: spammer cost (a fame-order proxy) rises 27, 89, 132, 228, 231, 299, 445 and casual solve rate falls 53 to 0%. For clue-following players (expert/avid) it is not: mean guesses are flat to humped (11-15, peak at R3-R5, R6/R7 easier than R3). Median fame rank by band is 27, 86, 138, 265, 210, 319, 447: R5 is easier to name than R4 (non-monotone in recognizability, though R4 vs R5 mean spammer guesses are about equal). So higher rounds are harder to remember, not harder to deduce, and the larger base is mostly a pure reward weight.

## Other
- Passer scores exactly 0 (ROOKIE); no pass-farming gain.
- Hint spamming is not an exploit: 4 paid hints cap efficiency at 0.52, giving 2,095 (STARTER) versus 2,945 unaided; it beats the expert in about 1% of lineups and is the best route for casual players (4x casual's mean).
- Caveat: models are not calibrated to human timing; guess counts for the expert are a modeling artifact of neighbour search plus noise.

## Recommended changes (for owner sign-off; not applied)
1. Add a per-round solve cap against brute force, e.g. after 60 guesses the answer is revealed and the round scores 0 (a pass), or at least a server-side guess rate limit. Do not rely on lowering the floor (0.10 still beats casual).
2. Keep the 0.25 floor for 1-60 guesses, so honest persistent players are still rewarded.
3. Lower the top grades: LEGEND 4,000 to about 3,600 and HALL OF FAME 4,600 to about 4,100, which with the current model gives roughly LEGEND 3% / HOF under 1%. Keep ROOKIE/STARTER/ALL-STAR/ALL-NBA (1,500 / 2,500 / 3,300) as is.
4. Optionally smooth round difficulty by swapping R4/R5 band assignment ordering or sorting bands so median recognizability strictly falls; and consider that R3-R7 are no harder to deduce than R1 (design intent: recognizability).

Add to package.json scripts: `"engine:scoring": "tsx engine/eval/scoring-sim.ts"`
