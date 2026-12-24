# Contributing

Proximo Hoops lives in `proximo/`. Run everything from that folder.

```bash
cd proximo
npm ci
npx tsc --noEmit -p .
npx vitest run
npm run engine:eval
```

- Use conventional commits (`feat(scope):`, `fix(scope):`, `docs(scope):`, `test(scope):`, `refactor(scope):`).
- New logic needs tests (`proximo/tests/`). Keep the language calm: "warmer", "closer", "farther", never "wrong" or "incorrect".
- Data changes go through `npm run data:build`; the committed pack must be reproducible. See `proximo/docs/DATA_FRESHNESS.md`.
- Open a pull request against `main`; CI runs the checks above plus a build.

Report security issues as described in `SECURITY.md`.
