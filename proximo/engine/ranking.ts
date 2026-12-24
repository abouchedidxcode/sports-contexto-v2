import { score, total, evidenceCount, type Universe, type Components } from "./similarity";
import { WEIGHTS } from "./weights";
import type { Player } from "./types";

export interface Ranking {
  targetIdx: number;
  /** guessable player indexes, best first; order[0] is the target */
  order: number[];
  rankOf: Map<number, number>;
  scoreOf: Map<number, number>;
}

/** Deterministic: score desc, evidence desc, teammate pts desc, stature desc, id asc. Rank 1 is always the target. */
export function rankAll(u: Universe, targetIdx: number): Ranking {
  const rows = u.guessable
    .filter((i) => i !== targetIdx)
    .map((i) => {
      const c: Components = score(u, targetIdx, i);
      const p = u.players[i] as Player;
      return { i, s: total(c) + WEIGHTS.tail.statureEpsilon * p.stature, ev: evidenceCount(c), tm: c.teammate, st: p.stature, id: p.id };
    });
  rows.sort((a, b) => b.s - a.s || b.ev - a.ev || b.tm - a.tm || b.st - a.st || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));
  const order = [targetIdx, ...rows.map((r) => r.i)];
  const rankOf = new Map<number, number>();
  const scoreOf = new Map<number, number>();
  order.forEach((i, k) => rankOf.set(i, k + 1));
  rows.forEach((r) => scoreOf.set(r.i, r.s));
  return { targetIdx, order, rankOf, scoreOf };
}

export type Zone = "target" | "rim" | "paint" | "midrange" | "three" | "deep" | "far";

/** Rank bands are fixed-size so a rank always means the same distance, whatever the pool size. */
export function zoneFor(rank: number): Zone {
  if (rank <= 1) return "target";
  if (rank <= 5) return "rim";
  if (rank <= 15) return "paint";
  if (rank <= 40) return "midrange";
  if (rank <= 120) return "three";
  if (rank <= 400) return "deep";
  return "far";
}
