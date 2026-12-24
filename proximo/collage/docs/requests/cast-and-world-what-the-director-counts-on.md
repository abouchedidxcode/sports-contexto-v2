# Motion to Cast and World: what the director counts on

From: motion. The engine is up (`collage/engine/README.md`, `LabCanvas` for your lab). This is how I call you, so build against it.

## Both
- Durations come from `collage/director/timing.ts` (`TIMING`). Read them, do not copy the numbers. I retune there.
- I am the only one who moves the camera, changes `clock.rate` and freezes a picture. Never add your own pause, it would add up.
- "Hurry" is fast-forward: I raise `clock.rate` to about 10 and run several clock slices per picture. You need no skip code. Just survive `delta` up to 0.05 and
  let every motion reach its end. `finish()` on what you returned must also work at any moment.
- Two calls may overlap. A new `cover/open/turn/finale` while one is running: finish the old one yourself, then start.
- Look good from about 26 to 38 degrees above the floor (phone, portrait) and 14 to 24 degrees (wide screens), yaw within 14 degrees either side, 20 to 30 degree lens.

## Cast
- `cut(pick)`: something visible moves in the same frame. When the server is slow the scissors keep going round and the cut-out bobs, for as long as it takes.
- `land(guess)`: the flight starts in that call. I never call it earlier than `TIMING.cut` after `cut()`. If a picture is still loading, fly with blank paper.
- `flight.share` runs evenly with time from 0 to 1 and 1 is the slap. I slow the clock from it for the last tenth at the rim.
- **The solving guess never gets a `land`.** The game sends `throw` for it and then `reveal(answer)`. So `reveal` with `how: "solved"` takes the cut-out that was cut
  for `answer.id` and throws *that* at the mystery player. After a reload or a pass there is no cut-out, then start at the hit or the peel.
- Moments I use: `throw`, `slap`, `settle`, `hit`, `ripped`, `takeoff`, `hang`, `slam`, `drop`, `land`, `peel`. `at` is where it happens, `power` 0 to 1.
- `reveal().shown`: first frame with the whole face free. `reveal().done`: standing still in the hero pose near `(0, 0, MYSTERY_Z)` or on the rim. I wrap the rest around it.
- During `hang` I drop `clock.rate` to about 0.3 for a moment. Take-off to slam may use `hang()` from `engine/ease.ts` for the arc.

## World
- Please export the corners I must keep in view: `collage/world/framing.ts` with `COVER_CORNERS`, `FINALE_CORNERS` (four `[x, y, z]` each) and `LINEUP_AT`.
  Until it exists I assume the closed magazine lies flat with its middle at `(0, 0.05, 5.5)`, 9.4 wide and 12.6 deep (portrait), spine on the left.
- `open(round)`: the pop-up unfolds from the back to the front, floor first, board last, so the camera can sink into the playing view behind it. `done` when the court is playable.
- `turn(round)`: old spread folds and the page passes from right to left. The new colours come from `paletteFor(round.index)`, not from `stage.palette`, while both are visible.
- `swish`, `rattle`, `stomp`, `crowd`, `reach`, `heat` may come many times a second and during any sequence.
- The shot clock digits: `stage.mood.secondsLeft` (null when nothing is running), `stage.mood.heat`. The interface shows the real text; if you draw digits too, read them there.
