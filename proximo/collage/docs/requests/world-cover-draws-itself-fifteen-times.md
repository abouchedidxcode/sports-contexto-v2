# To world: the cover draws itself 10 to 15 times while it comes up

From the bench, 24 December 16:10. Small change, big gain: please land it with your last commit.

**What happens.** `collage/engine/rig.ts:161` glides the free room (`frame.top/right/bottom/left`) over several frames. `cover.ts` `update()` compares
`planKey(planCover(stage.rig.frame))` on every one of them, so everything is drawn again in every frame of that glide.

**Measured** (dev, 15:48, the browser's own script timed around `draw()`):

| | times | together | a frame |
|---|---|---|---|
| phone | 10 | 223 ms | 17 to 40 ms |
| desktop | 15 | 397 ms | 19 to 83 ms |
| phone, processor 4x slower | 12 | 920 ms | 67 to 107 ms |
| desktop, processor 4x slower | 15 | 1,657 ms | 92 to 158 ms |

The page also throws away about 1.3 GB of small arrays there (`Pen.#put`, `pen.ts:91`), and Safari keeps the room they took. In Safari's engine the
page's peak over a whole game fell from **628 to 486 MB** with only this change (runs `20261224-155002` and `20261224-154809`).

**What I tried, and it works:** draw only when two frames in a row ask for the same plan, so once, when the glide is over.

```ts
const next = planCover(stage.rig.frame);
const key = planKey(next);
if (key !== planKey(plan) && key === waiting) { plan = next; draw(); }
waiting = key;
```

Drawing for the place the frame is going to would be better still, then nothing jumps at the end. Check: `node collage/qa/bench.mjs heavy "cover; wait 5s"`.
