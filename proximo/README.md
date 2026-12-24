# Proximo Hoops v2

A daily NBA mystery-player game. Guess any player; every guess returns a proximity rank (1 = the mystery player) and the basketball reasons behind it. Rebuilt from the legacy `nba-contexto/` app (the legacy app was removed from the working tree; it is preserved on the `archive/legacy-layout` branch) with an explainable similarity engine, a reproducible data pipeline and a server that never leaks the answer.

```bash
npm install
npm run dev            # http://localhost:3000
npm test               # data, engine and server tests
npm run test:e2e       # browser tests (mobile + desktop, axe accessibility)
npm run data:build     # regenerate data/pack from data/raw + pipeline/editorial
npm run puzzles:build  # answer pools + quality report
npm run engine:eval    # fan-judged and blind ordinal suites
npm run engine:human   # gameplay simulation (human-model solver)
```

Environment: `PROXIMO_SECRET` (required in production; shuffles daily answers and signs practice tokens), `PROXIMO_EPOCH` (YYYY-MM-DD of puzzle #1, must be a Monday).

Docs: `docs/OWNER_HANDOFF.md` (start here), `PRODUCT_VISION.md`, `GAME_DESIGN.md`, `DATA_ARCHITECTURE.md`, `SIMILARITY_ENGINE.md`, `DECISIONS.md`, `ROADMAP.md`, `ANALYTICS_PLAN.md`, `QA_REPORT.md`, `BLIND_RESULTS.md`. Audit trail of the rebuild: `../docs/rebuild/`.
