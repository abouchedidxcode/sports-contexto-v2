# Owner handoff (plain English)

## Phase 2 in one minute (read this first)
Proximo Hoops is now a **seven-player Lineup** with an NBA Jam court look. Guess seven mystery players, easiest (ROOKIE) to hardest (FINAL BOSS). **No guess limit, no game over**: name the player or pass (0 points). Four hints per player cost points; one is free after 5 guesses. A Daily Lineup (same for everyone, midnight Eastern) plus unlimited Practice Lineups. Progress saves after every move.

- **Branch:** `claude/proximo-phase2-arcade` (Phase 1 and draft PR #64 are untouched). Nothing is merged or deployed.
- **Play it:** the private preview artifact (runs entirely in the page) or locally: `cd proximo && npm install && PROXIMO_EPOCH=2026-10-12 npm run dev`.
- **Your decisions:** (1) the name "Lineup" (change `MODE_NAME`), (2) grade thresholds and the 12% hint cost after playtesting, (3) whether to accept the unlimited-guess "brute force" trade-off (D16), (4) the band-override list (`pipeline/editorial/band-overrides.tsv`).
- **Please verify:** the 200 new players were written from memory and are unverified; the first seasons of nine pre-1970 players (e.g. Chet Walker, Gail Goodrich) are not in the roster ledger; who is still active after the 2025 season.
- **Deploying** is unchanged (see below): Vercel, Root Directory `proximo`, `PROXIMO_SECRET` (16+ characters), `PROXIMO_EPOCH` (a Monday). The Category A/B/C sections below describe Phase 1; where they mention 12 guesses or one puzzle a day, Phase 2 replaces that.

## What this is
Proximo Hoops v2 is a rebuilt NBA mystery-player game. You guess any NBA player; the game tells you how close that player is to the mystery player (a rank, where 1 is the answer) and why (for example "Teammates: Warriors 2011-25"). The old version (`nba-contexto/`) has since been removed from the working tree and is preserved on the `archive/legacy-layout` branch. The new one lives in `proximo/`.

## What changed versus the old game
- Guesses are players only (the old game let you guess teams, cities, colors, which cluttered the results).
- The ranking is explainable and no longer a black box: teammates, rookie class, college, country, family and shared honors, each with a visible reason.
- The mystery answer never reaches your browser until the game ends. (The old game exposed it.)
- The day changes at midnight Eastern, not 7-8 pm Eastern.
- 12 guesses, 4 optional hints, a half-court map, a share card with no spoilers.
- It needs no database and no paid service to run.

## Category A - done for you (no action needed)
Player dataset (4,042 players, 2,435 guessable, 388 answer candidates) · similarity engine · game and API · interface · 85 automated tests + 48 browser tests (production build) · five independent reviews (domain, product, security, QA, final verification) with fixes · documentation.

## Category B - needs you
| # | What | Why | How | Can work continue without it? |
|---|---|---|---|---|
| B1 | **Deploy it** to a web address | Nobody can play until it is online | See "Deploy in 10 minutes" below | Yes; you can also run it on your own computer |
| B2 | **Set two secrets** `PROXIMO_SECRET` and `PROXIMO_EPOCH` | The app **refuses to run in production without a 16+ character `PROXIMO_SECRET`** (otherwise anyone reading the code could compute future answers). The epoch is your launch Monday (puzzle #1); before it, visitors get a daily preview puzzle that never uses a scheduled answer | Vercel project > Settings > Environment Variables | The deployed site will not start without the secret; local `npm run dev` works without it |
| B3 | **Spot-check the editorial data** | I had no internet access to NBA.com or Basketball-Reference, so honors, countries and pre-1970 careers were written from knowledge and independently reviewed, but not checked against a primary source | Open `proximo/pipeline/editorial/players-*.tsv`; the 30 players on your answer list that matter most are worth 10 minutes on Basketball-Reference | Yes |
| B4 | **Refresh the data from real sources** (optional but recommended) | The roster and teammate data are a frozen snapshot through the 2025-26 season; draft year, height, birthplace, per-season awards are missing | Run the data refresh on a machine with internet, or approve a data-licence decision (see ROADMAP) | Yes |
| B5 | **Licensing decision on data and images** | Basketball-Reference scraping is the highest legal risk in the legacy pipeline; no player photos are used (the design is text-only) | Decide whether to license a data feed before commercial launch | Yes |
| B6 | **Domain name** (legacy config mentions playproximo.com) | A friendly address | Buy/point it in Vercel | Yes |

## Category C - choices I made (change if you disagree)
Guess cap 12 · difficulty ramp Mon-Wed Standard, Thu-Fri Advanced, Sat Expert, Sun Standard · four hints in a fixed order · stats and streaks (daily puzzles only; practice never counts) stored only on the player's device · analytics are one anonymous log line per event, no third-party tracker · no accounts, no leaderboards · emoji strip in the share text.

## Run it on your computer
1. Install Node.js 20+ (nodejs.org).
2. In a terminal: `cd proximo && npm install && npm run dev`
3. Open http://localhost:3000. To test with a puzzle schedule that already started: `PROXIMO_EPOCH=2026-10-12 npm run dev`.

## Test it
`npm test` (85 checks of the data, engine, server and client logic) · `npm run build && E2E_PROD=1 npm run test:e2e` (48 real-browser tests on phone and desktop sizes, including accessibility scans).

## Deploy in 10 minutes (Vercel, free plan)
1. Sign in at vercel.com with GitHub. Click Add New > Project > import `crock33/sports-contexto`.
2. Set **Root Directory** to `proximo`. Framework: Next.js (auto-detected).
3. Under Environment Variables add `PROXIMO_SECRET` = a long random string (a password-manager generated 40+ character value) and `PROXIMO_EPOCH` = the Monday you want puzzle #1 to be, as `YYYY-MM-DD`.
4. Choose the branch (`claude/happy-pascal-kpphc9` for a preview, `main` once you merge). Deploy. You get a `*.vercel.app` address.
5. Never change `PROXIMO_SECRET` after launch: it would reshuffle future answers.

## Maintain it
- **New season:** refresh `proximo/data/raw/` (roster ledger and teammate pairs), then `npm run data:build && npm run puzzles:build`, run `npm test`, redeploy.
- **Add a player to the answer pool:** add a line to `proximo/pipeline/editorial/players-*.tsv` with a tier; the quality gates decide if he is eligible.
- **See how people play:** the host's log viewer shows one JSON line per event (starts, solves, hints, give-ups). See ANALYTICS_PLAN.md.
- **Retune difficulty:** `lib/shared/config.ts` (guess cap) and `engine/weights.ts` (similarity) are the only dials. Run `npm run engine:eval` after any change.

## Recommended next steps
See ROADMAP.md. Top three: real-source data refresh, a fresh blind test set for the similarity engine, and a two-week soft launch to calibrate the guess cap from real solve data.
