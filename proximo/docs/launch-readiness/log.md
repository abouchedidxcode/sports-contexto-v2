# Launch readiness log
- Start: HEAD 435e14ce (matches). No stale next/chrome/playwright processes.
- Baseline: tsc exit 0; vitest 175/175; data:validate structural high 0 (8 review-high, 13 med, 13 low); eval 114/114 holdout 29/29; scoring-sim 100 ran (log scoring-sim.log).
- Edited e2e/lineup-helpers.ts SHOT_DIR -> proximo/docs/launch-readiness/shots (previously wrote into tracked docs/phase3/shots outside allowed paths).
- 22:55 build ok (next build, exit 0). Desktop e2e (E2E_PROD=1, next start :3101): 41 passed + 1 flaky (connected7 axe 390x844: first attempt hung 180s waiting for suggestion options, retry passed in 48s). Classification: product latent race in SearchBox (stale onBlur 120ms timer closes list after refocus+fill) / not a stale test; self-heals when user types another character.
- Chain audit dev secret days 1-60 + 5 throwaway secrets: see chain-audit*.json. Text sweep: text-sweep.json. New edges: new-edges.json.
- Mobile e2e started.
- mobile e2e: 40 passed, 2 skipped (desktop-only screenshot tests), 0 failed. Started new launch specs on desktop.
- 23:4x final: desktop 55 passed, mobile 40 passed/16 skipped; 429 test passed; LAUNCH_READINESS.md written. no-secret server (pid 18880/18892/18893) killed; none left.
