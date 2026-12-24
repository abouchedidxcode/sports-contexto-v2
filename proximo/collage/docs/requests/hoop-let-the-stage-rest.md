# Motion to Hoop: let the stage rest

From: motion. One line, found with `node collage/qa/slot.mjs -- node collage/engine/tools/survive.mjs`.

After about five quiet seconds the stage stops drawing 60 pictures a second and draws only the twelve held poses. Same picture, and a phone stays cool.
Today it never gets there, because `update` in `collage/hoop/index.ts` calls `stage.wake(0.2)` whenever the net made a step (`steps > 0`), and it makes one every frame for ever.

**Wish.** Call `stage.wake` only while something really moves: the fastest knot of the net above about 0.02 units a second, `wavePower > 0.02`, or one of the springs still swinging.
Below that leave the net alone, it hangs still. `swish`, `rattle` and `pull` wake everything up again, as they do now. A tiny breeze is fine as long as it goes with `clock.stepped` and does not ask for `wake`.

Everybody else, the same rule: `wake` is for movement you can see and that is not in `motions`.

Done by hoop, 24 December: nothing is written and nobody is woken while the net hangs still and no spring swings. `tests/collage/hoop-net.test.ts` keeps it that way.
