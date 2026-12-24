# Proximo Hoops v2 - Independent Product Review

Reviewer: independent critic (did not build it). Date: 2026-10-17. Build: production `next start`, PROXIMO_EPOCH=2026-10-12, daily #5 (Advanced, answer Jrue Holiday).
Screens: `docs/rebuild/screens-v2/` (m-* = 390x844 @2x, d-* = 1280x800). No existing file was modified.

## 0. What I did and did not test

Done: first load + auto-opened How to play (mobile and desktop), 10 guesses of mixed quality on the daily, all 4 hints, reload mid-game, solve (answer learned via /api/reveal), give up with confirm, share text (clipboard read), stats dialog, duplicate guess, no-match guess, offline guess, 30+ search queries, 9 practice rounds (3 per tier, 8 famous-name guesses + all hints each, answers decoded to judge deducibility), light and dark on mobile, light and dark on desktop, keyboard tab order and focus ring, target-size and font-size measurement via DOM, one API probe round.

Not tested: real iOS/Android keyboards (virtual keyboard vs fixed dock is the biggest unknown), screen readers (ARIA read from DOM only), `navigator.share` sheet, colour-blind simulation (reasoned only), prefers-reduced-motion (CSS read, not rendered), Lighthouse/axe, multi-day streaks, a 12-guess limit loss, Sat/Sun difficulty (only Advanced daily available), anything with real players who have not read the design doc. All "does the answer feel deducible" judgments are one person who knows the answer and played ~9 practice rounds, not a user study.

Note on screenshots: `-full` captures place the fixed dock mid-page; that is a Playwright artifact, not a bug. My first "dark" shots (m-09, m-11) are actually light because I clicked the toggle on a context that was already dark; the true dark shots are m-20..m-27, d-20..d-22.

## 1. Scores (1-5)

| Area | Score | Evidence |
|---|---|---|
| First 10 seconds | 4 | How-to opens once automatically with a concrete example (m-01); empty state says "Lower rank means closer, and rank 1 is the answer" (m-02). Loses a point: the map is the first thing seen and is unexplained until you read a 12px caption; "Hint 1 of 4" sits unexplained at the bottom. |
| Guessing loop satisfaction | 3 | Good in the middle: Advanced daily gave #20 / #11 / #14 with credible reasons, I could deduce "Celtics, Bucks, UCLA, guard, 2000s" and solved in 4. Bad at the edges: 5 of 8 first guesses in every Expert round returned "No direct link. This one is on the other side of the floor." at rank 1000-2400 (see P1). Also guesses at #11-#34 look identical (all orange "Mid-range"), so progress inside the top 50 is invisible. |
| Rank + zone clarity | 3 | The big tabular numeral plus zone name is legible (m-03). But the zone bands are lumpy: paint = 2-10, mid-range = 11-50 (40 players, one colour), three = 51-200, backcourt = 201-600, far = 601+ of a 2,435 pool. "Backcourt" on a half-court map is a contradiction in the product's own metaphor. |
| Half-court map | 2 | See section 3. Decorative on mobile, costs 360px of an 844px screen, dot angle is random so only radius carries data. |
| Hierarchy and density on phone | 2 | Map (~280px) + latest card (~130-170px) + hint boxes (~60px each) + dock (~150px) leave no room for the guess list: with 3+ guesses the list is entirely under the dock (m-04, m-05, m-21). The latest guess is also repeated as a row in the list below it (the legacy duplicate-card bug, in lighter form). |
| Search / autocomplete | 4 | Strong. See section 4. |
| Hint design and cost clarity | 2 | Hints are good basketball-wise (era+role, franchises, college, initials). Cost is never stated anywhere in the UI before taking one; the only trace is "1 hint" in the share text. "Hint 2 of 4" does not say what you give up. |
| Difficulty fairness | 3 | Standard and Advanced felt fair; Expert is fair only after hint 1 and only for historians (section 6). |
| Result screen and share | 3 | Answer card is dignified and honest ("editorial, unverified"). Share has no link, uses red/orange/yellow squares with no legend, and the stats dialog lists 12 empty rows. |
| Visual identity | 4 | Warm hardwood/cream, Barlow Condensed headings, orange accent: reads as basketball, not arcade. Dark mode is clean and the best-looking state (m-21, d-21). Slightly generic card UI; the court line art is crude. |
| Accessibility (observed) | 3 | Good: native `<dialog>`, `main`, combobox roles, aria-live on count and latest card, 3px focus ring (m-40), 44px icon buttons, 52px input, "guessed" badge in the dropdown, light AA-safe text variants. Weak: see P8. |
| Language rules | 4 | No "wrong/invalid/failed/incorrect" in any UI string I saw. Closest calls: "Not solved (8/12)" in share text, "No match" toast, "Out of guesses". Error copy is gentle ("Could not reach the game server. Your guesses are saved"). |

## 2. Top 12 problems, ranked

### P1 (High) Far guesses teach nothing, and the "reasons" sometimes contradict the rank
Evidence: Expert practice rounds (Moncrief, Marques Johnson, Bradley): 5, 5 and 6 of 8 famous-player guesses returned "Far end ... No direct link. This one is on the other side of the floor." Standard round 1 (Tatum): LeBron, Curry, Durant, Giannis, Jokic landed at #392, #305, #129, #92, #110 with only "Same era" or "Rookie classes a year or two apart". Worse, a franchise reason can sit next to a hopeless rank: Curry vs Marques Johnson showed "Both played for the Warriors" at #1653; Giannis vs Marques Johnson "Both played for the Bucks" at #642. The player reads "same team" and expects warm.
Why it matters: violates Principle 1 ("every guess teaches something").
Fix: (a) When there is no link, replace the dead sentence with a negative-space fact that narrows: "Not a Cavaliers, Heat or Lakers player" is too leaky, so instead use era distance: "Debuted 20+ years apart" / "Different position group" / "Different conference history". (b) When a reason is shown at a far rank, label its weight: "Both played for the Warriors (different eras)" . (c) Add a "why so far" line for ranks above 600 stating the dominant missing link (era, position). (d) Never show "Same era" as a lone chip: it is the filler the legacy audit already flagged.

### P2 (High) Mobile layout hides the guess list; the map dominates
Evidence: m-04, m-05, m-21: after 3 guesses the list header shows but its first row is cut by the fixed dock; after 10 guesses (m-05) you see only "Russell Westbrook" peeking. Hints 2-4 stack between the latest card and the list and push it down further (m-31-practice-tier3: only hint 1 visible above the dock after 4 hints). The latest card duplicates the same guess in the list.
Fix: on <=480px, collapse the map to a 96-110px strip (see Bold 1) or move it below the list; put the list FIRST (closest-first, 56px rows) with the latest row highlighted in place and delete the separate latest card; merge hints into a single collapsible "Hints used (2)" block under the header; add 168px (already there) plus `scroll-padding-bottom` so the last row is never hidden; add a sticky summary "Closest: #11 Westbrook".

### P3 (High, security/integrity) Practice token contains the answer in plain base64
Evidence: practice ref token `eyJhIjoia2F3aGktbGVvbmFyZCIs...` decodes to `{"a":"kawhi-leonard","t":1,...}`. The ref is returned by /api/practice and kept in localStorage (`proximo:v2:practice-info`); I decoded every answer in my rounds with 2 lines of JS. This contradicts the doc claim "Answer server-side only" and the type comment "Never contains the answer in readable form". Signing is not hiding.
Related: /api/reveal answers instantly for today's daily with zero guesses (I used it); /api/hint accepts level 4 first. For a no-account casual game this is tolerable for the daily, but the practice claim is false as written.
Fix: encrypt the token (AES-GCM with PROXIMO_SECRET) or make it an opaque random id looked up server side; add a minimum-guess gate or a server-recorded "gave up" flag before /api/reveal returns; enforce hint level order.

### P4 (Medium-High) The map earns less than its space (full analysis in section 3)
Radius is a log of rank (meaningful) but angle is a hash of the guess id (meaningless). Dots are unlabelled, far dots are clamped to the left/right walls and pile up (m-31-practice-tier3: grey dots stacked at x=14 and x=286), and same-zone dots share one colour so you cannot tell Westbrook from Davis (m-21). Tapping a dot does nothing (only an SVG `<title>` that never shows on touch).
Fix: see Bold 1.

### P5 (Medium-High) Hint cost is invisible; hint box is hidden behind the dock
Evidence: button says only "Hint 1 of 4" (13px underlined link, 70x40). No statement that hints are counted, no confirm, no indication of what category is next. Hint text lands out of view on phones (P2).
Fix: label "Hint 1: era and role (counts in your share)"; show the category name before spending it; render the hint as a toast-plus-pinned chip near the input so it is seen when taken; make the tools row 44px tall with 15px text.

### P6 (Medium) Zone bands do not match the information I need
#11 and #50 are both "Mid-range"; #51 and #200 are both "Beyond the arc". In the Advanced daily my guesses #11, #14, #20, #21, #34 all rendered as identical orange dots and the identical orange stripe. The top-50 is exactly where deduction happens, and it is flattened. "Backcourt" (#201-600) on a half-court map is self-contradictory. The How-to claims "Players in the paint (top 10) are very close" but never defines the other zones.
Fix: re-band to 1 target / 2-5 "At the rim" / 6-15 "In the paint" / 16-40 "Mid-range" / 41-120 "Three-point line" / 121-400 "Perimeter" / 401+ "Far end", or at least split mid-range; rename Backcourt to "Deep (half-court line)". Show a one-line legend of zones with rank ranges in How to play.

### P7 (Medium) Rank vs "Guess N of 12" is easy to confuse, and the counter reads wrong at the end
Evidence: m-21 shows "Guess 9 of 12" at top right and "#14" at top right of the card below it, same size family, same alignment. After solving or giving up the header still says "Guess 4 of 12" / "Guess 8 of 12" (m-09, m-26) although no more guesses are coming.
Fix: reword the counter to "9 of 12 guesses" -> "3 guesses left" in muted text at 13px, left of the tag; show "Solved in 4" or "Answer shown" after the game; prefix ranks with "Rank" in the legend or use "#" consistently and never use "Guess N".

### P8 (Medium) Accessibility gaps
- Text under 13px: 12px captions, list header, stat labels; the "?" in the map is 11px. 
- Targets under 44px: Hint link 70x40, "I'm stuck" 157x40, Daily/Practice tabs 173x40, Practice "New player" ~48 but select is native grey unstyled (m-30, only readable by OS theme).
- Theme toggle has a static label "Switch light or dark theme" and no pressed state; the moon icon is the same in dark (m-21).
- Dots rely on colour; zone names are in the list but not on the map. Share strip: red (paint), orange (mid-range), yellow (three) and green (target) are the classic deuteranopia trouble set.
- Tab order observed (starting from the page after a guess): Hint link, "I'm stuck", then the header, How/Stats/Theme, tabs, input. Unclear start point because my test began after a click; verify with a real screen reader. The dock sits last in the DOM but first in the visual thumb zone.
- No `aria-live` announcement of the rank in a sentence; the latest card is live but reads as "LeBron James Far end #665 Same era" (no word "rank").
- "No match" toast is a floating pill that is announced but drawn over the map.
Fix: min 13px text, 44px targets via padding, aria-pressed or label "Dark mode: on", add shapes (circle/diamond/square) per zone, live region text "LeBron James: rank 665, far end".

### P9 (Medium) Copy leaks the daily framing into practice and ignores state
Evidence: m-30 practice empty state says "Who is today's mystery player?" The result card in practice has no "Next puzzle" and no difficulty reminder. Changing the Difficulty select does not start a new puzzle; you must also press New player, and the select looks disabled grey (m-30). Practice remembers a stale puzzle across sessions with no cue.
Fix: "Who is the mystery player?" in practice; make the select auto-start a new round (with confirm if guesses exist); style the select to match the buttons; show "Practice does not affect your streak".

### P10 (Medium) Share text and result screen
Share (verified): `Proximo Hoops #5 · Advanced\nSolved in 4/12 · 1 hint\n🟨🟧🟧🟩`. Spoiler-free: yes. Problems: no URL (nothing drives acquisition), no legend (a recipient cannot know orange is "warm" or what yellow means), strip is in guess order but not sorted so it reads as a score; "Not solved (8/12)" is the one cold string and shows 8/12 even after a give-up on guess 8, which looks like a failed run. The result card does not show your guess path with ranks, closest rank, or a streak line. Stats dialog lists all 12 buckets with "0" pills for a single game (m-11) and says nothing about hints.
Fix: add the URL; append a 1-line legend only on first share or use a letter-free scale of 5 heat emojis with fixed meaning; "Solved in 4/12" -> "Solved in 4 (closest miss #11)"; give-up -> "Answer revealed after 8"; show streak and "Next puzzle in 11m" with the date; collapse empty stats rows.

### P11 (Low-Medium) Search list edge cases
Detailed in section 4: the team column is the player's first franchise, not current (Jalen Brunson shows DAL, Luka Doncic shows DAL, LeBron CLE, Kevin Durant OKC); "Smith" is capped at 7 with no "more" cue; "magic" returns Luka Doncic second; no accent-preserving display ("Luka Doncic", "Nikola Jokic", "Dario Saric" appear without diacritics while the Šarić query works); no "the greek freak" or "j. cole" alias.
Fix: show "DAL → NYK" or most recent team, add "+N more, keep typing" row, store display names with diacritics, add 40 nickname aliases (Greek Freak, King James, Black Mamba, The Answer, Dream).

### P12 (Low) Reasons text plausibility and duplication
I spot-checked 20+ reasons: Jrue + Derrick White "Teammates: Celtics 2023-25" correct; Jrue + Middleton "Bucks 2020-23" correct; Jrue + AD "Pelicans 2013-19" correct; Lillard "Bucks and Trail Blazers" correct; Curry "Same rookie class (2009)" correct; Aldridge + Durant "Both went to Texas", "Nets 2021" correct. Issues: (a) "Both MVPs" fires for Magic vs Giannis at #653 and Jokic #710 which suggests MVP is a trivial signal; (b) Derrick White "Similar role: defender" for a guard-forward is vague; (c) "Rookie classes a year or two apart" is the weakest chip and appears next to #303 and #1071 range; (d) Tatum (2 seasons as Jrue's teammate) ranks #108 while Westbrook (UCLA only) ranks #11, which a basketball fan will read as a bug and which the reasons text does not explain. (e) Reasons are truncated with an ellipsis in the list ("Both played for the Buc...", "Pelic...") hiding the actual reason.
Fix: show a ranked "main reason" plus "2 more" in the list; add a short "why high": "Same college + same era position" ; audit the Tatum/Westbrook weighting in the engine.

## 3. Does the half-court map earn its space?

On mobile it takes about 280-290px of the first 844px, 34% of the viewport (m-02, m-21), before a single row of guesses. What it genuinely adds over the list: a spatial feel of "closing in" (dots clustering near the rim as you improve) and a distinctive brand image. What it does not add: any new information (position is rank on a log scale; zone is colour; no names), identification of dots, or a way to compare guesses (the list already sorts by rank). Overlapping dots are a defect, not a style: same-rank-region dots stack because the angle is random and the position is clamped to the walls (m-05, m-31-practice-tier3). In Expert it is a row of grey dots on the wall; useless. On desktop (d-21) it is fine because there is room, and it is the strongest "this is a basketball game" signal on screen. Verdict: keep as an identity element, stop spending 290px on it on phones.

## 4. Search and autocomplete (queried live)

| Query | Result | Verdict |
|---|---|---|
| mj | Michael Jordan | Good (alias) |
| lebron / bron / LBJ | LeBron James (+ Bronny for "bron") | Good |
| dirk | Dirk Nowitzki | Good |
| giannis | Giannis Antetokounmpo | Good |
| luka | Luka Doncic, Luka Garza, Luka Samanic | Good, but display drops the accent |
| jr | Jrue Holiday first, then 6 "Jr." players | Reasonable; shows Jrue because token prefix |
| smith | 7 results, 7th Larry Smith; others hidden | No "more" cue, no recency order |
| nene | Nene | Good |
| doncic / dončić | Luka Doncic | Accent folding works |
| Šarić | Dario Šarić (display keeps the accent) | Good |
| kd / shaq / wemby / zion | Correct | Good |
| AI | Iverson, Jordan, Vince Carter, Danny Ainge | Alias plus "ai" prefixes; noisy |
| magic | Magic Johnson, Luka Doncic | Odd second result |
| the greek / j. cole | "No player found. Try a last name or a nickname." | Message OK; "the greek" is a real nickname |
| xyzq + Enter | Toast "No match. Try a last name." | OK, gentle |
| duplicate guess | Row greyed with "guessed" badge; Enter silently ignored | Good badge, no feedback on Enter |
Overall the best part of the build after the reasons: prefix-first, alias-aware, accent-folding, five rows opening upward (m-search-smith), 48px rows with position, team and years. Defects as listed in P11. Also: results appear only after 2 characters, so "AI" and "KD" work only because they are 2 letters; one-letter initials like "J" show nothing, which is correct.

## 5. Language and tone check

No banned words appear in rendered UI. "Closer/closest" used correctly. "Out of guesses" and "The answer" for a give-up are calm. Watch list: "Not solved (8/12)" (share), "No match" toast, "No hints left". Suggest "Answer shown" for give-up in the share and "That one is not in our list" for a miss.

## 6. Difficulty (9 practice rounds)

| Tier | Answers drawn | My first 8 famous guesses | Verdict |
|---|---|---|---|
| Standard | Kyrie Irving, Jayson Tatum, Magic Johnson | Kyrie: LeBron #10, Tatum #2, deducible by guess 2. Tatum: none of 7 guesses under #92 (I never named a Celtic), but hint 1 plus "Duke" works. Magic: "Both MVPs" and "Lakers" chips led to Kobe #39 and Jordan #8. | Fair. Standard "Tatum/Kyrie/Magic" matches the promise. |
| Advanced | LaMarcus Aldridge, Nate Thurmond, Andrew Wiggins | Aldridge: Durant #2 via Texas and Nets, then deduce. Wiggins: Curry #10 via Warriors teammates. Thurmond: nothing closer than #272; hint 1 says "center, 1960s" and I had no idea. | Aldridge and Wiggins fair, Thurmond is Expert in disguise. A 1960s center is not "Advanced" for anyone under 55. |
| Expert | Sidney Moncrief, Marques Johnson, Shawn Bradley | Moncrief: Jordan #18 via DPOY/HoF, so deducible. Marques Johnson: best guess #452 and the Warriors/Bucks reasons were misleading. Bradley: best guess #440 with only "Same era"; hint 1 "center, 1990s" ended up all I had. | Fair only for NBA historians, and even then guesses 1-5 are spent finding the era. The era hint should be free or the first guess feedback should reveal era. |
Daily difficulty ramps by weekday; I could only see Advanced. A first-time Saturday player would hit the Expert wall (5 of 8 guesses carry no signal) in their first week.

## 7. What is genuinely good and must be kept

1. Reasons as chips with real basketball facts and years ("Teammates: Celtics 2023-25"); every one I spot-checked for the daily was correct.
2. The big tabular rank numeral in Barlow Condensed plus zone label plus coloured left stripe on the latest card and list rows. Highest-value hierarchy in the product.
3. Autocomplete: prefix first, alias and accent aware, positions/teams/years visible, opens upward in the thumb zone, marks "guessed".
4. First-run How-to with a worked example (Klay as #3 "In the paint") and "One new puzzle every day at midnight Eastern."
5. Honest copy: "(editorial, unverified)", "Stats live on this device only", offline error that says guesses are saved.
6. Hardwood-cream plus orange identity; dark mode is polished (m-21, d-21), follows the OS on first visit.
7. Reload restores guesses and hints perfectly (m-07). Native `<dialog>` for modals; visible 3px focus ring.
8. Bold, uncluttered result card: huge condensed name, career line, one orange primary action, "Next puzzle in Xh Ym".
9. Two-tab Daily/Practice switch; "I'm stuck" asks a calm confirm ("Show the answer?" with "Keep playing").
10. Load time: 700ms cold in production, zero console errors, no horizontal scroll at 390px.

## 8. Five bold improvements

1. **Shrink the map into a "proximity rail" on phones.** A 72px full-width horizontal strip: rim on the left (orange hoop), floor to the right on the same log scale, one numbered pin per guess (rank number inside the pin, 24px), the latest pin pulsing, tap a pin to scroll to its row. Keep the full half-court only >=768px or as a tap-to-expand. Recovers ~210px, fixes overlap and labelling, and still looks like basketball.
2. **List-first layout with a sticky "closest so far" bar.** Guess rows become the main screen: 56-64px rows, big rank, name, ONE main reason chip, tap to expand all reasons. The latest guess is highlighted in place (no separate card), a sticky 36px bar reads "Closest #11 Westbrook, 7 guesses left".
3. **A guaranteed-useful far guess.** For rank >400, replace "No direct link" with the strongest structural fact that rules things out ("Different era: his career ended before 2005" or "Position group is not a guard/forward"), and show a two-colour era ribbon for the whole list (so after five guesses the player sees the era window narrowing). Make era the free first hint on Expert.
4. **Priced hints that are a feature, not a leak.** One "Need a nudge?" sheet listing the four hints with names visible and a plain cost ("counts in your share"), plus a "Show hint 1 for free once per game" for newcomers. Add a visible hint pip row (no pips used = pure solve) and let the share text carry a pip glyph strip, not just "1 hint".
5. **A share card people want to post.** Two lines of spoiler-free story plus the strip sorted by guess order with a fixed 5-step heat scale, plus the URL. Example: "Proximo Hoops #5 Advanced - solved in 4 (closest 11) 🟨🟧🟧🟩 proximo.app". Add a result-screen "your path" mini strip (rank numbers, e.g. 106 > 20 > 11 > 1) and a streak line. This is the retention loop and today it is the weakest screen.

## 9. Success-criteria cross-check (the ones I could observe)

- "Every guess teaches something": not met at far ranks (P1).
- "No punishment language": met.
- "Answer never ships to the browser before the game ends": daily met; practice NOT met (P3).
- "Mobile first": partially; list hidden under dock (P2).
- "Keyboard complete": met in my test (combobox arrows, Enter, Esc; dialogs native).
- "Zero axe-core serious/critical": not run; small text and 40px targets will not fail axe but fail the 44px brief.
- "Search <50 ms": client-side, instant.
- "Initial load fast": 700ms production.
