import { unlooped } from "../geometry";
import type { Point } from "../geometry";
import { seedOf, seeded } from "../seed";
import type { Seed } from "../seed";
import { profileOf } from "./profile";
import type { EdgeKind, Profile, TearSize } from "./profile";

/** A traced edge. The three lists belong together: entry i of one is entry i of the others. */
export interface Trace {
  /** Edge of the paper. */
  points: Point[];
  /** Edge of the printed surface, a little inside `points` where the paper is torn, the same place elsewhere. */
  face: Point[];
  /** Outward direction where the edge is torn, null where it is not. */
  rim: (Point | null)[];
}

interface Side { from: Point; length: number; along: Point; inward: Point; kind: EdgeKind; profile: Profile }

function sideOf(from: Point, to: Point, kind: EdgeKind, seed: number, size: TearSize, unit: number): Side {
  const length = Math.max(1e-9, Math.hypot(to[0] - from[0], to[1] - from[1]));
  const along: Point = [(to[0] - from[0]) / length, (to[1] - from[1]) / length];
  return { from, length: length / unit, along, inward: [-along[1], along[0]], kind, profile: profileOf(kind, length / unit, seed, size) };
}

/** Where two sides meet after both have moved inwards. */
function corner(at: Point, before: Side, after: Side, a: number, b: number): Point {
  const cross = before.along[0] * after.along[1] - before.along[1] * after.along[0];
  if (Math.abs(cross) < 0.25) return [at[0] + (before.inward[0] * a + after.inward[0] * b) / 2, at[1] + (before.inward[1] * a + after.inward[1] * b) / 2];
  const px = at[0] + before.inward[0] * a;
  const py = at[1] + before.inward[1] * a;
  const share = ((at[0] + after.inward[0] * b - px) * after.along[1] - (at[1] + after.inward[1] * b - py) * after.along[0]) / cross;
  return [px + before.along[0] * share, py + before.along[1] * share];
}

/** Distances along a side at which to look, unevenly spaced, because nothing in a rip is even. */
function stations(side: Side, seed: number): number[] {
  if (!Number.isFinite(side.profile.step)) return [];
  const random = seeded(seed, 77);
  const count = Math.max(2, Math.round(side.length / side.profile.step));
  const pace = side.length / count;
  return Array.from({ length: count - 1 }, (_, i) => (i + 1 + (random() - 0.5) * 0.7) * pace);
}

/**
 * Rips or cuts a polygon. `corners` go clockwise on the screen (y down), edge i runs from corner i to the next one.
 * The result never leaves the polygon you gave, apart from loose fibres.
 */
export function traceEdges(corners: readonly Point[], kinds: readonly EdgeKind[], seed: Seed, size: TearSize, unit = 1): Trace {
  const count = corners.length;
  const base = seedOf(seed);
  const sides = corners.map((from, i) => sideOf(from, corners[(i + 1) % count] as Point, kinds[i % kinds.length] as EdgeKind, seedOf(base, i + 1), size, unit));
  const out: Trace = { points: [], face: [], rim: [] };
  const read = (side: Side, at: number, inner: boolean): number => (side.profile.inset(at) + (inner ? side.profile.band(at) : 0)) * unit;
  const corners2 = [false, true].map((inner) => sides.map((side, i) => {
    const before = sides[(i + count - 1) % count] as Side;
    return corner(side.from, before, side, read(before, before.length, inner), read(side, 0, inner));
  })) as [Point[], Point[]];
  sides.forEach((side, i) => {
    const isTorn = side.kind === "torn";
    const next = (i + 1) % count;
    out.points.push(corners2[0][i] as Point);
    out.face.push(corners2[1][i] as Point);
    out.rim.push(null);
    const place = (at: number, inner: boolean): Point => {
      const [start, end] = [corners2[inner ? 1 : 0][i] as Point, corners2[inner ? 1 : 0][next] as Point];
      const share = at / side.length;
      const off = read(side, at, inner) - (read(side, 0, inner) * (1 - share) + read(side, side.length, inner) * share);
      const slip = side.profile.slide(at + (inner ? 500 : 0)) * unit * Math.min(1, at / 4, (side.length - at) / 4);
      return [start[0] + (end[0] - start[0]) * share + side.inward[0] * off + side.along[0] * slip, start[1] + (end[1] - start[1]) * share + side.inward[1] * off + side.along[1] * slip];
    };
    for (const at of stations(side, seedOf(base, i + 101))) {
      const outer = place(at, false);
      out.points.push(outer);
      out.face.push(isTorn ? place(at, true) : outer);
      out.rim.push(isTorn ? [-side.inward[0], -side.inward[1]] : null);
    }
  });
  return { points: unlooped(out.points), face: unlooped(out.face), rim: out.rim };
}

/** Rips along any open line, such as the edge of a court band. The paper lies to the right of the direction you draw in (y down). */
export function tearAlong(line: readonly Point[], seed: Seed, size: TearSize, unit = 1): Trace {
  const marks: number[] = [0];
  for (let i = 1; i < line.length; i++) {
    const [from, to] = [line[i - 1] as Point, line[i] as Point];
    marks.push((marks[i - 1] as number) + Math.hypot(to[0] - from[0], to[1] - from[1]) / unit);
  }
  const length = marks[marks.length - 1] as number;
  const profile = profileOf("torn", length, seedOf(seed), size);
  const out: Trace = { points: [], face: [], rim: [] };
  const count = Math.max(2, Math.round(length / profile.step));
  let leg = 0;
  for (let i = 0; i <= count; i++) {
    const at = (i / count) * length;
    while (leg < marks.length - 2 && (marks[leg + 1] as number) < at) leg++;
    const [from, to] = [line[leg] as Point, line[leg + 1] as Point];
    const span = Math.max(1e-9, (marks[leg + 1] as number) - (marks[leg] as number));
    const share = (at - (marks[leg] as number)) / span;
    const ahead = line[Math.min(line.length - 1, leg + 2)] as Point;
    const back = line[Math.max(0, leg - 1)] as Point;
    // Normals turn gradually from one leg to the next, so a curve stays a curve.
    const dx = (to[0] - back[0]) * (1 - share) + (ahead[0] - from[0]) * share;
    const dy = (to[1] - back[1]) * (1 - share) + (ahead[1] - from[1]) * share;
    const long = Math.hypot(dx, dy) || 1;
    const inward: Point = [-dy / long, dx / long];
    const deep = profile.inset(at) * unit;
    const inner = deep + profile.band(at) * unit;
    const [x, y] = [from[0] + (to[0] - from[0]) * share, from[1] + (to[1] - from[1]) * share];
    const slip = profile.slide(at) * unit;
    out.points.push([x + inward[0] * deep + (dx / long) * slip, y + inward[1] * deep + (dy / long) * slip]);
    out.face.push([x + inward[0] * inner, y + inward[1] * inner]);
    out.rim.push([-inward[0], -inward[1]]);
  }
  return out;
}
