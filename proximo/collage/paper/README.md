# Paper kit

Everything the player sees on the stage is made here: `PaperKit` in `collage/contract/paper.ts`. The calls below stay as they are.
What happens inside gets better all the time, so never read `material`, `uniforms` or geometry of a piece from outside.

## Constructor (for `collage/stage.ts`)
```ts
import { createPaperKit } from "./paper";
const paper = createPaperKit({ renderer, scene, quality, calm, random, assets });
// every frame, last: world.update(clock); cast.update(clock); paper.update(clock); renderer.render(scene, rig.camera);
```
| Part | Why |
|---|---|
| `renderer: WebGLRenderer` | Paper stock and shadows are drawn into small textures of my own. |
| `scene: Object3D` | Flying paper is added here, and shadows are gathered from here. |
| `quality`, `calm`, `random()` | As on the stage. |
| `assets?` | Scanned paper from `art/props`. Without it the kit draws its own. |

Renderer settings I rely on: WebGL 2, `antialias: true`, `outputColorSpace = SRGBColorSpace`, `toneMapping = NoToneMapping`. Leave `renderer.shadowMap.enabled` off: **the kit draws the shadows itself** inside `update()`, and only when a caster has moved. Paper ignores three.js lights. The key light is fixed, high on the left and a little in front; its direction is exported as `KEY_LIGHT`.

## Rules of the house
- **Colours are print values.** `"#ea3d25"` on lit paper comes out as `#ea3d25` on screen. Never convert to linear yourself.
- **Pictures** are loaded the three.js way (`flipY` true). Plates (`ink`, `key`) without a colour space, photos as sRGB (`assets.texture(path, { colour: true })`).
- **Any mesh of yours with `castShadow = true` casts a shadow** on paper, whatever its material. Only paper receives.
- **A piece faces +z.** Its origin is `origin` of the picture, y down, default middle of the bottom edge. Shapes come straight from `bodies.json`: `{ aspect: w / h, outline, holes }`.
- **`bend(across, along, twist)`**: total curl in radians over the whole sheet. Positive `across` brings the top toward the viewer, positive `along` the right side. The origin and the paper around it never move, so feet stay on the floor. Needs `flex` 4 to 10 when the piece is made.
- **`print()`** is only a few numbers. Call it every frame if you like.
- Reuse the same `CutShape` object for the same pose: pieces of one shape, size and flex share their geometry.
- `dispose()` what you made. `kit.dispose()` cleans up the rest.

## Pieces
```ts
const plate = bodies.dunk;
const body = paper.piece({
  shape: { aspect: plate.w / plate.h, outline: plate.outline, holes: plate.holes }, height: 1.6,
  origin: [plate.feet.x, plate.feet.y], flex: 6,
  print: { ink, key, spots: [jersey, trim, skin], news: 1 },   // news 1 = newsprint skin, jersey colours stay
});
const head = paper.piece({ shape: face, height: 0.8, origin: [0.5, 0.9], print: { photo, news: 1 } });
const mystery = paper.piece({ shape, height: 2.3, print: { blackout: 1 } });
const strip = paper.piece({ width: 4, height: 1.2, torn: ["top", "bottom"], print: { paper: palette.spot1 } });
const band = paper.cover(myGeometry, { width: 8, height: 3, print: { paper: palette.spot2 } }); // paper on your own mesh
```
`paper.cover` is new in the contract. Use it for the floor, court bands, pages and everything round, so all of it shares the same print and shadows.

### Bodies made in code (`contract/figure.ts`)
```ts
const picture = figure.print(rig);
const body = paper.piece({ shape: picture.shape, height: picture.height, origin: picture.origin, flex: 6, print: { flats: picture.flats, plate: picture.ink, news: 1 } });
// every new pose: same piece, same material, new cut
body.recut(next.shape, { height: next.height, origin: next.origin }); // textures are the same objects, so no print() needed
```
`flats` alpha 1 (skin) turns to newsprint with `news`, alpha 0 (jersey, shoes) keeps its spot colour. `plate` red is the ink line, green the shade that I print as dots, alpha the body without its border. Keep both textures free of a colour space and give them **mipmaps**, a figure on a phone is only about 250 pixels tall. Draw no dots yourself: dots belong to the paper and must not be scaled with the picture.

## Rip
```ts
const sheet = paper.tear({ shape, height, origin, from: [0.45, 0.35], strips: 7, manner: "hit" });
sheet.object.position.z = 0.03; figure.add(sheet.object);
sheet.progress(share); // 0 whole, 1 gone. Drive it with plain linear time: about 0.8 s for a hit, 2.4 s for a peel.
```

## State
First version: all methods work and look like flat print. Coming, without any change to the calls: real stock and creases, halftone shadows, contact shadows, torn fibre, a proper rip, magazine typefaces.
