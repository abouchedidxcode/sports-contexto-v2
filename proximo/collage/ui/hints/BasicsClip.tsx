import type { EraVisual } from "@/lib/client/visualHints";
import { Paper } from "../paper/Paper";
import type { Look } from "../paper/looks";

const CLIPPING: Look = { kind: "scrap", tone: "clip", hug: true, tear: 6 };
const SLIP: Look = { kind: "scrap", tone: "cream", tear: 3.4, wear: 0, sides: "ends" };

/** "Shooting guard" on two lines, "Small forward and power forward" on as few as fit. */
export function linesFor(position: string): string[] {
  const words = position.split(" ");
  if (words.length <= 2) return words;
  const lines: string[] = [];
  for (const word of words) {
    const last = lines[lines.length - 1];
    if (last !== undefined && last.length + word.length < 11) lines[lines.length - 1] = `${last} ${word}`; else lines.push(word);
  }
  return lines;
}

/** Where they played, big enough to read from the other end of the court, and the years on a slip below. */
export function BasicsClip({ era }: { era: EraVisual }): React.ReactElement {
  const lines = linesFor(era.position);
  return (
    <span className="cg-basics" data-lines={Math.min(3, lines.length)}>
      <Paper as="span" look={CLIPPING} seed={era.position} tilt={-5} className="cg-basics-word">
        {lines.map((line) => <span key={line} data-line>{line}</span>)}
      </Paper>
      <Paper as="span" look={SLIP} seed={`${era.start}${era.end}`} tilt={-2} className="cg-basics-years">{era.start} – {era.end}</Paper>
    </span>
  );
}
