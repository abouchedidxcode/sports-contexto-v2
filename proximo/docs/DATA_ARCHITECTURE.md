# Data architecture

## Three populations, deliberately different
| Population | Meaning | Where it lives | Size today |
|---|---|---|---|
| Relationship universe | Everyone with a verifiable NBA participation record. Used only to compute and explain relationships. | `pack.players` (all) | 4,0xx |
| Guessable pool | Players a user may type. Recognizable enough to search for. | `player.guessable` + `public/data/search-index.json` | ~2.3k |
| Answer pool | Players eligible to be the mystery player, by difficulty tier, after quality gates. | `data/pack/answer-pools.json` | ~340 |

An obscure ex-teammate can be in the universe (so "Teammates: Bulls 1988-90" can be explained) without ever being a guess or an answer.

## Pipeline (reproducible, deterministic)
```
legacy repo ──ingest-legacy.ts──▶ data/raw/*            (frozen, hashed snapshot; the only legacy dependency)
data/raw + pipeline/editorial ──build.ts──▶ data/pack/pack.json + public/data/search-index.json + build-report.json
pack ──puzzles.ts──▶ data/pack/answer-pools.json + puzzle-quality.json
```
`npm run data:build` is byte-for-byte repeatable: stable sort orders, no timestamps in the pack, a content hash in `pack.version`.

## Sources and how much to trust them
| Field family | Source | Kind | Confidence |
|---|---|---|---|
| Names, NBA ids, seasons, franchise per season (1970-71 to 2025-26) | NBA roster ledger snapshot (legacy `player-season-team.json`) | sourced | high; one team per player-season (mid-season trades lost) |
| Teammate pairs and games together (1970+) | Game-log co-appearance derived by the legacy pipeline (`teammate-relationships.json`) | derived | high; replaces roster-only overlap, which created false pairs |
| Teammates when one side has no game-log record, pre-1970 and ABA | Roster co-membership of `(franchise, season)` | derived | medium |
| Honors (titles, MVP, FMVP, DPOY, All-Star, HOF), country, college, precise position, tier | `pipeline/editorial/*.tsv` | editorial | 0.85, written without network access; **needs owner spot-check** |
| College for everyone else | legacy college field, normalised, kept only if >=2 players share it | derived | medium |
| Popularity | Wikipedia pageviews, calendar 2024, 620 players (legacy snapshot) | sourced | single year, recency-biased |
| Family | legacy file (73 edges) + `editorial/family.tsv` | mixed | medium |

Not available and **not fabricated**: draft year/round/pick, height, birthdate, per-season awards, per-season popularity, ABA rosters beyond editorial stints, 1946-1969 rosters beyond editorial stints. "Rookie class" (debut season) is used instead of "draft class".

## Identity rules
- `id` = ASCII-folded kebab slug of the display name; collisions get `-<debut>`. Same-named players get a `(debut)` suffix in the display name.
- `legacyIds` keep the old `nba-athlete-*` ids for redirects. `nbaId` is carried where known.
- The ledger sometimes carries two NBA ids for one person; same-name, same-debut, overlapping-stint records are merged.
- Franchise = lineage key (`OKC` covers SuperSonics and Thunder, `LAC` covers Buffalo Braves, San Diego and Los Angeles Clippers). Folded ABA franchises use an `ABA-` prefix.

## Validation (tests/data-validation.test.ts)
unique ids and display names, career sanity, franchise codes, edge shape, tier/guessable consistency, answer-pool integrity, search-index parity, accent folding, and golden teammate facts (and non-facts).

## Adding data
- New season: replace `data/raw/ledger.json` (re-run `ingest-legacy.ts` against a refreshed legacy export, or drop in a new ledger in the same shape), then `npm run data:build && npm run puzzles:build`.
- New answer-pool player: add a line to `pipeline/editorial/players-*.tsv` with a tier; it must then pass the quality gates in `pipeline/puzzles.ts` (hints present, >=4 recognizable players in its top 30, >=12 evidence-bearing neighbors in its top 50).
