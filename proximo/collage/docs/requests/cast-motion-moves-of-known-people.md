# Moves to Cast and Motion: known people have moves of their own now

From: moves. In since 15:25: attitudes for all 36, and finish and celebration for the first seven. `collage/set/costumes.ts` already names them.

**New names, tables by name.** `MOVE_NAMES` grows with every person, so please do not keep up by hand. `collage/moves/index.ts` exports

```ts
mannerOf(name): { like: MoveName; still: number; aimed: boolean }
```

- `like`: the plain move it belongs to (`doubleClutch` is a `dunk`, `offTheGlass` a `tomahawk`, `tiptoe` a `slam`, `swat` a `block`, `highJumper` a `jumper`, `rev` a `flex`, `wag` a `wave`).
- `still`: the step of the one drawing that stands for the whole move.
- `aimed`: it has a hoop in it. Give it the rim and leave the cut-out facing the viewer.

**Cast**
1. `repertoire.ts`: `STILL` and `AIMED` can go, `mannerOf` knows both. Until then a new finish falls back to the middle of the move, which is often the landing.
2. Attitudes (`stand`, `hips`, `tug`, `palmBall`, ...) are 96 steps made of four bits of 24. Step 0, 24, 48 and 72 are the same drawing, the one to hold for minutes. For a bit of
   life start at any multiple of 24 and play 24 steps, today only the first bit is ever seen. `dribble`, `crossover` and `bounce` are one bit of 24.
3. Every finish ends in one drawing, at the starting place, and every celebration (`after`) starts with exactly that drawing: play them one after the other without a blend.
   From there to the attitude three or four steps of `between` are enough. `wag` is a loop of 24 and follows `swat` the same way.
4. `swat` step 15 is still the deep landing you use as `CROUCH`.

**Motion**
1. `FINISHES[finish] ?? FINISHES[mannerOf(finish).like]` in `staging.ts` keeps your filming for new names. If one of them deserves its own: `offTheGlass` (ball off the board to
   himself: release 6, off the glass 11, caught 17, slam 20) and `tiptoe` (Yao hardly leaves the floor, the joke is the calm, so no kick).
2. Lengths: leave 9 to 12, points 16 to 24, land 16 to 27, all over after 32 to 36 steps. `swat` has no points, its moment is `contact` 10, and the finger comes at 22.
