import type { RoundState } from "@/lib/client/gauntletState";
import { JerseyArt } from "./Jersey";
import { PASSED_JERSEY } from "./chipColors";
import { franchiseJersey } from "./jerseyTrim";

const STEP = 58;
const SUFFIX = /^(jr|sr|ii|iii|iv|v)$/i;
/** Last name for the node label: drops "(1979)" disambiguators and Jr./III suffixes, trims long names. */
const surname = (name: string): string => {
  const words = name.replace(/\([^)]*\)/g, " ").replace(/[.,]/g, " ").split(/\s+/).filter((w) => w !== "" && !SUFFIX.test(w));
  const last = words[words.length - 1] ?? "";
  return last.length > 9 ? `${last.slice(0, 8)}.` : last;
};
const BASE = 118;
/** Half the jersey height, so arcs and lines meet its edge. */
const RADIUS = 27;
const JERSEY_W = 46;

/**
 * The finished chain as a picture: the seven jerseys left to right in franchise colours, a line for each link into the
 * chain, and an arc above the row for every extra link back to an earlier player. The list below it is the text version.
 */
export function ChainNetwork({ rounds }: { rounds: RoundState[] }): React.ReactElement {
  const x = (n: number): number => 30 + (n - 1) * STEP;
  const width = 60 + (Math.max(rounds.length, 1) - 1) * STEP;
  const edges = rounds.flatMap((r, i) => r.links.map((l) => ({ from: l.withRound, to: i + 1, kind: l.kind })));
  const summary = `${edges.length} links connect your ${rounds.length} players`;
  // Crop the empty sky: a chord arc peaks 14 units per stage of span above the nodes, so only reserve what the tallest arc needs.
  const widest = Math.max(1, ...edges.map((e) => e.to - e.from));
  const top = Math.max(0, BASE - RADIUS - 14 * (widest > 1 ? widest : 0) - 10);
  return (
    <figure className="network">
      <svg viewBox={`0 ${top} ${width} ${166 - top}`} role="img" aria-label={summary}>
        {edges.map((e, i) => {
          const span = e.to - e.from;
          if (span === 1) return <line key={i} x1={x(e.from)} y1={BASE} x2={x(e.to)} y2={BASE} className="net-edge" />;
          const mid = (x(e.from) + x(e.to)) / 2;
          return <path key={i} d={`M ${x(e.from)} ${BASE - RADIUS} Q ${mid} ${BASE - RADIUS - 28 * span} ${x(e.to)} ${BASE - RADIUS}`} className="net-edge chord" fill="none" />;
        })}
        {rounds.map((r, i) => {
          const passed = r.status === "passed";
          const look = passed ? { body: PASSED_JERSEY } : franchiseJersey(r.answer?.franchise ?? "");
          return (
            <g key={i} className="net-node" transform={`translate(${x(i + 1)} ${BASE})`}>
              <svg x={-JERSEY_W / 2} y={-RADIUS} width={JERSEY_W} height={RADIUS * 2} viewBox="0 0 110 130" opacity={passed ? 0.6 : undefined}><JerseyArt {...look} label={String(i + 1)} bold /></svg>
              <text textAnchor="middle" y={RADIUS + 15} className="net-name">{surname(r.answer?.name ?? "")}</text>
            </g>
          );
        })}
      </svg>
      <figcaption className="dim">{summary}.{edges.some((e) => e.to - e.from > 1) ? " Dashed arcs are extra links back to an earlier player." : ""}</figcaption>
    </figure>
  );
}
