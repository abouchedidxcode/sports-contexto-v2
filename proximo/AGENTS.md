# AGENTS.md - instructions for coding agents working in proximo/

**Next.js here is a new major version.** Before writing Next-specific code read the relevant guide in `node_modules/next/dist/docs/`.

## Map
- `pipeline/` data build (`npm run data:build`), editorial layer in `pipeline/editorial/`, answer pools (`npm run puzzles:build`).
- `engine/` pure TypeScript: `weights.ts` (the only tuning dial), `similarity.ts`, `ranking.ts`, `explain.ts`, `hints.ts`, `gauntlet.ts` (bands, generator, diversity), `scoring.ts`, `schedule.ts` (dates and signed tokens); `eval/` suites and simulations (`scoring-sim.ts`).
- `lib/server/gauntlet.ts` answer-holding server logic; `app/api/*` thin route handlers; `lib/client/` state, storage, sound; `components/arcade/` the UI (jersey and court sprites are data, see `docs/ART_DIRECTION.md` and `docs/PHASE2_SPEC.md`). The seven-player mode is called "Connected 7" in the UI (`MODE_NAME`) and `gauntlet` in code; chain generation is `engine/chain.ts`, relationships `engine/connections.ts`, clues `engine/carryover.ts`.
- `data/raw` frozen inputs, `data/pack` generated outputs (committed so deploys need no build-time data step). `docs/` design and QA docs.

## Rules
1. The mystery player's identity must never reach the client before reveal/solve. Add a test if you add an endpoint.
2. Never say "wrong", "invalid", "failed", "incorrect", "game over" in UI copy (an e2e test enforces it). Guesses are unlimited; a player is only ever "passed".
3. After touching `pipeline/`, `engine/weights.ts` or `engine/similarity.ts`: `npm run data:build && npm run puzzles:build && npm test && npm run engine:eval`. Weights change => bump `WEIGHTS.version` and note it in `docs/SIMILARITY_ENGINE.md` and `docs/BLIND_RESULTS.md`.
4. Do not tune to the blind suite. Add new independently authored pairs instead.
5. Editorial facts carry `editorial` provenance. Do not present them as verified.
6. Files stay under ~300 lines, no `any`, no `console.log` in app code.
7. Data builds must stay deterministic (`git diff --quiet data/pack` after `npm run data:build` must pass).
8. Do not run `next build` while another process is serving `.next` (it invalidates the running server).
9. Difficulty bands come from `npm run puzzles:build` plus `pipeline/editorial/band-overrides.tsv`. After touching hints, bands or scoring: rerun `npm test`, `npx tsx engine/eval/scoring-sim.ts 100`, and the e2e suite.
10. All art is original: no NBA, team, game or player marks. Jersey lettering is a franchise code or a number, never a real jersey number.
