import { buildHints } from "../engine/hints";
import { rankAll } from "../engine/ranking";
import { evidenceCount, score, type Universe } from "../engine/similarity";
import type { Player } from "../engine/types";

export interface GateResult { failures: string[]; reach: number; evidence: number }

/** The fairness gates a player must pass to be an answer: four distinctive clues, and neighbours that give guesses real signal. */
export function qualityGates(u: Universe, idx: number): GateResult {
  const ranked = rankAll(u, idx);
  const reach = ranked.order.slice(1, 31).filter((j) => (u.players[j] as Player).tier > 0).length;
  const evidence = ranked.order.slice(1, 51).filter((j) => evidenceCount(score(u, idx, j)) > 0).length;
  const failures: string[] = [];
  const hints = buildHints(u, idx);
  if (hints.length < 4) failures.push("hints");
  if (!hints[2]?.strong) failures.push("weak-signature");
  if (!hints[3]?.strong) failures.push("weak-identifier");
  if (!hints[1]?.strong) failures.push("weak-path");
  if (reach < 4) failures.push(`reach=${reach}`);
  if (evidence < 12) failures.push(`evidence=${evidence}`);
  return { failures, reach, evidence };
}
