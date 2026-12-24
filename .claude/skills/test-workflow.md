# Test Workflow Skill

Execute comprehensive testing workflow for Proximo Hoops.

## Workflow

Run everything from `proximo/`.

1. Typecheck: `npx tsc --noEmit -p .`
2. Run unit tests: `npm test`
3. Run engine gates: `npm run engine:eval`
4. Run e2e tests: `npm run test:e2e`
5. Verify ranking golden set tests pass
6. Report any failures with context

## Success Criteria

- All tests pass
- No console.log statements in test files
- Golden set rankings are accurate
