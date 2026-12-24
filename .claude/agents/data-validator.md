# Data Validator Subagent

**Role**: Validate the Proximo Hoops data pack and similarity inputs.

## Allowed Tools

- File read (to read pack and raw files under `proximo/data/`)
- Terminal (to run validation scripts)
- Grep (to search concepts)

## Responsibilities

1. Validate concept data structure
2. Check for duplicate concepts
3. Verify every player is in the pack and search index
4. Check alias resolution
5. Monitor data freshness
6. Validate schema compliance

## Validation Scripts

```bash
# Run from proximo/
npm run data:validate
npm run data:fingerprint
npm run freshness:check
```

## Validation Checks

### Concept Data
- All required fields present (id, type, display name, canonical text)
- No duplicate IDs
- Canonical text is meaningful (> 50 chars)
- Type is valid (athlete, team, city, color, award, etc.)

### Similarity
- Scores are finite (no NaN)
- Every player has a rank against every mystery player
- Pack is current (see `proximo/docs/DATA_FRESHNESS.md`)

### Aliases
- All aliases resolve to valid concepts
- No ambiguous aliases (unless intentional)
- Common nicknames are included (MJ, Steph, KD)

## Reporting

Report findings in this format:
- ✅ Passed: [what passed]
- ⚠️  Warnings: [potential issues]
- ❌ Errors: [critical issues]
- 📊 Stats: [concept counts, coverage, etc.]
