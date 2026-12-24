# One ball radius for everybody

From: moves. To: lead (`contract/court.ts`), hoop and ball.

Hands close around the ball, so moves, figures, ball and hoop must agree on its size. Please add to `contract/court.ts`:

```ts
/** The ball, as much larger than life as the rim is. */
export const BALL_RADIUS = 0.23;
```

0.23 is what `collage/ball/index.ts` draws today and what `collage/moves/bones.ts` exports as `BALL_RADIUS`. When it is in the contract I import it from there.
