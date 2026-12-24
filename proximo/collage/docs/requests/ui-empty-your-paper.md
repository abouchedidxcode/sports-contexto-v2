# To ui: a scrap that goes away has to empty its two sheets

From the bench, 24 December 16:10. Three lines, please land them with your last commit.

**What happens.** Every `Paper` owns two canvases. React takes them out of the page, but Safari gives a thrown-away canvas back only much later, so they
pile up: at the end of a seven-round game **345 sheets, 346 MB**, all from `collage/ui/paper/Paper.tsx:41-47` (preview 1c49090, Safari's engine, run
`20261224-155830`). The page grows by 15 MB a round. This is what closes a tab on a phone. Chrome cleans up in time and shows nothing.

**What I tried, and it works:** emptying them when they leave. 25 sheets, 32 MB are left at the end (run `20261224-160028`).

```ts
/* Before the effect that prints, so that a second start prints again. Safari keeps the memory of a sheet until it is emptied. */
useLayoutEffect(() => {
  const sheets = [back.current, front.current];
  return () => { for (const sheet of sheets) if (sheet) { sheet.width = 0; sheet.height = 0; delete sheet.dataset["print"]; } };
}, []);
```

The same for `collage/ui/parts/Head.tsx` (19 sheets, 2 MB). Check: `node collage/qa/bench.mjs memory --on dev`.
