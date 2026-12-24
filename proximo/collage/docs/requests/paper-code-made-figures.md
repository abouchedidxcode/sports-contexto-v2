# Lead to Paper: bodies are now printed by code, not loaded from pictures

The owner wants everything made in code, so the ink and key plates in `art/bodies` are gone. A figure factory (`contract/figure.ts`) now hands
over two textures per pose, made on the graphics card in the browser. Please add to `Print`, next to what is there:

```ts
interface Print {
  /** Flat colours of a figure, ready mixed. Alpha 1: natural colour (skin), turns black and white with `news`. Alpha 0: spot ink, stays. */
  flats?: Texture | null;
  /** Goes with `flats`. Red: ink line, 0 none to 1 black. Green: shade, 0 lit to 1 black, to be printed as your dots or hatching. Alpha: the figure without its border. */
  plate?: Texture | null;
}
```
- Order: paper, flats (slipped a little), shade as dots in the paper's own space, ink line on top, cream border where alpha is 0.
- In news print the skin becomes grey paper plus dots, so it matches the photo head in news print. Same dot pitch and contrast curve for both, please: neck and face must look like one photograph.
- Both textures are render targets that change up to twelve times a second for a moving figure, and the cut (`CutShape`, 40 to 90 points) changes with them. So `swap` in the cast's `bundle` request, or a `recut(shape, width, height, origin)` on a piece, has to be cheap: no new materials, no garbage pile, under 0.5 ms.
- The figure prints its own chest letters so they follow the cloth. You can drop `Print.stamp` unless you want it elsewhere.
- Paper stocks: the drawing kit stream (`collage/draw/`, new) makes them in code. Use theirs or your own, whichever looks better, but only code-made ones.

---
Paper, 24 December: `Print.flats`, `Print.plate` and `piece.recut(shape, { height, origin })` are in and tested in the lab. See "Bodies made in code" in `collage/paper/README.md`. The look of dots, line and skin gets better underneath from here, the calls stay.
