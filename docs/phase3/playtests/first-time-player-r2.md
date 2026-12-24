# First-time player playtest, round 2: Proximo Hoops "Connected 7" (build /tmp/proximo-preview-r2.html)

Method: Playwright Chromium, 390x844, touch + mobile emulation, file:// load, fresh profile. Scripts in /tmp/pt-first-r2/. Screenshots in `docs/phase3/playtests/first-time-r2/` (13 PNGs, ~960 KB). No repo source was modified.

**Honesty caveat.** This is an AI simulating a casual fan with about 40 names. It is not user data and does not show real retention. I know far more players than the persona. Timings are scripted taps, so "time to first guess" is my estimate of reading time (under about 20 s every round), not measured human time. Several answers (Elden Campbell, Matt Bonner, Boris Diaw, Leandro Barbosa) are players a real casual fan would not name. I got them by walking the carry card, the rank ladder, the chips, and hints. The headless run cannot show the soft keyboard, so "keyboard never hides the card line" is not tested.

## Summary
- Daily chain finished: 7 of 7, 0 passes, 2 hints used (1 paid). Score 3,910 of 4,900, "LEGEND", daily streak 1. Guesses per round: **1, 8, 5, 3, 4, 7, 6** (34 total, median 5). This is the same seven players as round 1 (Kobe, Campbell, Ceballos, Finley, Bonner, Diaw, Barbosa), so the comparison is like for like.
- Random chain: Embiid (2 guesses), Maxey (2), Bam Adebayo via a college link (6), then I passed on round 4 (Kelly Olynyk) to test the pass flow. That is 3 solved rounds plus 1 pass, past the 2-round minimum.
- Reload mid-round (R6, 1 guess in): title showed "CONTINUE: PLAYER 6 OF 7". Continue restored the board, score, chain line, guess and rank, and no answer leaked.

## Think-aloud notes
- **Title.** A first-visit How to play dialog opened over it automatically. I read all 5 steps (objective, guess, "rank #1 is the mystery player", carry, scoring). Step 3's example (Klay #3, Durant #41, Russell #2,100) taught rank well. Step 3 never shows the FITS badge or the dashed "not shared" chip.
- **R1 (Warm-up, 1 guess).** Free hint "guard, debuted 1990s, final seasons 2010s". I typed "Kobe", the dropdown showed Kobe Bryant first, and I tapped it. Cold start was well under 20 s. It is a gimme (1 guess). That is right for a warm-up and the "WARM-UP: 1 guess" line was satisfying.
- **R2 (8 guesses, 1 free hint).** Carry card: "Shared a roster with Kobe Bryant (including Lakers 1996-98)". Yes, I used it in guess 1 (Shaq, #4, FITS THE CLUE). Fisher #19, Horry #14, Van Exel #16, Eddie Jones #7. Jones's chip "Teammates: Lakers and Hornets" was the best clue: the mystery player was a Lakers and Hornets teammate of Jones. Free hint at guess 5 ("a center, debuted 1990s, final seasons 2000s"). Then Mourning #34 (chip "Both played for the Hornets"), Divac #2, and Elden Campbell solved. Divac at #2 with the CLOSER tag was a near-miss trap, as in round 1.
- **R3 (5 guesses, 1 free hint).** Single carry bullet now. Magic Johnson came back #530 FAR END, which was a nice surprise (he played with Campbell, but the mystery is far from him). Van Exel #28, Jones #7 ("Lakers and Heat"), Shaq #132, then the free hint (forward, debuted 1990s), then Ceballos.
- **R4 (3).** Dirk #6, Nash #2, Finley solved. **R5 (4).** Duncan #4, Parker #5, Ginobili #3 (chip: rookie classes a year or two apart), then Matt Bonner. I picked Bonner from that rookie-class chip, not from knowing him.
- **R6 (7, 1 hint).** All five Spurs guesses were "FITS THE CLUE, Teammates: Spurs", with ranks 2, 7, 12, 18, 30. They look identical and give no direction. The free hint (forward, 2000s to 2010s), then Aldridge #68, then paid hint 2 "Career path: Hawks -> Suns -> Bobcats -> Spurs -> Jazz", then Diaw. This is the same stall as round 1, and it is still the weakest moment.
- **R7 (6).** Nash #13, Stoudemire #2 (CLOSER), Marion #11, Grant Hill #120, Joe Johnson #9, free hint (guard, 2000s to 2010s), Barbosa. No paid hint.
- **Chips and rank.** I understood the number as "lower is closer" and the zone words (AT THE RIM, IN THE PAINT, MID-RANGE, THREE-POINT LINE, DEEP, FAR END) as fun flavour for the same number. I read the chips under the name as "how this guess relates to the mystery player". The dashed chip ("Different position: this guess is a forward") read clearly as a mismatch. After a few guesses I used chips as the real signal: "Both MVPs" gave me Embiid at once, and "Rookie classes a year or two apart" dated the answer.
- **FITS badge.** I read it as "this guess satisfies the card". It worked best in the random college round (Anthony Davis #113 FITS: "fits the clue but is not close", which taught me badge and rank are different). The tutorial never explains it. I never saw "FITS BOTH CLUES" in about 40 guesses.
- **Solved-player marking.** In round 3 I typed "Kobe". The row was greyed and disabled: "solved: player 1". I could not waste a guess on him. That fixes round-1 confusion #4.
- **Reveal.** The "How they connect" box is a single link. "NEXT UP" carries the next carry card. In the random chain a second "Also:" line appeared after the pass (Olynyk and Adebayo both true), and it was clear.
- **Final.** Score, a strip of 7 numbered jerseys joined by lines ("6 links connect your 7 players. Arcs are extra links back to an earlier player."), per-round rows, a "YOUR CHAIN" list of sentences, SHARE SCORE, PLAY ANOTHER CHAIN, BACK TO TITLE. The "network picture" is just a line of 7 colour-coded jerseys with no names, and no arcs appeared, so the caption about arcs did not apply to this chain. I wanted to see the picture again, but there was nothing new in it beyond the text list.
- **Share text** (copied to the clipboard): `PROXIMO HOOPS #6 - DAILY CHAIN / 3,910 PTS - LEGEND - 34 guesses - 6 links / [7 coloured squares] / <page URL>`. It reveals no names and is easy to post. The square colours are not explained anywhere I saw (green, yellow and blue squares for 1, 8, 5, 3, 4, 7, 6 guesses). The URL in my copy was file:// because of how I loaded the page.
- **Random chain.** R1 "a center who debuted in the 2010s and is still active": Jokic (#9, chip "Both MVPs") then Embiid. R2 carry "shared a roster with Embiid (76ers 2020-26)": Harden #67, then Maxey. R3 carry "went to Kentucky, like Tyrese Maxey" was a new link type, a pleasant surprise: Davis #113, Booker #85, Towns #16, Randle #82, Murray #38, free hint "a center", then Adebayo. R4 "Heat 2017-20": Wade #628 (far, despite "Teammates: Heat"), LeBron #900 FAR END, then passed: "Passed: 0 points. Passing is fine. Keep going." The pass flow is kind and calm.

## Gates and checks
- **Cold start (informed first guess within 20 s of seeing the card).** Pass in all 7 daily rounds and 4 random rounds for my (richer than persona) knowledge. For a true 40-name casual, R3 (Lakers 1994-96, Campbell), R5 and R6 (Spurs) are borderline, because only Magic, Duncan, Parker, Kawhi, etc. are available. I would call it a pass with risk, not a clean pass.
- **Language gate.** Pass. I scanned `innerText` on title, How to play (5 steps), menu, stats, every round state, solved, passed, pass-confirm and final screens for wrong / invalid / failed / incorrect / game over. None found. A grep of the whole HTML only hits the DOM event name "invalid" in the React runtime. The "lose" substring hit was the word "CLOSE".
- **Latest guess appears exactly once in history.** Pass. After guessing LeBron there is exactly 1 `li` row in the history list ("#900 | LeBron James LATEST"). The same guess also appears in the separate "Latest guess" plate above and in a screen-reader live region. That is intended, and I saw no duplicate history row.
- **Jersey static in gameplay.** Pass. Two screenshots 700 ms apart of the header/mystery-jersey area were byte-identical, and the only CSS animations running were `wipe` (screen change), `popin` and rank `count`. No flashing.
- **Errors.** No console or page errors during the whole run.
- **Mobile.** No horizontal scroll. Tap targets: Menu 48x48, round pips 44x44 (pip 1 is 38x44), hint button 239x44, pass 235x44, suggestion rows 322x58. The dropdown opens upward over the card/jersey while typing. I did not test the soft keyboard.

## Rubric (1-5; AI-simulated first-timer, hypothesis only)
| Criterion | Score | Evidence |
|---|---|---|
| Clarity | 4 | After How to play I used the carry card for guess 1 in rounds 2-7 unprompted; FITS badge and chip meaning had to be inferred (no tutorial entry). |
| Feedback quality | 3 | Chips ("Both MVPs", "Lakers and Hornets") are strong and the badge teaches "fits is not close", but Spurs R6 gave five identical "Teammates: Spurs" rows at ranks 2-30. |
| Progression | 3 | Ladder labels (Warm-up to Final Boss) and rising "worth up to 400-1000" are visible, but guesses were 1, 8, 5, 3, 4, 7, 6, so the ramp is announced, not felt. |
| Difficulty | 3 | Median 5 guesses, no stall above 8, yet I solved only by hints/elimination on Campbell, Bonner, Diaw; a real 40-name fan stalls at R2, R5 or R6. |
| Discovery | 3 | Learned Campbell played in both Lakers and Hornets with Jones, Bonner-Finley, and the Kentucky link; the final chain list is a recap, and the picture adds nothing new. |
| Visual quality | 4 | Cohesive calm arcade look, jersey still, nothing clipped; remaining nit is the lone "7" wrapping in the "NEXT UP: PLAYER N OF 7" heading. |
| Replayability | 4 | The random chain surprised me with a college link and a "Both MVPs" chip, and I wanted to see where the chain went after the Adebayo solve. |
| Basketball authenticity | 4 | Every link I checked looks right to a fan; wording is a little stiff in places ("Different position: this guess is a forward", "Lakers, Hornets, Hornets, Pistons"). |
| Mobile | 4 | One-thumb, no horizontal scroll, targets 44 px; soft-keyboard behaviour not testable here. |
| Fun | 4 | Kobe in one guess, the Jones "Lakers and Hornets" deduction and Kentucky round were fun; R6 Spurs was a slog. Average 3.6. |

Average 3.6. The release bar says target >= 4 and no criterion < 3: no criterion is below 3, but four are at exactly 3 (Feedback, Progression, Difficulty, Discovery), so the average is under the 4.0 target.

## Top 3 weaknesses
1. **Same-team clusters still stall (R2, R6; round 1's top issue).** Five Spurs guesses had the same reason and ranks 2-30, and the only exits were the free hint at guess 5 and a paid hint. Rank #2 (Divac, Parker, Stoudemire) still reads as "one away" and is not. A visible "free hint ready" nudge, or a second discriminating chip, would help.
2. **FITS badge is unexplained and appears inconsistent to the player.** It never appears in How to play. It was missing on genuine teammates: Van Exel vs the Kobe card (the data shows him on the Lakers 1996 and 1997), Magic Johnson vs the Campbell card, Dirk vs the Ceballos card, Aldridge vs the Bonner card, Harden vs the Embiid card. It showed for guesses who cover the full window (Fisher, Shaq, Jones, Parker). My hypothesis, not confirmed from source: the badge needs overlap across the whole shown window, but the chip still says "Teammates", so the player sees contradictory signals. I never saw "FITS BOTH CLUES".
3. **The final "network" is only a numbered line.** It has no names and the caption mentions arcs that did not exist in the daily chain; the chain list below is a repeat of the sentences already shown on each reveal. Round 1 also asked for a real visual. Smaller: share squares have no legend, and the "NEXT UP: PLAYER 5 OF 7" heading orphans the "7".

## Possibly wrong or stiff (verified against the game's own screens; no recent-trade claims asserted)
- Elden Campbell reveal: "1990-2005 - Lakers, Hornets, Hornets, Pistons". Hornets appears twice, probably Charlotte and New Orleans stints listed separately. Read as a typo. (Round 1 had "Pelicans" here; now gone.)
- Search label for James Harden shows "CLE" and Kawhi "LAC", Michael Finley "BOS", Shaq "BOS". These are last-team labels. I cannot verify the recent ones (Harden, Kawhi, Davis "WAS", Towns "NYK", Randle "MIN") and they may reflect trades after my knowledge; confirm against `player-season-team.json` rather than trusting me.
- Olynyk reveal says "Shared a roster with Bam Adebayo (including Heat 2017-20)" and then "Also: ... Heat 2017-23". I can neither confirm nor refute the end years. The game's own lines are internally consistent with the reveal.

## Compared with round 1 (`first-time-player.md`, read after playing)
Fixed or improved since round 1:
- Round-3 two-bullet carry is now a single clear card.
- Title Continue now says "CONTINUE: PLAYER 6 OF 7" (round-1 gap #5).
- Autocomplete marks and blocks solved players ("solved: player 1"; round-1 gap #4).
- Tier names are now difficulty rungs, not "LEGEND/VETERAN" that sound like player descriptions (round-1 gap #3). "LEGEND" is now the final score title.
- How to play step 3 no longer breaks "Thompson" mid-word.
- The name plate does not overlap the years/teams line.
- A visual chain strip and share text were added; a link variety (college, MVP, position) appears in the random chain.
- "(editorial, unverified)" never appeared.

Same or not fixed:
- The Spurs/Lakers cluster stall (R2 8 guesses vs 9; R6 7 vs 7) and Divac/Parker-style #2 near-miss decoys.
- Lone "7" wrapping in "NEXT UP: PLAYER N OF 7".
- Needing obscure names: Campbell and Bonner again.
- Daily guess shape is almost unchanged: 1, 8, 5, 3, 4, 7, 6 vs 1, 9, 4, 3, 8, 7, 4. Total score 3,910 vs 4,050 in round 1 (points per round changed and I used a paid hint in R6).
- Replayability is up (3 to 4) mostly because the random chain had varied link types; Clarity and Visual quality are unchanged at 4; Feedback quality, Progression, Difficulty and Discovery stay at 3.

## Files
- Report: /home/user/sports-contexto/docs/phase3/playtests/first-time-player-r2.md
- Screenshots: /home/user/sports-contexto/docs/phase3/playtests/first-time-r2/ (01 how-to step 3, 02 title, 03 round 1, 04 R2 carry + first guess with FITS, 05 solved marker in search, 06 Continue after reload, 07 final boss solved, 08 final score, 09 chain list, 10 share copied, 11 random Kentucky link, 12 pass reveal, 13 menu)
