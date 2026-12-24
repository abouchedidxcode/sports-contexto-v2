import { store } from "./storage";
import { parseStats } from "./validate";
import { bandFor } from "@/engine/scoring";

/** Daily gauntlet stats only: practice never counts. */
export interface Stats {
  completed: number;
  streak: number;
  bestStreak: number;
  lastCompletedDaily: number | null;
  /** best and total shot-clock scores (0 to 1,540 a chain, D46); `scored` counts the chains behind them */
  bestScore: number;
  totalScore: number;
  scored: number;
  /** completions by end-of-night band name */
  grades: Record<string, number>;
}
const KEY = "proximo:v3:stats";
export const emptyStats = (): Stats => ({ completed: 0, streak: 0, bestStreak: 0, lastCompletedDaily: null, bestScore: 0, totalScore: 0, scored: 0, grades: {} });
export const loadStats = (): Stats => parseStats(store.get<unknown>(KEY, null));
/** `scale: 3` marks scores out of 1,000 (D46). Scale 2 scores are multiplied by 10 on load; anything older is reset. */
export const saveStats = (s: Stats): void => store.set(KEY, { ...s, scale: 3 });

/** Records one finished daily gauntlet. Streak counts consecutive puzzle numbers completed. */
export function recordGauntlet(prev: Stats, o: { dailyNumber: number; score: number }): Stats {
  const grade = bandFor(o.score);
  return {
    completed: prev.completed + 1,
    streak: prev.lastCompletedDaily === o.dailyNumber - 1 ? prev.streak + 1 : 1,
    bestStreak: Math.max(prev.bestStreak, prev.lastCompletedDaily === o.dailyNumber - 1 ? prev.streak + 1 : 1),
    lastCompletedDaily: o.dailyNumber,
    bestScore: Math.max(prev.bestScore, o.score),
    totalScore: prev.totalScore + o.score,
    scored: prev.scored + 1,
    grades: { ...prev.grades, [grade]: (prev.grades[grade] ?? 0) + 1 },
  };
}

/** A lapsed player does not still have a streak: it only counts if the last completion was yesterday or today. */
export const effectiveStreak = (s: Stats, today: number | null): number => (today === null || s.lastCompletedDaily === null || s.lastCompletedDaily >= today - 1 ? s.streak : 0);
