# Proximo Hoops v2 - Final independent verification

Verifier: independent (did not build it, did not modify any existing file). Date: 2026-10-17 (real clock 04:20-04:45Z, so daily #6, **Expert**, answer John Paxson; I used /api/reveal to learn that and then played the UI).
Build under test: existing `.next` (BUILD_ID 04:13Z, newer than all sources except `data/pack/sim-detail.json`, which is not served), Next 16.4.2, production mode. Servers: 3301 (secret set, epoch 2026-10-12), 3302 (`env -u PROXIMO_SECRET`, NODE_ENV=production), 3303 (epoch 2026-12-07, preview). All killed by PID at the end.
Screens: `docs/rebuild/screens-final/` (m-* 390x844 @2x, w320-*, d-* 1280, dark390-*, q-* QA repros, p-* preview, r-* rail stress, s-* no-secret).
Tools: Playwright-core 1.49 + system chromium (emulated phone, not real devices), curl, `npm audit`, `vitest`, `engine/eval/explore.ts`.

## 0. Honest scope

Tested: everything in sections 1-5 below, live against the production build. `npm test`: 83 passed. `npm audit`: 0 vulnerabilities.
Not tested: real iOS/Android keyboards vs the fixed dock, screen readers, real IME, colour-blind simulation, Lighthouse, load beyond 200 sequential curls, a live ET-midnight rollover (logic read + DST/transition check only; the server clock cannot be moved), multi-day streaks, Sat/Sun difficulty other than today's Expert (practice used for the other tiers only lightly), and `navigator.share`. The e2e suite was not re-run (the author's claim of 44 passing is unverified by me).
Caveat: today is an Expert day, so my daily play was against the hardest tier; Standard/Advanced were only sampled through practice and the engine neighbours.

## 1. Product review complaints (P1-P12)

| # | Original complaint | Status | Evidence |
|---|---|---|---|
| P1 | Far guesses teach nothing / franchise reason next to hopeless rank | **Mostly fixed** | Far guesses now carry a dashed "contrast" chip: "Different eras: their careers never overlapped" (LeBron #1797, Curry #789, Lowry #821, Embiid #2431 vs Paxson, all factually right), "Different position group: big man ..." (Kareem #686, Ewing #361), "Not the same position group (this guess is a forward)". Franchise reasons are now labelled "(in different eras)" (Tony Parker #528, Rose #507). Remaining: Gary Payton (#433, a 90s guard) returned no reason at all; the big-man wording "versus the mystery player's group" reads awkwardly; on Expert every far guess shows the identical era sentence so five in a row add nothing after the free era hint. |
| P2 | Mobile: guess list hidden, map dominates | **Partly fixed** | Map is gone on phones, replaced by a ~206 px proximity rail (`m-05`, `dark390-7guesses`). After 8 guesses at 390x844 the first list row shows only its top half above the dock; at 320x640 the list is not visible at all and the latest card is half under the dock (`w320-7guesses`). The list is reachable by one scroll and the last row is no longer hidden (`m-06`, `dark390-scrolled`), and the latest guess is no longer duplicated in the list. But "list visible without scrolling" is not achieved: rail 206 + latest card 126 + hints (up to 4 stacked boxes) + dock 122 still eat the viewport. |
| P3 | Practice token contains the answer | **Fixed** | Token is 115 chars of base64url with no `.` section; decoded to 86 bytes of binary noise, no ASCII (AES-GCM). Tampered token returns `bad-token`. |
| P4 | Map decorative / dots unlabelled / pile at walls | **Partly fixed** | Phone: replaced by labelled numbered pins (good, pin jump scrolls and ring-highlights the row, `m-06`). Desktop 1280 still uses the old half-court with unlabelled, random-angle dots that stack on the left wall (`d1280-7guesses`); unchanged by design. Pins are 28 px high (below the 44 px the brief wanted), and the rail breaks down with many far guesses, see N2. |
| P5 | Hint cost invisible | **Fixed** | Button reads "Hint 2: Teams / counts in your share"; first Expert hint says "free" (practice Expert verified: hint 1 auto-applied, share shows hints-1). Category named before spending. See N1 for a bug in the free hint. |
| P6 | Zone bands flat / "Backcourt" / no legend | **Fixed** | Six bands with legend and rank ranges in How to play: At the rim 2-5, In the paint 6-15, Mid-range 16-40, Three-point line 41-120, Deep 121-400, Far end 401+. #20 and #78 render in different colours. (`m-01b-howto`) |
| P7 | "Guess N of 12" confusion / counter after game | **Fixed** | "5 guesses left", then "Solved in 8" / "Answer shown" after the game. |
| P8 | Accessibility gaps | **Mostly fixed** | DOM audit at 390: no text under 13 px except the two 12.5 px footer paragraphs; all buttons/tabs/select/input >= 44 px except rail pins (28 px). Theme toggle has `aria-pressed` (verified toggling). Live region now reads "Name: rank N, zone. reasons". Dots still colour-coded only on desktop. After closing the first-run how-to dialog, focus drops to the body (first Tab lands on the document, not a control). Not tested with a screen reader. |
| P9 | Practice copy leaks daily framing | **Mostly fixed** | Practice says "Who is the mystery player?"; select is labelled "Next player:" and styled. Changing it still does not start a round (needs "New player"), but the label now says "Next". No on-screen "doesn't affect streak" line outside the How-to. Practice solves/give-ups do change Played/Solved/guess distribution (see N3). |
| P10 | Share/result weak | **Fixed** | Clipboard text: `Proximo Hoops #6 · Expert / Solved in 8 (closest miss #2) · 3 hints / 🟥🟪🟪⬜⬜⬜🟨🟩 / http://localhost:3301` and for a give-up `Answer shown after 2 (closest #2)`. URL included, hint count (free hint excluded) correct, no "Not solved" string. Result card has "Your path: #2 -> #78 -> ... -> #1" and streak line. No legend for the emoji strip (still unexplained to a recipient). Stats dialog now shows 5 rows instead of 12 zeros. |
| P11 | Search edge cases | **Mostly fixed** | Verified: "karl anthony towns", "gilgeous-alexander", "o'neal/oneal", "de'aaron", "greek freak"/"the greek freak" (Giannis), "wemby", "nene" (shows Nenê, accents now kept), "ja mor". Dropdown shows "+N more: keep typing". Team column is still first franchise in some rows (not re-audited). |
| P12 | Reasons plausibility | **Partly** | Spot checks right ("Teammates: Bulls 1985-94" for Jordan/Paxson, "Same rookie class (1983)" Doc Rivers, Notre Dame for Laimbeer). List rows still truncate long reasons with an ellipsis ("Different eras: their careers neve..."). The Tatum/Westbrook style weighting oddity was not re-audited. |

Visuals checked by eye: light 390 (m-05), dark 390 (dark390-7guesses; clean, rail pins legible, zone colours distinct and AA-looking), 320 (no horizontal scroll, scrollWidth 320, latest card partly under dock), desktop 1280 light and dark (centered 528 px column, how-to and result fine).

## 2. Security

| Item | Result |
|---|---|
| Unset secret + production | **Refuses.** On 3302 every real request (`/api/puzzle`, guess, practice...) returns 500 `{"error":"server-error"}`; stderr logs "PROXIMO_SECRET is not set (min 16 characters). Refusing to serve puzzles with a public secret." The page renders and says "We could not load the game. Check your connection and refresh." (misleading but safe). Malformed bodies get 400 before the secret check (harmless). |
| Practice token | Opaque ciphertext, tamper -> `bad-token`. |
| Headers (curl -I /) | CSP (default-src 'self', no eval in prod, frame-ancestors 'none'), nosniff, Referrer-Policy, X-Frame-Options DENY, Permissions-Policy present on pages and on API responses incl. 429. No x-powered-by. No HSTS (platform concern). `/` still `s-maxage=31536000` (S16, low, unchanged). |
| Future puzzles | `n=7`, `n=100` -> 400 `puzzle-not-available` for reveal; preview server rejects n=1. |
| Body cap | 10 KB JSON -> 400 `bad-request`. |
| Rate limit | 200 sequential guesses: 89 x 200, 111 x 429 (limit 90/min/IP). 429 response has **no Retry-After or RateLimit headers**. `X-Forwarded-For: 9.9.9.9` spoof is accepted as a new client (documented, only safe on Vercel). `text/plain` content-type still accepted by POST handlers (S9 low, unchanged). |
| Accepted risks re-confirmed | `/api/reveal` for today's daily works with zero guesses; `/api/hint` level 4 works first. Self-spoiler only, documented. |
| `npm audit` | 0 vulnerabilities. |

## 3. QA repro results (review-qa.md)

| Finding | Status | Evidence |
|---|---|---|
| H1 limit + reveal failure | **Fixed** | 12 guesses with /api/reveal 500: "Show the answer" button + calm error; clicking it shows "Out of guesses" card and records stats (played 1). Reload with reveal restored auto-recovers (result card, no button). `q-01`, `q-02`. |
| H2 two tabs | **Fixed** | B adopts A's guess; both finishing records the result once (`played:1, recorded:[6]`); A adopts B's give-up. But see N1 (second tab burns a hint). |
| H3 focus after guess | **Fixed** | `document.activeElement` is the search input after Enter and after a click pick. |
| H4 wrong-shape localStorage | **Fixed** | Shape-garbage for game, stats, recorded, theme, practice-info: app loads, guess works, stats dialog opens, no page errors; a "solved" record with a bad answer object falls back to a playable game. |
| M1 hyphen/apostrophe search | **Fixed** | see P11 list. |
| M2 midnight rollover | **Fixed by code reading, not observed live** | `GameShell` polls every 30 s and on `visibilitychange`; refetches `/api/today` once `Date.now() > nextResetIso` and swaps the daily plus a "new daily is live" toast. `etDate` verified across 11/1 DST end (04:00Z vs 05:00Z boundaries correct). Residual: `autoHint` ref in `Game` is not reset when `info` changes, so a rollover into an Expert day in an already-mounted tab might skip the free hint (only matters if the Game instance is reused; not tested). |
| M3 index failure | **Fixed** | Aborted `search-index.json` shows "The player list did not load. TRY AGAIN"; retry loads the box. |
| M4 stale streak | **Fixed** (via `effectiveStreak`, read in code) | not exercised in browser. |
| M5 429 message | **Fixed** | "Too many requests in a short time. Wait a few seconds and try again." and the guess is not lost. |
| M6-M8 forced colors / 320 / secret | 320 and secret **Fixed**; forced-colors not rendered. |

## 4. New issues found (fresh exploration)

| ID | Sev | Issue | Repro / evidence |
|---|---|---|---|
| N1 | **High** | **Free Expert hint is re-triggered on every remount and burns paid hints.** The auto-hint effect in `Game.tsx` runs while `useGame` state is still the empty initial state, so it fires `getHint()`, which then computes the next level from the *loaded* state. Result: on an Expert daily with zero guesses, each reload, Practice->Daily tab switch, or second browser tab reveals and records one more hint. Observed: load = 1 hint; Practice then Daily = 2 hints (`REQ hint level 2`); reload = 3 hints; a second tab opens with 2. A player who reloads before their first guess gets "3 hints" in the share and spoilers they did not ask for. Hits every Saturday daily and every practice Expert. Fix: gate the effect on a `loaded` flag from `useGame` (set after `loadSaved`), and/or only auto-hint when `saved` is null. |
| N2 | Medium | Rail pins overlap and become unreadable once more than four pins compete for the far end: lane fallback is lane 3 with no collision check. 8 guesses: "821" hidden behind "1.8k"; 11 guesses: 27 overlapping pairs, a stack of "2.4k" pins (`r-01-rail-11far.png`, `m-05`). Common on Expert where most guesses are far. Fix: more lanes or wrap, or cluster far pins ("5 guesses beyond 800"). |
| N3 | Medium | **Give-up double-records (practice and preview).** `giveUp()` sets status `revealed` without setting busy, so the "retry reveal on load" effect also fires `revealInto`; both call `finish()`. The daily is protected by the `recorded` list, practice/preview (number null) is not: one practice give-up = Played +2 (verified in two sessions). Also two `game_gave_up` events per daily give-up. |
| N4 | Medium | **Preview/practice results still count in stats.** The claim "preview never counts toward stats" holds for streak and daily-recorded list, but a preview or practice finish increments Played/Solved and the guess distribution (3303: played 2 after one preview give-up; the daily guess-distribution can be polluted by practice solves). Copy says practice "never touches your streak" so streak-wise accurate; "stats" claim is not. Preview share text says "Proximo Hoops practice - Standard" (no "Preview"). |
| N5 | Low | Result card shows an empty "Your path:" line when the answer is revealed with zero guesses. |
| N6 | Low | After closing the first-run how-to, keyboard focus is on the body, not restored to a control. |
| N7 | Low | No `Retry-After`/RateLimit headers on 429; limiter keyed on spoofable XFF off-Vercel (known). Content-Type not checked on POSTs. |
| N8 | Low | When the server is misconfigured (no secret) the user message is "Check your connection and refresh", which sends them the wrong way. Fine for a launch blocker but worth a distinct state. |
| N9 | Low | The 12.5 px footer disclaimer and 28 px pins miss the stated 13 px / 44 px floors. |
| N10 | Low | Gary Payton (#433, same-era guard) returned no reason chip: a far, silent guess survives for some players. |
| N11 | Low (copy) | "Different position group: big man versus the mystery player's group" and "Not the same position group (this guess is a forward)" are stilted; the first is also redundant once hint 1 states the position. |

## 5. Engine sanity (8 targets via `explore.ts`, as a basketball fan)

- **Stephen Curry:** Klay, Durant, Draymond, Seth Curry, Iguodala, Looney, Dell Curry, Wiggins, Livingston, Harden. Very good. Mild oddities: Reggie Williams at #23 (shown with "(2009)" disambiguation), Chris Paul #22, Jason Kidd #555 (a PG who is nothing like him is rightly far).
- **Jrue Holiday:** Aaron and Justin Holiday #2-3 (family; fine), Tyreke Evans, Jodie Meeks, Brook Lopez, Anthony Davis, Derrick White, Giannis #16, Middleton. Credible (teammate heavy).
- **Tim Duncan:** Parker, Robinson, Ginobili, Bowen, Kawhi, Horry, Malik Rose, Dirk, Kobe, Garnett. Excellent.
- **Dirk Nowitzki:** Nash, Kidd, Vince Carter, Marion, Terry, Duncan, Shawn Bradley, Nájera, Harris, Dampier. Excellent (Mavs teammates plus rivals). Garnett at #17 would be higher for a fan.
- **Allen Iverson:** Mutombo, Eric Snow, Carmelo, McKie, Kobe #6, Ollie, Nash, Webber, Ray Allen, Korver. Mutombo at #2 and Korver at #11 are pure teammate artifacts; a fan expects Kobe, Wade, T-Mac, Marbury earlier. Weakest of the set.
- **Kawhi Leonard:** Parker, Paul George, Harden, Duncan, Ginobili, Danny Green, Aldridge, Cory Joseph, Westbrook. Good (Harden/Kawhi as Clippers teammates is correct).
- **Nikola Jokic:** Murray, Aaron Gordon, Gary Harris, DeAndre Jordan, Westbrook, Barton, Plumlee, Lyles, Giannis #10, Embiid #11. Good; MVP-tier peers present.
- **Dennis Rodman:** Dumars, Jordan, Pippen, Isiah, Salley, Harper, Robinson, Laimbeer, Kukoc, Aguirre. Very good (Pistons + Bulls).
Pattern: strong on team/era, weak on "style" similarity (Iverson-type scorers, Payton with no reasons). Fine for a daily game; expect fan complaints mainly on teammates-of-stars ranking above peer stars.

## 6. Verdict

**Soft launch behind the owner's deployment: yes, after fixing N1 (and ideally N3/N4), which are small code changes.** Security is in genuinely good shape (fail-closed secret, opaque tokens, headers, caps, 0 vulns). All High/Medium QA repros pass. The product fixes are real: rail, zones, priced hints, contrast facts, share text, result path. The remaining blemishes are polish (rail overlap, guess list still needs a scroll) except N1, which silently charges and spoils hints on Saturdays and on any reload before the first guess, exactly the day the game is hardest and the share count is being compared.

Five most valuable remaining improvements:
1. Fix N1 (gate auto-hint on loaded state / only when no saved game) and add an e2e: reload and tab-switch on Expert keep exactly one hint.
2. Fix N3/N4: do not record practice/preview into daily stats (or give them separate counters), and make give-up single-shot.
3. Make the rail collision-proof (clustering or more lanes) and 44 px pins; also give the 320-wide case a smaller rail so the latest card clears the dock.
4. Put a compact "closest so far / last guess" bar above the dock and collapse stacked hints into one block so the guess list is visible without scrolling on a phone.
5. Teach more with far guesses on Expert: vary contrast facts (era gap size, "longer/shorter career", conference), never leave a silent far guess, shorten the position wording; then add a legend line to the share text and a distinct "server misconfigured" state.
