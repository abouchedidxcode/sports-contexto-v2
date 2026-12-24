import { memo } from "react";
import { franchiseJersey, type JerseyColors } from "@/components/arcade/jerseyTrim";
import { Paper } from "../paper/Paper";

const NEWSPRINT: JerseyColors = { body: "#b9ad94", trim: "#17120f", trim2: "#ddd0b4" };

export interface PaperJerseyProps {
  /** The site's code of the team, for its colours. */
  team: string;
  label: string;
  /** CSS pixels across. Without it the style sheet decides. */
  size?: number;
  /** Newsprint, for a passed player. */
  grey?: boolean;
  /** Other colours than the team's, for a player dressed by hand. */
  colours?: JerseyColors;
  tilt?: number;
}

/** A team's shirt, cut from a magazine. The words around it say which team it is. */
export const PaperJersey = memo(function PaperJersey({ team, label, size, grey = false, colours, tilt = 0 }: PaperJerseyProps): React.ReactElement {
  const { body, trim, trim2 } = grey ? NEWSPRINT : colours ?? franchiseJersey(team);
  return <Paper as="span" look={{ kind: "shirt", body, trim, piping: trim2, label: label.slice(0, 3) }} seed={`shirt ${team}${label}`} tilt={tilt} className="cg-shirt" aria-hidden="true" style={size === undefined ? undefined : { width: size }} />;
});
