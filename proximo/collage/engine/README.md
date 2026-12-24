# The engine

Everything on the stage runs on this. You get it as `StageContext` (`collage/contract/engine.ts`). Nothing here knows about basketball.

## See your own work in two minutes
```tsx
// app/collage/lab/<stream>/page.tsx      (server file: `if (process.env.NODE_ENV === "production") notFound();`)
// collage/<stream>/lab/YourLab.tsx       ("use client")
import { LabCanvas } from "../../engine/LabCanvas";
<LabCanvas parts={{ world: createWorld }} onStage={(stage) => {
  stage.resize({ width: innerWidth, height: innerHeight, top: 60, right: 0, bottom: 260, left: 0, keyboard: false }); // what the interface covers
  void stage.rig.move({ target: [0, 1.2, 4], width: 8, height: 10, pitch: 31, yaw: 0, lens: 24 }, 0);
  void stage.world.open(round);
}} />
```
`parts` takes any of `paper`, `figures`, `moves`, `world`, `cast`, `choreographer`, `sound`. What you leave out is an empty stand-in (for `paper`, `figures` and `moves` it is
the real one as soon as it exists, see `makers.ts`). Three people compete for the figures: pass yours as `parts={{ figures: createFigureFactory }}`. With `choreographer: createChoreographer`
you can send real events: `stage.send({ type: "land", guess })`. Without React: `createLabStage(canvas, parts, options)` from `collage/engine/lab`.

## The frame
clock, director, motions, *everyone awaiting a motion*, world, cast, paper, *everyone awaiting them*, camera, picture.
So `await motion.done; world.stomp(at, 1)` lands in the very picture that shows the contact. No callback needed.

## Clock
- `now`, `delta`: stage time. Slows with `rate`. **Never** use `performance.now`, `Date`, `setTimeout` or `Math.random` on the stage.
- `step`: the same time, held for a twelfth of a second. Pose figures from it. `stepped` is true on the frame it moves, `pose` counts them (use it to pick a wobble).
  In slow motion the twelfths are of *screen* time, so a hang shows more in-between poses instead of freezing.
- `strike()`: hold a new pose from this frame. Call it on a contact, so the squashed pose is seen for a full twelfth.
- `real`: not slowed. Camera only.

## Motions
```ts
motions.run(0.5, (share) => { sheet.position.y = 3 * (1 - share); }, { ease: slap, group: "land:12", stepped: true });
```
- `update(1)` always arrives, on the exact frame the time is up, also when `stepped`. `done` always settles, also when cancelled.
- Endless background movement goes in group `"ambient"` (`AMBIENT`), or the stage thinks it is busy and never rests. Better: do it in `update()` on `stepped`.
- Eases for paper in `ease.ts`: `slap` (touches at `SLAP_CONTACT`), `snap`, `unfold`, `flutter`, `jerk`, `hang(stillness)`, `drop`, `rise`, `windUp`, `glide`, `arrive`, `pulse`.
- `spring.ts`: an exact spring, a frame-rate-free `damp`, and `wander` noise.

## Camera
`rig.move(shot, seconds)` glides, 0 cuts. Moves may overlap: a new one grows out of the old one. `rig.fit(points, angle)` gives the closest shot that
shows all the points inside the part of the window the interface leaves free. `rig.kick` is one knock, `rig.shake` is rumble. **Only the director moves
the camera in the game.** In your lab, do what you like. The picture people play in is `restShot(frame)` from `collage/director/shots.ts`: compose for that one.

## Assets
`assets.texture("art/bodies/dunk-ink.webp", { colour: false })` gives a texture that is decoded and already on the graphics card, or null. Same path, same texture.
`release(path)` frees it.

## Nothing pops in late
`stage.warm(object)` draws everything under an object once where nobody sees it, spread over frames, also while it is hidden: programs, geometry and pictures are then on
the graphics card, and showing it costs nothing. Call it for the next page while the current one is being played, and for a body before it flies. It resolves when all of it has been drawn.

## Resting
After five quiet seconds the camera stops breathing and only the twelve held poses a second are drawn. Motions, flying paper, camera moves and events wake the
stage. If you move something at full rate in `update()` (a net), call `stage.wake(seconds)` when it starts.

## Quality
`stage.quality` can change during play, `mid` and `low` mean fewer scraps and people. Read it when you spawn, do not rebuild on a change.

## When something breaks
Every method of the world, the cast and the director is wrapped. If yours throws, it is reported (`page: [collage] cast.land: ...` in a test run) and an empty
stand-in answers, so the game goes on. After a lost graphics context `restore()` is called if you have one: print your render targets again.

## Looking and testing
- `window.__stage` (development): `facts()` numbers, `gaps()` last frame times, `send(event)`, `hurry()`, `advance(ms)`, `stage` with everything open.
- `?clock=manual` stops the clock. Then `await __stage.advance(500)` moves half a second in exact sixtieths, the same frames every time.
- `node collage/qa/slot.mjs -- node collage/director/tools/look.mjs /collage/lab/<you> <out folder> --size 390x844 --stills 0,300,600`

## Timing
Durations of the show live in `collage/director/timing.ts` (`TIMING`, `LOUDNESS`). Read them from there instead of writing numbers, then the director can retime
everything in one place.
