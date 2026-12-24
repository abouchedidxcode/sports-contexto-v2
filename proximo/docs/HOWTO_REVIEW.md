# How to play: review and rebuild (5 steps to 3 slides)

## What the five steps taught

| Old step | What it taught | Verdict |
|---|---|---|
| The objective | Seven players, one connected chain, easy to hard, with a row of seven jerseys | Needed in the first 10 seconds, but one number, not a paragraph. The chain is visible on the title and play screens. |
| Make a guess | Type a name, nickname or last name, guess as often as you like | Obvious from the input box (it autocompletes). Folded into slide 1 as "Type any NBA player". |
| Follow the clues | Rank, lower is closer, reasons, the yellow "fits the clue" tag, a three-row example with a clue | Rank is essential. The reasons and the fits tag explain themselves in play (each row shows its reason). |
| Connect the seven | How solving a player produces the next clue, and the extra "also linked to" line | Redundant with the clue step and shown on the first round-clear screen. |
| Score big | A 7-row points table, three worked examples, a perfect total, the first grade, the free hint, pass | The numbers are a lot to read before a first guess. The grade ladder and per-hint cost are shown in the game. |

Redundancy: "objective" and "connect" both described the chain; "guess" and "clues" both described the rank list. Four of five steps were prose plus a demo of 8 to 15 lines, so the full set took over a minute to read and scrolled on small phones.

## What a first-time player needs in the first 10 seconds

1. What to do: name a player.
2. How the game answers: a rank, lower is closer, 1 is the answer.
3. That there is a way forward when stuck: clues, hints, pass.
4. That it is calm and bounded: a daily chain, nothing to lose.

## Learned by playing instead (cut from the dialog)

- The difficulty ladder (seven players, easy to hard): visible in the chain chips and meter.
- The hint-free meter and per-hint cost: shown at the hint button, with the cost in points.
- The grade ladder and perfect total: shown on the final screen with the points breakdown.
- The "fits the clue" tag, the zone colors and "also linked to" lines: each appears with its own explanation where it matters.
- Per-player base points: reduced to one range (first to last player) from the engine constants.

## The three slides

| Slide | Headline | Copy | Demo |
|---|---|---|---|
| 1 | Name the mystery player | Type any NBA player. Each guess gets a rank: lower is closer, and #1 is the answer. | A typed name and three ranked guesses (farther, closer, found) |
| 2 | Use the clues | Each of the 7 players links to one you found. Hints cost points; one is free after 5 guesses, and you can always pass. | One starting clue with a bold key term and the linked player's jersey |
| 3 | Score points and share | Fewer guesses and hints keep more of each player's 400 to 1,000 points. A new chain arrives at midnight Eastern; sharing never spoils it. | Trophy, two example scores, the top grade |

Rules: headline at most 6 words, one sentence per line (at most 18 words), two lines, at most 26 words per slide (about 6 seconds), one small static demo.

## Numbers come from the engine

`lib/client/howto.ts` builds the copy from `ROUND_COUNT` (`engine/gauntlet.ts`), `ROUND_BASE` and `GRADES` (`engine/scoring.ts`) and `FREE_HINT_AFTER` (`lib/shared/config.ts`). The score demo calls `roundPoints`. `tests/howto-copy.test.tsx` renders the dialog and compares its text to those constants, enforces the word limits, and fails if the source hard-codes 7, 400, 1,000 or the grade thresholds.

## Behavior

- One native modal `<dialog>` (role dialog, aria-modal, Tab wraps inside, Escape closes, focus returns to the opener). Same component and styles in default and compact (`?kb=custom`) modes.
- Slides share one grid cell, so the dialog never changes size between slides: no layout shift, no scrolling at 390x760, 360x640 and 320x568. Landscape phones under 460px tall fall back to a scrolling sheet.
- Three dots (44px), Back and Next (44px), Skip, and Play on the last slide (Got it when opened from the menu in the middle of a game). Arrow keys and horizontal swipes move between slides.
- Nothing animates. Seen state reuses `proximo:v3:seen-howto`; there is no "show again" toggle.
- The SEO page `/how-to-play` keeps its own longer text; its headings do not repeat the step titles, so nothing there changed.
