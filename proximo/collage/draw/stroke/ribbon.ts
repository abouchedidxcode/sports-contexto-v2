import { resample } from "../geometry";
import type { Point } from "../geometry";
import { between, clamp, mix, ramp, seeded, wander } from "../seed";
import type { Random } from "../seed";

/** marker: blunt felt tip, even ink. crayon: grease pencil, even width, the paper shines through. brush: swells, runs dry and splits at the end. pen: thin, tapered. */
export type Nib = "marker" | "crayon" | "brush" | "pen";

export interface InkFeel {
  /** Width of the line, in your units. */
  width: number;
  nib: Nib;
  /** 0 is a ruler, 1 a normal hand, 2 a hand in a hurry. */
  shake: number;
  /** 0 is a wet tip, 1 is almost empty. */
  dry: number;
}

/** Where a stroke sits in the movement it was cut from. A hand presses and shakes once per movement, not once per stroke. */
export interface Place {
  /** Seed of the whole movement. */
  hand: number;
  /** Length drawn before this stroke, and length of the whole movement. */
  walked: number;
  total: number;
  /** Whether the tip goes down at the start and lifts at the end. Otherwise it turns there. */
  lands: boolean;
  lifts: boolean;
}

/** A streak where the tip skipped: from, to, side (-1 left to 1 right) and half width, all along the line. */
interface Streak { from: number; to: number; side: number; half: number; wave: number }

/** One stroke without lifting or a sharp turn: a middle line with a width at every point. */
export interface Ribbon {
  readonly mid: readonly Point[];
  readonly normal: readonly Point[];
  readonly left: readonly number[];
  readonly right: readonly number[];
  readonly pace: number;
  readonly length: number;
  readonly streaks: readonly Streak[];
  /** Length and dryness of every bristle at the end. */
  readonly bristles: readonly { side: number; back: number; gap: number }[];
  readonly feel: InkFeel;
  /** How dry the tip is by the end of this stroke. */
  readonly thirst: number;
  readonly lean: number;
  readonly place: Place;
}

/** Width at a place in the movement: `at` drawn so far, `left` still to go, both in widths of the tip. */
const PRESS: Record<Nib, (at: number, left: number, share: number) => number> = {
  marker: (at, left) => 0.96 + 0.1 * Math.exp(-at / 0.5) + 0.05 * Math.exp(-left / 0.4),
  crayon: (at, left) => 1.02 - 0.16 * Math.exp(-at / 1.2) - 0.24 * Math.exp(-left / 3),
  brush: (at, left, share) => mix(0.45, 1, ramp(0, 1.8, at)) * mix(0.5, 1, ramp(0, 6, left)) * mix(1, 0.86, share),
  pen: (at, left) => 0.3 + 0.7 * Math.min(ramp(-1.5, 9, at), ramp(-1.5, 14, left)),
};
const GRIT: Record<Nib, number> = { marker: 0.03, crayon: 0.05, brush: 0.07, pen: 0.05 };
const SWELL: Record<Nib, number> = { marker: 0.05, crayon: 0.07, brush: 0.16, pen: 0.07 };

function shakeLine(line: readonly Point[], pace: number, feel: InkFeel, { hand, walked, total }: Place): Point[] {
  const [sideX, sideY, slowX, slowY] = [wander(hand, 31), wander(hand, 32), wander(hand, 33), wander(hand, 34)];
  const quick = feel.shake * feel.width * 0.05;
  const slow = feel.shake * Math.min(feel.width * 0.55, total * 0.006);
  return line.map(([x, y], i) => {
    const near = (walked + i * pace) / (feel.width * 1.7);
    const far = (walked + i * pace) / (feel.width * 9);
    return [x + sideX(near) * quick + slowX(far) * slow, y + sideY(near) * quick + slowY(far) * slow];
  });
}

function streaksOf(length: number, feel: InkFeel, thirst: readonly [number, number], random: Random): Streak[] {
  const out: Streak[] = [];
  if (feel.dry <= 0 || feel.nib === "pen" || feel.nib === "crayon") return out;
  const lanes = Math.round(clamp(5 + feel.width * 0.3, 6, 13));
  for (let lane = 0; lane < lanes; lane++) {
    const home = -0.86 + (1.72 * (lane + 0.5)) / lanes;
    const luck = random();
    for (let at = feel.width * between(random, 0.6, 3); at < length - feel.width * 0.25;) {
      const dry = mix(thirst[0], thirst[1], ramp(0.1, 1, at / length)) * (0.55 + luck * 0.9);
      const long = feel.width * between(random, 0.35, 1.1 + dry * 3.4);
      if (random() < dry * 0.92 && at + long < length) {
        out.push({ from: at, to: at + long, side: home + (random() - 0.5) * 0.1, half: feel.width * between(random, 0.008, 0.016 + dry * 0.05), wave: random() * 100 });
      }
      at += long + feel.width * between(random, 0.1, 1.7 * (1.25 - Math.min(1, dry)));
    }
  }
  return out;
}

/** `thirst` is how dry the tip is at the start and at the end of this stroke. */
export function ribbonOf(line: readonly Point[], feel: InkFeel, seed: number, thirst: readonly [number, number], place: Place): Ribbon {
  const random = seeded(seed, 41);
  const even = resample(line, feel.width * 0.3);
  const last = even.length - 1;
  let straight = 0;
  for (let i = 1; i <= last; i++) straight += Math.hypot((even[i] as Point)[0] - (even[i - 1] as Point)[0], (even[i] as Point)[1] - (even[i - 1] as Point)[1]);
  const mid = shakeLine(even, straight / Math.max(1, last), feel, place);
  const normal = mid.map((_, i): Point => {
    const from = mid[Math.max(0, i - 1)] as Point;
    const to = mid[Math.min(last, i + 1)] as Point;
    const long = Math.hypot(to[0] - from[0], to[1] - from[1]) || 1;
    return [(to[1] - from[1]) / long, -(to[0] - from[0]) / long];
  });
  let length = 0;
  for (let i = 1; i <= last; i++) length += Math.hypot((mid[i] as Point)[0] - (mid[i - 1] as Point)[0], (mid[i] as Point)[1] - (mid[i - 1] as Point)[1]);
  const pace = length / Math.max(1, last);
  const swell = wander(place.hand, 42);
  const [roughL, roughR] = [wander(seed, 43), wander(seed, 44)];
  const grit = GRIT[feel.nib];
  const half = (i: number, rough: (at: number) => number): number => {
    const at = i * pace;
    const walked = Math.min(place.total, place.walked + at);
    const press = PRESS[feel.nib](walked / feel.width, (place.total - walked) / feel.width, walked / (place.total || 1));
    const slow = 1 + swell(walked / (feel.width * 4.5)) * SWELL[feel.nib];
    return (feel.width / 2) * press * slow * (1 + rough(at / (feel.width * 0.42)) * grit + rough(at / (feel.width * 0.16) + 300) * grit * 0.6);
  };
  const count = Math.round(clamp(4 + feel.width * 0.16, 5, 10));
  const frayed = feel.nib === "brush" ? 0.35 + thirst[1] * 0.9 : thirst[1] * 0.8;
  const bristles = Array.from({ length: count }, (_, i) => ({ side: -0.92 + (1.84 * i) / (count - 1), back: feel.width * frayed * random() * 1.5, gap: feel.width * frayed * between(random, 0.35, 2.4) }));
  const heading = Math.atan2(-(normal[last] as Point)[0], (normal[last] as Point)[1]);
  return {
    mid, normal, pace, length, feel, bristles, place, thirst: thirst[1],
    left: mid.map((_, i) => half(i, roughL)), right: mid.map((_, i) => half(i, roughR)),
    streaks: streaksOf(length, feel, thirst, random), lean: feel.nib === "marker" ? Math.sin(2 * (heading - 0.6)) * 0.42 : 0,
  };
}

/** A point on the stroke: `at` along it, `side` -1 for the left rim to 1 for the right. */
function on(ribbon: Ribbon, at: number, side: number, ahead = 0): Point {
  const last = ribbon.mid.length - 1;
  const spot = clamp(at / ribbon.pace, 0, last);
  const i = Math.min(last - 1, Math.floor(spot));
  const share = spot - i;
  const [from, to] = [ribbon.mid[i] as Point, ribbon.mid[i + 1] as Point];
  const [n1, n2] = [ribbon.normal[i] as Point, ribbon.normal[i + 1] as Point];
  const nx = mix(n1[0], n2[0], share);
  const ny = mix(n1[1], n2[1], share);
  const rim = side < 0 ? ribbon.left : ribbon.right;
  const half = mix(rim[i] as number, rim[i + 1] as number, share);
  const off = -side * half;
  return [mix(from[0], to[0], share) + nx * off - ny * ahead, mix(from[1], to[1], share) + ny * off + nx * ahead];
}

/** Half of the tip, from the left rim round to the right one. Where the hand only turns, the tip stays down and the joint is round. */
function cap(ribbon: Ribbon, at: number, way: 1 | -1, free: boolean): Point[] {
  const { feel } = ribbon;
  const blunt = free && feel.nib === "marker";
  const reach = feel.width * (blunt ? 0.36 : free && feel.nib !== "crayon" ? 0.34 : 0.48);
  const square = blunt ? 0.62 : 1;
  const points: Point[] = [];
  for (let i = 1; i < 8; i++) {
    const turn = -Math.PI / 2 + (Math.PI * i) / 8;
    const side = Math.sign(Math.sin(turn)) * Math.abs(Math.sin(turn)) ** square;
    const ahead = Math.cos(turn) ** square * reach;
    points.push(on(ribbon, at, side * way, (ahead * way + side * way * (free ? ribbon.lean : 0) * feel.width * 0.3)));
  }
  return points;
}

/** The end of a dry tip: every bristle stops somewhere else. */
function fray(ribbon: Ribbon, end: number, strength: number): Point[] {
  const points: Point[] = [];
  ribbon.bristles.forEach((bristle, i) => {
    const back = bristle.back * strength;
    const next = ribbon.bristles[i + 1];
    points.push(on(ribbon, end - back, bristle.side - 0.05), on(ribbon, end - back, bristle.side + 0.05));
    if (next) points.push(on(ribbon, Math.max(0, end - Math.max(back, next.back * strength) - bristle.gap * strength), (bristle.side + next.side) / 2));
  });
  return points;
}

/** Closed outlines of the stroke as far as it is drawn, `upTo` in units of length. Streaks run the other way round, so `nonzero` leaves them open. */
export function outlinesOf(ribbon: Ribbon, upTo = ribbon.length): Point[][] {
  const end = clamp(upTo, 0, ribbon.length);
  if (end <= ribbon.pace * 0.02) return [];
  const { feel, place } = ribbon;
  const dryNow = ribbon.thirst * ramp(0.35, 1, end / ribbon.length);
  const frayed = place.lifts && (feel.nib === "brush" || (feel.nib === "marker" && dryNow > 0.22));
  const strength = frayed ? Math.min(1, end / (feel.width * 5)) * ramp(0.2, 1, end / ribbon.length) : 0;
  const first = ribbon.bristles[0] as { back: number };
  const final = ribbon.bristles[ribbon.bristles.length - 1] as { back: number };
  const leftEnd = end - (frayed ? first.back * strength : 0);
  const rightEnd = end - (frayed ? final.back * strength : 0);
  const left: Point[] = [];
  const right: Point[] = [];
  for (let i = 0; i < ribbon.mid.length; i++) {
    const at = i * ribbon.pace;
    if (at < leftEnd) left.push(on(ribbon, at, -1));
    if (at < rightEnd) right.push(on(ribbon, at, 1));
  }
  const tip = frayed ? fray(ribbon, end, strength) : cap(ribbon, end, 1, place.lifts);
  const body = [...left, ...(frayed ? [] : [on(ribbon, end, -1)]), ...tip, ...(frayed ? [] : [on(ribbon, end, 1)]), ...right.reverse(), ...cap(ribbon, 0, -1, place.lands)];
  const out = [body];
  for (const streak of ribbon.streaks) {
    if (streak.to > end - feel.width * 0.3) continue;
    const upper: Point[] = [];
    const lower: Point[] = [];
    const steps = Math.max(3, Math.min(9, Math.round((streak.to - streak.from) / (feel.width * 0.35))));
    for (let i = 0; i <= steps; i++) {
      const share = i / steps;
      const at = mix(streak.from, streak.to, share);
      const fat = (streak.half / (feel.width / 2)) * Math.sin(Math.PI * clamp(share, 0.02, 0.98)) ** 0.6 * (0.7 + 0.6 * Math.abs(Math.sin(streak.wave + i * 1.9)));
      const side = streak.side + Math.sin(streak.wave + i * 0.8) * 0.03;
      upper.push(on(ribbon, at, side + fat));
      lower.push(on(ribbon, at, side - fat));
    }
    out.push([...upper, ...lower.reverse()]);
  }
  return out;
}
