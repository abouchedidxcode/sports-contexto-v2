import { SHOT_TIERS } from "@/engine/scoring";

const hintsLabel = (hints: number): string => (hints === 0 ? "No hints" : `${hints} hint${hints === 1 ? "" : "s"}`);

/**
 * Where the points came from. Every solve is worth a fixed amount set by how many clock hints were showing, so the four possible
 * outcomes are laid out with the reached one lit. `hints` is null after a pass, which scores nothing and lights no step.
 */
export function PointsLadder({ hints }: { hints: number | null }): React.ReactElement {
  return (
    <div className="points-ladder-wrap">
      <ol className="points-ladder" aria-label="Points by hints showing when you found the player">
        {SHOT_TIERS.map((tier) => {
          const yours = tier.hints === hints;
          return (
            <li key={tier.hints} className={yours ? "is-yours" : ""} aria-current={yours ? "step" : undefined}>
              <b className="num">{tier.points}</b>
              <span>{hintsLabel(tier.hints)}</span>
              {yours && <em className="you-tag">You</em>}
            </li>
          );
        })}
      </ol>
    </div>
  );
}
