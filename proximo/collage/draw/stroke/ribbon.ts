import { resample } from "../geometry";
import type { Point } from "../geometry";
import { between, clamp, mix, ramp, seedOf, seeded, wander } from "../seed";
import type { Random } from "../seed";

/** marker: blunt felt tip, even ink. brush: swells, runs dry and splits at the end. pen: thin, tapered. */
export type Nib = "marker" | "brush" | "pen";

export interface InkFeel {
  /** Width of the line, in your units. */
  width: number;
  nib: Nib;
  /** 0 is a ruler, 1 a normal hand, 2 a hand in a hurry. */
  shake: number;
  /** 0 is a wet tip, 1 is almost empty. */
  dry: number;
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
}

const PRESS: Record<Nib, (share: number, length: number, width: number) => number> = {
  marker: (share, length, width) => 0.95 + 0.1 * Math.exp((-share * length) / (width * 0.5)) + 0.06 * Math.exp((-(1 - share) * length) / (width * 0.4)),
  brush: (share, length, width) => mix(0.42, 1, ramp(0, clamp((width * 1.6) / length, 0.05, 0.3), share)) * mix(1, 0.52, ramp(0.55, 1, share)),
  pen: (share) => 0.3 + 0.7 * Math.min(1, Math.sin(Math.PI * clamp(share * 0.94 + 0.03, 0, 1)) * 1.5),
};

function shakeLine(line: readonly Point[], feel: InkFeel, seed: number): Point[] {
  const [sideX, sideY, slowX, slowY] = [31, 32, 33, 34].map((salt) => wander(seed, salt)) as [ReturnType<typeof wander>, ReturnType<typeof wander>, ReturnType<typeof wander>, ReturnType<typeof wander>];
  const pace = feel.width * 0.3;
  const long = line.length * pace;
  const quick = feel.shake * feel.width * 0.05;
  const slow = feel.shake * Math.min(feel.width * 0.55, long * 0.006);
  return line.map(([x, y], i) => {
    const at = i * pace;
    return [x + sideX(at / (feel.width * 1.7)) * quick + slowX(at / (feel.width * 9)) * slow, y + sideY(at / (feel.width * 1.7)) * quick + slowY(at / (feel.width * 9)) * slow];
  });
}

function streaksOf(length: number, feel: InkFeel, thirst: readonly [number, number], random: Random): Streak[] {
  const out: Streak[] = [];
  if (feel.dry <= 0 || feel.nib === "pen") return out;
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
export function ribbonOf(line: readonly Point[], feel: InkFeel, seed: number, thirst: readonly [number, number]): Ribbon {
  const random = seeded(seed, 41);
  const mid = shakeLine(resample(line, feel.width * 0.3), feel, seed);
  const last = mid.length - 1;
  const normal = mid.map((_, i): Point => {
    const from = mid[Math.max(0, i - 1)] as Point;
    const to = mid[Math.min(last, i + 1)] as Point;
    const long = Math.hypot(to[0] - from[0], to[1] - from[1]) || 1;
    return [(to[1] - from[1]) / long, -(to[0] - from[0]) / long];
  });
  let length = 0;
  for (let i = 1; i <= last; i++) length += Math.hypot((mid[i] as Point)[0] - (mid[i - 1] as Point)[0], (mid[i] as Point)[1] - (mid[i - 1] as Point)[1]);
  const pace = length / Math.max(1, last);
  const swell = wander(seed, 42);
  const [roughL, roughR] = [wander(seed, 43), wander(seed, 44)];
  const grit = feel.nib === "brush" ? 0.07 : feel.nib === "marker" ? 0.036 : 0.05;
  const half = (i: number, rough: (at: number) => number): number => {
    const at = i * pace;
    const press = PRESS[feel.nib](at / Math.max(1e-9, length), length, feel.width);
    const slow = 1 + swell(at / (feel.width * 4.5)) * (feel.nib === "brush" ? 0.16 : 0.07);
    return (feel.width / 2) * press * slow * (1 + rough(at / (feel.width * 0.42)) * grit + rough(at / (feel.width * 0.16) + 300) * grit * 0.6);
  };
  const count = Math.round(clamp(4 + feel.width * 0.16, 5, 10));
  const frayed = feel.nib === "brush" ? 0.35 + thirst[1] * 0.9 : thirst[1] * 0.8;
  const bristles = Array.from({ length: count }, (_, i) => ({ side: -0.92 + (1.84 * i) / (count - 1), back: feel.width * frayed * random() * 1.5, gap: feel.width * frayed * between(random, 0.35, 2.4) }));
  const heading = Math.atan2(-(normal[last] as Point)[0], (normal[last] as Point)[1]);
  return {
    mid, normal, pace, length, feel, bristles, thirst: thirst[1],
    left: mid.map((_, i) => half(i, roughL)), right: mid.map((_, i) => half(i, roughR)),
    streaks: streaksOf(length, feel, thirst, random), lean: Math.sin(2 * (heading - 0.6)) * 0.42,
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

/** Half of the tip, from the left rim round to the right one. */
function cap(ribbon: Ribbon, at: number, way: 1 | -1): Point[] {
  const { feel } = ribbon;
  const reach = feel.width * (feel.nib === "marker" ? 0.36 : 0.3);
  const square = feel.nib === "marker" ? 0.62 : 0.95;
  const points: Point[] = [];
  for (let i = 1; i < 8; i++) {
    const turn = -Math.PI / 2 + (Math.PI * i) / 8;
    const side = Math.sign(Math.sin(turn)) * Math.abs(Math.sin(turn)) ** square;
    const ahead = Math.cos(turn) ** square * reach;
    points.push(on(ribbon, at, side * way, (ahead * way + side * way * ribbon.lean * feel.width * 0.3)));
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
  const { feel } = ribbon;
  const dryNow = ribbon.thirst * ramp(0.35, 1, end / ribbon.length);
  const frayed = feel.nib !== "pen" && (feel.nib === "brush" || dryNow > 0.22);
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
  const tip = frayed ? fray(ribbon, end, strength) : cap(ribbon, end, 1);
  const body = [...left, ...(frayed ? [] : [on(ribbon, end, -1)]), ...tip, ...(frayed ? [] : [on(ribbon, end, 1)]), ...right.reverse(), ...cap(ribbon, 0, -1)];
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
