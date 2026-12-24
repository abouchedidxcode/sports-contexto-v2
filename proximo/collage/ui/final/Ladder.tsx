import { BANDS, bandFor } from "@/engine/scoring";
import { Paper } from "../paper/Paper";
import type { Look } from "../paper/looks";
import { bandRange } from "../words/final";

const SHEET: Look = { kind: "scrap", tone: "cream", tear: 8, wear: 0, tape: [{ corner: "top", long: 78, turn: -3 }] };
const MINE: Look = { kind: "scrap", tone: "top", tear: 6, sides: "ends", wear: 0.4 };

/** The bands of the night. The one you made is pasted over the rest. */
export function Ladder({ total }: { total: number }): React.ReactElement {
  const mine = bandFor(total);
  return (
    <Paper look={SHEET} seed="ladder" tilt={0.7} className="cg-ladder">
      <ol aria-label="Score bands">
        {BANDS.map(({ name }, i) => {
          const words = <><span className="cg-rung-range">{bandRange(i)}</span><b>{name}</b></>;
          return name === mine
            ? <Paper key={name} as="li" look={MINE} seed="my band" tilt={-1.3} className="cg-rung is-mine" aria-current="true">{words}<i>You</i></Paper>
            : <li key={name} className="cg-rung">{words}</li>;
        })}
      </ol>
    </Paper>
  );
}
