# Lineup domain review: difficulty bands and hints

Scope: proximo/data/pack/gauntlet-bands.json (7 x 52), engine/hints.ts, engine/gauntlet.ts, pipeline/puzzles.ts. Read-only audit.
Scripts (not in repo): scratchpad bands.ts, all.ts, leak.ts, daily.ts, misc.ts (run with `npx tsx`). No tracked files edited. No git repo exists at /home/user/sports-contexto/proximo, so no base SHA was verifiable.

## Key findings

### A. Hint defects (highest value)

A1. Hint 1 decade and hint 2 career path are wrong for pre-1970 players. Confidence: high.
- build.ts derives `debut` and `stints` only from the 1970-on ledger. The editorial `debut` is ignored when the player is ledger-backed and the TSV `stints` column is empty. The `lc` flag is set only for unreviewed (non-editorial) players, so these rows are not flagged.
- Editorial TSV vs pack debut: Kareem Abdul-Jabbar 1969 vs 1970, Chet Walker 1962 vs 1970, Walt Bellamy 1961 vs 1970, Lou Hudson 1966 vs 1970, Bob Love 1966 vs 1970, Paul Silas 1964 vs 1970, Bill Bradley 1967 vs 1970, Gail Goodrich 1965 vs 1970, Bob Dandridge 1969 vs 1970.
- Resulting hints:
  - Kareem: "debuted in the 1970s" (TSV says 1969).
  - Chet Walker: "debuted in the 1970s, with final seasons in the 1970s. One-franchise career: Bulls." Misleading: his TSV debut is 1962.
  - Walt Bellamy: "Hawks → Jazz", debut 1970s; the TSV debut is 1961.
  - Gail Goodrich: "Lakers → Jazz", debut 1970s; the TSV debut is 1965.
  - Paul Silas: "Suns → Celtics → …", debut 1970s; the TSV debut is 1964.
  - Bill Bradley: debut 1970s, "One-franchise career: Knicks".
- Beyond these, my own knowledge says pre-1970 teams are also missing (Bellamy's Bullets/Knicks/Pistons, Goodrich's first Lakers/Suns stint, Walker's Syracuse/Philadelphia years). The TSV does not record those teams, so they cannot be verified from project sources. The hint-1 decade mismatch with the TSV is verified.
- Fix: in build.ts, when editorial debut < first ledger season, add the missing seasons via TSV `stints` (e.g. `Chet Walker ... PHI:1962-1968;CHI:1969-1974`) or at least set `lc`/a `debutEditorial` field. In hints.ts, skip the career-path "One-franchise" claim and print only "decade" for players whose first stint is 1970 and editorial debut is earlier. Affected rows in bands: Kareem (B1), Walker (B4), Goodrich (B5), Bellamy, Hudson, Silas, Bradley, Dandridge, Love (B6).
- Related, lower-confidence data issue: Thanasis Antetokounmpo is in B7, pack stints are MIL 2019-2025 only, and hint 2 reads "One-franchise career: Bucks". The editorial TSV says debut 2016. I believe he also played for the Knicks earlier. Verify against the TSV `stints` column before treating it as a bug; I could not confirm it from the project files.

A2. Hint 2 duplicates team names. Confidence: high.
- Baron Davis (B4): "Career path: Hornets → Hornets → … → Knicks (6 teams)". CHA (Charlotte) and NOP (New Orleans) both render as "Hornets".
- Fix: in `careerPath`, collapse adjacent identical rendered names, or disambiguate by city when NOP < 2013 and CHA are both present (e.g. "Charlotte Hornets → New Orleans Hornets"). Also check Chris Paul, David West, Baron Davis, Peja Stojakovic and the Bobcats-era players.

A3. Hint 2 elision hides the identifying middle teams. Confidence: medium-high.
- With more than 4 teams the hint shows first two, "…", and last. Rows affected (hint 2 contains "…"): B1 9, B2 12, B3 5, B4 18, B5 12, B6 9, B7 27 of 52. Band 7 hint 2 for Andre Miller, 8 teams, reads "Cavaliers → Clippers → … → Spurs (8 teams)".
- That makes the "Career path" hint vaguest exactly where the player is hardest.
- Fix: show all teams up to 7 (or up to 6 for the late bands); only elide beyond that. Alternatively keep the elision for B1-B3, where fame carries the clue.

A4. Hint 3 "Signature" is a weak teammate clue for 44 of 52 band 7 players, 34 of 52 band 6 and 34 of 52 band 4. Confidence: high.
- "Spent 2 seasons as a teammate of Steve Nash" (Antawn Jamison) is a ledger overlap, not an identifying fact. Many players qualify for a given superstar (LeBron, Duncan, Durant), so the clue is shared by dozens of people.
- Examples of weak-but-"strong" signatures: Luka Dončić (B1), "2 seasons as a teammate of LeBron James"; Austin Reaves (B2), "5 seasons as a teammate of LeBron James"; Duncan-teammates in B7 (Tiago Splitter, Boris Diaw, Avery Johnson, Brent Barry, Stephen Jackson, Terry Porter).
- Cause: teammate strength = 50 + stature/4, so a teammate of any >=50-stature star outranks All-Star counts (40 + 3*n) and similar.
- The `strong` gate in puzzles.ts passes anything at strength >= 45, so these are marked strong.
- Fix: cap teammate strength below All-Star(>=5) and title(>=2), require seasons >= 3 for strength > 50, and prefer a teammate who is unique to the player. Or move the teammate clue to hint 4 and use college/country/draft there.

A5. Same-surname family clue is silently dropped; this is the strongest clue (90) for several players. Confidence: high.
- The `leaks` filter drops "brother of X" / "son of X" when X shares a surname, which is correct for leak safety. No replacement is offered.
- Affected band players (all lose a high-value clue): Seth Curry, Dell Curry, Stephen Curry, Thanasis Antetokounmpo (brother of Giannis), Marc Gasol/Pau Gasol, Klay Thompson/Mychal Thompson, Tim Hardaway/Tim Hardaway Jr., Gary Payton/Gary Payton II, Brent Barry/Rick Barry, Brook Lopez, Doc Rivers (son Austin Rivers), Larry Nance, Jaren Jackson Jr., Ron Harper, Horace Grant, Domantas/Arvydas Sabonis, Franz Wagner.
- Fix: add a redacted family template, e.g. "Brother of a 2-time NBA MVP." or "Son of a Hall of Famer." (use the relative's honors, not name/surname). Thanasis Antetokounmpo's current hint 3/4 are "Won 1 NBA championship / Born outside the US: Greece".

A6. "is still playing" is time-sensitive. Confidence: medium.
- The pack is `asOfSeason: 2025`; today is 2026-10. About 17 players in B1 and 26 in B2 carry `active`. Several of those are 15-20 year veterans (Chris Paul, Westbrook, Kevin Love, Lowry, Horford, Brook Lopez, Harden). I cannot confirm anyone's retirement or release since the 2025 season; flag, do not treat as bug.
- Fix: word it as "and was still active in the 2025-26 season" or "debuted in the 2000s and played into the 2020s" for anyone not recently confirmed. The project's fact-verification rule applies: confirm with the user before correcting.

A7. Hint 1 wording. Confidence: high (cosmetic).
- 11 players (counts: B3 1, B4 2, B5 1, B6 6, B7 1) get "debuted in the Xs, with final seasons in the Xs" (e.g. Tiago Splitter 2010-2016; Lou Hudson). Suggest "played in the Xs" when decades match.
- Hint 4 initials "J. S." for J.R. Smith (name has "J.R."; initial treatment drops one), "O. A." for OG Anunoby; cosmetic.
- OG Anunoby hint 4: "Born outside the United States: UK." Awkward; suggest "Born in England" or "Born in the United Kingdom". Deng (South Sudan) is acceptable.

A8. Name-leak check: pass. Confidence: high.
- I ran all 364 players: no name token (>=3 letters, including aliases) appears in any hint 1-4 except initials. No alias leaks. The only matches were the stopword "the" from aliases like "The Mailman".
- Progression: 1 (decade/role) -> 2 (team path) -> 3 (signature) -> 4 (initials + second fact) is monotone in specificity for all 364 players.
- Hint 3 for Icons (MVP count) is effectively a giveaway (e.g. Kareem "Won the NBA MVP award 6 times."), acceptable for B1.
- Hint 2 for Icons is already near-unmistakable: Michael Jordan "Bulls → Wizards" (+ guard, 1980s debut), LeBron "Cavaliers → Heat → Lakers", Garnett "Timberwolves → Celtics → Nets". Fine for B1; mention as a design note.
- Hint 4 collision: Michael Jordan and Magic Johnson share initials M. J. (and both are B1); fine.
- Facts spot-checked against pack: all of ~60 MVP/DPOY/title/All-Star counts I read match the honors in pack.json; teammate seasons I recomputed (Bogues/Curry with Parish, Iguodala with Durant, Pierce with Garnett, Dee Brown with Bird, Mookie Blaylock with Mutombo) match the stint ledger.

### B. Band placement

Band assignment is `easiness = recognizability + tier prior`, sliced into equal quantiles. Mean easiness falls monotonically (tests also pass) and tiers drift 1 -> 3 as intended, but there are misplacements. Band names ("Icons, Stars, All-Stars, Starters, Role players, Historic names, Deep cuts") do not match content: B5 "Role players" holds Hall of Famers (Moncrief, Nate Thurmond, Nate Archibald, Frank Ramsey, K. C. Jones), B6 "Historic names" holds Udonis Haslem, Danny Green, JaVale McGee, Gary Payton II, and B7 "Deep cuts" holds 2-time All-Stars (Jamison, Brand, Boozer). If band names are user-visible, rename them (e.g. Round 1..7 labels) or reassign.

Data bug that distorts bands: `pop` of exactly 0 is treated as "measured zero" (not null). Rows: Ben Wallace (B2), Manu Ginobili (B2), Kevin McHale (B3), Joe Johnson (B4), Alperen Sengun, Franz Wagner, Isaiah Thomas, Mike Conley, Richard Hamilton (B5), David Lee (B7). Anthony Edwards has pop 5 (B2). These look like pageview-title mismatches. Fix: treat pop <= 5 as unmeasured in `recognizability` (`c.pop && c.pop > 5`), or fix the title mapping.

Too obscure for their band (suggested band):
- B1 Bob Cousy -> 3, John Havlicek -> 3, Jerry West -> 2 (keep if you want a logo-name Icon), Moses Malone -> 2, Oscar Robertson -> 2, Isiah Thomas -> 2, Tony Parker -> 2, Jaylen Brown -> 2, Jalen Brunson -> 2, Shai Gilgeous-Alexander keep (MVP).
- B2 Bob Pettit -> 4 (1954-64 era, popnull; day 300 sample put him in round 2).
- B3 pre-1970 Hall of Famers: Dolph Schayes -> 5, Paul Arizin -> 5, Tom Heinsohn -> 5, Bill Sharman -> 5, Sam Jones -> 4, Hal Greer -> 5, Wes Unseld -> 4, Jo Jo White -> 5, Dave DeBusschere -> 5, Elgin Baylor -> 4, Willis Reed -> 4, Elvin Hayes -> 4. A casual fan places these between B4 and B6.
- B5 Frank Ramsey, K. C. Jones, Billy Cunningham, Nate Thurmond -> 6.
- B4 George Mikan (1948-55) is a household name but pre-1970 and hard to hint; keep or move to 3, but not 4.
- B4 Bill Walton -> 3; Manute Bol -> 3 (very famous).

Too famous for their band (suggested band):
- B2 Anthony Edwards -> 1 (pop bug), Vince Carter / Tracy McGrady / Reggie Miller are fine at 2.
- B5 Steve Kerr -> 4; Isaiah Thomas (2017) -> 3; Sengun / Franz Wagner -> 3 (pop 0 bug); Shawn Bradley (B7) -> 5 (famous for height).
- B7 Doc Rivers -> 6, Kenny Smith -> 6, John Starks -> 6, Rik Smits -> 6, Mark Jackson -> 6, Dee Brown -> 6 (dunk contest).
- B4 Joakim Noah, Metta World Peace, Jeremy Lin, Latrell Sprewell are fair for B4.

Too obscure or unfair for B7: Thanasis Antetokounmpo (hint 3/4 do not narrow; wait for family template A5), Montrezl Harrell, Matthew Dellavedova (borderline but he was a 2015 Finals name), Tiago Splitter. I did not find any B7 player without an honor (all 52 have a title, All-Star or DPOY). "Obscure but fair" holds, but hint 3 (teammate) makes B7 harder than intended (A4).

Missing famous players excluded by the fairness gates (puzzle-quality.json): Victor Wembanyama (T1, pop 84, fails `weak-identifier`), LaMelo Ball (pop 67), Bronny James (pop 82), Paolo Banchero (pop 62), Mikal Bridges, Tyler Herro, Zydrunas Ilgauskas, Lou Williams, Greg Oden, Anthony Bennett. Wembanyama and LaMelo cannot appear in any Lineup round. Fix: relax `weak-identifier` for T1 players or give a fallback fact (draft slot, jersey number, country).

Era distribution by debut decade: B1 spans 1950s-2010s (6 pre-1970); B3 has 14 pre-1970 players of 52 (27%); B6 skews to 1970s-80s (34 of 52); B7 is 1980s-2010s with 1 active player. Suggest moving about 8 of B3's pre-1970 Hall of Famers down to B4-B6 (list above).

### C. Sample daily lineups (seed `gauntlet-test-secret-0123456789`, FNV hash)

- Day 1: Jason Kidd, Ja Morant, Deron Williams, Michael Porter Jr., Tyson Chandler, Caron Butler, Terry Porter. Three guards and one center; all T1->T3; easiness 101 -> 6.
- Day 120: Kyrie Irving, Chris Bosh, Tom Heinsohn (1956-64, round 3), Derek Fisher, Maurice Cheeks, Bob Love (round 6), Christian Laettner.
- Day 300: Magic Johnson, Bob Pettit (1954-64, round 2), Mitch Richmond, Isaiah Hartenstein, Tim Hardaway Jr., Mychal Thompson, Mahmoud Abdul-Rauf.
- Over 365 days: 0 days non-monotone in easiness, 0 diversity failures (no repeated primary franchise or (decade, group) pair). Easiness is monotone because bands are sorted, but a hard-looking round can appear early (Heinsohn at round 3, Pettit at round 2).
- Variety is good across franchises and eras. Position balance is guard-heavy (many days are 3+ guards) because the diversity rule only forbids same (decade, group).

## Proposed fixes (ordered)

1. build.ts: use editorial debut/stints for ledger-backed players when debut < 1970 (Kareem, Walker, Goodrich, Bellamy, Hudson, Silas, Bradley, Dandridge, Love). Until then, in hints.ts suppress "One-franchise career" and use the TSV debut decade.
2. hints.ts `careerPath`: de-duplicate adjacent identical names (Baron Davis), and raise the elision threshold to 6-7 teams.
3. hints.ts `signatureFacts`: lower teammate strength so honors/title/DPOY outrank a teammate-of-a-star clue; require >= 3 seasons; add a redacted family clue ("Brother of a 2-time MVP").
4. gauntlet.ts `recognizability`: ignore `pop <= 5` (Ben Wallace, Ginobili, Anthony Edwards, Sengun, Franz Wagner, Isaiah Thomas, Mike Conley, Richard Hamilton, Joe Johnson, McHale, David Lee).
5. Re-band after fixes; if hand overrides are preferred, use the lists in section B (pre-1970 HOF -> B4-B6, Pettit -> B4).
6. Rename or drop the BAND_NAMES labels if shown to users.
7. Reword hint 1 when debut/final decade match; reword "still playing" until the 2025-26 roster state is confirmed.
8. Relax `weak-identifier` for T1 so Wembanyama/LaMelo/Banchero can be answers.

## Unresolved

- Thanasis Antetokounmpo's pack stints (MIL only) vs TSV debut 2016; needs the user's ground truth.
- Retirement/active status for 2025-26 veterans (Chris Paul, Kevin Love, Lowry, Horford, Westbrook, etc.): I did not assert anything.
- Whether band names are user-visible (changes severity of the naming mismatch).
- Whether the teammate clue is deliberately accepted as "strong" (product call; not changed).
