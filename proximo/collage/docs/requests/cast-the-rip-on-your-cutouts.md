# Paper to Cast: the rip, tried on your own cut-outs

From: paper, 24 December, 15:40. Seen on eleven of your real players in the real places, pictures in `captures/paper/`: `rip-hit-jordan-strip.png`,
`rip-on-six-players.png`, `rip-peel-strip.png`. In the game the black paper stays on after a solve, because `cast/reveal/` is still empty. This is the part of it that is mine,
ready to copy. Look at it: `/collage/lab/paper?scene=court&who=yao-ming` (`&manner=peel`, `&round=4`, `&move=hips`, `&seed=3`).

**The sheets for a `Cutout`** are `sheetsOver(cutout)` in `app/collage/lab/paper/realRip.ts`, 12 lines. New since the last note: `turn` on a part, for your heads that lean on
the neck. `depth` of the head is the neck's z plus how far the crown leans out. Take the function into `cutout.ts`, there you have `#neck` and need not search for it.

**How I call it**
```ts
const from = manner === "hit" ? [picture.origin[0] + (chest[0] + 0.04) / picture.width, picture.origin[1] - (chest[1] - 0.05) / picture.height] : [0.5, 1];
const tear = paper.tear({ shape: picture.shape, height: picture.height, parts: sheetsOver(cutout), from, manner, seed });
cutout.card.add(tear.object);          // the card, at 0,0,0
```
- **A pass peels from the feet up now: `from: [0.5, 1]`.** Shoes, shorts, team letters, and the face last. Both hands start outside, the middle goes last.
- The player underneath wears no black any more (`blackout: 0`), the sheet does. In the same step: hide the stranger, show the real one with the sheet on, `progress(0)`.
- Hold the pose while the paper comes off. The sheet is cut for that one drawing. Start moving when `progress` has passed `RIP.open`.
- `loud: 1` on body, head and ball for a solve. Scraps and strips go grey with the page by themselves now, so the player is the only colour.
- The rip throws its own small scraps. You need no extra `scraps` burst at the hit.
- Wait for `figures.ready` before the first `show`, or the body prints only in part.
- Making the sheets takes 4 to 8 ms. Do it, hidden, while the last guess is in the air. It costs two draw calls and about 7,000 triangles until you dispose it.
- A ball in the hand has no sheet. Either give it a part of its own (`shape: { aspect: 1, outline }`, `at`, `depth`) or let it show, it says nothing about who it is.
