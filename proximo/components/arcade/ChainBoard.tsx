import { ROUND_COUNT } from "@/engine/gauntlet";
import type { RoundState } from "@/lib/client/gauntletState";
import { Jersey } from "./Jersey";
import { franchiseJersey, type JerseyColors } from "./jerseyTrim";
import { digitOn, legibleOn, roundJerseys } from "./chipColors";
import { initialsOf } from "./initials";
import { formatPoints } from "@/lib/shared/format";

/**
 * The seven-stage progress board: each solved player becomes a souvenir jersey (franchise colours, initials, points earned),
 * passed players get a dashed outline, the current stage is lit and
 * the rest stay mysterious. A player who is also linked to an earlier player shares a ring with that player, in the earlier player's jersey colour,
 * joined by a bracket rail under the points labels. Solved and passed stages open a read-only review. The name trail below is the text source of truth.
 */
/** Extra ("chord") links so far: [earlier round, round it also links to]. Only reached rounds count, and nothing is drawn without one. */
export function chordTies(rounds: RoundState[]): [number, number][] {
  const ties: [number, number][] = [];
  rounds.forEach((r, i) => {
    const links = r.links.length > 0 ? r.links : r.carry?.links ?? [];
    const chord = links[1];
    if (chord && chord.withRound < i + 1) ties.push([chord.withRound, i + 1]);
  });
  return ties;
}

const RAIL_TICK = 6;
const RAIL_LANE = 5;

/** A bracket per tie, each in the colour of the earlier player. Ties whose spans overlap take separate lanes so rails never sit on top of each other. */
export function tieRails(ties: [number, number][]): { from: number; to: number; lane: number }[] {
  const placed: { from: number; to: number; lane: number }[] = [];
  for (const [from, to] of ties) {
    const taken = new Set(placed.filter((rail) => from <= rail.to && rail.from <= to).map((rail) => rail.lane));
    let lane = 0;
    while (taken.has(lane)) lane++;
    placed.push({ from, to, lane });
  }
  return placed;
}

export function ChainBoard({ rounds, current, onReview, tint = false }: { rounds: RoundState[]; current: number; onReview: (round: number) => void; tint?: boolean }): React.ReactElement {
  const solvedNames = rounds.filter((r) => r.status !== "playing" && r.answer).map((r) => r.answer?.name ?? "");
  const ties = chordTies(rounds);
  const jerseys = roundJerseys(rounds, current);
  const tieColor = (from: number): string => legibleOn(jerseys[from - 1] ?? "#ffffff");
  const tiedColors = new Map<number, string>();
  for (const [from, to] of ties) for (const n of [from, to]) if (!tiedColors.has(n)) tiedColors.set(n, tieColor(from));
  const rails = tieRails(ties);
  const railHeight = RAIL_TICK + 3 + Math.max(0, ...rails.map((rail) => rail.lane)) * RAIL_LANE;
  const slot = (n: number): number => (n - 0.5) * 100;
  return (
    <div className="board">
      <div className="board-wrap" style={ties.length > 0 ? ({ "--rail-h": `${railHeight}px` } as React.CSSProperties) : undefined}>
      <ol className="board-row" aria-label="Your chain">
        {Array.from({ length: ROUND_COUNT }, (_, i) => {
          const n = i + 1;
          const r = rounds[i];
          const done = r !== undefined && r.status !== "playing" && r.answer !== null;
          const look: Partial<JerseyColors> & { body: string } = done && r.status === "solved" ? franchiseJersey(r.answer?.franchise ?? "") : { body: jerseys[i] as string };
          const body = look.body;
          const state = done ? (r?.status === "passed" ? "passed" : "solved") : n === current ? "current" : "locked";
          const passed = r?.status === "passed";
          const label = done ? `Player ${n}: ${r?.answer?.name}${passed ? " (passed)" : `, +${r?.points ?? 0} points`}. Review` : n === current ? `Player ${n}: the current mystery` : `Player ${n}: locked`;
          return (
            <li key={n} className={`bnode ${state}${tiedColors.has(n) ? " tied" : ""}`} style={{ ...(tint ? { "--jersey": body, "--digit": digitOn(body) } : {}), ...(tiedColors.has(n) ? { "--tie": tiedColors.get(n) } : {}) } as React.CSSProperties}>
              {n > 1 && <i className={`bline${done || n === current ? " lit" : ""}`} aria-hidden="true" />}
              <button className="bnode-btn" disabled={!done} onClick={() => onReview(n)} aria-label={label} aria-current={n === current ? "step" : undefined}>
                <Jersey {...look} label={done ? (passed ? String(n) : initialsOf(r?.answer?.name ?? "")) : n === current ? "?" : String(n)} scale={2.7} />
              </button>
              {done && <span className="bnode-pts num" aria-hidden="true">{passed ? "PASS" : `+${formatPoints(r?.points ?? 0)}`}</span>}
            </li>
          );
        })}
      </ol>
      {ties.length > 0 && (
        <svg className="board-ties" viewBox={`0 0 ${ROUND_COUNT * 100} ${railHeight}`} preserveAspectRatio="none" aria-hidden="true">
          {rails.map(({ from, to, lane }) => {
            const top = lane * RAIL_LANE + 1;
            const floor = top + RAIL_TICK;
            return <path key={`${from}-${to}`} stroke={tieColor(from)} d={`M${slot(from)} ${top} V${floor} H${slot(to)} V${top}`} />;
          })}
        </svg>
      )}
      </div>
      {solvedNames.length > 0 && <p className="trail">{solvedNames.join(" → ")}{rounds.length <= ROUND_COUNT && current <= ROUND_COUNT ? " → ?" : ""}</p>}
    </div>
  );
}
