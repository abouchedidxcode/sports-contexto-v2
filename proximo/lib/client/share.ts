import { formatPoints } from "@/lib/shared/format";
import { bandFor, shareBucket } from "@/engine/scoring";
import { clockHints, foresightCount, totalPoints, type GauntletState } from "./gauntletState";
import type { GauntletInfo } from "@/lib/shared/types";

/** One square per shot-clock tier (D45), best to worst; red stays reserved for system problems. */
const SQUARE = { swish: "\u{1F7E9}", bucket: "\u{1F7E6}", worked: "\u{1F7E8}", late: "\u{1F7E7}", passed: "⬛" } as const;

/** The chain label shared by the text and the image: "daily", "preview" or "random". */
export function chainKind(info: GauntletInfo): "daily" | "preview" | "random" {
  return info.number !== null && info.number > 0 ? "daily" : info.number === 0 ? "preview" : "random";
}

/** The squares as bucket names, one per finished round. Same buckets as the emoji strip. */
export function shareBuckets(state: GauntletState): ReturnType<typeof shareBucket>[] {
  return state.rounds.filter((r) => r.status !== "playing").map((r) => shareBucket(r.status === "passed" ? "passed" : "solved", clockHints(r)));
}

/** Spoiler-free: gauntlet number, score, band and one square per round. Never names a player. */
export function shareText(info: GauntletInfo, state: GauntletState, url: string): string {
  const total = totalPoints(state);
  const kind = chainKind(info);
  const head = kind === "daily" ? `PROXIMO HOOPS #${info.number} · DAILY CHAIN` : kind === "preview" ? "PROXIMO HOOPS · PREVIEW CHAIN" : "PROXIMO HOOPS · RANDOM CHAIN";
  const strip = shareBuckets(state).map((bucket) => SQUARE[bucket]).join("");
  const guesses = state.rounds.reduce((n, r) => n + r.guesses.length, 0);
  const links = state.rounds.reduce((n, r) => n + r.links.length, 0);
  const called = foresightCount(state);
  return `${head}\n${formatPoints(total)} PTS · ${bandFor(total)} · ${guesses} guesses · ${links} links${called > 0 ? ` · ${called} foresight` : ""}\n${strip}\n${url}`;
}
