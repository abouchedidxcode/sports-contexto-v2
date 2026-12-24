# Similarity Check Skill

Verify the similarity engine and data pack are healthy.

Proximo Hoops uses an explainable, pre-computed similarity engine (`proximo/engine/`), not a sentence-embedding model. See `proximo/docs/SIMILARITY_ENGINE.md`.

## Steps (run from `proximo/`)

1. `npx vitest run` - includes the golden-set and data-validation tests
2. `npm run engine:eval` - engine evaluation gates
3. `npm run data:validate` - pack and raw-input validation
4. `npm run data:fingerprint` - confirm the fingerprint matches the expected value

## Common Issues

- NaN or out-of-range scores
- Players missing from the pack or search index
- Outdated data after a season change (see `proximo/docs/DATA_FRESHNESS.md`)

## Output

Report: tests passed, eval gates passed, validation findings by severity, fingerprint.
