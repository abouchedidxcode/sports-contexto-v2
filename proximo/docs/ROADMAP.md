# Roadmap
Status key: [done] [next] [later]

## Done in this rebuild
[done] Audits (data, engine, UX, domain) · canonical pipeline · v3 similarity engine and evaluation suites · daily and practice modes · hints · share · stats · accessibility pass · tests · reviews.

## Done in Phase 3
- Connected 7 mode, carryover clues, chain board and review, How to play, final network, Playwright coverage. Open: late-round difficulty calibration, link-aware scoring simulation, grade recalibration, owner review of editorial data.

## Done in Phase 2
[done] Seven-player Lineup (daily + practice, resume anywhere) · unlimited guesses and efficiency scoring · four-step hint ladder with a free nudge · arcade/NBA Jam UI with jersey sprites · 200-player editorial expansion · scoring simulation · domain and UX reviews · new e2e suite.

## Next after Phase 2
1. **Owner playtest and calibration** of difficulty, grade thresholds and the 12% hint cost with real play.
2. **Verify the 200 expansion players** (and the 9 pre-1970 players whose early careers the ledger cannot see) against a primary source.
3. **Story-style hints** (playoff moments, trades): needs a licensed or verified source; never invent them.
4. Re-admit stars the hint-quality gate currently excludes (Wembanyama, LaMelo Ball, Banchero) by relaxing `weak-identifier` for tier 1.
5. Arcade mode select (Daily / Endless / Classic) and a share card image from the jersey sprites.

## Next (Phase 1 list, still valid)
1. **Real-source data refresh** (needs network + licensing decision): draft year/round/pick, height, birthplace, per-season All-Star/All-NBA/MVP/DPOY, finals appearances, 1946-1969 rosters, ABA rosters. Unlocks draft-class links, true per-season popularity top-100 lists, and replaces the editorial layer.
2. **Fresh blind test set** for the similarity engine (the first one has been used for tuning), then fit weights with a regularised logistic model on human-labelled pairs.
3. **Soft launch and calibrate**: two weeks of anonymous event logs to tune the guess cap, hint cost and tier assignment (median guesses, solve rate, hint use, abandon rate per tier).
4. **Answer pool growth** to 600-1,000 with the quality gates (current pool ~390: 90 Standard, 126 Advanced, 171 Expert).
5. **Season-level team data** for mid-season trades and "same championship team" links.

## Later
- Archive of past daily puzzles; themed weeks (draft classes, franchises, eras).
- Server-side stats and streaks (needs a database and a privacy review).
- A hard mode (fewer guesses, no reasons) and an "era challenge" mode.
- Image support behind a rights-cleared asset layer.
- Style similarity from box-score features (needs a licensed stats source).

## Deliberately not planned
PvP, timers, paid analytics, other leagues.
