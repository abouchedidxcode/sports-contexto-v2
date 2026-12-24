import { FORESIGHT_BONUS } from "@/engine/scoring";
import { GlossIcon } from "./GlossIcon";

/**
 * Foresight on the Found screen (D50), in two beats.
 * Heads-up, when the round you guessed in ends: one of your guesses appears later on (never which). No points yet.
 * Payoff, when you find that later player: +100 and the player number where you called it.
 */
export type ForesightBeat = { kind: "heads-up"; count: number } | { kind: "payoff"; from: number };

const copy = (beat: ForesightBeat): { line: string; points: string; spoken: string } => {
  if (beat.kind === "payoff") return { line: `You called this one back on player ${beat.from}.`, points: `+${FORESIGHT_BONUS}`, spoken: `Foresight, plus ${FORESIGHT_BONUS} points` };
  return { line: beat.count > 1 ? `${beat.count} of your guesses appear later on.` : "One of your guesses appears later on.", points: "", spoken: "Foresight" };
};

export function ForesightStrip({ beat, compact = false }: { beat: ForesightBeat; compact?: boolean }): React.ReactElement {
  const { line, points, spoken } = copy(beat);
  if (compact) return <p className="foresight-line"><GlossIcon kind="magnifier" size={18} /> Foresight{points ? ` ${points}` : ""}: {line}</p>;
  return (
    <div className={`foresight-strip is-${beat.kind}`} role="note" aria-label={spoken}>
      <GlossIcon kind="magnifier" size={30} />
      <span className="fs-text"><b className="fs-k">Foresight</b>{line}</span>
      {points && <b className="fs-pts num">{points}</b>}
    </div>
  );
}

/** The beats for a finished round: the payoff if this player was called earlier, then the heads-up for guesses made in it. */
export const foresightBeats = (round: { status: string; foresight: number; early: number }): ForesightBeat[] => [
  ...(round.status === "solved" && round.foresight > 0 ? [{ kind: "payoff" as const, from: round.foresight }] : []),
  ...(round.status !== "playing" && round.early > 0 ? [{ kind: "heads-up" as const, count: round.early }] : []),
];
