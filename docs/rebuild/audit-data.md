# Data Layer Audit (Proximo Hoops rebuild)

Auditor: data researcher / engineer / basketball-domain pass. Repo snapshot: branch claude/happy-pascal-kpphc9. All numbers computed by running Python against the repo files (no network). Scripts lived in the scratchpad, nothing in the repo was modified except this file.

## 0. Headline verdict

- The data layer is a large pile of derived JSON with real value (roster ledger, game-log-derived teammate graph, id-aliases, franchise lineage) wrapped around a weak, inconsistently-sourced athlete table.
- The athlete table has 2,960 rows but only ~450 are plausible answer-pool material. 1,311 players already present in the roster ledger (many 1970s/80s stars) are NOT in the athlete table, while ~230 athlete rows have no ledger presence (mostly obscure/non-NBA).
- Pre-1980 history is effectively absent: the ledger starts 1970-71, game logs start 1970-71, and the athlete table has 0 players with a 1960s start and only 12 with a pre-1970 start.
- Achievements exist for 613/2,960 (20.7%) and championship counts are wrong for many stars (Pippen 0, Cousy 0, Havlicek 0, Mikan 0, Gasol 0, Bosh 0 ...). Do not trust any `championships` / `achievements` value without re-sourcing.
- Draft, height, weight, birthdate, jersey, ABA seasons, All-Defensive/All-Rookie, scoring titles, salary: no structured fields at all.
- Provenance is mixed: NBA Stats API (unofficial), Basketball-Reference scraping (against SR bot/data-use terms), Wikipedia (prose + pageviews), OpenAI enrichment, manual entry. No licence file for any of it.

## 1. all-concepts.json (nba-contexto/public/data/concepts/all-concepts.json, 7.4 MB)

Counts: 3,099 concepts = 2,960 athlete, 30 team, 29 college, 28 city, 17 era, 15 color, 10 award, 10 position. Non-athletes have no `is_guessable`. All athletes: league "NBA", disambiguation_hint "(Player)" (zero information), `hint_profile.version`=1.

### 1.1 Field completeness (athletes, n=2,960)

| field | present | missing / unusable |
|---|---|---|
| id, display_name, aliases(key), canonical_document, search_weight | 2,960 | 0 (but 36 have empty alias list) |
| metadata.nba_player_id (string) | 2,955 | 5 (Boniface N'Dong, Cui Yongxi, Hamady N'Diaye, Jeenathan Williams, RJ Nembhard Jr.) |
| metadata.br_id / br_url | 620 (20.9%) | 2,340 |
| metadata.positions non-empty | 2,804 | 156 empty |
| metadata.teams non-empty | 2,935 | 25 empty |
| metadata.years_active | 2,960 | 59 are the string "Unknown" (+18 more unparseable e.g. "2016-present") |
| metadata.team_history | 2,743 | 217 empty |
| metadata.college | 2,919 key present | 880 "None (High School)", 309 "Unknown", 41 null => ~1,230 (41.6%) carry no college |
| metadata.nationality | 2,217 | 743 missing; 2,213 = "USA", 1 "United States", 1 Latvia, 1 Slovenia, 1 Serbia => the field is effectively a default, not data |
| metadata.achievements | 613 (20.7%) | 2,347 |
| metadata.current_stats | 420 | 2,540 (active players: 545, of which 408 have current_stats, 116 lack achievements) |
| metadata.games_played / seasons_played | 737 / 736 | ~2,224 |
| metadata.championships | 2,919 key | but 2,887 are 0; value is unreliable (see 6) |
| social/instagram_followers | 128 | ad hoc keys; 26 `ranking_bonus`, 8 usage_rate, etc. (schema drift) |
| structured draft / height / weight / birth / jersey | 0 | none exist (words appear only inside canonical_document prose: "draft" in 375 docs, "height" 42) |

hint_profile audit_flags across 2,960: missing_college 2,107; unresolved_college_fragment 1,799; unresolved_team_alias 260; missing_team 68; duplicate_team_alias 40; multi_college 18. So the project's own audit says college is unresolved for ~71% of rows.

### 1.2 Duplicates and identity

- Duplicate ids 0, duplicate display names 0, duplicate nba_player_id 0, duplicate br_id 0. Good.
- But id slugging is broken for non-ASCII names. 181 ids do not match `[a-z0-9-]` (134 non-ASCII names; others are "A.J.", apostrophes). Example: `nba-athlete-bogdan-bogdanovi` (truncated) vs `nba-athlete-bojan-bogdanović` (kept accent) vs `nba-athlete-luka-doncic` (stripped). Teammate-derivation report lists `nba-athlete-nikola-uri-i` (Đurišić). Shaq's id is `nba-athlete-shaquille-oneal` while display name is "Shaquille O'Neal"; Kristaps is `kristaps-porzi-is` (diacritics deleted). id-aliases.json (about 15 entries) papers over a few of these; there is no systematic rule.
- Identity inconsistency: Michael Jordan's id/nba id are fine, but 2 popularity rows exist for each of 5 players (accented and unaccented Wikipedia titles: Dončić 3.82M vs 15K, Jokić, Porziņģis, Butler 1.32M vs 46, Penny/Anfernee).
- Real identity key available: nba_player_id (99.8% coverage). Use it as primary key; slug as derived display key.

### 1.3 Invalid / suspicious values

- positions: 51 distinct strings. Two vocabularies mixed: enum style (SHOOTING_GUARD 450, SMALL_FORWARD 396, POWER_FORWARD 394, POINT_GUARD 354, CENTER 352) plus Title style (Guard 269, Forward 210, Center 128, Guard-Forward 40 ...), abbreviations (G 55, F 34, C 16, G-F, F-C), lowercase variants, and garbage: "Unknown" 271, "Assistant Coach", "Head Coach", "Player", "Various", "Quarterback" (Charlie Ward), "Sharpshooter", "reliable teammate", "Vice-Captain", "Assistant GM", "Analyst", "Standout athlete", "basketball player". Fourteen rows are coaches/execs, not players.
- teams: 82 distinct team strings. Garbage includes country names ("Mexico", "Belgium"), clubs ("Crvena zvezda", "LDLC ASVEL", "Botafogo", "Liga ACB", "Peja"), "Unknown", college names, and duplicates ("Celtics" vs "Boston Celtics" 8; "Lakers" 4; "Philadelphia 76Ers" 8 vs "76ers" 287; "Seattle Supersonics" 3 vs "SuperSonics" 104). Bill Russell and Bob Cousy have both "Celtics" and "Boston Celtics". Franchises appear under 3 spellings for NBA franchises across history (see 2.3).
- team_history uses `Washington Capitols`, `Minneapolis Lakers`, `St. Louis Hawks` which are not in `teams` (derived list is season-accurate, `teams` list is not). `teams` lists are not derived from the same logic as `team_history` for 2,000+ rows (field-ownership.json admits metadata.teams was 36.7% accurate vs ledger before a 2026-08-18 re-derivation).
- years_active: 77 unusable. After the 2026-08-17 derivation it matches the ledger exactly (0 of 2,715 joinable disagree by more than 1 year), but it is derived from a ledger that starts in 1970-71 and from a "season start year" convention. Result: every pre-1970-ledger star is truncated (see 6). Also stale: Luka Dončić "2018-2025" while his ledger runs to 2026. canonical_document often says "2023-2025" for Wembanyama while years_active says 2023-2026 (canonical_document is frozen).
- college field mixes colleges, high schools, and pro clubs: Kobe "Lower Merion HS (PA)", Dirk "DJK Wurzburg", Luka "Real Madrid", Giannis "Filathlitikos", Wembanyama "Metropolitans 92", Pau "FC Barcelona", Tony Parker "Paris Basket Racing", Dwight "SW Atlanta Christian Academy". The canonical_document then says "played college basketball at Real Madrid". Also 162 rows carry mascots ("Duke Blue Devils", "Arizona Wildcats") and 149 "University of X": 652 distinct college strings for what should be ~350 colleges.
- canonical_document: 575 rows contain the generic filler "is known for his skill and dedication to the game of basketball"; documents are template-built from the same drifting fields, so every error above propagates into embeddings (all-embeddings.json: 3,099 x 384-d all-MiniLM-L6-v2, freshness hash-checked).

### 1.4 is_guessable

- True 2,701 / False 259 (athletes only).
- Intended rule (scripts/normalize-is-guessable.mjs header): true iff years_active spans >= 2 seasons; missing/Unknown => false. Observed does not match: 324 single-year rows (e.g. "2022-2022") and 18 "Unknown/unparseable" rows are True, and 5 rows with a 2+ year span are False. In practice the flag is "has any data row", not "is a good answer".
- It is NOT a notability filter: 2,701 "guessable" athletes vs ~450 recognizable. The real answer-pool gate lives elsewhere (data/reports/answer-eligibility-report.json: 575 structurally complete candidates, 595 internally consistent, 97 schedule compatible, 59 in daily pool, 0 ground-truth-reviewed answers).

### 1.5 Aliases

- Count of aliases per athlete: 0 -> 36, 2 -> 2,169, 3 -> 696, 4 -> 50, 5 -> 9. Template: first name, last name, "F. Last". So ~2,865 rows have only mechanical aliases.
- Surname aliases are shared: 660 alias strings collide across players ("Williams" x52, "Johnson" x42, "Jones" x37, "Smith" x30, "Jr." x26). 1,743 surname-only aliases exist; they are not safe as unique lookup keys, so search must use ranking/disambiguation.
- Real nicknames exist for only 7 stars (Shaq/Diesel/Superman, LeBron/King James/LBJ, Dr. J, Greek Freak, Kareem/Lew Alcindor/Cap, Magic, Kobe, Jordan). Missing generic examples: "Penny" present, but no "MJ", "KD", "CP3", "Steph", "The Answer", "Big Fundamental".
- Non-ASCII: 134 display names, 118 have accented aliases. No ASCII-folded alias is stored; search relies on separate folding logic and id-aliases.json. No mojibake in display names (0 found), but ids show truncation damage.

## 2. player-season-team.json (nba-contexto/public/data/mappings, 4.8 MB, "roster ledger")

- Structure: {records[], fetched_at 2026-02-07, gap_repaired_at 2026-08-13, start_year 1970, end_year 2025, br_roster_appended_seasons ["2026-27"]}. Record: player_nba_id (int), player_name, team_id, season "YYYY-YY", jersey_number, position, player_age, team_name, team_abbr, season_start_year.
- 21,875 records, 4,042 distinct players, 30 team_ids, 57 seasons (1970-71 .. 2026-27). Season records: 217 (1970-71), 238 (1975-76), 316 (1981-82), 387 (1990-91), 419 (1995-96), 354 (1996-97 dip, suspicious drop), 467 (2002-03 spike), 413 (2005-06), 502 (2017-18), 534 (2024-25), 510 (2025-26), 455 (2026-27, BR roster append, partial).
- Nullness: jersey null 644, age null 457, position null 4. Positions are only G/F/C/G-F/F-C/C-F/F-G (no 5-position model).

### 2.1 Mid-season trades / stints

- Only 1 of 21,874 player-seasons has more than one team row. Dedupe (player, season, team) has 0 dupes. So a player is stored on exactly ONE team per season (roster snapshot at fetch time).
- Proof: Vince Carter 2004-05 shows only BKN (he opened with Toronto, 20 games), Harden 2020-21 shows only BKN (opened with HOU), Pau Gasol 2007-08 shows only LAL (opened MEM). docs/mid-season-trade-handling-audit.md confirms this and that team_history inherits the loss.
- Mitigation: the teammate graph was re-derived from game logs (112 cache files, 56 seasons) and does capture both stints (LeBron-Wade 2017-18 CLE appears in teammate file but not in ledger). So the teammate file is MORE accurate than the ledger it was built on.
- derived/player-season-stints.json (data/derived, 375 KB): only 731 athletes, 4,765 rows, 4 players with 2 stints in a season; stale (HL-16 notes a full rebuild would expand it to 2,729).

### 2.2 Season coverage and join rate

- Ledger starts 1970-71 (NBA/ABA merger era is 1976). No 1946-1970 data. Thus careers of Russell, Cousy, Mikan, Pettit etc are not ledger-derivable; 224-226 athletes are "preserved, not in ledger" (pre-1970 + obscure).
- Join to concepts by nba_player_id (string vs int mismatch, caveat in franchise-lineage.json): 2,731 of 2,955 athlete ids appear in the ledger (92.4%); 229 athletes (7.7%) have no ledger row; 1,311 ledger players (32% of 4,042) are not in the concepts file. Of those 1,311: 133 have >= 10 seasons, 435 have >= 5 seasons. They include Isiah Thomas (13), Bill Laimbeer, Dennis Johnson, Maurice Cheeks, Elvin Hayes, Bob Lanier, Artis Gilmore, Paul Westphal, Dan Issel, Bill Walton, Jo Jo White, Spencer Haywood, Nate Archibald, Calvin Murphy, Wes Unseld, Danny Ainge, Rolando Blackman, Larry Nance, Kiki Vandeweghe, Jack Sikma. These are free expansion candidates already in the repo.

### 2.3 Franchise naming consistency

- Ledger team_name is ALWAYS the modern franchise name (30 values): Sonics seasons read "Oklahoma City Thunder", Bullets seasons read "Washington Wizards", New Orleans id 1610612740 has only 390 records but Hornets 1988-2002 are filed under Charlotte Hornets (id ...766) per NBA convention, Nets pre-2012 read "Brooklyn Nets" (BKN), Vancouver "Memphis Grizzlies", Kings under "Sacramento Kings".
- Concepts layer mixes: team_history has 47 names (incl. Minneapolis Lakers, St. Louis Hawks, Washington Capitols) from the re-derivation using data/mappings/franchise-lineage.json; `teams` has 82 names with historical + modern + garbage.
- Counts in concepts `teams`: Seattle SuperSonics 104 + Oklahoma City Thunder 136; Washington Bullets 53 + Wizards 235; New Jersey Nets 159 + Brooklyn 147; Charlotte Bobcats 75 + Hornets 186; New Orleans Hornets 80 + Pelicans 123 + "New Orleans/Oklahoma City Hornets" 23; Vancouver Grizzlies 51; Kansas City Kings 6; San Diego Clippers 5; Buffalo Braves 2; Cincinnati Royals 1; Baltimore Bullets 1; New Orleans Jazz 1; San Diego Rockets 1. So lineage splits ARE represented for ~25 franchises, but via two inconsistent mechanisms. data/mappings/franchise-lineage.json is the best artifact: 30 franchises, name/city/first_season/last_season, hand-built (no web fetch). ABA-only franchises are deliberately excluded.
- ABA: no ABA team_ids, no ABA seasons anywhere. Erving's years_active is "1976-1986" (his 1971-76 ABA seasons absent); Moses Malone's ABA Utah Stars/Spirits history exists only in data/team-history-fixes.json (a 12-player hand-patch) and is not in all-concepts. Only 3 NBA rows mention "ABA" in team names. ABA stats/awards (Erving MVP x4 mixes 3 ABA + 1 NBA) are conflated.

## 3. Teammate / family relationships

### 3.1 Files

| file | players | directed edges | notes |
|---|---|---|---|
| nba-contexto/public/data/mappings/teammate-relationships.json (59.7 MB) | 2,960 | 208,620 (104,243 undirected pairs per report; 100,576 unique pairs by my count) | runtime file; byte-identical to data/teammate-relationships-derived.json |
| data/teammate-relationships-clean.json (23.6 MB) | 2,944 | 78,736 (39,368 undirected) | roster-only, older; 631 players with 0 teammates; 26,387 pairs not in runtime file |
| data/mappings/teammate-relationships.json (92 KB) | 59 | 216 | tiny hand-curated seed |
| nba-contexto/public/data/mappings/family-relationships.json (27 KB) | 132 keys | 160 directed (88 brothers, 72 father_son) | symmetric (0 asymmetric); all ids resolve |

### 3.2 Runtime teammate file: how derived

- By scripts/derive-teammates-from-ledger.ts (report: data/teammate-derivation-report.json, 2026-08-17): pairs where both players appear in the SAME GAME for the SAME team (NBA Stats LeagueGameLog, 112 cache files, 56 seasons 1970-71 onwards). Per edge: team, seasons (played-together), roster_seasons (co-membership, unscored), games_played_together (reg), games_played_together_playoffs, games_source "game-log-exact". 7,570 pairs "rostered but never played" were excluded. 16 pre-1970 players were preserved from hand-curation (134 edges flagged "curated-not-derived", games not exact).
- Structural checks: 0 keys missing from concepts, 3 targets not in concepts; 80 asymmetric directed edges (all from the K.C. Jones id-alias mismatch `k-c-jones` vs `k.-c.-jones`); gp mismatch between directions 0; games_played_together median 21, 10,088 edges with exactly 1 game, 43,020 with <= 5, 67,316 with <= 10, 24,316 with >= 82, 1,282 with >= 300. Median degree 57, max 304 (Jordan has 99).
- Inconsistency: 580 edges have games_played_together = 0 (rostered, never played; e.g. Aaron Jackson - 2017-18 Rockets) even though the report claims they were excluded.
- False-positive risk: a 1-game edge (10-day contract, one shared minute) is weighted like a 600-game partner; 28,990 edges have a single season and <= 3 games. Pure "same franchise same season" would be worse: the clean file (roster-only) wrongly includes Jordan-Pippen 1993-94 (Jordan retired), Curry-Klay 2019-20 to 2024-25 partly injured years, LeBron-Wade 2014-15 (LeBron had left Miami), Kareem-Magic 1989-90 (Kareem retired 1989). The derived runtime file correctly drops those (Jordan-Pippen 691 games across 1987-88..1997-98 minus 93-94; Curry-Klay 666 games, 2019-20/2020-21 correctly absent).
- Other risk: 1,750 edges link players whose years_active ranges do not overlap by more than 1 year (873 players affected, e.g. Sonny Weems 22). Mostly 10-day/injury edges and years_active inaccuracies for fringe players, but it means the era-overlap guard in similarity.ts fires incorrectly (docs say 491 of 736 sampled blocked pairs remain). Tested separately by 340 issues in data/issues/*.json (all type teammate_temporal_mismatch, severity HIGH, status OPEN, dated 2026-01-28).

### 3.3 Spot checks vs NBA knowledge

- Jordan-Pippen: Bulls 1987-88 to 1997-98 excluding 1993-94, 691 games (reg + playoffs counted?): correct seasons. PASS.
- Kobe-Shaq: present under id `shaquille-oneal`, Lakers 1996-97..2003-04, 461 reg games, 119 playoff. Seasons correct (Shaq arrived 1996, left 2004). PASS.
- LeBron-Wade: Heat 2010-11..2013-14 (239) correct; plus Cavaliers 2017-18 (46 games, Wade was a Cavalier Oct 2017-Feb 2018): PASS and shows the game-log method catching a trade. LeBron-Kyrie CLE 2014-15..2016-17 PASS (clean file wrongly adds 2017-18).
- Durant-Harden: OKC 2009-10..2011-12 (216) PASS; Brooklyn 2020-21/2021-22 (43 games) plausible.
- Vince Carter-McGrady: Raptors 1998-99, 1999-00 (128) PASS.
- Jordan-Kwame Brown 2001-02/2002-03 Wizards (119): PASS.
- Russell-Cousy 1956-57..1963-64 (479): correct, but this is curated, not derived.
- Wilt Chamberlain has only 2 teammate edges (Baylor, West) because the graph starts at 1970-71. Wilt's earlier teams (Philadelphia/San Francisco Warriors, 76ers) are missing; same for Oscar Robertson, Havlicek-era Celtics, etc. Median degree by career-start decade: 1940s 3, 1950s 7, 1970s 15, 1980s 79, 1990s 81, 2000s 72, 2010s 63, 2020s 35.
- Random role-player samples (12): all plausible (Ed Nealy/Tom Chambers Phoenix, Redd/Fizer Bucks 2004-05, Lin/J. Hamilton Rockets). Edges with low game counts (Noah Vonleh-Bol Bol 3 games, Aluma-Dehere 2 games) are technically real but trivial for a guessing game.
- 7 athletes have zero teammate edges: Boniface N'Dong, Corey Williams, Cui Yongxi, Glen Rice Jr., Hamady N'Diaye, Jeenathan Williams, RJ Nembhard Jr.
- Missing hand check: Michael Jordan-Patrick Ewing correctly absent (never teammates).

### 3.4 Family relationships

- 132 players, 160 directed edges; examples verified: Stephen-Seth-Dell Curry, Giannis with Thanasis/Kostas/Alex, Lonzo-LaMelo Ball, LeBron-Bronny, Aaron-Jrue-Justin Holiday, Adrian-AJ Griffin.
- Defects: relationship vocabulary is only brothers / father_son. Klay Thompson only lists half-brother Mychel (not father Mychal Thompson, who is not in the roster; Mychal is in the ledger). No sisters/uncles/cousins/twins (Lopez twins, Plumlee, Morris twins, Wagner brothers, Gasol brothers, Zeller trio, Antetokounmpo Giannis is there). Kobe-Joe Bryant, Dell/Seth are only partially covered. Coverage 4.5% of athletes; no source cited, plausibly AI/hand enriched.
- Derived how: likely hand + Wikipedia text; no script header names an authoritative source. Treat as "nice-to-have curated list", re-verify before shipping.

## 4. player-popularity.json (197 KB)

- Generated 2026-01-22; Wikipedia REST pageviews for calendar 2024 (20240101-20241231); scripts/fetch-wikipedia-popularity.ts. total_players claimed 625.
- 625 rows, all resolve to concept ids; 5 ids appear twice (accented + unaccented titles), so 620 unique players = 20.9% of 2,960 athletes. Tiers by ABSOLUTE views: S 4 (>=5.19M: LeBron 9.40M, Jordan 6.68M, Curry 5.49M, Kobe 5.19M), A 61, B 74, C 266, D 220 (D includes 3 zeros: Nae'Qwan Tomlin, Tristan Vukcevic, Ronald Holland II; and Isaac Jones 646, AJ Green 255). Tiers B/A/S sum 139.
- Bias: 2024 snapshot inflates news-cycle players: Bronny James (3.23M, #11), Zach Edey (2.93M, #13), Wembanyama 3.59M. Wikipedia views are also globally skewed (Dennis Rodman 2.09M outranks Jaylen Brown, Larry Bird 2.44M < Kevin Durant 3.35M). Share of top-100 by career start decade: 2010s 41, 2000s 18, 2020s 15, 1990s 10, 1980s 8, 1970s 7, 1950s 1 (none from 1960s). Median views by decade of debut: 1950s 790K, 1970s 332K, 1980s 689K, 1990s 631K, 2000s 536K, 2010s 239K, 2020s 89K, so stars of any era do get high counts, but within-era depth (role players) is not covered.
- Coverage vs awards: HOF 66/77 covered, All-Star >=1 154/169, All-Star >=5 91/96, MVP 34/34, champion 135/161, 75th team 59/62. Missing All-Stars >= 3: Sharman, Mikan, Pollard, Sam Jones, Slater Martin, Heinsohn, Mikkelsen, Millsap. So popularity covers essentially every awarded player already in the table; it covers 0 of the 2,290 players with neither awards nor popularity.
- Matching defects: Jimmy Butler: article "Jimmy_Butler" 1.32M and "Jimmy_Butler_III" 46 both emitted; default `search_weight` of 0.7 applies to the 2,340 uncovered rows, 0.6 to tier D, 0.8 B, 1.0 S/A (73), 1.5 (57), 2.0 (4: Curry, Jordan, Kobe, LeBron probably).
- Ranking-weights.json (v2): teammateBase 60, teammatePerSeason 6, eraOverlap caps 12/25/3, embeddingMultiplier 8, absolutePopularityMultiplier 0.5.

## 5. Availability matrix for requested attributes

| attribute | in repo? | where / quality |
|---|---|---|
| nba_player_id | yes, 99.8% | concepts metadata (string); ledger (int). Grade B+ |
| Basketball-Reference id | 620 rows (20.9%) | metadata.br_id/br_url; `scripts/br-player-urls.json`; reports/enriched/br-missing-enriched-*.json. Grade C |
| draft year/round/pick/class | NO (structured) | only in prose of ~375 canonical_documents; not extractable reliably. MISSING |
| college | partial | 1,730 meaningful, noisy (see 1.3). Grade D |
| nationality / birth country | NO | field is 2,213 "USA" defaults. MISSING |
| height / weight / birthdate / jersey | NO (jersey_number only in ledger, 21,231 of 21,875) | ledger has player_age per season (age 20% null) |
| position | partial | ledger G/F/C/G-F/F-C (reliable); concepts positions noisy. Grade C- |
| team seasons | ledger 1970-71 .. 2026-27 | single-team-per-season; modern franchise names. Grade B (1970+), absent before |
| games played together | yes (1970-71+) | runtime teammate file. Grade B+ |
| awards: champs/AS/MVP/FMVP/DPOY/ROY/All-NBA/HOF/75th | 613 players | data/mappings/achievements-manual.json (106 hand rows) + scraped; All-Defensive, All-Rookie, scoring/rebound/assist titles, DPOY exact, Olympic: MISSING. Champs wrong for many |
| current_stats | 420 | 2025-26 ppg/rpg/apg/mpg only |
| career stats / seasons stats | games_played only (737) | MISSING |
| popularity | 620 players | 2024 Wikipedia views |
| ABA | none | MISSING |
| coaches | 14 odd rows in athlete table; coach_relationships in Supabase schema (scripts/supabase) | not in public data |
| images/headshots | none in repo | public/images has only game art. Good for licensing |

data/derived has only player-season-stints.json; data/mappings has achievements-manual, athlete-lists (tiered names: legends/stars/role/depth), daily-player-pool (59), franchise-lineage, nickname-patterns, team-colors, top-100-achievements; data/reports has answer-eligibility-report (3.3 MB, hashes of inputs) and duplicate-team-doc-fix; data/issues is 340 identical-type teammate temporal-mismatch tickets (stale 2026-01-28); data/patches {failed,proposed}; data/schema/concept.schema.json (id pattern `^nba-[a-z]+-[a-z0-9-]+$` which 181 athlete ids violate); data/field-ownership.json (one-writer-per-field rules, good governance idea).

## 6. Basketball-domain sampling (49 players read, 40+ judged)

Rows examined: Mikan, Cousy, Sharman, Baylor, Robertson, Havlicek, Erving, Kareem, Bird, Malone, Olajuwon, Wilkins, Barkley, Rodman, Miller, Payton, Duncan, Iverson, Nash, Dirk, KG, Vince, Ray Allen, Bosh, Melo, Kawhi, Harden, KD, AD, Giannis, Luka, Tatum, Edwards, Wemby, Curry, Draymond, Gasol, Howard, Pippen, Ewing, Parker, Frazier, Barry, Maravich, English, King, Pierce, Jordan, Russell, Wilt, Magic, West, Kobe, Shaq.

Errors found (concrete):
- Career span truncated at 1970 for pre-1970 starters: Wilt 1970-1972 (actual 1959-1973), Jerry West 1970-1973 (1960-1974), Elgin Baylor 1970-1971 (1958-1972), Oscar Robertson 1970-1973 (1960-1974, Cincinnati Royals missing), Havlicek 1970-1977 (1962-1978), Walt Frazier 1970-1979, Rick Barry 1972-1979 (SF Warriors, Nets-ABA, 1965-1980), Willis Reed, Dave Bing, Kareem 1970-1988 (actually 1969-1989), Mikan 1948-1955.
- Wrong championships (hits in 18 of 49): Pippen 0 (6), Cousy 0 (6), Havlicek 0 (8), Mikan 0 (5), Sharman 0 (4), Walt Frazier 0 (2), Rick Barry 0 (1), Moses Malone 0 (1), Ray Allen 0 (2), Chris Bosh 0 (2), Pau Gasol 0 (2), Dwight Howard 0 (1), Gary Payton 0 (1), Tony Parker 4 OK, Rodman 5 OK, Duncan 5 OK, Kareem 6 OK, Jordan 6 OK, Magic 5 OK, Shaq 4 OK, Kobe 5 OK. Pattern: `championships`/`achievements` are scraped and zero-defaulted (2,887 of 2,960 athletes read 0 championships; real number of NBA champions in the table is clearly several hundred).
- Team lists: Wilt shows only Los Angeles Lakers (actual: Warriors x2, 76ers, Lakers) in metadata.teams; Jerry West fine (one team); Moses Malone lacks Utah/St. Louis ABA; Oscar lacks Royals; Bob Cousy has dup "Celtics"/"Boston Celtics"; Jordan fine; Kawhi fine; Giannis lists Miami Heat (post-2026 data, cannot verify from here).
- Positions: Magic Johnson "Forward-Guard" (point guard), Kobe "Forward-Guard" (shooting guard), Dwight Howard "Center-Forward" OK, Bosh "Forward" (PF/C), Duncan "Center-Forward" ok, Charlie Ward "Quarterback".
- College field wrong semantics (see 1.3) for Kobe, KG, Dirk, Luka, Giannis, Wemby, Gasol, Parker, Dwight.
- years_active stale: Luka "2018-2025" vs 2026 ledger; canonical docs "2023-2025" for Wembanyama.
- Achievements internally plausible for Jordan/LeBron-era stars, e.g. Jordan: AS 14, MVP 5, FMVP 6, DPOY 1, ROY true, All-NBA 1st 10 (correct). Russell MVP 5/AS 12 (correct).

Missing famous players (not in all-concepts): Isiah Thomas (there is Isaiah Thomas but not Isiah; his ledger id exists), Bill Walton, Elvin Hayes, Bob Pettit, Dolph Schayes, Nate Thurmond, Hal Greer, Lenny Wilkens, David Thompson, Paul Arizin, Neil Johnston, Nat "Sweetwater" Clifton, Earl Lloyd, Connie Hawkins, Spencer Haywood, Artis Gilmore, Dan Issel, Zelmo Beaty, Billy Cunningham, Jo Jo White, Gail Goodrich, Bob Lanier, Paul Westphal, Maurice Cheeks, Dennis Johnson, Bill Laimbeer. 30 of 117 checked famous names missing, i.e. ~25% of Hall-of-Fame calibre names, concentrated in 1950s-1980s. Present but with a spelling variant: Jimmy Butler III, Manu Ginobili (accent stripped), K. C. Jones, Penny Hardaway.

Era distribution of athletes (by start decade, from years_active): 1940s 4, 1950s 8, 1960s 0, 1970s 38, 1980s 205, 1990s 520, 2000s 685, 2010s 867, 2020s 556. That is 93% post-1990. The NBA had ~700 players per decade in the 1950s-60s, so the table covers roughly 0.1% of the 1950-69 era.

Recognizable pool estimate:
- Awards-based core (any All-Star, HOF, or champion with >= 8 seasons): 214.
- Popularity tiers S-C: 400; tiers S-B: 134.
- Union of the above: 453 players (15.3% of the table). Add ~100 recognizable role players (cult figures, Finals heroes): 550. Reasonable "answer pool" size: 450-600; "deep obscurity" (no award, no popularity, 2,290 players; 1,093 of them <= 3-season careers; 546 with >= 10 seasons) is the remaining 2,300+. The existing answer-eligibility pipeline yields 59 daily-pool entries and 0 human-reviewed.
- Recognizability needs: popularity tier + awards + a separate manually reviewed "notable" tag.
- Missing, but with data in repo: ~130 ledger players with >= 10 seasons not in the table, of whom perhaps 40 are recognizable.

## 7. Provenance and licensing

Sources actually used (from docs/, scripts/, headers):
1. NBA Stats API (stats.nba.com endpoints via nba_api: CommonTeamRoster for the ledger, LeagueGameLog for game appearances, 1,011 API calls recorded). Unofficial endpoint; NBA.com Terms of Use prohibit commercial use/redistribution of statistical data and scraping; MVP-DATA-CONTRACT.md calls it "same unofficial-API risk profile ... no new legal/ToS category" i.e. the team knows it is unofficial.
2. Basketball-Reference scraping (extract-br-missing-players.py, br-reconciliation.py, bbref_scraper.py, enrich-with-basketball-reference.py; 620 rows keep br_id/url). docs/basketball-reference-rate-limit-policy.md reproduces Sports Reference's own policy: <=20 req/min, bot jail 1 hour, and "most of our data comes from third parties who sell the data to us ... we can not provide the data available as a download". Sports Reference data-use terms prohibit bulk scraping and redistribution; this is the highest legal risk. The repo already evaluated NatStat (paid API) as an alternative (docs/natstat-vs-basketball-reference.md).
3. Wikipedia: prose in canonical_document (CC BY-SA 4.0 attribution/share-alike needed if text copied), and Wikimedia pageviews REST (CC0 data; API terms require a descriptive User-Agent). Low risk.
4. OpenAI-based enrichment (ai-enrich-data.py, ai-fix-wrong-docs.py, scripts/ai-agent with SERPER search). AI-generated facts have caused errors (e.g. ai-wrongdocs-issues.json at repo root); hard to attribute. Treat as untrusted.
5. Hand-entered/Claude-assisted: achievements-manual.json (106 players), franchise-lineage.json ("built by hand from established NBA/ABA franchise history; no live web fetch"), team-history-fixes.json (12 players), hl16-player-data-repairs.md.
6. Supabase mirror (concepts table, teammate_relationships, coach_relationships) is a derived copy; docs/data-source-of-truth-audit.md proposes JSON as source of truth.

Image usage: none in repo (no headshots, no team logos). Good: keep it that way. NBA player images (cdn.nba.com headshots) and team logos are trademarked/licensed; Wikimedia Commons photos need per-file licence handling. Team names/colors (team-colors.json) are factual but logos are not.

Terms-of-use summary: factual data (names, stats) generally not copyrightable in the US, but database-rights/contract/ToS claims are possible; commercial public product needs either a licensed feed (NatStat, SportsDataIO, Sportradar, Stats Perform) or restricting scope to facts you can re-derive from open sources (Wikidata CC0, Wikipedia CC BY-SA, Wikimedia pageviews CC0, Kaggle/CC licence datasets with clear terms). Recommend a licence ledger before launch.

## 8. Existing quality-control assets worth keeping

- data/field-ownership.json: one-writer-per-field rule, with frozen-baseline of violations. Keep the concept.
- id-aliases.json: ids that changed (15 entries). Keep as redirect table.
- data/known-overlaps.test.json: must_be_teammates / must_not_be_teammates golden tests. Keep and expand.
- scripts/audit-*.py/js, validate-*.js: useful as CI checks.
- data/taxonomy/*.md: alias strategy and embeddings best practices (good docs, but implementation is thin).
- hint_profile.audit_flags: nice machinery but fed by noisy fields.

## 9. WHAT TO PRESERVE / REBUILD / REMOVE / MISSING

PRESERVE (carry forward as raw inputs)
1. player-season-team.json ledger (1970-71..2025-26), after dropping the partial 2026-27 append; plus 1,311 players not yet in concepts.
2. Game-log-derived teammate pairs (the runtime teammate-relationships.json), but regenerated into a leaner shape (pair table, one row per pair/team, with minutes or games).
3. data/mappings/franchise-lineage.json (30 franchises, name by season).
4. id-aliases.json (as redirects) and known-overlaps.test.json (golden tests).
5. player-popularity.json (data, not tiers) as a pageviews signal, re-pulled for 3 years and for all ids.
6. family-relationships.json as a curated seed (re-verify).
7. field-ownership.json governance idea and answer-eligibility-report hashing idea.
8. data/mappings/achievements-manual.json (106 rows) as a verification seed only.

REBUILD
1. Athlete table keyed by nba_player_id (primary), with stable slug derived by a deterministic ASCII-fold function. Re-seed from the NBA player index (commonallplayers) plus the ledger rather than from the old concept list.
2. Awards: championships, All-Star, MVP, FMVP, DPOY, ROY, All-NBA, All-Defensive, All-Rookie, HOF, scoring titles, from a licensed or open source; verify against the hand list of ~150.
3. Team stints: from game logs (game-level team), not the roster snapshot; keep multiple stints per season.
4. Pre-1970 and ABA coverage (1946-1970 NBA/BAA; 1967-76 ABA) from a licensed or open dataset.
5. College/high-school/pro-club: split into `college_id`, `high_school`, `pre_nba_club`, resolve against a college dictionary.
6. Position: one controlled vocabulary (PG/SG/SF/PF/C + primary/secondary) with the ledger's G/F/C as fallback.
7. Aliases: ASCII-folded names, nicknames and common abbreviations, generated + reviewed for the ~600 answer-pool players only; no surname-only aliases for non-notable players.
8. Notability / answer-pool tag derived from a transparent score (awards + popularity + longevity + manual review), not `is_guessable`.
9. Canonical documents (if embeddings are kept): regenerate from validated structured fields; drop the "known for skill and dedication" filler.
10. Mid-season trade handling and team_history from stints.

REMOVE
1. `is_guessable` as a semantic flag (replace with `status` + `answer_eligible`).
2. Garbage rows: 14 coach/exec-role rows in the athlete set, "Quarterback", ~60 "Unknown years" rows with no ledger and no nba id, and rows whose teams are countries/clubs (non-NBA).
3. data/teammate-relationships-clean.json (roster-only, 26K false pairs) and data/mappings/teammate-relationships.json (59-player seed).
4. data/issues/*.json (340 stale same-type tickets), data/patches/failed, data/concepts/athletes/sample-athletes.backup-*.json, root-level ad hoc enrichment JSONs (ai-enrichment-changes.json, test-batch*.json, priority-*.json).
5. Instagram / ranking_bonus / viral_moments ad hoc keys (128 / 26 / 3 rows).
6. disambiguation_hint "(Player)" and the 29 placeholder college/city/color concepts unless the game truly uses them.
7. The 2026-27 ledger season (partial BR roster scrape).

MISSING (create or source)
- draft year / round / pick / draft class; height; weight; birthdate/birthplace; country; high school; jersey numbers by stint (ledger has it per season, partial).
- ABA league, seasons 1946-1970 rosters, 1960s athletes (0 in table).
- Stats: career and per-season PPG/RPG/APG; awards by season (needed for "won MVP the same year").
- Multi-stint, trade dates, free-agency / contract data (if wanted).
- Coaches (GM/coach concepts), teammates pre-1970, birth country for international players.
- A reviewed "notable" label and per-player difficulty tier.
- A licence-clean source decision.

## 10. Recommended canonical schema

players (one row per person, keyed by nba_player_id)
```
player_id            text pk   -- nba_player_id as string; ABA/old-BAA players: "aba:<bref_id>" or "bref:<id>"
slug                 text unique   -- ascii-folded kebab, collision-suffixed
full_name            text
name_ascii           text      -- NFKD folded, for search
aliases              text[]    -- reviewed list: nicknames, spellings
birth_date           date null
birth_country        text null
height_cm, weight_kg int null
draft_year int null, draft_round int null, draft_pick int null, draft_team_id text null, undrafted bool
high_school          text null
college_id           text null  fk colleges
pre_nba_club         text null
primary_position     enum(PG,SG,SF,PF,C), secondary_position enum null
hof_year int null
bbref_id text null, wikipedia_title text null, wikidata_qid text null
notability_score numeric, notability_tier enum(S,A,B,C,D), answer_eligible bool, reviewed_by text null
first_season_year int, last_season_year int (derived), is_active bool (derived)
source_refs jsonb  -- per-field provenance {field: {source, fetched_at, license}}
```
player_stints (the missing correct grain)
```
player_id fk, franchise_id fk, team_season_name text, season_year int,
league enum(NBA,BAA,ABA), stint_index int, first_game_date date, last_game_date date, games int, source
unique(player_id, season_year, franchise_id, stint_index)
```
franchises + franchise_names (from franchise-lineage.json, add ABA franchises)
```
franchise_id, modern_name, abbr; franchise_names(franchise_id, name, city, first_season, last_season, league)
```
awards
```
player_id, award enum(MVP,FMVP,DPOY,ROY,6MOY,MIP,ALL_NBA_1/2/3,ALL_DEF_1/2,ALL_ROOKIE_1/2,ALL_STAR,CHAMP,HOF,SCORING_TITLE,...), season_year, team_id null, source
```
teammate_pairs (derived)
```
player_a < player_b, franchise_id, season_year, games_together_reg, games_together_playoffs, minutes_together null, source = 'game-log', derivation_version
```
relatives
```
player_a, player_b, relation enum(brother,half_brother,father,son,twin,cousin,uncle,nephew), source, verified bool
```
popularity
```
player_id, year int, wikipedia_title, annual_pageviews, fetched_at
```
Derive everything from raw inputs by deterministic scripts and publish a content hash per build; keep field-ownership.json semantics.

## 11. Raw inputs usable in a reproducible rebuild (with quality grade)

| file | what it gives | grade |
|---|---|---|
| nba-contexto/public/data/mappings/player-season-team.json | 21,875 roster rows 1970-71..2025-26 (+partial 2026-27), ids, ages, jerseys | B (single-team-per-season; drop 2026-27) |
| NBA game-log caches (112 files referenced by teammate-derivation-report; location: scripts cache dir, not committed; verify) | game-level co-appearance 1970-71+ | A- if recoverable |
| nba-contexto/public/data/mappings/teammate-relationships.json | derived pairs, validation target | B+ (derived; use as test oracle) |
| data/mappings/franchise-lineage.json | franchise name by season | A- |
| nba-contexto/public/data/mappings/id-aliases.json | id redirects | B |
| nba-contexto/public/data/mappings/player-popularity.json | 2024 pageviews, 620 players | C+ (single year; re-pull) |
| nba-contexto/public/data/mappings/family-relationships.json | 160 family edges | C+ (unsourced) |
| data/mappings/achievements-manual.json (+ concepts achievements, 613) | 106 hand-entered, 613 scraped award blobs | C- (champs wrong), use as test seed |
| nba-contexto/public/data/concepts/all-concepts.json | names, nba ids, br ids (620), college (noisy), positions (noisy) | C- for fields, B for nba_player_id + names |
| data/team-history-fixes.json | 12 hand fixes including ABA stops (Moses Malone) | B (small) |
| data/known-overlaps.test.json | golden teammate tests | A |
| data/mappings/athlete-lists.json | tiered name lists (legends/stars/role/depth) | C (seed for notability review) |
| data/mappings/daily-player-pool.json + top-100-achievements.json | existing pool selections | C (outputs, not inputs) |
| scripts/br-player-urls.json, reports/enriched/br-missing-enriched-*.json, reports/br-missing-players-full.json | BR URLs and scraped fields | C (licence risk, errors) |
| scripts/nba-rosters-current.json, scripts/roster-validation-report.json | current rosters snapshot | B- |
| data/concepts/{teams,colleges,positions,eras,awards,cities,colors}/*.json | taxonomy seeds (30 teams, 29 colleges...) | B for teams, C elsewhere |
| data/taxonomy/*.md, docs/sources/*.md, docs/franchise-lineage-audit.md | documented rules and sourcing | B |
| nba-contexto/public/data/embeddings/all-embeddings.json | 3,099 x 384-d vectors of noisy docs | D (regenerate) |
| data/teammate-relationships-clean.json, data/issues/, data/patches/ | superseded | F (do not use) |

## 12. Priority actions for the rebuild

1. Freeze nba_player_id as primary key; regenerate slugs ASCII-folded with a collision guard; keep id-aliases.json as the redirect table.
2. Pull full NBA player index + draft + bio (height/weight/birth/country/draft) from a licensed or officially permitted source; decide on source before building.
3. Re-source awards and championships from a clean source; verify with a 150-player golden list (all 75th anniversary team, all MVPs, all champions since 1970).
4. Rebuild stints from game logs; extend back to 1946 and add ABA with an explicit league column.
5. Re-run popularity for the full universe for 2022-2025 and add log-scaled recency-neutral score.
6. Mark ~500 answer-pool players via transparent score + manual review; make everything else searchable but not answers.
7. Ship a licence ledger and avoid any NBA/BR images.
