# Hoop and ball implementation report

## Seen captures

- Seven round-specific hoops are on [all-seven-hoops.png](PROJECT/captures/hoop/final/all-seven-hoops.png). Round 2 has a fan board, round 3 a narrow stand, round 6 a dark board and round 7 red paper rays.
- The approved round 4 picture is beside the current cut-out in [comparison-goal-hoop4.png](PROJECT/captures/hoop/final/comparison-goal-hoop4.png).
- The held frames are in [rise-strip.png](PROJECT/captures/hoop/final/rise-strip.png), [swish-strip.png](PROJECT/captures/hoop/final/swish-strip.png), [rattle-strip.png](PROJECT/captures/hoop/final/rattle-strip.png), [pull-strip.png](PROJECT/captures/hoop/final/pull-strip.png), [release-strip.png](PROJECT/captures/hoop/final/release-strip.png) and [flight-strip.png](PROJECT/captures/hoop/final/flight-strip.png).

## What the pictures show

The board has a cream outer cut, black inner edge, scratches and a dotted upper corner. The orange target is open in the middle. The rim is a level ellipse that overlaps the lower board edge, with a short orange bracket. The net is a wide cream ribbon lattice with black edges and a scalloped lower edge. The stand is a tapered blue or round-specific spot-colour tower with a wide foot and a halftone side. The ball has a cream paper border, orange face and four ink seam curves. The swish strip shows the net widening and folding as one curtain. Round 7 has red rays behind the board.

## Measured capture cost

The static high-quality phone capture reported 24 draw calls, 5,256 triangles, 59.7 fps and a 34.2 ms worst frame during warm-up. The swish capture reported 25 draw calls, 5,262 triangles, 59 fps and a 22.9 ms worst frame. The pull capture reported 40 draw calls, 7,859 triangles, 59.1 fps and a 34 ms worst frame.

## Still weaker than the approved picture

The stand remains a single front tower in the playing view, so its second side is only visible as a halftone strip. The ball stays orange in the isolated lab while the hoop palettes change. The hoop draw-call count is above the five-call target, although the phone capture stayed near 60 fps. The final board rays are stronger and cleaner than the torn-paper rays in the approved picture.
