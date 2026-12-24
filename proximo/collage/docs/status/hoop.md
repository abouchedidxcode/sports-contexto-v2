# Hoop and ball status

## Seen
- `createHoop(stage)` builds a board, painted square, lower pad, folded-card arm/base, layered torus rim and a twelve-strand net at the court contract coordinates.
- `createBall(stage)` builds a printed sphere with three rotating seam loops and speed streaks.
- Live lab at `/collage/lab/hoop` responds to swish, rattle, hang, release, fold, rise, streak, round, slow motion and frame controls.
- Browser capture measured 12 draw calls, 5,736 triangles, 59 to 60 fps and 18.6 ms worst frame in the high-quality phone viewport.
- Net swish and settling are visible in [hoop-lab-swish.png](PROJECT/captures/hoop/hoop-lab-swish.png).

## Written but not seen
- Board, rim, stand and ball paper prints are created through `PaperKit`, but the current live paper shader has a GLSL compile error from its reserved `cast` identifier. The shader fix belongs to the paper stream.
- The full board shake and rim bend need a clean paper render before visual grading.

## Weakest
- [hoop-lab-rest.png](PROJECT/captures/hoop/hoop-lab-rest.png) is currently the weakest picture because only line geometry survives the shader compile error.

## Next
- Re-capture rest, swish, rattle and hang after the paper shader compile fix, then compare strips at phone and desktop sizes.
