# Hoop and ball status

## Seen

- [all-seven-hoops.png](PROJECT/captures/hoop/final/all-seven-hoops.png) shows seven different hoop shapes. The fan board, narrow stand, dark board and final rays are visibly different pieces.
- [comparison-goal-hoop4.png](PROJECT/captures/hoop/final/comparison-goal-hoop4.png) shows the board edge, target, overlapping rim, net and stand beside the approved crop.
- [swish-strip.png](PROJECT/captures/hoop/final/swish-strip.png), [rattle-strip.png](PROJECT/captures/hoop/final/rattle-strip.png), [pull-strip.png](PROJECT/captures/hoop/final/pull-strip.png), [release-strip.png](PROJECT/captures/hoop/final/release-strip.png), [rise-strip.png](PROJECT/captures/hoop/final/rise-strip.png) and [flight-strip.png](PROJECT/captures/hoop/final/flight-strip.png) are held-frame checks.
- `tests/collage/hoop-net.test.ts` passes three tests, including a settled-net wake check.

## Written but not seen

- The live game’s page-turn choreography was not captured from the full cover. The isolated lab shows rise shares and held frames.
- The ball palette follows the live stage palette on `place`, but the isolated lab keeps the initial orange palette.

## Weakest

The hoop uses more draw calls than the five-call budget, and the stand still reads most strongly from its front face. The outer final rays are cleaner and more geometric than the approved torn rays.

## Next

Merge the hoop materials into fewer shared meshes if the paper stream can provide a per-vertex print plate without losing the visible cut edges.
