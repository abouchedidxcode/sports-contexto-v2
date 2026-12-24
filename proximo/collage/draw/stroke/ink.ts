import { boundsOf, pathOf, resample, smoothPoints } from "../geometry";
import type { Box, Point } from "../geometry";
import { clamp, mix, seedOf } from "../seed";
import type { Seed } from "../seed";
import { outlinesOf, ribbonOf } from "./ribbon";
import type { InkFeel, Nib, Ribbon } from "./ribbon";

export interface InkOptions extends Partial<InkFeel> { seed?: Seed }

/** One stroke of a drawing: the tip goes down, runs, and turns sharply or lifts. */
export interface Pass {
  /** The way of the tip. */
  readonly line: readonly Point[];
  readonly outlines: readonly (readonly Point[])[];
  /** When it starts and ends, as shares of the whole drawing. */
  readonly from: number;
  readonly to: number;
  /** How dry the tip is at the start and at the end, 0 to 1. */
  readonly thirst: readonly [number, number];
}

/** A drawing made by a pen. Everything is in your own units, y down. */
export interface InkDrawing {
  readonly feel: InkFeel;
  /** Its strokes in the order they are made. */
  readonly passes: readonly Pass[];
  readonly box: Box;
  /** The finished drawing as one shape. Fill it, rule `nonzero`. Never stroke it. */
  readonly path: string;
  /** Closed outlines of the finished drawing. Streaks where the tip skipped run the other way round. */
  readonly outlines: readonly (readonly Point[])[];
  /** Seconds a hand needs for it. */
  readonly seconds: number;
  /** The drawing as far as it is done, 0 to 1. Even steps of `share` give the natural speed: slow at the ends, quick in the middle. */
  at(share: number): string;
  outlinesAt(share: number): Point[][];
  /** Where the tip is, for a pen that follows. `down` is false while the hand moves on to the next stroke. */
  tip(share: number): { x: number; y: number; angle: number; down: boolean };
}

const FEEL: Record<Nib, InkFeel> = {
  marker: { width: 6, nib: "marker", shake: 1, dry: 0.28 },
  brush: { width: 9, nib: "brush", shake: 1, dry: 0.62 },
  pen: { width: 1.6, nib: "pen", shake: 1, dry: 0 },
};

/** One movement of the hand. `corners` are points where the direction changes sharply, everything else is smoothed. */
export interface Movement { points: readonly Point[]; sharp?: boolean }

/** Cuts a line into strokes at every turn that is too sharp for the tip, because a tip turns on the spot there. */
function legsOf(movement: Movement, width: number): Point[][] {
  const line = movement.sharp ? [...movement.points] : smoothPoints(movement.points, 10);
  if (line.length < 3) return [line];
  const fine = movement.sharp ? line : resample(line, width * 0.3);
  const legs: Point[][] = [];
  let leg: Point[] = [fine[0] as Point];
  const span = movement.sharp ? 1 : 2;
  let quiet = 0;
  for (let i = 1; i < fine.length - 1; i++) {
    const at = fine[i] as Point;
    leg.push(at);
    const from = fine[Math.max(0, i - span)] as Point;
    const to = fine[Math.min(fine.length - 1, i + span)] as Point;
    const turn = Math.abs(Math.atan2((at[0] - from[0]) * (to[1] - at[1]) - (at[1] - from[1]) * (to[0] - at[0]), (at[0] - from[0]) * (to[0] - at[0]) + (at[1] - from[1]) * (to[1] - at[1])));
    if (turn > 1.15 && i - quiet > span) { legs.push(leg); leg = [at]; quiet = i; }
  }
  leg.push(fine[fine.length - 1] as Point);
  legs.push(leg);
  return legs.filter((points) => points.length > 1);
}

/** How far along a stroke the tip is after a share of its time: slow at the ends, quick in the middle. */
export const easeHand = (share: number): number => mix(share, share * share * (3 - 2 * share), 0.75);

interface Beat { ribbon: Ribbon; from: number; to: number; thirst: readonly [number, number] }

/** Draws movements one after the other with the same pen. */
export function drawInk(movements: readonly Movement[], options: InkOptions = {}): InkDrawing {
  const feel: InkFeel = { ...FEEL[options.nib ?? "marker"], ...options };
  const seed = seedOf(options.seed ?? 1);
  const legs = movements.flatMap((movement, m) => legsOf(movement, feel.width).map((points, i) => ({ points, fresh: i === 0 && m > 0 })));
  const lengths = legs.map(({ points }) => points.reduce((sum, point, i) => (i === 0 ? 0 : sum + Math.hypot(point[0] - (points[i - 1] as Point)[0], point[1] - (points[i - 1] as Point)[1])), 0));
  const total = lengths.reduce((sum, length) => sum + length, 0) || 1;
  // Ink runs out with the distance drawn, in lengths of the pen's own width.
  const worn = (walked: number): number => clamp(feel.dry * (0.3 + 0.9 * (walked / total) ** 1.4) * Math.min(1.25, 0.6 + total / feel.width / 60), 0, 1);
  const beats: Beat[] = [];
  let walked = 0;
  let clock = 0;
  legs.forEach(({ points, fresh }, i) => {
    const length = lengths[i] as number;
    if (fresh) clock += 0.09;
    const time = 0.05 + 0.055 * (length / feel.width) ** 0.62;
    const thirst = [worn(walked), worn(walked + length)] as const;
    beats.push({ ribbon: ribbonOf(points, feel, seedOf(seed, i + 1), thirst), from: clock, to: clock + time, thirst });
    clock += time;
    walked += length;
  });
  const seconds = clock || 0.001;
  const outlinesAt = (share: number): Point[][] => {
    const now = clamp(share, 0, 1) * seconds;
    return beats.flatMap(({ ribbon, from, to }) => (now <= from ? [] : outlinesOf(ribbon, now >= to ? ribbon.length : easeHand((now - from) / (to - from)) * ribbon.length)));
  };
  const digits = feel.width < 0.5 ? 4 : 2;
  const write = (outlines: readonly (readonly Point[])[]): string => outlines.map((outline) => pathOf(outline, true, digits)).join("");
  let whole: Point[][] | undefined;
  let text: string | undefined;
  return {
    seconds, feel,
    get passes() { return beats.map(({ ribbon, from, to, thirst }): Pass => ({ line: ribbon.mid, outlines: outlinesOf(ribbon), from: from / seconds, to: to / seconds, thirst })); },
    get outlines() { return (whole ??= outlinesAt(1)); },
    get box() { return boundsOf(...this.outlines); },
    get path() { return (text ??= write(this.outlines)); },
    outlinesAt,
    at(share) { return share >= 1 ? this.path : write(outlinesAt(share)); },
    tip(share) {
      const now = clamp(share, 0, 1) * seconds;
      const beat = beats.find(({ to }) => now <= to) ?? (beats[beats.length - 1] as Beat);
      const down = now >= beat.from;
      const { ribbon } = beat;
      const spot = down ? easeHand((now - beat.from) / (beat.to - beat.from)) * (ribbon.mid.length - 1) : 0;
      const i = Math.min(ribbon.mid.length - 2, Math.max(0, Math.floor(spot)));
      const [from, to] = [ribbon.mid[i] as Point, ribbon.mid[i + 1] as Point];
      return { x: mix(from[0], to[0], clamp(spot - i, 0, 1)), y: mix(from[1], to[1], clamp(spot - i, 0, 1)), angle: Math.atan2(to[1] - from[1], to[0] - from[0]), down };
    },
  };
}
