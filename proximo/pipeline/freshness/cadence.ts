/**
 * Run cadence for the data-freshness check. Mirrors the cadence table in docs/DATA_FRESHNESS.md exactly.
 * Input is an Eastern calendar date (YYYY-MM-DD). The workflow fires every Monday and asks this module whether to run.
 */
export type RunMode = "weekly" | "full-audit" | "monthly" | "skip";
export interface RunDecision { run: boolean; mode: RunMode; reason: string }

const MONDAY = 1;
const THURSDAY = 4;

function parts(date: string): { year: number; month: number; day: number } {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(date);
  if (!m) throw new Error(`Expected YYYY-MM-DD, got ${date}`);
  const [year, month, day] = [Number(m[1]), Number(m[2]), Number(m[3])];
  const probe = new Date(Date.UTC(year, month - 1, day));
  if (probe.getUTCMonth() !== month - 1 || probe.getUTCDate() !== day) throw new Error(`Not a real date: ${date}`);
  return { year, month, day };
}

const weekday = (year: number, month: number, day: number): number => new Date(Date.UTC(year, month - 1, day)).getUTCDay();

/** Day of month of the first given weekday (0 = Sunday) in a month. */
const firstWeekday = (year: number, month: number, target: number): number => 1 + ((target - weekday(year, month, 1) + 7) % 7);

/** Day of month of the last given weekday in a month. */
function lastWeekday(year: number, month: number, target: number): number {
  const lastDay = new Date(Date.UTC(year, month, 0)).getUTCDate();
  return lastDay - ((weekday(year, month, lastDay) - target + 7) % 7);
}

/**
 * The NBA trade deadline is taken as the first Thursday of February (it has landed there in recent seasons).
 * If the league moves it, change this one function; "trade-deadline week" is the Monday to Sunday week containing it.
 */
export function tradeDeadline(year: number): string {
  return `${year}-02-${String(firstWeekday(year, 2, THURSDAY)).padStart(2, "0")}`;
}

function inDeadlineWeek(year: number, month: number, day: number): boolean {
  if (month !== 2) return false;
  const deadlineDay = firstWeekday(year, 2, THURSDAY);
  const mondayOfWeek = deadlineDay - 3; // Thursday minus three days is Monday
  return day >= mondayOfWeek && day <= mondayOfWeek + 6;
}

export function isRunDay(easternDate: string): RunDecision {
  const { year, month, day } = parts(easternDate);
  const dow = weekday(year, month, day);
  const isMonday = dow === MONDAY;
  const monthDay = month * 100 + day;

  if (monthDay >= 1214 && monthDay <= 1221) return { run: true, mode: "full-audit", reason: "Dec 14-21: Christmas checkpoint, full audit of every active player" };
  if (month === 9 && isMonday && day === lastWeekday(year, 9, MONDAY)) return { run: true, mode: "full-audit", reason: "Last Monday of September: full pre-season audit" };
  if (!isMonday) return { run: false, mode: "skip", reason: "Not a Monday and not in a full-audit window" };
  if (monthDay >= 1019 && monthDay <= 1109) return { run: true, mode: "weekly", reason: "Opening weeks (Oct 19 - Nov 9): every Monday" };
  if (inDeadlineWeek(year, month, day)) return { run: true, mode: "weekly", reason: `Trade-deadline week (deadline taken as first Thursday of February, ${tradeDeadline(year)}): every Monday` };
  if (monthDay >= 630 && monthDay <= 731) return { run: true, mode: "weekly", reason: "Free agency (Jun 30 - Jul 31): every Monday" };
  if (day === firstWeekday(year, month, MONDAY)) return { run: true, mode: "monthly", reason: "First Monday of the month" };
  return { run: false, mode: "skip", reason: "Not a run week: only the first Monday of the month runs outside the busy windows" };
}
