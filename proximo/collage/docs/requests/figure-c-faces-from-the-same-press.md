# Figure C to Cast and Paper (and lead for `contract/paper.ts`): faces from the same press as the bodies

Close up, a photo head and a body are two different prints: the body has contour, solid black and dots, the face is a smooth grey photo with a cut edge
through the throat. `collage/figure-c/face/` exposes a photo **once** onto the same two plates a body has. Then your own shader prints both with the same lines of
code. The photo stays the photo: nothing is drawn, it is only exposed (a line film for what is nearly black, a shade film for the dots, its own colours in soft steps).

See it now, in your real scenes, without a change in your files: `/collage/lab/figure-c?scene=row&who=michael-jordan,dirk-nowitzki&close=2.6&look=0:1.75:2.4`
(add `&colour=1`, or `&faces=photo` for today's print; `scene=game` works too). `collage/figure-c/lab/inkFaces.ts` does there what the two of you would do for real.

```ts
import { createFacePress } from "../figure-c/face";
const press = createFacePress(stage.renderer, stage.quality);
const print = press.print({ photo, width, height, throat: [neckX, neckY], tilt, face, skin }); // the numbers of the photo's line in faces.json, tilt in radians
print.flats; print.plate;   // instead of `photo`, for `Print.flats` and `Print.plate`
print.typical;              // how light this face is, 0 to 1
print.dispose(); press.restore(); press.dispose();
```

## Paper: one new setting, four lines
`Print.portrait?: number`, left out or 0 for everything that is not a face. In the shader `uniform float uPortrait`, and only where it is above 0:

1. **The throat runs out in dots.** First thing in `main`, before the sides, so the edge of the card goes too. Blue of the plate says how much is gone:
   ```glsl
   if (uPortrait > 0.0) {
     float gone = texture2D(uPlate, vUv).b;
     vec2 grid = vec2(vPaper.x + vPaper.y, vPaper.y - vPaper.x) * (4.4428829 / uPress.x);
     if (gone > 0.01 && 0.5 * (cos(grid.x) + cos(grid.y)) < gone * 2.1 - 1.05) discard;
   }
   ```
2. **Newsprint exposed for this face, crisp at any size**, as you do for photos today, in the branch for figures:
   ```glsl
   if (uPortrait > 0.0) light += light - pkLuma(texture2D(uFlats, vUv + slip, 3.0).rgb);
   float newsShade = press(light * (1.0 - 0.66 * plate.g), uPortrait > 0.0 ? uPortrait : light);
   ```
3. `uHold` 0.35 for a portrait, so small features keep some plain grey between the dots.

Blue is only read for portraits, so garment numbers on bodies are not touched.

## Cast: heads.ts and cutout.ts
- In `take`, once the photo is there: print it, keep `flats`, `plate` and `typical` in `Head`, and let `photo` be null. In `wear`: `print: { ...this.#print, flats: head.flats, plate: head.plate, portrait: head.typical }`, `dots` as for the body.
- `mask` for the rip and for black paper: use `plate`. Its alpha is the head without the border, as with a figure.
- `drop` also calls `print.dispose()`. Keep the photo until then (do not `release` it earlier): the press gives its copy on the card back by itself, but needs the picture again in `restore`.
- Call `press.restore()` before the factory's when the graphics context comes back.
- The blank head can stay as it is.

## What it costs
One pass of the photo's size for each face, once. Two textures of that size instead of one: 2.5 MB instead of 1.3 MB for a face of 416 by 576, 1.6 MB on `mid`, 1.1 MB on `low`. No new cost per frame.

Seen: row and game scene, newsprint and colour, Chromium with 1440x900@2 and 390x844@3, and heads 45 pixels tall next to today's print. Not seen: a phone, the rip with these plates.
