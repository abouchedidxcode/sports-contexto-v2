import { after } from "next/server";
import { etDate } from "@/engine/schedule";
import { pipeline, storeConfigured, type Command } from "./store";

/** Anonymous product event as accepted by /api/event. Aggregated into daily counters; nothing identifies a player. */
export interface ProductEvent {
  name: "gauntlet_start" | "round_cleared" | "round_passed" | "gauntlet_complete" | "hint_used" | "search_miss" | "share_copied";
  mode: "daily" | "practice";
  round?: number | undefined;
  guesses?: number | undefined;
  hints?: number | undefined;
  score?: number | undefined;
  term?: string | undefined;
  src?: string | undefined;
}

export const DAILY_TTL_SECONDS = 400 * 86_400;
export const MISS_TTL_SECONDS = 90 * 86_400;
export const MISS_KEEP = 500;
/** Shot-clock totals (0 to 1,540, D46) bucketed by 100. Counted under `k:` so the older `clock:` buckets of 10 (0 to 154) and v2 `score:` totals never mix in. */
export const SCORE_BUCKET = 100;

export const dayKey = (day: string): string => `px:d:${day}`;
export const missKey = (month: string): string => `px:miss:${month}`;

/** Normalised search-miss term: lowercase, trimmed, whitespace collapsed. Empty means nothing worth counting. */
export const normalizeTerm = (term: string): string => term.toLowerCase().trim().replace(/\s+/g, " ");

function fieldsFor(evt: ProductEvent): string[] {
  const { mode, round } = evt;
  const at = round ?? 0;
  switch (evt.name) {
    case "gauntlet_start":
      return evt.src ? [`start:${mode}`, `src:${evt.src}`] : [`start:${mode}`];
    case "gauntlet_complete":
      return [`complete:${mode}`, ...(evt.score === undefined ? [] : [`k:${mode}:${Math.floor(evt.score / SCORE_BUCKET)}`])];
    case "hint_used":
      return [`hint:${mode}:${at}`];
    case "share_copied":
      return [`share:${mode}`];
    case "round_cleared":
    case "round_passed": {
      const kind = evt.name === "round_cleared" ? "cleared" : "passed";
      return [`${kind}:${mode}:${at}`];
    }
    case "search_miss":
      return [];
  }
}

/** Pure mapping from one event to the Redis commands that record it. `day` is the Eastern puzzle day (YYYY-MM-DD). */
export function eventCommands(evt: ProductEvent, day: string): Command[] {
  if (evt.name === "search_miss") {
    const term = normalizeTerm(evt.term ?? "");
    if (!term) return [];
    const key = missKey(day.slice(0, 7));
    return [
      ["ZINCRBY", key, 1, term],
      ["ZREMRANGEBYRANK", key, 0, -(MISS_KEEP + 1)],
      ["EXPIRE", key, MISS_TTL_SECONDS],
    ];
  }
  const key = dayKey(day);
  const commands: Command[] = fieldsFor(evt).map((field) => ["HINCRBY", key, field, 1]);
  if (evt.name === "round_cleared" && evt.round !== undefined) {
    const suffix = `${evt.mode}:${evt.round}`;
    if (evt.guesses !== undefined) commands.push(["HINCRBY", key, `guesses_sum:${suffix}`, evt.guesses], ["HINCRBY", key, `guesses_n:${suffix}`, 1]);
    if (evt.hints !== undefined) commands.push(["HINCRBY", key, `hints_sum:${suffix}`, evt.hints], ["HINCRBY", key, `hints_n:${suffix}`, 1]);
  }
  if (commands.length > 0) commands.push(["EXPIRE", key, DAILY_TTL_SECONDS]);
  return commands;
}

/** Fire-and-forget: records the event when a store is configured. Never throws, never waits on the caller's behalf. */
export function recordEvent(evt: ProductEvent, now: Date = new Date()): void {
  if (!storeConfigured()) return;
  const commands = eventCommands(evt, etDate(now));
  if (commands.length === 0) return;
  const work = pipeline(commands).then(() => undefined, () => undefined);
  try {
    after(work);
  } catch {
    void work;
  }
}
