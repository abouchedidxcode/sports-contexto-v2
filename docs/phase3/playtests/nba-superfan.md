# NBA Superfan Playtest: Phase 3 "Connected 7" (build /tmp/p3-preview-r1.html)

Persona: AI-simulated NBA superfan (a hypothesis, not real player data). Real Chromium via playwright-core, 1280x800 (one 390x844 check). Three full chains played: daily chain (Test 2), random chain (Test 2), random chain played as a "many guesses + hints" struggler (Test 3). Screenshots: `docs/phase3/playtests/superfan/`.

Caveat on facts: per `.claude/rules/nba-fact-verification.md` I only flag historical (pre-2020) facts from my own knowledge and mark confidence. I checked the embedded ledger (the `stints` and `honors` arrays in the build) before calling anything a defect.

## Summary

- Knowledge helps a lot, almost too much. Superfan median is 2 guesses per round. Across 21 rounds: 1 guess in 9 rounds, 6 guesses at most (apart from the deliberate struggle round).
- Chain scores: daily 4,360/4,900 (89%), random #1 4,710/4,900 (96%). Both hit the top grade, with no hints, in all but two rounds.
- Rounds 6-7 are not hard for an expert. Random chain 1 went 1 guess for R2, R3, R4, R6, R7 (R7 was 1 guess, R6 was 1 guess). Random chain 3 R7 (Nene) was 1 guess; daily R7 was 3.
- Main cause: the connection clue carries exact team-and-year windows (e.g. "Heat 2010–13", "Nuggets 2002–04, 2008–11"). Intersecting two windows gives a unique answer.
- The reason chips leak the answer's exact tenure. After a close guess, the chip ("Teammates: Spurs 2005–16") tells the player the answer's team-years, so a fan can finish by logic rather than by ranking.
- Facts are mostly right and the language is clean (no forbidden words in any screen I saw). Real defects: the "Hornets/Pelicans" naming clash inside one screen, one wrong honors count (Elden Campbell "1x All-Star"), and some wording and year-format oddities (details below).
- Hints are fair and do not restate the carryover link. The all-hint path is a near-giveaway (initials + career path + a count of seasons with a named teammate), which suits a struggling player.
- The pass flow works. The guess history stays usable at 62 guesses. There is no 60-guess cap in this build.
- Tier labels (LEGEND, ALL-NBA, FINAL BOSS) are position-in-chain labels, not player stature. Calling Chris Andersen or Boris Diaw "LEGEND" will make a fan wince.

## Per-chain log

Notation: n = guesses, H = hints used. "free" = the free-after-5 hint or the free round-1 era line. Guess ranks in parentheses. Candidates = how many players I seriously considered before the first guess.

### Chain A: daily ("same seven for everyone"): 4,360 points

| R | Tier label | Connection clue (exact text) | Reasoning | First guess | n | H | Answer | Fair / trivial |
|---|---|---|---|---|---|---|---|---|
| 1 | ROOKIE | Free line: "A guard who debuted in the 1990s, with final seasons in the 2010s." | Superstar guard, 1996-2016 span: Kobe, (Iverson no, ended 2010), Nash, Kidd, Ray Allen. 4 candidates. | Kobe Bryant | 1 | 0 | Kobe Bryant | Gimme (right, but narrow set) |
| 2 | STARTER | "Shared a roster with Kobe Bryant (including Lakers 1996–98)" | Lakers 96-98 rosters. 8 candidates. | Shaq (#4), Van Exel (#16), Elden Campbell | 3 | 0 | Elden Campbell | Fair. The clue pool is wide; ranks helped. |
| 3 | ALL-STAR | "Shared a roster with Elden Campbell (including Lakers 1994–96)" + "ALSO Shared a roster with Kobe Bryant" | Lakers 94-96 AND later with Kobe: Divac, Eddie Jones, Van Exel, Ceballos. 6 candidates. | Vlade Divac (#6), Eddie Jones (#7), Ceballos | 3 | 0 | Cedric Ceballos | Fair. Ceballos is a deep cut. The "ALSO Kobe" link has no years, so it gave no help. |
| 4 | ALL-NBA | "Shared a roster with Cedric Ceballos (Mavericks 1997–00)" | Mavs 97-00: Dirk, Nash, Finley. 3 candidates. Dirk (#6) chip said Mavs 1998-05, so the answer stayed to 2005 = Finley. | Dirk Nowitzki (#6), Michael Finley | 2 | 0 | Michael Finley | Fair/easy once you use the chip. |
| 5 | VETERAN | "Shared a roster with Michael Finley (Spurs 2005–09)" | Spurs 05-09, about 10 candidates. Parker #5, Duncan #4, Ginobili #3 (all chips "Spurs 2005–16"), Bowen #34, Horry #210. | Tony Parker | 6 | 1 free (forward, debuted 2000s, final 2010s) | Matt Bonner | Fair. The chip leak plus the hint ended it. |
| 6 | LEGEND | "Shared a roster with Matt Bonner (Spurs 2011–16)" | Spurs 2011-16. About 8 candidates. Kawhi #30, Green #18, Joseph #49, Mills #21, Duncan #12. | Kawhi Leonard | 6 | 1 free (forward, debuted 2000s, final 2010s) | Boris Diaw | Hardest of the three chains, but only via the free hint. |
| 7 | FINAL BOSS | "Shared a roster with Boris Diaw (including Suns 2005–08)" | Suns 05-08. About 6 candidates. Nash #13 (chip Suns 2004-10), Amar'e #2 (chip Suns 2003-10: answer started 2003) = Barbosa. | Steve Nash | 3 | 0 | Leandro Barbosa | Fair. Reading chips gave it. |

### Chain B: random chain: 4,710 points

| R | Clue | Reasoning / candidates | First guess | n | H | Answer | Verdict |
|---|---|---|---|---|---|---|---|
| 1 | Free: "A guard who debuted in the 2000s and is still active in our latest data." | Curry, Harden, Westbrook, CP3. 4 candidates. | Curry (#18, chip "Both MVPs"), Harden (#3, chip "Thunder 2009–12 and Rockets 2019") | 3 | 0 (free line) | Russell Westbrook | Fair. Chips closed it. |
| 2 | "Shared a roster with Russell Westbrook (Thunder 2017–19 and Clippers 2022–24)" | Two team windows: only Paul George fits. 1 candidate. | Paul George | 1 | 0 | Paul George | Gimme (the two-window clue is a single answer) |
| 3 | "Shared a roster with Paul George (Pacers 2010–15)" + "Entered the league in the same year as Russell Westbrook" | 2008 class on Pacers 2010-15: Hibbert. 2 candidates. | Roy Hibbert | 1 | 0 | Roy Hibbert | Gimme |
| 4 | "…Roy Hibbert (Pacers 2011–15)" + "…Paul George (Pacers 2011–15)" | Pacers 2011-15 both: West, George Hill. 2 candidates. | David West | 1 | 0 | David West | Gimme. Two links carry the same team and years, which is redundant. |
| 5 | "Shared a roster with David West (including Hornets 2004, 2007)" | Early-2000s Hornets with a 2007 tie. About 10 candidates. CP3 #323 (chip "Pelicans 2007"), Butler #52, Chandler #17 (Same rookie class 2001), P.J. Brown #134, Peja #201. | Chris Paul | 6 | 0 | Chris Andersen | Genuinely hard and satisfying. 2001 class + Hornets was the deduction. |
| 6 | "Shared a roster with Chris Andersen (including Heat 2012–15)" + "Entered the league in the same year as Russell Westbrook" | Heat 2012-15 and 2008 class = Chalmers. 1 candidate. | Mario Chalmers | 1 | 0 | Mario Chalmers | Gimme |
| 7 | "Shared a roster with Mario Chalmers (Heat 2010–13)" + "Shared a roster with Roy Hibbert (Nuggets 2016)" | Heat 2010-13 and Nuggets 2016-17. 1 candidate (Mike Miller). | Mike Miller | 1 | 0 | Mike Miller | Gimme. "FINAL BOSS" in one guess. |

### Chain C: random, Test 3 "struggler" persona: 3,160 points

| R | Clue | Guesses | Hints | Points | Notes |
|---|---|---|---|---|---|
| 1 | Free: "A forward who debuted in the 1990s, with final seasons in the 2010s." | 4 (LeBron, MJ, Shaq, KG) | free line | 350 | Solved on guess 4. |
| 2 | "Shared a roster with Kevin Garnett (including Celtics 2007–10)" | 32 (12 mixed, then 19 more, then Perkins) | 3 paid after a free one: Career path, Signature, Identifier | +130 | Floor looks like about 26% of 500. |
| 3 | "Shared a roster with Kendrick Perkins (Thunder 2011–14)" | 62 (4 hints bought first, then 61 distinct players) | 4 | +150 | No cap at 60: 61 guesses accepted with the round still open; answer then found on 62. Floor about 25% of 600. |
| 4 | "Shared a roster with Derek Fisher (including Lakers 1996–98)" | 2 (Shaq #4, Eddie Jones). Opened the pass dialog after guess 1, chose "Keep playing". | 0 | +670 | Shaq chip "Teammates: Lakers 1996–98 and Heat 2004, 2006" pointed straight at Eddie Jones. |
| 5 | "Shared a roster with Eddie Jones (Heat 2003–05, 2006)" + "Entered the league in the same year as Kendrick Perkins" | 1 (Wade, #2) then passed | 0 | +0 | Passed after 1 guess to test the flow. Haslem was #1. |
| 6 | "Shared a roster with Udonis Haslem (including Heat 2012–15)" | 2 (Bosh #7, Andersen) | 0 | +860 | Andersen reappears (also R5 in chain B). |
| 7 | "Shared a roster with Chris Andersen (including Nuggets 2002–04, 2008–11)" | 1 (Nene) | 0 | +1,000 | |

Hint texts seen in Chain C R2 (Perkins): "A center who debuted in the 2000s, with final seasons in the 2010s." / "Career path: Celtics → Thunder → Cavaliers → Pelicans." / "Won 1 NBA championship as a player." / "Initials K. P. Spent 5 seasons as a teammate of Kevin Durant." R3 (Fisher): "A guard who debuted in the 1990s, with final seasons in the 2010s." / "Career path: Lakers → Warriors → Jazz → Thunder." / "Won 5 NBA championships as a player." / "Initials D. F. Spent 13 seasons as a teammate of Kobe Bryant."

## Factual errors and misleading wording

Confirmed against the build's own data or high-confidence from knowledge:

1. **Elden Campbell reveal card: "1x champion · 1x All-Star (editorial, unverified)".** Campbell was never an All-Star as far as I know (retired 2005, so this is a historical fact I am confident about). The build data has `allStar:1`. A fan will call this out. Confidence high. Screenshot `08-x.png`.
2. **Franchise-name clash on one screen (Chain B R5).** The clue says "Hornets 2004, 2007", but after guessing Chris Paul the chip says "Teammates: Pelicans 2007". In 2007 the team was the New Orleans/Oklahoma City Hornets; the Pelicans name began in 2013. Same issue in the reveal cards: David West "Pelicans, Pacers, Spurs, Warriors"; Chris Andersen "Nuggets, Pelicans, Heat, Grizzlies"; Campbell "Hornets, Pelicans" (two names for one franchise lineage); Diaw "Hornets" for what was the Bobcats (2008-12). Era-correct names would be Hornets/Bobcats. Also P.J. Brown chip "Teammates: Pelicans 2004". Screenshots: `21-c2r5.png` area, chips in guess feed.
3. **Chris Andersen "shared a roster with David West (including Hornets 2004, 2007)".** Andersen was serving a drug-policy ban from 2006 and played no game in 2007 (he was reinstated and returned to Denver in 2008). "Shared a roster in 2007" is a technicality a fan would dispute. Confidence medium-high.
4. **Date-range format.** Clues mix "1996–98", "1997–00" (two-digit end year in the 2000s), "2003–05, 2006" (a break where there is none: Jones played Heat 2003-05, then Memphis 2005-06, then Heat 2006-07, so the gap is real but reads like a typo), and chips like "Teammates: Celtics 2009" for Rasheed Wallace (the season was 2009-10; the bare calendar year looks wrong). Needs "2009–10" style or a note that years are season-start.
5. **Clue window vs tenure.** "Shared a roster with Matt Bonner (Spurs 2011–16)" and "(Spurs 2005–09)" are overlap windows, which is fine, but "Michael Finley ... Spurs 2005–09" where Bonner's ledger entry starts in 2005 is off by a year. The ledger has Bonner SAS from 2005; I believe he joined San Antonio in the 2006 offseason (Rasho Nesterovic trade), so "Spurs 2005–16" on the Duncan/Parker chips is probably one season too long. Confidence medium; verify.
6. **Ceballos is rendered with a ledger oddity.** The ledger shows Ceballos on PHX in 1996 and the link "Ceballos shared a roster with Kobe Bryant" has no years. I could not verify it from memory (it likely comes from a 1996-97 Lakers/Suns split season). A fan will want the year here. Confidence low.
7. **Possible omissions in the reveal team lists (low confidence, verify).** Derek Fisher's list "Lakers, Warriors, Jazz, Thunder" omits Dallas (I recall a 2012-13 Mavericks stint). Roy Hibbert "Pacers, Lakers, Nuggets" omits any Hornets stint I vaguely recall for 2016-17 (the ledger has DEN 2016 only). Treat as questions, not defects.
8. **Tier labels.** The round labels read as player stature. "ALL-NBA" for Finley and David West (never All-NBA), "ALL-STAR" for Ceballos (one All-Star, 1995), "LEGEND" for Diaw, Andersen and Chalmers, "FINAL BOSS" for Barbosa, Mike Miller and Nene. The labels are difficulty slots, but they will be read as claims. The "editorial, unverified" suffix on honors lines helps but is easy to miss.
9. **Honors checked and correct:** Kobe (1 MVP, 5 titles, 18 All-Star), Westbrook (1 MVP, 9 All-Star), George (9), Hibbert (2), West (2 titles, 2 All-Star), Finley (1 title, 2 All-Star), Bonner (2), Diaw (1), Eddie Jones (3), Ceballos (1), KG (1 MVP, 1 title, 15), Fisher (5), Perkins (1), Haslem (3), Mike Miller (2), Chalmers (2), Andersen (1). Roster-overlap links I could check from memory were all true (Kobe-Campbell 1996-98, Campbell-Ceballos 1994-96, Finley-Ceballos Mavs, Finley-Bonner Spurs, Bonner-Diaw Spurs 2011-16, Diaw-Barbosa Suns 2005-08, Westbrook-George OKC 2017-19 and Clippers 2022-24, Hibbert-George Pacers, West-Hibbert/George Pacers 2011-15, Chalmers-Andersen Heat, Chalmers-Miller Heat 2010-13, Perkins-KG Celtics, Fisher-Perkins Thunder, Jones-Fisher Lakers, Haslem-Jones Heat, Nene-Andersen Nuggets).
10. **Missed rule: "shared a roster" also covers players who never played together in games** (e.g. the Andersen 2007 case above). Consider "was on the same roster" vs "played with".

## Ranking disagreements (rank / chip as shown)

- **LeBron #14 above real teammates (Chain C R2, answer Perkins).** LeBron (same rookie class only) #14 beat Ray Allen #18 (title teammate, Celtics 2007-10) and was close to Glen Davis #15. A Perkins fan expects the 2008 Celtics core and OKC core ahead of a non-teammate.
- **Westbrook #8, Harden #120 (R2 Perkins).** Harden shared a Thunder season-and-a-half with Perkins; the cliff from #8 to #120 is steep for a 2-season gap, while Greg Oden #93 ("No team, college or country link") ranks better than Harden.
- **Kidd #98, Duncan #99, Parker #118 (R3 Fisher)** are placed by "Rookie classes a year or two apart" and "Both multiple-time champions", ahead of Pierce #128 "Similar role: clutch". Odd but tolerable. Michael Jordan #1,663 with "Similar role: defender" (R2) is a jarring label for MJ.
- **Chain A R5: Ginobili/Duncan/Parker #3-#5 while Bowen is #34 and Horry #210.** The answer (Bonner) shares Spurs years with all five. Ranks follow years-overlap-with-the-core, not roster role. Defensible, but a fan expects Bowen (a starter on the same teams) nearer.
- **Chain A R7: Stoudemire #2, Nash #13.** Nash overlapped with Barbosa for 6 seasons, Amar'e for 7. Fine by years, odd by fame.
- **Chain A R6: Duncan #12, Mills #21, Green #18, Kawhi #30, Joseph #49.** Reasonable.
- **Chain C R3: Pau Gasol #11 (Lakers 2007–11), Nash #14 and Ray Allen #25 (same rookie class 1996), Kidd #98.** Gasol for Fisher feels right. Class-mates ahead of actual Fisher-era peers is the same pattern as above.
- **No gross errors:** no teammate of the answer ranked past #700 in any of the three chains. The extremes (Magic #2,432, Barkley #2,206) are correct.

## Hint fairness

- **No hint restates the carryover link.** Hints 2-4 introduce new facts (career path, title count, initials plus a seasons-with-teammate count against a different named player). That is good. R2/Perkins hint 4 names Kevin Durant, who is not in the clue.
- **Hint 2 (career path) partly overlaps the clue.** In Chain C R2 the path begins "Celtics →", the same team named in the clue ("Celtics 2007–10").
- **The all-hints path is a giveaway.** With era line + path + title count + initials + a named teammate's season count, a fan identifies Perkins and Fisher at once. For a struggler this is a kindness; for a fan it is optional.
- **Free hint timing is clear:** the button changes to "FREE" at guess 5, and the line "Free hint in N guesses." counts down.
- **Cost:** -12% per hint. 3 hints plus 32 guesses scored 130/500 and 4 hints plus 62 guesses scored 150/600. So there is a floor near 25% and a long tail of guessing is barely punished beyond hints.
- **Era-and-role line in R2+:** "A center who debuted in the 2000s, with final seasons in the 2010s." Same shape as round 1's free line, so R1 feels generous and later rounds feel lean.
- **Round 1's free era/position line was enough:** "A guard who debuted in the 1990s…" limited me to 4 players, so R1 is a gimme for any fan.

## Difficulty analysis

- **Guess counts (21 rounds, excluding the deliberate struggle rounds):** 1, 3, 3, 2, 6, 6, 3 / 3, 1, 1, 1, 6, 1, 1 / 4, 2, 1, 2(+pass), 2, 1. Median 2. Only two rounds (A5, B5) plus the free-hint A6 were a real puzzle.
- **R1-R3 are trivial for a fan.** R1 is 1-4 guesses with a 4-player candidate set. R2/R3 were 1-3 guesses.
- **R6-R7 are not "hard" for a fan.** They land on 1-3 guesses because of the exact team-year windows and the two-link clues (B2, B3, B4, B6, B7 each have 1-2 candidates). The rubric's superfan check ("do rounds 6-7 resolve in <= 3 guesses") fails: 5 of 6 late rounds across the three chains resolved in 1-3.
- **Two-link rounds are the easiest.** When the clue has two links, the intersection is usually a single player. Single-link rounds with a loose window (A5 Spurs 2005-09, B5 Hornets 2004/2007) are where knowledge, not intersection, is rewarded.
- **Brute force by clue:** yes, partially. The window text works like a database query: "Nuggets 2002–04, 2008–11" is nearly a unique key. A fan with no encyclopedic memory can still do well by guessing the cluster's best-known name, then reading the chip. Ranks + chips converge in 2-6 guesses without needing independent knowledge.
- **Candidates I considered per round (chain A):** 4, 8, 6, 3, 10, 8, 6. Chain B: 4, 1, 2, 2, 10, 1, 1. A good clue sizes the set near 8-15; late rounds are tighter than early rounds, which inverts the ramp.
- **Casual fan vs superfan:** a casual fan cannot name the Lakers 1996-98 bench, the Spurs 2011-16 supporting cast or Heat 2012-15 role players, so they would sit on 10-30+ guesses in R2-R7 and lean on hints. Knowledge clearly beats luck; a casual fan would score much lower. The gap is large and satisfying for fans, harsh for casuals.
- **Repeats:** Chris Andersen was an answer in chain B R5 and chain C R6; Duncan, Parker and Ginobili cluster in chain A. The pool of answerable role players seems small enough to repeat within a session.

## Replayability and chain variety

- **Memorable links:** Westbrook → George → Hibbert → West; the Perkins → Fisher → Eddie Jones → Haslem trail; the "2001 class + early Hornets" deduction for Andersen. Mike Miller as the Heat/Nuggets bridge felt cute.
- **Repetitive:** almost every link is "shared a roster with X (team years)". Only two other relations appeared: "Entered the league in the same year as X" and, as a chip only, "Both MVPs". Round after round it reads as one question. Four fan-friendly relations would help (drafted by the same team, same college, traded for each other, same rookie class, coached by).
- **Chain B R4 shows the redundancy:** both links read "Pacers 2011–15".
- **Random chain vs daily:** all three chains were Lakers/Spurs/Heat heavy and role-player heavy; the daily and random chains feel the same in shape.
- **Would I play another chain?** Yes, one or two more, mainly for the "who fits this window" itch. A superfan would stop after 2-3 chains if rounds keep resolving in 1 guess.

## End-of-chain reveal

- The list is correct and a clean recap, with a per-round table (guesses and points) and the full chain with link text. "Passed" is marked on the player (Haslem).
- It is a list, not a network. There is no board, arcs, or relations map at the end. That undersells the "Connect the seven" idea; a fan wants a picture of the chain (and which links they never needed).
- It is not very "satisfying" or surprising: it repeats the clue sentences the player already read. A single "Did you know" line per link (same Finals, trade, college) would feel better.
- Grade labels: 4,360/4,900 shows "HALL OF FAME"; 3,160 shows "ALL-STAR". Fine.

## Bugs and rough edges (with steps and screenshots)

1. **How to play dialog opens on first visit and covers the title.** Steps: load the page in a fresh context; the dialog is open and a click on PLAY CONNECTED 7 is blocked until it is dismissed (`01-howto.png`). The "Skip" and "Close" controls exist; the issue is only that the first run has two modal steps before the first guess.
2. **No 60-guess cap in this build.** Steps: chain C R3, send 61 guesses (`33-c3r3-many.png`): the round stays open and the counter shows 61, the answer was then found on 62. The open question list mentions a 60-guess cap with answer reveal. Not in this build.
3. **Sticky header covers the top of the newest guess card** in full-page and scrolled screenshots (`30-c3r2-31g.png`, `37-c3-end.png`). The card is still readable on scroll. At 31+ guesses the input is far above the list; the "Closest/Newest" toggle helps. Low severity.
4. **Count-up animation shows intermediate numbers.** The reveal card showed +495 and then +550 for round 3; the final recap row showed 550 (similarly 460 vs the end table). Cosmetic; the end totals reconcile (400+460+550+670+640+720+920 = 4,360).
5. **Chip order and wording.** In Chain C R2 the second chip often becomes a dashed "unreached" line when the clue and the guess disagree (e.g. MJ "Both played for the Bulls (in different eras)" then "Different eras: their careers never overlapped"). Two chips contradicting in tone feel confusing.
6. **Mobile check (390x844):** no horizontal scroll (scrollWidth 390), the input stays above the fold, the card line is legible (`38-mobile-r1.png`). I did not test the on-screen keyboard.
7. **Language gate:** scanned the text of final screens for "wrong", "invalid", "failed", "incorrect": none found. The pass dialog reads "Pass this player for 0 points?" with "KEEP PLAYING / YES, REVEAL", and the passed card says "Passing is fine. Keep going."

## Rubric (docs/phase3/gameplay-design-review.md, 1-5; AI-simulated expert, a hypothesis)

| Criterion | Score | Evidence |
|---|---|---|
| Clarity | 4 | The how-to explains rank, chips and the carryover with a worked example; I used the clue in guess 1 of R2 without re-reading. |
| Feedback quality | 4 | Chips ("Teammates: Spurs 2005–16", "Same rookie class (2001)") gave real deduction; zone labels are clear; the badge vs chip distinction was never shown and the "dashed" chip is unexplained. |
| Progression | 2 | Labels ramp, but the actual difficulty does not: R6-R7 resolved in 1-3 guesses in 5 of 6 late rounds, R1 was a 4-candidate gimme. Labels (LEGEND = Andersen/Diaw) contradict the ramp. |
| Difficulty | 2 | Superfan median 2 guesses and 89-96% of max score with no hints; rubric fails ("gimmes <= 2" for most rounds). Struggler rounds stall (32 and 62 guesses) but have a visible next step via hints. |
| Discovery | 3 | A few "I'd forgotten that" moments (Ceballos on the 1996 Lakers, Haslem/Perkins 2003 class, Hibbert 2016 Nuggets), but the reveal repeats the clue text rather than teaching new links. |
| Visual quality | 4 | Cohesive arcade look, readable at 1280 and 390; sticky header overlaps cards when scrolled; no flashing. |
| Replayability | 3 | I would play one or two more, but every link is "shared a roster" and gimmes make a third chain feel the same. |
| Basketball authenticity | 3 | Roster links I could check were true; one wrong honors count (Campbell All-Star), Hornets/Pelicans era-name clash on one screen, a 2007 "shared a roster" for a banned player, odd year formats, stature-like labels on role players. The rubric says any verifiably wrong link or phrase is a 1; the wrong honors count is an editorial line, not a link, so I score 3. |
| Mobile | 4 | No horizontal scroll, readable card at 390 px; keyboard overlay and tap targets not exercised. |
| Fun | 4 | Real "aha" in A5/B5/A6; the 1-guess rounds felt like skipping. |

Gates: **cold start**: pass for me (an informed first guess within 20 seconds in every round, usually in under 10). **Language**: pass (no forbidden words seen).

## Top 5 fixes by impact

1. **Tighten the late rounds so knowledge, not intersection, is needed.** Remove exact windows from rounds 5-7 or add a second candidate to the intersection (relation set size gate of 8+ candidates); stop pairing two links in R6-R7 when the intersection is a single player (B2, B3, B6, B7).
2. **Stop the chips from leaking the answer's tenure.** "Teammates: Spurs 2005–16" and "Heat 2004, 2006" reveal the answer's exact team years after one near guess. Show shared-team labels only (no years) until the player has earned them, or show the guess-to-anchor overlap rather than the guess-to-answer overlap.
3. **Fix era names and the wrong honors line.** Use era-correct franchise names (Hornets, Bobcats, Sonics, etc.) consistently between clue, chip and reveal; remove or correct Elden Campbell's "1x All-Star"; use season format ("2009–10") for single years; add a rule that "shared a roster" excludes suspended or inactive seasons.
4. **Rename or reframe round labels.** LEGEND and ALL-NBA for role players like Diaw, Andersen and Finley will be called out. Use neutral numbers or difficulty words ("Round 6", "Deep cut") or data-derived stature labels.
5. **Broaden link types and enrich the end reveal.** Add relations beyond "shared a roster" (same draft class is already present; add same college, traded for, same coach) and replace the list-only ending with a network picture that adds one "new fact" per link. Also add the 60-guess cap decision (or document that there is none) and a shorter first-run flow.
