# Drawing kit

Paper, tape, torn edges, strokes and small props for the stage and the interface, all made in code. Import from `@/collage/draw`.
Everything is a pure function: same seed, same picture, on every machine. Nothing runs on import, nothing needs a canvas or a browser.
Calls below stay as they are, what they draw keeps getting better. Specimen sheet: http://localhost:3310/collage/lab/draw

## House rules
- **Units.** Sizes are CSS pixels. For the stage pass `unit`, the length of one CSS pixel in world units (about `0.012`), so fibres and bites keep their real size on big and small sheets.
- **Direction.** x right, y down, clockwise from the upper left. `cutShapeOf(points, width, height)` turns points into the `CutShape` that `paper.piece` wants.
- **Seed** is a number or a word. Use the player id or the label, never `Math.random()`, or a sheet changes its edge on every render.
- **Paths are lazy.** `sheet()` costs about 0.3 ms for a panel; path text is made when first read and then kept. In React wrap it in `useMemo`.
- Light comes from the upper left. Content policy: no `blob:` addresses anywhere, only path data, `data:` addresses, canvases and files.

## Torn and cut paper
```ts
const paper = sheet({ width: 340, height: 120, seed: "clue", edges: { top: "torn", left: "torn", right: "cut", bottom: "straight" } });
paper.path       // whole piece, fill it in the colour of the core
paper.facePath   // printed surface on top, fill it with the colour or stock
paper.lipPath    // only the pale core between them, fill rule evenodd
paper.fibrePath  // loose fibres over the edge, stroke 0.4 wide in the core colour
paper.napPath    // { lit, shade }: nap on the core, stroke 0.5 wide in white and warm grey
paper.points, paper.face   // the same as points, entry i of one belongs to entry i of the other (good for a 3D lip)
```
| Option | Meaning |
|---|---|
| `edges` | `"torn"` (default), `"cut"` (scissors), `"straight"` (leaves the window), or one per side. Sides you leave out are cut. |
| `depth`, `lip` | How far the rip wanders (9) and how wide the pale core is on average (4.2). Tags: about 4 and 2.2. |
| `crooked` | How far corners sit from a perfect rectangle (1.4). |

`scrap(corners, kinds, options)` does the same for any polygon, such as a label that steps in where the second line is short.
`tearAlong(line, seed, { depth, lip }, unit)` rips along an open line, for example the edge of a court band. The paper lies to the right of the line.

Colours of the core: `#ece8df` on coloured paper, `#fbf6ea` on cream, `#8f8a80` on black construction paper.

## Tape
```ts
const strip = tape({ length: 90, width: 24, seed: "hint-left" });
```
Fill `path` at about 0.72 opacity (`#dccfae` masking tape). Stroke `crepe.lit` white 0.2 and `crepe.shade` dark 0.12, both 0.5 wide. For each of `ridges` fill `shade` dark at 0.16
and `lit` white at 0.55. `ends: "hand"` is ripped by hand, `crumple` 0 to 2.

## Marker and brush
```ts
const mark = circled(150, 60, { seed: id, width: 5 });
<path d={mark.path} fill="currentColor" />            // finished. Fill it, never stroke it
<path d={mark.at(share)} fill="currentColor" />       // while it is drawn, share 0 to 1 in even steps over mark.seconds
mark.tip(share)                                        // where the pen is, for a marker that follows
```
`underline(width)`, `circled(w, h)`, `tick(size)`, `cross(w, h)`, `crossOut(w, h)`, `arrow(from, to)`, `zigzag(w, h)`, `scribble(w, h)`, `speedLines(length, spread)`,
and `freehand(lines)` for anything else. Options for all: `width`, `nib` (`marker`, `brush`, `pen`), `shake`, `dry` (0 wet, 1 almost empty), `seed`.
In canvas: `context.fill(new Path2D(mark.path))`. In three.js: `mark.outlines` holds the points.

## Paper stocks
`STOCKS.cream` and so on: `tile` is the finished sheet for CSS, `map` holds tone (upper half) and relief (lower half) for shaders, 128 is neutral.
```tsx
<div style={stockStyle("cream")} />            // cream cover paper
<div style={stockStyle("cream", palette.spot1)} />   // any colour, printed on poster paper
```
Bake again with `npx tsx collage/tools/draw/bake.ts [name ...]`. Same files every time.
