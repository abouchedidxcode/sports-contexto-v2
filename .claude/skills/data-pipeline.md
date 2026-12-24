# Data Pipeline Skill

Rebuild and validate the Proximo Hoops data pack.

## Read first

- `proximo/docs/DATA_ARCHITECTURE.md`
- `proximo/docs/DATA_FRESHNESS.md`
- `proximo/pipeline/editorial/README.md`

## Entry points (run from `proximo/`)

- `npm run data:build` - rebuild `data/pack` and `public/data` from `data/raw` and `pipeline/editorial`. Deterministic: a second run must produce no diff.
- `npm run data:validate` - validation report over the built pack and raw inputs.
- `npm run data:fingerprint` - print the chain fingerprint (the committed pack currently prints `295fb0e280c2e07c`; any change must be deliberate and reviewed).
- `npm run freshness:check` - Basketball-Reference freshness check (be polite; see DATA_FRESHNESS.md).
- `npm run engine:eval` - engine evaluation gates.

`pipeline/ingest-legacy.ts` is a one-time snapshot of the old app and cannot run on this branch (the old app lives on the `archive/legacy-layout` branch). Its output is frozen in `data/raw`.

## After a data change

1. `npm run data:build`, then confirm only the intended files under `data/pack` and `public/data` changed
2. `npm run data:validate`
3. `npx vitest run` and `npm run engine:eval`
4. Record the new fingerprint if the pack changed on purpose
