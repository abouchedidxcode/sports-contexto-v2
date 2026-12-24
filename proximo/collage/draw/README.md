# Drawing kit

Paper, rips, tape, metal, ink, stickers and halftone, all made in code. Import from `@/collage/draw`, for three.js textures from `@/collage/draw/three`.
Same seed, same picture, on every machine. Nothing runs on import. Specimen sheets: http://localhost:3310/collage/lab/draw (`?show=spread,edges,fixings,strokes,stickers,tones,stocks&palette=sherbet`).

## House rules
- **Units** are CSS pixels. For the stage pass `unit`, the length of one CSS pixel in world units (about `0.012`), so grain and bites keep their real size.
- **Direction**: x right, y down, clockwise from the upper left, light from the upper left. `cutShapeOf(points, width, height)` gives the `CutShape` for `paper.piece`.
- **Seed** is a number or a word. Use the player id or the label, never `Math.random()`.
- **Two ways to draw**: outlines (`.path`, `.points`) for SVG and geometry, or printed pictures with grain, wear and shadow (`print…`).
- **Print once and keep it.** A tag takes a few milliseconds, a panel about a tenth of a second. Never print per frame.
- Content policy: no `blob:` addresses. The kit hands out path data, `data:` addresses, canvases, typed arrays and files of this site.

## Printing
```ts
const store = await loadPixels(["cream", "poster", "core"], ["poster"]);   // decoded once, then kept. Outside a browser pass your own `decode`
const picture = printPaper(sheet({ width: 340, height: 120, seed: "clue" }), { tint: palette.spot1, wear: 0.8, folds: 1 }, scale, store);
stamp(context, picture);          // on a 2D canvas, at its own place
const canvas = canvasOf(picture); // or as a canvas
```
`scale` is pixels per unit: `devicePixelRatio` on a page. A `Picture` is `{ x, y, width, height, scale, data }`, plain RGBA, and fits `ImageData` and `DataTexture`.

| `printPaper` look | Meaning |
|---|---|
| `stock` or `tint` | A paper (`cream`, `news`, `black`, `kraft`, `poster`, `maple`, `core`) or any `#rrggbb` printed on poster paper. |
| `wear`, `folds` | Old scratches and wrinkles, 0 to 1. Creases of this one sheet, about 1 or 2. |
| `rubbed`, `age`, `thin` | Ink gone at the corners. Yellowed rim. Paper showing through a thin roller. All 0 to 1. |
| `ear` | `{ corner: "ne", size: 15 }`: a corner folded over. |
| `lift` | 0 no shadow (the stage casts its own), 1 lying, 3 lifted. |
| `wide` | For sheets over 500 pixels: nothing ever repeats. |

`layStock(view, unit, look, store)` fills a rectangle with paper.

## Shapes of paper
`sheet({ width, height, seed, edges, depth, lip })`: `edges` is `"torn"`, `"cut"` or `"straight"`, or one per side. `scrap(corners, kinds, options)` does any polygon, `scrap(starry(0, 0, 20, 11, 14).line, ["cut"])` a burst.
`band(line, rest, options)` is one long rip along a curve: the paper lies to the right of the line, `rest` closes it. `tearAlong(line, seed, { depth, lip }, unit)` gives the open rip only.
For SVG: `path` whole piece in the colour of the core, `facePath` the print on top, `lipPath` the core alone (evenodd), `fibrePath` loose fibres, `points` and `face` as points.

## Tape and metal
`printTape(tape({ length: 90, seed }), { kind: "masking" | "clear" | "#1a7fc4", hides }, scale, store)` is really see-through. `ends: "hand"` is ripped, `crumple` 0 to 2.
`printStaple({ seed }, scale)`, `printPin({ seed, metal }, scale)`. A clip has two halves: `const { back, front } = clip({ seed })`, print `back`, then the page, then `front`, with `printClip(half, { seed, metal }, scale)`. `metal` is `steel`, `brass` or a colour.

## Ink
```ts
const mark = circled(150, 60, { seed: id, width: 5 });
<path d={mark.path} fill="currentColor" />        // fill it, never stroke it. mark.at(share) while it is drawn, over mark.seconds
const reel = inkReel(printInk(mark, { colour }, scale, store)); reel.show(share);   // the same with real grain, only new pixels cost time
```
`underline`, `circled`, `tick`, `cross`, `crossOut`, `arrow`, `zigzag`, `scribble` (`way: "right" | "down"`), `speedLines`, and `freehand(lines)` for the rest.
`nib`: `marker` felt tip, `crayon` grease pencil for scribbles, `brush` splits when dry, `pen` thin. `dry`, `shake`, `width`, `seed` for all. `mark.tip(share)` says where the pen is.

## Stickers
`printArt(ART.crown(), { colours, size: 64 }, scale, store)`, or `svgUrl(artSvg(ART.crown(), { colours, size: 64 }))` as a small `data:` picture. `border: 0` leaves the cut paper away. Names: see `ART`. `scissors(degrees)` opens at any angle around one pivot, `scissorHalf(side)` gives one blade.

## Papers for CSS
```tsx
<div style={paperStyle({ stock: "black", wear: true, seed: "wall", wide: true })} />
<div style={paperStyle({ tint: palette.spot1, wear: true, seed: "hint" })} />
```

## Dots, lines, hatching
CSS: `screenStyle(dotScreen({ tone, colour, pitch, angle }))`, `lineScreen`, `screenMask(…)` as a mask, `dotFade(width, height, tone, look)` for dots that grow.
Shaders: put `DRAW_GLSL` in front. `dkDots`, `dkLines`, `dkHatch` cover `tone` of the paper. Paper on the stage, always with the tooth last:
```glsl
vec4 s = dkStock(map, p / span);                       // not for maple: boards would melt, use texture(map, …)
vec3 paper = dkPaper(colour, s, lamp, gains);          // STOCKS.cream.toneGain and slopeGain
paper = dkOver(paper, dkWear(wear, p / 512.0, folds)); // optional, WEAR.black.folds
paper = dkOver(paper, dkTooth(tooth, p / 85.33));      // TOOTH.span. Without it paper looks like plastic
```
`dkInk(texel, share)` draws a stroke live. three.js: `stockTexture(store.stock.cream)`, `planeTexture(store.tooth)`, `planeTexture(store.wear.black)`, `inkTexture(picture)`, `pictureTexture(picture)`.

## Baking
`npx tsx collage/tools/draw/bake.ts [name …]` writes `public/collage/stock/`. Captures: `node collage/qa/slot.mjs -- node collage/tools/draw/look.mjs <folder> --show edges`.
