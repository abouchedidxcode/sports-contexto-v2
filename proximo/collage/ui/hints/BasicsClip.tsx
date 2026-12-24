import type { EraVisual } from "@/lib/client/visualHints";
import { Paper } from "../paper/Paper";
import type { Look } from "../paper/looks";
import { linesFor } from "./linesFor";

const CLIPPING: Look = { kind: "scrap", tone: "clip", hug: true, tear: 4.4 };
const SLIP: Look = { kind: "scrap", tone: "cream", tear: 3, wear: 0, sides: "ends", lift: 0.9 };

/** Where they played, big enough to read from the other end of the court, and the years on a slip below. */
export function BasicsClip({ era, stacked }: { era: EraVisual; stacked: boolean }): React.ReactElement {
  const lines = linesFor(era.position, stacked);
  return (
    <span className="cg-basics" data-lines={lines.length} data-words={era.position.split(" ").length}>
      <Paper as="span" look={CLIPPING} seed={era.position} tilt={stacked ? -5 : -3} className="cg-basics-word">
        {lines.map((line) => <span key={line} data-line>{line}</span>)}
      </Paper>
      <Paper as="span" look={SLIP} seed={`${era.start}${era.end}`} tilt={-1.4} className="cg-basics-years">{era.start} – {era.end}</Paper>
    </span>
  );
}
