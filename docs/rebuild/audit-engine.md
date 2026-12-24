# Audit: Engine, Gameplay, Backend (Proximo Hoops)

Scope: nba-contexto/ on branch claude/happy-pascal-kpphc9. Auditor role: algorithm + game design + backend.
Method: code read, `npx jest` baseline, and a real run of the production ranking engine (`rankGuessDebug`) via tsx
(`NODE_OPTIONS=--conditions=react-server` is needed to get past `server-only`). Scratch scripts: scratchpad/rank.ts, sched.ts, rank.out.
All rankings below are REAL output of lib/similarity.ts on the committed public/data files, not a reimplementation.

## 0. Baseline

- `npx jest`: 68 suites passed, 3 skipped, 0 failed. 366 tests passed, 26 skipped. 27s in jest (30s wall). No env-related failures (no secrets needed; tests mock Supabase or read public/data from disk).
- `npm audit --omit=dev`: 5 vulns (1 critical, 2 high, 2 low): critical = `cookie <0.7.0` (via @supabase/ssr), high = `sharp`, `source-map-js`, plus Next.js advisories (SSRF in image optimization, others). Fix for next needs a major bump (16.4.x).
- Repo hygiene: repo root has 70 .md + 34 .json/.py/.txt/.sh loose files (stale plans, audits, one-off merge scripts). nba-contexto/ itself has 14 root .md files and docs/ has 33 more. `docs/ranking-weighting.md`, `RANKING-WEIGHTS-CHANGELOG.md`, `docs/ContextSignals.md` DO NOT EXIST. Closest: `public/data/config/README.md`, `docs/RANKING-*.md` (several), `NBA_RANKING_FRAMEWORK.md` (about daily-answer selection, not guess similarity). Code is the only real spec.

## 1. Game loop, traced

### 1.1 Daily puzzle selection
- `lib/puzzle-number.ts`: epoch 2026-01-01 UTC, puzzle# = UTC day diff + 1. `isDailyPuzzle` = puzzle# equals current UTC day. So the day rolls at 00:00 UTC = 7/8pm ET, 4/5pm PT. A US player gets "tomorrow's" puzzle in the evening and the streak boundary falls mid-evening. Not a bug, but a bad fairness/UX choice for a US-centric NBA audience.
- `lib/puzzle-generator.ts` (232 lines): deterministic weighted pick. `seededRandom(seed)=frac(sin(seed)*10000)` (not a real PRNG, but stable). Candidates are all athletes scored by `player-ranking.ts` (star power 40 / activity 15 / achievements 20 / role 15 / recognition 10, per header comment), selection weight = `getSelectionWeight(total, 50)`. A 30-day cooldown is enforced by replaying one canonical schedule from puzzle 1 (`ScheduleCache`), so repeats inside 30 days are impossible (`__tests__/puzzle-generator.no-repeats.test.ts`). "Immaculate" mode = obscure answers (weight inverse); exists in code and API (`mode=immaculate`) but I found no evidence it is a shipped mode.
- Real sample (puzzles 280-310, computed by me): Jaylen Brown, Jerry West, Julius Erving, Larry Bird, Scottie Pippen, Walt Frazier, **Michael Redd**, Wilt Chamberlain, Mo Williams, Pau Gasol, Paul George, Embiid, Harden, Blake Griffin, Julius Randle, Doncic, Stockton, Kyrie, AD, KD, Butler, Brunson, Barkley, Jokic, Dwight Howard, Sabonis, Kawhi, **Bill Sharman**, SGA, LeBron, Boozer. Mix is decent but contains answers a casual fan will not get (Sharman, Redd, Mo Williams, Frazier) and LeBron lands on #309 like any other day.
- `lib/daily-puzzle.server.ts`: "stored-or-compute-and-persist" into Supabase `daily_puzzles(puzzle_number, mode, athlete_id, puzzle_date)`. Insert-only so the answer can never change once written (good: fixes the earlier "player data changed so the answer moved" class of bug). Without Supabase it silently falls back to recomputing deterministically; this is NOT stable across data/weight edits, so a no-DB deploy can change a past/future answer after any data refresh.
- Client: `lib/daily-puzzle.client.ts` calls `/api/puzzle` (no number = today from SERVER clock, so client timezone can't skew it).
- `is_daily_eligible`: referenced nowhere in code or data. All 3099 concepts have no such key (the brief's "all false" is really "field does not exist"). Eligibility is implicit: any athlete with `is_guessable !== false` (2,701 athletes; 301 concepts flagged not guessable) is a candidate, scored by player-ranking. There is no curated "answerable pool" or editorial override table. `scripts/daily-pool-tools.ts` and admin tooling hint at manual curation but nothing is persisted as a flag.

### 1.2 Guess -> rank
1. Client picks a concept from autocomplete (`lib/autocomplete.ts`, loads full 7.5MB all-concepts.json in the browser).
2. `lib/rank-guess-client.ts` -> `GET /api/rank-guess?target=<athleteId>&guessId=<id>`.
3. Server: alias-resolve -> in-memory `cache.ts` -> Supabase `daily_puzzle_rankings.rankings` (JSONB, entire sorted list) -> else compute `rankGuess()` (28s timeout then 503).
4. Result = `{rank, explanation, closenessScore, signals}`; rank = 1-based position in the sorted list of ALL guessable concepts (n = 2,798 in my run: ~2,701 athletes + teams/cities/colleges/etc.).
5. `GET /api/rankings?target=&limit=` returns the top-N full list (max 2000) for "view rankings" and last-resort hints.
6. Win = rank 1 (the target). No guess cap in standard mode (`guessLimit` 25 only in "hard mode"); "give up" reveals answer.

### 1.3 Precomputed vs dynamic (and what Supabase is for)
- Precomputed (committed in public/data): `concepts/all-concepts.json` 7.5MB, `embeddings/all-embeddings.json` 36MB (3099 x 384), `mappings/teammate-relationships.json` **60MB**, `player-season-team.json` 4.8MB, `player-popularity.json` 0.2MB (625 players with S/A/B/C tier), `family-relationships.json`, `id-aliases.json`. Total public/data = 104MB, all served statically to every browser.
- Precomputed in Supabase: `daily_puzzle_rankings` (full ranked list per target). I measured one list: **824KB JSON** (2,798 items with explanation+signals); id+rank only would be 119KB. Cron `/api/cron/warm-rankings` (vercel.json, daily 05:00 UTC) warms today+tomorrow, bearer CRON_SECRET.
- KEY FINDING: precompute is not needed. On this machine a cold full ranking of 2,798 concepts took **1.3s for the first target (includes loading 100MB of JSON), then 135-200ms per target**. The whole precompute/warm/backfill/`bulk-precompute`/`precompute-rankings*.mjs/.sh`/PRECOMPUTE-GUIDE.md/stale-row `hasCurrentTypeCoverage` machinery exists to dodge a 30-60s compute that was an artifact of Supabase round trips (`popularity`, `loadConceptsFromSupabase` with 5s timeout) and per-pair async calls in `calculateClosenessScore`. A pure in-memory scorer with a once-per-day cache removes it.
- Supabase usage tiers:
  - Optional (degrades gracefully): embeddings/concepts loading (falls back to JSON), daily_puzzles (falls back to compute), precomputed rankings (falls back to compute), analytics/events, feedback.
  - Required: admin login (Supabase Auth + `profiles.role`), admin jobs/audit/stats tables.
  - With NO env vars: game works end to end (I ran it that way: no SUPABASE_*, no CRON_SECRET). Admin pages fail OPEN in middleware (see 6). cron route returns unauthorized (fails closed: `if (!secret) return false`).

### 1.4 Ranking taxonomy and weights (as implemented, `lib/similarity.ts::calculateClosenessScore`)
Player vs player; points add up, clamp to 99, then add popularity, clamp to 99 again:
| Signal | Points |
|---|---|
| Teammates (roster-derived relation, any overlap) | `teammateBase 60 + 6 x shared seasons` (config file overrides code V2 defaults; the `ranking-weights.json` values 60/6/12/25/3/8/0.5 differ from V2 constants in code 60/6/12/30/4/8/0.7; the file wins) |
| Shared franchise, never teammates | 8 / 15 / 30 / 40 by era overlap + both-star + "both legends" |
| Family (father_son 20, brothers 15) | only ~27KB mapping |
| Era overlap | 3/yr under 6 yrs, flat 25 if >5 yrs (config) |
| Awards, scaled by era proximity (x1.0/.75/.5/.3) | both MVP 30, both HOF 20, both champions 15, both all-stars min(a,b,5)*2 |
| Shared position label | 15 x era scale |
| Embedding cosine | x8, capped at 4 pts if no teammate and <=2 overlapping years |
| College +5, nationality +5 (non-USA) | minor |
| Popularity tier boost | S/A/B/C/D list: up to ~20 pts (I saw 14.5 and 20.0), x0.5 absolute multiplier plus a relative boost |
| Penalties | -50 if career <=2 yrs and no all-stars; -30 if <100 games |
Non-athletes: `scoreConnectedNonAthlete` (target's own team/city/college = calibrated 0-99), everything else = embedding only then `CATEGORY_WEIGHTS` x `getInformativenessScore` (IDF-style) penalties. Colors/eras/generic awards are `is_guessable:false` (hidden).
Sort: finalScore, then pre-clamp total, teammate pts, awards pts, era pts, embedding.

### 1.5 Role of embeddings
- Model: `all-MiniLM-L6-v2` (sentence-transformers 5.1.2 pinned), 384-d, run locally by `scripts/generate-embeddings.py` (and a Supabase variant). Cost: **$0** (CPU, ~minutes). Drift guard via per-concept `doc_sha256` and an invariance check (nice engineering).
- Input is a ~770-char templated `canonical_document`: "X is a basketball player. X plays for <CURRENT team>... plays the <Guard|Forward|Center> position. played in the NBA from 2003-2025. played college basketball at <college>. has played for A, B and C. X is known for his skill and dedication...". Because every doc is the same template, cosine similarity mostly encodes name tokens, team names, position and years, i.e. a noisy re-encoding of metadata the scorer already uses separately. It carries almost zero basketball "style" knowledge. It is also visibly dirty: Jordan "plays for the Chicago Bulls" (retired 2003), LeBron "college at St. Vincent-St. Mary HS (OH)", 350 of 2,960 athletes have missing college, 59 unknown years.
- Net effect on rank: at most 8 pts of ~100+, capped at 4 for weak links, so it matters only for ordering the long tail (ranks ~300-2800), where it is effectively a name/team-string lottery. 36MB shipped publicly for that is poor value.

## 2. Hints
Files: hints.ts (713), contextual-hints.ts (454), hint-profile.ts (356), hint-state.ts (148), last-resort-reveal.ts (48), components/HintModal.tsx (500).
- Mechanism: client-side. `hints.ts` builds candidate "concepts" for the target from metadata (team, college, award, era/decade, position synonyms, nationality, initials, color) and orders by `CATEGORY_ORDER`. Metadata hints are synthesized as fake concepts with `id hint-meta-<type>-<targetAthleteId>-...` and a fixed rank (100/94...). `contextual-hints.ts` reacts to the player's recent guesses (looks back at the last 5). `last-resort-reveal.ts` takes the full rankings list (fetched via /api/rankings?limit=10/25/50) and reveals a RANDOM athlete from the top 10/25/50 that has not been guessed, as a free guess.
- Spoiler risk: HIGH by design for initials ("AL"), team and college hints; fine as an escalating ladder if tiered and costed. But all hint data is computed in the browser from the target's full metadata (the client has all-concepts.json), so "hints" are purely cosmetic gating. Last-resort needs the true top-N list in the client, so the API deliberately sends top-50 neighbors of the answer (each neighbor's name + explanation like "Teammates on Warriors" is itself a strong spoiler; there is no guess-count gate server-side).
- Quality problems: (a) hint lists are static by category, not "most informative first" (a team hint for a player with 6 teams is weak, college hint missing for ~12% of players); (b) `hint_profile.audit_flags` (`missing_college`, `unresolved_college_fragment`) show the data pipeline knows it is unreliable; (c) `docs/HINTS-DATA-QUALITY.md` and a dedicated `bradley-beal-hints` test show hints needed per-player patches; (d) random last-resort pick can reveal rank 2 immediately, uneven value; (e) 3 files (hints/contextual/hint-profile) overlap in responsibility and 1,500+ lines for what is a lookup + ladder.

## 3. Empirical algorithm evaluation (real engine output)
Setup: for each target, top-25 + rank of 22 probe players. n = 2,798 ranked concepts. "At 99" = number of concepts tied at the clamp ceiling of 99.

| Target | # tied at 99 | Top-5 (honest read) |
|---|---|---|
| LeBron | 105 | Cavs (team), Bosh, Varejao, Lakers (team), Shaq(!) |
| Curry | 50 | GSW, Draymond, Klay, Looney, KD |
| Jordan | 68 | Pippen, Bulls, Paxson, Rodman, Kerr |
| Duncan | 57 | Parker, Ginobili, Spurs, Robinson, Bonner |
| Dirk | 69 | Mavs, Nash, Kidd, Devin Harris, JJ Barea |
| Draymond | 42 | GSW, Curry, Looney, Klay, Wiggins |
| Bird | 21 | McHale, Parish, Celtics, Cowens, Boston |
| Jokic | 41 | Nuggets, Denver, Murray, Gordon, DeAndre Jordan |

Rank of hand-picked probes (selected, from rank.out):
- LeBron: Kobe 25, Durant 82, Klay 140, Shaq 6, **Magic 554**, Garnett 96, Giannis 20 (Giannis's metadata now lists the Heat), Wade 9, Kidd 259.
- Curry: Kobe 49, Durant 6, Klay 4, **Shaq 273**, Magic 436, Giannis 87, Wade 114, Kidd 186.
- Jordan: Kobe 38, **Magic 37**, Garnett 42, Shaq 45, Durant 215, Klay 504.
- Duncan: Kobe 34, Shaq 35, Garnett 36, Durant 57, Magic 194.
- Dirk: Kobe 39, Shaq 36, Durant 59, Garnett 16, Magic 260.
- Draymond: Durant 7, Klay 5, **Kobe 346, Shaq 638**, Magic 581, Giannis 88, **Jason Kidd 647** (the obvious defensive-playmaker comp).
- Bird: Magic 13, Kidd 91, Kobe 70, Shaq 47.
- Jokic: Kobe 442, Garnett 447, Shaq 320, Magic 449, Durant 56, Giannis 57.

### Surprising / bad results and likely cause
1. **Teammate cliff.** Anyone who was ever a teammate scores 60+6n+era+popularity, easily 110-230 raw, then clamps to 99. Roster-fillers outrank superstars: Jordan's top-25 includes Dave Corzine, Rory Sparrow, Sam Vincent, Stacey King, Jud Buechler, Darrell Walker, Bob Hansen; **Robert Parish (one 1996-97 season) ranks 9th for Jordan**, ahead of Magic (37), Kobe (38), Bird. Dirk's top 25 has Charlie Villanueva, DeSagana Diop; LeBron's has Markieff Morris, Vanderbilt. Cause: one binary "teammate" bucket worth 60+, vs era/awards worth <=30. A Hall of Famer you never shared a roster with can never beat a 10-day-contract teammate.
2. **Massive tie at the 99 clamp** (21-105 concepts per puzzle), then ordering falls to the pre-clamp tiebreak, which is actually the real score. The clamp discards information and the reported `closenessScore` (all 99) is meaningless to users; real discrimination is hidden in `debug.total_points_before_clamp` (up to 232).
3. **Teams and cities rank above almost every player**: Cavaliers #2 and Lakers #5 for LeBron; "Chicago" city #10 for Jordan; "Dallas" #7 for Dirk; "Michigan State" #23 for Draymond. Rank semantic becomes "how related to the answer is this noun" with teams as universal top results. Also mixes a city and its team as separate 99s (Denver and Nuggets both top 3).
4. **Popularity inflates rank** (pop pts up to 20): Kobe/Magic/Barkley/Malone get 14.5-20 pts, e.g. for Bird, ten 99s with no relationship beyond "competed in same era" (Erving, Magic, Hakeem, Jordan, Kareem, Barkley, Malone, Moses) outrank real Celtics teammates like Gerald Henderson... fine for fame, but then Kareem/Barkley tie with Bird's coach-adjacent teammates. Meanwhile Jason Kidd/Nash for Dirk is correct (teammates).
5. **Cross-era/stylistic blindness**: nothing says Draymond is like Kidd/Rondo/Rodman/Green types; Draymond's closest non-teammates are not surfaced (no archetype signal), so Kobe is 346 and Shaq 638 for Draymond despite both being 3-4x champions in his lifetime (era overlap only partial). Jokic: Embiid, SGA, Giannis do not appear in the top 25; 56/57 for KD/Giannis is OK but the top 25 is 100% Nuggets bench (Zeke Nnaji, Peyton Watson, Vlatko Cancar).
6. **Same-era weak signal**: Dirk -> Kevin Garnett at 16 purely via "Competed in same era (17 seasons)" with 14.5 popularity pts; no franchise-peer or archetype (Garnett is a great comp, but for the wrong reason, and Duncan is not in Dirk's top 25 at all).
7. **Non-teammates who share a franchise at different times** score 30-40 flat as "Both played for X" (Pau Gasol/Duncan #16, McAdoo/Bird #7, Dominique Wilkins/Bird #12). Sensible but equal weight to someone who spent 10 seasons with you.
8. **Recency artifacts**: 2025-26 roster churn dominates (Seth Curry, Cory Joseph, Buddy Hield, Al Horford, Chris Paul, De'Anthony Melton in Curry's top 25 for 1-2 seasons). The recency bonus (+12 if last season <3 yrs ago) rewards the newest, thinnest connections.
Verdict as an informed fan: the top-10 is usually right when the target has a famous running mate (Curry/Klay/Draymond, Duncan/Parker/Ginobili, Jordan/Pippen), but from rank ~10 to ~100 it degenerates into "everyone ever on the same team", and ranks 100-2800 are mostly driven by popularity + name-string embeddings. The ordering is explainable per pair but not intuitive globally.

## 4. Complexity and tech debt
- Giant files: `lib/similarity.ts` 2,714 lines mixes data loading (fs/fetch/Supabase), caching, teammate scoring, tenure estimation, debug, explanation strings, non-athlete scoring, penalties, sorting, and legacy `applyTeamBoosting`, `rankGuessWithTeammates` (appears to be older code paths; `getGuessRank` 2697+). Also `app/hoops/page.tsx` 1,169, `hints.ts` 713, `player-page-data.ts` 643, `HintModal` 500. `calculateClosenessScore` alone is ~575 lines, has duplicated signal paths (`signals.*` legacy numbers computed but the real score uses a second parallel set of `*Points`; "franchise_overlap deprecated, kept for backward compatibility"; `explanation` computed three ways).
- Dead/legacy: V1 weights + env switch; `rankGuessWithTeammates`, `applyTeamBoosting`, `extractEraFromDocument`; mock embeddings script; immaculate mode; `app/hoops/test-teammates`; popularity from Serper/Wikipedia scripts; 100+ stale root docs, ~15 one-off Python merge scripts at repo root, `backups/`, `output/`, duplicated `player-rankings-output.json`.
- Coupling: weights live in 3 places (code V1, code V2, JSON that silently overrides and disagrees with V2), process.cwd()-guessing path resolution (`nba-contexto` vs cwd) copy-pasted in 4+ files; module-level mutable caches (`vectorsMap`, `embeddingsData`, `supabaseClient`) and `new Date().getFullYear()` inside scoring makes results time-dependent (not reproducible; golden tests will rot each January).
- Tests: 366 pass in 27s, good raw count but coverage is UI-heavy (30+ component tests). Ranking-specific: `ranking-golden-fixtures.test.ts`, `narrative-clusters-regression.test.ts`, `teammate-ranking.test.ts`, `algorithm-improvements.test.ts`, `embedding-freshness.test.ts`, `data-integrity/quality` tests exist and pass; golden fixtures pin outputs of an algorithm I'd call wrong at the margin (it encodes the cliff). No test asserts ranking MONOTONICITY/properties (e.g. "a HOF never ranks below a role player teammate of one season") or timezone rollover.
- Data size/cost: the app ships 104MB static JSON (60MB teammate graph, 36MB embeddings) and the browser still downloads 7.5MB concepts + 36MB embeddings for the client-side path (`similarity.ts` has a `fetch('/data/embeddings/...')` branch). Supabase precompute: ~0.8MB x 1-2 rows/day = ~0.3GB/yr, trivial cost, but needless. Embedding generation is free. The only real paid dependency is Serper (`search-api.ts`) and Wikipedia popularity scripts, both offline.
- Puzzle repeat protection: sound (canonical replay + 30-day cooldown + DB insert-only). Gap: not stable w/o Supabase; cooldown is 30 days of ~1,000+ candidate answers, fine.

## 5. Game design critique
Good
- "Rank among everyone" (Contexto-style) is a strong, learnable core: every guess is informative, no wordle-style dead guesses; rank 1 = win is unambiguous. Share text is spoiler-free and colored by rank bands (<=10 green, <=100 yellow, rest red).
- Explanations ("Teammates on Warriors (2012-2026)") turn a number into a teachable fact; `rank-signals.ts` picks the top public signal. This is the best part of the product and should be the backbone of the rebuild.
- Daily answer is server-authoritative and immutable.
Bad
- Rank semantics are fuzzy. 3,099 concepts mixes 2,960 players with 139 non-players; teams/cities/colleges as guessables crowd the top ranks (Cavaliers #2) and make "guess a city" a degenerate opener. Colors/eras/awards are hidden (301 `is_guessable:false`) but docs/UX still talk about them.
- Rank has no fixed meaning: #1-#9 are all "99" with different truth. Players cannot tell "close" from "very close"; there is no tiered gloss ("same team", "same era", "stranger").
- Teammate-cliff makes "think of the answer's style" useless; fans reasoning by archetype (Draymond ~ Kidd, ranked 647) are punished. Solving becomes "name every teammate".
- Guess count unlimited with free give-up; no cap/budget makes hints and the last-resort reveal (free random top-50 neighbor) cheap. Streak and archive in localStorage only (`nba-contexto-streak`, `guest-profile`); trivially editable and not account-bound. Streak validity uses the UTC boundary.
- Timezone: rolls over at 7/8pm US Eastern.
- Cheating surface (critical for the rebuild): the answer is handed to the client in plaintext: `GET /api/puzzle` returns `{athleteId}` and `/api/rank-guess?target=<answer>` and `/api/rankings?target=` take the target id as a query parameter. Anyone can call `/api/rankings?target=<id>&limit=2000` for ANY player (full ranking oracle), enumerate, and `/api/puzzle?number=N` returns the answers for all FUTURE puzzles (computes and persists them, no date guard). `resolvePuzzleByNumber` for N > today leaks tomorrow and months ahead. All of 100MB of ranking data + metadata is public too, so the client could rank locally. The game is honor-system only.

## 6. Security quick-scan
- Admin pages: `middleware.ts` protects `/admin` only (matcher `/admin`, `/admin/:path*`) using `getSession()` (cookie, unverified JWT-level check, comment says it avoids network). **It fails OPEN when Supabase env is missing** ("dev fallback"), so a prod deploy with a missing/rotated key exposes admin UI shells. API routes under `/api/admin/*` are NOT covered by middleware; 15 of 16 call `requireAdmin()` (which uses `getUser()` + `profiles.role`, solid).
- `/api/admin/audit` is the exception: `login_failure` is fully unauthenticated and writes to `admin_audit_log` with attacker-controlled `details` JSON (log spam / DB growth; use service role). `login_success` accepts `body.userId` (any UUID) when no cookie is present, allowing forged "login_success" audit rows.
- `/api/admin/jobs/run`: allowlisted jobs spawned via `child_process.spawn` with fixed args (reasonable) but runs shell/python scripts against the repo on the web server, and writes to disk (`backups/`); serverless-hostile and a high-value target; 10 min timeout.
- Cron: `warm-rankings` requires CRON_SECRET (Bearer or `x-cron-secret`), compares with `===` (not constant-time; low risk). Fails closed if secret unset. OK.
- Public unauthenticated: `/api/events` and `/api/feedback` accept POSTs (write to Supabase); no visible rate limiting; `/api/rankings` is a free 800KB computation/oracle endpoint (DoS + cheating).
- Secrets: service key via env only (`getSupabaseAdminClient`); docs SECURITY-API-KEYS.md / FIX-GITHUB-API-KEY.md imply a prior key leak incident. `search-api.ts` uses a Serper key server-side. I did not find committed secrets in the files I read (no full-repo secret scan done; recommend gitleaks).
- Dependencies: critical `cookie <0.7.0`, high `sharp`, `source-map-js`, Next.js advisories incl. image-optimization SSRF; fix needs next major.

## 7. WHAT TO PRESERVE / REBUILD / REMOVE / MISSING

PRESERVE
- The core loop: server-authoritative daily answer, insert-only schedule table (`daily_puzzles`), 30-day cooldown by replaying a canonical schedule, rank = position in the full sorted list, rank-1 wins.
- Explainable per-guess output: `RankSignal[]` + short reason string (`rank-signals.ts` priority/selection logic), team-tenure ledger and roster-derived teammate records (data asset: teammate-relationships, player-season-team), alias map, `doc_sha256` drift guard idea, `is_guessable` hiding, spoiler-free share grid, graceful no-Supabase degradation, jest infrastructure (27s, no secrets).
- The concepts dataset (2,960 athletes with teams, years, college, achievements) after cleaning; family-relationships mapping.

REBUILD
- Similarity scorer as a small pure module (<500 lines) with explicit named components and one config object (see 8). No async, no Supabase, no `new Date()` inside scoring.
- Rank assignment: stable, tie-free, no clamp-to-99.
- Daily pool: explicit `answer_eligible` flag + difficulty tier + manual override list, and an "ahead of time" generated schedule (e.g. 90 days) stored with seed, not recomputed.
- Rankings access: authenticated-by-puzzle-day. Client sends only `guessId` and puzzle number; server looks up the answer; never returns the answer id before completion; future puzzle numbers rejected.
- Hints: one tiered ladder (e.g. conference/era -> position/archetype -> team count -> college/draft class -> initials) where each tier is derived from the same structured profile, costing a fixed penalty, shown from server so the client cannot read the answer.
- Day boundary: choose an ET (or local-midnight with server-validated date) rollover; document it.
- Data pipeline: single versioned player-profile JSON (draft year/pick, height, nationality, college, awards by season, season-by-franchise), generated once, validated by a schema test.

REMOVE
- Precompute stack (warm-rankings cron, bulk/precompute scripts, rankings-store coverage checks, `daily_puzzle_rankings` table): full ranking is ~150ms in memory.
- V1 weights, `ranking-weights.json` override, legacy ranking functions, `applyTeamBoosting`, `rankGuessWithTeammates`, signals kept "for backward compat", mock embeddings, immaculate mode unless productized.
- Embeddings from MiniLM-on-template (36MB, $0 but near-zero signal beyond metadata; replace with explicit features).
- Popularity as an additive rank boost (keep only for answer selection and autocomplete ordering).
- Client-side loading of 100MB data files; `app/api/admin/jobs/run` spawning scripts; public `/api/rankings` oracle; ~100 stale docs/scripts at repo root.
- Non-player concepts as top-tier guesses (keep teams/colleges only as clearly separated "context" guesses, or drop).

MISSING
- Draft class/pick/year (not in the data model at all: `draft` string does not appear in concept metadata), height, jersey number, birthplace, rookie year as a field, season-level awards (per-season all-NBA/MVP lists), coach relationships, rivalry/finals-opponent relations, an archetype taxonomy.
- Property tests on ranking quality and a human-judged "golden pairs" suite (e.g. 100 fan-labeled comparisons) rather than pinned outputs.
- Rate limiting, per-user auth for streaks, server-side streak/stat storage, an anti-cheat posture.
- Fair daily timezone behavior and a "puzzle opens at" UX.
- Written spec of the algorithm (docs referenced by the brief do not exist).

## 8. Recommended new similarity design

Principle: an explainable additive component score, normalized continuous (no 99 clamp), converted to a stable rank by a deterministic total ordering. Compute per-target in one pass over ~2,800 entities, in memory, synchronous.

Components (each returns {points, label, evidence}); weights in ONE `weights.ts` object versioned `v3`, with a golden-pair test per component:
1. Teammate depth: `T = shared_team_seasons` counted from the season-by-franchise table (not "ever teammates"); points = `min(40, 12 * sqrt(T))` -> 1 season=12, 4=24, 9=36, cap 40. Add small bonus (+5) if both were top-3 scorers on the same team (core pair). This removes the cliff: a one-season role player (12) can no longer beat an MVP in the same era (era+awards+archetype can reach 40+).
2. Shared franchise-seasons without overlap: `min(15, 3 * sqrt(seasons_a * seasons_b)/…)` (franchise identity bonus, much weaker than teammates).
3. Era proximity: continuous kernel on career-midpoint distance, `20 * exp(-(d/8)^2)` where d = |midpoint_a - midpoint_b| years; plus up to +6 for peak-year overlap (best seasons coincide). Replaces the flat 25 for ">5 years of overlap".
4. Draft class: same draft year +14, +-1 year +8, +-2 +4; same lottery round / same pick range +3. (Needs new data.)
5. College: same college +8 (if both attended >=2 years); same conference +2; HS-only/none ignored.
6. Nationality: same non-USA country +8; same region +3; USA = 0.
7. Position/archetype: position overlap 0-8 plus archetype distance from 4-5 features derived from stats (usage, 3PA rate, AST%, REB%, BLK%, height) -> cosine on z-scored vector, `10 * cos`. This is what makes Draymond~Kidd/Rondo and Jokic~Embiid/Sabonis work and replaces the MiniLM embedding at near-zero cost.
8. Awards/tier: same-award (MVP, DPOY, FMVP, ROY, scoring title) +6 each, up to 20; "star tier" distance penalty so stars neighbor stars: `-0.15 * |tier_a - tier_b|` and a small tiebreak by career value (peak-weighted, NOT popularity).
9. Family: father_son 25, brothers 20, same-family-name teammate/coach 8.
10. Non-player concepts: separate namespace; scored by direct relation only (their own team 70, former team 55, city, college) and ranked in their own band/hidden from the main rank list.
Also: coach relationship (+10 if one coached the other), Finals opponent (+4), same All-Star-era class.

Score -> stable rank
- `score = sum(components)`; compute at full float precision, no clamp.
- Deterministic tie-break chain: (1) score desc, (2) number of distinct non-zero components desc, (3) teammate points desc, (4) combined career value desc, (5) stable id lexicographic. Rank = 1-based index. No randomness, no `Date` dependence (use a fixed `asOfSeason` constant in the dataset).
- Anchor rank 1 to the target (score = +inf). Persist `{asOf, weightsVersion, datasetHash}` with the daily puzzle row so an old puzzle's ranking can be regenerated identically.
- Display: show rank and a banded label by score quantile ("Same team", "Same era & role", "Stranger") so rank gaps are interpretable; give players a "closeness" percent from `score/maxScore` on a log curve, not a clamp.
- Calibrate: ship a `fan-pairs.json` of ~150 human-judged comparisons ("is A closer to T than B?") and require >=90% agreement in CI; tune weights offline with a small grid/logistic fit. Add property tests: HOF teammate-for-10-seasons > role-player-for-1; stars never ranked below a 2-season bench teammate; monotonicity in shared seasons.
- Cost: no embeddings, no LLM, no per-day precompute; ~150ms per target in a serverless function with one JSON of ~5MB (profiles) and the teammate table reduced from 60MB to a compact season-franchise membership index (~2-4MB) from which teammate overlaps are derived on the fly.

Appendix: key facts used
- Jest: 68 suites passed/3 skipped; 366 passed/26 skipped; 27s.
- rankings payload 824KB/target with explanations; rank-guess uses `find` over this list each call (cache hit path).
- Real hot path latency (this machine): 1306ms cold then 135-200ms per additional target.
- 2,798 ranked concepts of 3,099 total (301 `is_guessable:false`).
