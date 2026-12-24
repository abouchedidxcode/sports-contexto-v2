"use client";
import { formatPoints } from "@/lib/shared/format";
import { Paper } from "../paper/Paper";
import type { Look } from "../paper/looks";
import { useCounted } from "../parts/useCounted";

const STICKER: Look = { kind: "burst", tone: "top", points: 15, deep: 0.15 };

/** What the round was worth, on a sticker. */
export function Points({ points, calm }: { points: number; calm: boolean }): React.ReactElement {
  const shown = useCounted(points, { wait: 260, calm });
  return (
    <Paper as="p" look={STICKER} seed="points" tilt={8} className="cg-points" data-long={points >= 1000 || undefined}>
      <span className="cg-sr">{formatPoints(points)} points</span>
      <b aria-hidden="true">+{formatPoints(shown)}</b>
      <small aria-hidden="true">pts</small>
    </Paper>
  );
}
