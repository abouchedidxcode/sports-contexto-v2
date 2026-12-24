import type { Sighting } from "./witness";

/** What a player waits for after naming somebody, in milliseconds. */
export interface Reaction {
  /** By the page's own clock: when Enter was pressed or the suggestion was touched. */
  at: number;
  /** Until the page itself changed: a row, a word, the box emptied. */
  page: number | null;
  /** Until the first thing moved on the court. */
  motion: number | null;
}

/** Every pick of a take, by Enter or by touching a suggestion. Works on takes with and without a film. */
export function reactionsOf(sight: Sighting): Reaction[] {
  const picks = sight.inputs.filter((input) => (input.type === "keydown" && input.key === "Enter" && input.target === "cg-input") || (input.type === "click" && input.target === "cg-suggestion"));
  return picks.flatMap(({ at }, index) => {
    const until = Math.min(at + 3000, picks[index + 1]?.at ?? Number.POSITIVE_INFINITY);
    const cut = sight.beats.find((beat) => beat.beat === "cut" && beat.at >= at && beat.at < until);
    const touched = sight.touched.find((time) => time >= at && time < until);
    /* Enter on a name that is not in the list picks nobody. */
    if (!cut && !sight.changes.some((change) => change.at >= at && change.at < until && change.pending > 0)) return [];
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
