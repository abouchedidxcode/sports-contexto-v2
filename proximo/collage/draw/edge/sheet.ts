import { pathOf, simplify, unlooped } from "../geometry";
import type { Point } from "../geometry";
import { seeded } from "../seed";
import type { Seed } from "../seed";
import { fluffOf, linesPath } from "./fibres";
import type { EdgeKind, TearSize } from "./profile";
import { chipsOf, rimsOf } from "./rims";
import { tearAlong, traceEdges } from "./trace";
import type { Trace } from "./trace";

export type SheetSide = "top" | "right" | "bottom" | "left";
export type SheetEdges = EdgeKind | Partial<Record<SheetSide, EdgeKind>>;

export interface TearOptions extends Partial<TearSize> {
  seed?: Seed;
  /** Length of one CSS pixel in your units. 1 for the interface, about 0.012 for the court in metres. Details keep their real size. */
  unit?: number;
}

export interface SheetOptions extends TearOptions {
  width: number;
  height: number;
  /** One kind for all sides, or a kind per side. Sides you leave out are cut. Default is torn all round. */
  edges?: SheetEdges;
  /** How crooked the corners are, in CSS pixels. Default 1.4. */
  crooked?: number;
}

/** A piece of paper, torn or cut. Everything is in your own units, y down, clockwise from the upper left. Paths are made when you first read them. */
export interface PaperOutline extends Readonly<Trace> {
  /** Length of one CSS pixel in the units of this outline. */
  readonly unit: number;
  /** The whole piece, pale core included. Fill this with the colour of the core. */
  readonly path: string;
  /** What is left of the printed surface. Fill this with the colour or stock. */
  readonly facePath: string;
  /** Only the pale core, between the two. Fill rule `evenodd`. */
  readonly lipPath: string;
  /** Loose fibres over the edge. Stroke about 0.4 wide, round caps, in the colour of the core. */
  readonly fibrePath: string;
  /** Nap of the core: stroke `lit` in white and `shade` in a warm grey, about 0.5 wide. */
  readonly napPath: { readonly lit: string; readonly shade: string };
  /** Flakes of print missing beside the rip. Fill in the colour of the core. */
  readonly chipPath: string;
  /** Stretches of the printed edge that face the light and that lie in shade. Stroke about 0.7 wide, white 0.5 and black 0.25. */
  readonly rimPath: { readonly lit: string; readonly shade: string };
  /** The same for the outer edge, where you see the thickness of the sheet. */
  readonly edgePath: { readonly lit: string; readonly shade: string };
}

export const DEFAULT_TEAR: TearSize = { depth: 9, lip: 4.2 };

function outlineOf(trace: Trace, seed: Seed, unit: number): PaperOutline {
  const digits = unit >= 0.5 ? 2 : 4;
  const held = new Map<string, string>();
  const once = (key: string, make: () => string): string => {
    let path = held.get(key);
    if (path === undefined) { path = make(); held.set(key, path); }
    return path;
  };
  const thin = (points: readonly Point[]): string => pathOf(simplify([...points, points[0] as Point], 0.07 * unit).slice(0, -1), true, digits);
  let fluff: ReturnType<typeof fluffOf> | undefined;
  const nap = (): ReturnType<typeof fluffOf> => (fluff ??= fluffOf(trace, seed, unit));
  const rims = (key: string, points: readonly Point[]): PaperOutline["rimPath"] => {
    const make = (side: "lit" | "shade") => (): string => linesPath(rimsOf(points)[side].map((run) => simplify(run, 0.1 * unit)), digits);
    return { lit: once(`${key}-lit`, make("lit")), shade: once(`${key}-shade`, make("shade")) };
  };
  return {
    ...trace,
    unit,
    get path() { return once("path", () => thin(trace.points)); },
    get facePath() { return once("face", () => thin(trace.face)); },
    get lipPath() { return this.path + this.facePath; },
    get fibrePath() { return once("fibre", () => linesPath(nap().loose, digits)); },
    get chipPath() { return once("chip", () => chipsOf(trace, seed, unit).map((chip) => pathOf(chip, true, digits)).join("")); },
    get rimPath() { return rims("rim", trace.face); },
    get edgePath() { return rims("edge", trace.points); },
    get napPath() { return { lit: once("lit", () => linesPath(nap().lit, digits)), shade: once("shade", () => linesPath(nap().shade, digits)) }; },
  };
}

/** Tears or cuts any polygon, corners clockwise. `kinds` holds one kind per edge and repeats when it is shorter. */
export function scrap(corners: readonly Point[], kinds: readonly EdgeKind[], options: TearOptions = {}): PaperOutline {
  const { seed = 1, unit = 1, depth = DEFAULT_TEAR.depth, lip = DEFAULT_TEAR.lip } = options;
  return outlineOf(traceEdges(corners, kinds, seed, { depth, lip }, unit), seed, unit);
}

/**
 * Paper with one long rip along any curve, such as a band of the court. The paper lies to the right of the way you draw `line` (y down),
 * `rest` are the corners that close the piece, in the same direction. They stay straight: they belong under something or outside the window.
 */
export function band(line: readonly Point[], rest: readonly Point[], options: TearOptions = {}): PaperOutline {
  const { seed = 1, unit = 1, depth = DEFAULT_TEAR.depth, lip = DEFAULT_TEAR.lip } = options;
  const { points, face, rim } = tearAlong(line, seed, { depth, lip }, unit);
  return outlineOf({ points: [...points, ...rest], face: [...unlooped(face), ...rest], rim: [...rim.slice(0, -1), null, ...rest.map(() => null)] }, seed, unit);
}

/** A rectangle of paper that fits inside `width` by `height`. */
export function sheet(options: SheetOptions): PaperOutline {
  const { width, height, edges = "torn", seed = 1, unit = 1, crooked = 1.4 } = options;
  const kind = (side: SheetSide): EdgeKind => (typeof edges === "string" ? edges : edges[side] ?? "cut");
  const kinds: EdgeKind[] = [kind("top"), kind("right"), kind("bottom"), kind("left")];
  const random = seeded(seed, 11);
  const push = (side: EdgeKind): number => (side === "straight" ? 0 : random() * crooked * unit);
  const [top, right, bottom, left] = kinds as [EdgeKind, EdgeKind, EdgeKind, EdgeKind];
  const corners: Point[] = [
    [push(left), push(top)], [width - push(right), push(top)],
    [width - push(right), height - push(bottom)], [push(left), height - push(bottom)],
  ];
  return scrap(corners, kinds, options);
}
