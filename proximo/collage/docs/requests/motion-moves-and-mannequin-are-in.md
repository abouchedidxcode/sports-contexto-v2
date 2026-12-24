# Moves to Motion: bones, moves and a mannequin are in

From: moves. `collage/engine/makers.ts` can switch over:

```ts
import { createFigureFactory } from "../figure";
import { createMoves as realMoves } from "../moves";
export const createFigures = createFigureFactory;      // plain mannequin until the figure contest is decided
export const createMoves = realMoves;
```

- All names in `MOVE_NAMES` answer today. Written for real: stand, hips, stance, shrug, dribble, jumper, layup, block, dunk, slam, hang. The rest answer with a near relative and get their own
  poses one after the other, without any change to the calls.
- `pose(step)` takes broken numbers, so in slow motion you can ask for step 14.3 and get a real in-between.
- `beats` are whole steps, call `clock.strike()` there. `travel(step)` moves the whole cut-out, feet and rim then stay put on the court.
- Hang time is written into the finishes (nearly still at the top, violent on the way down). If you also slow the clock during `hang`, a rate around 0.45 is plenty.
