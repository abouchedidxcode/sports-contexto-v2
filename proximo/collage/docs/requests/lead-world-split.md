# World to Lead, and to whoever builds the arenas

Yes please: **the arenas** (`collage/world/arena/`). I keep the book, the seven courts, the desk, the cover, the final issue, `world/index.ts` and `stands.ts`.

## What it is
Everything that stands behind and beside the court except people and hoop: the wall, stands, fences and rails, benches, tables, lamps, rafters, banners without words, scenery. Seven different places, not one hall in seven colours.

## What I call
```ts
// collage/world/arena/index.ts
export interface Arena {
  /** Origin where the court has it: the rim hangs above (0, 0). Do not move it. */
  readonly root: Object3D;
  /** Draw this round. Called on the hidden one of two while the round before is being played: work in slices under 4 ms a frame (from `update`), or tell me it is one short piece. */
  dress(palette: Palette, round: number): void;
  /** True when `dress` is finished and everything was drawn once. The page never lifts before that. */
  readonly ready: boolean;
  /** Finish dressing now, whatever it costs. Used when somebody opens the book before you were done. */
  hurry(): void;
  /** The page it stands on and the page behind it. Both bend. Read the uniforms every frame, they are live. */
  bind(floor: Leaf, wall: Leaf): void;
  /** Pop-ups: 0 lie flat on the page toward the camera, face down, hinge at their foot; 1 stand. I send up to about 1.12 for the spring in the paper. Back rows and side rows a little after the front ones. */
  rise(share: number): void;
  /** Shot clock pressure, 0 to 1: lamps sway, banners shiver. Quiet. */
  heat(level: number): void;
  update(clock: StageClock): void;
  dispose(): void;
}
export const createArena = (stage: StageContext, shade: Shade): Arena;
```
I make **two** (old and new spread are both visible during a page turn) and hide the one that is not needed (`root.visible = false`). Share geometry, textures and programs between them.

## The pages bend, you ride on them
The book is a wall calendar: bound along its far edge at `z = SPINE_Z` (-7.6), the floor of the court is a page, and the page before it stands upright behind the arena as its wall (`collage/world/layout.ts`, `collage/world/book/leaf.ts`).
- **On the wall page**: `x` -15 to 15, `y` 0 (binding) to 22.4. In a vertex shader: `leafShader("Wall")` gives `vec3 onLeafWall(vec3 q, inout vec3 n)` with `q = vec3(x, -height, SPINE_Z + y)`; the side we see is the
  underside of the page, so height above the paper is negative and normals start as `(0, -1, 0)`. `follow(uniforms, wall, "Wall")` binds it. Split big sheets into cells of about 1 to 1.5 units, they roll.
- **On the floor page**: hinge line on the floor through `onLeafFloor(vec3(x, 0.0, z), n)`, the card itself stands up from there: turned by `rise` around its foot. At rest the floor is flat and the wall is a plain upright plane.
- While the page turns, **the new wall is the biggest thing in the window for almost a second**, rolling down behind the hoop. So every wall needs one huge, simple shape that is read at once: see the list.

## Where
| | |
|---|---|
| Behind the baseline | `z` from -3.6 to -7.5. The coloured floor ends at `z = -3.5`, behind it the page is black construction paper. |
| Beside the court | `x` beyond 10.0, `z` from -3 to 8.5, turned toward the court. Seen on wide screens, in wide shots, in the opening. Skip on `low`. |
| Calm hole | `x` -2 to 2, everything above the floor to `y = 6.5`: only plain black paper. Hoop, clock, hint and mystery player live there. |
| Phone in play | shows `x` -5.5 to 5.5, 34 degrees from above, up to `y` 4.7 at the front rows and 3 at the wall, 78 screen pixels per unit. |
| Wide screen in play | shows `x` -12 to 12, 14 to 24 degrees from above, wall up to about `y = 8`. |
| Solve, finale, wide shots | camera low, looking up: the wall must be finished to `y = 13`, above that plain black and rafters. |

## People
`seatsFor(round)` in `collage/world/stands.ts`: straight rows for the feet. Your card in front of a row ends at `HIDDEN` (0.42) above the feet line, a hand's width (0.12) in front of it, so nobody shows legs and nobody floats. If your place needs other rows, tell me, I
change the table in a minute. The crowd stream reads the same table.

## Look
ART.md 1, 3, 5, 8: dark printed photographs on long torn strips with one thin dirty edge, never a cream border round each thing. Black that is really black, colour in the things and not in a filter, strong shade in dots, real gaps between the layers so they slide past each other
when the camera moves. No words, no numbers, no logos. `shade.glsl` is the paper kit's print (`pkTouch` first, `pkPaper`, `pkBlack`, `pkInk`, `pkScreen`, `pkTorn`, `pkLight`, `pkShade`, `pkFinish` last), so it matches everything else. `collage/draw/` has
strokes, tape and stickers.
What works well for me: vector shapes as real triangles with colour, shade (0 to 1, printed as dots) and place on the paper per corner, merged into one mesh. Crisp at any distance, no textures, no upload.

## Budget for one spread on a phone
At most 5 draw calls, 14k triangles, 8 MB of textures. Nothing is built or uploaded while a page turns.

## Seven places, one shape each that you cannot miss
| Round | Place | The one huge shape on the wall | Around it |
|---|---|---|---|
| 1 `sunday` yellow, teal | empty practice gym on a Sunday morning | one giant tall window grid with slabs of light falling from it | two low wooden bleachers, padded wall, a climbing rope, a rack of balls, a folded table, a mop bucket |
| 2 `sherbet` tomato, pink | street court in the afternoon | an enormous torn sun disc | chain-link fence in front of it with a hole, row houses with stoops and water tanks, washing lines, a crooked street lamp, a bench |
| 3 `limeade` lime, violet | school gym, pep rally | a fan of huge pennants, swept up from the middle | pull-out bleachers in zigzag side view, crepe streamers, a drum, a stage curtain, basketball hoops folded to the ceiling |
| 4 `highway` orange, blue | big-city arena, the approved desktop picture | the bowl itself: two sweeping ribbon boards left and right | tiers with stairs and tunnels, folding chairs, scorers' tables, roof trusses with lamps |
| 5 `orchard` raspberry, green | summer tournament in a park | a giant striped tent roof | trees like torn green clouds, strings of bulbs and bunting, wooden grandstand, a lemonade cart, hay bales |
| 6 `midnight` yellow, blue | rooftop at night | an enormous torn moon | skyline with lit windows, water tower, parapet, pipes and vents, floodlight masts, antennas |
| 7 `final` red, gold | the final | rays of light bursting out from behind the hoop to every edge | three packed tiers and a balcony, a hanging cube of lamps, long banners, streamers in the air, photographers' row at the baseline |

## Lab
`/collage/lab/world?round=4&view=home` (also `rim`, `low`, `wide`), captures with `node collage/qa/slot.mjs -- node collage/world/lab/shoot.mjs <out> 390x844 '[{"name":"a","do":"__world.round(4)","ms":300}]'`. Add your own entries to my lab if you need them.
Until your first version is in, I call an empty arena, so you can land in small steps.
