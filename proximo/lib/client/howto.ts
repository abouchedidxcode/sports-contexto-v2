import { ROUND_COUNT } from "@/engine/gauntlet";
import { BENCHMARK, FORESIGHT_BONUS, PLAYER_MAX, SHOT_CLOCK_REBOUND_SECONDS, SHOT_CLOCK_SECONDS } from "@/engine/scoring";
import { formatPoints } from "@/lib/shared/format";

export interface HowToSlideCopy {
  title: string;
  /** Short lines of one or two sentences. `**double asterisks**` mark a key term that is shown bold. */
  lines: string[];
  /** An optional quiet footnote under the demo, for what the demo cannot show. Counted against its own, smaller budget. */
  note?: string;
}

export const HOWTO_LIMITS = { slides: 3, titleWords: 6, lines: 3, sentencesPerLine: 2, lineWords: 18, slideWords: 30, noteWords: 18, noteSentences: 2 } as const;

/**
 * The three How to play slides. Every number comes from the engine constants so the copy cannot drift
 * (round count, shot clock, points, benchmark).
 */
export function howToSlides(): HowToSlideCopy[] {
  return [
    { title: "Guess the mystery players", lines: ["Guess any **NBA player**.", "The lower your **rank**, the closer you are. Find **#1** to win."], note: "Use player **proximity** and clues to guide your next guess." },
    { title: "Use the clues", lines: [`Each of the ${ROUND_COUNT} players is connected to a player you've already **found**.`, `The **${SHOT_CLOCK_SECONDS}-second shot clock** triggers a hint when it expires. Each guess resets it to **${SHOT_CLOCK_REBOUND_SECONDS} seconds**.`] },
    { title: "Score and share", lines: [`Up to **${PLAYER_MAX} points** per player. **${formatPoints(BENCHMARK)}** is a great night.`, "**Fewer hints. More points.**", `Guess a later player early, then find him: **+${FORESIGHT_BONUS} Foresight**.`], note: "New chain daily. Same for everyone." },
  ];
}

/** Plain text of a line, without the bold markers. */
export const plain = (line: string): string => line.replace(/\*\*/g, "");

export const wordCount = (text: string): number => plain(text).split(/\s+/).filter(Boolean).length;
