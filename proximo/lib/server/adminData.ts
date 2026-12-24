import { etDate } from "@/engine/schedule";
import { buildView, toCounters, toMisses, type AnalyticsView, type MissRow } from "@/lib/admin/view";
import { dayKey, missKey } from "./analytics";
import { pipeline, storeConfigured, type Command } from "./store";

export const RANGES = [7, 14, 30] as const;
export type Range = (typeof RANGES)[number];
export const parseRange = (value: string | undefined): Range => (RANGES.find((range) => String(range) === value) ?? 7);

export type Analytics =
  | { status: "unconfigured" }
  | { status: "error" }
  | { status: "ok"; view: AnalyticsView; misses: { month: string; rows: MissRow[] }[] };

const shiftDay = (iso: string, days: number): string => new Date(Date.parse(`${iso}T00:00:00Z`) + days * 86_400_000).toISOString().slice(0, 10);
export const previousMonth = (month: string): string => {
  const [year, mon] = month.split("-").map(Number) as [number, number];
  return mon === 1 ? `${year - 1}-12` : `${year}-${String(mon - 1).padStart(2, "0")}`;
};

/** Day keys oldest first, ending on `today`. */
export const daysBack = (today: string, count: number): string[] => Array.from({ length: count }, (_, i) => shiftDay(today, i - (count - 1)));

export async function loadAnalytics(range: Range, now: Date = new Date()): Promise<Analytics> {
  if (!storeConfigured()) return { status: "unconfigured" };
  const today = etDate(now);
  const days = daysBack(today, range);
  const months = [today.slice(0, 7), previousMonth(today.slice(0, 7))];
  const commands: Command[] = [...days.map((day): Command => ["HGETALL", dayKey(day)]), ...months.map((month): Command => ["ZREVRANGE", missKey(month), 0, 24, "WITHSCORES"])];
  const results = await pipeline(commands);
  if (!results) return { status: "error" };
  const view = buildView(days.map((date, i) => ({ date, counters: toCounters(results[i]) })));
  return { status: "ok", view, misses: months.map((month, i) => ({ month, rows: toMisses(results[days.length + i]) })) };
}
