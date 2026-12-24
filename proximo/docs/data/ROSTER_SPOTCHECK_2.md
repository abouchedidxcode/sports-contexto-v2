# Roster spot check 2: current teams for tier 1 and 2 active players

Access date: 2026-10-18. Source: basketball-reference.com player pages only (owner-approved; no other external site). Base SHA 04a6982571af9027cba3ceb7bd39c412505639ce on claude/proximo-phase3-connected7. Nothing under data/, pipeline/ (other than the new TSV), engine/, lib/, components/ or app/ was changed.

This is a sample at one point in time. Basketball-Reference's "Team:" line reflects the roster as of 2026-10-18; rosters can change again (trades, waivers, signings) before the Tuesday season opener. Re-check the moved list and any player of concern right before shipping. No team here was filled or overridden from memory.

## Scope

Pack players with active === true and tier 1 or 2 (418 had tier <= 2 including tier 0 placeholders; the brief restricts to tier 1 and 2, giving 14 + 26 = 40 new players after removing the 40 already checked in ROSTER_SPOTCHECK.md). All 40 were checked, so the request cap was not reached. Four of the earlier 40 (Nikola Vucevic, Jaren Jackson Jr., Buddy Hield, Seth Curry) are not tier 1 or 2 in the current pack and were not in this scope. The 40 earlier players were not refetched.

## Counts (40 players)

| Result | Count |
|---|---|
| same (BBR current team = ledger last franchise) | 35 |
| moved | 5 |
| none (no Team listed) | 0 |
| unverified (mismatch-id) | 0 |

Data file: `proximo/pipeline/editorial/verified-current-teams.batch2.tsv` (name|team|status|source|accessed, codes follow engine/franchises.ts: BBR PHO/BRK/CHO were translated to PHX/BKN/CHA).

## Moved players

| Player | Ledger last franchise (2025) | BBR current team | BBR most recent season row |
|---|---|---|---|
| Jaylen Brown | BOS | PHI (Philadelphia 76ers) | 2025-26 BOS |
| Ja Morant | MEM | POR (Portland Trail Blazers) | 2025-26 MEM |
| Julius Randle | MIN | BKN (Brooklyn Nets) | 2025-26 MIN |
| LaMelo Ball | CHA | MIN (Minnesota Timberwolves) | 2025-26 CHO |
| Tyler Herro | MIA | MIL (Milwaukee Bucks) | 2025-26 MIA |

## Notes on the other 35

- All 35 matched the ledger's last franchise. Players whose last BBR row is not 2025-26 and who have no 2025-26 row: Tyrese Haliburton (last row 2024-25, current team IND, matches).
- Zach LaVine: BBR 2025-26 row SAC, current SAC; Domantas Sabonis: SAC; DeAndre Jordan: 2025-26 row NOP, current NOP. All matched.
- Joel Embiid and Chet Holmgren: page name and birth date are correct, but BBR first season differs from the pack debut (Embiid BBR 2016-17 vs pack 2014, Holmgren BBR 2023-24 vs pack 2022; these are the draft-year versus first-game-season convention already noted in ROSTER_SPOTCHECK.md). Identity accepted, marked same. This debut difference is not a current-team issue.
- The most recent season row column in the first pass was parsed loosely; for the five moved players and the oddities (Sabonis, LaVine, Jordan, Haliburton, Bam Adebayo, Wiggins, Siakam) it was re-read from the per-game table. For the other players only the Team: header (the field the TSV records) should be relied on.

## Requests and rate limits

- Requests: 53 in total (1 robots.txt, 40 first-pass player pages, 12 targeted re-reads of per-game rows). Cap was 150.
- Delay: at least 6 seconds between requests, strictly sequential, descriptive User-Agent, curl via the sandbox proxy with TLS verification on. Only /players/<letter>/<id>.html pages and robots.txt were fetched.
- Rate-limit events: none (no 403/429/challenge). No page HTML was saved.

## Not checked

- Tier 0 active players (about 378, mostly role players and 2025 rookies) were out of scope. Tier 1 and 2 are fully covered between the two batches except the four earlier names above, which fall outside tier 1 and 2.
- Everything is as of 2026-10-18 only.
