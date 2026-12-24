# QA report

Honest scope: everything below was run in this sandbox. Real phones, real keyboards/IME, screen readers and real traffic were not tested.

## Automated results (final)
| Suite | Command | Result |
|---|---|---|
| Type check | `npm run lint` | clean |
| Unit/integration (data integrity, engine properties, ordinal suites, server logic, client state, search, rail layout, schedule, tokens) | `npm test` | **85 passed** |
| Browser, production build, mobile (Pixel 7) + desktop (1280x800) | `E2E_PROD=1 npm run test:e2e` | **48 passed** (24 scenarios x 2 viewports) in 2 of 3 consecutive runs; the third had 2 timing failures on a loaded sandbox (pass on retry). |
| Browser, dev server | `npm run test:e2e` | 41-42 of 44 passed in an earlier run (first-compile timeouts in `next dev`); use the production build for the real result. |
| Accessibility | axe-core (WCAG 2 A/AA) on the game screen with guesses and on the how-to dialog | no serious or critical violations |
| Dependencies | `npm audit` | 0 vulnerabilities (Next 16.4.2, Vitest 5) |
| Determinism | `git diff --quiet data/pack` after `npm run build` | identical |

## What the e2e suite proves
First-run how-to, keyboard-only guessing, accent/nickname/hyphen/apostrophe search, duplicate and no-match handling, hint order and cost wording, reveal/result/share, reload persistence, server failure and rate-limit messaging, answer absent from page and puzzle payload, future puzzles rejected, 320 px layout, no banned wording, focus kept in the search box, result announced, wrong-shape saved data recovery, search-index failure retry, two-tab idempotence, reveal-failure recovery at the guess limit.

## Independent reviews and what happened to each finding
| Review | Findings | Resolution |
|---|---|---|
| Domain (blind to algorithm), `docs/rebuild/review-domain.md` | 38 editorial errors, duplicate Jo Jo White, clipped 1970 debuts, club names in college, 40 missing players, family gaps | All factual corrections applied; duplicate merged; left-censored debuts flagged and excluded from rookie-class links; club names filtered; 39 of the 40 missing players added; family edges added. Remaining: early-1970s debuts still approximate (needs a real source). |
| Security, `review-security.md` (21 findings) | Public dev secret fallback, readable practice token, no headers, weak limiter, preview burning puzzle #1, Next advisory | **Fixed**: fail-closed secret, AES-GCM opaque 24 h tokens, CSP/nosniff/frame/referrer headers, platform-IP limiter with LRU and per-endpoint limits, body cap, handler error wrapper, preview puzzle separate from schedule, Next 16.4.2, disclaimer. **Accepted and documented**: reveal/hints are not gated server-side (a player can spoil themself; brute-forcing needs ~2,400 rate-limited calls), committed answer pools narrow future guesses after past reveals. |
| Product/UX, `review-product.md` | Far guesses silent, list hidden on phones, map unhelpful, flat zones, hidden hint cost, practice copy, weak share card | **Fixed**: contrast facts for far guesses, proximity rail on phones (half-court on wide), latest-guess card with list excluding it, re-banded zones with legend, hints named and priced, free era hint on Expert, practice copy and select, share text with closest/URL/legend-free strip, 44 px targets and 13 px minimum text, pressed state on theme toggle. **Not done**: hint pips, sorted-strip variants, tap-to-expand rows. |
| Exploratory QA, `review-qa.md` | 4 High, 8 Medium, 11 Low | All High and Medium fixed (reveal retry, two-tab idempotence, focus, storage validation, hyphen search, midnight rollover refresh, index retry, 429 message, stale streak, forced-colors, 320 px, secret). Low: hint leak, SR announcement, noscript, storage notice, repeat gap, telemetry text, StrictMode side effects and IME fixed; reveal gating, slow-API spinner polish and practice-mode persistence left as noted. |

## Final independent verification (`review-final.md`)
A fifth reviewer re-checked every prior finding against the running production build. Verdict: ready for a soft launch behind the owner's deployment after fixing one new High and a few Mediums, all fixed afterwards:
| New finding | Resolution |
|---|---|
| N1 (High): the free Expert hint re-fired on reload, tab switch and second tab, silently spending paid hints | Auto-hint is gated on the loaded game state; e2e proves one hint across reloads and tab switches |
| N3: practice/preview give-up recorded twice | Single-flight reveal |
| N4: practice and preview results counted in stats | Stats are daily-only; copy says so; e2e |
| N2: rail pins overlapped beyond four far guesses | Four lanes plus "+N" cluster pins, 32 px pins, unit-tested no-overlap |
| N5-N11 (low) | Empty path line hidden, focus returned to search after the how-to, "server unavailable" distinct message, never-silent far guesses, shorter position wording, 13 px footer, preview share label, `Retry-After` on 429 |
Still open from that review: guess list needs one scroll on phones (partly fixed), 44 px pins (32 px), no legend in the share strip, engine is weaker on style similarity (Iverson's neighbours), reveal/hint-4 ungated.

## Known issues and risks (unfixed)
1. Editorial data (honors, countries, pre-1970 careers, 396 players) was written without a primary source. Independently reviewed, not verified.
2. Early-1970s debuts for ~80 unreviewed players are approximate; those players are excluded from rookie-class links.
3. Roster ledger loses one team for players traded mid-season; 119 one-season holes were repaired heuristically.
4. Similarity weights are hand-set; the independent blind score was 87% before tuning. No human-labelled data yet.
5. `/api/reveal` for the current daily needs no prior guesses (self-spoiler only).
6. The in-memory rate limiter is per serverless instance.
7. The answer pool is 388 players (86 Standard, 109 Advanced, 193 Expert). The Standard pool repeats after ~21 weeks (the repeat guard keeps repeats at least a third of a pool apart).
8. First-load JavaScript is about 185 KB gzip, above the 150 KB target in PRODUCT_VISION (React 19 + Next runtime dominate; code-splitting the dialogs would recover ~15 KB).
9. Not tested: real mobile keyboards against the fixed dock, screen readers, real IME, colour-blind simulation, Lighthouse, load testing.

## Acceptance criteria (from the directive)
| # | Criterion | Status |
|---|---|---|
| 1 | Core gameplay works end to end | Met (e2e on production build) |
| 2 | Player database coherent and validated | Met for structure; editorial facts unverified (owner action B3) |
| 3 | Similarity engine produces defensible rankings | Partly: 87% on a truly blind set, reasons verified plausible by reviewers; needs a fresh blind set |
| 4 | Difficulty system produces fair puzzles | Partly: quality gates + simulations prove deducibility; recognizability is editorial |
| 5 | Hints meaningful | Met (reviewed, leak check) |
| 6 | Search and guessing reliable | Met |
| 7 | Responsive and polished interface | Met in emulation; real-device checks outstanding |
| 8 | Important accessibility problems addressed | Met for automated and reviewed items; screen reader testing outstanding |
| 9 | Automated tests pass | Met (85 unit + 48 browser) |
| 10 | Major bugs resolved | Met (all High/Medium from QA) |
| 11 | Performance evaluated | Met: guess ~5 ms warm (35 ms first), page load ~0.7 s, JS 185 KB gz |
| 12-13 | Independent review and fixes | Met (domain, product, security, QA) |
| 14 | Documentation reflects implementation | Met |
| 15 | Owner can run, maintain, deploy | Met on paper (OWNER_HANDOFF); not yet exercised by the owner |
| 16 | Meaningfully better than the original | Yes: explainable ranking, no answer leak, 100 MB less data to the browser, calmer UX; see GAME_DESIGN |

# Phase 2 QA (the Lineup)

| Check | Result |
|---|---|
| Unit tests (`npm test`) | 111 pass: engine, data validation, server game, gauntlet generator and scoring, client state, scoring simulation |
| E2E (`npx playwright test`, desktop and Pixel 7 projects) | 45 pass, 2 skipped (axe runs in the desktop project only), 1 flaky that passed on retry ("no forbidden words on any screen": a suggestion pick raced the search list on a cold dev server) |
| Accessibility | axe wcag2a/aa, zero violations at 390x844 and 1280x800 on: first-visit How to, title, stats, intro, empty round, open suggestions, pass-confirm, round clear (solved and passed) and final |
| Layout | No horizontal scroll at 320px on any screen (a 24px header overflow was found and fixed); input visible without scrolling after the first guesses at 390x844 |
| Secrecy | The answer name never appears in the DOM, localStorage or any /api response before solve or reveal, including after all four hints |
| Language | No "wrong", "invalid", "failed", "incorrect" or "game over" on any screen |
| Full run | A 7-round daily run with correct answers scores 4,900 (HALL OF FAME); passing all seven scores 0 (ROOKIE); 27 guesses in one round never ends it |
| Simulation | See `docs/phase2/scoring-sim-report.md`: strong players average about 2,900 of 4,900; Round 7 is solvable (about 99% within 50 guesses); brute-force guessing scores ROOKIE/STARTER |

## Independent reviews
- **UX and art critique** (`reviewer-agent`): no blockers; fixed focus order, 44px touch targets, pass-confirm focus, hint panel density, redundant labels, zone-label contradiction, tiny pixel text, sticky HUD on mobile, jersey lettering and contrast.
- **Domain review** (`data-research-agent`, `docs/phase2/domain-review.md`): fixed hint wording for players whose early careers precede the ledger, repeated team names, weak teammate clues, same-surname family clues, page-view-0 recognizability bug; added band overrides. Still open: stars excluded by the hint-quality gate, nine pre-1970 players' early teams, post-2025 active status.
- **Scoring simulation** (`qa-regression-agent`): thresholds lowered (D17); brute-force trade-off recorded (D16).

## Known issues
1. Expansion players (200) are unverified editorial data.
2. `docs/phase2/art/sprite-sheet-final.png` is stale.
3. The jersey sprite is simple pixel art; armholes read slightly odd at small sizes.
4. Real-device and real-human playtesting have not happened; difficulty and grade numbers rest on simulated players.
5. No security re-review of the new gauntlet endpoints by a separate agent has been run yet; the server design reuses the Phase 1 controls (fail-closed secret, opaque tokens, rate limits, body caps).

## Security review (Phase 2 endpoints, `reviewer-agent`)
No critical or high findings. Fixed: stale `outputFileTracingIncludes` (would have 500'd on Vercel), invalid `PROXIMO_EPOCH` now throws instead of failing closed by accident, `PROXIMO_ALLOW_DEV_SECRET` removed, saved answer cards validated more strictly. Accepted and documented: any round's answer can be fetched early with `/api/reveal` (self-spoil; the rank oracle gives the same information, so stateless gating would not help); rate limits trust platform IP headers, so run behind Vercel or a trusted proxy (otherwise a forged `X-Forwarded-For` bypasses them); request bodies are size-checked after buffering (host limit applies). Open: stream-read body cap, require `application/json`, error boundary clearing `proximo:v3:*` keys.

## Final e2e on the shipped art (jerseys, banner)
`npx playwright test`: 46 passed, 2 skipped (axe runs in the desktop project), 0 failed, including axe wcag2a/aa at 390x844 and 1280x800 on every screen, the 320px no-horizontal-scroll check, and a full 7-round run.
