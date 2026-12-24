# Measurement review, 24 December 2026

All 2,435 players have a figure. 2,151 have complete measurement pairs. Among the 284 estimates, 267 retain a recorded height. [Method, sources and licensing](README.md) and [70 left-handed shooters, each with a source](../tools/looks/hands.tsv).

## What the checks found

The query matched all 2,432 supplied NBA IDs, with no collisions across Wikidata items. Of 487 project profiles, Bob Pettit, Dolph Schayes and Paul Arizin have no NBA ID. Six others have no Wikidata mass. The comparison below uses the lower median of distinct best-rank values per dimension before filtering, once per player. The review checks every alternative.

- 27 profiles differed by more than 5 cm or 12 kg on at least one statement. The largest height gap was Jaren Jackson at 15.28 cm. The largest mass gap was Marco Belinelli at 63.21 kg. All project pairs were retained.
- No heights fell outside 160–235 cm. Three masses fell outside 60–160 kg. Earl Boykins at 57 and Belinelli at 163 have profiles. Juan Toscano-Anderson's 375 lb converts to 170.10 kg. His league listing is 95 kg. Keep his 198 cm and estimate weight.
- Eric Paschall's 148 kg at 201 cm conflicts with his league listing of 116 kg. Isaac Bonga has competing 165 lb and 100 kg values, neither close to the league's 82 kg. Both keep their Wikidata height and get a peer weight. Reject an unprofiled mass outside 18.5–34 kg/m² and review manually above 31. This ratio is a data check only.
- Jahidi White, Robert Traylor, Shaquille O'Neal and Zion Williamson have unusually high ratios with league listings within 3 kg of Wikidata. Keep their normal source priority. LaMelo Ball's low value is superseded by his profile. Manute Bol's slim profile is intentional under this policy.
- P.J. Tucker's 196 cm statement agrees with his NBA page, unlike the 212 cm alternative. Victor Wembanyama has both 95 kg and 238 lb. The latter is closer to his NBA listing of 107 kg, so select that statement. These checks never import replacement measurements from NBA pages.

## Remaining uncertainty

Eight fathers and sons share one body in the pack, although the project's own source file lists some of them separately: Gary Payton and II, Glenn Robinson and III, Jabari Smith and Jr., Jaren Jackson and Jr., John Lucas and III, Larry Nance and Jr., Ron Harper and Jr., Tim Hardaway and Jr. The source file has Larry Nance at 82 in / 205 lb and his son at 78 in / 245 lb, the pack gives both 78 in / 245 lb. For looks each of them now takes the line with his full name, or open data (`tools/looks/families.ts`, added by the lead). The pack itself is unchanged, that is the owner's call. Shawn Bradley's NBA page also favors the heavier Wikidata statement. Jordan keeps the pack's 198 lb despite the figure brief's 216 lb.

The 60-player review below prompted adding three-point contest wins to distinguish Bird and Nowitzki from other forwards and giving high-assist scoring forwards a route to a flying finish. Curry, Thompson and Miller shoot, Jordan and Carter fly, Bogues and Magic handle, and Bol and O'Neal both play above the rim despite very different builds. A single finish loses nuance. Irving shoots despite his handle, Jokić plays as a tower despite his passing and Williamson plays the post despite his vertical game. Players without averages rely more heavily on size and tags. Right is a fallback, so some left shots remain unidentified.

## Build counts

2435 players, 27522 bytes gzipped. 70 left shots.

- profile 480
- open 1671
- typical 284
- Both dimensions estimated 17

## Absolute differences against profiles

Measure | Pairs | Median | Maximum
--- | ---: | ---: | ---:
Height in cm | 484 | 0.34 | 15.28
Weight in kg | 478 | 0.41 | 63.21

## Review of all raw candidates

Each row links to its Wikidata item and an independent NBA check. Measurements are cm / kg. Δh and Δw give the largest absolute difference across **all** best-rank statements, including alternatives. Spread compares those alternatives with one another. Build flags mass divided by squared height in metres below 18.5 or above 31.

Player | Wikidata | Flag | Used | Source | Check
--- | --- | --- | --- | --- | ---
[Bobby Portis](https://www.wikidata.org/wiki/Q19667582) | 211.00 / 111.58 | Δh 5.26 | 205.74 / 113.40 | profile | [NBA](https://www.nba.com/stats/player/1626171/career)
[Domantas Sabonis](https://www.wikidata.org/wiki/Q5289916) | 208.00 / 95.00 | Δw 13.86 | 208.28 / 108.86 | profile | [NBA](https://www.nba.com/stats/player/1627734/career)
[Earl Boykins](https://www.wikidata.org/wiki/Q313473) | 165.00 / 57.00 | mass | 165.10 / 61.23 | profile | [NBA](https://www.nba.com/stats/player/1863/career)
[Eric Paschall](https://www.wikidata.org/wiki/Q51337300) | 201.00 / 148.00 | build | 201.00 / 102.20 | typical | [NBA](https://www.nba.com/stats/player/1629672/career)
[Franz Wagner](https://www.wikidata.org/wiki/Q53394086) | 200.00, 201.00, 203.00 / 80.00 | Δh 8.28, Δw 19.79 | 208.28 / 99.79 | profile | [NBA](https://www.nba.com/stats/player/1630532/career)
[Grayson Allen](https://www.wikidata.org/wiki/Q19864618) | 196.00 / 93.00 | Δh 5.50 | 190.50 / 89.81 | profile | [NBA](https://www.nba.com/stats/player/1628960/career)
[Isaac Bonga](https://www.wikidata.org/wiki/Q24686369) | 203.00 / 74.84, 100.00 | build, mass spread | 203.00 / 93.00 | typical | [NBA](https://www.nba.com/stats/player/1629067/career)
[Isaiah Hartenstein](https://www.wikidata.org/wiki/Q19286282) | 207.00, 210.00 / 100.00, 113.00 | Δh 6.36, Δw 13.40, mass spread | 213.36 / 113.40 | profile | [NBA](https://www.nba.com/stats/player/1628392/career)
[Jabari Smith](https://www.wikidata.org/wiki/Q974738) | 211.00 / 113.00 | Δw 13.21 | 210.82 / 99.79 | profile | [NBA](https://www.nba.com/stats/player/2074/career)
[Jahidi White](https://www.wikidata.org/wiki/Q1132738) | 206.00 / 132.00 | build | 206.00 / 132.00 | open | [NBA](https://www.nba.com/stats/player/1751/career)
[Jaren Jackson](https://www.wikidata.org/wiki/Q2273690) | 193.00 / 86.00 | Δh 15.28, Δw 23.77 | 208.28 / 109.77 | profile | [NBA](https://www.nba.com/stats/player/1114/career)
[John Lucas III](https://www.wikidata.org/wiki/Q2723793) | 180.00 / 75.00 | Δh 10.50 | 190.50 / 79.38 | profile | [NBA](https://www.nba.com/stats/player/101249/career)
[Jrue Holiday](https://www.wikidata.org/wiki/Q622213) | 193.00 / 82.00 | Δw 17.79 | 193.04 / 99.79 | profile | [NBA](https://www.nba.com/stats/player/201950/career)
[Juan Toscano-Anderson](https://www.wikidata.org/wiki/Q36777259) | 198.00 / 170.10 | mass, build | 198.00 / 101.10 | typical | [NBA](https://www.nba.com/stats/player/1629308/career)
[Kevin Love](https://www.wikidata.org/wiki/Q297221) | 203.00 / 118.00 | Δh 5.28 | 208.28 / 113.85 | profile | [NBA](https://www.nba.com/stats/player/201567/career)
[Klay Thompson](https://www.wikidata.org/wiki/Q29342) | 201.00 / 93.00 | Δh 5.42 | 195.58 / 90.72 | profile | [NBA](https://www.nba.com/stats/player/202691/career)
[Kyle Kuzma](https://www.wikidata.org/wiki/Q30063347) | 209.00 / 101.00 | Δh 5.80 | 203.20 / 100.24 | profile | [NBA](https://www.nba.com/stats/player/1628398/career)
[LaMelo Ball](https://www.wikidata.org/wiki/Q28741203) | 200.00 / 72.57 | build | 200.66 / 81.65 | profile | [NBA](https://www.nba.com/stats/player/1630163/career)
[Larry Nance](https://www.wikidata.org/wiki/Q1358452) | 208.00 / 93.00 | Δh 9.88, Δw 18.13 | 198.12 / 111.13 | profile | [NBA](https://www.nba.com/stats/player/77685/career)
[Larry Nance Jr.](https://www.wikidata.org/wiki/Q19605398) | 206.00 / 107.00 | Δh 7.88 | 198.12 / 111.13 | profile | [NBA](https://www.nba.com/stats/player/1626204/career)
[Manu Ginobili](https://www.wikidata.org/wiki/Q213132) | 187.00 / 93.00 | Δh 11.12 | 198.12 / 92.99 | profile | [NBA](https://www.nba.com/stats/player/1938/career)
[Marc Gasol](https://www.wikidata.org/wiki/Q275889) | 216.00 / 120.00 | Δh 5.18 | 210.82 / 115.67 | profile | [NBA](https://www.nba.com/stats/player/201188/career)
[Marco Belinelli](https://www.wikidata.org/wiki/Q443724) | 196.00 / 163.00 | Δw 63.21, mass, build | 195.58 / 99.79 | profile | [NBA](https://www.nba.com/stats/player/201158/career)
[Mark Jackson](https://www.wikidata.org/wiki/Q1342300) | 185.00 / 82.00 | Δh 5.50 | 190.50 / 87.09 | profile | [NBA](https://www.nba.com/stats/player/349/career)
[Moritz Wagner](https://www.wikidata.org/wiki/Q22999836) | 204.00, 211.00 / 88.00, 111.00 | Δh 6.82, Δw 23.13, height spread, mass spread | 210.82 / 111.13 | profile | [NBA](https://www.nba.com/stats/player/1629021/career)
[Nikola Jokić](https://www.wikidata.org/wiki/Q17281073) | 208.00 / 113.00 | Δw 15.82 | 210.82 / 128.82 | profile | [NBA](https://www.nba.com/stats/player/203999/career)
[Nikola Vučević](https://www.wikidata.org/wiki/Q659886) | 213.00 / 118.00 | Δh 7.26 | 205.74 / 120.20 | profile | [NBA](https://www.nba.com/stats/player/202696/career)
[P.J. Tucker](https://www.wikidata.org/wiki/Q1890505) | 196.00, 212.00 / 102.00 | height spread | 196.00 / 102.00 | open | [NBA](https://www.nba.com/stats/player/200782/career)
[RJ Barrett](https://www.wikidata.org/wiki/Q32786169) | 200.66 / 83.91 | Δw 13.15 | 198.12 / 97.07 | profile | [NBA](https://www.nba.com/stats/player/1629628/career)
[Robert Traylor](https://www.wikidata.org/wiki/Q1862004) | 204.00 / 130.00 | build | 204.00 / 130.00 | open | [NBA](https://www.nba.com/stats/player/1714/career)
[Rod Strickland](https://www.wikidata.org/wiki/Q1132676) | 185.00 / 80.00 | Δh 5.50 | 190.50 / 79.38 | profile | [NBA](https://www.nba.com/stats/player/393/career)
[Ron Harper Jr.](https://www.wikidata.org/wiki/Q100324395) | 193.00 / — | Δh 5.12 | 198.12 / 83.91 | profile | [NBA](https://www.nba.com/stats/player/1631199/career)
[Serge Ibaka](https://www.wikidata.org/wiki/Q313389) | 208.00, 210.00 / 106.60, 120.00 | Δw 13.41, mass spread | 210.82 / 106.59 | profile | [NBA](https://www.nba.com/stats/player/201586/career)
[Shaquille O'Neal](https://www.wikidata.org/wiki/Q169452) | 216.00 / 147.00 | build | 215.90 / 147.42 | profile | [NBA](https://www.nba.com/stats/player/406/career)
[Shawn Bradley](https://www.wikidata.org/wiki/Q57596) | 229.00 / 124.74 | Δw 18.14 | 228.60 / 106.59 | profile | [NBA](https://www.nba.com/stats/player/762/career)
[Tim Hardaway Jr.](https://www.wikidata.org/wiki/Q5256411) | 196.00 / 93.00 | Δh 13.12, Δw 13.62 | 182.88 / 79.38 | profile | [NBA](https://www.nba.com/stats/player/203501/career)
[Victor Wembanyama](https://www.wikidata.org/wiki/Q72941595) | 224.00 / 95.00, 107.95 | mass spread | 224.00 / 108.00 | open | [NBA](https://www.nba.com/stats/player/1641705/career)
[Zion Williamson](https://www.wikidata.org/wiki/Q29165842) | 198.00 / 129.00 | build | 198.00 / 129.00 | open | [NBA](https://www.nba.com/stats/player/1629627/career)

## Extremes

Sorted on unrounded values, breaking ties by player id. Each entry shows cm / kg.

Shortest | Tallest | Lightest | Heaviest
--- | --- | --- | ---
Muggsy Bogues 160.02 / 61.69 (profile) | Manute Bol 231.14 / 90.72 (profile) | Spud Webb 167.64 / 60.33 (profile) | Shaquille O'Neal 215.90 / 147.42 (profile)
Earl Boykins 165.10 / 61.23 (profile) | Gheorghe Mureșan 231.00 / 138.00 (open) | Earl Boykins 165.10 / 61.23 (profile) | Yao Ming 228.60 / 140.61 (profile)
Spud Webb 167.64 / 60.33 (profile) | Shawn Bradley 228.60 / 106.59 (profile) | Muggsy Bogues 160.02 / 61.69 (profile) | Gheorghe Mureșan 231.00 / 138.00 (open)
Greg Grant 170.00 / 63.50 (open) | Yao Ming 228.60 / 140.61 (profile) | Greg Grant 170.00 / 63.50 (open) | DeSagana Diop 213.00 / 136.00 (open)
Yuki Kawamura 172.70 / 72.10 (open) | Chuck Nevitt 226.00 / 99.00 (open) | Elliot Perry 183.00 / 68.00 (open) | Eddy Curry 213.00 / 134.00 (open)
Charlie Criss 173.00 / 75.00 (open) | Victor Wembanyama 224.00 / 108.00 (open) | Nate Archibald 185.42 / 68.04 (profile) | Boban Marjanović 222.00 / 132.00 (open)
Nate Robinson 175.00 / 82.00 (open) | Zach Edey 224.00 / 120.00 (typical) | Yuki Kawamura 172.70 / 72.10 (open) | Jahidi White 206.00 / 132.00 (open)
Calvin Murphy 175.26 / 74.84 (profile) | Mark Eaton 223.52 / 124.74 (profile) | AJ Johnson 196.00 / 72.60 (open) | Nikola Peković 211.00 / 132.00 (open)
Isaiah Thomas 175.26 / 83.91 (profile) | Ralph Sampson 223.52 / 103.42 (profile) | Billy McKinney 183.00 / 72.60 (open) | Al Jefferson 208.00 / 131.00 (open)
Avery Johnson 177.80 / 79.38 (profile) | Rik Smits 223.52 / 113.40 (profile) | Aaron Brooks 183.00 / 73.00 (open) | Dalibor Bagarić 216.00 / 131.00 (open)

## Style review

handler 324, shooter 81, slasher 672, flyer 598, stopper 53, post 382, tower 325.

Player | Style | Player | Style | Player | Style
--- | --- | --- | --- | --- | ---
Muggsy Bogues | handler | Allen Iverson | slasher | Michael Jordan | flyer
Kevin Durant | shooter | Shaquille O'Neal | tower | Yao Ming | tower
Manute Bol | tower | Victor Wembanyama | tower | Stephen Curry | shooter
Klay Thompson | shooter | Larry Bird | shooter | Magic Johnson | handler
Kobe Bryant | flyer | LeBron James | flyer | Bill Russell | tower
Wilt Chamberlain | tower | Kareem Abdul-Jabbar | tower | Hakeem Olajuwon | tower
David Robinson | tower | Patrick Ewing | tower | Tim Duncan | post
Dirk Nowitzki | shooter | Kevin Garnett | post | Charles Barkley | post
Karl Malone | post | John Stockton | handler | Steve Nash | handler
Chris Paul | handler | Jason Kidd | handler | Isiah Thomas | handler
Oscar Robertson | handler | Jerry West | slasher | Julius Erving | flyer
Dominique Wilkins | flyer | Vince Carter | flyer | Scottie Pippen | flyer
Dennis Rodman | stopper | Ben Wallace | stopper | Draymond Green | stopper
Ray Allen | shooter | Reggie Miller | shooter | Dwyane Wade | slasher
Manu Ginobili | slasher | James Harden | handler | Russell Westbrook | handler
Kyrie Irving | shooter | Damian Lillard | shooter | Ja Morant | handler
Giannis Antetokounmpo | flyer | Nikola Jokić | tower | Luka Dončić | handler
Joel Embiid | tower | Anthony Davis | post | Kawhi Leonard | flyer
Jayson Tatum | flyer | Anthony Edwards | slasher | Shai Gilgeous-Alexander | handler
Zion Williamson | post | Jalen Brunson | handler | Devin Booker | shooter
