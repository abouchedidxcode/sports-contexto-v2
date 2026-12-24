# Roster spot check 3: Basketball-Reference current-team re-check and wider coverage

Access date: 2026-10-18 (Sunday, about 15:10 to 15:40 UTC). Source: basketball-reference.com player pages only (owner-approved; no other external site). Base SHA 207298d, branch claude/proximo-phase3-connected7. Output: `proximo/pipeline/editorial/verified-current-teams.batch3.tsv` (this file) and this note. Nothing else was changed.

**This is one snapshot in time. BBR changes as transactions happen (waivers, signings, trades before the 2026-10-20 opener). Re-run this check on Tuesday morning 2026-10-20 before relying on it.**

## Method

- Recorded per player: the page's `Team:` header (current team as BBR lists it today), the most recent season row team, and the page name and first season (identity check against the pack). No page HTML was saved.
- BBR codes mapped to franchise codes: PHO to PHX, BRK to BKN, CHO to CHA.
- Status: `moved` = BBR `Team:` differs from the ledger's last franchise (`stints[-1]` in pack.json); `same` = equal; `none` = page has no `Team:` line (team column is `-`); `mismatch-id` = guessed id resolved to another person or returned 404 (team not recorded, no row effect).
- Ids for step 2 were generated from the standard BBR pattern and then verified by page name plus first season; wrong guesses were retried with the next suffix (01 to 04) where the name differed.

## Counts

| | Rows |
|---|---|
| Rows in batch3 | 136 |
| same | 81 |
| moved | 40 |
| none (no Team: header) | 8 |
| mismatch-id | 7 |

Step 1 (re-check of all 53 players in batch1 and batch2, including every `same`): 53 players, 53 identity-confirmed. Step 2 (new active players not in any file or verification-evidence): 83 players, 76 confirmed, 7 mismatch-id.

## Changes vs the earlier files (batch1 / batch2)

**None.** All 53 re-checked players have the same current team and the same status as in verified-current-teams.tsv and verified-current-teams.batch2.tsv, including every `same` row. No corrected rows were needed, so batch3 does not override any earlier row with a different value (the 53 re-check rows repeat the earlier values for the audit trail; they are harmless duplicates).

Embiid and Holmgren: BBR first season differs from pack debut by the already-documented draft-year convention (see ROSTER_SPOTCHECK_2.md); identity accepted.

## New moves found (22, all new to the project)

BBR `Team:` differs from the ledger's last franchise. Each is `moved` in batch3.

Kevon Looney LAL (ledger NOP), Andre Drummond NYK (PHI), Kentavious Caldwell-Pope PHI (MEM), Dennis Schröder CHA (CLE), Zaccharie Risacher DAL (ATL), Rui Hachimura LAC (LAL), Naz Reid CHA (MIN), Deandre Ayton WAS (LAL), Grayson Allen CHA (PHX), Brandon Ingram LAC (TOR), Tobias Harris SAS (DET), Kelly Oubre Jr. IND (PHI), Luguentz Dort ATL (OKC), Bobby Portis MIA (MIL), Jerami Grant MEM (POR), Tyus Jones DEN (DAL), Collin Sexton LAL (CHI), Walker Kessler LAL (UTA), Mitchell Robinson BOS (NYK), Matisse Thybulle LAL (POR), Nic Claxton CHI (BKN), Bruce Brown NYK (DEN).

(That is 22 rows; the other 18 `moved` rows are the batch1/batch2 players re-confirmed unchanged.) These were not checked against memory; they come straight from BBR's `Team:` header on 2026-10-18 and should be re-confirmed Tuesday morning before they are treated as final. Per `nba-fact-verification.md`, no value here was filled or overridden from memory.

## Players with no Team: header (status `none`)

D'Angelo Russell (last row DAL 2026), Terry Rozier (last row MIA 2025), Kelly Olynyk (SAS 2026), Jonas Valancunas (DEN 2026), Dario Saric (SAC 2026), Joe Ingles (MIN 2026), Bismack Biyombo (SAS 2026), Jeff Green (HOU 2026). BBR shows no current team (likely unsigned or between teams at this moment). The build ignores `none`, so these keep the ledger team. These are the most likely to change before Tuesday. Caveat: I parsed the header with a pattern that requires a team link; I did not keep page HTML, so a page with an unusual header layout would also land here. Confirm manually if any of these matter.

Note on Dario Saric: BBR's first-season row (2015) is one year earlier than the pack debut (2016); name matches, accepted manually.

## Unresolved ids (status `mismatch-id`, not checked)

Jalen Green (greenja01 to 04 tried; resolved to other people), Jalen Johnson (johnsja01 to 04 tried), Tim Hardaway Jr. (hardati01 is the father; try hardati02), Gary Payton II (paytoga01 is the father; try paytoga02), Jabari Smith Jr. (smithja01 is the father; try another suffix), Larry Nance Jr. (nancela01 is the father; try nancela02), Clint Capela (capelcl01 returned 404; real id differs). All seven need an id found via the site search page, which was not used because the request cap was reached.

## Requests

- Page requests made: 150 of the 150 hard cap (1 initial format test for Paul George, 52 for the rest of step 1, 97 for step 2 including 13 retries for wrong-id guesses). Plus 1 robots.txt fetch (not a player page).
- Delay: about 7 seconds between requests (fixed 7 s sleep plus request time), strictly sequential.
- Rate-limit events: none. Every request returned HTTP 200 except one 404 (Capela). No 429, 403 or challenge; no waits or retries needed.
- User-agent: `ProximoHoopsDataCheck/1.0 (owner-approved manual spot check)`; only `/players/<letter>/<id>.html` pages were fetched.

## What remains unchecked

- 7 mismatch-id players above.
- Remaining active players in pack.json not covered by batch1/2/3 or verification-evidence: about 340 (all of tier 0 below the cutoff and the remaining tier 3 and tier 2 names). Step 2 ordering was tier 3 first, then stature, then pageview score. Note that "stature" is a composite of honors and is 12 or lower for everyone left, so ordering within it is weak.
- The 106 players in verification-evidence were excluded by instruction and were not re-checked here (they were checked 2026-10-17; any of them could have moved since).
- Inactive and retired players were not in scope.

## Reminder

One snapshot, taken Sunday 2026-10-18. Re-run on Tuesday morning 2026-10-20 (opener day), prioritizing the 8 `none` players, the 22 new moves, and any roster cuts at the regular-season deadline.
