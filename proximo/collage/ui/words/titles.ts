import { ROUND_COUNT, type RoundMeta } from "@/engine/gauntlet";

/** "WARM-UP" as it stands in a running line: "Warm-up". */
export const titleCase = (title: string): string => title.charAt(0) + title.slice(1).toLowerCase();

/** "Player 2 of 7 · Easy" */
export const whereLine = (meta: Pick<RoundMeta, "index" | "title">): string => `Player ${meta.index} of ${ROUND_COUNT} · ${titleCase(meta.title)}`;

export const rankText = (rank: number): string => `#${rank.toLocaleString("en-US")}`;
