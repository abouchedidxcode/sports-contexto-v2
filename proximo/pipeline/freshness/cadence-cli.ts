import { isRunDay } from "./cadence";

/**
 * npm run freshness:cadence -- --today=YYYY-MM-DD
 * Prints the decision as JSON. Without --today it uses the current date in America/New_York.
 */
export function easternToday(now: Date = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "America/New_York", year: "numeric", month: "2-digit", day: "2-digit" }).format(now);
}

export function run(argv: string[], now: Date = new Date()): { code: number; stdout: string; stderr: string } {
  const today = argv.find((a) => a.startsWith("--today="))?.slice("--today=".length) ?? easternToday(now);
  try {
    return { code: 0, stdout: `${JSON.stringify({ date: today, ...isRunDay(today) })}\n`, stderr: "" };
  } catch (error) {
    return { code: 2, stdout: "", stderr: `${(error as Error).message}\n` };
  }
}

if (typeof require !== "undefined" && typeof module !== "undefined" && require.main === module) {
  const result = run(process.argv.slice(2));
  process.stdout.write(result.stdout);
  process.stderr.write(result.stderr);
  process.exitCode = result.code;
}
