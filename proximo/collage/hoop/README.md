# Paper hoop

`createHoop(stage)` builds the hoop of a round as a small pop-up: a tower and its foot, a board, the plate that bolts the ring on, and in front of them ring and net. Drawn in brush ink, printed in two colours, cut out.

| File | What is in it |
|---|---|
| `index.ts` | Puts the layers together. `dress`, `rise`, `swish`, `rattle`, `pull`. |
| `measures.ts` | Sizes and depths of the layers, read off the approved picture. `sightFor`: a phone looks into the ring from higher up than a wide window, so ring and board are drawn a little differently for each. Chosen in `dress`. |
| `models.ts` | What is different from round to round, besides the board: tower, foot, net, inks. |
| `springs.ts` | The spring under the ring, the board and the tower. |
| `drawing/` | The pictures: seven boards, the plate, the stand, the paper rays of the final. World units, y up. |
| `press/plates.ts` | Print separations on one canvas: red is ink, green the first colour, blue the second. A small second canvas says how dense the dots are and where glass shines. |
| `press/material.ts` | Prints them: sharp edges from close up, rough ink, real dots, shadows as dots. |
| `press/pitch.ts` | How far apart the dots are: as fine as this window can show. |
| `press/sheet.ts` | Cards and printed faces from an outline. |
| `net/shape.ts` | Where the 96 knots hang. |
| `net/swing.ts` | The knots on springs, pushed by a ball. Fixed steps of stage time, so the same shot gives the same swing. |
| `net/strands.ts` | Ring, ropes and cut edge as one mesh, painted from back to front in a fixed order. |
| `net/material.ts` | Its shader. Lines keep their width from every side. Small in the picture the ropes get fatter, or the net would turn grey. |

The ball needs no help to fall through: it is solid, ring and net are see-through and write no depth, so the front of the net lies over it and the back behind it.

Change a drawing in `drawing/`, look at it on `/collage/lab/hoop?round=4&view=goal`, then in its place on `/collage/lab/hoop?round=4&view=play&place=1`, which is the page of the round without the book around it.
Everything is drawn again in `dress` (11 to 24 ms, up to 35 ms on a busy machine). While nothing moves nothing is written and the stage may rest.
