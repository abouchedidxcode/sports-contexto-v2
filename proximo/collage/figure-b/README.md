# Figure B

`createFigureFactory` in [index.ts](index.ts) implements the figure contract. It needs the stage's WebGL2 renderer and a browser canvas. Wait for `factory.ready`, create one figure per player and call `print(rig)` on a change of pose. The two textures are stable until disposal. Update the cut, origin and pins on every print. A second print replaces the first on the same figure. The factory never reads a roster or a face.

## Drawing a body

- [Loft](loft.ts) sweeps sections directly along the posed bones. One interleaved buffer contains a whole player, including the soles and the laces. Central differences across each section and between sections give a smooth normal. Only the used ranges go to the GPU.
- [Limbs](anatomy.ts) carry a continuous section across each bent knee and elbow. The inside compresses, the biceps peak moves with flexion and the forearm turns toward the thumb. Thigh, patella, calf and Achilles each have separate profiles. Length and mass come from Moves, including its surface measurements for hand contacts.
- [Hands](hands.ts) have four three-segment fingers, an opposing thumb, palm pads and knuckles. The planes of a two-handed hold are tangent to a sphere at the ball centre. Pads near the leather press against its surface. The rig supplies the hand shape and side.
- [Jersey](jersey.ts) and [shorts](shorts.ts) compute drape from shoulder lift, spinal twist, thigh direction and opening at the hip. The two shorts panels join at the waistband and flare into rolled hems. It is a function of one pose, so jumping to an arbitrary drawing needs no cloth simulation history.
- [Shoes](shoes.ts) bend at the ball of the foot. [Gear](gear.ts) handles the different socks and bands. [Lettering](type.ts) builds an appliqué from original A–Z paths with the team's trim, piping, slant and arch. The shader assigns gear, panels, pinstripes, seams and stripes in local surface coordinates.
- [Scissors](cut.ts) mark projected vertices, expand the mask, walk the outer edge and large internal holes, then smooth and simplify at a varying tolerance. The frame is measured from the complete mesh on each print. No GPU readback is needed to find the cut.

## Printing

The first draw makes a 512 × 512 depth map from the upper left. The second lights the posed mesh into two temporary textures, with [brush strokes](ink.ts) attached to the turning body and folds. The third follows depth changes and the silhouette with a heavier stroke on the shadow side, adds short-range occlusion and writes both finished plates. [Shaders](shaders.ts) keep the final colour and ink separate so Paper can choose the screen at viewing distance.

The RGB of `flats` holds ready-mixed print values. Alpha selects skin for newsprint. The RGBA of `ink` holds line, shade, garment code and silhouette. Use `texelFetch` at level zero for garment codes. Line and shade can be filtered normally.

## Seating the supplied photo

The contract stops at the neck. [PhotoPress](photo.ts) is the optional companion used by the contest lab. Cast must opt into it to match the sheets. It takes the existing sRGB photo at its native dimensions, develops ink and colour, and samples the body under the end of the throat. The two pieces use the same `FIGURE_DOTS` pitch of 0.0124 court units. Paper supplies the final dots and paper grain.

1. Before posing, set `girthOf(bones).neck` to half the measured photo neck times `TUNING.neckWide`. Use Cast's `skinFor` for the paint and use newsprint for a monochrome original.
2. Retain a `PhotoPress` for each visible head. Call `expose(renderer, head.photo, seat, picture, news)` after a new body print or a change of ink. The seat is the actual face position in rig space, its counterclockwise paper rotation, the photo pin, width of throat and height of the whole photo. The lab uses the neck root plus `TUNING.throat` along the neck, and rotates by `head.tilt - picture.anchors.neck.angle`.
3. Give the returned `flats` and `plate` to the head piece with the same news setting as the body. Clear the ordinary photo input for this piece. See [the complete example](../../app/collage/lab/figure-b/proof.ts).
4. On context return, call `factory.restore()` first and then `film.restore(renderer)` for each head. The factory keeps its own copy of each last rig, even if Moves has overwritten the caller's rig. Dispose retired figures and films. The factory releases all still-live bodies and its shared buffers when disposed.

## Reproducing the proofs

Run these from the app root. The lab script uses muted headless Chromium with Metal through the team queue. The supplied looks and photo library must be present locally.

```sh
node collage/qa/slot.mjs --quiet --patience 1 -- node app/collage/lab/figure-b/capture.mjs all
FIGURE_AUDIT=1 node collage/qa/slot.mjs -- node app/collage/lab/figure-b/capture.mjs checks seven seven-news action strip phone roster finishes
node collage/qa/slot.mjs -- node_modules/.bin/tsx collage/figure-b/inspect.ts all
npx tsc --noEmit -p .
```

The first command writes five PNGs and `cost.json` to the project captures folder under `figure-contest/b`. The second checks GPU output and repeats the five proofs alongside two supplementary 36-player contact sheets under `figure-b`. Those two sheets use the live stance and representative finish frame for each costume. The dev route under `/collage/lab/figure-b?id=...` shows a single example.

The contest portraits are individual IK studies on the shared skeleton. The action study uses the shared solver, with a custom hook extension and a windmill sequence, the jump shot one frame after release, the low gather of the double clutch, the catch off the glass, the swat and the tiptoe reach. The lab adjusts viewpoint, guide arm and palm rotation to separate silhouettes. The windmill strip shows 16 selected drawings from run-up through landing. The lab's ball, finger depth mask and paper layout are standalone aids. Live gameplay uses its own ball, stage, poses and camera.

The cut check covers all held frames of each example's stance, finish and celebration, plus every named move on five anonymous stress fixtures. It tests finite geometry, depth range and point containment against the cut and its holes. Some names in Moves share recipes. The GPU check reads all six garment codes, changes the original rig, forces a context loss and compares the restored colour and ink bytes at every size and on one photographic head.

## Cost on this Mac

Muted Chromium on Metal, in the quiet lane of the shared queue. The sample cycles through a dunk with wristbands. Each tier had 40 warm-up prints, then 200 timed prints. The synchronous call includes mesh construction, cutting, GPU submission and the copy of the pose for restoration. The last column includes a blocking readback of one ink pixel to ensure completion. The shipped path never reads pixels back.

| Tier | Texture size | Mesh mean, ms | Cut mean, ms | Print median / p95 / worst, ms | With readback median / worst, ms |
| --- | --- | ---: | ---: | ---: | ---: |
| hero | 896 × 1280 | 0.5165 | 0.214 | 0.8 / 0.9 / 1 | 1.5 / 2.3 |
| court | 320 × 480 | 0.316 | 0.1955 | 0.6 / 0.7 / 0.7 | 1.1 / 1.5 |
| small | 160 × 224 | 0.2415 | 0.181 | 0.5 / 0.6 / 0.7 | 0.9 / 1.5 |

Mesh and scissors times are separate means over 200 calls. The latter holds the mesh fixed. These are diagnostics and should not be added to the overall print time.

| Tier | Vertices | Triangles across three draws | Upload bytes | Pair of output plates with mips, bytes | Shared negative, bytes |
| --- | ---: | ---: | ---: | ---: | ---: |
| hero | 12,488 | 45,290 | 585,432 | 12,233,344 | 13,762,560 |
| court | 8,006 | 28,290 | 373,080 | 1,638,336 | 1,843,200 |
| small | 6,190 | 21,426 | 287,112 | 382,256 | 430,080 |

The shadow and colour passes each draw the figure once. The third draw is a two-triangle rectangle. The shared light map costs 2,097,152 bytes, and the geometry buffers reserve 1,152,000 bytes per copy. Each figure has a 256 × 112 lettering mask of about 152,918 bytes including mipmaps. Texture sizes assume RGBA8 and four bytes per depth sample, excluding driver allocation overhead.

The optional photo pass adds one draw and two triangles. Its paired plates for the sample head take 1,983,176 bytes including mipmaps. Across the three runs its mean submission time was 0.0045–0.008 ms and its median time including a blocking readback was 0.3–0.4 ms. Browser timer precision limits the accuracy of small values.

The standalone body entry was 43,428 bytes minified or 19,040 bytes gzipped with Three.js external. The optional photo entry was 1,961 bytes gzipped. Neither adds static art. These figures exclude the stage, Paper, the existing photo files and the lab.

## Checks and limits

On 24 December the final cut check covered 25,877 poses per tier with zero escaped vertices across the three tiers. The restoration check matched 10,690,560 bytes of body plates and 1,488,000 bytes of photograph plates at level zero. The lab verified that the sheet frame was clear and every requested photo was present. All 13,419,104 body texels at half opacity or above across the five contest sheets and two roster sheets intersected the paper. The five audited PNGs were byte-identical to their contest copies.

At playing size, use court or small, keep the last print visible between held poses and reserve hero for the close shot. The phone sheet is a 390 × 844 layout rendered at 3× on the Mac. The 8 ms target on a physical mid-range phone and the complete path through the game's cover remain unmeasured. In the stage I would first check steep head tilts and contact between a hand and the live ball. The lab uses a depth mask for that contact.
