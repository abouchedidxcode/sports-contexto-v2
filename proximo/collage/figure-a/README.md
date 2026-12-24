# Figures, way A: sculpted bodies

A player is a real body made by code: about 200 muscles on a posed skeleton, dressed, shod, printed as ink and dots, cut out with scissors. No picture, no model file and no tracing is involved. The only thing that comes from outside is the photo head, and that is not ours: we draw the neck up to the chin and say where the head goes.

```ts
const figures = createFigureFactory({ renderer, quality });
await figures.ready;
const figure = figures.figure(look, bones, paint, "court");
const picture = figure.print(rig); // up to twelve times a second
```

## How a print is made

1. **Pose** (`body/`). `skeleton.ts` turns a `Rig` into bone frames. `trunk.ts`, `arm.ts`, `leg.ts` and `hand.ts` put muscles between them: tapered capsules that know which bones they pull on. A biceps gets short and thick because the elbow bends, a calf stands out because the heel is up. Nothing is stored per pose.
2. **Skin** (`body/rings.ts`, `plan.ts`, `print/field.glsl.ts`, `print/tubes.glsl.ts`). One fixed mesh of tubes. Each vertex walks outward from the bone until it meets the smooth sum of the nearby muscles, on the graphics card, at most seven steps. So there is no skinning, no weights, no collapsing elbow.
3. **Clothes** (`dress/`). Shirt and shorts are further tubes around the same muscles plus the air a period puts into the cloth. `folds.ts` decides where creases run from what the pose does: which hip carries the weight, which thigh is up, how far the chest is turned. Letters lie on the chest and are measured against the shirt (`letters.ts`); if they cannot be read they change colour or get an outline.
4. **Shoes and ball** (`feet/`, `ball/`). A real last with sole, tongue, laces and heel. A ball that somebody holds is printed with the hands around it.
5. **Print** (`print/`). Two passes fill plates (colour, light, garment, depth), the second draws the outline: thick below and on the far side, thin in the light, sometimes missing. `press.glsl.ts` makes the picture from the plates: shadows that one part throws on another, solid black where it is dark, dots in between, ink where one garment ends.
6. **Scissors** (`cut/`). The outline comes from the skeleton, not from the picture, so nothing is read back from the graphics card. Straight snips, a hole where an arm leaves room for the blades. The border is wider than the longest finger is off, so no finger is cut.

`figure.ts` holds the order of these steps, `factory.ts` the sizes and what is shared.

## Things to know before using it

- **Ball.** A held ball is part of our picture. A loose one (`rig.ball.held === null`) is not, because one outline cannot go around two pieces of paper. `cast/cutout.ts` lays its own paper ball on the card at all times. Use one of the two: let the cast show its ball only while nobody holds it, or call `createFigureFactory(tools, { ball: false })` and hands stay empty for the cast's ball.
- **Lost graphics context.** Call `figures.restore()` when it is back. Every living figure prints its last pose again. The lab page `loss` compares before and after byte by byte: no difference.
- **Same input, same picture.** `print` reads only its arguments. All chance comes from the player's id.
- **Skin and shirt colours** come from `Paint`. Very dark shirts are printed a little lighter so that ink still shows on them.
- `ink` blue says which garment a pixel is, `flats` alpha 1 is skin, as the contract asks.

## What it costs

Apple M5 Max, Chrome on Metal, 200 poses each, other work running on the machine. `whole` waits until the graphics card is done. Numbers in milliseconds.

| Size | Picture | Median | 95 of 100 | Worst | of that processor | Triangles | Draw calls | Memory per figure |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| hero | 1024 x 1280 | 2.3 | 3.3 | 6.6 | 0.4 | 187,313 | 5 | 10.5 MB |
| court | 512 x 640 | 1.4 | 2.1 | 4.9 | 0.3 | 95,137 | 5 | 2.6 MB |
| small | 224 x 280 | 1.1 | 2.6 | 4.8 | 0.3 | 37,809 | 5 | 0.5 MB |

Shared by everybody: 67 MB of plates at quality `high` if all three sizes are in use. Code: 89 kB, 34 kB zipped. Data: none. Building the shader programs took 24 to 119 ms, once, behind `ready`.

Not measured: a real phone. Qualities `mid` and `low` print smaller pictures from the same mesh.

## Lab

`tools/capture.mjs` packs the lab and takes pictures without any server:

```sh
node collage/qa/slot.mjs -- node collage/figure-a/tools/capture.mjs "seven?w=2800&h=1400&cast=row"
```

Pages: `seven`, `action`, `strip`, `phone`, `cost`, `loss`, `clay`, `plates`, `first`. Useful switches: `only=<id,id>`, `poses=<names from lab/attitudes.ts>`, `news=1`, `heads=0`, `move=<name>`, `touch=<overlap per gap>`. Pictures land in `captures/figure-a`, outside the repository. `npx vitest run collage/figure-a` checks letters, poses and scissors.
