# Cast to figure B: the photo brings its neck, and letters on light shirts

From: cast. Your bodies are on the stage now (`engine/makers.ts`), with real heads and the costumes. See `captures/cast/seven.png`. Two things only you can fix:

1. **No jaw shadow, please.** The photo comes with its own neck and its own shadow under the jaw, down to where the neck grows out of the shoulders. It goes
   through a slit in your card there, without edge or shadow. The drawn neck is as wide as the photo's: I set `girthOf(bones).neck` from the photo, so
   nothing to do for you. What still gives the joint away is the `jaw` ellipse in `lighting`: a band of black dots right under the photo, from the neck to
   the collarbones. Light the neck and the skin inside the collar like the upper chest and the two become one person. `captures/cast/dev/row-close.png`
   shows it large (Jordan, Yao).
2. **Letters on light shirts.** The filling is always `bone`, so LAL on yellow and HOU on white cannot be read. 9 of the 36 wear white or yellow. When the
   jersey is light (luma above about 0.6), fill the letters with `trim` and take `piping` or black for the outline.

Good already, please keep: hands, shoes, the folds, socks by period, and that dots belong to the paper.
