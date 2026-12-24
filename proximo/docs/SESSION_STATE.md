# Session state (for resuming work)

Branch: `claude/proximo-phase2-arcade` in `crock33/sports-contexto` (Phase 1: `claude/happy-pascal-kpphc9`, draft PR #64, untouched). App: `proximo/`. Legacy app: removed from the working tree later; preserved on the `archive/legacy-layout` branch.

## Done (Phase 3: Connected 7; see PHASE3_PLAYTEST_SUMMARY.md, DECISIONS D23-D36)
Chain generator, carryover clues, board, review, How to play, adaptive title, final network, unit and e2e suites passing. Draft PR only; not deployed or merged.

## Done (Phase 2)
Seven-player Lineup engine, server API, client state with resume, scoring, hint ladder, NBA Jam court UI with jersey sprites, 200-player expansion, scoring simulation, domain review, UX critique and fixes, new e2e suite, docs.

## Not done / next actions
1. Owner playtest; recalibrate grades, hint cost and band overrides (see OWNER_HANDOFF Phase 2 section).
2. Verify expansion players and pre-1970 careers against a primary source.
3. Open a PR for `claude/proximo-phase2-arcade` when the owner is ready (not opened yet). Never merge or deploy without the owner.
4. Regenerate `docs/phase2/art/sprite-sheet-final.png` (stale: shows the old silhouette and jersey).
5. Roadmap items in `ROADMAP.md`.

## Commands to resume
```bash
cd proximo && npm install
npm run data:build && npm run puzzles:build     # then check git status of data/pack
npm test                                        # 111+ unit tests
npx tsx engine/eval/scoring-sim.ts 100          # scoring and difficulty simulation
npx playwright test                             # e2e (stop any other `next dev` in this folder first)
PROXIMO_EPOCH=2026-10-12 npm run dev            # local play
node preview/build.mjs out.html                 # single-file in-page preview
```
Never run `next build` while another process serves `.next`. Do not use `pkill -f` with a pattern that appears in your own command line.

## Environment notes
No network access to NBA.com, Basketball-Reference or Wikipedia: all data is the legacy snapshot plus the editorial layer (editorial facts are unverified).
