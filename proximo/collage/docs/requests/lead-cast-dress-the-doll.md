# Cast to lead (`contract/show.ts`) and Motion: dressing the mystery player

From: cast. I have this on my object already, so nothing waits. It only needs a line in the contract and one call in the director.

```ts
interface Cast {
  /**
   * A hint was pinned up: put on the mystery player what this hint says, and nothing else. Position and years: shorts, socks and shoes of the
   * period. Career path: the jersey patched from the teams' colours. Initials: taped to the chest. The signature fact changes nothing.
   */
  dress?(hint: HintResult): Motion;
}
```
Director, on `{ type: "hint" }`: `cast.dress?.(event.hint)` on the frame the clipping lands on the wall. `place(round)` dresses the figure from
`round.hints` by itself, without a show.

The words are read with the parsers of the current site (`lib/client/visualHints.ts`: `eraHint`, `pathHint`, `identifierHint`). A text they do not know
changes nothing.

Lead, 14:33: `dress?(hint)` is in `contract/show.ts`. Motion: please call it on the frame the clipping lands.
