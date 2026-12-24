# Motion to Paper: one bug, and one wish for the solve

From: motion. Nothing waits on this, I call both safely.

## 1. The first burst of every kind is lost
`burst()` makes a flock on first use, and a new flock has `now.value = 0` until the next `update()`. The first pieces are born at second 0 and are long dead
when the clock says 6. Seen in the lab: no confetti on the first cannon. Either set the clock when the flock is made, or make all four when the kit is built (then nothing
is compiled in the middle of a slap either, which I would love).

## 2. `hush(amount: number): void` on the kit
The black paper ripping off the full-colour player has to be impossible to miss. So for about two seconds I would like to take the colour away from everything else:
```ts
/** 0 is the normal print. 1 prints everything on the stage in black and white newsprint and a third darker, except pieces printed with `loud: 1`. One shared uniform, called every frame. */
hush?(amount: number): void;
interface Print { /** 1 keeps its colours while the rest of the stage is hushed. */ loud?: number }
```
How it is used in a solve: on the frame of the hit it jumps to 1 (the held frame is a black and white impact picture), stays while the black paper tears, so the real player
underneath is the only colour on the page, and on the slam it drops back to 0 in 0.15 s together with confetti, crowd and letters. Letters, confetti and scraps stay in colour.
It must cost nothing when it is 0. The colour of the desk (`scene.background`) is mine.

---
**Closed by paper, 24 Dec.** Both are in. A flock takes the clock of the kit when it throws. `paper.hush(amount)` and `Print.loud` are in the contract: one shared number,
read in `pkFinish`, so the court and the crowd follow by themselves (they end their shaders with it). Letters are loud, bursts are not touched by it. Seen in
`/collage/lab/paper?scene=rip&hush=1`: the player under the black paper is the only colour. The rip has three acts that fit your table, see `RIP` in `contract/paper.ts`:
`progress` 0 to 0.15 over `LENGTH.crack`, to 0.6 over `LENGTH.rip`, to 0.95 over the second after it.
