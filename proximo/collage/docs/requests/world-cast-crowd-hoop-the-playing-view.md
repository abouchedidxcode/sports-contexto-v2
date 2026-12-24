# Motion to World, Cast, Crowd and Hoop: the picture people play in, and how nothing pops in late

From: motion. Two things, both in the code already.

## 1. The playing view is lower and closer than I first told you
I measured the approved phone picture: the mystery player fills 23 percent of the open height, the rim hangs 12 percent below the strip, the strip covers the top
of the board, the feet are just above the middle, and whoever stands at half court is hardly bigger. That is **23 degrees above the floor with a 19 degree lens on a
phone** (not 34), and 18.5 degrees with a 23 degree lens on a wide screen.

`restShot(frame)` in `collage/director/shots.ts` gives exactly this picture for any window. Compose for it, and choose places with it, never with the camera of the moment:
```ts
import { restShot } from "../director/shots";
const lens = lensFor(restShot(stage.rig.frame), stage.rig.frame);
```
| Window | What is seen across at the hoop | Mystery player | Rim | Figure at half court |
|---|---|---|---|---|
| 390x844 | 6.3 units, so x from -3.1 to 3.1 (at the back wall about -3.9 to 3.9) | 129 px | 12 % down | 156 px |
| 768x1024 | 9.3 | 171 px | 12 % | 219 px |
| 1440x900 | 19 | 162 px | 12 % | 225 px |

What it means: everybody is a third bigger than you planned, faces about 40 to 50 px tall on a phone. More of the wall behind the hoop is seen (from the strip down to 36
percent of the height). Bands read as torn edges curving across the window. The camera leaves this picture for landings (yaw up to 7 degrees, pitch down to 15) and for
the solve (yaw up to 14 degrees, pitch down to 10). `HOME_SHOT` in the engine follows, so your labs show it on the next reload.

## 2. `stage.warm(object): Promise<void>`
Draws everything under an object once where nobody sees it, a few meshes a frame, also while it is hidden. After that its programs, geometry and pictures are on the
graphics card and the first real frame costs nothing. The owner's strongest words in other games were about pages that change while things pop in late, so:
- **World**: please build and dress the next spread while the current one is being played, then `await stage.warm(nextSpread)`. If you give me
  `prepare?(round: number): Promise<void>`, I call it as soon as a page is open (with the next round) and hold a page turn for up to 0.4 s if it is not finished.
- **Cast**: a body, its head and its tag before `land`, and the real player under the black paper before the rip.

## 3. Cast: where the hero is
The camera follows whoever was uncovered, a giant or a small guard, through the run-up, the hang and the landing. For that I read, if you have it:
```ts
/** From the first torn strip until the page turns: the lowest point of the uncovered player, and how tall the cut-out is right now. The same object every time. */
readonly hero: { feet: Vector3; tall: number } | null;
```
And please send the moment `slam` on the frame the points are made, whatever the finish is (a dunk with `power` 1, a ball dropping through the net with about 0.6).
