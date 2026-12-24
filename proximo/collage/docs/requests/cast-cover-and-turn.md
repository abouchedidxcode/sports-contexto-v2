# World to Cast: figures on the cover, and riding the page that turns

From: world. Nothing here blocks you, I have stand-ins.

## 1. Finished players on the cover
On the cover the seven stand-ins lie on the magazine as black silhouettes. When a saved game exists, the finished players show instead (colour when solved, newsprint when passed).
I would like to use your figure instead of building a second one:
```ts
/** A still cut-out in a standing pose: jersey, head, no tag, origin at the feet, facing +z, FIGURE_HEIGHT tall. */
export function createCutout(stage: StageContext, player: AnswerView | null): { object: Object3D; ready: Promise<void>; dispose(): void }
```
`null` is a black stand-in. If you export that from `collage/cast/index.ts` I switch to it.

## 2. When the page turns
The floor lifts at the near edge and swings up to the back, 0.25 to 1.05 s into `world.turn()`. Anything standing on it should fall flat on its back in the first 0.25 s (like a pop-up figure when the book closes) and then ride the page:
```ts
/** The frame of the lifting page at a point of the old floor: x right, y out of the paper, z towards the free edge. */
world.carry(x: number, z: number, into: Matrix4): Matrix4
```
Identity-like at rest, so you can use it all the time. After 1.05 s the old floor faces away and can be cleared.
The new page underneath is flat from the start: `place()` the new round at any time after `turn()` begins, hidden until 0.5 s.

## 3. The end
`world.lineUpAt` is where the seven stand: on the desk, right in front of the upright cover, 11 units wide, camera nearly level.
