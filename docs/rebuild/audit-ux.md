# Legacy UX / QA Audit - Proximo Hoops (nba-contexto)

Date: 2026-10-17. Branch claude/happy-pascal-kpphc9. Screens: `docs/rebuild/screens-legacy/` (m-* = 390x844 @2x, d-* = 1280x800). No repo files were modified.

## 1. What I tested and how

- `npm run dev` (Next 16.3.2, Turbopack) with NO Supabase env vars. It ran fine and fell back to local JSON. Today's puzzle #290 (Paul George) came from `/api/puzzle`; rankings from `/api/rankings?target=...`.
- Chromium via playwright-core (installed in scratchpad), mobile (touch, DPR2) and desktop.
- Played: first load, How To, autocomplete (many queries), 8 guesses, hint modal, Stats, Menu, Games, reload mid-game, win (Paul George), give up, share (clipboard text verified).
- NOT tested: production build timings (dev server only, so JS size and cold compile are not representative), real iOS/Android keyboards (virtual keyboard vs dropdown overlap unverified), screen readers (ARIA checked by DOM only), the native `navigator.share` sheet, Supabase-backed mode, multi-day stats, Lighthouse scores (not run; observations below are manual), colour-blind simulation, `prefers-reduced-motion` behaviour, hint reveal flows after clicking REVEAL, duplicate-guess handling.

## 2. Performance and payload (dev mode, localhost, flattering latency)

| Item | Result |
|---|---|
| First load | 7.9s cold (Turbopack compile, dev-only), 0.9s warm. FCP 7.7s cold / 0.76s warm. Not a production number. |
| `all-embeddings.json` (36 MB) | NOT downloaded by the browser (server-only). Good. |
| `teammate-relationships.json` (60 MB), `player-season-team.json` (4.8 MB) | NOT downloaded by the browser (server-only). Good. |
| `/data/concepts/all-concepts.json` | 7.5 MB raw, 1.08 MB gzip, downloaded on first load to power autocomplete. Requested twice (second is a cache hit, but it is a double fetch). |
| `/api/puzzle` | Called twice per page load. |
| First `/api/rankings` | ~3.0s (server cold-loads embeddings), then ~7ms. The first guess of the first visitor after a deploy pays this. |
| Console errors / failed requests | Only the Vercel analytics script (blocked by sandbox proxy, environmental). No app errors or hydration warnings. |
| Horizontal scroll | None at 390px. |

Verdict: embeddings/teammate graphs stay server-side (correct boundary). The 1 MB gz autocomplete index is avoidable, and the double fetches are bugs.

## 3. First 10 seconds

Screen shows: title + BETA pill, "GAME #290 TODAY / GUESSES 0", four brown buttons (HOW TO / STATS / GAMES / MENU), input "GUESS A PLAYER", a greyed "HINT - UNLOCKS AT GUESS 5" bar, a large "FIND TODAY'S MYSTERY PLAYER" card holding a "?" in a CRT box, then "STUCK? REVEAL THE ANSWER / GIVE UP" (m-01, d-01).

- A first-time user cannot tell what a guess does or what rank means. No one-line promise, no example. How To did not open automatically in my fresh session (it is opt-in); its text is four dense paragraphs with no example (m-10).
- Roughly half the first screen is chrome. The input is third; the empty-state card is dead space with a "?".
- Mobile layout bug: "HOW TO" and "STATS" labels collide ("TOSTATS") in the 4-up button row at 390px (m-01).
- Desktop: a 440px column floating in a 1280px blue void; no use of space (d-01).
- A loud red GIVE UP button is visible before the user has made one guess.

## 4. Information hierarchy and the guess list

- Each guess is a ~150px card on mobile (name, temperature pill, 8-segment bar, rank, delta arrow, two-bullet "WHY THIS RANK" box). Eight guesses = about four phone screens (m-07b). Progress cannot be scanned.
- The latest guess is pinned at top, then the sorted list below repeats it (visible duplicate card in mid-game and on win). Reads as a bug.
- The rank number (the real game signal) is small in a left gutter; the pixel-font name is larger and wraps to two lines ("LeBron / James"). Rank should be the hero.
- Sort by best rank is right, but there is no "closest so far" summary and no sense of distance to #1.
- The HOT/WARM/COOL/COLD pills under "YOUR GUESSES" look like filters but are a static legend.
- Delta arrows are colour+glyph only and ambiguous: "#160 up-triangle 464" next to a red COLD pill (m-07). No words ("closer than last guess").
- "WHY THIS RANK" gives real basketball facts ("Teammates (Clippers)", "Both played for Thunder"). It is the best idea in the product but is rendered in ~10-11px low-contrast text on every card, and "Same era (N seasons)" repeats on almost every card, diluting it.
- Band calibration: #62 reads COOL and #94 COLD-adjacent even though they are inside the top ~1% of a ~13k pool; labels will feel off.

## 5. Autocomplete quality (queried live)

| Query | Results | Verdict |
|---|---|---|
| `lebr` | LeBron James, Damion Lee, Maxi Kleber, Briante Weber, Clifford Lett, Courtney Lee... | Top hit right; the rest is fuzzy noise |
| `curry` | Stephen, Seth, Dell, Eddy, Jameson, Michael Curry, then Jerry West, Larry Bird, Jamal Murray, Rick Barry | Unrelated stars appear via fuzzy match |
| `steph` | Stephen Curry, Stephon Castle, Alex Stephenson, Joe Stephens... | OK; no obvious popularity weighting |
| `lebron jmaes` | LeBron James | Typo tolerance good |
| `KD` | Kevin Durant | Alias works |
| `Giannis` | Giannis Antetokounmpo, Georgios Papagiannis | Good |
| `Jimmy Butler` | "JIMMY BUTLER III" only | Display name carries a suffix users never type; guess card also shows "III" |
| `zzzq` | "NO MATCHES - CHOOSE A PLAYER FROM THE LIST" | Acceptable wording, but no list exists at that moment |

- Rows are ALL CAPS names with a ball icon. No team, years, position or headshot, so namesakes and eras cannot be told apart.
- Mobile dropdown (m-03) shows ~4 rows and clips the fifth mid-row with no scroll affordance.
- Enter picks the highlighted row (first by default); arrows work; Esc closes. No clear button, no Tab-accept.
- `guessedIds` prop is unused in the input bar (`_guessedIds`), so already-guessed players are not flagged in the dropdown (code reading; duplicate guess not exercised).

## 6. Language rules (CLAUDE.md: never wrong / invalid / failed / incorrect)

User-visible violations:
- Receipt row "BEST WRONG RANK" (`components/CompletedGameModal.tsx:182`), shown on win and give-up (m-17, d-07). Helper is named `getBestIncorrectRank`.
- Tone mismatch with "calm daily puzzle": "PLAYER 1 WINS!", "GAME OVER", "YOU GAVE UP!", share line "Gave up after 3 guesses".
- Error-path strings in code: "Failed to initialize game", "Last-resort reveal failed.", "Invalid puzzle number", "Something went wrong" (only visible on errors; not triggered in my run).
Compliant: "Correct answer!", HOT/WARM/COOL/COLD, "closer", "COPIED!" / "CAN'T COPY".

## 7. Hints, give up, win, share, stats, reload

- Hint bar is a dead 60px strip for five guesses. After guess 5 it becomes "HINT" with no stated cost. The hint modal (m-12) mixes colour emoji (basketball, mortarboard, trophy, calendar, abc, SOS) with pixel icons; TEAM has REVEAL, other rows are padlocked with no unlock rule; "LAST RESORT" with TOP 50 / TOP 25 @10 / TOP 10 @15 is a confusing ladder and the penalty is not explained.
- Give up has a confirmation dialog ("This cannot be undone") - good. Esc closes modals.
- Win modal (m-17): trophy, "PLAYER 1 WINS!", receipt, big yellow PLAY AGAIN, SHARE, HISTORY, PLAYER RANKINGS, SEE YOUR PATH, FEEDBACK. Six actions, no answer showcase, no path preview, no celebration. PLAY AGAIN as primary on a daily puzzle undercuts the "one a day" idea.
- Share (clipboard verified, give-up case): `Proximo Hoops #290 / Gave up after 3 guesses / yellow-yellow-red squares / https://playproximo.com`. Compact and Wordle-like, but squares encode bands only, not rank or order quality. Win-format share not captured.
- Stats (m-13): four numbers (streak, longest, wins, avg). Menu: Settings, Send Feedback, What's New, Data & Methodology. Games (m-15): archive list with 4 text fragments per row.
- Reload mid-game restored the 5 guesses correctly.

## 8. Accessibility

- Input has `aria-label`, `aria-autocomplete`, `aria-activedescendant`, but no `role="combobox"`; options are `<button role=option>`. Zero `aria-live` regions on the page (new guesses and ranks are not announced; only the no-match node is live). No `<main>` landmark; one `h1`; `lang=en`.
- Modals: `role=dialog aria-modal aria-labelledby`, labelled Close button, Esc works - good. Nav buttons have good aria-labels (Statistics, Past Games, Reveal the answer).
- Keyboard: after the input, HINT is the first stop, then each guess card's profile link, then Give Up, footer. Operable, but the pixel buttons show no distinct focus ring (3D shadow only) and the input's double blue frame is the same at rest and at focus.
- Tiny text measured in DOM: BETA 6px, TODAY 7px, temperature pills 10px, nav labels 11px, footer 11px. COLD pill is white on #ff5353 at 10px (about 3.2:1, fails AA). Disabled hint text and "GAME/GUESSES" labels are dim.
- CRT scanlines/glow reduce legibility of the pixel font; an effects settings exists. Reduced-motion handling not verified.
- Touch targets mostly fine (nav ~58px, modal close ~44px).

## 9. Visual identity critique

Brown wood-panel arcade cabinet, neon blue, CRT pixel type, "PLAYER 1 / GAME OVER". It is cohesive and has character, but:
- It says retro videogame, not basketball. The only basketball cues are a small ball icon in the dropdown and a 5 KB `nba-jam-court.webp`; the brown reads as 80s furniture, not hardwood.
- Five nested bordered frames (cabinet, header, nav, input, result) leave ~285px of content on a 390px phone.
- Glow, double borders and 3D shadows give everything equal weight; nothing is the hero. A pixel face is slow to read for names and numbers, which are the content.
- It contradicts the vision ("calm daily sports puzzle about memory, intuition and naming names"): neon, red GIVE UP, GAME OVER.
- The mystery-player card (a "?") spends the most valuable screen area on nothing; it should show proximity/progress.

## 10. Top 10 UX problems, ranked by severity

1. No first-run comprehension: no value prop, How To is opt-in and example-free, empty state is a "?".
2. Guess list does not scale: ~150px cards, duplicated top card, four screens for eight guesses, rank (the signal) is visually minor, no closest-so-far summary.
3. Autocomplete noise and thin rows: fuzzy junk results, no popularity/prefix priority, no team/years/position, display suffixes (Jimmy Butler III), dropdown clipping on mobile, no already-guessed marker.
4. Language-rule violations and tone mismatch: "BEST WRONG RANK", "GAME OVER", "PLAYER 1 WINS!", "YOU GAVE UP!", plus failure strings in error paths.
5. Mobile layout and legibility: HOW TO / STATS collision, 6-11px text, ~285px content width from nested frames.
6. Accessibility: no live announcements, no combobox role, no `<main>`, weak focus indicators, sub-12px text, COLD pill contrast.
7. Opaque hint system: dead bar, unexplained locks and cost, LAST RESORT ladder, emoji vs pixel icon clash.
8. Flat, over-offered endgame: six actions, PLAY AGAIN primary on a daily, no answer showcase or guess path, share lacks rank detail.
9. Miscalibrated temperature bands and ambiguous delta arrows.
10. Payload hygiene: 7.5 MB (1.08 MB gz) concepts file fetched twice for autocomplete, `/api/puzzle` called twice, ~3s cold first ranking call.

## 11. What to preserve

- Rank-based "how close" mechanic with basketball-fact explanations ("Teammates (Clippers)", "Both played for Thunder"). Promote it and diversify beyond "Same era".
- Server-side embeddings/teammate graphs (36 MB / 60 MB never shipped to the client).
- Alias and typo tolerance (KD, "lebron jmaes", Giannis), Enter/arrow selection.
- Reload persistence, give-up confirmation, Esc-to-close, archive and practice mode, stats/streak, emoji-square share with link, player profile pages for SEO.
- HOT/WARM/COOL/COLD vocabulary and the "warmer/closer" language rules; NBA disclaimer footer; analytics/feedback hooks.
- Pixel face as an accent (wordmark, hero numerals) and the court motif idea (`nba-jam-court.webp`).

## 12. Redesign recommendations (premium, basketball-native, mobile-first)

Identity
- Move from arcade cabinet to hardwood-and-scoreboard: charcoal base, thin court-line motif, one orange ball accent. Condensed athletic sans for names and tabular numerals for ranks; keep the pixel face for the wordmark only. Remove scanlines, double borders and 3D button shadows.
- Replace "GAME OVER / WINS" with calm basketball phrasing ("Got him in 6", "Final whistle", "The answer was Paul George"). Add a test that bans wrong/incorrect/failed/invalid/game over in UI strings.

First 10 seconds
- One-line promise above the input: "Guess today's NBA player. Each guess shows how close you are; lower rank is closer." Add a three-step animated example (#4,200 to #310 to #1), auto-shown once and collapsible.
- Slim top bar with three icons (How, Stats, Menu); archive inside Menu; Give Up moved to overflow and shown only after several guesses.

Input and autocomplete
- Bottom-docked input on mobile (thumb zone) with results opening upward: ~5 rows, each with headshot or team-colour dot and "Position - Team - Years". Prefix and token matches first, popularity as tiebreaker, fuzzy only when no prefix hit. Mark already-guessed, add a clear button, correct combobox/listbox ARIA, normalise display names (drop Jr./III where unambiguous, keep aliases).

Guess list
- 56-64px rows: large tabular rank at left, name, one inline strongest fact chip; tap to expand the full "why". A log-scale proximity meter (from ~13k to #1) replaces eight colour segments. Sort by rank, highlight the latest in place, no duplicate. Sticky summary: "6 guesses - closest #2 Kawhi Leonard". Rank change in words. Recalibrate bands to the pool and explain them in How To.

Hints and endgame
- One "Need a nudge?" sheet with stated costs, tiers and unlock rules in plain words; one icon family.
- Result card: team-colour header, headshot, career line, your guess path with ranks, streak, one primary action (Share), secondary (Stats, Practice). "Play again" only in practice. Share grid encodes band per guess and guess count for both win and reveal.

Layout and quality
- Single column, 16px gutters, max ~480px; at >=1024px add a second column (stats/archive/proximity chart). Minimum 12-14px text, 44px targets, visible 2px focus ring, `<main>`, aria-live announcement ("LeBron James, rank 94, cool"), reduced-motion support, AA contrast.
- Performance: slim autocomplete index (id, display, aliases, team, popularity; target <250 KB gz) or server search; fetch once; call puzzle once via a server component; pre-warm the daily target's rankings at deploy or cron so the first guess is fast; keep embeddings and teammate graphs server-only.

Open product questions: is the pool all ~13k NBA players (band calibration depends on it)? Should hints carry a score cost? Is the daily the only canonical mode?
