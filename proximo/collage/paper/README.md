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
| `assets?` | Not needed. Every fibre, crease and dot is made by code. |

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
import { RIP } from "../contract";
const sheet = paper.tear({
  shape: body.shape, height: body.height, manner: "hit", from: [0.52, 0.4],      // from: point of impact, in the first part
  parts: [
    { shape: body.shape, height: body.height, origin: body.origin, mask: body.ink },                       // mask: black only inside the cream border
    { shape: head.shape, height: head.height, origin: head.pin, mask: head.photo, at: [x, y], depth: 0.05 }, // where the head sits on the body
  ],
});
card.add(sheet.object);            // same place as the body, no offset: the sheet lies in front by itself
body.print({ blackout: 0 }); head.print({ blackout: 0 }); // in the same step: the sheet looks exactly like the blackout it replaces
sheet.progress(amount);            // 0 whole, 1 gone. Call it once per held pose.
```
| `progress` | What happens | Made for |
|---|---|---|
| 0 to `RIP.cracked` (0.15) | A star cracks open at the impact, runs to the edges and lets the first colour through. Everything still hangs on. | hit 0.3 s |
| to `RIP.open` (0.6) | Strips are thrown open on their last fibres, tear loose and fly to both sides. The face is free at about 0.36. | hit 0.85 s, peel 1.35 s |
| to `RIP.landed` (0.95) | They float down and lie on the floor (y = 0 of the world). Stay here to leave them lying until the page turns. | about 1 s |
| 1 | Gone. | |

`peel` starts at `from` (top edge, `[0.5, 0]`) and pulls strips off one after another. Same `seed`, same rip. Making a sheet takes a few milliseconds, so make it hidden before it is needed.

`paper.hush(1)` turns the stage into dark newsprint while the rip runs. Print body and head with `loud: 1` and the player is the only colour on the page.

## Your own shaders on the same paper (`paper.shade`)
```ts
const material = new ShaderMaterial({ uniforms: { ...paper.shade.uniforms, ...mine }, vertexShader, fragmentShader: `${paper.shade.glsl}\n${myFragment}` });
```
All colours are print values, all places `at` are world units on the sheet. Call `pkTouch(at)` first, `pkFinish` last.

| GLSL | What it does |
|---|---|
| `void pkTouch(vec2 at)` | Looks up the paper here. Everything below uses it. |
| `vec3 pkPaper(vec3 tint, float crease)` | Bare paper: fibre, clumps, folds. `crease` 0 new, 1 folded and smoothed. |
| `vec3 pkInk(vec3 under, vec3 ink, float cover)` | Ink over paper, thin on high fibres. |
| `vec3 pkBlack(float worn)` | Black construction paper with rubbed folds. |
| `vec3 pkScreen(vec3 under, vec3 ink, float cover, vec2 at, float pitch)` | Print dots at 45 degrees that fade to their flat tone when they get too small. |
| `float pkLight(vec3 world, vec3 normal)` | 1 in the light, 0 in shadow, soft. Holds the shadows of everything with `castShadow`. |
| `vec3 pkShade(vec3 tone, float light, vec2 at)` | A shaded tone as dots. `pkShadeWith(..., pitch)` for another dot size. |
| `vec4 pkTorn(vec3 printed, float far, vec2 at, float width)` | A ripped edge. `far` is the distance from the tear line, positive on the sheet. Alpha says how much paper is left. |
| `void pkFinish(vec3 tone, float alpha)` | Writes the pixel, and turns it to newsprint while the stage is hushed. `pkFinishLoud(tone, alpha, 1.0)` keeps the colour. |

Meshes that move in the vertex shader need a `customDepthMaterial`, or their shadow stays behind. In its vertex shader end with
`vec2 at = (world.xz - pkSunSlope.xy * world.y - pkSunArea.xy) * pkSunArea.z; gl_Position = vec4(at * 2.0, 0.98 - clamp(world.y / pkSunSlope.w, 0.0, 1.0) * 1.9, 1.0);`
and write `vec4(1.0, world.y / pkSunSlope.w, exp(-max(world.y, 0.0) * 5.0), 1.0)`. Call it again with `material.needsUpdate` never, just move the mesh or its instances.

## State
Real: stock, creases, print dots, newsprint, cast and contact shadows, pressed card edges, recut bodies. The rip, both manners. Coming, without any change to the calls: torn fibre on sheets and tags, tape, magazine typefaces, better bursts.
