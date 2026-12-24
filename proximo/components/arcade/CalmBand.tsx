import { ROUND_COUNT, type RoundMeta } from "@/engine/gauntlet";
import { BENCHMARK } from "@/engine/scoring";
import { formatPoints } from "@/lib/shared/format";
import { stakesFor } from "@/lib/client/stakes";
import { band, clockHints, totalPoints, type GauntletState, type RoundState } from "@/lib/client/gauntletState";

const fmt = formatPoints;
const plural = (n: number, one: string, many: string): string => `${n} ${n === 1 ? one : many}`;
const titleCase = (title: string): string => title.charAt(0) + title.slice(1).toLowerCase();

interface Props { meta: RoundMeta; round: RoundState; state?: GauntletState }

/**
 * The one status band of the compact shell. It has the same two-line shape on every screen, so nothing below the header
 * and chips ever moves: where you are and what the round is worth (or earned), a plain bar, and how you are playing.
 */
export function CalmBand({ meta, round, state }: Props): React.ReactElement {
  const finished = state !== undefined;
  const done = round.status !== "playing";
  const best = round.guesses.length ? Math.min(...round.guesses.map((g) => g.rank)) : null;
  const s = stakesFor(clockHints(round), round.hints.length);
  const playing = `Best ${best === null ? "--" : `#${fmt(best)}`} · ${plural(round.guesses.length, "guess", "guesses")} · ${plural(round.hints.length, "hint", "hints")}`;
  let title: React.ReactNode = <>Player {meta.index} of {ROUND_COUNT} · {titleCase(meta.title)}<span className="band-name"> · {meta.band}</span></>;
  let points = `${s.worthNow} pts`;
  let fill = s.nowFrac;
  let line = playing;
  let label = `Mystery player ${meta.index} of ${ROUND_COUNT}`;
  let spoken = s.afterNextHint === null
    ? `${s.tier.label}: worth ${s.worthNow} points. Every hint is showing.`
    : `${s.tier.label}: worth ${s.worthNow} points if found before the next hint drops, then ${s.afterNextHint}.`;
  if (finished) {
    const total = totalPoints(state);
    const solved = state.rounds.filter((r) => r.status === "solved").length;
    title = <>Chain complete · {band(state)}</>;
    points = `${formatPoints(total)} pts`;
    fill = Math.min(1, total / BENCHMARK);
    line = `${solved} of ${ROUND_COUNT} solved · ${plural(ROUND_COUNT - solved, "pass", "passes")}`;
    label = "Chain result";
    spoken = `Final score ${formatPoints(total)} points. ${total >= BENCHMARK ? `Over ${formatPoints(BENCHMARK)}.` : `${formatPoints(BENCHMARK - total)} short of ${formatPoints(BENCHMARK)}.`}`;
  } else if (done) {
    title = <>Player {meta.index} of {ROUND_COUNT} · {round.status === "solved" ? "Found it" : "Passed"}</>;
    points = `+${round.points} pts`;
    fill = 1;
    label = `Player ${meta.index} result`;
    spoken = `Earned ${round.points} points this round.`;
  }
  return (
    <div className="mystery strip calm" role="region" aria-label={label}>
      <p className="status-line"><span className="band-title">{title}</span><b>{points}</b></p>
      <div className="value-bar" role="img" aria-label={spoken}><i className="value-fill" style={{ width: `${(fill * 100).toFixed(1)}%` }} /></div>
      <p className="band-line">{line}</p>
    </div>
  );
}
