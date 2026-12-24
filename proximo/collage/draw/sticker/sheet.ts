import { boundsOf } from "../geometry";
import type { Point } from "../geometry";
import { seedOf } from "../seed";
import type { Seed } from "../seed";
import { contour, hatched, inkRibbon, shape } from "./pen";
import type { Art, ArtLayer, InkRole, LineFeel, Shape } from "./pen";

type Outline = string | Shape;
const known = (outline: Outline): Shape => (typeof outline === "string" ? shape(outline) : outline);

/** Collects the layers of one drawing. Everything returns the desk, so a drawing reads from the bottom up. */
export interface Desk {
  readonly layers: ArtLayer[];
  /** Colour without a line. */
  flat(ink: InkRole, ...outlines: Outline[]): Desk;
  /** Line round a shape. */
  edge(outline: Outline, feel?: LineFeel): Desk;
  /** Colour and line. */
  body(ink: InkRole, outline: Outline, feel?: LineFeel): Desk;
  /** An open line: `"x,y x,y*"`. */
  line(spec: string, feel?: LineFeel): Desk;
  /** Dots that grow from `low` to `high` on the way from `from` to `to`. */
  shade(outline: Outline, from: Point, to: Point, high?: number, low?: number): Desk;
  /** Quick strokes inside a shape. */
  hatch(outline: Outline, options?: Parameters<typeof hatched>[1]): Desk;
  /** Solid black. */
  black(...outlines: Outline[]): Desk;
  /** Thing with a thickness: the side that shows when the shape stands `dx, dy` above the table. */
  block(ink: InkRole, outline: Outline, dx: number, dy: number, feel?: LineFeel): Desk;
  /** A bent rod or cord. */
  tube(ink: InkRole, spec: string, width: number, feel?: LineFeel): Desk;
  /** Layers of another drawing. */
  put(layers: readonly ArtLayer[]): Desk;
  done(name: string, pivot?: Point): Art;
}

/** Moves every layer: turned about a point by degrees, scaled, shifted. */
export function placed(layers: readonly ArtLayer[], options: { turn?: number; about?: Point; scale?: number; by?: Point; flip?: boolean }): ArtLayer[] {
  const { turn = 0, about = [0, 0], scale = 1, by = [0, 0], flip = false } = options;
  const angle = (turn * Math.PI) / 180;
  const [cos, sin] = [Math.cos(angle) * scale, Math.sin(angle) * scale];
  const move = ([x, y]: Point): Point => {
    const [ox, oy] = [(x - about[0]) * (flip ? -1 : 1), y - about[1]];
    return [about[0] + ox * cos - oy * sin + by[0], about[1] + ox * sin + oy * cos + by[1]];
  };
  return layers.map((layer): ArtLayer => {
    const shapes = layer.shapes.map((points) => (flip ? points.map(move).reverse() : points.map(move)));
    return layer.kind === "shade" ? { ...layer, shapes, from: move(layer.from), to: move(layer.to) } : { ...layer, shapes };
  });
}

export function desk(seed: Seed = 1): Desk {
  const layers: ArtLayer[] = [];
  let count = 0;
  const own = (feel: LineFeel = {}): LineFeel => ({ seed: seedOf(seed, ++count), ...feel });
  const self: Desk = {
    layers,
    flat(ink, ...outlines) { layers.push({ kind: "flat", ink, shapes: outlines.map((outline) => known(outline).line) }); return self; },
    edge(outline, feel) { layers.push({ kind: "line", shapes: contour(known(outline), own(feel)) }); return self; },
    body(ink, outline, feel) { return self.flat(ink, outline).edge(outline, feel); },
    line(spec, feel) { layers.push({ kind: "line", shapes: shape(spec, false).runs.map((run) => inkRibbon(run, own({ weight: 1.7, taper: [0.75, 0.25], body: 0, ...feel }))) }); return self; },
    shade(outline, from, to, high = 0.6, low = 0) { layers.push({ kind: "shade", shapes: [known(outline).line], from, to, low, high }); return self; },
    hatch(outline, options) { layers.push({ kind: "line", shapes: hatched(known(outline), { seed: seedOf(seed, ++count), ...options }) }); return self; },
    black(...outlines) { layers.push({ kind: "line", shapes: outlines.map((outline) => known(outline).line) }); return self; },
    block(ink, outline, dx, dy, feel) {
      const of = known(outline);
      const moved: Shape = { line: of.line.map(([x, y]): Point => [x + dx, y + dy]), runs: of.runs.map((run) => run.map(([x, y]): Point => [x + dx, y + dy])), isClosed: true };
      const count2 = of.line.length;
      const sides = of.line.map((from, i): Point[] => {
        const to = of.line[(i + 1) % count2] as Point;
        const quad: Point[] = [from, to, [to[0] + dx, to[1] + dy], [from[0] + dx, from[1] + dy]];
        // One winding for all of them, so together they make one shape.
        return (to[0] - from[0]) * dy - (to[1] - from[1]) * dx >= 0 ? quad : quad.reverse();
      });
      layers.push({ kind: "flat", ink, shapes: [moved.line, ...sides] });
      self.edge(moved, feel);
      const far = of.runs.map((run) => run[0] as Point);
      layers.push({ kind: "line", shapes: far.map(([x, y]) => inkRibbon([[x, y], [x + dx, y + dy]], own({ body: 0, taper: [0.9, 0.9], shake: 0, ...feel }))) });
      return self;
    },
    tube(ink, spec, width, feel) {
      const { runs } = shape(spec, false);
      const outer = runs.map((run) => inkRibbon(run, own({ ...feel, weight: width + (feel?.weight ?? 2.6), taper: [1, 1], body: 0.04 })));
      const inner = runs.map((run) => inkRibbon(run, own({ ...feel, weight: width - (feel?.weight ?? 2.6), taper: [1, 1], body: -0.06 })));
      layers.push({ kind: "line", shapes: outer }, { kind: "flat", ink, shapes: inner });
      return self;
    },
    put(more) { layers.push(...more); return self; },
    done(name, pivot) {
      // The drawing moves so that it starts at 0,0 with nothing sticking out.
      const box = boundsOf(...layers.flatMap(({ shapes }) => shapes));
      const by: Point = [-box.x, -box.y];
      const at: Point = pivot ?? [box.x + box.width / 2, box.y + box.height / 2];
      return { name, width: box.width, height: box.height, layers: placed(layers, { by }), pivot: [at[0] + by[0], at[1] + by[1]] };
    },
  };
  return self;
}
