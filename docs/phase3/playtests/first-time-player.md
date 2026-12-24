# First-time player playtest: Proximo Hoops "Connected 7" (build /tmp/p3-preview-r1.html)

Method: real Chromium via Playwright, 390x844 (phone) plus one 1280x800 shot, persistent profile so localStorage survived reloads. Screenshots in `docs/phase3/playtests/first-time/`.

**Honesty caveat.** This is an AI simulating a casual fan. I know far more NBA names than the "40 famous players" persona, so my solve speed, and especially "did I know what to guess next", are optimistic. Rubric scores are a hypothesis, not user data. In several rounds the answers were players a real casual fan would not know (Elden Campbell, Matt Bonner); I solved those only by walking the carryover clue and the free hint.

## Summary
- I finished today's daily chain of 7 with 0 passes and only free hints (hint 1 revealed by the free hint after 5 guesses in rounds 2 and 5). Final 4,050 / 4,900, "LEGEND". Guesses per round: 1, 9, 4, 3, 8, 7, 4.
- After the title screen I could state the goal ("name seven mystery NBA players; each solve gives a clue to the next"). After How to play (5 steps) I also understood rank, reasons, carryover and hints. The How to play dialog auto-opens on first visit, which is good.
- The carryover card ("THE CONNECTION: Your mystery player: Shared a roster with X (Lakers 1996-98)") is the best part of the design: it gave me a concrete first guess in every round 2-7.
- Rank + reason feedback is useful but plateaus: when ~6 players share the same team window they all rank #2-#30 ("AT THE RIM" / "IN THE PAINT") and the reason ("Teammates: Spurs 2011-16") is identical, so it stops discriminating. This is where I felt lost.
- The latest guess does appear in the guess history list at the bottom (tagged LATEST, sortable CLOSEST/NEWEST). The jersey stays still during play (no animation on the jersey area; only screen wipe, pop-in and rank count-up animate).
- No forbidden words seen ("wrong", "invalid", "failed", "incorrect"); pass copy is kind ("Passing is fine. Keep going.").

## What confused me
1. Round 3 reveal screen lists TWO "next up" bullets ("shared a roster with Elden Campbell (including Lakers 1994-96)" and "...with Kobe Bryant"), later labelled THE CONNECTION / ALSO. I did not know whether I needed both, either, or which was the "real" one. Both turned out to be true of the answer.
2. Reasons on a guess describe the guess vs the hidden player, not vs the carryover player. "Eddie Jones: Teammates: Lakers 1994-98 and Hornets 1998-00" reads like a Kobe fact until you realise it is about the mystery. I had to infer that the mystery player was a Hornets teammate of Jones (that was a nice deduction once I got it, but I never was told).
3. Tier names: "VETERAN" (round 5) sounds easier than "ALL-STAR" and "ALL-NBA" before it. "LEGEND" (round 6) and "FINAL BOSS" were Boris Diaw and Leandro Barbosa, not legends. The label is a difficulty rung, but reads like a description of the player. The start text "The first player is an NBA superstar" is also not true in every random chain (Kevin Love, 5x All-Star).
4. Guessing an already-solved player (Kobe in round 3) is allowed and returns #396 "Teammates for 1 season", which spends a guess on nothing useful. Autocomplete shows "guessed" for repeats but not "already solved in this chain".
5. After a reload the title says only "CONTINUE CONNECTED 7" with no "3 of 7, 1,270 pts". I could not tell where I was before pressing it.
6. "(editorial, unverified)" after career awards on the reveal looks like the game doubting itself.
7. Random chain: "Play another chain" is only offered after finishing; the title shows "PLAY CONNECTED 7" after a random chain with 0 guesses is reloaded (a zero-guess random chain is not saved, a chain with 1+ guesses is). Not a bug I would report, but I accidentally threw away a fresh random chain by reloading.

## What I expected to happen
- That the free "ERA AND ROLE" hint on round 1 would be enough to name a superstar. It was (guard, debuted 1990s, ended 2010s: Kobe, 1 guess).
- That a rank of #2 meant I was one name away. It does not: Parker #2, Stoudemire #2, Divac #2 were all not the answer, and the answer was in a different bucket (Diaw, Barbosa, Campbell). #2 felt like a near miss that sent me in circles.
- That the score would drop visibly with each guess. It only changes at solve time ("worth up to N pts", progress bar of 6 segments fills red). I did not understand the segmented bar until round 2 (it seems to be a closeness meter, not guesses left).

## Where I felt lost
Yes, three times, all the same cause: a big cluster of same-team candidates with an identical reason and near-identical ranks.
- Round 2 (Lakers 1996-98, guard-to-center hint): I guessed Shaq #4, Eddie Jones #7, Horry #14, Van Exel #16, Fisher #19, Fox #20 and then Vlade Divac #2. All "Teammates: Lakers". Nothing told me the answer was a big man who also went to the Hornets. The free hint after guess 5 ("A center who debuted in the 1990s, final seasons in the 2000s") was the thing that rescued me and I still needed 9 guesses; a real casual fan stalls here.
- Round 5 (Spurs 2005-09): Ginobili #3, Duncan #4, Parker #5, Kawhi #26, Bowen #34 and then I ran out of famous Spurs. Needed the free hint (forward, 2000s to 2010s) and then guessed Diaw/Jefferson before Matt Bonner. A casual fan does not know Matt Bonner.
- Round 6 (Spurs 2011-16 again): Green #18, Mills #21, Kawhi #30, Parker #2, Ginobili #7, Duncan #12 before Diaw. No hint was available until guess 5, and I opened none.
Cause: the carryover clue ("shared a roster with X, Spurs 2011-16") matches 15+ people, and the rank/reason feedback gives no further direction. The "next step" is only to open a hint or pass.

## What would make me stop playing
- A round-2 style stall with no visible next step (nine guesses at the same Lakers cluster). I would use "Stuck? Pass" by guess ~8; the pass flow itself is gentle (confirm "Pass this player for 0 points?", reveal, "Passing is fine").
- Needing to know obscure role players (Campbell, Bonner). I would stop and call it trivia, which the game says it is not.
- Not seeing my progress on the title screen after leaving.

## Timeline: Playthrough 1 (daily chain, phone 390x844)
- Title: arcade look, "Connect the seven", jerseys 1-7, "Name the mystery NBA player. Solve one and it unlocks a clue about the next." How to play auto-opened (screenshot 01, 02-howto-step3/4). Skipped neither; read all 5 steps: objective, guess, follow clues (illustrative ranks), carryover, scoring ("Fewer guesses and hints score more... one is free after 5 guesses. Stuck? Pass a player for 0 points.").
- R1 ROOKIE (400 max): free hint "guard, debuted 1990s, final seasons 2010s". Typed "Kobe Bryant", Enter on the single suggestion, found in 1 guess, +400. Reveal screen (05). Lucky and satisfying but a gimme.
- R2 STARTER (500): carryover "Shared a roster with Kobe Bryant (including Lakers 1996-98)" (06). 9 guesses, one free hint, +340. First meaningful guess was Shaq (#4, "AT THE RIM"). Stalled as described above; solved Elden Campbell.
- R3 ALL-STAR (600): two-bullet carryover (12). Wasted guesses on Magic Johnson (#530 FAR END), Eddie Jones (#7 again), Kobe (#396). Solved Cedric Ceballos after 4 guesses, +530, no hints. Reloaded here (TEST 4).
- R4 ALL-NBA (700): "Shared a roster with Cedric Ceballos (Mavericks 1997-00)". Dirk #6, Nash #2, Finley solved in 3, +640.
- R5 VETERAN (800): Spurs 2005-09. 8 guesses, one free hint, solved Matt Bonner, +580.
- R6 LEGEND (900): Spurs 2011-16. 7 guesses, solved Boris Diaw, +680.
- R7 FINAL BOSS (1000): Suns 2005-08. Nash #13, Stoudemire #2, Marion #11 then Barbosa solved in 4, +880.
- Final screen (25-final-phone): 4,050 "out of 4,900 - daily streak 1", per-round rows with guesses and points, "YOUR CHAIN" listing each link sentence, SHARE SCORE, UNLIMITED PLAY, BACK TO TITLE, "New daily lineup at midnight Eastern." Satisfying; the chain list is the nicest moment ("Elden Campbell shared a roster with Kobe Bryant..."). I wanted a visual of the chain more than seven stacked text cards.
- Passes used: 0. Hints used: 2 (both the free one after 5 guesses), both helpful (they gave era/position, which was exactly what I was missing).

## TEST 4: leave and return
- I reloaded between every action, so this was exercised heavily. A reload always lands on the title screen; the button changes to "CONTINUE CONNECTED 7".
- After round 3 solved (ceballos reveal): reload -> title (14) -> Continue returned to the Ceballos reveal screen with score 1,270, board 1-3 filled, chain text, and the round-4 carryover bullet ("Cedric Ceballos (Mavericks 1997-00)"). Correct. Continue then opened round 4 correctly.
- Mid-round reopen with guesses and a hint: round 2 (6 guesses + revealed hint "A center who debuted in the 1990s...") and round 5 (5 guesses + hint "A forward who debuted in the 2000s...") both came back with the exact guess list, ranks, closest badge, hint text and "hints left" state. Carryover clue persisted. No answer leaked.
- Gaps: the title does not say how far along you are (see Confused #5). A random chain with zero guesses is not persisted (see Confused #7). I did not test next-day rollover.

## TEST 6: second chain (random)
- After finishing, the title shows "PLAY ANOTHER CHAIN", "You finished today's chain with 4,050 pts. A new one arrives at midnight Eastern.", "VIEW TODAY'S RESULTS", "Streak 1" (27). The offer was obvious. (An "UNLIMITED PLAY" button on the final screen also exists; I did not use it.)
- Random chain 1: "RANDOM - ROOKIE", first clue a guard debuted in the 2010s... after a reload before guessing it re-rolled (expected, see Confused #7).
- Random chain (profile 3): R1 forward debuted 2000s still active (Kobe was #981, reason "Different position: this guess is a guard", a useful reason). Used "Stuck? Pass" on R1: confirmation "Pass this player for 0 points? KEEP PLAYING / YES, REVEAL" (33), reveal "NEXT TIME: Kevin Love... Passed: 0 points. Passing is fine. Keep going." (34). Carryover for R2 "shared a roster with Kevin Love (Cavaliers 2014-19)"; LeBron #3, Kyrie #20, Thompson #47 (desktop shot 35). I stopped playing after round 2 guesses here; second chain is NOT a full playthrough.
- Fresh? The "START HERE" and "Who is it?" onboarding boxes repeat on random R1 identically, the round ladder and card layout are identical, and the carryover phrasing is the same template ("shared a roster with X (team years)"). What changed is the players and era. It feels like the same game with new names, not a new shape. Fine for replay, but I could not name a structural difference.
- Motivation to continue: moderate. I wanted another chain because round 2-3 clue-solving is the fun loop; I would not replay if I had stalled at round 2.

## Bugs / visual issues found
1. Found-it card, name box overlaps the years/teams line: "1996-2016 - Lakers" and "1990-2005 - Lakers, Hornets..." are clipped by the bottom border of the name plate on phone. Steps: solve any round on 390x844. See `first-time/05-first-guess.png`, `first-time/11-solved.png`.
2. How to play step 3 on phone: "Klay Thompso/n" breaks mid-word in the example card (second line wrap) and the dialog needs scrolling to reach Back/Next. See `first-time/02-howto-step3.png`.
3. Reveal screen "NEXT UP: PLAYER 2 OF 7" heading wraps leaving a lone "7" on the second line. See `first-time/06-round2-start.png`, `first-time/34-pass-reveal.png`.
4. Content: "Pelicans" listed for Elden Campbell's 1990-2005 career (franchise name anachronism; Hornets franchise in 2004-05 was the New Orleans Hornets). Possibly a franchise-lineage label choice; I could not verify from a ground-truth file, so confirm before treating as a defect.
5. First-run How to play dialog traps focus over the title buttons (expected, but the "Or play a random chain" button is under the step-nav until dismissed; keyboard-only users must dismiss first). Not a bug, noting.
6. Title button "CONTINUE CONNECTED 7" gives no progress info (UX gap, not a defect). `first-time/14-title-after-reload-r3.png`.
No console errors or page errors were observed in any run. Jersey did not animate during play (pixel hashes of the jersey area were identical across 2 seconds before and after a guess).

## Rubric scores (1-5; AI-simulated first-timer, hypothesis only)
| Criterion | Score | One-line evidence |
|---|---|---|
| Clarity | 4 | Goal clear after title and How to play; carryover card used in guess 1 every round; double-bullet R3 reveal is murky. |
| Feedback quality | 3 | Rank and badge clear; reasons are sometimes about the guess/mystery pair not the carryover, and plateau at #2-#30 same-team clusters. |
| Progression | 3 | Tier ladder visible and points rise, but Campbell/Bonner vs Finley/Barbosa did not feel steadily harder; R4-R7 felt same-style. |
| Difficulty | 3 | 1, 9, 4, 3, 8, 7, 4 guesses (median 4, two rounds near 8-9) with no passes, but I know far more than the persona; casual fan would stall R2/R5/R6. |
| Discovery | 3 | Learned Hornets/Heat links, "Campbell Lakers 1994-96" and that Bonner played with Finley; final chain list reads as a recap but I did not want to see the network again. |
| Visual quality | 4 | Cohesive calm arcade look, no flashing, jersey still; minor clipping under name plate and a mid-word wrap in How to play. |
| Replayability | 3 | Would play one more chain; second chain feels same-shaped. |
| Mobile | 4 | One-thumb, no horizontal scroll, input stays visible; list below scrolls long, dialog needs scroll. |
| Fun | 4 | Round 1 solve and the Ceballos/Finley deduction chain were enjoyable; stalls in R2/R5/R6 were not. |
Gates: cold start (informed first guess within 20s of seeing the card) passed every round in the daily chain for me, would not for a real casual fan in R5-R6. Language gate: no forbidden words observed.

## Top 5 recommended fixes (ranked by impact)
1. Give a visible next step when a team-window cluster stalls: a second link or hint offer after ~5 same-team guesses with no new bucket (R2, R5, R6), and make the free hint prompt prominent (e.g. "Free hint ready" button highlight). The only exits I found were the free hint at guess 5 or passing.
2. Make rank/reason feedback discriminate inside a cluster: when several guesses share the same teammate window, show the extra dimension (position/era/"also a Hornet") so #2 does not look like a near miss. Reasons about the mystery vs the carryover should be labelled ("with the mystery player").
3. Clean the multi-link reveal and carryover: one card, one primary link plus a clearly labelled "also true" line; fix the R3 two-bullet wording and add "3 of 7, 1,270 pts" to the title Continue button.
4. Prevent wasted guesses on already-solved/anchor players (mark "already in your chain" in autocomplete) and rename tiers so they do not claim the player is a "Legend"/"Superstar" ("Round 6", or difficulty-based labels), plus drop "NBA superstar" from the start text when the first player is not one.
5. Polish: fix name plate/years overlap on found cards, the "Thompso/n" wrap and lone "7" heading wrap; make chain 2 feel different (different onboarding, link phrasing variety, a visual chain on the final screen); soften "(editorial, unverified)".

## Files
- Report: /home/user/sports-contexto/docs/phase3/playtests/first-time-player.md
- Screenshots: /home/user/sports-contexto/docs/phase3/playtests/first-time/ (01 title, 02 how-to steps, 04-06 round start/reveal, 11-14 round 2/3 states, 17-25 rounds 4-7 and final, 26-35 second chain, pass flow, desktop 1280x800)
