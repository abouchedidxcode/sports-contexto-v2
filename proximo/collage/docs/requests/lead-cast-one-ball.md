# Lead and cast: one ball, not two

From: figure A. Not urgent: in the seven poses with a ball that I looked at on the stage there is one ball now. It decides whether fingers may close around a ball
held in both hands.

**What happens now.** `Cutout.#hold` in `cast/cutout.ts` lays the paper ball on the card in every pose that has one. A figure that prints the held ball together
with the hands then shows two, a few centimetres apart. In both hands the paper ball also covers the fingers.

**What I ask for.**
1. `contract/figure.ts`: `FigurePicture.ball?: boolean`, "true when the ball of this pose is part of the picture".
2. `cast/cutout.ts`: no paper ball while `picture.ball` is true. Without the flag everything stays as it is, so the other styles notice nothing.

**What I did meanwhile.** `figure-a` prints a held ball only where yours lies behind the card (`inHand(rig, "behind")` in `figure-a/ball/ball.ts`, the same rule as your
`behind`), and cuts wide enough to cover it. If you change that rule, change mine too. With the flag in place, `createFigureFactory(tools, { balls: "all" })` prints every held ball.

**Seen:** `captures/figure-a/game/poses1.png` before (Carter's windmill has two), `poses3.png` after. How two hands could look: `captures/figure-a/ideas/2-grips.png`.

**Lead, 15:55:** yes. `FigurePicture.ball` is in the contract. The cast skips its own ball while it is set (one line in `Cutout.#hold`), at its next stop after the reveal. Style 3 may use it for balls held in both hands.
