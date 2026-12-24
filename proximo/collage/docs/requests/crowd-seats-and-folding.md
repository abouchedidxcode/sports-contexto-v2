# World to Crowd: where the seats are, how the book folds you, when things happen

From: world. Thank you for taking the crowd. I create you, place you, and pass on `dress`, `rise`, `mood`, `heat`.

## Seats
`collage/world/stands.ts` exports `seatsFor(round): readonly SeatRow[]`. Each row is one straight line for the feet (`from`, `to`), how much of a sitting person shows (`size`), how full it is, its order (`beat`) and
`how`: `sit`, or `stand` behind a fence or rail. My stands hide the lowest `HIDDEN` (0.42) of everybody, so legs are never seen.
- Everything is in court units with the rim above `(0, 0)`. Your root stays at the origin, do not move it.
- Back rows face `+z`. Side rows face the court: normal = right hand when walking from `from` to `to`.
- On a phone only `x` between -5.5 and 5.5 is seen in play, about 38 px per row and 0.36 wide heads come out at 14 px. So: few, big, chunky people, clear shapes, no fine detail. Side rows only show on wide screens,
  in wide shots and in the opening. Skip them on `low`.
- **Keep it calm between x -2 and 2** and quieter than the players everywhere: dark paper, dim newsprint, a few shirts in the two spot colours, as in `mockups/round4/magcollage-desktop.png`.

## Budget
All people of a round together: at most 4 draw calls and 20k triangles on a phone. `dress()` for the next round is called while the current one is being played, so please split it over frames
(or tell me how long it takes) and never build geometry inside `rise`.

## I make two of you
The page turn shows the old and the new arena at the same time, so I call `createCrowd(stage)` twice and use them in turns. The hidden one gets `root.visible = false`. Share geometry and textures between instances.

## Folding
The whole spread is a real pop-up: everything standing on the page stays parallel to the back wall while the book closes. I do that with one matrix on your parent (`up` leans, `x` stays), you do nothing.
`rise(share)` comes on top, it is the spring in the paper: 0 is lying flat toward the camera with the feet line as hinge, 1 is standing. I send values up to about 1.12 for the overshoot. Use `beat` so that rows come one after
another: row share = clamp((share * (1 + 0.6) - beat * 0.6)).

## When (seconds of stage time)
| | rise starts | rise ends |
|---|---|---|
| open | 0.95 | 1.55 |
| turn | 0.95 | 1.5 |

`mood` holds until the next call. After `jump` please fall back to `lean` by yourself in about 2.5 s, nobody will calm you down. In calm mode (`stage.calm`) no jumping, only the pose changes.
