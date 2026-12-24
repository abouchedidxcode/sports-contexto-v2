# Phase 3 playtest summary

All testers are AI subagents driving real Chromium against single-file preview builds. They simulate personas; their scores are hypotheses and do not prove real-world retention. Full reports: `/docs/phase3/playtests/` at the repository root.

## Round 1 (build before the fix batch)
| Tester | Avg | Weakest criteria |
|---|---|---|
| First-time fan | 3.5 | Feedback, Progression, Difficulty, Discovery, Replay (3) |
| NBA superfan | 3.3 | Progression 2, Difficulty 2 |
| Product critic | 2.9 | Progression 2, Difficulty 2, Replay 2 |
| Mobile UX | Mobile 3, Visual 3 | 320px overflow, how-to step 3, menu overlap, Continue below the fold |

## Round 2 (after fixes)
| Tester | Avg | Notes |
|---|---|---|
| First-time fan | 3.6 | no criterion below 3; same-team clusters still stall; FITS unexplained |
| NBA superfan | 3.56 | 11 of 18 rounds were 1-2 guesses; rounds 6-7 median 3; all 18 checked links matched the ledger |
| Product critic | 3.2 | Difficulty 2; recommends a draft PR, not release-ready |

Gates: language PASS and cold start PASS for every tester in both rounds; no answer leaks seen; no duplicate history rows; jersey static in gameplay. A mobile re-test was not repeated in round 2.

## Changes made between rounds
Mobile overflow fixed (board fits 320px), How to play wrapping and sticky navigation, sticky Continue, era-aware franchise-only chips, gated chords, per-round clue sizing, FITS badge, solved players disabled in search, neutral difficulty names, team-link cap, final network picture with surnames, link count in the share text, no contradictory contrast chip, deduped team lists.

## Not reaching the 4.0 target
Average across testers is about 3.4. Difficulty is the weakest: chips reveal rookie class and team lists, so strong fans still solve late rounds quickly. Candidates: gate rookie-class chips on late rounds, intersect two links by default for rounds 6-7, recalibrate grades with a link-aware simulation.

## Open data notes
- Elden Campbell "1 All-Star" is an editorial row (`players-expansion.tsv`); unverified. Honors no longer show on reveal cards; hint text may still use it.
- Testers flagged a Hardaway/Richardson "never overlapped" and Dirk/Nash/Ceballos Mavericks windows from memory; confirm against the roster ledger before treating either as a defect.
- Roster years come from the ledger and may undercount mid-season trades; link text says "including" when that is possible.
