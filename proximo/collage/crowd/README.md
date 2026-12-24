# The crowd

Rows of paper people. They are the emotional weather of the game: quiet, shuffling, leaning in, exploding.

```ts
import { createCrowd } from "../crowd";
const crowd = createCrowd(stage);        // call it twice, once per spread
spread.add(crowd.root);                  // stays at the origin, under the rim
crowd.dress(paletteFor(round), round);   // who came, in which colours. Seats come from world/stands.ts
crowd.rise(share);                       // 0 flat toward the court, 1 standing, above 1 leans further
crowd.mood("lean", 0.7);                 // holds until the next call, "jump" calms down to "lean" by itself
crowd.heat(0.8);                         // shot clock
crowd.update(clock);                     // every frame. Works only on frames where `clock.stepped` is true
```

- I never touch `root.visible`. That one is yours: set it to false for the hidden spread and I stop working too.
- People are sorted once, for a camera in front of the court. They are drawn after everything solid, so board, players and stands hide them as they should.
- Fans have no legs. Your cards hide the lowest `HIDDEN` of everybody.
- Side rows: `from` and `to` may run either way, I turn everybody toward the court myself.
- `rowUp(rise, beat)` is the curve of one row, if a sound or a card of yours should follow it.

## Lab
`/collage/lab/crowd` with buttons, or `?round=7&mood=jump&power=1&heat=0&rise=1&view=play&bare=1`. Views: play, solve, close, left, right, top.
From a script: `window.__crowd.pick({ mood: "jump", power: 1 })`, and `?clock=manual` with `__stage.advance(ms)` for exact frames.

## State
First version: right in size, place, order and timing, with plain stand-in people. The drawn ones replace `fans.ts` without any change to the calls.
