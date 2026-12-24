import { pathOf } from "../geometry";
import type { Point } from "../geometry";
import { between, clamp, mix, seeded, wander } from "../seed";
import type { Random, Seed } from "../seed";

export interface TapeOptions {
  /** In your units, end to end. */
  length: number;
  /** Default 24 units. */
  width?: number;
  seed?: Seed;
  /** Length of one CSS pixel in your units, as for `sheet`. */
  unit?: number;
  /** teeth: torn off on the blade of the roll. hand: ripped by hand, more ragged and slanted. */
  ends?: "teeth" | "hand";
  /** How crumpled it went on. 0 smooth, 1 normal, 2 in a hurry. */
  crumple?: number;
}

/** A ridge where the tape did not lie flat. */
export interface Ridge {
  /** The part that catches the light: white, about 0.55. */
  readonly lit: string;
  /** Its shaded side: dark warm grey, about 0.16. */
  readonly shade: string;
  /** The ridge as a line from one long side to the other, for relief in 3D. */
  readonly line: readonly Point[];
  readonly half: number;
}

/** A strip of masking tape, lying along x. 0,0 is its upper left corner, y down. */
export interface TapeStrip {
  readonly length: number;
  readonly width: number;
  readonly points: readonly Point[];
  /** Fill about 0.72 opaque, so what lies under it stays visible. */
  readonly path: string;
  readonly ridges: readonly Ridge[];
  /** The fine crinkle across the tape. Stroke `lit` white 0.2 and `shade` dark 0.12, both 0.5 wide. */
  readonly crepe: { readonly lit: string; readonly shade: string };
  /** Parts lying double, a little darker. Fill in the colour of the tape, about 0.35. */
  readonly doubled: string;
  /** The same as points, null when nothing lies double. */
  readonly pleat: readonly Point[] | null;
  readonly unit: number;
}

function endOf(random: Random, seed: Seed, salt: number, width: number, ends: "teeth" | "hand"): (share: number) => number {
  const slow = wander(seed, salt);
  const tilt = between(random, -1, 1) * (ends === "hand" ? 3.4 : 1.5);
  const bow = between(random, 0.4, 2);
  const chips = ends === "hand" ? wander(seed, salt + 1) : null;
  return (share) => bow + tilt * (share - 0.5) + slow((share * width) / 7.5) * (ends === "hand" ? 1.9 : 0.9) + (chips ? chips((share * width) / 1.7) * 0.8 : 0);
}

/** The end of a strip. A blade leaves small hollows between points, some of them hardly there. A hand leaves a crooked rip. */
function teeth(random: Random, base: (share: number) => number, width: number, ends: "teeth" | "hand"): [number, number][] {
  const tips: { at: number; out: number }[] = [{ at: 0, out: between(random, 0.1, 0.9) }];
  const pitch = ends === "teeth" ? 2.5 : 3.6;
  for (let at = pitch * between(random, 0.5, 1.2); at < width - pitch * 0.4; at += pitch * between(random, 0.55, 1.5)) tips.push({ at, out: random() < 0.22 ? between(random, 0.5, 1) : between(random, 0, 0.45) });
  tips.push({ at: width, out: between(random, 0.2, 1.2) });
  const out: [number, number][] = [];
  tips.forEach((tip, i) => {
    const next = tips[i + 1];
    out.push([tip.at / width, Math.max(0, base(tip.at / width) + tip.out)]);
    if (!next) return;
    const deep = random() < 0.24 ? 0.12 : between(random, 0.45, ends === "teeth" ? 1.35 : 1.7);
    const lean = between(random, 0.3, 0.7);
    for (const share of [lean * 0.45, lean, lean + (1 - lean) * 0.6]) {
      const spot = (tip.at + (next.at - tip.at) * share) / width;
      const hollow = Math.sin(Math.PI * clamp(share < lean ? (share / lean) * 0.5 : 0.5 + ((share - lean) / (1 - lean)) * 0.5, 0, 1));
      out.push([spot, Math.max(0, base(spot) + mix(tip.out, next.out, share) + deep * hollow)]);
    }
  });
  return out;
}

export function tape(options: TapeOptions): TapeStrip {
  const { length, seed = 1, unit = 1, ends = "teeth", crumple = 1 } = options;
  const wide = options.width ?? 24 * unit;
  const long = length / unit;
  const width = wide / unit;
  const random = seeded(seed, 81);
  const [top, bottom] = [wander(seed, 82), wander(seed, 83)];
  const points: Point[] = [];
  const put = (x: number, y: number): void => { points.push([x * unit, y * unit]); };
  const rim = (side: (at: number) => number, x: number): number => Math.max(0, 0.35 + side(x / 26) * 0.35 + side(x / 5 + 50) * 0.12);
  const left = teeth(random, endOf(random, seed, 84, width, ends), width, ends);
  const right = teeth(random, endOf(random, seed, 88, width, ends), width, ends);
  const steps = Math.max(3, Math.round(long / 6));
  for (let i = 1; i < steps; i++) put((i / steps) * long, rim(top, (i / steps) * long));
  for (const [share, deep] of right) put(long - deep, mix(rim(top, long), width - rim(bottom, long), share));
  for (let i = steps - 1; i > 0; i--) put((i / steps) * long, width - rim(bottom, (i / steps) * long));
  for (const [share, deep] of left.reverse()) put(deep, mix(rim(top, 0), width - rim(bottom, 0), share));

  const digits = unit >= 0.5 ? 2 : 4;
  const scaled = (line: readonly Point[]): Point[] => line.map(([x, y]) => [x * unit, y * unit] as const);
  const count = Math.round(clamp((long / 95) * crumple * between(random, 0.7, 1.7), crumple > 0 ? 1 : 0, 6));
  const ridges = Array.from({ length: count }, (_, i): Ridge => {
    const at = long * clamp((i + between(random, 0.22, 0.78)) / count, 0.08, 0.92);
    const lean = between(random, -0.75, 0.75) * width;
    const bend = between(random, -0.2, 0.2) * width;
    const half = between(random, 0.7, 2.1) * (0.6 + crumple * 0.4);
    const [reach, fork] = [random() < 0.35 ? between(random, 0.45, 0.75) : 1, wander(seed, 90 + i)];
    const flip = random() < 0.5;
    const line = Array.from({ length: 9 }, (__, j): Point => {
      const share = (j / 8) * reach;
      return [at + lean * (share - 0.5) + bend * Math.sin(Math.PI * share) + fork(share * 4) * 0.8, width * (flip ? 1 - share : share)];
    });
    const body = (from: number, to: number): string => {
      const fat = line.map((_p, j) => half * (0.35 + 0.65 * Math.sin(Math.PI * clamp(j / 8 + 0.12, 0, 1))) * (1 + fork(j * 0.9 + 20) * 0.45));
      const upper = line.map(([x, y], j): Point => [x + (fat[j] as number) * from, y]);
      const lower = line.map(([x, y], j): Point => [x + (fat[j] as number) * to, y]);
      return pathOf(scaled([...upper, ...lower.reverse()]), true, digits);
    };
    return { lit: body(-1, 0.25), shade: body(0.25, 1.5), line: scaled(line), half: half * unit };
  });

  const crease = (salt: number): string => {
    const grain = seeded(seed, salt);
    let out = "";
    for (let x = between(grain, 1, 3); x < long - 2; x += between(grain, 0.9, 3.4)) {
      const y = grain() * width * 0.8;
      const run = between(grain, 0.12, 0.6) * width;
      out += pathOf(scaled([[x, y], [x + (grain() - 0.5) * 1.4, Math.min(width - 0.6, y + run)]]), false, digits);
    }
    return out;
  };
  const folded = random() < 0.3 * crumple;
  const foldAt = between(random, 0.2, 0.75) * long;
  const foldWide = between(random, 1.6, 4.5);
  const pleat = folded ? scaled([[foldAt, 0.4], [foldAt + foldWide, 0.4], [foldAt + foldWide * 1.5 - 1, width - 0.4], [foldAt - foldWide * 0.2, width - 0.4]]) : null;
  return {
    length, width: wide, points, ridges, pleat, unit,
    path: pathOf(points, true, digits),
    crepe: { lit: crease(85), shade: crease(86) },
    doubled: pleat ? pathOf(pleat, true, digits) : "",
  };
}
