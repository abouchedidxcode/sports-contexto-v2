import type { RefObject } from "react";
import type { PathVisual } from "@/lib/client/visualHints";
import { PaperJersey } from "../marks/PaperJersey";
import { Paper } from "../paper/Paper";
import type { Look } from "../paper/looks";

const MORE: Look = { kind: "snip", tone: "cream", lift: 0.8 };
/** No two neighbours hang the same way. */
const TILT = [-3.5, 2.5, -1.5, 3.5, -2.5, 1.5] as const;

/** The jerseys in career order, tucked behind the strip like the ones under the roof of an arena. */
export function TeamsClip({ path, hungRef }: { path: PathVisual; hungRef?: RefObject<HTMLElement | null> }): React.ReactElement {
  return (
    <span ref={hungRef} className="cg-teams" data-count={path.teams.length}>
      {path.since1970 && <Paper as="b" look={MORE} seed="since 1970" tilt={-3} className="cg-team is-words">1970 on</Paper>}
      {path.teams.map(({ name, code }, i) => {
        const place = { "--i": i } as React.CSSProperties;
        return code === null
          ? <Paper key={i} as="b" look={MORE} seed={name} tilt={TILT[i % TILT.length]} className="cg-team is-more" style={place}>{name}</Paper>
          : <span key={i} className="cg-team" style={place}><PaperJersey team={code} label={code} tilt={TILT[i % TILT.length]} /></span>;
      })}
    </span>
  );
}
