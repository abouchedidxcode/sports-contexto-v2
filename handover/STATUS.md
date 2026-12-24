# Where it stands

Work stopped on 24 December 2026 at about 16:10, on the owner's word, with 13 builders in the middle of things. "Seen" means somebody looked at it in the running game.

## Works on `main` (seen)
- A whole chain of seven: cover, opening, guessing, hints, clock, pass, solve, found card, page turn, last page, share text, stats, menu, how to play. Phone and desktop.
- Every guess is a real player with a photo head on a body built in code from real height, weight, period and hand. Printed, cut out, thrown, slapped down.
- Seven different places, seven hoops, a crowd that reacts.
- The solve: the world goes grey, black paper rips off the real player, they score in their own way, the colour comes back with the ball. This is the best thing in the game. Protect it.
- 36 players dressed by hand and three real chains, behind the switch `NEXT_PUBLIC_COLLAGE_SET=1`. Without the switch the full game plays, with bodies nobody has checked by eye.
- Rules, points, hints and saves match the current game, apart from the faults below. No answer reached the browser in the tests that were run.

## Missing on `main` and on `next`
- **Sound and music.** Most of it is made (`proximo/public/collage/audio/`, `collage/audio/engine`, `live`, `music`, `shelf`) but **not connected**: `collage/audio/index.ts` is still a silent placeholder.
- **Slower big moments.** The owner found a round "way too fast". The new timing was ordered and never written.
- **The share picture** is still the current site's blue pixel image.

## Faults on `main`, and what `next` has for them
`next` contains the change where it says so. Those changes pass the unit tests; nobody has confirmed them in a played game.

| Fault | In `next`? |
|---|---|
| The last page has a score and an empty court | Yes, a first team photo of the seven |
| Pass question left open while a second tab moves on: confirming gives away the next player | Yes, with a test |
| Shot clock runs, and buys a hint, while a hint sheet or guess list covers the input | Yes, with a test |
| A random chain refused twice leaves "Loading..." | Yes, with a test |
| Trouble with the daily game also locks a saved random chain | Yes |
| Escape then Enter on a valid name is refused; arrow keys wrap round | Yes |
| Letters typed right after the first help page are lost | Yes |
| Clock does not restart at 24 after a visit to the title | Yes, with a test |
| Some sentences differ from the current game ("Next up:", "The next player ...") | Yes, with a test |
| Points badge flashes "+0 pts" | Yes |
| Memory in Safari's engine: page 549 MB (bar 450), graphics card 288 MB (bar 160) | Three changes are in. Tried together on `main` they gave 360 and 182, so **the graphics card is still over** |
| Name tags of far guesses lie on each other and on faces | New seating plan, with a test |
| Seven black dolls on the cover are all the same | Yes, seven different people |
| The word (SWISH, LATE CLOCK) loses letters at the edge of a phone | Being worked on, check it |
| A third of the phone picture is black ceiling during the shot | Being worked on, check it |
| When a name in a quick row solves the round, names still waiting are not dropped | No. Two `it.fails` tests in `tests/collage/app-game.test.ts` wait for this and for the next one |
| When the server cannot be reached, waiting names are not all given back | No |

## Last words of the builders when they were stopped
Clues, not proven findings.
- **World:** the cover's new people sometimes print white. Suspected cause: leftover state on the graphics card. Seen while measuring, not explained.
- **Interface:** in round 2 the last fact covers half of the face at the rim. Make the slip one line and move it up.
- **Paper:** a fine dotted line along the right border of a figure, seen in close-up.
- **Faces:** on some of the 36 the drawn chest lies in front of the lower neck. The cause is in the cast, not in the photos.
- **Figures (style 3):** hands and crossed arms just fixed. Next was Yao Ming's neck (pale patch with a straight edge) and a look at all 36.
- **Moves:** does a guest who freezes in `block` at step 15 get a stray ball beside them?
- **Sound:** the air noise is too hissy, the marker sounds like breathing, the rustles lack creases.
- **Test bench:** all safety rules held on `main`. Pictures of every screen on every size were next.

## Measured on `main`, on a fast Mac
| | |
|---|---|
| Key press to first movement | about 41 ms |
| Frames per second over a round | 59 to 59.5 |
| Worst gap during a solve | 16.8 ms |
| Late frames in the first seconds | up to 317 ms |

## Never checked
- **A real phone.** All phone results are a phone-sized window on a Mac. This is the largest open risk.
- The exact state of `next`, and what it does to memory.
- Sound, by any human ear.
- A fresh set of critics on looks, motion, engineering, and a stranger's first minute. The instructions are ready in `critics/`.
- Installing this repository on another computer.
