import { BANDS, MAX_SCORE } from "@/engine/scoring";
import { SCORE_BUCKET } from "@/lib/server/analytics";

/** Pure aggregation of the daily counter hashes into what the admin page renders. No I/O. */
export type Counters = Record<string, number>;
export interface DayCounters { date: string; counters: Counters }

export const ROUNDS = [1, 2, 3, 4, 5, 6, 7] as const;
const MAX_BUCKET = Math.ceil(MAX_SCORE / SCORE_BUCKET);

export interface DayRow { date: string; starts: number; completes: number; rate: number | null; practiceStarts: number; shares: number }
export interface FunnelRow { round: number; reached: number; cleared: number; passed: number; clearRate: number | null; retained: number | null }
export interface RoundStat { round: number; avgGuesses: number | null; samples: number; hintUses: number; hintsPerClear: number | null }
export interface GradeRow { name: string; count: number; share: number | null }
export interface AnalyticsView {
  days: DayRow[];
  totals: { starts: number; completes: number; rate: number | null; shares: number; practiceStarts: number };
  funnel: FunnelRow[];
  rounds: RoundStat[];
  grades: GradeRow[];
  sources: { name: string; count: number }[];
  hasData: boolean;
}

export const ratio = (part: number, whole: number): number | null => (whole > 0 ? part / whole : null);
const get = (counters: Counters, field: string): number => counters[field] ?? 0;

/** Redis HGETALL replies as a flat [field, value, ...] array. Non-numeric values are dropped. */
export function toCounters(flat: unknown): Counters {
  const out: Counters = {};
  if (!Array.isArray(flat)) return out;
  for (let i = 0; i + 1 < flat.length; i += 2) {
    const value = Number(flat[i + 1]);
    if (Number.isFinite(value)) out[String(flat[i])] = value;
  }
  return out;
}

export function sumCounters(days: DayCounters[]): Counters {
  const out: Counters = {};
  for (const day of days) for (const [field, value] of Object.entries(day.counters)) out[field] = (out[field] ?? 0) + value;
  return out;
}

/** Score buckets are mapped to end-of-night bands by their lower bound (bands sit on multiples of the bucket size, so none straddle). */
export function gradeHistogram(totals: Counters, mode: "daily" | "practice" = "daily"): GradeRow[] {
  const counts = new Map<string, number>(BANDS.map((band) => [band.name, 0]));
  for (let bucket = 0; bucket <= MAX_BUCKET; bucket++) {
    const count = get(totals, `k:${mode}:${bucket}`);
    const grade = BANDS.find((entry) => bucket * SCORE_BUCKET >= entry.min);
    if (grade && count > 0) counts.set(grade.name, (counts.get(grade.name) ?? 0) + count);
  }
  const total = [...counts.values()].reduce((sum, value) => sum + value, 0);
  return [...BANDS].reverse().map((grade) => ({ name: grade.name, count: counts.get(grade.name) ?? 0, share: ratio(counts.get(grade.name) ?? 0, total) }));
}

export function buildView(days: DayCounters[]): AnalyticsView {
  const totals = sumCounters(days);
  const rows: DayRow[] = days.map(({ date, counters }) => ({
    date,
    starts: get(counters, "start:daily"),
    completes: get(counters, "complete:daily"),
    rate: ratio(get(counters, "complete:daily"), get(counters, "start:daily")),
    practiceStarts: get(counters, "start:practice"),
    shares: get(counters, "share:daily") + get(counters, "share:practice"),
  }));
  const first = get(totals, "cleared:daily:1") + get(totals, "passed:daily:1");
  const funnel = ROUNDS.map((round): FunnelRow => {
    const cleared = get(totals, `cleared:daily:${round}`);
    const passed = get(totals, `passed:daily:${round}`);
    return { round, reached: cleared + passed, cleared, passed, clearRate: ratio(cleared, cleared + passed), retained: ratio(cleared + passed, first) };
  });
  const rounds = ROUNDS.map((round): RoundStat => {
    const samples = get(totals, `guesses_n:daily:${round}`);
    const hintSamples = get(totals, `hints_n:daily:${round}`);
    return {
      round,
      avgGuesses: ratio(get(totals, `guesses_sum:daily:${round}`), samples),
      samples,
      hintUses: get(totals, `hint:daily:${round}`),
      hintsPerClear: ratio(get(totals, `hints_sum:daily:${round}`), hintSamples),
    };
  });
  const sources = Object.entries(totals).filter(([field]) => field.startsWith("src:")).map(([field, count]) => ({ name: field.slice(4), count })).sort((a, b) => b.count - a.count);
  const sum = (pick: (row: DayRow) => number): number => rows.reduce((acc, row) => acc + pick(row), 0);
  const starts = sum((row) => row.starts);
  const completes = sum((row) => row.completes);
  return {
    days: rows,
    totals: { starts, completes, rate: ratio(completes, starts), shares: sum((row) => row.shares), practiceStarts: sum((row) => row.practiceStarts) },
    funnel,
    rounds,
    grades: gradeHistogram(totals),
    sources,
    hasData: Object.keys(totals).length > 0,
  };
}

export interface MissRow { term: string; count: number }
/** Redis ZREVRANGE ... WITHSCORES replies as a flat [member, score, ...] array. */
export function toMisses(flat: unknown): MissRow[] {
  if (!Array.isArray(flat)) return [];
  const rows: MissRow[] = [];
  for (let i = 0; i + 1 < flat.length; i += 2) {
    const count = Number(flat[i + 1]);
    if (Number.isFinite(count)) rows.push({ term: String(flat[i]), count });
  }
  return rows;
}

export const pct = (value: number | null): string => (value === null ? "n/a" : `${Math.round(value * 100)}%`);
export const fixed = (value: number | null, digits = 1): string => (value === null ? "n/a" : value.toFixed(digits));
