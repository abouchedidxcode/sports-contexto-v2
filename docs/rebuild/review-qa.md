# Proximo Hoops v2 - exploratory QA review

Scope: black-box and white-box exploratory testing of the existing `.next` build, served with `PROXIMO_EPOCH=2026-10-12 PROXIMO_SECRET=qa` on port 3203. Playwright-core 1.49 with the local Chromium. The existing `e2e/game.spec.ts` cases were not repeated. No source file was modified. Scripts and screenshots are in the session scratchpad under `.../scratchpad/qa/` (`*.mjs`, `shots/`).

Caveat: the working tree had uncommitted edits to `components/*` and `globals.css` while I tested. I tested the already-built `.next`, which may not include them. Re-run the repro scripts after the next build.

Live-clock note: the test window straddled the real America/New_York midnight (04:00Z on 2026-10-17, puzzle #5 to #6), so the rollover results are observed, not simulated.

## Bug list, ranked

Severity scale: High means a user can lose progress, get stuck, or see wrong stats. Medium means a visible defect with a workaround. Low means polish or an edge case.

### HIGH

**H1. Hitting the 12-guess limit while `/api/reveal` fails leaves the game permanently dead.**
- Repro: open the daily, then `page.route("**/api/reveal", r => r.fulfill({status: 500}))`. Make 12 wrong guesses (script `limit.mjs`).
- Expected: an "Out of guesses" card, a retry path, and stats recorded.
- Actual: the red line "Could not load the answer. Try again." appears, but there is no retry button and no input. The dock is hidden because status is `limit`, and `ResultCard` needs `state.answer`. `proximo:v2:stats` stays `null` (the game was never recorded). Reload does not recover: the persisted status is `limit` with `answer: null`, so the page is blank of controls forever. The same applies to the offline case.
- Cause: `useGame.submit` sets status `limit` and persists it before `revealInto` succeeds. Nothing re-attempts the reveal on load.
- Fix: on load, if status is `limit` or `revealed` and `answer` is null, retry the reveal. Show a Retry button on the error.

**H2. Two tabs on the same puzzle corrupt stats and state.** Reproduced with 2 pages in one browser context (`tabs.mjs`).
- Last-write-wins on the game record: A guesses Curry, B guesses Kobe, and localStorage ends with only Kobe.
- Solving the same daily in both tabs: stats went from `{played 5, streak 5}` to `{played 7, solved 7, streak 1, dist[2]=2}`. Played and solved are double-counted, and the streak was reset from 6 to 1 because `lastSolvedDaily === n-1` is false on the second record.
- A solves, B (opened earlier) clicks "show answer": the stored game is overwritten from `solved` to `revealed`, the streak resets to 0, and played becomes 7 against solved 6.
- Fix: before `finish`, re-read the saved game. If it is already terminal, adopt it and do not record. Listen to the `storage` event. Make `recordResult` idempotent per daily number (e.g. keep a set of recorded numbers).

**H3. The search box loses focus after every guess.** `document.activeElement` is `BODY` after Enter and after a mouse pick.
- The input gets `disabled={busy}` while the request is in flight, and a disabled element drops focus. `choose()` calls `.focus()` before the disable takes effect, and nothing refocuses afterwards.
- Effect: on mobile the on-screen keyboard closes after every guess, so the user must tap the field 12 times. Desktop keyboard users must Tab or click back. The existing keyboard e2e never checks focus after the guess.
- Fix: use `readOnly`/`aria-busy` instead of `disabled`, or refocus in an effect when `busy` goes false.

**H4. Valid-JSON-but-wrong-shape localStorage bricks the whole app, permanently.** (`corrupt.mjs`; plain invalid JSON is handled fine.)
- `proximo:v2:game:daily:N` set to `{}`, `[]`, `"hi"` or `{"guesses":null,...}` gives "This page couldn't load" (`Cannot read properties of undefined (reading 'length')`).
- `proximo:v2:stats` set to `{"dist":"abc"}` or `{"dist":null}` gives the same crash (`dist.slice(...).map is not a function`).
- Reload does not help. The user must manually clear site data, and a non-technical player will not know how.
- Also: the stored game `{"status":"solved","answer":null}` (or `limit`) renders "Guess 0 of 12" with no input and no card, a dead state. Stats with non-numeric fields render "NaN%".
- Fix: a shape validator (zod is already a dependency) in `store.get` callers, falling back to `fresh()` / `emptyStats()`. Add an error boundary with a "Reset saved data" button.

### MEDIUM

**M1. Hyphenated and apostrophe surnames fail with the natural typed form.** (`input.mjs`)

| Typed | Result |
|---|---|
| `karl anthony towns` | no match |
| `gilgeous alexander` | no match |
| `alexander` | no match |
| `abdul jabbar` | no match |
| `Kareem Abdul Jabbar` | no match |
| `PJ Tucker` | no match |
| `deaaron` | no match |
| `oneal` | no match |
| `Nenê` | works |

`fold()` keeps `-` and turns `'` and `.` into spaces, but tokens are matched against whitespace-split words, so `anthony` never prefix-matches `karl-anthony`. `oneal` and `deaaron` fail because the index folds the apostrophe to a space while the user types none. Players with these names are in the answer pool (Karl-Anthony Towns, Shaquille O'Neal, Giannis), so users will hit it.
- Fix: also split index words on `-`, and index a squashed-punctuation variant (`pj`, `oneal`, `deaaron`).
- Related: the display names have no diacritics ("Luka Doncic", "Nikola Jokic", "Kristaps Porzingis"). Searching with diacritics works because of NFKD folding. This is a data decision, but the answer card shows "Luka Doncic".

**M2. A tab left open across midnight keeps playing yesterday's puzzle.** Observed live across ET midnight (`rollover.mjs`).
- The header stays "PUZZLE #5" after the server moved to #6. The stale tab still guesses and reveals against #5, because the server accepts any `n <= today`. Stats were recorded against #5 (streak reset to 0 on the give-up).
- The countdown sits at "Next puzzle in 0h 00m" forever. It has no rollover handler, and the interval only clamps to 0.
- Reload correctly gives #6.
- Fix: when the countdown hits zero (or on `visibilitychange`), re-fetch `/api/puzzle` and offer "New puzzle available".

**M3. Search-index fetch failure is silent and misleading.** (`net.mjs`: abort, 404 and HTML-200 all behave the same.)
- The placeholder stays "Loading players..." forever. Typing and Enter gives the toast "No match. Try a last name.", which is false. `failed=true` is set but only rendered when `!info`, and the daily info loaded fine.
- Fix: show an error and a Retry button when the index fails. Do not emit `search_miss` while `items` is null.

**M4. The daily stats "streak" is stale for a lapsed player.** Stats `{streak: 7, lastSolvedDaily: 1}` on puzzle #5 display "Daily streak 7". The streak only resets when the next result is recorded, so the display overstates the streak. Compute the displayed streak as `lastSolvedDaily >= today-1 ? streak : 0`.

**M5. Rate limiter and its UI.** (`rate.mjs`, `fuzz.mjs`)
- 200 rapid `/api/guess` calls gave 112 OK and 88 429. The UI then says "Could not reach the game server. Your guesses are saved - try again in a moment." (hint, answer and page load are similar). That is calm but wrong for a 429, and the player gets no wait hint.
- The limiter keys on the first `x-forwarded-for` entry. 300 requests with spoofed XFF values all succeeded, so it is trivially bypassable. If a proxy sets no XFF, everyone shares the single `"local"` bucket. One bucket per IP is shared by all endpoints, including the 60/min event cap, and `buckets.clear()` at 5000 entries resets everyone.
- Many players behind one NAT (stadium, school, mobile carrier) share 120/min. Each guess costs 1 to 3 calls (guess + events).
- Differentiate the 429 message in `api.ts` (read the status, show "Too many requests, wait a moment").

**M6. Forced-colors (Windows high contrast): the selected Daily/Practice tab is indistinguishable** from the unselected one. Screenshot `shots/mode-forced.png`. The active state is only a background fill. The CSS has no `forced-colors` or `prefers-contrast` rules. Add `@media (forced-colors: active) { [role=tab][aria-selected=true] { outline: 2px solid Highlight } }`. The zone dots keep their colors; zone is also given in text, so that part is fine.

**M7. Layout at 320px (and 200% zoom): the top bar overflows.** At 320 wide the page scrolls horizontally (`scrollWidth 325 > 320`) and the theme button is clipped (`.icon-row` extends to x=325). At an effective width of 195px (390px at 200% zoom) `scrollWidth` is 325 and the rank column also overflows. The existing e2e only asserts no overflow at the default viewport. Let `.topbar` wrap, or shrink the brand/gap below 340px.

**M8. Server secret falls back to a public constant with no guard.** `usingDevSecret()` is exported but never called. If production is deployed without `PROXIMO_SECRET`, every daily answer and every practice token is computable from the repo (I forged practice tokens for all 387 pool players in the data tests, using the QA secret). Fail the build or log loudly when `NODE_ENV=production` and the secret is unset.

### LOW

- **L1. Hint 3 leaks the answer's surname.** Jerry West gives "Played college basketball at West Virginia." Found by scanning all 387 pool players; this was the only leak (`data.mjs`). Hints 1, 2 and 4 contain no name tokens. Hint 4 "Initials" reveals the name by design, and for suffix names it includes the suffix as an initial ("Michael Porter Jr." gives "M. P. J.").
- **L2. The answer for today (and any hint level) can be fetched without playing.** `POST /api/reveal {ref:{kind:"daily",n:today}}` returns the answer. `/api/hint` with level 4 works with no earlier hints. The e2e "answer never in payload" test passes, but the API is an open spoiler. It is acceptable for a casual game, but the "hints cost a position" idea is client-enforced only.
- **L3. Pre-launch preview shows a wrong countdown.** With the epoch in the future (tested `PROXIMO_EPOCH=2026-10-26` on the then-current date 2026-10-17), the page shows "Puzzle #1" and "Next puzzle in 239h 57m". The reported date of the puzzle is in the future. Preview play also writes `game:daily:1` and stats, so the streak counts preview play as launch day 1.
- **L4. A slow API (5s delay) gives no feedback.** The input clears and disables, there is no spinner or "Checking...", and focus is lost. Only the disabled hint button hints at activity. Add `aria-busy` and a visible pending row.
- **L5. Screen-reader gaps.** The result card (solved, revealed, limit) is not inside an `aria-live` region and focus is not moved, so a screen-reader user gets no announcement on finishing. New hints are also not announced. The "already guessed" Enter is silent (nothing happens, and the text stays in the input).
- **L6. JS disabled shows "Warming up..." forever.** There is no `<noscript>` message.
- **L7. localStorage disabled or over quota is silent.** The game plays, but the error text claims "Your guesses are saved". Reload loses everything, and the How-to dialog reappears on every load. Add a one-line "progress will not be saved on this device" notice.
- **L8. Practice difficulty select does nothing until "New player" is pressed**, with no hint to that effect. The mode is not persisted (reload always returns to Daily).
- **L9. Answer repeats.** Over 3000 puzzles the minimum gap between repeats of the same answer is 6 days (for example Kevin Durant at #136 and #157). The pool reshuffles per cycle with no continuity constraint, so a player can come back within a week at a cycle boundary.
- **L10. Telemetry versus its stated policy.** The event route's comment says "no guess contents beyond the player id of a missed search", but `search_miss` logs the free-text `term` the user typed (up to 40 chars). A pasted email or phone number would go to logs. JSON-escaping prevents log injection (verified with `a\nb"}{evt`).
- **L11. Code-review risks I could not verify** (the dev server would overwrite `.next`, so I did not run it):
  - `submit()` runs side effects inside the `setState` updater (`persist`, `finish`, `api.event`, `revealInto`). Under `reactStrictMode` in dev, updaters run twice, so stats and events could double-record.
  - Enter during IME composition is not guarded (`isComposing`), so a CJK or predictive-text composition commit could submit the top suggestion.

## Verified OK (no bug)

- **Search:** accents, nicknames and aliases (MJ, KD, Dr. J, Shaq, Greek Freak, Wemby, SGA, KAT, CP3), 1-char queries (empty list), 5000-char strings (about 300ms, no overflow), emoji ("LeBron 🏀" matches), whitespace and newline paste. Paste-newline: the browser strips it. Double Enter fires one request and no duplicate. Escape closes the list and keeps the text. ArrowDown reopens it. Tab and Shift+Tab are sane.
- **Mobile keyboard emulation (390x420 and 390x300):** the suggestion list stays usable (193px and 138px tall, scrolls, does not leave the viewport).
- **Reload at each stage:** the playing game and hints, the solved result card and the revealed result card all persist and render the same. After solving, the dock is gone, so the user cannot keep guessing. The answer is solved and recorded once.
- **Daily/Practice switching:** repeated switching shows no state leak either way, and starting "New player" mid-game does not touch daily or stats. An abandoned practice game is not counted.
- **12-guess limit (happy path):** the answer card is revealed with "Out of guesses", stats are `played 1, solved 0`, recorded once, and survive a reload.
- **Hints:** 4 then "No hints left", persisted across reload. Server-side level 0 and 9 give 400, level 5 gives `no-such-hint`.
- **Stats math** (`streak.ts`): consecutive solves, skipped day resets to 1, daily loss resets to 0, practice solves and losses leave the streak untouched. The only streak wrong case is the two-tab double-record (H2).
- **Time engine** (`sched.ts`, tsx):
  - `etDate`, `dayNumber` and `endOfPuzzleIso` are correct across 2026-11-01 (fall back; puzzle ends at 2026-11-02T05:00Z, a 25-hour day) and 2027-03-14 (spring forward; ends 2027-03-15T04:00Z).
  - For n=1..1500, `endOfPuzzleIso(n)` is exactly the ET midnight boundary every time (0 bad).
  - Before the epoch, `dayNumber` is 0 or negative and `todayNumber` clamps to 1. `tierForNumber(0)` and `tierForNumber(-1)` are valid.
- **Engine data:**
  - 387 of 387 answer-pool players solve end to end (`solved:true, rank:1, zone:target`), and all four hints exist. Hint 5 returns 400.
  - 180 random guesses against 3 fixed targets (Curry, Jordan, Durant): zero `undefined`/`NaN`/`null`, zero duplicated chips, zero chips containing the target's name or surname, and `guessName` always matches the index.
  - Zone boundaries: 10 is paint, 11 is midrange, 50 is midrange, 51 is three, 200 is three, 201 is backcourt, 600 is backcourt, 601 is far. Zones matched ranks on every sample.
  - Reason grammar is clean ("Both played for the Warriors and Nets", "Teammates: Bulls 1991-95", "Same rookie class (YYYY)").
  - Answer cards: every pool card has valid name, years (`YYYY-YYYY|present`) and teams, with no duplicate teams. The honors note always ends "(editorial, unverified)", and no card claims honors without that tag.
- **API fuzz:** 20+ malformed bodies and refs (non-int `n`, string `n`, `__proto__`, 121-char id, tampered or truncated tokens, bad JSON, empty body, GET) return clean 400 or 405.
- **Layout:** no overflow at 360, 390, 640, 768, 1280 and 1920. Long names ("Shai Gilgeous-Alexander", "Karl-Anthony Towns", "Giannis Antetokounmpo") truncate or wrap correctly in suggestion rows and guess rows. Dark mode renders correctly. `prefers-reduced-motion` stops the pulse animation (`animation-name: none`). The last guess row is not hidden behind the fixed dock at the end of the page (50px clearance at 390x700).
- **Offline:** guess, hint and reveal fail gracefully with a message, the game state is intact, and play resumes on reconnect. Practice requests behave the same.

## Coverage summary

Tested: everything in the brief's Input, State, Time, Network, Data and Layout lists, except the items below.

Could not test or only partly tested:
- **Real devices:** a real on-screen keyboard, real IME, and mobile Safari. I emulated viewport shrink and synthetic composition events only.
- **Browser zoom:** emulated through narrow CSS widths (195px and 640px), not real zoom.
- **React StrictMode double-invocation:** needs a dev server, which I avoided because it would overwrite `.next`. Flagged as L11.
- **Rollover with a tab open across DST:** unit-tested the engine only, since the real DST dates are weeks away. The ET-midnight rollover itself was observed live.
- **Real Windows high-contrast:** emulated with Playwright `forcedColors: active`.
- **Print, multi-origin cookies, service worker:** none exist or were not in scope.
- **Concurrent load:** only the single-instance in-memory limiter. Multi-instance serverless limits cannot be tested locally.

Servers started for this review (ports 3203 and 3204) were stopped by PID.
