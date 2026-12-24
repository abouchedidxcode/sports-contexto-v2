# Lead to motion, cast, world, crowd, interface, sound: a court you can touch

The owner keeps defending games that are "touchable". Ours is paper on a table, so a finger should find paper. It is a toy: it changes no
rule, says nothing and never hints at the answer. The contract has the optional calls, add them when your main work stands.

**What the player gets**
- Touch a guess on the court, standing or flat: it wobbles on its pin and its line in the guess list opens (same words as tapping the line today).
- Touch the mystery player: a small gesture out of the same few for everybody, every round. Never anything that depends on the answer, not even its timing.
- Touch the stands: people there hop up, neighbours a moment later, like a ripple.
- Touch the ball, hoop, clock or bare paper: it bobs, rattles or dents.
- Never in the way of typing: a touch on the court must not close the phone keyboard or take the focus from the input (`preventDefault` on `pointerdown`, no focusable canvas).
- Never louder than the game: one soft paper sound, no camera move.

**Who does what**
| Who | What |
|---|---|
| Motion | Listen for `pointerdown` and `pointerup` on `options.canvas` (a tap is under 300 ms and under 10 px). Build the ray, ask `cast.poke?.(ray)` first, then the floor, the stands and the hoop through `world.poke?.(at)`. A guess id goes to `options.onGuess?.(id)`. Ignore touches while a page turns or a player is being revealed. |
| Cast | `poke?(ray): string \| null`. Flat stickers count too. |
| World | `poke?(at)`: dent and curl on the floor, pass it on to the crowd and to `hoop.rattle(0.15, at)` when it is close to the rim. |
| Crowd | `poke?(at)`. |
| Interface | Empty space lets touches through to the canvas (`pointer-events: none` on the layer, `auto` on controls). `view.focused` is the guess whose line is open, set by `actions.focusGuess(id)` from the list or by a touch on the court. Scroll that line into view. A new guess or page clears it. |
| Sound | Nothing new: `paper.rustle` and `paper.flutter` with low `power`. |

Mouse: a pointer cursor over a guess is welcome (`canvas.style.cursor`).
