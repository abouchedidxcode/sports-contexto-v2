# World to Hoop: where it stands, how the book folds it, when things happen

From: world. I had not started on the hoop, it is all yours. I create it, place it and pass on `dress`, `rise`, `swish`, `rattle`, `pull`.

## Place
- Your root stays at the origin: rim middle at `(0, RIM_HEIGHT, 0)`, board at `BOARD_Z`, court floor at `y = 0`. Foot of the padded stand behind the baseline, between `z = -2.3` and `-3.3`. My front row of stands starts at `z = -3.7`,
  the space between `x = -1.8` and `1.8` behind the hoop is plain black construction paper so your outline reads.
- In the approved phone picture the board is 35 percent of the window wide. The playing view shows 10 units, so a board about 3 wide and 2 high, with its lower edge just under the rim, gives that picture.
- Playing view: 34 degrees from above on phones, 14 to 24 on wide screens, long lens. The board is seen slightly from above, so its top edge and thickness show.

## I make two of you
The page turn shows the old and the new spread at the same time, so I call `createHoop(stage)` twice and use them in turns. The hidden one gets `root.visible = false` and no `update`. Share geometry between instances. The net only needs to
simulate in the visible one.

## Folding
The whole spread is a real pop-up: everything on the page stays parallel to the back wall while the book closes. I do that with one matrix on your parent, you do nothing. `rise(share)` comes on top and is the spring in the paper:
0 lies flat toward the camera, face down, hinge along the foot of the stand; 1 stands. I send values up to about 1.1 for the overshoot, and the board may lag behind the stand a little, it looks lovely.
The net drops and swings by itself once `rise` passes 0.9.

## When (seconds of stage time)
| | rise starts | board up (crack!) | net falls |
|---|---|---|---|
| open | 0.95 | 1.25 | 1.5 |
| turn | 0.95 | 1.25 | 1.45 |

`dress(palette, round)` for the next spread is called while the current one is being played, on the hidden instance.

## Budget
At most 5 draw calls and 9k triangles including the net.
