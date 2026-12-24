import type { PathVisual } from "@/lib/client/visualHints";
import { PaperJersey } from "../marks/PaperJersey";
import { Paper } from "../paper/Paper";
import type { Look } from "../paper/looks";

const SHEET: Look = { kind: "scrap", tone: "cream", tear: 5, wear: 0, tape: [{ corner: "tr", long: 34, turn: 36 }] };

/** Rows that fill evenly: two and two, three and three, never one left alone when it can be helped. */
export const perRow = (count: number): number => (count <= 3 ? count : count === 4 ? 2 : 3);

/** The jerseys in career order, each cut out and laid on a sheet. */
export function TeamsClip({ path, size }: { path: PathVisual; size: number }): React.ReactElement {
  const row = perRow(path.teams.length);
  return (
    <Paper as="span" look={SHEET} seed={path.teams.map((team) => team.name).join()} tilt={3} className="cg-teams" style={{ "--row": row } as React.CSSProperties}>
      {path.since1970 && <span className="cg-teams-since">1970 on</span>}
      <span className="cg-teams-row">
        {path.teams.map(({ name, code }, i) => (
          <span key={i} className="cg-team" style={{ rotate: `${((i * 37) % 9) - 4}deg` }}>
            {code === null ? <b className="cg-team-more">{name}</b> : <PaperJersey team={code} label={code} size={path.teams.length === 1 ? size * 1.45 : size} />}
          </span>
        ))}
      </span>
    </Paper>
  );
}
