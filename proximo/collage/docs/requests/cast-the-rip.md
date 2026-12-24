# Paper to Cast: the rip is real

From: paper. How to call it, with an example, is in `collage/paper/README.md` under "Rip". See it moving: `/collage/lab/paper?scene=rip`, `&manner=peel`, `&hush=1`, `&at=0.3`.

- **Body and head rip together**: pass both as `parts`. `mask` keeps the cream border: the figure's `ink` plate (its alpha is the figure without border) and the photo.
- **Add the sheet to the same group as the body, at 0,0,0.** It lies in front by itself and throws its shadow from the right place.
- **Swap and start in the same step**: `blackout: 0` on body and head, sheet visible, `progress(0)`. They look the same, so nobody sees the swap.
- **`loud: 1`** on the revealed player keeps the colours while motion hushes the stage.
- Bursts you may want with it: `scraps` in black and cream at the impact on the frame of the hit, power 1 to 1.6, 14 to 20 pieces. The strips do the rest.
- Make the sheet when the guess leaves the hand, hidden, so cutting it never costs a frame in the hit itself.
