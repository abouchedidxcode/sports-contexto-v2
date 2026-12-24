# What is left to do

In order. Finish and look at each step before the next. The owner said: "lets not super overcook okay", so stop when gains get small.

## 1. Start from `next`
Run `next` and play one whole chain on a phone-sized window and one on a desktop. Compare with `main`.
**Done when:** `next` is at least as good everywhere, anything worse is fixed or taken back, and it is merged into `main`. Its last commits are split by area, so one area can be left out, but only the end of the branch is known to compile.

## 2. Slow the big moments down
*Role: mag-motion. File: `collage/director/timing.ts`.*
The owner: "That was way too fast. I couldn't tell what was happening." Starting values, trust your eye:

| | Now | About |
|---|---|---|
| `cut` | 0.26 s | 0.6 s |
| `flight` | 0.42 to 0.52 s | a quarter longer |
| `open` | 1.9 s | 2.4 s |
| `turn` | 1.75 s | 2.2 s |
| solve: fly, crack, rip | 0.42, 0.3, 0.85 s | 0.5, 0.45, 1.1 s |
| solve: greet, face, look, hero | 0.3, 0.9, 0.3, 0.85 s | 0.6, 1.5, 0.6, 1.3 s |
| solve, whole | 4.8 s | about 6.6 s |

The players' own moves stay as fast as they are. The first movement stays immediate, and a tap still hurries everything. Update the feel table in `docs/BAR.md` and the tests with it.
**Done when:** somebody who has never seen the game can say what happened after one round.

## 3. Connect the sound
*Role: mag-sound. File: `collage/audio/index.ts`, a silent placeholder today. Interface: `collage/contract/cues.ts`.*
Ten good sounds that sit on the picture beat fifty: slap, scissors, page turn, crowd, net, horn, letters, points, rip, and music at a modest level. Fix the hiss, the marker and the rustles first. The first touch unlocks sound; off stays off.
**Done when:** a person has listened to a whole round on a phone and on headphones and would not turn it off.

## 4. Finish the ending
*Role: mag-ending. Brief: `briefs/23-the-ending.md`.*
**Done when:** seven whole, large faces on phone and desktop, solved in colour, passed in newsprint, then the click. All ways in and out work: after round seven, a finished daily opened from the cover, "Play another chain", "Back to title", a tap to hurry, reduced motion.

## 5. Close the rule faults
*Roles: mag-interface, then mag-critic-rules.*
Check every row of the table in STATUS.md in the running game. Then the two that are still open: names waiting in the queue when a round is solved, and when the server cannot be reached (`collage/docs/requests/lead-two-names-in-the-air.md`).
**Done when:** the rules critic finds no difference, and the two `it.fails` are ordinary tests.

## 6. Memory, then a real phone
*Roles: mag-bench, mag-figures, mag-world.*
Measure a whole game in Safari's engine (`bench.mjs memory`). Bars: 450 MB for the page, 160 MB on the graphics card. Then play it on a real iPhone and a mid-range Android phone, first visit, empty cache.
**Done when:** seven rounds and a second chain on a real phone without a reload, a freeze or a hot device.

## 7. The picture on a phone
*Roles: mag-motion, mag-cast, mag-interface, mag-figures.*
- The solve's word whole at the hero frame, for the longest one too.
- Body, ball and rim fill the picture during the shot, no black ceiling.
- No tag, slip or edge over a face. No tag over a tag.
- Necks: Yao Ming's pale patch, and the drawn chest in front of the photo's neck.
- The late frames in the first seconds.

## 8. Share picture
*Role: mag-interface.* 1080x1920, same words, data and safe areas as now, no names and no team colours, but as a page of the magazine: seven black dolls hand in hand, each with their result colour, score huge, band in cut-out letters.

## 9. One round of fresh critics
Use `critics/` and the `mag-critic-*` agents. Fix the ten worst things together. Then stop.

## For people to decide
1. **Which figure style.** Style 3 (inked) is on. The others are at `/collage?style=1` (sculpted) and `?style=2` (printed). After the choice, delete the other two folders and their lab pages.
2. **Player photos before anything goes public.** They are not licensed, and `docs/LAUNCH-GUARD.md` rules them out. Licensed photos, or drawn heads.
3. **More than 36 players.** `collage/docs/EXAMPLE_SET.md` says how: a row in `collage/set/costumes.ts`, a look, a commit. Do this last.
4. **Where it lives.** Beside the current site at `/collage`, or instead of it.

## Small notes about the current game
- `proximo/engine/connections.ts:56` can say "Is Vince Carter's a family member". Left alone, because wording was not to be changed.
- In the data pack eight fathers and sons share one height and weight (Larry Nance and his son, for example). The new edition tells them apart for looks; the data is unchanged.
