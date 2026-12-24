import { clamp, ripple, seeded } from "./random";

/** torn: ripped by hand, pale fibre shows. cut: scissors, a few straight snips. flush: dead straight, for edges that leave the window. */
export type EdgeKind = "torn" | "cut" | "flush";
export type Spot = readonly [number, number];

export interface TearStyle {
  /** How far the rip wanders into the paper, in CSS pixels. */
  depth: number;
  /** Average width of the pale band where the print came off. */
  fibre: number;
}

export interface Contour {
  /** The whole piece of paper. */
  outer: Path2D;
  /** What is left of the printed surface. */
  print: Path2D;
  /** A second layer inside the rip, because paper parts in sheets. */
  ply: Path2D;
  /** Edges facing the light (upper left) and edges facing away, for the thickness of the sheet. */
  outerLit: Path2D;
  outerDim: Path2D;
  printLit: Path2D;
  printDim: Path2D;
  /** Points on torn edges with their outward direction, for loose fibres and flaked print. */
  rim: { x: number; y: number; nx: number; ny: number; torn: boolean }[];
}

interface Profile { inset: (along: number) => number; band: (along: number) => number; ply: (along: number) => number }

const STEP = 1.1;

/** How one edge wanders. Several sizes of bump on top of each other, with a few sharp nicks, the way paper really rips. */
function profile(kind: EdgeKind, length: number, seed: number, tear: TearStyle): Profile {
  if (kind === "flush") return { inset: () => 0, band: () => 0, ply: () => 0 };
  const slow = ripple(seed + 11);
  if (kind === "cut") {
    const random = seeded(seed + 5);
    const stops: Spot[] = [[0, random() * 0.7]];
    for (let at = 34 + random() * 40; at < length - 20; at += 36 + random() * 60) stops.push([at, random() * 1.25]);
    stops.push([length, random() * 0.7]);
    const inset = (along: number): number => {
      const next = stops.findIndex((stop) => stop[0] >= along);
      const [toAt, to] = stops[next < 0 ? stops.length - 1 : next] as Spot;
      const [fromAt, from] = stops[Math.max(0, (next < 0 ? stops.length : next) - 1)] as Spot;
      return toAt === fromAt ? to : from + ((to - from) * (along - fromAt)) / (toAt - fromAt);
    };
    return { inset, band: () => 0, ply: () => 0 };
  }
  const mid = ripple(seed + 23);
  const nick = ripple(seed + 37);
  const fine = ripple(seed + 53);
  const wide = ripple(seed + 71);
  const ragged = ripple(seed + 89);
  const wave = clamp(length / 5, 24, 84);
  const inset = (along: number): number => {
    const bite = Math.max(0, nick(along / 21) - 0.45) * 0.8;
    const shape = 0.4 + slow(along / wave) * 0.4 + mid(along / 17) * 0.17 + (1 - Math.abs(mid(along / 8 + 40))) * 0.09 + bite;
    return clamp(shape, 0.02, 1.15) * tear.depth + fine(along / 2.6) * 0.36 + fine(along / 1.1 + 90) * 0.17;
  };
  const band = (along: number): number => {
    const share = 0.66 + wide(along / 47) * 0.86 + ragged(along / 13) * 0.4 + ragged(along / 3.4 + 60) * 0.18 + ragged(along / 1.4) * 0.08;
    return clamp(share, 0.1, 2.1) * tear.fibre;
  };
  const ply = (along: number): number => clamp(0.42 + wide(along / 16 + 70) * 0.5 + ragged(along / 4 + 20) * 0.16, 0, 1);
  return { inset, band, ply };
}

interface Side { from: Spot; to: Spot; tx: number; ty: number; nx: number; ny: number; length: number; kind: EdgeKind; shape: Profile }

function sidesOf(corners: readonly Spot[], kinds: readonly EdgeKind[], seed: number, tear: TearStyle): Side[] {
  return corners.map((from, i) => {
    const to = corners[(i + 1) % corners.length] as Spot;
    const length = Math.max(0.001, Math.hypot(to[0] - from[0], to[1] - from[1]));
    const tx = (to[0] - from[0]) / length;
    const ty = (to[1] - from[1]) / length;
    const kind = kinds[i % kinds.length] as EdgeKind;
    return { from, to, tx, ty, nx: -ty, ny: tx, length, kind, shape: profile(kind, length, seed + i * 977, tear) };
  });
}

/** Where two worn edges meet: both have moved inwards, so the corner moves with both. */
function corner(at: Spot, before: Side, after: Side, a: number, b: number): Spot {
  const cross = before.tx * after.ty - before.ty * after.tx;
  if (Math.abs(cross) < 0.2) return [at[0] + (before.nx * a + after.nx * b) / 2, at[1] + (before.ny * a + after.ny * b) / 2];
  // Solve for the point that is `a` inside one edge and `b` inside the other.
  const px = at[0] + before.nx * a;
  const py = at[1] + before.ny * a;
  const qx = at[0] + after.nx * b;
  const qy = at[1] + after.ny * b;
  const share = ((qx - px) * after.ty - (qy - py) * after.tx) / cross;
  return [px + before.tx * share, py + before.ty * share];
}

type Reading = (side: Side, along: number) => number;

function trace(sides: Side[], read: Reading, visit: (x: number, y: number, side: Side, first: boolean) => void): void {
  const count = sides.length;
  const corners = sides.map((side, i) => {
    const before = sides[(i + count - 1) % count] as Side;
    return corner(side.from, before, side, read(before, before.length), read(side, 0));
  });
  sides.forEach((side, i) => {
    const start = corners[i] as Spot;
    const end = corners[(i + 1) % count] as Spot;
    const first = read(side, 0);
    const last = read(side, side.length);
    const steps = side.kind === "flush" ? 1 : Math.max(2, Math.round(side.length / STEP));
    for (let j = 0; j < steps; j++) {
      const share = j / steps;
      const off = read(side, share * side.length) - (first + (last - first) * share);
      visit(start[0] + (end[0] - start[0]) * share + side.nx * off, start[1] + (end[1] - start[1]) * share + side.ny * off, side, j === 0);
    }
  });
}

const LIGHT: Spot = [-0.64, -0.77];

/** Splits a closed run of points into the parts that face the light and the parts that do not. */
function lightPaths(points: readonly Spot[]): [Path2D, Path2D] {
  const lit = new Path2D();
  const dim = new Path2D();
  let last: Path2D | null = null;
  points.forEach((from, i) => {
    const to = points[(i + 1) % points.length] as Spot;
    const dx = to[0] - from[0];
    const dy = to[1] - from[1];
    const facing = dy * LIGHT[0] - dx * LIGHT[1];
    const path = facing > 0 ? lit : dim;
    if (path !== last) path.moveTo(from[0], from[1]);
    path.lineTo(to[0], to[1]);
    last = path;
  });
  return [lit, dim];
}

/** Cuts or tears a polygon (clockwise corners) into a real-looking piece of paper. */
export function contourOf(corners: readonly Spot[], kinds: readonly EdgeKind[], seed: number, tear: TearStyle): Contour {
  const sides = sidesOf(corners, kinds, seed, tear);
  const outerPoints: Spot[] = [];
  const printPoints: Spot[] = [];
  const plyPoints: Spot[] = [];
  const rim: Contour["rim"] = [];
  trace(sides, (side, along) => side.shape.inset(along), (x, y, side, first) => {
    outerPoints.push([x, y]);
    if (!first) rim.push({ x, y, nx: -side.nx, ny: -side.ny, torn: side.kind === "torn" });
  });
  trace(sides, (side, along) => side.shape.inset(along) + side.shape.band(along), (x, y) => printPoints.push([x, y]));
  trace(sides, (side, along) => side.shape.inset(along) + side.shape.band(along) * side.shape.ply(along), (x, y) => plyPoints.push([x, y]));
  const close = (points: readonly Spot[]): Path2D => {
    const path = new Path2D();
    points.forEach(([x, y], i) => (i === 0 ? path.moveTo(x, y) : path.lineTo(x, y)));
    path.closePath();
    return path;
  };
  const [outerLit, outerDim] = lightPaths(outerPoints);
  const [printLit, printDim] = lightPaths(printPoints);
  return { outer: close(outerPoints), print: close(printPoints), ply: close(plyPoints), outerLit, outerDim, printLit, printDim, rim };
}

/** The four corners of a sheet, each pushed about a little, because nobody cuts a perfect rectangle. */
export function sheet(width: number, height: number, seed: number, wonk = 1): Spot[] {
  const random = seeded(seed + 401);
  const push = (): number => random() * wonk * 2;
  return [[push(), push()], [width - push(), push()], [width - push(), height - push()], [push(), height - push()]];
}

/** Hugs lines of text: wide where the line is wide, stepping in where it is short. */
export function hug(lines: readonly { left: number; right: number; top: number; bottom: number }[], pad: Spot, seed: number): Spot[] {
  const random = seeded(seed + 733);
  const jog = (): number => (random() - 0.5) * 5;
  const boxes = lines.map((line) => ({ left: line.left - pad[0], right: line.right + pad[0], top: line.top - pad[1], bottom: line.bottom + pad[1] }));
  const right: Spot[] = [];
  const left: Spot[] = [];
  boxes.forEach((box, i) => {
    const before = boxes[i - 1];
    const after = boxes[i + 1];
    const topRight = before ? (box.right > before.right ? box.top + pad[1] * 0.9 : before.bottom - pad[1] * 0.35) : box.top;
    const topLeft = before ? (box.left < before.left ? box.top + pad[1] * 0.9 : before.bottom - pad[1] * 0.35) : box.top;
    right.push([box.right + (i === 0 ? jog() : 0), topRight + jog() * 0.6]);
    left.push([box.left + (i === 0 ? jog() : 0), topLeft + jog() * 0.6]);
    const bottomRight = after ? (after.right > box.right ? after.top + pad[1] * 0.9 : box.bottom - pad[1] * 0.35) : box.bottom;
    const bottomLeft = after ? (after.left < box.left ? after.top + pad[1] * 0.9 : box.bottom - pad[1] * 0.35) : box.bottom;
    right.push([box.right - Math.abs(jog()), bottomRight + jog() * 0.6]);
    left.push([box.left + Math.abs(jog()), bottomLeft + jog() * 0.6]);
  });
  return [...right, ...left.reverse()];
}
