import type { Input, Sighting } from "./witness";

/** What a player waits for after naming somebody, in milliseconds. */
export interface Reaction {
  /** By the page's own clock: when Enter was pressed or the finger let go of the suggestion. */
  at: number;
  /** Until the page itself changed: a row, a word, the box emptied. */
  page: number | null;
  /** Until the first thing moved on the court. */
  motion: number | null;
}

const PRESSES: ReadonlySet<string> = new Set(["pointerdown", "pointerup", "click"]);
/** One Enter, or one touch of a suggestion, which is several events in a row. */
interface Pick { times: number[]; touched: boolean }

function picksOf(inputs: readonly Input[]): Pick[] {
  const picks: Pick[] = [];
  for (const { type, target, key, at } of inputs) {
    const touched = PRESSES.has(type) && target === "cg-suggestion";
    if (!touched && !(type === "keydown" && key === "Enter" && target === "cg-input")) continue;
    const last = picks[picks.length - 1];
    if (touched && type !== "pointerdown" && last?.touched) last.times.push(at);
    else picks.push({ times: [at], touched });
  }
  return picks;
}

/**
 * Every pick of a take, by Enter or by touching a suggestion. Works on takes with and without a film. A touch counts from the last event before
 * something moved: when the finger lifts if the page waits for that, when it comes down if the page does not.
 */
export function reactionsOf(sight: Sighting): Reaction[] {
  const picks = picksOf(sight.inputs);
  return picks.flatMap(({ times }, index) => {
    const from = times[0] as number;
    const until = Math.min(from + 3000, picks[index + 1]?.times[0] ?? Number.POSITIVE_INFINITY);
    const cut = sight.beats.find((beat) => beat.beat === "cut" && beat.at >= from && beat.at < until);
    /* Enter on a name that is not in the list picks nobody. */
    if (!cut && !sight.changes.some((change) => change.at >= from && change.at < until && change.pending > 0)) return [];
    const at = [...times].reverse().find((time) => !cut || time <= cut.at) ?? from;
    const touched = sight.touched.find((time) => time >= at && time < until);
    /* Something changed in the page is seen when the frame it is part of is over, and that is when the next one begins. */
    const seen = (time: number | undefined): number | null => (time === undefined ? null : (sight.frames.find((frame) => frame > time) ?? time) - at);
    return [{ at, page: seen(touched), motion: seen(cut?.at) }];
  });
}

const middle = (values: readonly number[]): number => [...values].sort((one, two) => one - two)[Math.floor(values.length / 2)] ?? 0;

/** The one line every run prints. */
export function reactionLine(sight: Sighting): string {
  const all = reactionsOf(sight);
  if (all.length === 0) return "Enter to the first thing that moves: nobody was named";
  const motions = all.flatMap(({ motion }) => (motion === null ? [] : [motion]));
  const pages = all.flatMap(({ page }) => (page === null ? [] : [page]));
  const page = pages.length > 0 ? `; to the first change on the page ${Math.round(middle(pages))} ms, slowest ${Math.round(Math.max(...pages))}` : "";
  if (motions.length === 0) return `Enter to the first thing that moves: NOT MEASURED, the stage told of no movement (${all.length} names)${page}`;
  return `Enter to the first thing that moves: ${Math.round(middle(motions))} ms, slowest ${Math.round(Math.max(...motions))} ms over ${motions.length} names (the bar is 100)${motions.length < all.length ? `, ${all.length - motions.length} names never moved` : ""}${page}`;
}
