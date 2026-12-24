import type { Mark } from "./player";
import type { Change, Input, Sighting } from "./witness";

/** What happened when, by the page's own clock, in milliseconds since the epoch. Names look like `r2.guess3.landed`. */
export interface Moment { name: string; at: number }

/** Reads the moments of a take off the witness. The player's own marks are only there for things the page does not show, such as a named still. */
export function momentsOf({ changes, beats, inputs }: Sighting, marks: readonly Mark[]): Moment[] {
  const found: Moment[] = [];
  let last: Change | null = null;
  const roundAt = (time: number): number => [...changes].reverse().find((change) => change.at <= time)?.round ?? 0;
  for (const change of changes) {
    const { at, round, screen } = change;
    const prefix = screen === "title" ? "cover" : screen === "final" ? "final" : `r${round}`;
    const add = (name: string): void => { found.push({ name: name ? `${prefix}.${name}` : prefix, at }); };
    if (!last || last.screen !== screen || last.round !== round) {
      if (screen === "round") { if (!last || last.screen !== "round" || last.round !== round) add(last && last.screen === "found" ? "turn" : "open"); }
      else if (screen === "found") add("card");
      else if (screen === "reveal") add("reveal");
      else add("shown");
    }
    const same = last !== null && last.round === round && last.screen !== "title" && screen !== "title";
    if (same && last) {
      if (change.guesses > last.guesses) for (let nth = last.guesses + 1; nth <= change.guesses; nth++) add(`guess${nth}.landed`);
      if (change.pending > last.pending) add(`guess${change.guesses + change.pending}.picked`);
      if (change.hints > last.hints) add(`hint${change.hints}`);
    }
    if (change.named && !last?.named) add("named");
    if (last?.entering && !change.entering && screen !== "title") add("ready");
    last = change;
  }
  for (const beat of beats) found.push({ name: `r${roundAt(beat.at)}.beat.${beat.beat}`, at: beat.at });
  for (const input of inputs) if (input.type === "click" && /^cg-(play|next|pass|hint|suggestion|again)/.test(input.target)) found.push({ name: `r${roundAt(input.at)}.press.${input.target.slice(3)}`, at: input.at });
  for (const mark of marks) if (!mark.name.startsWith(">") && !/^r\d+\.(pick\d+|card)$/.test(mark.name)) found.push({ name: `shot.${mark.name}`, at: mark.at });
  return found.sort((one, two) => one.at - two.at);
}

/** The first moment whose name contains `part`, or matches it when it has a `*`. */
export function momentNamed(moments: readonly Moment[], part: string): Moment | null {
  const pattern = new RegExp(`^${part.replace(/[.+?^${}()|[\]\\]/g, "\\$&").replace(/\*/g, ".*")}$`);
  return moments.find((moment) => moment.name === part) ?? moments.find((moment) => pattern.test(moment.name)) ?? moments.find((moment) => moment.name.includes(part)) ?? null;
}

export interface Pace { frames: number; seconds: number; fps: number; worstMs: number; over34: number; over50: number; late: { at: number; ms: number }[] }

/** How evenly the page itself ran between two times: every animation frame, not only the filmed ones. */
export function paceOf(frames: readonly number[], from: number, to: number): Pace {
  const inside = frames.filter((at) => at >= from && at <= to);
  const gaps = inside.slice(1).map((at, index) => ({ at, ms: at - (inside[index] as number) }));
  const seconds = inside.length > 1 ? ((inside[inside.length - 1] as number) - (inside[0] as number)) / 1000 : 0;
  return {
    frames: inside.length, seconds: Number(seconds.toFixed(2)), fps: seconds > 0 ? Number((gaps.length / seconds).toFixed(1)) : 0, worstMs: Number(Math.max(0, ...gaps.map((gap) => gap.ms)).toFixed(1)),
    over34: gaps.filter((gap) => gap.ms > 34).length, over50: gaps.filter((gap) => gap.ms > 50).length, late: gaps.filter((gap) => gap.ms > 34).map((gap) => ({ at: gap.at, ms: Number(gap.ms.toFixed(1)) })),
  };
}

/** The first input of a kind on a target at or after a time. */
export const inputAfter = (inputs: readonly Input[], type: string, target: string, from: number): Input | null => inputs.find((input) => input.type === type && input.at >= from && (target === "" || input.target === target)) ?? null;
