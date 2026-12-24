import { memo } from "react";
import { drawInk } from "../../draw";

/** The marker line from one player down to the next. It only ever stretches lengthwise, so the nib keeps its width. */
export const Thread = memo(function Thread({ seed }: { seed: string }): React.ReactElement {
  const ink = drawInk([{ points: [[8, 1], [6.4, 32], [9.4, 66], [7.6, 99]] }], { width: 4.6, nib: "marker", shake: 0.7, dry: 0.3, seed });
  return <svg className="cg-thread" viewBox="0 0 16 100" preserveAspectRatio="none" aria-hidden="true" focusable="false"><path d={ink.path} fill="currentColor" /></svg>;
});
