# Data freshness policy and bot

Owner decisions this implements: keep display facts current without ever changing a daily chain after launch (see `LAUNCH_RUNBOOK.md` section 7).

## What may change, what may not

| Layer | After launch |
|---|---|
| `Player.ct` (display-only current team, from `pipeline/editorial/verified-current-teams*.tsv`) | May change at any time through a reviewed PR |
| Ledger, teammate links, bands, answer pools, `PROXIMO_SECRET`, `PROXIMO_EPOCH` | Frozen. Changes only in a planned season-boundary release with a clean cut-over day |

Why `ct` is safe: it is appended to the reveal-card team list only and never feeds links, ranking or chain generation. Rebuilding the pack changes `pack.version` (it hashes the whole pack), but the daily seed uses `bands().version` from the committed `data/pack/gauntlet-bands.json`. So a refresh must run `npm run data:build` and must **never** run `npm run puzzles:build`.

The daily pool (`data/pack/daily-pool.json`, D54) follows the same rule: once its `fromDay` has been played, never edit its bands or `fromDay`. If the release slips past that day, rebuild it first with `npx tsx pipeline/daily-pool.ts --from-day=<a future puzzle number>`.

The gate is `npm run data:fingerprint`: a hash of the chains for days 1-120 under the public dev secret and the committed bands. It must be identical before and after a refresh. Verified 2026-10-18: adding a moved row changed the pack version but left the fingerprint at `295fb0e280c2e07c`. D54 changes the expected value to `3d4151e86841fcd8` (days 1-67 are unchanged).

`npm run data:build` also writes `data/pack/current-teams.json`: the team of every active player whose latest check says `same` or `moved`. The results screen uses it to say whose team plays today, so a player with no confirmed row is never named there. `npm run freshness:check -- --unconfirmed` checks only the possible answers still missing from that file.

## Cadence

| Window | Run |
|---|---|
| Oct 19 - Nov 9 (opening weeks) | Every Monday |
| Trade-deadline week (early Feb) | Every Monday, plus any day the owner asks |
| Free agency (Jun 30 - Jul 31) | Every Monday |
| Dec 14 - 21 | Full audit of every active player (the Christmas checkpoint) |
| Last Monday of September | Full pre-season audit |
| Every other week | First Monday of the month only |

The GitHub Action `.github/workflows/data-freshness.yml` fires every Monday (10:20 UTC) and `npm run freshness:cadence` decides from the Eastern date whether this week is a run week (`pipeline/freshness/cadence.ts`; the trade deadline is taken as the first Thursday of February). The owner can also run it by hand with `workflow_dispatch` (inputs `force` and `max_pages`).

## Bot protocol (one run)

The bot is the GitHub Action `data-freshness.yml`, which runs `npm run freshness:check` (`pipeline/freshness/bbref-check.ts`). It replaces the earlier scheduled Claude task, which had no repository access. Same rules, same cadence, same gates:

1. The Action checks out `main`, works on a new branch `data/freshness-YYYY-MM-DD` and never pushes to `main` or `release/proximo-launch`.
2. Source: Basketball-Reference player pages only (owner-approved), URLs of the form `/players/<letter>/<id>.html`. Strictly sequential, at least 6 s between requests (7 s by default), at most 150 pages per run (`--max-pages`), a fixed User-Agent, a 20 s timeout, and a `robots.txt` check first. Stop on any 403 or 429, a challenge page or an empty body. Do not use the transactions page without new owner approval.
3. Order: players already marked `none` or `mismatch-id`, then active players never checked, then the oldest `accessed` dates. A full audit covers every active player (default cap 400, split across runs: each run continues with the players that have no row yet).
4. The script writes a new `pipeline/editorial/verified-current-teams.batchN.tsv` (name|team|status|source|accessed), same format and statuses as the earlier batches, containing only rows whose status changed or that were newly checked (a full audit records every checked player). It also appends resolved ids to `pipeline/editorial/bbref-ids.tsv` (name|bbrefId|verifiedOn) so an id is resolved once; add a line there by hand to resolve a `mismatch-id` player.
5. The Action records `npm run data:fingerprint` before, runs `npm run data:build`, then compares. If the fingerprint differs, it discards the change and opens an issue.
6. It runs `npm test`, `npm run data:validate` and `npm run engine:eval`. It never runs `puzzles:build`.
7. It opens a draft PR with the players who moved (old to new team, source URL), the none and mismatch-id lists and the before/after fingerprint. Never merge, never deploy.
8. If a ledger-level fact looks wrong (not a team label), do not edit it. List it in the PR for the owner.

A player who comes back to the ledger team gets a `moved` row naming that team, because the build only reads `moved` rows and a later `same` row would not replace an older `moved` one.

Repository setting: Settings, Actions, General, Workflow permissions, tick "Allow GitHub Actions to create and approve pull requests". Without it the Action opens an issue with a branch compare link instead of the PR.

## Profile collection (answer pool)

A second, manual collector fills player profile facts for the answer-pool players only (all tiers in `data/pack/answer-pools.json`, 489 players). Source: the same owner-approved Basketball-Reference player pages, nothing else, with the same politeness (strictly sequential, at least 7 s apart, never below 6 s, a `robots.txt` check first, a real User-Agent, stop at once on 403, 429, a challenge page or an empty body).

- What: `npm run freshness:profiles` (`pipeline/freshness/profile-check.ts`, parsers in `profile-parse.ts`) appends rows to `pipeline/editorial/bbref-profiles.tsv`: `name|bbrefId|heightIn|weightLb|born|draftYear|draftRound|draftPick|ppg|rpg|apg|games|source|accessed`. Height is total inches, ppg/rpg/apg/games are CAREER regular-season values from the Career row of the per-game table (the stats pullout is only a fallback), draftRound `U` with an empty year and pick means BBR shows no Draft line (undrafted), and an empty cell means the page did not show it.
- Who: answer-pool players with no row yet (tier 1, then 2, then 3, each in pool order). Ids come from `bbref-ids.tsv` or the same resolver as the freshness check (newly verified ids are appended there). A row is written only after the page name and first season match the pack. A player whose id cannot be verified gets no row and is listed in the summary; add the id to `bbref-ids.tsv` by hand.
- How many: at most 150 pages per run (`--max-pages`, hard limit 400). About 140 ids are already cached, so most players cost one page and a few cost two to four while the id is guessed; expect roughly 540 to 600 pages, so the answer pool needs about 4 runs (5 if many ids need a manual entry). Run `npm run freshness:profiles -- --dry-run` to see who is left.
- Workflow: `.github/workflows/profile-collect.yml` (manual only, input `max_pages`). It runs `npm test` and `npm run data:fingerprint` before and after (the fingerprint must not change, only a sidecar changes), commits to `data/profiles-YYYY-MM-DD`, and opens a draft PR (or an issue with a compare link when PR creation is refused). A block opens or updates one issue "Profile collection blocked" (exit code 3, rows already collected are kept). It does not run `data:build`.
- The sidecar is append-only: a re-check appends a newer row and the reader (the build) takes the last row per name. Nothing else is written by the collector.

## If the Action is blocked

If Basketball-Reference answers 403 or 429, shows a challenge page, returns an empty body, or `robots.txt` starts to disallow `/players/`, the script stops at once (exit code 3), keeps any rows it already collected, and the Action opens or updates one issue titled "Data freshness check blocked" and fails the job. Do not retry, do not raise the rate, and do not switch to another site. Wait several days, then run the workflow by hand once with a low `max_pages` (for example 10). If it stays blocked, ask the owner whether to pause the schedule or approve another source. Players keep their current display team in the meantime; nothing else is affected.

## Applying a refresh

The owner reviews the PR, approves, then the assistant applies the smallest diff to `release/proximo-launch` in a quiet hour (not near midnight Eastern) and reruns `node scripts/verify-deploy.mjs https://playproximo.com --expect-epoch 2026-10-19`.

## Season boundary (not automated)

New 2026-27 ledger data, new bands or new pools are a deliberate release: pick a cut-over day, keep past and current days identical, and approve it in writing first.

## Allowed build outputs

The weekly Action rebuilds the pack after new current teams are written. The search index (`public/data/search-index.json`) shows each player's current team, so a refresh legitimately changes it alongside `data/pack`. The guard accepts only `data/pack`, `public/data/search-index.json` and `pipeline/editorial`, and still discards the run if the chain fingerprint changes or any other file is touched. Run 4 (2026-11-02) was discarded only because the index was not on that list.
