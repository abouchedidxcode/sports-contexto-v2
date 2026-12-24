# Roster and editorial spot check against Basketball-Reference

Access date: 2026-10-17. Source: basketball-reference.com player pages only (owner-approved for this spot check; no other external site used). Base SHA 435e14ce87195bf05b82ee89f4f9c6fcae09e307, branch claude/proximo-phase3-connected7. Nothing under data/, pipeline/, engine/, lib/, components/ or app/ was changed.

This is a sample, not a full verification. It covers the 60 ranked checklist items plus a handful of named extras, and 40 active players for roster currency. A CONFIRMED verdict means Basketball-Reference agrees on that one claim; it says nothing about the other 2,600+ sheet rows. Basketball-Reference was treated as the source of truth; no verdict below rests on memory.

## 1. Summary counts

| Scope | Rows | CONFIRMED | MISMATCH | PARTIAL | CANNOT-DETERMINE |
|---|---|---|---|---|---|
| Top-60 checklist items | 60 | 45 | 11 | 2 | 2 |
| Everything in editorial-verification-top60.tsv (top 60 + named extras) | 120 | 96 | 17 | 4 | 3 |
| Part B roster currency, 40 active players | 40 | matches: 22 | ledger stale (player moved): 13 | no current team listed on BBR: 5 | - |

Per-claim detail: `proximo/docs/data/editorial-verification-top60.tsv` (repo value, Basketball-Reference value, verdict, mismatch type, suggested correction, severity, source URL, access date). Per-player fact extracts: `proximo/docs/data/verification-evidence/*.json` (106 files; facts only, no page HTML).

## 2. Mismatches and partials, grouped by severity

Severity: high = stated as a fact on the reveal card, in hint 1-4 or in a round-starting link and wrong; med = pool-only hint, chain link or counting-rule question; low = cosmetic or omitted detail.

### HIGH (14)

- **Kareem Abdul-Jabbar, debut/last (reveal)** (MISMATCH). Repo: 1970-1989. Basketball-Reference: 1969-1989. Type: debut +1 (repo 1970 vs BBR 1969); crosses a decade boundary so hint 1 decade text is also off. Proposed correction (text only): Reveal range should read 1969-1989 (season-start convention; BBR first NBA/ABA season 1969-70, last 1988-89). Editorial debut 1969 is equal to BBR.
- **Chet Holmgren, debut/last (reveal)** (MISMATCH). Repo: 2022-present. Basketball-Reference: 2023-present. Type: debut -1 (repo 2022 vs BBR 2023). Proposed correction (text only): Reveal range should read 2023-present (season-start convention; BBR first NBA/ABA season 2023-24, last 2025-26). Editorial debut 2023 is equal to BBR.
- **Metta World Peace, debut/last (reveal)** (MISMATCH). Repo: 2000-2017. Basketball-Reference: 1999-2017. Type: debut +1 (repo 2000 vs BBR 1999); crosses a decade boundary so hint 1 decade text is also off. Proposed correction (text only): Reveal range should read 1999-2017 (season-start convention; BBR first NBA/ABA season 1999-00, last 2016-17). Editorial debut 1999 is equal to BBR.
- **Bruce Bowen, debut/last (reveal)** (MISMATCH). Repo: 1998-2009. Basketball-Reference: 1996-2009. Type: debut +2 (repo 1998 vs BBR 1996). Proposed correction (text only): Reveal range should read 1996-2009 (season-start convention; BBR first NBA/ABA season 1996-97, last 2008-09). Editorial debut 1997 is also different from BBR.
- **Jamal Crawford, debut/last (reveal)** (MISMATCH). Repo: 2001-2020. Basketball-Reference: 2000-2020. Type: debut +1 (repo 2001 vs BBR 2000). Proposed correction (text only): Reveal range should read 2000-2020 (season-start convention; BBR first NBA/ABA season 2000-01, last 2019-20). Editorial debut 2000 is equal to BBR.
- **Kenyon Martin, debut/last (reveal)** (MISMATCH). Repo: 2001-2014. Basketball-Reference: 2000-2015. Type: debut +1 (repo 2001 vs BBR 2000); end 2014 vs BBR 2015. Proposed correction (text only): Reveal range should read 2000-2015 (season-start convention; BBR first NBA/ABA season 2000-01, last 2014-15). Editorial debut 2000 is equal to BBR.
- **Seth Curry, debut/last (reveal)** (MISMATCH). Repo: 2015-present. Basketball-Reference: 2013-present. Type: debut +2 (repo 2015 vs BBR 2013). Proposed correction (text only): Reveal range should read 2013-present (season-start convention; BBR first NBA/ABA season 2013-14, last 2025-26). Editorial debut 2013 is equal to BBR.
- **Bill Sharman, debut/last (reveal)** (MISMATCH). Repo: 1951-1961. Basketball-Reference: 1950-1961. Type: debut +1 (repo 1951 vs BBR 1950). Proposed correction (text only): Reveal range should read 1950-1961 (season-start convention; BBR first NBA/ABA season 1950-51, last 1960-61). Editorial debut 1950 is equal to BBR.
- **Chet Walker, debut/last (reveal)** (MISMATCH). Repo: 1970-1975. Basketball-Reference: 1962-1975. Type: debut +8 (repo 1970 vs BBR 1962); crosses a decade boundary so hint 1 decade text is also off. Proposed correction (text only): Reveal range should read 1962-1975 (season-start convention; BBR first NBA/ABA season 1962-63, last 1974-75). Editorial debut 1962 is equal to BBR.
- **Karl-Anthony Towns, honors.AS** (MISMATCH). Repo: 4 All-Star selections. Basketball-Reference: 6x All Star (BBR bling). Type: count -2. Proposed correction (text only): Set All-Star count to 6
- **Anthony Davis, honors.AS** (MISMATCH). Repo: 9 All-Star selections. Basketball-Reference: 10x All Star (BBR bling). Type: count -1 (stale: later selections not in editorial snapshot). Proposed correction (text only): Set All-Star count to 10
- **Gail Goodrich, debut/last (reveal)** (MISMATCH). Repo: 1970-1979. Basketball-Reference: 1965-1979. Type: debut +5 (repo 1970 vs BBR 1965); crosses a decade boundary so hint 1 decade text is also off. Proposed correction (text only): Reveal range should read 1965-1979 (season-start convention; BBR first NBA/ABA season 1965-66, last 1978-79). Editorial debut 1965 is equal to BBR.
- **Walt Bellamy, debut/last (reveal)** (MISMATCH). Repo: 1970-1975. Basketball-Reference: 1961-1975. Type: debut +9 (repo 1970 vs BBR 1961); crosses a decade boundary so hint 1 decade text is also off. Proposed correction (text only): Reveal range should read 1961-1975 (season-start convention; BBR first NBA/ABA season 1961-62, last 1974-75). Editorial debut 1961 is equal to BBR.
- **Thanasis Antetokounmpo, debut/last (reveal)** (MISMATCH). Repo: 2019-present. Basketball-Reference: 2015-present. Type: debut +4 (repo 2019 vs BBR 2015). Proposed correction (text only): Reveal range should read 2015-present (season-start convention; BBR first NBA/ABA season 2015-16, last 2025-26). Editorial debut 2016 is also different from BBR.

### MED (5)

- **Billy Cunningham, extra stint** (PARTIAL). Repo: PHI:1965-1975. Basketball-Reference: 1965-66 PHI; 1966-67 PHI; 1967-68 PHI; 1968-69 PHI; 1969-70 PHI; 1970-71 PHI; 1971-72 PHI; 1972-73 CAR; 1973-74 CAR; 1974-75 PHI; 1975-76 PHI. Type: span includes seasons with another team: 1972 (CAR/ABA), 1973 (CAR/ABA). Proposed correction (text only): Split the span so PHI covers only the seasons BBR lists for it; 1972, 1973 are ABA Carolina Cougars (CAR), which the editorial stint omits
- **Julius Erving, honors.AS** (PARTIAL). Repo: 16 All-Star selections. Basketball-Reference: 16x All Star on BBR = 11 NBA + 5 ABA. Type: counting rule: 16 includes 5 ABA selections; hint says "Named an All-Star 16 times" without saying NBA+ABA. Proposed correction (text only): Keep 16 if the owner accepts NBA+ABA; otherwise 11 (NBA only). If kept, wording should say NBA/ABA All-Star.
- **Steve Nash, country (hint says "born in")** (MISMATCH). Repo: Canada. Basketball-Reference: birthplace "Johannesburg, South Africa"; BBR flag za. Type: editorial country is nationality, not birth country. Proposed correction (text only): Hint wording "Born outside the United States, in Canada" is false; birth country is South Africa. Either change the field to birth country or reword the hint to nationality.
- **Elden Campbell, honors.AS** (MISMATCH). Repo: 1 All-Star selections. Basketball-Reference: no All-Star selection listed on BBR (bling shows only the 2004 NBA title). Type: editorial count 1 vs BBR 0; hint "Named an All-Star 1 time" would be false. Proposed correction (text only): Set Elden Campbell All-Star count to 0 (editorial players-expansion.tsv:55 AS column)
- **Cedric Ceballos, Mavericks window 1997-2000** (MISMATCH). Repo: ledger DAL 1997-98 and 1999-00 only (no 1998-99). Basketball-Reference: 1996-97 LAL then PHO; 1997-98 PHO then DAL; 1998-99 DAL; 1999-00 DAL; 2000-01 DET then MIA. Type: ledger hole: 1998-99 DAL season missing for Ceballos. Proposed correction (text only): Add Ceballos DAL 1998-99 (ledger/teammate-table gap); this also makes the Nowitzki+Ceballos and Nash+Ceballos shared seasons 1998-99 (teammate table already has them). Mid-season moves: 1996-97 (LAL to PHO), 1997-98 (PHO to DAL), 2000-01 (DET to MIA) are single-team in the ledger.

### LOW (2)

- **Moses Malone, career path (hint 2)** (PARTIAL). Repo: Career path: Rockets → 76ers → Bullets → Hawks → Bucks → Spurs.. Basketball-Reference: ABA Utah Stars 1974-75, ABA Spirits of St. Louis 1975-76, Buffalo Braves (2 games, 1976-77), Rockets 1976-81, 76ers 1982-86, Bullets 1986-88, Hawks 1988-91, Bucks 1991-93, 76ers 1993-94, Spurs 1994-95. Type: omitted stints (ABA / 2-game stint). Proposed correction (text only): Optional: Builds omit ABA stints by design and the 2-game Buffalo Braves stint; later 76ers return (1993-94) folded into one entry. Order and era names (Bullets) are right.
- **Julius Erving, career path (hint 2)** (PARTIAL). Repo: Career path: Nets → 76ers.. Basketball-Reference: ABA Virginia Squires 1971-73, ABA New York Nets 1973-76, 76ers 1976-87. Type: omitted stints (ABA / 2-game stint). Proposed correction (text only): Optional: Virginia Squires (ABA) omitted by design; Nets seasons were ABA; order correct

### Explicitly requested items, one line each

- Elden Campbell honors.AS: MISMATCH. Repo 1 All-Star selections; BBR no All-Star selection listed on BBR (bling shows only the 2004 NBA title).
- Julius Erving honors.AS: PARTIAL. Repo 16 All-Star selections; BBR 16x All Star on BBR = 11 NBA + 5 ABA.
- Kareem Abdul-Jabbar debut/last (reveal): MISMATCH. Repo 1970-1989; BBR 1969-1989.
- Gail Goodrich debut/last (reveal): MISMATCH. Repo 1970-1979; BBR 1965-1979.
- Walt Bellamy debut/last (reveal): MISMATCH. Repo 1970-1975; BBR 1961-1975.
- Chet Walker debut/last (reveal): MISMATCH. Repo 1970-1975; BBR 1962-1975.
- Dennis Rodman debut/last (reveal): CONFIRMED. Repo 1986-2000; BBR 1986-2000.
- Joe Dumars debut/last (reveal): CONFIRMED. Repo 1985-1999; BBR 1985-1999.
- Chet Holmgren debut/last (reveal): MISMATCH. Repo 2022-present; BBR 2023-present.
- Isaiah Hartenstein debut/last (reveal): CONFIRMED. Repo 2018-present; BBR 2018-present. editorial row debut 2017 last - (editorial last = season-end year); BBR first season start 2018, last season end 2026; pack/ledger-derived value matches BBR ; the EDITORIAL row is the one that differs from BBR
- Seth Curry debut/last (reveal): MISMATCH. Repo 2015-present; BBR 2013-present.
- Thanasis Antetokounmpo debut/last (reveal): MISMATCH. Repo 2019-present; BBR 2015-present.
- Mavericks 1997-2000: Nowitzki CONFIRMED (DAL from 1998-99); Nash CONFIRMED (DAL 1998-99 to 2003-04); Ceballos MISMATCH (BBR has him on Dallas in 1998-99, ledger has no 1998-99 row; he joined Dallas mid-1997-98 after Phoenix).
- Hardaway vs Richardson: CONFIRMED that they never shared a team-season; the ledger is missing five Hardaway seasons (1997-98 ORL, 2000-01 PHO, 2004-05 NYK, 2005-06 NYK, 2007-08 MIA), so his span ends 2003-04 in the ledger but 2007-08 on BBR.
- Malformed college strings: school identity CONFIRMED for Max Strus (DePaul), Bones Hyland (VCU), Jimmer Fredette (BYU), Lou Amundson (UNLV), Acie Law (Texas A&M). The built pack already stores the canonical strings (checked: BYU, UNLV, Texas A&M, DePaul, VCU); only the raw legacy strings are malformed. Kenrich Williams (TCU) was not checked (id guess wrong, see section 5).

## 3. Part B: current-roster currency (40 active players)

Basis: the "Team:" line in each player page header (the team Basketball-Reference lists today, 2026-27 season, which includes 2026 offseason moves) versus the ledger franchise for 2025 (the 2025-26 season). Ledger = proximo/data/raw/ledger.json latest row.

| Player | Ledger latest | BBR 2025-26 season row | BBR current team | Result | Extra flag |
|---|---|---|---|---|---|
| Kevin Durant | Rockets | Rockets | Houston Rockets | matches |  |
| James Harden | Cavaliers | Cavaliers | Cleveland Cavaliers | matches |  |
| Damian Lillard | Trail Blazers | - | Portland Trail Blazers | matches | no 2025-26 game row on BBR (did not play) |
| Draymond Green | Warriors | Warriors | Golden State Warriors | matches |  |
| Jimmy Butler | Warriors | Warriors | Golden State Warriors | matches |  |
| Paul George | 76ers | 76ers | Boston Celtics | ledger stale (player moved) |  |
| Al Horford | Warriors | Warriors | Golden State Warriors | matches |  |
| Brook Lopez | Clippers | Clippers | Los Angeles Clippers | matches |  |
| Jrue Holiday | Trail Blazers | Trail Blazers | Portland Trail Blazers | matches |  |
| Nikola Vučević | Celtics | Celtics | Orlando Magic | ledger stale (player moved) |  |
| Kawhi Leonard | Clippers | Clippers | Toronto Raptors | ledger stale (player moved) |  |
| Trae Young | Wizards | Wizards | Washington Wizards | matches |  |
| Kyle Lowry | 76ers | 76ers | - | no current team listed on BBR (free agent / unsigned / retired?) |  |
| DeMar DeRozan | Kings | Kings | Denver Nuggets | ledger stale (player moved) |  |
| Bradley Beal | Clippers | Clippers | Los Angeles Clippers | matches |  |
| CJ McCollum | Hawks | Hawks | Atlanta Hawks | matches |  |
| Cooper Flagg | Mavericks | Mavericks | Dallas Mavericks | matches |  |
| Khris Middleton | Mavericks | Mavericks | Washington Wizards | ledger stale (player moved) |  |
| Kristaps Porziņģis | Warriors | Warriors | Golden State Warriors | matches |  |
| Marcus Smart | Lakers | Lakers | Houston Rockets | ledger stale (player moved) |  |
| Jaren Jackson Jr. | Jazz | Jazz | Utah Jazz | matches |  |
| Norman Powell | Heat | Heat | Chicago Bulls | ledger stale (player moved) |  |
| Buddy Hield | Hawks | Hawks | Chicago Bulls | ledger stale (player moved) |  |
| Nickeil Alexander-Walker | Hawks | Hawks | Atlanta Hawks | matches |  |
| LeBron James | Lakers | Lakers | Philadelphia 76ers | ledger stale (player moved) |  |
| Stephen Curry | Warriors | Warriors | Golden State Warriors | matches |  |
| Anthony Davis | Wizards | Mavericks | Washington Wizards | matches | ledger 2025-26 team differs from BBR 2025-26 season row (Mavericks) |
| Kyrie Irving | Mavericks | - | Dallas Mavericks | matches | no 2025-26 game row on BBR (did not play) |
| Russell Westbrook | Kings | Kings | - | no current team listed on BBR (free agent / unsigned / retired?) |  |
| Chris Paul | Raptors | Clippers | - | no current team listed on BBR (free agent / unsigned / retired?) | ledger 2025-26 team differs from BBR 2025-26 season row (Clippers) |
| Kevin Love | Jazz | Jazz | - | no current team listed on BBR (free agent / unsigned / retired?) |  |
| Klay Thompson | Mavericks | Mavericks | Miami Heat | ledger stale (player moved) |  |
| Seth Curry | Warriors | Warriors | - | no current team listed on BBR (free agent / unsigned / retired?) |  |
| Anfernee Simons | Bulls | Bulls | Philadelphia 76ers | ledger stale (player moved) |  |
| Coby White | Hornets | Hornets | Charlotte Hornets | matches |  |
| Cameron Johnson | Nuggets | Nuggets | Denver Nuggets | matches |  |
| Dorian Finney-Smith | Rockets | Rockets | Atlanta Hawks | ledger stale (player moved) |  |
| Giannis Antetokounmpo | Bucks | Bucks | Miami Heat | ledger stale (player moved) |  |
| Luka Dončić | Lakers | Lakers | Los Angeles Lakers | matches |  |
| Jayson Tatum | Celtics | Celtics | Boston Celtics | matches |  |

Reading it: 13 of 40 ledger teams differ from where Basketball-Reference lists the player now, including Giannis Antetokounmpo (Heat), LeBron James (76ers), Kawhi Leonard (Raptors), DeMar DeRozan (Nuggets), Paul George (Celtics), Klay Thompson (Heat), Nikola Vucevic (Magic). These are exactly the player-team facts the repo cannot know from the ledger and the agent cannot know from training data, so none of it is asserted from memory.

Two ledger rows disagree with Basketball-Reference even for the 2025-26 season itself, not just the offseason: Anthony Davis (ledger Wizards, BBR 2025-26 season row Mavericks, BBR current team Wizards) and Chris Paul (ledger Raptors, BBR 2025-26 row Clippers, no current team). Worth a look at how the ledger last-row was built; one possibility is that it mixes a later roster snapshot into the 2025 season, but that is a guess.

Five players show no "Team:" line (Kyle Lowry, Russell Westbrook, Chris Paul, Kevin Love, Seth Curry): free agent, unsigned or retired on BBR today. The app text "still active in our latest data" and the last-team hint are the exposed surfaces. I cannot tell which of free agent or retired applies from the extract.

### Honors currency (related finding, from the same pages)

Of 45 active players with known honors in the pack that were fetched, 17 have a count lower than Basketball-Reference (the pack is "through 2024-25"). AS = All-Star selections, NBA only for these players.

- Giannis Antetokounmpo: AS 9->10
- Jaylen Brown: AS 3->5
- Jalen Brunson: AS 2->3, champs 0->1, Finals MVP 0->1 (BBR lists a 2026 title and 2025-26 Finals MVP)
- Stephen Curry: AS 11->12
- Anthony Davis: AS 9->10
- Kevin Durant: AS 15->16
- James Harden: AS 10->11
- Chet Holmgren: AS 0->1
- Kyrie Irving: AS 8->9
- Jaren Jackson Jr.: AS 1->2
- LeBron James: AS 21->22
- Kawhi Leonard: AS 6->7
- Damian Lillard: AS 7->9
- Karl-Anthony Towns: AS 4->6, champs 0->1 (2026 title)
- Victor Wembanyama: AS 0->2, DPOY 0->1
- Zion Williamson: AS 1->2
- Trae Young: AS 3->4

## 4. Other observations

- Ledger completeness sample: for 99 players fetched who also appear in the ledger, Basketball-Reference lists 1,181 NBA player-seasons since 1970; the ledger lacks 26 of them (about 2%), and has 32 rows with no BBR game row (mostly seasons the player sat out injured or was rostered but did not play). Missing-season examples: Bruce Bowen 1996-97 and 1997-98, Jamal Crawford 2000-01 and 2002-03, Dennis Rodman 1998-99, Ilgauskas 1998-99 and 2000-01, Kenyon Martin 2000-01 and 2014-15, Seth Curry 2013-14 and 2014-15, Metta World Peace 1999-00 and 2013-14.
- The "ledger wins" rule in the build is what makes the debut/last reveals wrong: in 11 of the 12 reveal-range mismatches the editorial row was right or closer (Kareem, MWP, Crawford, Seth Curry, Holmgren, Sharman, Walker, Goodrich, Bellamy, Bowen, Martin). Thanasis Antetokounmpo is wrong in both (editorial 2016, pack 2019, BBR 2015). Hartenstein and Ilgauskas show the reverse: the editorial row is the wrong one and the pack is right.
- Family claims: every family edge checked (cousins, father_son, brothers; 13 edges including Alex, Kostas and Thanasis Antetokounmpo, the Currys, the Ewings) matched the Relatives line on Basketball-Reference, with the same direction. Tim Hardaway and Tim Hardaway Jr. were not fetched.
- Counting rule: Julius Erving 16 All-Stars = 11 NBA + 5 ABA on BBR; his single MVP claim matches NBA only (BBR lists 4 MVPs including 3 ABA).
- Birth versus nationality: Steve Nash is "Canada" in the data; BBR birthplace is Johannesburg, South Africa (BBR flag za). The hint reads "Born outside the United States, in Canada", which is false as worded. Wembanyama, Edey, Dončić, Nowitzki, Thanasis Antetokounmpo, Olajuwon (Lagos) and Ewing (Kingston) all CONFIRMED as birth countries.

## 5. What could not be checked, and why

- Aliases (Russ collision, Dirk, Dr. J, Penny): Basketball-Reference player pages carry no reliable nickname field; CANNOT-DETERMINE. It is a product call.
- Kenrich Williams (TCU): my id guess resolved to a different player and the request budget was nearly spent; TCU identity inferred only by pattern.
- Tim Hardaway and Tim Hardaway Jr. family, Gervin/other ABA extra stints, tags, the other 2,600 sheet rows, and the other 30 or so malformed college strings (Creighton Bluejays style) were not checked.
- Tier, stature and position buckets are judgment fields; only first-listed position for Elden Campbell was compared.
- Whether Basketball-Reference's 2026 offseason data is itself fully current on the access date: I used its Team: header as given and did not cross-check it.

## 6. Owner decisions needed

1. Should the build let Basketball-Reference-confirmed values override editorial and ledger? Today ledger wins for debut/last, which produced the 12 high-severity reveal errors. Options: editorial debut wins when it precedes the ledger start; or add a verification sidecar as proposed in EDITORIAL_REVIEW.md section 6. Also whether Basketball-Reference may be used as a build input (terms of use) or only as a manual check.
2. Apply the proposed corrections? In particular Elden Campbell All-Star 1 to 0, Karl-Anthony Towns 4 to 6, Anthony Davis 9 to 10, Cedric Ceballos Dallas 1998-99, the 12 debut/last values, Billy Cunningham PHI span (1972-73 were Carolina Cougars).
3. All-Star counting rule: NBA only or NBA+ABA (Erving 16 versus 11), and the hint wording that follows.
4. Country field: birth country or nationality (Nash).
5. Season-opener currency: 13 of 40 sampled active players have a different current team than the ledger, 5 have none listed, and 17 of 45 sampled honors counts are one or more selections low. Decide whether to refresh the ledger/honors snapshot before launch, soften the "latest data" wording, or accept it.
6. The Anthony Davis and Chris Paul ledger rows that conflict with Basketball-Reference for the 2025-26 season itself.

## 7. Requests and rate limits

- 156 page requests counted by the fetch wrapper (cap 160): 154 player-page requests (6 returned 404 for guessed ids, 2 returned a different player than intended, and about 35 were second fetches of an already-seen player to read the "Team:" header, which my first parser did not capture) and 2 search-page requests, plus 1 robots.txt request made before the counter started (157 total). 106 distinct players have evidence files.
- Delay: at least 5.5 seconds between requests, strictly sequential, one process, user agent ProximoHoopsDataCheck/1.0 (owner-approved manual spot check). robots.txt Crawl-delay 3 and its Disallow list respected (only /players/<letter>/<id>.html and /search/search.fcgi were requested).
- Rate-limit events: none. No 429, 403 or challenge page was seen.
- No page HTML was saved; only parsed facts (name, college, birthplace, relatives, award badges, season/team/league/award columns) are in the evidence JSON files.
