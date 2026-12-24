# Moves

Bones from real height and weight, and every pose of every move, solved in code. The types are in `collage/contract/figure.ts`.

```ts
import { createMoves } from "../moves";
const moves = createMoves();                              // on the stage it is already there: stage.moves
const bones = moves.bonesFor(look);                       // keep it, a move writes one track per bones object
const move = moves.move("dunk", { hand: look.hand, rim: [0 - x, RIM_HEIGHT, 0 - z], seed: 0.37 });
const step = (stage.clock.step - startedAt) * 12;          // whole or broken numbers, both are fine
rig = move.pose(step, bones, rig);                        // hand the same rig back in, nothing is allocated
const [x, y, z] = move.travel(step, bones);               // add this to the place of the whole cut-out
```

## What you can count on
- **Axes.** Metres. +x is the right of the picture, +y up, +z to the viewer. The rig's origin is the floor under the hips. `L` is the player's own left, so it is on the **right** of the picture.
- **Turns.** Identity is standing at attention: arms, hands, legs hang down (bone along local -y), palms to the thighs, thumbs to the viewer, spine up, feet to the viewer.
  - `turn.elbowL` is the hinge without any twist of the forearm. `turn.wristL` has the full twist. A forearm drawn between them should wind up along its length.
  - Knees fold to the back (shin turns around local +x), elbows fold to the front (around local -x).
  - Palm of the left hand looks along local -x, of the right hand along local +x. Thumbs are on local +z. Fingers point along local -y.
- **Feet.** `ankle` is the joint, `ankle` metres above the sole. `toe` is the ball of the foot, where a shoe bends: `FOOT.ball * bones.foot` in front of the ankle, `TOE_HEIGHT * bones.ankle` above the floor.
  The heel is `FOOT.heel * bones.foot` behind the ankle, the tip `FOOT.toes * bones.foot` in front of the toe joint. When the heel is up, `turn.toe` stays flat.
- **Shoulders** sit `SHOULDER_DROP * bones.chest` under the base of the neck and ride up with the arm. The collarbone keeps its length.
- **Head.** `at.head` is the chin and turns the photo. `body + head * HEAD_RISE` is the stature on the court; the rest of the photo is throat over the neck.
- **Flesh.** Hands rest on the surface described by `girthOf(bones)` (half widths of neck, chest, waist, thigh and so on). Draw close to it and palms touch hips, knees and ball.
- **The ball** has radius `BALL_RADIUS` (0.23) and lives in the rig's own space, like the hands. `held` tells you who has it. After a release it flies on its own path to `rim` and through it.
- **Jumps.** While the body is in the air `travel` carries it. Feet, rim and floor stay where they are on the court, so `travel + rig` never slides.
- **Ends.** A move that does not loop holds its last pose for as long as you like. Go on to the next one with `moves.between(from, to, share, into)`.
- `beats` are whole steps on which the contact is drawn. Call `clock.strike()` there.

## Looking at moves
- `http://localhost:3310/collage/lab/moves?move=dunk&who=muggsy,jordan,manute` prints every pose of a move for several bodies.
- As files: `node collage/qa/slot.mjs -- node collage/moves/tools/strips.mjs <folder> '[{"file":"dunk","move":"dunk","who":["jordan"],"columns":12,"wide":150}]'`

## Inside
`bones.ts` proportions. `goals.ts` what a pose may ask for (a hand on a hip, a foot on the floor). `track.ts` keys on lines of time. `solve.ts`, `limb.ts`, `hand.ts` goals to joints.
`recipe.ts` a written move becomes the contract's `Move`, one track per body. `library/` the moves. Left-handers get the exact mirror picture.
Moves that are not written yet answer with a near relative, so every name works.
