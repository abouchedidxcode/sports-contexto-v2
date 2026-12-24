import { currentRound, isComplete, totalPoints, type GauntletState } from "@/lib/client/gauntletState";
import { effectiveStreak, type Stats } from "@/lib/client/stats";
import { MODE_NAME } from "@/lib/shared/config";
import { formatPoints } from "@/lib/shared/format";
import type { TitleView } from "../../contract";

export type Start = "daily" | "random" | "resume";
export interface Way { does: Start; label: string }
/** What the cover offers: one thing to press, one quieter way in, and a line that explains why. */
export interface StartPlan { first: Way; second: Way; caption: string; streak: number }

const started = (state: GauntletState): boolean => state.current > 1 || (currentRound(state)?.guesses.length ?? 0) > 0;

/** The same decisions and the same words as the current title screen. */
export function startPlan(title: Pick<TitleView, "daily" | "dailyNumber" | "practice">, stats: Stats): StartPlan {
  const { daily, practice } = title;
  const finished = isComplete(daily);
  const underway = practice !== null && !isComplete(practice) && started(practice);
  const streak = effectiveStreak(stats, title.dailyNumber);
  const scored = `You finished today's chain with ${formatPoints(totalPoints(daily))} pts.`;
  if (!finished) {
    return {
      first: { does: "daily", label: started(daily) ? `Continue: player ${daily.current} of 7` : `Play ${MODE_NAME}` },
      second: underway ? { does: "resume", label: "Continue random chain" } : { does: "random", label: "Play a random chain" },
      caption: "", streak,
    };
  }
  const second: Way = { does: "daily", label: "View today's results" };
  if (underway) return { first: { does: "resume", label: "Continue random chain" }, second, caption: `Random chain: player ${practice?.current ?? 1} of 7. ${scored}`, streak };
  return { first: { does: "random", label: "Play another chain" }, second, caption: `${scored} A new one unlocks at midnight Eastern.`, streak };
}
