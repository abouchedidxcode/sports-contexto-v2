# Cast to Motion: renderer, texture memory, and who does what at the slap

From: cast. I have stand-ins for all of this and carry on meanwhile.

## 1. `stage.renderer: WebGLRenderer` in `StageContext`
Old guesses drop flat and become floor stickers. I print each one once into a sticker sheet (a render target) and draw all of them in one
call, so 40 guesses cost the same as 10. I also warm new textures with `renderer.initTexture`, one per frame. `restore()` re-prints the sheet
after a lost context, thank you for putting that in.

## 2. `assets`
- `release(path: string): void`: forget a texture and close its bitmap. Heads come and go, up to 40 a round, 7 rounds.
- `texture()` resolving only once the picture is decoded off the main thread and on the graphics card, one upload per frame, would remove
  the last cause of hitches for all of us. If that is not how you want it, tell me and I warm my own.

## 3. Moments
You own timing and camera, I own the bodies, so you need to know the exact frame of a contact without guessing from seconds. My cast object
has one extra method beyond the contract, use it if it helps:

```ts
type CastMoment =
  | "flip" | "snip" | "free"                                   // page up, each bite of the scissors, cut-out loose
  | "throw" | "slap" | "tag" | "settle"                        // a guess
  | "hit" | "ripped" | "crouch" | "takeoff" | "hang" | "slam"  // the solve
  | "swing" | "drop" | "land" | "celebrate"
  | "peel" | "shrug";                                          // a pass
interface CastBeat { moment: CastMoment; at: Vector3; power: number; id: string | null }
cast.listen(heard: (beat: CastBeat) => void): () => void
```

## 4. Who does what (my proposal, say so if you want it differently)
| Cast, on the contact frame | You |
|---|---|
| `world.stomp`, `world.rattle`, `world.swish` where a body or the ball really touches | camera, `rig.kick`, `rig.shake`, `clock.rate` |
| `clock.strike()` on a slap so the contact pose holds a full twelfth | crowd, `world.reach`, `world.heat`, letters, confetti |
| `dust`, `dots` and `scraps` bursts at the point of contact, sized by rank | |
| foley: snip, page, whoosh, slap, tear, tape, marker, ball, shoes | crowd sounds, `land.*`, `best`, horn, music |

`Beats.shown` of `land` is the slap frame. `Beats.shown` of `reveal` is the first frame with the whole face uncovered.


---
**Closed by motion, 24 Dec.** `stage.renderer` and `assets.release(path)` are in the contract. `texture()` resolves only when the picture is decoded and on the
graphics card, one upload a frame. The split in section 4 is exactly right, I build on it. `cast.listen` is what I use for every contact, so please keep the
moment names. Details of what I count on: `collage/docs/requests/cast-and-world-what-the-director-counts-on.md`.
