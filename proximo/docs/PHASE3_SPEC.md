# Phase 3 specification: Connected 7

Branch `claude/proximo-phase3-connected7` (stacked on `claude/proximo-phase2-arcade`). Two independent reviews fed this spec: `docs/phase3/gameplay-design-review.md` (game design) and `docs/phase3/connection-analysis.md` (data feasibility). Where they disagreed with the owner's brief or with each other, the decision and the reason are below and in `DECISIONS.md` (D23 onward).

## The game
Seven mystery NBA players in one chain, ROOKIE (an icon) to FINAL BOSS (a deep cut). Every round after the first begins with a verified relationship between the new mystery player and a player you already solved. Solving a player reveals how they connect to the chain and the next round's starting clue. At the end the whole chain is shown with how each pair connects.

## Design decisions (and what we pushed back on)
1. **Spine plus chord, not a strict chain only.** Generation guarantees a strong link from each player to the previous one (the spine). Where the data has one, a second link to an earlier solved player (a chord) is shown too, because it narrows the field. The chord is never required. Hub cap: at most 2 chain members share a primary franchise.
2. **No "won a championship together" links.** The data has championship counts, not years, so the claim cannot be verified. Never shown.
3. **Link types.** Primary (can start a round): teammates for 3 or more roster seasons (roster ledger, sourced) and family links (editorial, rounds 5 to 7 only, and never when the surnames overlap because that names the answer). Secondary (chord only): same college, same rookie year, same non-US country, both MVPs or both Defensive Players of the Year (editorial). Wording says "Shared a roster with X (Warriors 2013-19)" and says "including" when the ledger years may be partial. "Played alongside" is never used because a roster season is not proof of playing time.
4. **Cold-start gate.** A link must leave between 4 and 80 guessable players who satisfy it, so an opening guess is informed but the answer is not given away. The opener (round 1) has no link, so it gets a free era-and-role line. Later rounds start from the link alone.
5. **Difficulty.** Round r draws from its own band and its neighbours (a window of plus or minus one band), the band number never goes down along the chain, and the opener is always from the Icons band. Narrow bands alone cannot be chained: only 56 of 516 band players appear in any strict-band chain.
6. **Unlimited guesses stay.** The review suggested a 60-guess cap; that conflicts with the owner's requirement and is rejected. Hints are unchanged (4, 12% each, free nudge after 5 guesses) except hints never restate a teammate link to an already-solved player.
7. **Passing keeps the chain intact.** The answer and its links are revealed, the round scores 0, and the player still anchors later rounds.
8. **Scoring unchanged.** No "insight bonus": it would be unverifiable and exploitable.
9. **No repeats for 40 days is not promised; at least 7 days is.** 2,555 slots cannot be filled from 516 players without repeats (a 365-day no-repeat schedule is impossible). A player sits out 6 days after use when the pool allows.
10. **Daily and random chains.** The title screen has one adaptive primary action. Before the daily is finished it is Play or Continue Connected 7, with a quiet "Or play a random chain". After the daily it becomes "Play another chain" (unlimited random chains).

## Guess history
The latest guess is shown in the highlighted panel and also in the full history list, marked LATEST. Both read the same `guesses` array. Closest-first by default, Newest on request.

## Layout
One single-column layout at every width: banner with Menu, scoreboard with the chain board, mystery player, connection card, search, latest guess, hints, pass, history. The mystery jersey is static in play (a one-time pop-in) and animates only on the title screen; reduced-motion stops it.

## Known limits
- 28.8% of teammate edges undercount shared years in the ledger (mid-season trades) and 3.6% overcount; the text says "including" or drops the years accordingly. The roster ledger starts in 1970, so pre-1970 careers are partial.
- College, country and honors are editorial (not sourced).
- Round labels (ROOKIE to FINAL BOSS) name the difficulty level, not a claim about the player.
