import { ROUND_TITLES } from "@/engine/gauntlet";
import { BANDS, BENCHMARK, FORESIGHT_BONUS } from "@/engine/scoring";
import type { RoundState } from "@/lib/client/gauntletState";
import { formatPoints } from "@/lib/shared/format";
import { howText } from "./found";
import { titleCase } from "./titles";

/** "1,000-1,199", or "1,200+" for the highest. */
export function bandRange(at: number): string {
  const band = BANDS[at] as { min: number };
  const above = BANDS[at - 1];
  return above ? `${formatPoints(band.min)}-${formatPoints(above.min - 1)}` : `${formatPoints(band.min)}+`;
}
export const featText = (total: number): string => (total >= BENCHMARK ? `Over ${formatPoints(BENCHMARK)}. That is the feat.` : `Break ${formatPoints(BENCHMARK)}.`);

/** "Easy · SWISH · 3 guesses · Foresight +100" */
export const verdictText = (round: RoundState, at: number): string =>
  `${titleCase(ROUND_TITLES[at] ?? "")} · ${howText(round)}${round.status === "solved" && round.foresight > 0 ? ` · Foresight +${formatPoints(FORESIGHT_BONUS)}` : ""}`;

export function chainText(rounds: readonly RoundState[]): string {
  return `${rounds.reduce((sum, round) => sum + round.links.length, 0)} links connect your ${rounds.length} players.`;
}
