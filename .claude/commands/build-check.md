# Build Check Command

Verify Next.js build succeeds.

```bash
cd proximo && npm run build
```

`npm run build` runs `data:build` first and then `next build`. Set `PROXIMO_SECRET` and `PROXIMO_EPOCH` (any dummy values locally).

If build fails:
1. Check TypeScript errors: `npx tsc --noEmit`
2. Run the tests: `npx vitest run`
3. Review recent file changes
