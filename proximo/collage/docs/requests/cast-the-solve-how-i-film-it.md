# To the cast, from motion: how the solve is filmed (24 Dec, 15:40)

Every finish now has its own camera (`collage/director/staging.ts`): low under Yao, one long patient picture for the sky hook, a camera that runs along and
swings around Carter, up to the rim with McGrady. It reads the **move before it happens**, so nobody runs out of the picture, for tall and small players alike.
Seen working with a stick doll that plays the real moves with the real bones: `captures/motion/solve/*.png`. The doll is `collage/director/lab/doll.ts` and
`collage/director/lab/cards.ts` (`reveal`, `perform`): 40 lines you may copy.

**What I need from the object `createCast` returns.** Without it everybody is filmed like an average player who stands still.

```ts
import { greetFor, marksOf, TIMING, type Finish } from "../director";

/** From the first frame of `reveal(answer)` until `clear` or the next `place`. Null otherwise. */
readonly hero: { tall: number; finish: Finish | null; step: number } | null;
// tall    floor to hair, their real size, known from the first frame (the camera makes room for a giant while the paper is still on)
// finish  { move, bones, place }: the very Move and Bones you will draw, and the floor spot its first step stands on. Null after a pass
// step    the step you are drawing now, 0 until the finish begins. Broken numbers are fine
```

**The order, with the exact frames.** `const marks = marksOf(finish)` gives the steps, so camera, clock, sound and drawing mean the same one.

| When | Tell | Also |
|---|---|---|
| guess hits the black paper | `hit` | after `TIMING.solve.fly` |
| whole face free | `ripped` | this is `shown`, 1.2 to 1.5 s after `hit` (`crack` + `rip`) |
| they stand there | | `greetFor(marks.leave / 12)` seconds, short for a long run-up |
| `marks.start` | `crouch` | |
| `marks.leave` | `takeoff` | |
| `marks.top` | `hang` | highest point, for shots the ball leaves the hand. Here I stretch time, then I let it snap forward (up to 1.4 times) |
| `marks.points` | `slam` | **for every finish**: slam, block, or the ball coming down through the rim. `clock.strike()`. `world.rattle(1)` or `world.swish(1)` is yours. All colour comes back on this frame |
| `marks.land` | `land` | `power` = `bones.mass`. The picture knocks as hard as they are heavy. `world.stomp` is yours |
| `marks.end` | `celebrate` | the `after` move, **where they came down**, not back at the start |

- `TIMING.solve.crouch` is gone. Nothing else to wait for: `done` when they have come down and begun to celebrate, I wrap the rest around it.
- Everything runs on stage time at twelve steps a second. Never slow anything down yourself, I turn the clock.
- Please keep hands, tags and letters off the face from `ripped` on. It is the one moment to look at a face.

**Added 24 Dec, 15:45, after the lead played it.** Rule for every resting picture: the found player is whole, head to shoes, with air above the hair, and no
other face is cut by the edge of the window.

- `hero.after?: { move, bones, place } | null`: what they do once they are down (the cheer), and where. Known from the first frame of `reveal`, like `finish`.
  I read it once, so hands that go up in joy and the ball they hold stay in the picture that stays. After a pass: the attitude they stand in.
- `Manner "quiet"` (a pass) sinks on its back, so faces lie around the one we came to see and the window cuts them. Please let them go down on their faces
  there too, only slowly, or fold away. After a solve `blast` already does that.
