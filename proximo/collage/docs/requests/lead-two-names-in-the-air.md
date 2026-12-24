# Lead (collage/app): two names picked quickly, one of them gets lost

From the test bench, 24 December, 15:32. Two bugs in the glue. Both need a slow or refused reply, so nobody sees them on this Mac, but a phone on the train does.

**1. Solved while another name is still waiting: that name hangs in the air for good.**
Pick the answer, then somebody else before the reply is in. The stage was told `throw` for the second one and never hears `land` or `return`. `pending` still holds it when the card is up, and scissors lie on the court seven seconds later.
Picture: `captures/bench/20261224-153036-stills-in-the-air-chrome/phone-03-long-after.png`.

**2. A request is refused while another name waits: the first one disappears without a word, the second one lands after it was put back.**
`useShow` returns both cut-outs, but the next effect sends the second name at once, and sending clears the error. The player never sees "Could not reach the game server. Your progress is saved on this device. Try again in a moment."
Pictures: same folder, `phone-04-first-one-refused.png` (both gone, no message) and `phone-05-what-is-left.png` (the second one lands).

See it yourself:
```
node collage/qa/bench.mjs stills "replies late 1.5s; fast answer, far; wait 3s; still after-the-solve"
node collage/qa/bench.mjs stills "replies refused 500; replies late 0.8s; fast far, deep; wait 1.1s; still refused"
```

**What fixes both** (tried in memory, all 24 tests of the glue pass with it, your files are untouched):

`collage/app/useShow.ts`, just before `const beats = stage.send({ type: "reveal", answer });`
```ts
const answered = new Set(round.guesses.map((guess) => guess.guessId));
for (const pick of pendingRef.current) if (!answered.has(pick.id)) stage.send({ type: "return", pick });
setPicks(pendingRef.current.filter((pick) => answered.has(pick.id)));
```
`collage/app/useGame.ts`: move the line
```ts
useEffect(() => { queue.current = []; }, [where, run.state.current, run.error]);
```
above the effect that takes the next name out of the queue, so an error empties the queue before anything else is sent.

Then turn the two `it.fails` in `tests/collage/app-game.test.ts` into `it`. They go red by themselves as soon as the bugs are gone, so you cannot forget it.
