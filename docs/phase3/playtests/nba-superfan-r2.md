# NBA Superfan Playtest, Round 2: "Connected 7" (build /tmp/proximo-preview-r2.html)

Persona: AI-simulated NBA superfan. This is a hypothesis about how such a player behaves, not real player data, and it does not prove retention. Real Chromium via playwright-core at 1280x800. Mobile was not tested (n/a). Screenshots: `docs/phase3/playtests/superfan-r2/` (15 PNGs).

Chains played: A) daily (4,460 pts, 21 guesses), B) random (4,520 pts, 19 guesses), C) random "struggler" (3,150 pts, 95 guesses, 7 paid hints, one pass). A fourth chain was started only to check solved-player marking in autocomplete (Kareem Abdul-Jabbar, round 1 only).

Method notes, stated honestly:
- Play decisions used only knowledge, the carry clue, ranks and chips. I read the page data only after play, to verify facts and to count qualifying set sizes.
- "Time to first guess" was not measured in human terms (I am an AI driving a browser). I report the cold-start gate by whether I could name an informed first guess from the card.
- Chain C was a forced struggler: in rounds 2, 4 and 5 I deliberately withheld the answer I already suspected. Round 5 was a deliberate brute-force of 63 distinct guesses. Those rows are not a knowledge measurement.
- Facts were checked against the build's own `stints` and teammate table, and the repo ledger `nba-contexto/public/data/mappings/player-season-team.json` (one team per season, season-start year) and `family-relationships.json`, per `.claude/rules/nba-fact-verification.md`. I did not call anything wrong from memory alone for players active after 2022 (only Austin Rivers, last 2022-23, is touched, and only as a question).

## Summary

- Every link sentence I could check is true against the ledger (all 18 teammate and college links across the three chains). No wrong link. No forbidden words anywhere in the UI.
- Late rounds are better than round 1 but not yet hard. Rounds 6-7 across the three chains took 2, 5, 4, 4, 2, 2 guesses (median 3, 3 of 6 in <=2). Round 1 of this study reported 5 of 6 late rounds in 1-3 with several 1-guess rounds. Now there are no 1-guess late rounds, but half are still gimmes.
- Gimme rate over the 18 non-forced rounds: 11 of 18 solved in <=2 guesses (61%); median 2. R1-R3 are trivial, as before.
- The year windows no longer appear in chips (fixed), but chips still leak the answer: "Same rookie class (1995)", "Both played for the Clippers and Nuggets", "Teammates: Warriors and Magic". I solved three late rounds by reading one chip. A chord clue with two team windows (Jazz 2005-10 plus Jazz 2007-10 and Bulls 2010-12) gave a HARD round in 1 guess.
- New and good: a postgame network picture with arcs, college links (UCLA, Duke, Michigan State), difficulty-word round labels instead of stature labels, solved players greyed in autocomplete, a clear pass flow.
- New defects: a self-contradicting chip ("Both played for the Warriors. No team, college or country link to the mystery player"), an unexplained FITS threshold that leaves real teammates un-badged, and "Hornets, Hornets" in a team list.
- Still true from round 1: no 60-guess cap (63 guesses accepted), first-run How to play dialog auto-opens, brute-force is barely punished (63 guesses and no hints scored 200, more than 14 guesses with 3 hints scored 130).

## Per-round guess table

n = guesses, H = paid hints (free hint noted separately). "Gimme" = <=2 guesses. Candidate-set sizes are a post-hoc count from the page's own teammate table (guessable players with >=3 shared seasons with the anchor), for context only.

### Chain A: daily (same seven as the first superfan report), 4,460 / 4,900

| R | Label | Carry clue (exact) | First guess (rank) | n | H | Answer | Verdict |
|---|---|---|---|---|---|---|---|
| 1 | WARM-UP | Free line: "A guard who debuted in the 1990s, with final seasons in the 2010s." | Kobe (found) | 1 | 0 | Kobe Bryant | Gimme |
| 2 | EASY | "Shared a roster with Kobe Bryant (including Lakers 1996–98)" | Shaq #4 (FITS), Van Exel #16, E. Jones #7 (FITS) | 4 | 0 | Elden Campbell | Fair. ~34 qualifying teammates. |
| 3 | MEDIUM | "Shared a roster with Elden Campbell (including Lakers 1994–96)" | Divac #6 (chip: rookie classes a year or two apart) | 2 | 0 | Cedric Ceballos | Gimme (chip pointed at 1990 class) |
| 4 | TOUGH | "Shared a roster with Cedric Ceballos (Mavericks 1997–00)" | Dirk #6 | 2 | 0 | Michael Finley | Gimme (only ~16 qualifying) |
| 5 | HARD | "Shared a roster with Michael Finley (Spurs 2005–09)" | Bowen #34, Ginobili #3, Parker #5, Duncan #4 | 5 | 0 | Matt Bonner | Real puzzle. Ranks 3-5 were the Big Three, the answer was a role player. |
| 6 | EXPERT | "Shared a roster with Matt Bonner (Spurs 2011–16)" | Kawhi #30 | 2 | 0 | Boris Diaw | Gimme by luck (~21 qualifying), second guess a hunch |
| 7 | FINAL BOSS | "Shared a roster with Boris Diaw (including Suns 2005–08)" | Nash #13, Amar'e #2 (rookie-class chip), Marion #11, Bell #4 | 5 | 0 | Leandro Barbosa | Fair, solved from the Amar'e chip |

Round 1 of this study had the same seven players: guesses 1,3,3,2,6,6,3 (24 total) vs now 1,4,2,2,5,2,5 (21 total). The "ALSO Kobe" chord in R3 is gone from this build's daily.

### Chain B: random, 4,520 / 4,900 (the only chain with chords: 8 links, 2 arcs)

| R | Label | Carry clue | Guesses | n | H | Answer | Verdict |
|---|---|---|---|---|---|---|---|
| 1 | WARM-UP | Free line: "A forward who debuted in the 2000s, with final seasons in the 2020s." | LeBron #5 (chips: Lakers teammates, same rookie class 2003), Carmelo | 2 | 0 | Carmelo Anthony | Gimme |
| 2 | EASY | "Shared a roster with Carmelo Anthony (including Nuggets 2006–10 and Knicks 2011–14)" | J.R. Smith | 1 | 0 | J.R. Smith | Gimme (two windows = one key) |
| 3 | MEDIUM | "Shared a roster with J.R. Smith (including Cavaliers 2016–18)" | Love #52, Thompson #166, Korver | 3 | 0 | Kyle Korver | Fair |
| 4 | TOUGH | "Shared a roster with Kyle Korver (Jazz 2007–10)" | D. Williams #5, Boozer #2 (same rookie class 2002), Millsap #12, Okur | 4 | 0 | Mehmet Okur | Fair. Boozer's class chip and my knowledge that Okur's first NBA season was 2002 closed it. |
| 5 | HARD | "Shared a roster with Mehmet Okur (including Jazz 2005–10)" plus "ALSO Shared a roster with Kyle Korver (Jazz 2007–10 and Bulls 2010–12)" | Boozer | 1 | 0 | Carlos Boozer | Gimme. The chord's Bulls window plus the Jazz window is a unique key. |
| 6 | EXPERT | "Went to Duke, like Carlos Boozer" | Kyrie #22, S. Curry #39, M. Plumlee #11 ("Both played for the Clippers and Nuggets"), Rivers | 4 | 0 | Austin Rivers | Fair; the Plumlee chip leaked Rivers's two teams |
| 7 | FINAL BOSS | "Went to Duke, like Austin Rivers" plus "Also: went to Duke, like Carlos Boozer" | Tatum #815 ("Different eras"), Singler #353, Battier #40, Brand | 4 | 0 | Elton Brand | Fair; the era chip told me to go older. The two links are the same relation (redundant). |

### Chain C: random, forced struggler, 3,150 / 4,900 (95 guesses, 7 paid hints, 1 pass)

| R | Label | Carry clue | Guesses | n | H | Pts | Notes |
|---|---|---|---|---|---|---|---|
| 1 | WARM-UP | Free line: "A guard who debuted in the 1990s, with final seasons in the 2010s." | Jason Kidd | 1 | 0 | 400 | Same free line as chain A (Kobe), different answer |
| 2 | EASY | "Shared a roster with Jason Kidd (including Mavericks 1994–96)" | 13 forced-wrong guesses (ranks 148 to 795), free hint at 5, then 3 paid, then Mashburn | 14 | 3 | 130 | Hints: forward 1990s-2000s; Mavericks → Heat → Hornets; Kentucky; "Initials J. M. Named an All-Star 1 time." |
| 3 | MEDIUM | "Shared a roster with Jamal Mashburn (Hornets 2000–02 and Hornets 2002–04)" | Baron Davis | 1 | 0 | 600 | Gimme |
| 4 | TOUGH | "Shared a roster with Baron Davis (Warriors 2004–07)" | 12 guesses, all four hints, then pass | 12 | 4 | 0 | Passed. Answer was Jason Richardson (Arenas #3, Crawford #10 were the tells) |
| 5 | HARD | "Went to Michigan State, like Jason Richardson" | 62 guesses with 0 hints (brute force), then Zach Randolph | 63 | 0 | 200 | No cap at 60. Round stayed open to 63 |
| 6 | EXPERT | "Shared a roster with Zach Randolph (Trail Blazers 2001–05)" | Rasheed Wallace #2 ("Same rookie class (1995)"), Stoudamire | 2 | 0 | 860 | Gimme via class chip. About 29 qualifying. |
| 7 | FINAL BOSS | "Shared a roster with Damon Stoudamire (including Grizzlies 2005–07)" | Pau Gasol #5 ("Rookie classes a year or two apart"), Mike Miller | 2 | 0 | 960 | Gimme via class chip |

## Late-round difficulty (rounds 6-7), compared with round 1 of this study

| | Round 1 build | This build |
|---|---|---|
| Late-round guesses (R6, R7 per chain) | mostly 1, 1-3 in 5 of 6 | A: 2, 5. B: 4, 4. C: 2, 2 (median 3) |
| Late rounds in <=2 guesses | 4 of 6 were 1-guess | 3 of 6 (none 1-guess) |
| Cause of gimmes | Exact team-year windows in clue and chips | Chips naming the answer's rookie class or its team list; two-window chords |

What the build now does (read from its code after play): a late round needs a qualifying set of at least 14 (round 6) or 18 (round 7) players, and the teammate threshold for FITS and qualification is 3 shared seasons. That works: the sets I counted for R6/R7 links were 21-29 players. But set size is not the whole story. With 20+ legitimate answers, the clue still resolved in 2 guesses three times, because (a) the rank gradient is smooth, so any famous teammate lands in the top 5 and points at the answer's cohort, and (b) the chips tell you the answer's debut year, which is a strong key for a fan who knows draft classes by heart. Chain B R5 shows that the set-size gate does not cover chord intersections: Okur-and-Korver teammates on Jazz and Bulls collapsed to Boozer.

Rubric check for this persona ("some friction in rounds 6-7, zero factual objections"): partial pass on friction (R7 daily 5, R6 and R7 chain B 4 and 4), pass on zero wrong links, with wording objections below.

## Carry clue, chord links, hints, free hint, pass, unlimited guessing

- Carry clue: obvious. The card is labelled "THE CONNECTION / YOUR MYSTERY PLAYER" and I used it for guess 1 in every round 2+ without opening How to play (`03-r2-carry-card.png`). Chords: only chain B had them (the daily and chain C were plain lines with 6 links). The "ALSO" row was obvious and, with team windows, was a near-unique key. A fan would like to see chords more often, since the picture of a chain with arcs is the best part of the end screen.
- Hints: no hint repeats the carry link. Hint order Era and role, Career path, Signature, Identifier. For Jason Richardson the Signature hint is "Father of another NBA player." That is supported by `family-relationships.json` (Jase Richardson, father_son, Jason Richardson). The Career path hint's first team repeats the clue's team (Mavericks, Warriors), a mild overlap, as in round 1. Paid hints cost 12% each.
- Free hint at 5 guesses: works. The line "Free hint in 4 / 3 guesses" counts down and the button becomes FREE at guess 5 (`09-free-hint-at-5.png`). In round 1 of each chain the era line is free from the start.
- Pass: works and reads kindly. Confirm line "Pass this player for 0 points? KEEP PLAYING / YES, REVEAL", reveal card titled "NEXT TIME", "Passed: 0 points. Passing is fine. Keep going." The chain stayed intact: the passed Jason Richardson became the anchor for round 5 and is marked "(passed)" in the final list (`11-pass-confirm.png`, `12-pass-revealed.png`).
- Unlimited guessing: 63 distinct guesses accepted in one round, no cap, no nudge, round scored +200 of 800 (25% floor). Observation: 63 guesses with no hints (200) beat 14 guesses with 3 hints (130 of 500), so hints are penalised harder than brute force. Calm for the ethos, but the open question about a 60-guess cap is still undecided in this build. The guess list stayed usable (`15-62-guesses-open.png`).
- Autocomplete marks: previous guesses show "guessed", earlier solved players show "solved: player 1" and are greyed (`13-solved-marked-autocomplete.png`). Good, and it stops the "re-guess the anchor" slip. "Tony Dumas" (a minor 1994-97 Maverick) returned "No player found. Try a last name or a nickname." The dataset is not exhaustive for deep role players; the message is friendly.

## Chip / reason accuracy

Accurate and useful when they say something. Checked with ledger: "Teammates: Lakers" (Shaq, Van Exel), "Teammates: Warriors and Magic" (Arenas vs J. Richardson: GSW 2001-02, ORL 2010), "Both played for the Warriors and Suns" (Crawford vs J. Richardson), "Both played for the Clippers and Nuggets" (M. Plumlee vs Rivers: LAC, DEN in ledger), "Same rookie class (2003)" (LeBron, Carmelo), "Rookie classes a year or two apart" (Shaq 1992 vs Campbell 1990, Ginobili 2002 vs Bonner 2004, Amar'e 2002 vs Barbosa 2003, Gasol 2001 vs Miller 2000, Battier 2001 vs Brand 1999).

Defects:

1. **Self-contradicting contrast line (high visibility).** Deep guesses (rank roughly 150 and up) get a fallback chip "No team, college or country link to the mystery player" even when another chip on the same card states a team or college link. Seen: Stephen Curry "Both played for the Warriors. No team, college or country link..." (R4 chain C), Klay Thompson, Latrell Sprewell, Dirk Nowitzki ("Both played for the Mavericks. No team..."), and Kyle Singler "Both went to Duke. No team, college or country link..." (chain B R7). The code adds the contrast text when rank > 150 and the card has no teammate or family chip, even if a team or college chip exists. A fan will read this as a bug.
2. **"Barely overlap" is loose.** The "Different eras" chip fires on a debut gap of 14+ years, not on actual overlap. Reggie Miller (last season 2004) vs Zach Randolph (debut 2001) overlapped four seasons yet reads "their careers barely overlap"; Karl Malone (last 2003) overlapped three. Confidence high that this is imprecise, low severity.
3. **"Never overlapped" for Tim Hardaway vs Jason Richardson (chain C R4): possible data gap, medium confidence.** The ledger and page data end Hardaway at 2000 (Heat). My recollection is that he played 2001-02 and 2002-03 for Dallas/Denver/Indiana, which would overlap Richardson's 2001 rookie year. This is a historical fact I am fairly (not fully) sure of; please confirm before treating as a bug. Same family of issue: the ledger keeps one team per season, so mid-season stops vanish (Rivers shows Hornets, Clippers, Rockets, Nuggets, Timberwolves with no Wizards; Richardson-type lists are fine). Rivers last played 2022-23, so I flag that as a question only.
4. **Duplicate franchise name in a list.** Campbell's reveal line reads "Lakers, Hornets, Hornets, Pistons" (Charlotte 1998-2001 and New Orleans 2002 both render "Hornets"), and the clue "Hornets 2000–02 and Hornets 2002–04" reads like a typo until you know the franchise moved. The Pelicans name never shows for 2013+ seasons in Austin Rivers's line either ("Hornets" only). Era-correct, but a fan needs "Charlotte" / "New Orleans" or one merged "Hornets 2000–04".
5. **Teammate-table vs ledger mismatch, benign.** Campbell and Kobe show 3 shared seasons in the teammate table, 2 in the ledger (1996, 1997). The clue is hedged ("including Lakers 1996–98") so no visible error. Dirk and Ceballos show 2 in the table and 1 in the ledger (1999). The "Mavericks 1997–00" window spans a ledger gap (no Ceballos entry for 1998). Not wrong on screen, but the window text implies a continuous run.

## FITS badge usefulness

What it actually means (verified in code and data after play): the guess shares at least 3 seasons with the anchor. Observed correct behaviour: Shaq and Eddie Jones FITS in R2; Van Exel (2 shared seasons) no badge; Dirk (2 with Ceballos) no badge; Popeye Jones (2 with Kidd) no badge while Jim Jackson (3) has one.

- Useful: on single-link rounds it tells you "inside the qualifying set", and "FITS BOTH CLUES" on Duke guesses told me the guess satisfied both anchors.
- Weak: with 20+ qualifying players (late rounds) most famous teammates are FITS, so the badge stops separating anything (Nash, Marion, Amar'e, Bell all FITS in daily R7, none the answer).
- Confusing: the clue says "Shared a roster with Kobe Bryant", not "for at least three seasons", so Van Exel with a visible "Teammates: Lakers" chip and no badge looks like an error to a fan. FITS is never explained on screen. It also appears on far-ranked guesses (Tatum #815, FITS BOTH) because it tracks the clue, not the answer, which can be misread as warmth.
- Net: badge and chip distinction was learnable in a round, but I rate the badge as a nice-to-have, not a signal.

## Final network picture and share text

- Network: numbered, team-coloured circles joined by a line, with dotted orange arcs for chords, and "6 links connect your 7 players. Arcs are extra links back to an earlier player." (`05-network-daily-no-chords.png`, `07-network-with-arcs.png`). It answers the round 1 request for a picture. Weaknesses: nodes carry numbers only (no names or initials), edges carry no labels, ~80 px of blank headroom above the line when there are no arcs (daily and chain C), and two of three chains had zero arcs so the picture is just a line. Chain B's two arcs (3 to 5, 5 to 7) were legible and satisfying. The passed node is shown greyed with a dashed ring.
- Below the picture: a per-round table (label, guesses, hints, points) and "Your chain" with the same link sentences as in play. Nothing new is taught at the end (same repeat as round 1).
- Share text (captured from `navigator.share`):
  - Daily: `PROXIMO HOOPS #6 · DAILY CHAIN / 4,460 PTS · HALL OF FAME · 21 guesses · 6 links / 🟩🟦🟦🟦🟦🟦🟦 / file://`
  - Chain C: `PROXIMO HOOPS · RANDOM CHAIN / 3,150 PTS · ALL-STAR · 95 guesses · 6 links / 🟩🟧🟩⬛🟧🟦🟦 / file://`
  - Emoji legend is inferred, not stated (green = 1 guess, blue = a few, orange = many or hints, black = pass). It leaks no names. The URL is `file://` only because this was a local file. The raw guess total ("95 guesses") is fine for a calm game but is the only tell of struggle besides colour. Reasonable, spoiler-free.

## Cold-start and language gates

- Cold start: PASS for this persona. Every round offered an informed first guess from the card: the free era line (Kobe, Kidd, LeBron/Melo/KD, Kareem for the 4th chain) or a team-window teammate (Shaq, Dirk, Ginobili, D. Williams). Weakest rounds for first guess were the college rounds (Duke, Michigan State), where the set is large and the first guess was a famous alumnus, not a deduction. Not timed.
- Language: PASS. I scanned the UI source for wrong, invalid, incorrect, failed (only React internals match) and saw none on any screen. The pass copy ("Passing is fine. Keep going."), "NEXT TIME" and "FOUND IT" are in tone.
- First run: the How to play dialog opens automatically over the title; PLAY is blocked until Skip. Same as round 1 (`01-howto-auto-open.png`).

## Factual objections (with evidence and confidence)

None of my link-sentence checks failed. All verified against the ledger (season-start years, label = start to end+1):

- Kobe-Campbell LAL 1996-97 (ledger: 1996, 1997). Campbell-Ceballos LAL 1994-95. Finley-Ceballos DAL 1997 and 1999 (gap 1998). Finley-Bonner SAS 2005-08 (ledger 4 seasons, "Spurs 2005–09"). Bonner-Diaw SAS 2011-15. Diaw-Barbosa PHX 2005-07 ("Suns 2005–08").
- J.R. Smith-Carmelo DEN 2006-09 and NYK 2011-13 ("Nuggets 2006–10 and Knicks 2011–14"). Korver-J.R. Smith CLE 2016-17 ("Cavaliers 2016–18"). Okur-Korver UTA 2007-09. Boozer-Okur UTA 2005-09. Boozer-Korver UTA 2007-09 and CHI 2010-11 ("Bulls 2010–12").
- Mashburn-Kidd DAL 1994-95. Davis-Mashburn CHA 2000-01 and NOP 2002-03. Richardson-Davis GSW 2004-06. Stoudamire-Randolph POR 2001-03 ("Trail Blazers 2001–05" is a hedged window in the clue, the ledger shows three shared seasons). Miller-Stoudamire MEM 2005-06.
- College: Boozer, Rivers, Brand all Duke; Richardson and Randolph both Michigan State. Family and country links did not appear in my three chains, so I could not check them. "Father of another NBA player" for Richardson is supported by `family-relationships.json`.

Objections to wording, ranked by how a fan would react:
1. Contradictory contrast chip (above). High confidence.
2. "Hornets, Hornets" and the unlabeled Charlotte/New Orleans split. High confidence it will confuse.
3. "Careers barely overlap" for 3-4 shared seasons (Miller, Malone). High confidence imprecise.
4. Hardaway "never overlapped": medium confidence, verify externally.
5. Austin Rivers's team line omits Wizards (ledger is one team per season): low-medium confidence, verify. He last played in 2022-23, so treat as a question.

## Comparison with docs/phase3/playtests/nba-superfan.md (read after play)

| Round 1 finding | Status in this build |
|---|---|
| R6-R7 are gimmes via exact windows | Partly fixed: no 1-guess late rounds, median 3, but 3 of 6 still <=2 and chord/class chips still key the answer |
| Chips leak the answer's tenure ("Teammates: Spurs 2005–16") | Fixed for years; chips still leak teams and rookie class |
| Tier labels read as stature (LEGEND for Diaw) | Fixed: WARM-UP, EASY, MEDIUM, TOUGH, HARD, EXPERT, FINAL BOSS |
| Hornets/Pelicans clash on one screen | Not seen; replaced by "Hornets, Hornets" duplicate |
| Campbell "1x All-Star" wrong honors | Not shown any more (no honors line on the reveal card) |
| Year formats ("2003–05, 2006", bare single years) | Better; "1997–00" two-digit style remains, and "Hornets 2000–02 and Hornets 2002–04" appears |
| End screen is a list, wants a picture | Fixed: network with arcs. Still thin (numbers only, rare chords) |
| Every link is "shared a roster" | Better: college links (UCLA, Duke, Michigan State), chords, class chip |
| Two links with identical content (Pacers 2011-15 twice) | Persists: chain B R7 "Duke, like Rivers" plus "Duke, like Boozer" |
| 60-guess cap | Still none (63 accepted) |
| First-run How to play covers title | Unchanged |
| Pass and hints | Unchanged and fine |
| Daily chain guess counts | 24 (R1 study) vs 21 (this study), same seven players |

## Rubric (gameplay-design-review.md, 1-5; AI-simulated expert, a hypothesis)

| Criterion | Score | Evidence |
|---|---|---|
| Clarity | 4 | Card label and carry clue obvious; first guess used the link unprompted in every round. How to play still auto-opens; FITS is unexplained. |
| Feedback quality | 4 | Ranks, zone words and chips drive real deduction; FITS BOTH helps on Duke rounds. Downgraded from 5 by the FITS threshold confusion and the contradictory contrast chip (counted under authenticity). |
| Progression | 3 | Labels now difficulty words and R5 chord and R6-R7 college links add shape, but late rounds still land in 2-5 guesses and two of three chains have no arcs. |
| Difficulty | 3 | Median 2, 61% gimmes overall, late median 3 (up from mostly 1). Struggler path never stalls without a next step (free hint at 5, four hints, pass). |
| Discovery | 3 | A few "forgot that" moments (Okur 2002 class, Mason Plumlee on Clippers and Nuggets, Boozer on both Jazz and Bulls with Korver). Reveals mostly repeat clue sentences. |
| Visual quality | 4 | Cohesive arcade look, legible arcs, calm motion. Network nodes lack names, blank headroom, autocomplete dropdown covers the carry card while open. |
| Replayability | 4 | I played four chains; college and chord rounds felt fresher than pure teammate lines. A superfan would stop after 2-3 if late rounds stay at 2 guesses. |
| Basketball authenticity | 3 | All 18 checked links true; one self-contradicting chip phrase, Hornets duplicate, loose "barely overlap", one medium-confidence Hardaway question. Arguably a 2 under the strict anchor ("any verifiably wrong phrase"), since the contrast line is verifiably self-contradictory on screen. |
| Mobile | n/a | Not tested this round. |
| Fun | 4 | Real "aha" on Okur, Elton Brand, Barbosa, Bonner; 2-guess late rounds felt like skipping; the pass and hint tools felt kind. |

Average (excluding Mobile): 3.56. Criterion floor: 3. Gate for ship says average >= 4 across at least 5 testers, so not yet.

## Top 3 weaknesses

1. **Chips still make late rounds a deduction exercise, and chords with team windows are single-key.** One chip ("Same rookie class (1995)", "Both played for the Clippers and Nuggets", "Warriors and Magic") solved R6/R7 in 2 guesses three times, and the Okur/Korver chord gave a 1-guess HARD round. Next step: show only the shared-with-anchor relation in a chip, not the guess-to-answer debut year or team list, until the player has earned it; apply the qualifying-set gate to chord intersections, not only the primary link.
2. **Chip and badge wording is not yet trustworthy to a fan.** The contradictory contrast line ("Both played for the Warriors. No team, college or country link"), "barely overlap" for 3-4 shared seasons, and an unexplained 3-season FITS threshold that leaves real teammates un-badged. Next step: suppress the contrast chip whenever any link chip is present, base "barely overlap" on actual shared seasons, and either lower FITS to the clue's wording or say "3+ seasons" on screen.
3. **The ending and variety are thin.** The network is numbered dots with no names, chords appeared in 1 of 3 chains, a chord can duplicate the primary relation (Duke twice), and the end screen teaches nothing new. Next step: node names or initials, a short label per edge, more chord frequency, and one new fact per link.

## Other notes

- Hints and pass are in good shape; keep.
- Brute force is barely punished (63 guesses, 200 pts). Decide on the 60-guess cap or document that there is none.
- Share text is clean and spoiler-free; document the emoji legend.
