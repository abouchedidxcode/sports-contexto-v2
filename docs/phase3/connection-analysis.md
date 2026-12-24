# Connected 7: Basketball Connection Analysis

Analyst: Basketball Connection Analyst (read-only). Base: /home/user/sports-contexto/proximo, branch claude/proximo-phase3-connected7 (the proximo dir is not itself a git repo; no base SHA was supplied). Pack version ac7abcde4eee, asOfSeason 2025. All numbers below were computed from data/pack/pack.json, data/pack/gauntlet-bands.json and data/raw/teammate-pairs.json (read only). Scratch scripts: /tmp/claude-0/-home-user/47f17f00-2784-5644-a6c2-70a5e07ed132/scratchpad/ (s1..s16.ts, links.ts, chain.ts, lib.ts).

## Headline findings

1. The band file has 516 players (71/67/71/80/81/74/72), not ~490. All 516 are guessable, tier 1-3, honors-known, country-known; 59 have no college; 0 are left-censored.
2. **Strict chaining (round r links only to round r-1, drawn from band r) is NOT feasible for a daily game.** With tm>=3 (or family) there are only ~59 distinct 7-chains, at most 5 vertex-disjoint ones, and only 56 of 516 players can appear in any chain. Even the loosest definition (any 1-season teammate, family, college, country) gives at most 40 disjoint chains.
3. **Fix: let round r link to ANY earlier chain member (not just r-1).** Strict bands + tm>=2 + any-earlier gives ~2.4e6 chains; 365 consecutive distinct daily chains are easy. Softening band membership to band r-1..r+1 raises it to ~3e9 and leaves only 24/516 players unusable.
4. "No repeated players for 365+ days" is impossible by pigeonhole: 365 x 7 = 2555 slots vs 516 band players (max 81 per band, so at most 67 days with no repeat inside the smallest band). What is achievable: a 365-day schedule with zero failed days, median reuse gap 58-75 days (see Task 2).
5. A teammate link of >=3 seasons gives the player a candidate set of median 12 guessable players (p90 27, max 43). Adding free position group + debut decade makes it median 2 (p90 6, max 12). Without the extra context 1% of edges exceed 40 candidates and 13% exceed 25. So "teammate for >=3 seasons" is informative on its own for most anchors; "teammate for >=2" is NOT (median 26, p90 60).
6. The pack stores only (seasons, games, last) per teammate edge. Franchise and years must be reconstructed from stints, and that is exact for only 68% of tm>=3 band edges. Recommend extending the pack (pipeline change, needs approval).

## Data model facts that constrain links

- pack.teammates (126,526 rows) is built from the legacy oracle (data/raw/teammate-pairs.json: season list + team codes + games) where both players have legacy ids, plus stint-intersection for the rest (pipeline/build.ts lines 285-335). The row `seasons` count is therefore authoritative; Player.stints is one franchise per season (6 players have two in a season) so mid-season traded teammates are missed.
- Stint-vs-row agreement for the 1,938 band edges with >=3 seasons: exact (stint overlap seasons == row seasons) 1,310 (67.6%); stints undercount 558 (28.8%, mid-season trades/ledger gaps; e.g. A.C. Green/Danny Manning row 3, stints 2); stints overcount 70 (3.6%, e.g. Aaron Gordon/Jamal Murray row 5, stints 6, a season missed); zero stint overlap 1.
- The raw oracle carries the season list and team codes per pair (1,670 of 1,938 band edges resolve; 1,659 have a season list whose length equals the row count). It is not in the pack.
- gamesTogether is -1 (unknown) for 274 of the 1,938 band edges (14%, all 1960-1994 last seasons: editorial/pre-oracle). For the rest, games/season: p5 27, p10 33, p25 43, median 53; 7.3% of tm>=3 edges average under 30 games per season.
- Edges include roster seasons without play. Example: Blake Griffin's stints start 2009 (debut field 2009); the pack counts 9 seasons with DeAndre Jordan (Clippers 2009-2016 plus Nets 2020). My general knowledge says Griffin missed that whole first season injured; this is a historical fact, but confirm before treating as a bug. Wording must therefore say "teammate" (roster), never "played N seasons alongside".
- 33 players have pre-1970 stints and 7 have ABA stints (editorial provenance, not the ledger). Edges touching a season <1970 or an ABA franchise are editorial.
- 181 players are left-censored (lc), 71 guessable; none in the bands.

## Task 1: Relationship inventory (pairs)

| Relationship | Among 516 band players (132,870 pairs) | Among 2,435 guessable (2,963,395 pairs) |
|---|---|---|
| teammates >=1 season | 7,590 | 91,528 |
| teammates >=2 | 3,561 | 29,677 |
| teammates >=3 | 1,938 | 11,364 |
| teammates >=5 | 718 | 2,010 |
| teammates >=8 | 131 | 193 |
| tm>=3 with games >=150 | 1,247 | 4,533 |
| tm>=3 with games unknown | 274 | 2,234 |
| tm>=3 stint-exact (franchise+years derivable) | 1,310 | 7,195 |
| family (brothers / father_son / cousins) | 7 / 13 / 1 | 31 / 35 / 1 |
| same college (both known) | 1,256 (1,169 not teammates) | 9,819 |
| same college AND career overlap >=1 yr | 534 cross-band | n/a |
| same non-USA country | 141 (129 not teammates) | 233 (only 596 players have country) |
| same debut year (excl. lc) | 2,307 | 52,562 |
| same franchise but never teammates | 40,618 | 808,397 |
| both MVP / both FMVP / both DPOY | 666 / 630 / 300 | same (only honors-known players) |
| both HOF | 6,670 | same |
| both 3+ titles | 1,770 | same |

Unknowns: guessable players with null college 1,210, null country 1,839, honors unknown 1,839 (only the 596 editorial rows carry country/honors), lc 71. In the bands: college null 59, country null 0, honors unknown 0.

Band-pair tm>=3 edge counts (row = lower band, col = higher band):

|  | b1 | b2 | b3 | b4 | b5 | b6 | b7 |
|---|---|---|---|---|---|---|---|
| b1 | 60 | 71 | 102 | 104 | 94 | 138 | 101 |
| b2 |  | 42 | 60 | 89 | 62 | 54 | 74 |
| b3 |  |  | 35 | 58 | 61 | 86 | 68 |
| b4 |  |  |  | 34 | 67 | 64 | 51 |
| b5 |  |  |  |  | 49 | 66 | 47 |
| b6 |  |  |  |  |  | 60 | 93 |
| b7 |  |  |  |  |  |  | 48 |

Caveats: family rows in bands are 21 pairs (all usable but rare); family direction is not stored (hints.ts infers father/son from earlier debut; do the same). Four family rows were unresolved by the build (Dolph/Danny Schayes, Jaren Jackson Sr/Jr, Gary Trent Sr/Jr, Glenn Robinson/III). College, country and honors are editorial (confidence 0.85, not verified; AGENTS.md rule 5). Debut class uses debut = first stint season start year; invalid for lc players. Same-franchise-only pairs are 31% of all band pairs, so it is trivia, not a clue.

## Task 2: Chain feasibility

Link definitions tested (all on pack data):
D1 tm>=3; D2 tm>=3 or family; D3 tm>=2 or family; D4 D2 or (same college and career overlap>=1); D5 any tm>=1, family, college+overlap, or non-USA country+overlap; D6 tm>=5.

### 2a. Strict adjacent chaining (band r from band r, linked to band r-1 player)

Per transition (D2 = D1 plus 2 family rows; D3; D5). "zero succ" = share of band r-1 players with no valid band-r successor; "zero pred" = share of band r players with no valid band r-1 predecessor.

| Transition | D1/D2 tm>=3: zero succ / zero pred / mean succ | D3 tm>=2: zero succ / zero pred / mean succ | D5 loose: zero succ / zero pred / mean succ |
|---|---|---|---|
| 1->2 | 37% / 37% / 1.0 | 15% / 25% / 1.9 | 7% / 10% / 4.4 |
| 2->3 | 45% / 49% / 0.9 | 30% / 34% / 1.5 | 6% / 8% / 3.9 |
| 3->4 | 44% / 54% / 0.8 | 23% / 30% / 1.6 | 4% / 6% / 4.5 |
| 4->5 | 53% / 43% / 0.8 | 23% / 14% / 1.6 | 8% / 6% / 3.5 |
| 5->6 | 59% / 55% / 0.8 | 48% / 24% / 1.7 | 26% / 4% / 4.0 |
| 6->7 | 27% / 36% / 1.3 | 11% / 11% / 2.6 | 1% / 0% / 6.3 |

(Mean/max successors: D2 max 5 per player; D3 max 8; D5 max 18.)

Totals for strict adjacent chains:

| Definition | Distinct 7-chains | Players on >=1 full chain (of 516) | Max vertex-disjoint chains (max-flow) |
|---|---|---|---|
| D1 tm>=3 | 59 | 56 | 5 |
| D2 tm>=3 or family | 59 | 56 | 5 |
| D6 tm>=5 | 0 | 0 | 0 |
| D3 tm>=2 or family | 4,693 | 255 | 18 |
| D4 + college | 529 | 168 | 12 |
| D5 loose | 1.4e6 | 446 | 40 |

Hardest transition under adjacent chaining is 5->6 (59% of band-5 players have no tm>=3 successor; D5 still 26%), not 6->7. 6->7 is the easiest (mean 1.3-6.3 successors) because bands 6-7 are mostly 1980-2010 role players with many teammates; band 5 is skewed to 1970s-80s (median debut 1981, 37 of 81 debuted before 1980 and 9 have pre-1970 stints, so few ledger edges).

### 2b. Recommended topology: round r links to ANY earlier chain member

Chain counts (Knuth estimator, 100k samples; the estimator reproduces the exact DP: 58.5 vs 59):

| Definition | Strict bands, link to r-1 | Strict bands, link to any earlier | Bands r-1..r+1 pool, link to r-1 | Bands r-1..r+1, link to any earlier |
|---|---|---|---|---|
| D1 tm>=3 | 5.9e1 | 3.7e4 | 1.6e5 | 7.5e7 |
| D2 tm>=3 or family | 5.8e1 | 3.9e4 | 1.7e5 | 7.9e7 |
| D3 tm>=2 or family | 4.6e3 | 2.4e6 | 7.7e6 | 3.0e9 |
| D4 | 5.2e2 | 2.9e5 | 1.4e6 | 4.5e8 |
| D5 | 1.4e6 | 3.5e8 | 1.8e9 | 3.7e11 |

Players that can appear in no complete chain (budgeted DFS; bands 1..7):

| Config | Unusable per band | Total |
|---|---|---|
| D2, strict, any-earlier | 34, 37, 28, 31, 31, 5, 12 | 178 |
| D3, strict, any-earlier | 13, 19, 15, 13, 12, 1, 2 | 75 |
| D2, band r-1..r+1 pool, any-earlier | 4, 10, 12, 6, 9, 2, 9 | 52 |
| D3, band r-1..r+1 pool, any-earlier | 0, 6, 7, 4, 6, 1, 0 | 24 |

### 2c. 365-day schedule (greedy least-recently-used with link-feasibility, seeded; 365 days, 7 players/day)

| Config | Failed days | Distinct chains | Min gap | p5 gap | Median reuse gap | Players used | Max uses/player |
|---|---|---|---|---|---|---|---|
| D3 strict any-earlier | 0 | 362 | 1 | 20 | 58 | 440/516 | 32 |
| D2 strict any-earlier | 0 | 311 | 1 | 9 | 37 | 338/516 | 39 |
| D4 strict any-earlier | 0 | 344 | 1 | 13 | 48 | 405/516 | 23 |
| D2 soft pool any-earlier | 0 | 354 | 1 | 18 | 74 | 481/516 | 16 |
| D3 soft pool any-earlier | 0 | 363 | 1 | 40 | 75 | 503/516 | 9 |

A 365-day schedule exists in every config, but strict bands concentrate load on hubs (up to 39 uses of one player per year; some chain repeats and min gap of 1 day). The band-softened D3 pool is the best balance: p5 gap 40 days, max 9 uses. Truly no-repeat is impossible; the product claim should be "no repeats within ~40 days" at best (or enlarge the pool beyond 516).

### 2d. Dead ends (D3 strict, any-earlier; D2 list is much longer)

- Band 1 players who cannot start a chain (13 of 71): Michael Jordan, Wilt Chamberlain, Bill Russell, Hakeem Olajuwon, Karl Malone, Jerry West, Julius Erving, David Robinson, Patrick Ewing, Chris Bosh, Tyrese Haliburton, Clyde Drexler, Zion Williamson. (Under D2/tm>=3: 34 of 71, adding Kobe Bryant, Kevin Durant, Dirk Nowitzki, Charles Barkley, James Harden, Jason Kidd, Kyrie Irving, Russell Westbrook, John Stockton, Paul George, Ja Morant, Rudy Gobert, Devin Booker, Anthony Edwards, ...). Cause: their strong teammates sit in band 1 or band 3+, not band 2.
- Band 2 with no link to any band-1 player (19 under D3; 25 under D2): Reggie Miller, Dominique Wilkins, DeMar DeRozan, LaMelo Ball, John Wall, Pascal Siakam, Alex English, Rick Barry, Scottie Barnes, Cade Cunningham, De'Aaron Fox, Bernard King, Mitch Richmond, Pete Maravich, George Gervin, Dave Cowens, Chris Mullin, Tim Hardaway, Artis Gilmore.
- Chronic dead-end populations: (a) pre-1980 stars (ledger starts 1970, editorial pre-1970 stints produce few or zero edges; Bob Pettit, Dolph Schayes, Paul Arizin have 1 teammate edge each, George Mikan 0), (b) very recent players with few seasons (Cade Cunningham, Scottie Barnes, Franz Wagner, Alperen Sengun), (c) players whose careers were short or fragmented (Jeremy Lin 0 tm>=3 edges among 128 teammates; Isaiah Hartenstein 0).
- Band 3-5 unusable (D3 strict): b3 Walt Frazier, Lenny Wilkens, Bob Lanier, Dan Issel, Chet Walker, George Mikan, Jack Sikma, Dave Bing, Alperen Sengun, Drazen Petrovic, Franz Wagner, Gilbert Arenas, Kevin Duckworth, Bob Cousy, John Havlicek; b4 Lafayette Lever, Reggie Theus, Sidney Moncrief, Connie Hawkins, K.C. Jones, Gail Goodrich, Paul Westphal, Frank Ramsey, Bob Pettit, Wes Unseld, Elgin Baylor, Elvin Hayes, Sam Jones; b5 Billy Cunningham, Ralph Sampson, Walt Bellamy, Satch Sanders, Marques Johnson, Otis Birdsong, Phil Chenier, Dolph Schayes, Paul Arizin, Tom Heinsohn, Bill Sharman, Hal Greer; b6 World B. Free; b7 Joe Barry Carroll, Joe Bryant.

## Task 3: Cold-start test (informed opening guess)

Candidate set = guessable players with >= k seasons as a teammate of the anchor X (k = the number of seasons actually shown). Over the 516 band players as anchors (per-anchor):

| Link | median | p25-p75 | p90 | max | anchors >100 |
|---|---|---|---|---|---|
| teammate >=1 season | 101 | 71-132 | 157 | 230 | 258 |
| teammate >=2 | 40 | 28-49 | 59 | 87 | 0 |
| teammate >=3 | 17 | 13-23 | 27 | 43 | 0 |
| teammate >=5 | 4 | 2-7 | 9 | 17 | 0 |

Tier>0 ("recognizable", 596 players) only: tm>=3 median 8, p90 14.

Per actual link (1,610 cross-band edges with tm>=3, X earlier band than Y); k = that edge's seasons:

| Context shown | median | p75 | p90 | max | share >40 | share <=12 |
|---|---|---|---|---|---|---|
| teammate >= k seasons only | 12 | 21 | 27 | 43 | 1% | 53% |
| + position group + debut decade of Y | 2 | 4 | 6 | 12 | 0% | 100% |
| + position group only | 4 | 8 | 11 | 22 | 0% | 94% |
| franchise + years named (franchise from stints) | 6 | 10 | 16 | 35 | 0% | 83% |
| franchise + group + decade | 2 | 3 | 4 | 10 | 0% | 100% |
| exactly k seasons (not just >=k) | 6 | 10 | 15 | 21 | 0% | 83% |
| tier>0 players only (>=k) | 7 | 11 | 14 | 28 | 0% | 83% |

For edges with exactly 2 seasons (tm>=2): median 26, p90 60, 33% exceed 40 without context, so 2-season links are only fair with group + decade (median 4, p90 12, max 23) or a named franchise (median 10, p90 28).

Wide anchors: 23 of 516 have more than 30 guessable tm>=3 teammates and 75 have more than 25. Widest: LeBron James 43 (of 210 any-season teammates), Udonis Haslem 41, Kyle Lowry 37, Mike Conley 37, Nene 36, Tim Duncan 35, Paul Millsap 35, Nicolas Batum 35, Kobe Bryant 34, Kevin Love 34, DeMar DeRozan 33, LaMarcus Aldridge 33, Robert Horry 33, Kyle Korver 33, Nick Collison 33, Kevin Durant 32, Kevin Garnett 32, Dirk Nowitzki 32, Ray Allen 32, Hakeem Olajuwon 31, Pau Gasol 31, Derek Fisher 31, Sam Perkins 31, James Harden 30, Jason Kidd 30. 213 of 1,610 edges (13%) have a raw candidate set above 25. Narrowest (little to anchor on): pre-1970 stars (Pettit, Schayes, Arizin: 1 edge), Mikan (0).

### Proposed opening-guess rule

Show a link only if its "opening set" (guessable players satisfying the link text, narrowed by free context) has 1 to 12 members, with a hard cap of 25 when franchise years are stated. Free context, reusing hint L1 ("a guard who debuted in the 2000s", engine/hints.ts eraText), is position group + debut decade, which never names a team or college. Result on real edges: 100% of tm>=3 edges and 92% of tm>=2 edges fall within 1-12 (tm>=2 p90 12, max 23 with group+decade). For wide anchors (more than 30 tm>=3 teammates) require franchise + years in the text (median candidate set drops 12 -> 6) or require k>=4. Because group+decade equals hint level 1, show it as the "free opener" and consider not repeating it as hint 1 for that round (design decision).

How to word so it narrows without giving the answer away: name the anchor, the franchise (hint level 2 already reveals career path, so naming one franchise gives away little) and the year range or season count; never name the new player's other teams, college, country, honors or initials. Do not state exact counts like "exactly 5 seasons" unless exact (stint-exact, 68%).

## Task 4: Multi-link (second link to a different earlier chain member)

Sampled 16-20k prefixes per round (chains built with D3 strict bands, any-earlier). Second link counted at D2 (tm>=3 or family). "P(any)" = share of prefixes where at least one band-r candidate has a link to two different earlier members.

| Round | P(>=1 candidate linked) | P(>=1 candidate with 2 links, D3) | P(>=1 with 2 strong links, D2) | mean candidates with a link | mean candidates with 2 strong links | candidate set (tm>=3 to both anchors) median / p90 | single-link anchor median / p90 |
|---|---|---|---|---|---|---|---|
| 3 | 96% | 56% | 27% | 3.8 | 0.30 | 7 / 26 | 28 / 36 |
| 4 | 99% | 81% | 55% | 5.5 | 0.73 | 8 / 14 | 26 / 33 |
| 5 | 100% | 77% | 49% | 5.2 | 0.76 | 8 / 17 | 24 / 30 |
| 6 | 100% | 84% | 57% | 9.1 | 1.20 | 10 / 26 | 28 / 36 |
| 7 | 100% | 92% | 62% | 10.7 | 1.24 | 7 / 26 | 27 / 35 |

(The "single-link anchor" columns count the anchor's whole tm>=3 teammate set, an upper bound since the displayed link names a franchise; against the franchise-narrowed median of 6 the double link still halves it.)

Recommendation: PREFER, never require. A second link is available (strong, D2) in 49-62% of rounds 4-7 prefixes (27% at round 3), and it cuts the candidate set about 3x (median 7-10 vs 24-28). Requiring it would sharply reduce chains and push the unusable set up. Use a "second link if one with strength >= 55 exists" rule, and reserve it for hard rounds (5-7), where the narrowing compensates for lower recognizability. It also feeds the end-of-game network board (more edges).

## Task 5: Link wording and ranking

Text completes "Your next player ...". Season labels: first shared season start year to last shared start year + 1, so Stephen Curry/Kevin Durant on the Warriors (start years 2016-2018) reads "from 2016 to 2019". Team names use engine/franchises.ts teamNameAt (era-correct: SuperSonics, Bullets, Hornets/Pelicans).

| Rank | Kind | Template (exact) | Interest | Verifiable from | Notes |
|---|---|---|---|---|---|
| 1 | family | "is the brother / son / father of {X}" ("is a cousin of {X}") | high, memorable | pack.family (editorial legacy edges) | direction by earlier debut (father is the earlier debut); only 21 band pairs |
| 2 | teammates, exact, single franchise, contiguous | "was a teammate of {X} with the {Team} from {y1} to {y2} ({n} seasons)" | high | pack.teammates seasons + stints intersection (exact) | 68% of tm>=3 band edges |
| 3 | teammates, exact, gap or two runs | "was a teammate of {X} with the {Team} in {y1}-{y2} and {y3}-{y4} ({n} seasons)" | good | same | avoid nested parentheses |
| 4 | teammates, exact, multi-franchise | "was a teammate of {X} for {n} seasons ({Team1} {y1}-{y2}, {Team2} {y3}-{y4})" | good | same | |
| 5 | teammates, partial (stints != row) | "was a teammate of {X} for {n} seasons, including with the {Team}" | fair (franchise only, no years) | row seasons + partial stints | 29% of tm>=3 band edges; say "including", never invent years |
| 6 | teammates, 2 seasons | same as above but strength capped | weak alone | | use only with group+decade or a named franchise |
| 7 | college + era overlap | "played college basketball at {College}, like {X}, in an overlapping era" | medium; college sets are median 13 (3 with group+decade) | player.college (editorial) | only if both known and careers overlap |
| 8 | country (non-USA) | "is from {Country}, like {X}" | medium for rare countries (median 9 candidates), weak for Canada/Germany | player.country (editorial) | use "the UK" |
| 9 | debut class | "entered the NBA in the same season as {X} ({y}-{yy})" | low; median 42 candidates (15 with group) | player.debut | never for lc players |
| 10 | shared honor | "is also a former MVP, like {X}" | trivia; editorial counts, never verified | honors.mvp | secondary clause only; HOF is meaningless (6,670 pairs) |
| 11 | same franchise, different eras | "also played for the {Team}, like {X}, in a different era" | weak; 31% of all band pairs | stints | never primary |

"Won a title together" and "both champions": not offered; no championship-year data exists (honors are counts only).

### Five sample chains (generated from real data; strict bands; link strength >= 65; seeds 3, 8, 21, 34, 55)

Counts in brackets are the opening set sizes (guessable teammates with >= k seasons of the anchor / same plus position group and debut decade).

Chain A: Kawhi Leonard > LaMarcus Aldridge > Brandon Roy > Patty Mills > Ivica Zubac > Andre Miller > Marco Belinelli
- R2: was a teammate of Kawhi Leonard with the Spurs from 2015 to 2018 (3 seasons) [24 / 4]
- R3: was a teammate of LaMarcus Aldridge with the Trail Blazers from 2006 to 2011 (5 seasons) [5 / 3]
- R4: was a teammate of Kawhi Leonard for 8 seasons (the Spurs 2011-2018, the Clippers 2024) (+ was a teammate of LaMarcus Aldridge for 9 seasons, including with the Spurs) [2 / 2]
- R5: was a teammate of Kawhi Leonard with the Clippers from 2019 to 2025 (6 seasons) [5 / 1]
- R6: was a teammate of LaMarcus Aldridge for 3 seasons (Trail Blazers 2009-2011, Spurs 2015) (+ Brandon Roy, 2 seasons with the Trail Blazers) [33 / 1]
- R7: was a teammate of Patty Mills with the Spurs (2013-2015 and 2018-2020) (4 seasons) (+ Kawhi Leonard, 2 seasons) [17 / 4]
- Judgement: every link traces to stints and teammate rows; fair (all sets <=33 raw, <=4 with context except R6 33 raw which needs the second link). Difficulty: R1-R2 stars to R7 deep cut sensible. The R4 Mills/Kawhi 2024 Clippers year is as stored in project data; I did not verify it against outside sources and it may post-date my knowledge. Interest: good, a Spurs/Blazers/Clippers thread.

Chain B: Blake Griffin > DeAndre Jordan > JJ Redick > Andre Drummond > Eric Gordon > Bruce Brown > Hedo Turkoglu
- R2: was a teammate of Blake Griffin for 9 seasons (the Clippers 2009-2017, the Nets 2020) [1 / 1]
- R3: was a teammate of Blake Griffin with the Clippers from 2013 to 2017 (4 seasons) (+ DeAndre Jordan, same span) [9 / 3]
- R4: was a teammate of Blake Griffin for 4 seasons, including with the Pistons [9 / 1]
- R5: was a teammate of DeAndre Jordan with the Clippers from 2008 to 2011 (3 seasons) (+ Andre Drummond, 2 seasons, 76ers) [19 / 4]
- R6: was a teammate of Blake Griffin for 4 seasons (Pistons 2018-2020, Nets 2020-2022) (+ Andre Drummond, 3 seasons) [9 / 4]
- R7: was a teammate of JJ Redick for 8 seasons, including with the Magic (+ Blake Griffin, 2 seasons) [1 / 1]
- Judgement: verifiable; R2 is nearly the answer (1 candidate with a 9-season link, 1 with context) which is too easy for a "Starter" round; Griffin's 2009 roster season (see data caveat) inflates the count. Heavy Clippers clustering is thematic but would trip the existing franchise diversity rule. Interest good.

Chain C: Scottie Pippen > Rasheed Wallace > Arvydas Sabonis > Richard Hamilton > Bill Cartwright > Luc Longley > Gerald Wilkins
- R2: was a teammate of Scottie Pippen with the Trail Blazers from 1999 to 2003 (4 seasons) [19 / 5]
- R3: was a teammate of Rasheed Wallace for 6 seasons, including with the Trail Blazers (+ Scottie Pippen, 3 seasons) [7 / 1]
- R4: was a teammate of Rasheed Wallace with the Pistons from 2003 to 2009 (6 seasons) [7 / 4]
- R5: was a teammate of Scottie Pippen with the Bulls from 1988 to 1994 (6 seasons) [7 / 1]
- R6: was a teammate of Scottie Pippen with the Bulls from 1993 to 1998 (5 seasons) [11 / 1]
- R7: was a teammate of Bill Cartwright with the Knicks from 1985 to 1988 (3 seasons) [27 / 8]
- Judgement: all verifiable; strongest narrative of the five (1990s Bulls/Blazers/Pistons); fair; R7 set 27 raw / 8 with context is the loosest, acceptable. Pippen as repeated anchor makes rounds 5-6 feel samey (consider limiting an anchor to 2 uses per chain). Good progression.

Chain D: Carmelo Anthony > Amar'e Stoudemire > Shawn Marion > Tyson Chandler > David West > Chris Andersen > Earl Boykins
- R2: was a teammate of Carmelo Anthony for 5 seasons, including with the Knicks [6 / 2]
- R3: was a teammate of Amar'e Stoudemire for 6 seasons, including with the Suns [3 / 1]
- R4: was a teammate of Amar'e Stoudemire for 4 seasons, including with the Knicks (+ Carmelo Anthony, 3 seasons) [11 / 1]
- R5: was a teammate of Tyson Chandler with the Hornets from 2006 to 2009 (3 seasons) [24 / 6]
- R6: was a teammate of Carmelo Anthony for 4 seasons, including with the Nuggets (+ David West, 3 seasons) [13 / 6]
- R7: was a teammate of Carmelo Anthony for 4 seasons, including with the Nuggets [13 / 3]
- Judgement: verifiable (franchise only in 5 of 6 links because stints undercount the oracle, so year ranges are lost; the pack-extension in the spec would restore them). R6 and R7 are the same text pattern, a weak puzzle design (identical link to the same anchor with the same franchise); guard against two rounds sharing anchor+franchise. Fair, difficulty progression sensible, interest moderate.

Chain E: Karl-Anthony Towns > Andrew Wiggins > Jeff Teague > Kevon Looney > Gary Payton II > Shaun Livingston > Marreese Speights
- R2: was a teammate of Karl-Anthony Towns for 5 seasons, including with the Timberwolves [4 / 1]
- R3: was a teammate of Karl-Anthony Towns for 3 seasons, including with the Timberwolves (+ Andrew Wiggins, 3 seasons) [17 / 1]
- R4: was a teammate of Andrew Wiggins for 6 seasons, including with the Warriors [4 / 2]
- R5: was a teammate of Kevon Looney with the Warriors from 2020 to 2025 (5 seasons) (+ Andrew Wiggins, 5 seasons) [7 / 3]
- R6: was a teammate of Kevon Looney with the Warriors from 2015 to 2019 (4 seasons) [11 / 2]
- R7: was a teammate of Shaun Livingston for 3 seasons (the Cavaliers 2012, the Warriors 2014-2016) [17 / 4]
- Judgement: verifiable; fair; the 2025 Warriors years for Looney/Payton II/Wiggins are as stored in project data and may reflect recent moves I cannot confirm, so treat as pack truth unless the owner says otherwise. Progression ok (modern to Warriors dynasty role players); interest good for fans.

Across the five chains: 100% of links are derivable from pack.teammates + stints, 0 invented; opening sets after group+decade are 1-8; the main issues are (a) repeat anchors with identical franchise text (chains B, D), (b) years missing when stints undercount, (c) near-giveaway links where the set is 1-2 (chain B R2, R7), (d) existing diversityOk (no shared primary franchise, no repeated (debut decade, group)) is not guaranteed by teammate chains (not re-checked per sample chain; chain A has three 2000s guards: Roy, Mills, Belinelli) and should be disabled or relaxed for Connected 7, since teammate chains share franchises by construction.

## Task 6: Dead ends and fairness

Band-7 players with NO link (tm>=3 or family) to any band-6 player (26 of 72): Gerald Wilkins, Gordon Hayward, Hedo Turkoglu, Henry Bibby, Hersey Hawkins, Jabari Parker, Jakob Poeltl, John Lucas, Jose Calderon, Mahmoud Abdul-Rauf, Marcin Gortat, Marco Belinelli, Mark Jackson, Michael Adams, Mike Dunleavy (2002), Montrezl Harrell, Moritz Wagner, Nick Collison, Orlando Woolridge, Otto Porter Jr., Rik Smits, Serge Ibaka, Shareef Abdur-Rahim, Shawn Bradley, Thanasis Antetokounmpo, Wesley Matthews. Many of them are fine if the rule is "any earlier member" (only Orlando Woolridge has no tm>=3 link to ANY band 1-6 player; under tm>=2 none). With tm>=2 only 8 lack a band-6 link: Hedo Turkoglu, Jabari Parker, Jose Calderon, Michael Adams, Moritz Wagner, Serge Ibaka, Thanasis Antetokounmpo, Wesley Matthews. Unusable in a complete chain at D3 strict: Joe Barry Carroll, Joe Bryant (band 7), World B. Free (band 6); at tm>=3 12 band-7 players. Moritz Wagner and Thanasis Antetokounmpo have family rows to earlier-band players (Franz Wagner b3, Giannis b1) so they work via the family link even when tm links are missing.

Chain starts: see 2d. A start is a band-1 player with at least one band-2 neighbor; 13 of 71 fail at tm>=2 (34 at tm>=3). Remedy: relax round 2 to "band 2 or 3", or treat the first link as band 1->(2 or 3).

Fairness exclusions to consider: pre-1970-only careers (editorial stints, no ledger edges, games unknown); pairs where games is unknown and edges are < 3 seasons; edges with games/season < 30 (7% of tm>=3); links relying on a roster season with possible zero games.

## Task 7: Canonical link definitions (spec for engine/connections.ts)

```ts
export type LinkKind = "family" | "teammates" | "college" | "country" | "debutClass" | "honor" | "franchise";
export interface Link {
  kind: LinkKind;
  strength: number;          // 0-100
  text: string;              // completes "Your next player ..."
  anchorIdx: number;         // earlier solved player
  newIdx: number;            // new mystery player
  provenance: "ledger" | "editorial";
  exact: boolean;            // franchise and years fully derived from stints
  seasons?: number;          // pack.teammates seasons
  franchise?: string;        // lineage id of the main shared franchise
  firstYear?: number; lastYear?: number; // season start years of the main shared run
  fields: string[];          // data fields used (for audit)
}
export function linksBetween(u: Universe, anchorIdx: number, newIdx: number): Link[]; // strongest first
export function openingSet(u: Universe, link: Link): number[];     // guessable players satisfying the link (k seasons for teammates)
export function openingSetSize(u: Universe, link: Link, withContext: boolean): number; // context = same position group + same debut decade as newIdx
```

Strengths and thresholds:

| Kind | Rule | Strength |
|---|---|---|
| family | pack.family row; brothers / father_son 95, cousins 80 | 95 / 80 |
| teammates | pack.teammates seasons s: s>=6 -> 85, 5 -> 80, 4 -> 72, 3 -> 65, 2 -> 55, 1 -> 35 | see rule |
| teammates modifiers | games known and games/s < 30 -> cap at 50; provenance editorial (any shared stint season < 1970 or an ABA- franchise) -> subtract 10 | |
| college | both non-null, equal, career overlap >=1 yr, not lc | 45 (editorial) |
| country | both non-null, equal, not USA | 45 (editorial) |
| debutClass | not lc either side, equal debut | 25 |
| honor | both honors.known, both mvp>0 (or both dpoy>0) | 20 (editorial, secondary only) |
| franchise | share a franchise id, not teammates | 20 (never primary) |

Thresholds: PRIMARY_MIN = 65 (tm>=3 with healthy games, or family); FALLBACK_MIN = 55 (tm = 2 seasons) allowed only if the round has no >=65 candidate and the opening set with context is <= 12; SECOND_MIN = 55; HONOR/FRANCHISE/DEBUT never primary. Reject a link when openingSetSize(withContext) is 0 or >12, or openingSetSize(withoutContext) is > 25 and `exact` is false.

Text rules (X = anchor, Y = new player; season label: lastYear + 1 for the end):
- family: father_son: X.debut < Y.debut -> "is the son of X" else "is the father of X"; brothers "is the brother of X"; other "is a cousin of X".
- teammates exact, single franchise, one run: "was a teammate of X with the {Team} from {firstYear} to {lastYear + 1} ({n} seasons)"; single season "in {y}-{yy}".
- exact, single franchise, several runs: "... with the {Team} in {a}-{b} and {c}-{d} ({n} seasons)" (no nested parentheses).
- exact, several franchises: "was a teammate of X for {n} seasons ({Team1} {a}-{b}, {Team2} {c}-{d})".
- not exact, some stint overlap: "was a teammate of X for {n} seasons, including with the {Team}" (no years).
- no stint overlap: "was a teammate of X for {n} seasons" (only when n>=4).
- team label via teamNameAt(franchise, season); if the first and last shared season carry different names use "{A}/{B}".
- Free context line (always shown with a teammate link): "A {guard|forward|center} who debuted in the {decade}s" (same wording as hint level 1).

Selection (generator side, not link side): pool for round r = band r-1..r+1 clamped (strict band r if the pool is too thin); candidate must have a link >= PRIMARY_MIN to any earlier member (prefer the most recent, penalise repeating an anchor more than twice or an identical anchor+franchise text); optional second link >= SECOND_MIN to a different member, preferred in rounds 5-7; disable the existing franchise and (decade, group) diversity clash; exclude players in the unusable list (or recompute with a feasibility DFS). Daily scheduling: LRU with link-feasibility as simulated in 2c.

Requested pipeline extension (needs approval, not applied): add to each teammates row the first shared season and a compact team-code list (raw data/raw/teammate-pairs.json already has season arrays and team codes) so years and franchise are exact for the 29% of edges where stints undercount and the 3.6% where they overcount. Without it, apply the "including with" wording.

## Risks and limitations

- Editorial facts (college, country, honors, pre-1970 stints, ABA) are unverified (confidence 0.85); any link depending on them should carry editorial provenance and not be shown as verified.
- Roster-based teammate counts include seasons a player may not have appeared in; wording says "teammate".
- Games unknown for 14% of band tm>=3 edges (and 20% of all guessable tm>=3) so the games-per-season guard cannot apply there.
- Recent seasons (2024, 2025) in stints may reflect transactions after my knowledge; I treated project data as authoritative per .claude/rules/nba-fact-verification.md and flagged none as errors.
- Candidate-set sizes are over the 2,435 guessable players in the pack, not all NBA players; college/country sets are underestimates because country is known only for 596 players.
- Feasibility figures for "unusable players" use budgeted DFS (4,000 nodes x 6 tries); a few false "unusable" are possible, none false "usable".
- Chain-count estimates are Monte Carlo (100k samples), validated against exact DP in the strict case.

## Unresolved decisions (need explicit approval)

1. Topology: adopt "link to any earlier member" and soften the band pool to r-1..r+1 (changes the product rule that a round r player must come from band r).
2. Extend pack.teammates with first season and team codes (pipeline change; deterministic build must still pass).
3. Drop or relax the existing diversity clash rule for Connected 7.
4. Whether to allow 2-season teammate links (needs group+decade context) and the strength threshold PRIMARY_MIN = 65.
5. Whether to require or merely prefer the second link (recommendation: prefer in rounds 5-7).
6. Whether to drop or relink the unusable players (lists above) or leave them to practice mode only.
7. Whether the free opener (position group + debut decade) replaces hint 1 for that round.
8. Reuse window: no repeats within ~40 days is the realistic guarantee, not 365.
