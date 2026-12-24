import type { DayHealth, HealthResult } from "./schedule-health";

export interface Drift { day: number; previous: string; current: string }
export interface SavedRun { days: { day: number; chainHash: string }[] }

/** Days present in both runs whose chain hash differs: an already-planned day changed (secret, bands or data moved). */
export function compareRuns(previous: SavedRun, current: HealthResult): Drift[] {
  const before = new Map(previous.days.map((d) => [d.day, d.chainHash]));
  return current.days.flatMap((d): Drift[] => {
    const old = before.get(d.day);
    return old !== undefined && old !== d.chainHash ? [{ day: d.day, previous: old, current: d.chainHash }] : [];
  });
}

export const parseSavedRun = (text: string): SavedRun => {
  const data = JSON.parse(text) as { days?: unknown };
  if (!Array.isArray(data.days)) throw new Error("previous run file has no days array");
  const days = (data.days as { day?: unknown; chainHash?: unknown }[]).map((d) => {
    if (typeof d.day !== "number" || typeof d.chainHash !== "string") throw new Error("previous run file has a malformed day entry");
    return { day: d.day, chainHash: d.chainHash };
  });
  return { days };
};

const pad = (text: string | number, width: number): string => String(text).padEnd(width);
const status = (d: DayHealth): string => (d.ok ? "OK" : "FAIL");

export function renderTable(result: HealthResult, drift: Drift[]): string {
  const lines = [`${pad("day", 5)}${pad("date", 12)}${pad("status", 7)}${pad("hash", 12)}issues`];
  for (const d of result.days) lines.push(`${pad(d.day, 5)}${pad(d.date, 12)}${pad(status(d), 7)}${pad(d.chainHash, 12)}${d.issues.length}`);
  for (const d of result.days.filter((x) => !x.ok)) {
    lines.push("", `FAIL day ${d.day} (${d.date})`);
    for (const issue of d.issues) lines.push(`  round ${issue.round}: ${issue.problem}`);
  }
  for (const x of drift) lines.push(`DRIFT day ${x.day}: ${x.previous} -> ${x.current}`);
  const s = result.summary;
  lines.push("", `${s.okDays}/${s.days} days ok, ${s.issues} issue(s), ${drift.length} drifted day(s), drift key ${result.driftKey}`);
  return lines.join("\n");
}

export function renderMarkdown(result: HealthResult, drift: Drift[]): string {
  const s = result.summary;
  const lines = [
    `## Schedule health: ${s.failDays === 0 && drift.length === 0 ? "all clear" : "needs attention"}`, "",
    `- Days checked: ${s.days} (${result.days[0]?.day ?? "-"} to ${result.days[s.days - 1]?.day ?? "-"})`,
    `- OK: ${s.okDays}, FAIL: ${s.failDays}, issues: ${s.issues}`,
    `- Name leaks: ${s.nameLeaks}, rounds out of range: ${s.roundsOutOfRange}, sit-out repeats: ${s.repeatsInWindow}`,
    `- Drifted days versus the previous run: ${drift.length}`,
    `- Drift key: \`${result.driftKey}\``, "",
    "| Day | Date | Status | Hash | Issues |", "| --- | --- | --- | --- | --- |",
    ...result.days.map((d) => `| ${d.day} | ${d.date} | ${status(d)} | \`${d.chainHash}\` | ${d.issues.length} |`),
  ];
  const failing = result.days.filter((d) => !d.ok);
  if (failing.length) {
    lines.push("", "### Failures");
    for (const d of failing) { lines.push("", `**Day ${d.day} (${d.date})**`); for (const issue of d.issues) lines.push(`- round ${issue.round}: ${issue.problem}`); }
  }
  if (drift.length) {
    lines.push("", "### Drift (an already-planned day changed: the secret, the bands or the data moved)");
    for (const x of drift) lines.push(`- day ${x.day}: \`${x.previous}\` to \`${x.current}\``);
  }
  return `${lines.join("\n")}\n`;
}
