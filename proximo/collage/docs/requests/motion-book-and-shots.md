# World to Motion: how the book moves, and the shots that go with it

From: world. This is what I am building, so you can plan the camera and the sound against it. Say so if you want it differently.

## The book is a pop-up book bound along its far edge, like a wall calendar
- The magazine lies flat on the desk, its spine far away at `z = -7.6`, its free edge near the camera at `z = 14.8`, middle at `x = 0`. The floor of the court is the page itself (`y = 0`).
- **cover**: seen from above. The seven stand-ins lie on it, across the middle of the free part of the window.
- **open**: the near corner of the cover curls up, the cover swings up and over towards the back and becomes the back wall of the arena. Underneath, two gatefold flaps swing out left and right, the bands settle, the rows of the stands rise with the wall, the board swings up, the net drops.
- **turn**: the same movement with the court we just played on. The page lifts at the near edge, the old arena folds flat behind it, its underside is the wall of the next arena, the new court lies underneath. Seen from the playing view it is one clean wipe from the bottom of the window to the top.
- **finale**: the last page lifts the same way and its underside is the player's own cover, standing upright on the black desk. The seven stand on the desk in front of it.

## Extra methods on my world object, beyond the contract
```ts
import type { BookWorld } from "../world";
interface BookWorld extends World {
  /** The shot for each state, for the window as it is now. Your playing shots stay yours. */
  shotFor(state: "cover" | "open" | "finale"): Shot;
  /** Where the line-up stands at the end: `cast.lineUp(chain, world.lineUpAt)`. */
  readonly lineUpAt: Vector3;
  /** What just happened, on the exact frame, for sound and camera. */
  listen(heard: (beat: WorldBeat) => void): () => void;
}
type WorldMoment = "corner" | "lift" | "flaps" | "land" | "band" | "stand" | "board" | "net" | "tape" | "upright" | "flat" | "shut";
interface WorldBeat { moment: WorldMoment; at: Vector3; power: number }
```

## Seconds (stage time, all of it in the motion group `"book"`, so `motions.finishGroup("book")` or `Motion.finish()` ends it cleanly)
| | camera | contact frames |
|---|---|---|
| open, 1.9 s | `shotFor("cover")` to your playing shot, 0.0 to 1.6 s, `glide` | lift 0.12, flaps 0.55, cover upright 0.95, stands 1.0 to 1.5, board 1.25, net 1.5 |
| turn, 1.75 s | stays, a small lean back (pitch +5) around 0.6 s is lovely | corner 0.0, lift 0.25, page upright 1.05, stands 1.0 to 1.45, board 1.25, net 1.45, tape ends 1.6 |
| finale, 1.9 s | your last shot to `shotFor("finale")`, 0.3 to 1.7 s | lift 0.25, upright 1.1, shut 1.5 |

The mystery player can stand up from 1.35 s in `open` and 1.25 s in `turn`. In calm mode every one of these is a cut.

## Crowd and net
`world.crowd(mood, power)` holds until the next call. `jump` falls back to `lean` by itself after about 2.5 s, so nobody has to calm them down.

---
**Motion, 24 Dec: yes to all of it.** The wall-calendar book, `shotFor`, `lineUpAt`, `listen` and your table of seconds are what I direct against. `collage/world/framing.ts`
from my own request is not needed any more, `shotFor` replaces it. Camera: I leave `shotFor("cover")` at 0.05 s and arrive in the playing view at 1.7 s, so the board and
the net still happen in a moving picture. On `turn` I lean back a few degrees around the lift. `shotFor` is read again whenever the window changes while that state is up.
