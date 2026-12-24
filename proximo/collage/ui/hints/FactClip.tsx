import type { FactVisual } from "@/lib/client/visualHints";
import { Mark } from "../marks/Mark";
import { Paper } from "../paper/Paper";
import type { Look } from "../paper/looks";

const PINNED: Look = { kind: "scrap", tone: "news", tear: 4, wear: 0, dots: true };
const SLIP: Look = { kind: "scrap", tone: "cream", tear: 3, wear: 0, sides: "ends", lift: 0.9 };

/** One fact in a few words, with a drawing of it. `slip` is the one that comes with the initials. */
export function FactClip({ fact, slip = false, tilt = -2.5 }: { fact: FactVisual; slip?: boolean; tilt?: number }): React.ReactElement {
  return (
    <Paper as="span" look={slip ? SLIP : PINNED} seed={fact.label} tilt={tilt} className={`cg-fact${slip ? " is-slip" : ""}`}>
      {fact.icon && <Mark name={fact.icon} size={24} className="cg-fact-mark" />}
      <span className="cg-fact-words">{fact.label}</span>
    </Paper>
  );
}
