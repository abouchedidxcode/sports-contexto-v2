# Product critic round 2: Connected 7 (build /tmp/proximo-preview-r2.html)

I am an AI critic. Everything below is from scripted Playwright play plus reading every screen; none of it proves real retention. Scope: the daily chain at 1280x800 (all 7 rounds, final, share text), one random chain at 390x844, plus 14 random chains at 390x844 played by passing every round (to read all clues and answers; 98 rounds), title/tutorial/pass/duplicate-guess checks. Screenshots: docs/phase3/playtests/critic-r2/ (8 PNGs).

Caveat on difficulty: I know the NBA and the round-1 critic already knew this daily chain (Kobe, Campbell, Ceballos, Finley, Bonner, Diaw, Barbosa; same chain as r1, so the daily itself did not change). My guess counts (1,1,4,3,7,4,2 = 22) are a lower bound for casual players. R7 FINAL BOSS fell in 2 guesses.

## Round-1 weaknesses: status
1. Fake ramp / wrong tier labels: PARTLY FIXED.
   - Labels are fixed: WARM-UP, EASY, MEDIUM, TOUGH, HARD, EXPERT, FINAL BOSS, and they now name difficulty. Recognition does rise across random chains (R1 Kareem/Garnett/Wade/Erving/Duncan; R7 Harvey Grant, Danny Green, Earl Boykins, Jabari Parker). This is a real, visible improvement.
   - The felt ramp is still flat. Daily: guesses 1,1,4,3,7,4,2. Rounds 2 and 3 were one-guess/four-guess lookups (Campbell on guess 1 only because I knew r1). "Tim Duncan: rank 764" in R7 shows a wrong-team guess is clearly cold, but a Suns-2005-08 clue still lets any fan name Barbosa or Marion straight away. Later rounds do not show a larger pool in practice: R6 "Spurs 2011-16" gave Diaw in 4 and R7 in 2. "Larger qualifying sets" did not translate into difficulty.
   - Hub cap is not felt: random chain 9 is Barkley -> Kevin Johnson -> Rambis -> Chambers -> Majerle -> Hornacek, five rounds of "Suns"; chain 12 has four Knicks rounds; chain 5 and 6 repeat Zach Randolph/Tayshaun Prince/Grizzlies.
2. Roster-only, same-shaped clues: PARTLY FIXED.
   - Fixed: FITS THE CLUE badge exists and works (Shaq, Fisher in R2, see 17-m-r2-guesses.png); chips are now franchise-only ("Teammates: Lakers"), no more years repeating; random chains mix link types ("Went to UCLA, like Bill Walton", "Went to Duke", UConn, Texas, North Carolina, Michigan State). The daily chain is still 100% roster links and reads identically each round.
   - Not fixed: the chord ("ALSO") is mostly redundant. Examples: Duke chains show "Went to Duke, like Jabari Parker / ALSO / Went to Duke, like Kyrie Irving" (same fact twice, no narrowing); "Shared a roster with Rasheed Wallace (Pistons 2003-09)" next to a Randolph link; chain 9 shows two Suns stints that differ by a year. A chord should narrow, these do not.
   - Badge inconsistency: Dirk Nowitzki (rank 6) and Steve Nash (rank 2) get no badge against "Shared a roster with Cedric Ceballos (Mavericks 1997-00)", though both were Mavericks in that window. The ledger (player-season-team.json) gives Ceballos DAL 1997-98 and 1999-00 only, so the displayed range "1997-00" spans a gap and the badge presumably uses a 3-shared-season rule that a player cannot see. Finley, the answer, shares 1997-98 and 1999-00 only per the ledger. Per the repo's fact-verification rule I flag this as a ledger/wording mismatch to confirm, not a proven error.
   - Daily clue hedging remains: "(including Lakers 1996-98)" in R2, R3 and "(including Suns 2005-08)" in R7. Barbosa/Diaw Suns 2005-08 is a full 3-season overlap in the ledger and is still hedged, so "including" reads as unfinished.
3. Thin payoff / replay: PARTLY FIXED.
   - Fixed: final screen now has a numbered dot network with a dotted arc (visible for chords), a per-round list, and the share text carries "6 links": `PROXIMO HOOPS #6 · DAILY CHAIN / 4,900 PTS · HALL OF FAME · 7 guesses · 6 links / squares`.
   - Not fixed: the picture is tiny (about 300px wide, faint 1px dots and dotted arc, no jerseys, no relation labels), and on the daily it is a straight line with no arcs, so "Arcs are extra links" explains something absent. The count wording is confusing: "6 links connect your 7 players" (daily), "7 links" and "8 links" in random chains (spine 6 plus chords) with no explanation. "YOUR CHAIN" is still text repeating "X shared a roster with Y" six times. Share text has no shape. Nothing on the title or final tells a player what kind of chain they got (roster, college).

## Rubric (1-5; target average 4, none below 3)
| Criterion | Score | Evidence |
|---|---|---|
| Clarity | 3 | Card, badge and "Lower rank means closer" are clear. Tutorial still auto-opens over the title on first load (16-m-firstload.png; same as r1 O7). "Teammates: Lakers" chip vs the card's "Shared a roster with Kobe (including Lakers 1996-98)" is still not explained. Link counts on the final (6/7/8) unexplained. |
| Feedback quality | 3 | Rank, zone, FITS badge are good. Badge rule invisible and inconsistent (Dirk/Nash no badge). Duplicate guess is silently ignored with no message (history stays one row, no duplicates, but a player gets no feedback). |
| Progression | 4 | Labels now true and recognition rises; later rounds in random chains are real deep cuts. Held back by hub runs (Suns x5) and flat guess counts. |
| Difficulty | 2 | Daily lower bound 22 guesses for 7 rounds, median 3-4; R7 solved in 2. Below the 4-15 median window and four of seven rounds at or under 4. Cold start never stalls but nothing resists. |
| Discovery | 3 | Pass reveals teach (Pau Gasol -> Jason Williams -> Divac -> Peja is a nice trail; UCLA trio Kareem/Walton/Goodrich). Daily is still one story (Lakers/Mavs/Spurs/Suns). |
| Visual quality | 4 | Cohesive, calm, no overflow (scrollWidth 390), input at y=556 on mobile, not covered. Final network too small and faint. Continue button at y=736 on desktop clear screen (below 800 fold only marginally), 1126 page height. |
| Replayability | 3 | Variety exists (college chains, different openers) and share has links count, but random chains are repetitive (see below) and the share carries no shape. |
| Basketball authenticity | 3 | Phrases are conservative and ledger-driven. Odd: team lists "Hornets, Hornets" for Campbell (answer card "Lakers, Hornets, Hornets, Pistons"); stint ordering "Hornets 1988-91 and Jazz 1986-87" (non-chronological); "including" hedges; Ceballos DAL range spanning a ledger gap. Confirm against ledger before treating as bugs. |
| Mobile | 4 | One column, taps fit, no horizontal scroll; page is 1285px tall in R2 with two guesses. |
| Fun | 3 | Pleasant and calm; no round except R5 (7 guesses) made me think. College rounds are more varied but the Duke run (5 rounds "Went to Duke") is tedious. |
Average 3.2. Gates: language PASS (no wrong/invalid/failed/incorrect/game over in any screen; "invalid" in source is React internals; passing says "Passing is fine. Keep going." and the card says NEXT TIME). Cold start PASS (every round had an obvious first guess, which is also why difficulty is low). Answer leak PASS: across 98 revealed rounds no answer name token appeared in its own pre-solve clue (note two answers with accented/odd names were unparsed by my script: Luka Doncic R1 and Nene R7 were checked by eye, clean). Duplicate guess history: PASS. Dead buttons: none found (tutorial, play, random, hint, pass, keep/reveal, continue, see chain, share copied to clipboard, play another, back to title).

## Other adversarial findings
- Random chains are not very random: chains 2 and 4 both go Luka -> Kyrie Irving -> Grayson Allen -> Duke x4 -> Jabari Parker -> Duke; Jerry Stackhouse, Antawn Jamison, Larry Johnson each appear in 3 of 14 chains, Isiah Thomas and Julius Erving open 2 each. The "Duke like Kyrie" chord appears every round in those chains.
- Information is not withheld unfairly: carry card shows the link; hints do not restate it. Withheld-ness is fine; the problem is the opposite (too much given).
- Passed round label "NEXT TIME" and final grade "ROOKIE" at 0 points reuse a tier-ish word as a grade, which collides with the cleaned-up difficulty ladder.

## Top 3 remaining weaknesses
1. The felt difficulty is still flat and hubby: median 3-4 guesses, final boss in 2, same-franchise runs of 4-5 rounds. Fix by enforcing the hub cap and by making the later-round qualifying set larger in practice (not just in gate numbers) or requiring a link that is not the obvious teammate.
2. Chords add nothing: same college twice, same franchise twice. They should only appear when they narrow the field, and the badge rule (3 shared seasons) must match the wording or be shown.
3. Payoff is still thin: small faint network, confusing link count, daily chain with no arcs, share text without shape.

## Recommendation
Ship as a DRAFT PR: yes. The round-1 label, chip, badge and share-link changes are real, the language and leak gates pass, and there are no dead controls or overflow. Do not call it release-ready: average 3.2 is under the 4 target and Difficulty is 2.

## Single most valuable next change
Make the final network the payoff: a full-width picture with seven jerseys, labeled edges (roster / college / etc.) drawn in order, a plain "Links you found" line (and drop the 6/7/8 wording), plus a share string carrying the shape. Then, in the same pass, gate the chord on narrowing and cap same-franchise runs.
