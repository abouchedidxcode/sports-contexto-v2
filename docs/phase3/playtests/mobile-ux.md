# Proximo Hoops Phase 3 ("Connected 7"): Mobile UX and Cross-Size Consistency Playtest

Build: `/tmp/p3-preview-r1.html`, real Chromium through Playwright, no repo edits. Screenshots are in `docs/phase3/playtests/mobile/` (naming `WxH-<step>.png`; raw measurement logs are `WxH-log-*.txt`). Daily chain played (the same seven at every size): Kobe Bryant, Elden Campbell, Cedric Ceballos, Michael Finley, Matt Bonner (passed in round 5 to test pass), Boris Diaw, Leandro Barbosa.

Method note: the single-file preview has no `<meta name="viewport">`, so an `isMobile` context lays out at 980px. `app/layout.tsx` does export `viewport = {width:"device-width"}`, so I injected the equivalent meta in every phone context. Without that injection the preview is unusable on a phone. If the preview is ever shared on devices, add the meta to `preview/build.mjs`.

## Summary

- Information hierarchy is identical at every size: header, board (hud), mystery card, carryover, input (dock), latest, hints, pass, history. Nothing is hidden by CSS on any size (`display:none` count = 0). The latest guess appears exactly once in the history (one "Latest" badge, one row) at all 7 sizes.
- No horizontal scroll at 360, 390, 844x390, 768, 1280 or 1920. **At 320x568 every game screen scrolls sideways** (scrollWidth 338 vs 320): board node 7 sticks out of the scoreboard card.
- Tap targets: every button, input, board node and menu item I measured was at least 44x44 at all sizes (smallest: Pass 235x44, hint 234x44, board nodes 44x44). No violations.
- Reduced motion works: the title reel stops, and the gameplay jersey and board never animate (frames 4 s apart identical, with and without reduce, before and after a guess).
- Real defects: the How to play step 3 demo collapses on phones (mid-word breaks, overlap, 1,416 px tall at 320), the Menu is partly unclickable on desktop gameplay screens (the sticky board covers it), the name plate overlaps the years line on the round-result screen, and Continue is below the fold on every phone.
- Scores (rubric 1-5): **Mobile 3, Visual quality 3**. Both would be 4 after fixes 1-4 below.

## Per-viewport table

| Viewport | Horizontal overflow | Tap targets under 44 | DOM/visual order (8 levels) | Input visible after a guess | Issues |
|---|---|---|---|---|---|
| 320x568 | **YES, 338 vs 320, on all game screens, review sheet, stats, final** (title and How to play are fine) | none | same | yes (sticky dock) | Board node 7 outside the card; How to step 3 is 1,416 px tall with letter-per-line names; round-1 input top at 514 of 568 (bottom 570 is past the fold); Next below fold on steps 2, 3, 4; Continue 600-1,200 px down |
| 360x640 | no | none | same | yes | Step 3 demo overlaps ("Teammates:" under "IN THE PAINT"), names break "Thom/pson", "Kevi/n"; Next below fold on step 3; input top 523 at round 1 |
| 390x844 | no | none | same | yes | "Klay Thompso/n" breaks; name plate overlaps years line on result screen; Continue at 862-1,050 of 844; input top 508 (60% of height) at round 1 |
| 844x390 landscape | no | none | same | yes, but the page scrolls so board and mystery card are off-screen while typing (scrollY 594) | Title CTA below fold (banner is 235 px tall, Play button at y 523); Next below fold on steps 2-5; with a keyboard-height viewport (214 px) the suggestion list clips above the top (top -23, 2 options visible) |
| 768x1024 | no | none | same | yes (no scroll needed, sy 0) | Banner 158 px; board not sticky; Continue just below fold in rounds 2-4 |
| 1280x800 | no | none | same | yes | Board and dock are sticky (phones: dock only). **Menu items Sound and Title screen covered by the board and unclickable on game screens.** Sticky board hides the top of the mystery card after scrolling |
| 1920x1080 | no | none | same | yes (no scroll) | Same sticky and menu-cover bug as 1280; 688 px column on a 1920 canvas, which is fine |

Measured order (identical everywhere): `header.masthead > section.hud (board) > section.mystery > section.carry > div.dock (input) > section.latest > section.hints > div.passbar > section.feed`. The pass control sits between hints and history, so hints (7) and history (8) are not adjacent on any size, but this is the same on every size. The final screen is also identical in structure: score, rounds table, "Your chain" list, actions.

### Above the fold at 390x844

- Round 1: banner 85 + board 120 + mystery 130 + carry 99 = input at y 508 of 844, so 60% of the screen is chrome before the input. The "Start here" card, free clue and hint are readable above or near the fold, and the first screen is understandable (rank ladder in the "Who is it?" card, one clear field).
- Rounds 2-7: the carryover card grows (122 px with one link, 207 px with two). Unscrolled, the input would sit at y 542 (round 2) to 627 (round 3), and the board grows to 145-164 px when the chain line wraps. The game scrolls the input to a fixed y of about 437 on each round start (scroll 119-204 px), which pushes the banner and most of the board off-screen: board partly cut at round 2, node row hidden at round 3. Good for typing, but the board is not visible at round start from round 3 on.
- 320x568: input top 514, which is the whole screen.

## Consistency findings

1. Order and content are identical at all 7 sizes, with nothing hidden on one device only.
2. Sticky behaviour differs: from about 860-900 px wide the board (`.hud`) becomes `position: sticky`; below that only the input dock is sticky. On desktop the board overlays the top of the mystery card when scrolled; on phones it scrolls away, so the mystery card and board are not visible while typing deep in a long history.
3. The Menu dropdown is not covered at 700-800 px; at 900 px and up the 3rd and 4th items (Sound, Title screen) are covered by the board (`elementFromPoint` returns `hud-top` and `board`). The title screen has no board, so the menu works there.
4. Desktop and phone differ in what Continue costs: on 1280x800 Continue sits at 715-875 px (below the 800 fold in 5 of 7 rounds), and on 1920x1080 it is visible in every round except round 2-3 (1,020). On phones it is always below the fold.
5. Result-card copy duplicates the carry: "How they connect" then "Next up" repeat the same relation lines (round 3: two "Your mystery player: shared a roster with..." bullets next to two "shared a roster" lines). Same on all sizes.
6. Rank-reason chips can contradict on all sizes: Jordan Clarkson shows "Both played for the Lakers (in different eras)" next to "Different eras: their careers never overlapped".

## Accessibility, keyboard, reduced motion

- Reduced motion (390 and 1280, `prefers-reduced-motion: reduce`): title `reel-track` animation stops; without the preference it runs (7 s cycle). Gameplay has only a 0.36 s `pop-in`; two screenshots 4 s apart were byte-identical in all cases. Pass.
- Focus is visible everywhere (4 px cyan outline plus shadow on buttons and input).
- Dialogs: Escape closes How to play, Stats and review sheets. Escape closes the Menu and returns focus to the Menu button. Tab cycles Close, Skip, Back/Next within a dialog.
- Gaps: (a) the guess input is not auto-focused when a round starts (`activeElement` is BODY), so desktop typing after Enter on "Play" goes nowhere until the player clicks or Tabs; (b) after closing a dialog by Escape, focus is dropped to BODY rather than returned to the opener; (c) the pass confirmation is inline and Escape does not dismiss it (focus lands on "Keep playing", which is sensible); (d) Tab order puts banner button and Menu before the input in the game, which is consistent but means 3 Tabs to reach the field.
- Enter submits the highlighted suggestion; ArrowUp/Down move `aria-activedescendant`; a no-match shows "No player found. Try a last name or a nickname."; a duplicate shows "guessed"; the input keeps focus after a submit (phones keep the keyboard up after tapping a suggestion).
- Language gate: no "wrong", "invalid", "failed" or "incorrect" in any captured screen, dialog or log. Pass copy is "Passing is fine. Keep going."
- Contrast: automated sampling of every text node on the round-3 screen at every size found nothing below 4.5:1 (sampled against computed backgrounds; text over the banner image was not sampled). Smallest text is 12 px; locked hint labels and the board chain line look dim but readable.
- Line lengths: 31-40 characters on phones, about 81 characters on tablet and desktop for the carry line and hint text, which is at the upper end but acceptable.
- Board nodes expose "Player N: Name. Review" buttons; tapping a solved node opens the review sheet (works by tap and click on all sizes; Escape closes it).

## Bugs (steps and evidence)

1. **320px horizontal overflow (High).** Steps: open at 320x568, press Play. Board node 7 spans x 294-338 inside a 320 viewport. Result: page scrolls sideways by 18 px and Chrome zooms out (`innerHeight` reports 600 for a 568 screen). Screenshots: `320x568-20-r3-start-full.png`, `320x568-23-r2-transition-full.png`.
2. **How to play step 3 demo breaks on phones (High, first-run impact).** Steps: open How to play, go to step 3 at 320, 360 or 390. Names break per letter ("K/l/a/y"), rows overlap, the sheet is 1,416 px tall at 320 and Next is off-screen. Screenshots: `320x568-01-howto-step3.png`, `360x640-01-howto-step3.png`, `390x844-01-howto-step3.png`. Nav buttons are `position: static` inside the scroll area, so Next is below the fold on step 3 at every phone size and on steps 2-5 in landscape (`844x390-01b-howto-step3-scroll0.png`). The dialog also changes height every step, so Next jumps around.
3. **Menu covered on desktop game screens (High).** Steps: width at least 900, play any round or open final results, open Menu, click Sound or Title screen. The sticky board intercepts the click (`hud-top`, `board`), so users cannot reach Sound or Title screen by mouse. Screenshot: `1280x800-32-menu-final.png` (compare `390x844-32-menu-final.png` where it works).
4. **Name plate overlaps the years/teams line on the result screen (Medium).** Steps: solve any round at 320-390. The pixel-font name plate's bottom border cuts the first line of "1996-2016 · Lakers". Screenshots: `390x844-23-r2-transition-full.png`, `320x568-23-r2-transition-full.png`, `390x844-30-final-top.png`.
5. **Continue / See your chain below the fold on every phone (Medium).** Measured Continue top: 862-1,200 px on 320-390 wide screens (vh 568-844), 405-584 in landscape (vh 390). The transition card pushes the CTA down by up to 400 px. The player must scroll after every round.
6. **Landscape (844x390) (Medium).** Title: Play button at y 523 (below fold). In play the page scrolls the input up, so board, mystery card and header are off-screen while typing; with a keyboard-height viewport the suggestion list clips off the top. Screenshots: `844x390-02-title.png`, `844x390-40-r3-after-guesses.png`, `844x390-41-kbd-approx.png`.
7. **No input focus at round start; focus lost after closing dialogs (Low-Medium, desktop keyboard).**
8. **Contradictory chips and duplicated copy on transition (Low).** See consistency items 5 and 6.

## Soft-keyboard approximation (viewport shortened by 45%)

| Size | Viewport | Input visible | Suggestion list | Visible options |
|---|---|---|---|---|
| 320x568 | 312 | yes | 127-252, no clipping | 3 of 7 |
| 360x640 | 352 | yes | 84-224, no clipping | 4 of 7 |
| 390x844 | 464 | yes | 200-386, no clipping | 4 of 7 |
| 768x1024 | 563 | yes | no clipping | 5 of 7 |
| 844x390 | 214 | yes | top -23, **clipped** | 2 of 7 |

The list opens upward from the input and the dock is sticky, so portrait phones are fine. The list also covers the board and hint area while open (transient, expected).

## Scores (rubric: `gameplay-design-review.md`)

| Criterion | Score | Reason |
|---|---|---|
| Mobile | **3** | 390 and 360 work one-handed with sticky input, no horizontal scroll and 44 px targets; but 320 overflows, Continue is always below the fold, how-to step 3 is broken, landscape is cramped. Not a 5 because the card line is not guaranteed to stay on screen with the keyboard open (input is, the card scrolls off). |
| Visual quality | **3** | Cohesive arcade look, calm motion, input never covered. Deductions: name plate overlap, step 3 overlap and mid-word breaks, 320 sticking jersey, desktop menu covered. No flashing. |

Cold-start gate (can name an informed first guess within 20 seconds of the card): plausible at 390 in rounds 2-7 (the carry card plus first-screen layout shows the link above the input). Round 1 relies on the free clue plus "Start here" and is understandable. I did not run a timed human test.

## Top 8 fixes, ranked

1. Make the board (7 nodes) fit at 320: reduce node gap or width, or scale the row (`flex: 1 1 0; min-width: 0`), so `scrollWidth == clientWidth`. Add a 320 check to e2e.
2. Fix How to play step 3 for narrow widths: drop the big left indent, allow names to wrap by word (`overflow-wrap: normal; hyphens: none`), stack the badge under the name, and shorten the demo. Make Skip/Back/Next a sticky footer in the dialog and give the dialog a fixed height so buttons do not jump.
3. Fix menu stacking: give the menu popup a z-index above the sticky `.hud` (or give `.masthead` a higher stacking context), and test at 900-1920.
4. Fix the result screen name plate and years line overlap (add padding or margin, or let the plate grow with the text).
5. Keep Continue reachable: compact the result card (collapse "Next up" into the carry preview, remove duplicated bullets) or make the Continue button sticky at the bottom of the result screen.
6. Decide sticky policy once: either board sticky on all sizes (compact one-line version on phones) or on none; at present desktop and phone differ.
7. Auto-focus the guess input at round start on non-touch devices, and restore focus to the opener when a dialog closes.
8. Landscape: reduce the banner height at `max-height: 500px` so the title CTA and first round card fit, and cap the suggestion list height to the space above the input.
