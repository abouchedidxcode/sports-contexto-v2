import { memo, useId } from "react";
import { franchiseJersey, type JerseyColors } from "@/components/arcade/jerseyTrim";
import { layOut } from "@/components/arcade/jerseyLettering";
import { contrast, mix } from "../paper/ink";

/** One cut on a 64 by 62 grid. The border is the same line drawn fat in cream, the way scissors leave it. */
const BODY = "M19 4H25.4Q32 15 38.6 4H45Q46 16.4 55 20.6V57.4Q32 60.4 9 57.4V20.6Q18 16.4 19 4Z";
const COLLAR = "M25.4 4Q32 15 38.6 4";
const ARMS = "M19 4Q18 16.4 9 20.6M45 4Q46 16.4 55 20.6";
const CAP: Readonly<Record<number, number>> = { 1: 2.3, 2: 1.95, 3: 1.62 };
const CHEST_WIDTH = 37;
const INK = "#17120f";
const NEWSPRINT: JerseyColors = { body: "#b9ad94", trim: "#17120f", trim2: "#ddd0b4" };

export interface PaperJerseyProps {
  /** The site's code of the team, for its colours. */
  team: string;
  label: string;
  size?: number;
  /** Newsprint, for a passed player. */
  grey?: boolean;
  /** Other colours than the team's, for a player dressed by hand. */
  colours?: JerseyColors;
}

/** A jersey cut from paper: flat team colours, ink outline a little off the colour, halftone shade on the side away from the light. */
export const PaperJersey = memo(function PaperJersey({ team, label, size = 40, grey = false, colours }: PaperJerseyProps): React.ReactElement {
  const id = useId().replace(/[^a-zA-Z0-9]/g, "");
  const { body, trim, trim2 } = grey ? NEWSPRINT : colours ?? franchiseJersey(team);
  const letterInk = contrast("#fffaf0", body) >= 3 ? "#fffaf0" : INK;
  const { glyphs, width } = layOut(label.slice(0, 3));
  const tall = CAP[Math.min(3, Math.max(1, label.length))] ?? 1.62;
  const wide = Math.min(tall, CHEST_WIDTH / Math.max(width, 1));
  return (
    <svg className="cg-jersey" width={size} height={size * 1.02} viewBox="2 -1 60 64" aria-hidden="true" focusable="false">
      <defs>
        <pattern id={id} width="3.4" height="3.4" patternUnits="userSpaceOnUse" patternTransform="rotate(38)"><circle cx="1.7" cy="1.7" r="0.92" fill={mix(body, INK, 0.62)} /></pattern>
        <clipPath id={`${id}c`}><path d={BODY} /></clipPath>
      </defs>
      <path d={BODY} transform="translate(1.1 1.9)" fill="none" stroke="#120a04" strokeOpacity="0.4" strokeWidth="7.4" strokeLinejoin="round" />
      <path d={BODY} fill="#f6efdf" stroke="#f6efdf" strokeWidth="7" strokeLinejoin="round" />
      <path d={BODY} transform="translate(0.7 0.5)" fill={body} />
      <g clipPath={`url(#${id}c)`}>
        <path d="M9 20H15.4V60H9ZM48.6 20H55V60H48.6Z" fill={trim2} />
        <path d="M41 18Q47 38 40 62H58V14Z" fill={`url(#${id})`} opacity="0.55" />
      </g>
      <path d={ARMS} fill="none" stroke={trim} strokeWidth="5" />
      <path d={COLLAR} fill="none" stroke={trim} strokeWidth="5" />
      <path d={BODY} fill="none" stroke={INK} strokeWidth="2.5" strokeLinejoin="round" />
      <g transform={`translate(32 38.6) rotate(-3) scale(${wide.toFixed(3)} ${tall.toFixed(3)}) translate(${(-width / 2).toFixed(2)} -5)`} fill={letterInk} fillRule="evenodd">
        {glyphs.map((glyph, i) => <path key={i} transform={`translate(${glyph.x.toFixed(2)} 0)`} d={glyph.d} />)}
      </g>
    </svg>
  );
});
