# Compact (custom keyboard) mode: parity with the full play flow

The compact layout is opt-in (`?kb=custom`, then remembered; see `lib/client/keyboardFlag.ts`). The default (flag off) flow is untouched. This table lists every element of the full flow and where it lives in compact mode. "Default" means visible without any tap, "One tap" means behind a control, "Dropped" means not carried over (with the reason).

Compact rules: one fixed shell (header, chip row, status band, one scrolling content region, the dock), three type sizes (12, 15, 20 px), 2 px frames and 1 px dividers, no offset shadows, nothing animates, the page itself never scrolls.

## Play screen

| Full flow element | Compact mode | Where / why |
|---|---|---|
| Banner image (cropped) | Replaced | Whole logo in a slim header, menu at the right. The cropped banner cut the wordmark. |
| Menu (How to, Stats, Sound, Title) | Default | Same menu; adds **Keyboard haptics** when the custom keyboard is on. |
| Score | Default | Right of the chip row. |
| CLOSEST rank stat | Default | In the status band line: `Best #28 · 5 guesses · 1 hint`. |
| Seven jersey chips, review of finished players | Default | Numbered chips (done filled, current outlined). Tapping a finished chip opens the review sheet. Jersey art dropped (space). |
| Chain ties (dashed arcs between linked players) | Dropped | Replaced by the `(Player N)` wording in the clue itself. |
| Name trail under the chips | Dropped | Already hidden below 900 px in the full flow. |
| Status line (player, level, max points) | Default | `Player 4 of 7 · Tough · Starters  560 pts` (band name hidden below 360 px wide). |
| Difficulty ladder (seven segments, caption) | Dropped | The level and band name are in the status line. The segmented bar did not earn its height. |
| Points meter (bar, Min/Max labels, ghost ticks) | One element | A plain bar in the status band; the value is the number beside it. The ghost ticks for the next guess and hint are dropped, their costs live next to the actions. |
| "Now / next guess / next hint" line | Default | Split: `-30 per extra guess` in the guess bar, hint cost on the Reveal button. |
| Guesses and hints tally line | Default | Second line of the status band. |
| Round clue card ("Start here" / "The connection") | Default | `THE MYSTERY PLAYER`: each line is about the mystery player and names the earlier player and its round, for example `Went to Kentucky, like Devin Booker (Player 1)`. Three lines, then "more". |
| Round 1 intro text | Default | Hero card with headline, the free clue and a pointer to the guess bar. |
| Era and role hint (free, round 1) | Default | Shown once, in the hero (not repeated as a hint card). |
| Latest guess card (name, big rank, zone, zone note) | One tap / default | The newest guess is the framed row in the list with its rank, name and zone; its reason is always shown. The separate card and the zone-note sentence are dropped. |
| "How X relates to the mystery player" (all reasons) | One tap | Tap a row to see its first reason; the latest row shows it by default. Only the first reason is kept. |
| "Fits the clue" badge | One tap | Shown in the expanded row. |
| "Your closest guess is still ..." | Default | The Best figure in the band; the list can be sorted closest first. |
| Guess history list, Closest / Newest sort | Default | One framed list, one sort control (`CLOSEST` toggles to `NEWEST`). |
| Per-row reasons, FITS badges | One tap | See above. |
| Hint ladder (four steps, labels, costs, locked steps) | One tap / default | One `Reveal a hint · n/4 · -cost` button (free when it is free). Revealed hint texts list at the top of the scrolling region. Locked steps and "n more hints" are dropped. |
| Free-hint meter ("free after 5 guesses") | Dropped | The button says `free` the moment it is free; a progress meter would not fit the dock note on 320 px screens. |
| Pass this player | One tap | Quiet link at the end of the content; confirmation is a modal dialog, never inline. |
| Search box, autocomplete | Default | Same input and logic, in the dock; physical keyboards still work. Suggestions open upward (three rows, two on short screens). |
| "Not in our list" note, "Checking...", errors | Default | Small line above the dock, absolutely positioned, so nothing moves. |
| Round clear: stars, big jersey, answer meta, "How they connect", tallies, breakdown, Next up | Merged | One found card: `✓ Name · 3 guesses · +620`, `Linked to ...`, Next up clue. `Details` expands years and teams, the full connection sentences, the answer note and the points breakdown. Stars, the big jersey and the count-up are dropped. |
| Continue button | Default | `Next player`, pinned to the bottom of the content region. |
| Final results: score, grade, out of, streak, share text, share buttons, chain network, per-round table, chain list, Play another, Back to title | Merged | Grade, score, streak, the share row (Share/Copy score, Share image) and the two actions up front. `Chain review` expands the per-round list with connection sentences. `Stats` opens the stats dialog. The share text block, the chain network graphic and the pixel trophy are dropped. |
| Title screen | Default | Same content inside the shell (header, one scrolling region). |
| How to play | One tap | Menu, or the title button; the same three-slide dialog in both modes (fixed size, no scrolling, no layout shift). |
| Stats | One tap | Menu, final card; same dialog. |
| Sound | One tap | Menu. |
| Review sheet | One tap | Tap a finished chip. |

## Things the compact mode cannot keep

- The difficulty ladder graphic, the points-meter ghost ticks, the free-hint progress meter and the chain-tie arcs.
- Reasons beyond the first for a guess (the full flow lists them all).
- The zone-note sentence ("Getting closer"), the pixel stars and trophy, the count-up animation and the chain network drawing.
- The share text preview block on the final screen (the share actions remain).

## Haptics

`lib/client/haptics.ts` buzzes once per key press from pointerdown. Android and desktop Chrome use `navigator.vibrate`. iOS Safari has no vibrate API; the code uses the iOS 17.4+ switch-checkbox trick (a hidden `<input type="checkbox" switch>` toggled through its label inside the gesture). That path is best-effort and cannot be verified without a physical iPhone; it fails silently where unsupported. The setting is stored in `proximo:v5:haptics` and defaults to on.
