# Launch readiness: Proximo Hoops "Connected 7"

QA run on branch `claude/proximo-phase3-connected7`, base SHA `435e14ce87195bf05b82ee89f4f9c6fcae09e307`, 2026-10-17. Independent QA: nothing in `app/`, `components/`, `lib/`, `engine/`, `pipeline/` or `data/` was changed. Evidence: `docs/launch-readiness/` (logs, JSON, screenshots, scripts). Everything below was produced by automated headless engine runs and by Chromium (Playwright). Neither proves what real players will do.

## Recommendation: GO-WITH-CONDITIONS

I found no defect that breaks play, leaks an answer, uses forbidden wording, or fails accessibility checks. Every automated gate is green (details below). The conditions are about things QA cannot see or decide:

1. **Production configuration must be verified on the deployed site before Tuesday.** The app fails closed without `PROXIMO_SECRET` (I confirmed `/api/gauntlet` returns HTTP 500 `server-error` when it is unset), so a missing secret means the site loads but cannot serve a puzzle. Confirm `PROXIMO_SECRET` (16+ chars) and `PROXIMO_EPOCH`. The code default epoch is 2026-10-19 (a Monday); if `PROXIMO_EPOCH` is not set to the intended launch date, "puzzle #1" is a day before the Tuesday opener. I could not see the production secret, epoch or schedule, so the real first week of chains is unverified (the audit below used the public dev secret and 5 throwaway secrets).
2. **Owner decision on data currency.** The roster ledger ends with 2025-26 and honors are "through 2024-25". The 2026 offseason (moves, retirements, rookies) is not in the data, yet cards print "present" and hints say "still active in our latest data". See Data items.
3. **Accept or fix the Medium findings** (B1 and B2 below). Neither blocks launch. B1 is a visible polish issue on the new final-screen picture; B2 is a mismatch with the spec and a variety problem in about 1 day in 5.

## Checks and results

| # | Check | Result |
|---|---|---|
| 1 | `npx tsc --noEmit` | pass (exit 0), also after adding my files |
| 2 | `npx vitest run` | baseline 175/175; with my new file 185/185 (12 files) |
| 3 | `npm run data:validate` (no --write) | structural high 0; 34 findings (8 high-review, 13 med, 13 low), identical to the committed report |
| 4 | `engine/eval/run.ts` | 114/114, holdout 29/29, skipped 0 |
| 5 | `engine/eval/scoring-sim.ts 100` | ran; see "Scoring simulation" |
| 6 | `next build` once, no server running | pass |
| 7 | Playwright desktop, existing suites (production build, retries 1) | 41 passed + 1 flaky (see B4) of 42 |
| 8 | Playwright mobile (Pixel 7), existing suites | 40 passed, 2 skipped by design (desktop-only screenshot tests), 0 failed |
| 9 | Final complete re-run after my edits, desktop | 55 passed, 0 failed (plus my later 429/offline test, passed alone) |
| 10 | Final complete re-run after my edits, mobile | 40 passed, 16 skipped (desktop-only specs), 0 failed |
| 11 | Chain audit, puzzle days 1-60, dev secret (425 link sentences, 292 teammate sentences) | no leak, no repeat inside 6 days (min gap 7), 281 distinct players, franchise cap, per-team link cap, qualifier bounds and band order all hold. 1 sentence that omits a shared team without saying "including" (B3) |
| 12 | Same audit, 5 other throwaway secrets x 60 days | 0 structural problems; 4 more sentences of the B3 type; 4 false alarms from my own parser on the "(1979)" name suffix |
| 13 | Text sweep: every hint level and card for all 2,435 guessable players, 5 random chains x 7 rounds x every guess chip, every strong teammate edge sentence both ways, 400k random pair sentences for the other kinds (131,765 strings) | 0 forbidden words, 0 undefined/null/NaN, 0 double spaces, 0 duplicate adjacent team names, 0 bad year formats, 0 All-Star exact counts, 0 single-selection All-Star statements, 0 answer-name leaks in anything the game renders. (Raw edge/pair enumerations do contain same-surname pairs such as Aaron/Justin Holiday; the generator never uses them and the chain audit confirms it.) Positive control: 245 players get "Named an All-Star multiple times.", 13 relatives get "a multiple-time All-Star", and Elden Campbell (editorial count 1) gets no All-Star line |
| 14 | Data change: 126,526 -> 132,088 edges (+5,562, none removed, no season count changed) | see "New edges" |
| 15 | Score slide (How to step 5 of 5) | equals `engine/scoring.ts`: bases 400..1,000, worked example 600 / 530 / 530, perfect chain 4,900, HALL OF FAME starts at 4,100, free hint after 5 guesses. A live round (player 3 found on guess 4) awarded the same 530 as the slide. All 4 viewports |
| 16 | Full chain, 4 viewports (1280x800, 390x844, 320x568 and landscape 844x390), real Chromium | all pass: title, 5 How-to steps, 7 rounds, final screen, Play another chain. Network picture has 7 nodes with surnames; link count in the picture caption equals the number in the share text; share text names no answer or surname |
| 17 | No horizontal scroll, every screen, 4 viewports | pass (0 findings) |
| 18 | Tap targets >= 44 px | all enabled controls pass except the chain-board node buttons (38-40 px wide, 44 tall); see B7 |
| 19 | axe wcag2a/wcag2aa on every screen (title, 5 How-to steps, menu, stats, round empty, guesses, suggestions, round clear, connection, review, final, random round) at 4 viewports | 0 violations |
| 20 | Keyboard-only: full 7-round chain, Tab order, Escape, dialog focus | pass; one focus-management gap (B6) |
| 21 | Reduced motion and static jersey | no infinite animations on the title under reduce, none during play (default motion) |
| 22 | 30 guesses in one round, reload, latest guess exactly once in history, then solve | pass; solve scored at the 25% floor |
| 23 | Pass flow, resume after reload at every phase (fresh round, mid-round with guess, cleared, passed, final results, random chain) | pass |
| 24 | 429 from `/api/guess` and a dropped connection (simulated by route interception) | calm copy, no forbidden word, guess list intact, play continues |
| 25 | How to dialog geometry at 320, 360, 390, 844x390 | pass except step 5 at 320 (B5, encoded as an expected failure) |

## Product findings, ranked

**B1 (Medium) Final-screen network labels.** `components/arcade/ChainNetwork.tsx` labels each node with the last space-separated word of the name. For 69 guessable players that is "Jr.", "II", "III" or "(1979)". In the answer pools 9 players are affected (Michael Porter Jr., Jaren Jackson Jr., Tim Hardaway Jr., Gary Payton II, Jabari Smith Jr., Larry Nance Jr., Otto Porter Jr., Gerald Henderson (1979), Mike Dunleavy (2002)); 5 of the 60 audited daily chains contain one. Separately, the picture's text renders at 6.7 px for names and 8.2 px for numbers at 390 px wide (5.2 and 6.4 px at 320 px) because the SVG scales down; at 1280 it is fine. The text list below carries the same information. Repro: finish any chain at 390x844 and look at the picture. Evidence: `shots/launch-390x844-final.png`, `shots/launch-320x568-final.png`, `ux-390x844.json`, `ux-320x568.json`.

**B2 (Medium, spec mismatch and variety) College is a primary link.** `docs/PHASE3_SPEC.md` item 3 says same-college is a secondary, chord-only link and primary links are teammates (3+ seasons) and family. Shipped code gives college strength 62 and `STRONG_LINK` is 60 (`engine/connections.ts` lines 25 and 63), so college starts rounds. In 360 sampled round links per secret about 22-28% are college, 0 are family, 0 other kinds. 10-20% of days (dev secret: 12 of 60) have 3 or more consecutive "Went to X" rounds, 3-7 of 60 have 4 or more, and the longest run is 6 in a row (day 9: Duke, six rounds; day 5: Kentucky four rounds; day 25: Arizona). This repeats the same clue and is the kind of "cluster" the playtests already called stale. Repro: `npx tsx docs/launch-readiness/scripts/kinds.ts`. Evidence: `link-kinds.json`, the table below. Decide: update the spec, or cap consecutive same-school links.

**B3 (Low-Medium) A teammate sentence can omit a team and still claim to be complete.** The sentence prints the two longest shared teams, but "exact" is judged on the total. Example (day 18, dev secret): "Shared a roster with Russell Westbrook (Thunder 2009-12 and Rockets 2019-20)" for James Harden; the ledger and the table agree on 5 shared seasons, the fifth being Clippers 2023-24, which is not printed and not hedged with "including". Other cases: Brad Miller/Peace, Ceballos/A.C. Green. Scale: 50 of 11,639 strong teammate sentences (0.43%). Printed years are true; it is incomplete. Cause: `sharedTeams` in `engine/connections.ts` (`slice(0, 2)` vs `exact = counted === tableSeasons`). Both Westbrook and Harden were active in 2025-26 by the ledger, so no claim here is about a transaction. Pinned as a known-defect test in `tests/launch-readiness.test.ts` (it flips when fixed).

**B4 (Low) Autocomplete list can vanish after a refocus plus fast fill.** `components/SearchBox.tsx` closes the list 120 ms after any blur and never cancels that timer. A fill landing inside that window leaves the list closed until the next keystroke. It caused 2 e2e flakes (the existing 390x844 axe test hung for 3 minutes once; my 1280 walk once). Humans type one character at a time and recover, so real exposure is low (fast paste, autofill, voice input are the risk). I changed `pick()` in `e2e/lineup-helpers.ts` to wait 160 ms so the suite is stable; that hides the race in tests, not in the product.

**B5 (Low) How to step 5 at 320 px.** The "Start playing" button is 113 px wide and overflows the dialog by about 5 px, so its right edge is clipped (`shots/launch-320x568-howto-step5.png`). It stays tappable. Encoded as an expected failure in `e2e/launch-behaviour.spec.ts`.

**B6 (Low, accessibility) Focus drops to the page body on the final screen** after "See your chain" (round-clear screens correctly focus the player heading). `keyboard-notes.json`.

**B7 (Low) Chain-board node buttons are 38-40 px wide** (44 tall), under the 44 px guideline; they pass WCAG 2.2 AA's 24 px minimum.

**B8 (Low) Disambiguated names in sentences** read oddly: "Shared a roster with Gerald Henderson (1979) (Celtics 1981-84)" and "Went to Duke, like Mike Dunleavy (2002)". Mike Dunleavy (2002) is the player fans call Mike Dunleavy Jr.

**B9 (Info) Difficulty proxy is not monotone.** Median fame rank by band is [40, 119, 316, 234, 295, 497, 601]: round 4's band is more famous than round 3's. It is a proxy, not a measurement.

**B10 (Info) Production rate limits were never exercised by e2e** (the config multiplies them by 50). Per IP and per server instance: guess 90/min, hint 40, carry 60, reveal 40, new chain 40. Players behind one address (school, office, stadium Wi-Fi, carrier NAT) share a bucket. The UI handles a 429 calmly (checked).

Roadmap and spec mismatches: B2 above; everything else I checked in `PHASE3_SPEC.md` and D23-D40 matches shipped behaviour (6-day sit-out with a measured minimum gap of 7, franchise cap 2, link-per-team cap 2, qualifier bounds 4/8/14/18 and max 80, All-Star wording, Royals before 1972, canonical colleges, ledger fallback).

## Scoring simulation (100 runs per persona, bots that do not read the chain clue)
Medians: expert 2,940, avid 3,040, hint spammer 2,120, brute-force spammer 1,240 (96% ROOKIE), casual 310 (solves 56% of player 1 and under 10% of the late players), passer 0. Spammer beats casual 99% of runs (a documented baseline in `tests/scoring-sim.test.ts`), never beats expert. Bots take 9-15 guesses a round, playtest humans 1-3, so the simulation does not predict real scores or grades.

## New edges (data pack rebuild)
Edges 126,526 -> 132,088: 5,562 created, 0 removed, 0 season counts changed. Of the new edges: 3,537 have two guessable players; 5,358 share exactly one ledger team-season, 70 two, 8 three or more, 126 none (the pack fills a ledger hole for one player); 98% are one-season pairs; only 9 reach 3+ seasons and so can start a round. A 30-edge random sample (seed fixed in `scripts/new-edges.ts`):

- Matt Barnes / Vonteego Cummings: 1 season(s) in pack; ledger shared: 2002 CLE
- Cedric Lewis / Chris Webber: 1 season(s) in pack; ledger shared: 1995 WAS
- Axel Toupane / Wilson Chandler: 1 season(s) in pack; ledger shared: 2015 DEN
- Charles Bassey / DeAndre Jordan: 1 season(s) in pack; ledger shared: 2021 PHI
- Dion Waiters / Rajon Rondo: 1 season(s) in pack; ledger shared: 2019 LAL
- Kyle O'Quinn / Ryan Broekhoff: 1 season(s) in pack; ledger shared: 2019 PHI
- Didi Louzada / Steven Adams: 1 season(s) in pack; ledger shared: 2020 NOP
- Corey Brewer / Shelden Williams: 1 season(s) in pack; ledger shared: 2008 MIN
- Curtis Borchardt / Karl Malone: 1 season(s) in pack; ledger shared: 2002 UTA
- Obinna Ekezie / Olumide Oyedeji: 1 season(s) in pack; ledger shared: 2002 ORL
- Greg Minor / Steve Hamer: 1 season(s) in pack; ledger shared: none (pack gap-fill)
- David Stockton / Thabo Sefolosha: 1 season(s) in pack; ledger shared: 2017 UTA
- Ike Diogu / Sean Marks: 1 season(s) in pack; ledger shared: 2009 NOP
- David Robinson / Mikki Moore: 1 season(s) in pack; ledger shared: 2002 SAS
- Duane Washington Jr. / RJ Barrett: 1 season(s) in pack; ledger shared: 2022 NYK
- Alfonzo McKinnie / Dylan Windler: 1 season(s) in pack; ledger shared: 2019 CLE
- Cole Anthony / Ja Morant: 1 season(s) in pack; ledger shared: 2024 MEM
- Derrick Williams / Tony Wroten: 1 season(s) in pack; ledger shared: 2015 NYK
- Royce White / Terrence Jones: 1 season(s) in pack; ledger shared: 2012 HOU
- Omar Cook / Travis Outlaw: 1 season(s) in pack; ledger shared: 2003 POR
- Bilal Coulibaly / D'Angelo Russell: 1 season(s) in pack; ledger shared: 2025 WAS
- Kendrick Nunn / Victor Oladipo: 1 season(s) in pack; ledger shared: 2020 MIA
- Chandler Hutchison / Max Strus: 1 season(s) in pack; ledger shared: 2019 CHI
- Mario Elie / Steve Johnson: 1 season(s) in pack; ledger shared: 1990 GSW
- John Wall / Ty Lawson: 1 season(s) in pack; ledger shared: 2017 WAS
- Darius Miles / Matt Barnes: 1 season(s) in pack; ledger shared: 2002 CLE
- Justin Holiday / Kwame Brown: 1 season(s) in pack; ledger shared: 2012 PHI
- De'Anthony Melton / Keon Johnson: 1 season(s) in pack; ledger shared: 2024 BKN
- Doug Christie / Ronnie Grandison: 1 season(s) in pack; ledger shared: 1994 NYK
- Earl Barron / Jonathan Bender: 1 season(s) in pack; ledger shared: 2009 NYK

Every sampled pair shares a ledger team-season except Greg Minor/Steve Hamer (Celtics 1996, Minor's 1996 row is a ledger hole the pack fills; both were Celtics that season by my reading of the ledger, not independently verified). I cannot tell from the data whether the legacy table omitted pairs on purpose (for example a player waived or never active in a game), so for one-season bench pairs "shared a roster" is supported by the ledger but "played together" is not claimed anywhere. The 9 strong new edges (Vaught with Grant/Manning/Spencer/Norman/Woods/Harper on the Clippers 1990-95; Sura/Alston; Austin/Malone; Mike Harris/Yao, one ledger gap in 2008) all look right. For players active since 2023 (Cole Anthony/Ja Morant, Memphis 2024; Coulibaly/D'Angelo Russell, Washington 2025; Melton/Keon Johnson, Brooklyn 2024) the ledger supports the pair, and I did not and cannot confirm it from memory; this may reflect a transaction after my training cutoff, confirm.

## Data items needing owner decision
- **Currency.** 510 active-player records may be stale (246 carry a risk flag); ledger ends 2025-26; 162 active players' honors are "through 2024-25". Decide whether to ship "present" and "still active" text as is, or after a manual refresh of the top names.
- **Exact MVP and championship counts** still appear in hints ("Won the NBA MVP award 4 times", "Won 3 NBA championships as a player") although D37 treated the same editorial source as too uncertain for All-Star counts. Confirm that is intended.
- **Ledger holes.** Link sentences that rest on a pack-filled hole (not on a ledger row): Hardaway/Grant Magic 1997, Lue/Fox Lakers 1999, Walker/Anderson Celtics 2000, Olajuwon/Barkley Rockets 1999, Brandon/Nesterovic Timberwolves 2001, Wallace/Howard Bullets 1998, Tim Hardaway/Sprewell Warriors 1993. They match the teammate table and, as far as I can tell, the real seasons. Pre-1970 pairs (Russell/Havlicek, Chamberlain/West) cannot be checked against the ledger at all.
- **Names** with year suffixes (B8) and Jr./III names; the "Steven Smith" display name has the alias "Steve Smith".
- **Elden Campbell** All-Star count is unverifiable editorial data (now not stated).

## Could not verify
Production secret, epoch and the real daily schedule; the live deployment (build, env vars, hosting limits, caching, cold-start time, the real per-IP behaviour behind a CDN); Safari, iOS, Firefox and any real phone or tablet (Chromium emulation only: no real touch hardware, on-screen keyboards, notch/safe-area, text zoom or OS font scaling); screen readers (axe automated rules cover only part of WCAG); real keyboards on phones; real players (difficulty, fun, share-card appearance in messaging apps, share-sheet behaviour on real devices, clipboard permissions); any fact needing an external source (current rosters, 2026 transactions, honors after 2024-25, whether omitted legacy pairs were real teammates); sound output; behaviour over a real network (slow 3G, offline); load or abuse testing; analytics endpoint behaviour; the 6-day no-repeat rule beyond day 60 or with the production secret.

## Top 10 before Tuesday
1. Set and verify `PROXIMO_SECRET` and `PROXIMO_EPOCH` on the deployment; load the site, confirm `/api/gauntlet` is 200, and play today's chain once on the live URL.
2. Run `PROXIMO_SECRET=<prod> PROXIMO_EPOCH=<prod> npm run data:validate` locally (never `--write`) and read days 1-14 for the real schedule; spot-check each link sentence by eye.
3. Decide the data-currency question (stale actives, "present", honors through 2024-25), and have a human refresh at least the top 60 names.
4. Fix B1: surname label for Jr./II/III/(year) names and larger picture text on phones (or drop the labels below 400 px).
5. Decide B2: cap consecutive same-school links, or update the spec to say college is a primary link.
6. Fix B3: treat three or more shared teams as "including".
7. Test on one real iPhone (Safari) and one real Android phone: How to, a full chain, share sheet, keyboard behaviour, reload resume.
8. Check the share card in the apps you expect people to paste into.
9. Raise or review the per-IP rate limits for shared networks and confirm what the deployment does with the client address header.
10. Cancel the stale blur timer in `SearchBox` (B4), fix the 320 px How to button (B5) and final-screen focus (B6).

## Files added by this QA run
`e2e/launch-helpers.ts`, `e2e/launch-walk.spec.ts`, `e2e/launch-behaviour.spec.ts`, `tests/launch-readiness.test.ts`; `e2e/lineup-helpers.ts` edited twice (screenshots now go to `docs/launch-readiness/shots`, which previously overwrote tracked images in `docs/phase3/shots`; `pick()` waits 160 ms, see B4). Scripts in `docs/launch-readiness/scripts/`. Raw evidence: `log.md`, `*.log`, `chain-audit*.json`, `text-sweep.json`, `new-edges.json`, `link-kinds.json`, `ux-*.json`, `keyboard-notes.json`, `shots/`.

## Appendix: days 1-10, every round (dev secret, ledger rows behind each sentence)
Ledger rows read "TEAM season: player position,age". "including" sentences are hedged because the table has more seasons than the ledger shows.

| Day | R | Player | Link sentence | Ledger rows behind it |
|---|---|---|---|---|
| 1 | 1 | Draymond Green | (opener, no link) | |
| 1 | 2 | Kevin Durant | Shared a roster with Draymond Green (Warriors 2016–19) (teammates, with R1) | GSW 2016: Green F,27; Durant F,28 / GSW 2017: Green F,28; Durant F,29 / GSW 2018: Green F,29; Durant F,30 [ledger shared total 3, table seasons 3] |
| 1 | 3 | Derek Fisher | Shared a roster with Kevin Durant (Thunder 2011–14) (teammates, with R2) | OKC 2011: Durant F,23; Fisher G,37 / OKC 2012: Durant F,24; Fisher G,38 / OKC 2013: Durant F,25; Fisher G,39 [ledger shared total 3, table seasons 3] |
| 1 | 4 | Eddie Jones | Shared a roster with Derek Fisher (including Lakers 1996–98) (teammates, with R3) | LAL 1996: Fisher G,22; Jones G-F,25 / LAL 1997: Fisher G,23; Jones G-F,26 [ledger shared total 2, table seasons 3] |
| 1 | 5 | Udonis Haslem | Shared a roster with Eddie Jones (Heat 2003–05, 2006–07) (teammates, with R4) | MIA 2003: Jones G,32; Haslem F,24 / MIA 2004: Jones F-G,33; Haslem F,25 / MIA 2006: Jones G-F,35; Haslem F,27 [ledger shared total 3, table seasons 3] |
| 1 | 6 | Matt Bonner | Went to Florida, like Udonis Haslem (college, with R5) | college: Florida / Florida |
| 1 | 7 | Danny Green | Shared a roster with Matt Bonner (Spurs 2010–16) (teammates, with R6) | SAS 2010: Bonner F-C,31; Green G-F,24 / SAS 2011: Bonner F-C,32; Green G-F,25 / SAS 2012: Bonner F-C,33; Green G-F,26 / SAS 2013: Bonner F-C,34; Green G-F,27 / SAS 2014: Bonner C-F,35; Green G-F,28 / SAS 2015: Bonner C-F,36; Green G-F,29 [ledger shared total 6, table seasons 6] |
| 2 | 1 | Kareem Abdul-Jabbar | (opener, no link) | |
| 2 | 2 | Bob McAdoo | Shared a roster with Kareem Abdul-Jabbar (Lakers 1981–85) (teammates, with R1) | LAL 1981: Abdul-Jabbar C,35; McAdoo C,30 / LAL 1982: Abdul-Jabbar C,36; McAdoo C,31 / LAL 1983: Abdul-Jabbar C,37; McAdoo C,32 / LAL 1984: Abdul-Jabbar C,38; McAdoo C,33 [ledger shared total 4, table seasons 4] |
| 2 | 3 | James Worthy | Shared a roster with Bob McAdoo (Lakers 1982–85) (teammates, with R2) | LAL 1982: McAdoo C,31; Worthy F,22 / LAL 1983: McAdoo C,32; Worthy F,23 / LAL 1984: McAdoo C,33; Worthy F,24 [ledger shared total 3, table seasons 3] |
| 2 | 3 (chord) | James Worthy | Shared a roster with Kareem Abdul-Jabbar (Lakers 1982–89) (teammates, with R1) | LAL 1982: Abdul-Jabbar C,36; Worthy F,22 / LAL 1983: Abdul-Jabbar C,37; Worthy F,23 / LAL 1984: Abdul-Jabbar C,38; Worthy F,24 / LAL 1985: Abdul-Jabbar C,39; Worthy F,25 / LAL 1986: Abdul-Jabbar C,40; Worthy F,26 / LAL 1987: Abdul-Jabbar C,41; Worthy F,27 / LAL 1988: Abdul-Jabbar C,42; Worthy F,28 [ledger shared total 7, table seasons 7] |
| 2 | 4 | Walter Davis | Went to North Carolina, like James Worthy (college, with R3) | college: North Carolina / North Carolina |
| 2 | 4 (chord) | Walter Davis | Went to North Carolina, like Bob McAdoo (college, with R2) | college: North Carolina / North Carolina |
| 2 | 5 | Brad Daugherty | Went to North Carolina, like Walter Davis (college, with R4) | college: North Carolina / North Carolina |
| 2 | 5 (chord) | Brad Daugherty | Went to North Carolina, like Bob McAdoo (college, with R2) | college: North Carolina / North Carolina |
| 2 | 6 | Antawn Jamison | Went to North Carolina, like Brad Daugherty (college, with R5) | college: North Carolina / North Carolina |
| 2 | 7 | Anderson Varejao | Shared a roster with Antawn Jamison (Cavaliers 2009–12) (teammates, with R6) | CLE 2009: Jamison F,34; Varejao F-C,27 / CLE 2010: Jamison F,35; Varejao C,28 / CLE 2011: Jamison F,36; Varejao C,29 [ledger shared total 3, table seasons 3] |
| 3 | 1 | Michael Jordan | (opener, no link) | |
| 3 | 2 | Charles Oakley | Shared a roster with Michael Jordan (including Bulls 1985–88) (teammates, with R1) | CHI 1985: Jordan G,23; Oakley F-C,22 / CHI 1986: Jordan G,24; Oakley F-C,23 / CHI 1987: Jordan G,25; Oakley F-C,24 [ledger shared total 3, table seasons 4] |
| 3 | 3 | Kiki Vandeweghe | Shared a roster with Charles Oakley (Knicks 1988–92) (teammates, with R2) | NYK 1988: Oakley F-C,25; Vandeweghe F,30 / NYK 1989: Oakley F-C,26; Vandeweghe F,31 / NYK 1990: Oakley F-C,27; Vandeweghe F,32 / NYK 1991: Oakley F-C,28; Vandeweghe F,33 [ledger shared total 4, table seasons 4] |
| 3 | 4 | Jamaal Wilkes | Went to UCLA, like Kiki Vandeweghe (college, with R3) | college: UCLA / UCLA |
| 3 | 5 | Kurt Rambis | Shared a roster with Jamaal Wilkes (Lakers 1981–85) (teammates, with R4) | LAL 1981: Wilkes F,29; Rambis F,24 / LAL 1982: Wilkes F,30; Rambis F,25 / LAL 1983: Wilkes F,31; Rambis F,26 / LAL 1984: Wilkes F,32; Rambis F,27 [ledger shared total 4, table seasons 4] |
| 3 | 6 | Dan Majerle | Shared a roster with Kurt Rambis (Suns 1989–92) (teammates, with R5) | PHX 1989: Rambis F,32; Majerle G,24 / PHX 1990: Rambis F,33; Majerle G,25 / PHX 1991: Rambis F,34; Majerle G,26 [ledger shared total 3, table seasons 3] |
| 3 | 7 | Jeff Hornacek | Shared a roster with Dan Majerle (Suns 1988–92) (teammates, with R6) | PHX 1988: Majerle G,23; Hornacek G,26 / PHX 1989: Majerle G,24; Hornacek G,27 / PHX 1990: Majerle G,25; Hornacek G,28 / PHX 1991: Majerle G,26; Hornacek G,29 [ledger shared total 4, table seasons 4] |
| 3 | 7 (chord) | Jeff Hornacek | Shared a roster with Kurt Rambis (Suns 1989–92) (teammates, with R5) | PHX 1989: Rambis F,32; Hornacek G,27 / PHX 1990: Rambis F,33; Hornacek G,28 / PHX 1991: Rambis F,34; Hornacek G,29 [ledger shared total 3, table seasons 3] |
| 4 | 1 | Dikembe Mutombo | (opener, no link) | |
| 4 | 2 | Alonzo Mourning | Went to Georgetown, like Dikembe Mutombo (college, with R1) | college: Georgetown / Georgetown |
| 4 | 3 | Tim Hardaway | Shared a roster with Alonzo Mourning (Heat 1995–01) (teammates, with R2) | MIA 1995: Mourning C,26; Hardaway G,29 / MIA 1996: Mourning C,27; Hardaway G,30 / MIA 1997: Mourning C,28; Hardaway G,31 / MIA 1998: Mourning C,29; Hardaway G,32 / MIA 1999: Mourning C,30; Hardaway G,33 / MIA 2000: Mourning C,31; Hardaway G,34 [ledger shared total 6, table seasons 6] |
| 4 | 4 | Bruce Bowen | Shared a roster with Tim Hardaway (including Heat 1999–01) (teammates, with R3) | MIA 1999: Hardaway G,33; Bowen F,29 / MIA 2000: Hardaway G,34; Bowen F-G,30 [ledger shared total 2, table seasons 3] |
| 4 | 5 | Malik Rose | Shared a roster with Bruce Bowen (including Spurs 2001–04) (teammates, with R4) | SAS 2001: Bowen F-G,31; Rose F,27 / SAS 2002: Bowen G,32; Rose F,28 / SAS 2003: Bowen F-G,33; Rose F,29 [ledger shared total 3, table seasons 4] |
| 4 | 6 | Terry Porter | Shared a roster with Malik Rose (Spurs 1999–02) (teammates, with R5) | SAS 1999: Rose F,25; Porter G,37 / SAS 2000: Rose F,26; Porter G,38 / SAS 2001: Rose F,27; Porter G,39 [ledger shared total 3, table seasons 3] |
| 4 | 7 | Rod Strickland | Shared a roster with Terry Porter (Trail Blazers 1992–95) (teammates, with R6) | POR 1992: Porter G,30; Strickland G,26 / POR 1993: Porter G,31; Strickland G,27 / POR 1994: Porter G,32; Strickland G,28 [ledger shared total 3, table seasons 3] |
| 5 | 1 | Devin Booker | (opener, no link) | |
| 5 | 2 | Bam Adebayo | Went to Kentucky, like Devin Booker (college, with R1) | college: Kentucky / Kentucky |
| 5 | 3 | Rajon Rondo | Went to Kentucky, like Bam Adebayo (college, with R2) | college: Kentucky / Kentucky |
| 5 | 3 (chord) | Rajon Rondo | Went to Kentucky, like Devin Booker (college, with R1) | college: Kentucky / Kentucky |
| 5 | 4 | Jamal Mashburn | Went to Kentucky, like Rajon Rondo (college, with R3) | college: Kentucky / Kentucky |
| 5 | 5 | Tayshaun Prince | Went to Kentucky, like Jamal Mashburn (college, with R4) | college: Kentucky / Kentucky |
| 5 | 5 (chord) | Tayshaun Prince | Went to Kentucky, like Devin Booker (college, with R1) | college: Kentucky / Kentucky |
| 5 | 6 | Antonio McDyess | Shared a roster with Tayshaun Prince (Pistons 2004–09) (teammates, with R5) | DET 2004: Prince F,25; McDyess F,30 / DET 2005: Prince F,26; McDyess F,31 / DET 2006: Prince F,27; McDyess F,32 / DET 2007: Prince F,28; McDyess F,33 / DET 2008: Prince F,29; McDyess F-C,34 [ledger shared total 5, table seasons 5] |
| 5 | 7 | James Posey | Shared a roster with Antonio McDyess (including Nuggets 1999–01) (teammates, with R6) | DEN 1999: McDyess F,25; Posey F-G,23 / DEN 2000: McDyess F,26; Posey F-G,24 [ledger shared total 2, table seasons 3] |
| 6 | 1 | Joel Embiid | (opener, no link) | |
| 6 | 2 | Kyle Lowry | Shared a roster with Joel Embiid (76ers 2023–26) (teammates, with R1) | PHI 2023: Embiid C-F,30; Lowry G,38 / PHI 2024: Embiid C-F,31; Lowry G,39 / PHI 2025: Embiid C-F,31; Lowry G,39 [ledger shared total 3, table seasons 3] |
| 6 | 3 | DeMar DeRozan | Shared a roster with Kyle Lowry (Raptors 2012–18) (teammates, with R2) | TOR 2012: Lowry G,27; DeRozan G,23 / TOR 2013: Lowry G,28; DeRozan G,24 / TOR 2014: Lowry G,29; DeRozan G,25 / TOR 2015: Lowry G,30; DeRozan G,26 / TOR 2016: Lowry G,31; DeRozan G,27 / TOR 2017: Lowry G,32; DeRozan G,28 [ledger shared total 6, table seasons 6] |
| 6 | 4 | Patty Mills | Shared a roster with DeMar DeRozan (Spurs 2018–21) (teammates, with R3) | SAS 2018: DeRozan G,29; Mills G,30 / SAS 2019: DeRozan G-F,30; Mills G,31 / SAS 2020: DeRozan G-F,31; Mills G,32 [ledger shared total 3, table seasons 3] |
| 6 | 5 | Nicolas Batum | Shared a roster with Patty Mills (Trail Blazers 2009–11 and Clippers 2024–25) (teammates, with R4) | POR 2009: Mills G,21; Batum F,21 / POR 2010: Mills G,22; Batum F,22 / LAC 2024: Mills G,36; Batum G-F,36 [ledger shared total 3, table seasons 3] |
| 6 | 6 | Marcus Camby | Shared a roster with Nicolas Batum (including Trail Blazers 2009–11) (teammates, with R5) | POR 2009: Batum F,21; Camby F,36 / POR 2010: Batum F,22; Camby C,37 [ledger shared total 2, table seasons 3] |
| 6 | 7 | Eduardo Nájera | Shared a roster with Marcus Camby (Nuggets 2004–08) (teammates, with R6) | DEN 2004: Camby C-F,31; Nájera F,28 / DEN 2005: Camby C-F,32; Nájera F,29 / DEN 2006: Camby C-F,33; Nájera F,30 / DEN 2007: Camby C,34; Nájera F,31 [ledger shared total 4, table seasons 4] |
| 7 | 1 | Dwyane Wade | (opener, no link) | |
| 7 | 2 | LeBron James | Shared a roster with Dwyane Wade (including Heat 2010–14) (teammates, with R1) | MIA 2010: Wade G,29; James F,26 / MIA 2011: Wade G,30; James F,27 / MIA 2012: Wade G,31; James F,28 / MIA 2013: Wade G,32; James F,29 [ledger shared total 4, table seasons 5] |
| 7 | 3 | Kevin Love | Shared a roster with LeBron James (Cavaliers 2014–18) (teammates, with R2) | CLE 2014: James F,30; Love F,26 / CLE 2015: James F,31; Love F,27 / CLE 2016: James F,32; Love F,28 / CLE 2017: James F-G,33; Love C-F,29 [ledger shared total 4, table seasons 4] |
| 7 | 4 | Kyle Korver | Shared a roster with Kevin Love (including Cavaliers 2016–18) (teammates, with R3) | CLE 2016: Love F,28; Korver G,36 / CLE 2017: Love C-F,29; Korver G,37 [ledger shared total 2, table seasons 3] |
| 7 | 5 | Carlos Boozer | Shared a roster with Kyle Korver (Jazz 2007–10 and Bulls 2010–12) (teammates, with R4) | UTA 2007: Korver F-G,27; Boozer F,26 / UTA 2008: Korver G-F,28; Boozer F,27 / UTA 2009: Korver F-G,29; Boozer F,28 / CHI 2010: Korver G-F,30; Boozer F,29 / CHI 2011: Korver F-G,31; Boozer F,30 [ledger shared total 5, table seasons 5] |
| 7 | 6 | Elton Brand | Went to Duke, like Carlos Boozer (college, with R5) | college: Duke / Duke |
| 7 | 7 | Luol Deng | Went to Duke, like Elton Brand (college, with R6) | college: Duke / Duke |
| 8 | 1 | Dennis Rodman | (opener, no link) | |
| 8 | 2 | Scottie Pippen | Shared a roster with Dennis Rodman (Bulls 1995–98) (teammates, with R1) | CHI 1995: Rodman F,35; Pippen F,30 / CHI 1996: Rodman F,36; Pippen F-G,31 / CHI 1997: Rodman F,37; Pippen F-G,32 [ledger shared total 3, table seasons 3] |
| 8 | 3 | Rasheed Wallace | Shared a roster with Scottie Pippen (Trail Blazers 1999–03) (teammates, with R2) | POR 1999: Pippen F,34; Wallace F,25 / POR 2000: Pippen F,35; Wallace F-C,26 / POR 2001: Pippen F-G,36; Wallace F-C,27 / POR 2002: Pippen F-G,37; Wallace F-C,28 [ledger shared total 4, table seasons 4] |
| 8 | 4 | Zach Randolph | Shared a roster with Rasheed Wallace (including Trail Blazers 2001–03) (teammates, with R3) | POR 2001: Wallace F-C,27; Randolph F,20 / POR 2002: Wallace F-C,28; Randolph F,21 [ledger shared total 2, table seasons 3] |
| 8 | 5 | Steven Smith | Went to Michigan State, like Zach Randolph (college, with R4) | college: Michigan State / Michigan State |
| 8 | 6 | Brian Shaw | Shared a roster with Steven Smith (Heat 1991–94) (teammates, with R5) | MIA 1991: Smith G-F,23; Shaw G,26 / MIA 1992: Smith G-F,24; Shaw G,27 / MIA 1993: Smith G-F,25; Shaw G,28 [ledger shared total 3, table seasons 3] |
| 8 | 7 | Dennis Scott | Shared a roster with Brian Shaw (Magic 1994–97) (teammates, with R6) | ORL 1994: Shaw G,29; Scott F,26 / ORL 1995: Shaw G,30; Scott F-G,27 / ORL 1996: Shaw G,31; Scott F,28 [ledger shared total 3, table seasons 3] |
| 9 | 1 | Kyrie Irving | (opener, no link) | |
| 9 | 2 | JJ Redick | Went to Duke, like Kyrie Irving (college, with R1) | college: Duke / Duke |
| 9 | 3 | Seth Curry | Went to Duke, like JJ Redick (college, with R2) | college: Duke / Duke |
| 9 | 4 | RJ Barrett | Went to Duke, like Seth Curry (college, with R3) | college: Duke / Duke |
| 9 | 4 (chord) | RJ Barrett | Went to Duke, like Kyrie Irving (college, with R1) | college: Duke / Duke |
| 9 | 5 | Austin Rivers | Went to Duke, like RJ Barrett (college, with R4) | college: Duke / Duke |
| 9 | 5 (chord) | Austin Rivers | Went to Duke, like Kyrie Irving (college, with R1) | college: Duke / Duke |
| 9 | 6 | Mike Dunleavy (2002) | Went to Duke, like Austin Rivers (college, with R5) | college: Duke / Duke |
| 9 | 6 (chord) | Mike Dunleavy (2002) | Went to Duke, like Kyrie Irving (college, with R1) | college: Duke / Duke |
| 9 | 7 | Jabari Parker | Went to Duke, like Mike Dunleavy (2002) (college, with R6) | college: Duke / Duke |
| 9 | 7 (chord) | Jabari Parker | Went to Duke, like Kyrie Irving (college, with R1) | college: Duke / Duke |
| 10 | 1 | Jimmy Butler | (opener, no link) | |
| 10 | 2 | Joakim Noah | Shared a roster with Jimmy Butler (Bulls 2011–16) (teammates, with R1) | CHI 2011: Butler G-F,22; Noah C,27 / CHI 2012: Butler G-F,23; Noah C,28 / CHI 2013: Butler G-F,24; Noah C,29 / CHI 2014: Butler G-F,25; Noah C,30 / CHI 2015: Butler G-F,26; Noah C,31 [ledger shared total 5, table seasons 5] |
| 10 | 3 | Jason Williams | Went to Florida, like Joakim Noah (college, with R2) | college: Florida / Florida |
| 10 | 4 | Peja Stojakovic | Shared a roster with Jason Williams (Kings 1998–01) (teammates, with R3) | SAC 1998: Williams G,23; Stojakovic F,22 / SAC 1999: Williams G,24; Stojakovic F,23 / SAC 2000: Williams G,25; Stojakovic F,24 [ledger shared total 3, table seasons 3] |
| 10 | 5 | David West | Shared a roster with Peja Stojakovic (including Hornets 2006–10) (teammates, with R4) | NOP 2006: Stojakovic G-F,30; West F,26 / NOP 2007: Stojakovic F,31; West F,27 / NOP 2008: Stojakovic F,32; West F,28 / NOP 2009: Stojakovic F,33; West F,29 [ledger shared total 4, table seasons 5] |
| 10 | 6 | Chris Andersen | Shared a roster with David West (including Hornets 2004–05, 2007–08) (teammates, with R5) | NOP 2004: West F,24; Andersen F-C,26 / NOP 2007: West F,27; Andersen F-C,29 [ledger shared total 2, table seasons 3] |
| 10 | 7 | Mario Chalmers | Shared a roster with Chris Andersen (including Heat 2012–15) (teammates, with R6) | MIA 2012: Andersen F-C,34; Chalmers G,27 / MIA 2013: Andersen F-C,35; Chalmers G,28 / MIA 2014: Andersen F-C,36; Chalmers G,29 [ledger shared total 3, table seasons 4] |
