# Domain review (basketball expert, blind to scoring)

Scope: Task A blind pairs, Task B editorial audit, Task C pack spot-checks. No existing file was modified. I did not read similarity/weights/ranking/eval code or SIMILARITY docs. Knowledge covers events through the 2025 Finals. Anything later is untested.

## 1. Blind-pairs authored

File: `proximo/engine/eval/blind-pairs.ts` exports `BLIND_PAIRS` (150 rows, 32 prefixed `HARD:`). It type-checks with tsc.

Method:
- I wrote the triples from memory of NBA history, using only names, debut and last years, stints and honors from pack.json for sanity.
- A script then confirmed that every name is an exact `name` of a `guessable: true` player (150 of 150 resolve). Names carrying a year suffix are used verbatim, e.g. `Patrick Ewing (1985)`.
- Coverage:
  - 1950s-60s: Russell, Wilt, Cousy, Mikan, Pettit, Schayes, Baylor, West, Oscar.
  - 70s-80s: Knicks, Celtics, Lakers, Sixers, Pistons.
  - 90s: Bulls, Jazz, Rockets, Sonics, Pacers.
  - Shaq/Kobe, LeBron, Warriors, Spurs, Mavs, Heat.
  - International pairs (Gasols, Sabonis, Petrovic/Kukoc, Mills/Dellavedova), family (Currys, Barrys, Hardaways, Nances, Bryants, Holidays, Balls), rivals, and archetype twins (shot-blocking centers, 3-point shooters, 3-and-D, sixth men).
  - Current stars through 2025 (Jokic, Luka, Embiid, Tatum, Wemby, Banchero).
  - Draft classes (2003 Darko/Melo, 1996 Kobe/Iverson, 2008 Rose/Westbrook).
- Each triple is built so a closer option has a concrete link (teammates for several seasons, same college, family, same class, or a direct rival) and the farther option has no link beyond being a star.
- I avoided height, draft position and anything the pack lacks.
- Pack limits that shaped the set:
  - Honors and country exist only for the 357 editorial players. Tier-0 players carry no honors, so I used them only as teammates or family.
  - Pre-1970 careers exist only through the editorial list.

## 2. Editorial errors

Confidence: H = sure, M = fairly sure, L = judgment call.

| Player | Field | Current | Correct | Conf |
|---|---|---|---|---|
| Moses Malone | C | 2 | 1 (1983 only) | H |
| Lenny Wilkens | C | 1 | 0 (his 1979 title was as coach) | H |
| Sam Perkins | C | 1 | 0 (lost 1991 and 2000 Finals) | H |
| Mitch Richmond | C | 0 | 1 (2002 Lakers) | H |
| Rashard Lewis | C | 0 | 1 (2013 Heat) | H |
| Alex Caruso | C | 1 | 2 (2020 LAL, 2025 OKC) | M |
| Artis Gilmore | C | 1 | 0 (README says NBA/BAA titles; the 1 is his 1975 ABA title, which is inconsistent with Erving, who is counted as NBA only) | M |
| Paul Westphal | HOF | 0 | 1 (2019) | H |
| Tim Hardaway | HOF | 0 | 1 (2022) | H |
| Chauncey Billups | HOF | 0 | 1 (2024) | H |
| Michael Cooper | HOF | 0 | 1 (2024) | H |
| Toni Kukoc | HOF | 0 | 1 (2021) | M |
| Dwight Howard | HOF | 0 | 1 (2025 class) | M |
| Giannis Antetokounmpo | DPOY | 2 | 1 (2020) | H |
| Spud Webb | AS | 1 | 0 | H |
| DeAndre Jordan | AS | 3 | 0 (All-NBA, never an All-Star) | H |
| Josh Smith | AS | 1 | 0 | H |
| Marcus Smart | AS | 1 | 0 (DPOY 2022, never an All-Star) | H |
| Byron Scott | AS | 1 | 0 | M |
| Hedo Turkoglu | AS | 1 | 0 (won MIP 2008) | M |
| Marcus Camby | AS | 1 | 0 (DPOY 2007) | M |
| Al Jefferson | AS | 1 | 0 | M |
| Nikola Jokic | AS | 6 | 7 (2019-2025) | M |
| Chris Bosh | debut | 2002 | 2003 (drafted 2003 with LeBron, Wade and Melo; his own first stint in the pack is 2003) | H |
| Alex Caruso | debut | 2016 | 2017 (undrafted, first NBA game 2017-18; the ledger says 2017) | M |
| Embiid 2014, Simmons 2016, Griffin 2009, Oden 2007, M. Porter Jr. 2018, Collison 2003 | debut | draft year | first-game year is 2016, 2017, 2010, 2009, 2019, 2004. The README says "first season", but these rows use draft year. Pick one rule. Draft year suits "rookie class" and should then be documented. | L |
| Cousy (stature 94) | tier | 2 | 1 | M |
| Pete Maravich | tier | 2 | 1 | M |
| Lowry, Rondo, Horford, Marc Gasol, Iguodala | tier | 1 | 2 (role-star, not a "standard answer") | L |
| Isaiah Thomas (Celtics) | tier | 3 | 2 | L |
| Rick Barry | stints | no NY Nets 1970-71 | add `ABA-NYN:1970-1971` | L |
| Scottie Barnes | country | Canada | born in the USA and plays for Canada, so decide on citizenship vs birth | L |
| family: Ben Wallace / Rasheed Wallace | relation | other | delete (unrelated) | H |
| family: Wes Unseld / Wes Unseld Jr. | edge | resolves to Unseld to Unseld (self-loop) | Jr. never played, so drop the row | H |
| family: Kenyon Martin / Kenyon Martin Jr. | edge | self-loop (the real Kenyon to KJ Martin edge already exists) | drop the row | H |

Missing family edges, all players present and guessable:
- Franz/Moritz Wagner (brothers)
- Domantas/Arvydas Sabonis (father/son)
- Horace/Harvey Grant (twins)
- Doc/Austin Rivers
- Mike Dunleavy (1976)/Mike Dunleavy (2002)
- Dan/Dolph Schayes
- Henry/Mike Bibby
- Rick/Jalen Brunson
- Jaren Jackson Sr./Jr.
- Cody/Tyler Zeller
- Willy/Juancho Hernangomez
- Gary Trent Sr./Jr.
- Glenn Robinson Jr./III
- Tim Hardaway Sr./Jr.

## 3. Missing players (prioritised, 40)

Status key:
- g0 = in the pack, guessable, tier 0 (no honors, no country)
- NG = in the pack but not guessable
- ABSENT = not in the pack

1. Cooper Flagg (NG)
2. Franz Wagner (g0)
3. Desmond Bane (g0)
4. Jalen Johnson (g0)
5. Amen Thompson (g0)
6. Stephon Castle (NG; 2025 ROY)
7. Dyson Daniels (g0)
8. LaMarcus Aldridge (g0; 7 AS)
9. Brook Lopez (g0)
10. Kevon Looney (g0; 4 rings)
11. Sidney Moncrief (g0; 2 DPOY, HOF)
12. Paul Silas (g0; 3 rings)
13. Jamaal Wilkes (g0; 3 rings, HOF)
14. Rudy Tomjanovich (g0)
15. Bill Bradley (g0; HOF)
16. Frank Ramsey (ABSENT; HOF, 7 rings)
17. Satch Sanders (ABSENT; 8 rings)
18. Walt Bellamy (g0; HOF)
19. Chet Walker (g0; HOF)
20. Calvin Murphy (g0; HOF)
21. Bob Dandridge (g0; HOF)
22. Lou Hudson (g0)
23. Bob Love (g0)
24. Maurice Lucas (g0)
25. Walter Davis (g0)
26. World B. Free (g0, stored as "World Free")
27. Terry Cummings (g0)
28. Buck Williams (g0)
29. Mark Jackson (g0)
30. Doc Rivers (g0)
31. Rod Strickland (g0)
32. Antonio McDyess (g0)
33. Jerry Stackhouse (g0)
34. Dale Ellis (g0)
35. Derek Harper (g0)
36. Serge Ibaka (g0)
37. Goran Dragic (g0)
38. Gordon Hayward (g0)
39. Rudy Gay (g0)
40. Udonis Haslem (g0)

Overflow, in order: Zaccharie Risacher (NG), Reed Sheppard (NG), Alex Sarr (NG), Trevor Ariza, Mario Chalmers, Ivica Zubac, CJ McCollum, Jack Twyman, Tom Gola, Clyde Lovellette, Slater Martin, Vern Mikkelsen, Jim Pollard, Richie Guerin, Wayne Embry, Larry Costello, Louie Dampier, Warren Jabali (all ABSENT).

## 4. Data anomalies (pack.json)

I spot-checked 46 careers across eras (Russell to Wemby), 18 teammate edges, and the whole pack by script.

1. **Duplicate person: "Jo Jo White" (1969-78, editorial record) and "Jojo White" (1970-80, legacy record).** Both are guessable, and they split one Celtics/KC career. Merge them, keeping the 1969 debut and the 1980 last year. The build report confirms the editorial record was created as new.
2. **Chris Bosh debut 2002 vs first stint 2003.** This puts him in the wrong rookie class.
3. **Early-1970s debuts are clipped to 1970.**
   - 82 tier-0 guessable players show debut 1970 because the ledger starts there.
   - Real debuts: Bellamy 1961, Silas 1964, Chet Walker 1962, Hudson and Love 1966, Bradley 1967.
   - This distorts rookie-class and era signals for that cohort. Dick Barnett and Walt Hazzard (both HOF) are not guessable for the same reason.
4. **Season holes in the stint ledger.**
   - 107 guessable players are missing a single season between two stints with the same team. Examples: Hakeem 1999, D. Robinson 1996, Penny 1997 and 2000.
   - The first season is missing for Deng (2004), Crawford (2000), Redd (2000), Metta (1999), Mason (1988) and Bowen (1997).
   - Roster counts per season dip to about 350 for 1996-2000, against about 420 in 1995 and about 430 in the 2000s.
   - Teammate edges look intact in my 18 checks (Duncan/Robinson 6, Bird/McHale 12, Hakeem/Barkley 4, Bosh/LeBron 4, Stockton/Malone 18). The holes mainly hurt franchise-history features and displayed careers.
   - Carmelo's 10-game 2018 Houston stint is also missing.
5. **The `college` field holds clubs and programs.** 27 guessable players are affected:
   - NBA G League Ignite (8)
   - Overtime Elite (3)
   - Mega Basket (4; Jokic and others)
   - Real Madrid (2; Luka and another)
   - FC Barcelona (2; Pau Gasol and another)
   - Maccabi (2)
   - NZ Breakers (2)
   - Metropolitans 92 (2)
   - AIS and Illawarra (1 each)
   - These can create false "same college" matches. Capitalisation is also off ("Fc Barcelona", "Nba G League Ignite").
6. **Coverage.** Country is present for 357 of 2279 guessable players and honors for 357. A tier-0 international such as Jovic or Saric has no country signal, and a tier-0 star such as Moncrief has stature 9.
7. **Disambiguation suffixes on household names.**
   - Affected names: "Patrick Ewing (1985)", "Larry Johnson (1991)", "Glen Rice (1989)", "Dee Brown (1990)", "Bobby Jones (1974)".
   - The only other Patrick Ewing is a non-guessable 2010 one-game player, and Glen Rice (2013) is also non-guessable.
   - Only Ewing has an alias ("Ewing"). The others have none, so plain typing may miss them. Show the plain name and use the suffix only when two guessable people share it.
8. **Family self-loops and one bad edge.** See section 2: Unseld and Kenyon Martin map to themselves, and Ben/Rasheed Wallace is flagged as related.
9. **Rookies excluded.** All 2024-25 draftees are non-guessable, including 2025 ROY Stephon Castle, Risacher, Sarr, Clingan, Dalton Knecht and Flagg. Confirm this is policy.
10. **Stature and pop look odd.**
    - Stature: Luka 24 and Wemby 0, against Patrick Ewing 54 and Cousy 94, so honors-only stature under-rates young stars.
    - Pop: Anthony Edwards 5, Ben Wallace 0, Manu 0, Isiah Thomas null (all tier 1). Bronny 82 is above Giannis 79 (tier 2 vs tier 1).
    - Mac McClung (tier 0) has pop 60.
11. **Franchise codes follow lineage, not era names.** Gary Payton and Ray Allen show OKC for the Sonics years, and Kidd and Carter show BKN for the Nets. That is fine if display maps them back, but the code has no Seattle or New Jersey label.
12. **Clean.** Debut, last and stints are consistent for Russell, Wilt, Kareem, Erving, Bird, Magic, Jordan, Shaq, Kobe, LeBron, Durant, Iverson, Curry, Harden, Kawhi, Luka, Dirk, Nash, Garnett, Duncan and others. The 2025-26 moves (Durant to HOU, Luka to LAL, AD to WAS) are present. No accent-name problems in the guessable set: 9 non-ASCII names, all rendered correctly.
