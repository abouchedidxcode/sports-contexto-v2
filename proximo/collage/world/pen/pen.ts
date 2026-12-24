import { BufferGeometry, Float32BufferAttribute, ShapeUtils, Vector2 } from "three";
import type { Point } from "../../contract";
import { SPINE_Z } from "../layout";
import { rgb } from "../print/colour";

/**
 * Draws flat shapes on a page: cover, stickers, marks on the floor, small things that stand up. x runs to the right, y toward the viewer, as on
 * the floor of the court. Everything ends in one mesh that bends with its page, painted in the order it was drawn.
 */
export const STUFF = { paper: 0, black: 1, shadow: 2, tape: 3, news: 4, kraft: 5, tracing: 6, chalk: 7, ink: 8 } as const;
export type Stuff = keyof typeof STUFF;

/**
 * How a shape moves by itself. fold: a paper chain, `share` of the way over one link, creased in the middle. flap: loose paper, 0 where it is
 * glued. hop: jumps toward the hoop side of the page. chain: rides on a paper chain without a crease, like the tape between two links.
 */
export type Ride = readonly [kind: "still" | "fold" | "flap" | "hop" | "chain", share: number, size: number, phase: number];
const RIDES = { still: 0, fold: 1, flap: 2, hop: 3, chain: 4 } as const;

/** An edge that was ripped. `far` is the distance inside the rip line, `along` the way along it. */
export interface Rip { far(x: number, y: number): number; along(x: number, y: number): number; width: number; /** Another number, another rip. */ row: number }

export interface Look {
  ink?: string;
  stuff?: Stuff;
  /** Black print dots over it, 0 to 1, the same everywhere or by place. A shadow is nothing but dots. */
  shade?: number | ((x: number, y: number) => number);
  /** Height above the page. */
  lift?: number;
  rip?: Rip;
  ride?: (x: number, y: number) => Ride;
}

interface Place { x: number; y: number; turn: number; size: number }
interface Corner { x: number; y: number; ownX: number; ownY: number }

/** Shapes are cut at the same rows as the pages, so they roll with them. */
const ROW = 0.7;
const STRIDE = { position: 3, paint: 4, stuff: 4, ride: 4 } as const;

const between = (from: Corner, to: Corner, share: number): Corner => ({
  x: from.x + (to.x - from.x) * share, y: from.y + (to.y - from.y) * share, ownX: from.ownX + (to.ownX - from.ownX) * share, ownY: from.ownY + (to.ownY - from.ownY) * share,
});

export interface Box { left: number; right: number; top: number; bottom: number }

/** What is left of a convex shape inside a box. */
export function boxed(points: readonly Point[], { left, right, top, bottom }: Box): Point[] {
  const start = points.map(([x, y]): Corner => ({ x, y, ownX: x, ownY: y }));
  const tall = cut(cut(start, ({ y }) => y - top), ({ y }) => bottom - y);
  return cut(cut(tall, ({ x }) => x - left), ({ x }) => right - x).map(({ x, y }): Point => [x, y]);
}

/** The part of a convex shape that lies on the good side of a straight cut. */
function cut(shape: readonly Corner[], inside: (corner: Corner) => number): Corner[] {
  const kept: Corner[] = [];
  shape.forEach((corner, i) => {
    const next = shape[(i + 1) % shape.length] as Corner;
    const [here, there] = [inside(corner), inside(next)];
    if (here >= 0) kept.push(corner);
    if (here * there < 0) kept.push(between(corner, next, here / (here - there)));
  });
  return kept;
}

export class Pen {
  readonly #data = { position: [] as number[], paint: [] as number[], stuff: [] as number[], ride: [] as number[] };
  #place: Place = { x: 0, y: 0, turn: 0, size: 1 };
  /** Added to the height of everything drawn from now on. */
  lift = 0;
  /** Off for things that stand up and never bend. */
  bends = true;

  get corners(): number { return this.#data.position.length / 3; }

  /** Draw in a corner of its own: moved, turned (radians, clockwise on the page) and scaled. */
  within(x: number, y: number, turn: number, size: number, draw: () => void): void {
    const outer = this.#place;
    const [cos, sin] = [Math.cos(outer.turn), Math.sin(outer.turn)];
    this.#place = { x: outer.x + (x * cos - y * sin) * outer.size, y: outer.y + (x * sin + y * cos) * outer.size, turn: outer.turn + turn, size: outer.size * size };
    draw();
    this.#place = outer;
  }

  #corner([x, y]: Point): Corner {
    const { x: atX, y: atY, turn, size } = this.#place;
    const [cos, sin] = [Math.cos(turn) * size, Math.sin(turn) * size];
    return { x: atX + x * cos - y * sin, y: atY + x * sin + y * cos, ownX: x, ownY: y };
  }

  #put(corner: Corner, look: Look, tint: readonly [number, number, number], side: number): void {
    const { position, paint, stuff, ride } = this.#data;
    position.push(corner.x, this.lift + (look.lift ?? 0), corner.y);
    paint.push(...tint, typeof look.shade === "function" ? look.shade(corner.ownX, corner.ownY) : look.shade ?? 0);
    const { rip } = look;
    stuff.push(STUFF[look.stuff ?? "paper"], rip ? rip.far(corner.ownX, corner.ownY) * this.#place.size : 9, rip ? rip.along(corner.ownX, corner.ownY) * this.#place.size : corner.ownX, rip ? rip.row + rip.width : 0);
    const [kind, share, size, phase] = look.ride?.(corner.ownX, corner.ownY) ?? ["still", 0, 0, 0];
    /* Both sides of a crease know which one they are, so the light breaks there and does not run round it. */
    ride.push(RIDES[kind], kind === "fold" ? (side < 0 ? Math.min(share, 0.4999) : Math.max(share, 0.5001)) : share, size, phase);
  }

  #triangle(corners: readonly Corner[], look: Look, tint: readonly [number, number, number], side = 0): void {
    if (look.ride && side === 0) {
      for (const half of [-1, 1]) { const part = cut(corners, ({ ownX }) => ownX * half); if (part.length > 2) this.#triangle(part, look, tint, half); }
      return;
    }
    const fan = (shape: readonly Corner[]): void => {
      for (let i = 2; i < shape.length; i++) for (const corner of [shape[0], shape[i - 1], shape[i]]) this.#put(corner as Corner, look, tint, side);
    };
    const rows = corners.map(({ y }) => (y - SPINE_Z) / ROW);
    const [first, last] = [Math.floor(Math.min(...rows)), Math.ceil(Math.max(...rows)) - 1];
    if (!this.bends || first >= last) { fan(corners); return; }
    for (let row = first; row <= last; row++) {
      const part = cut(cut(corners, ({ y }) => y - SPINE_Z - row * ROW), ({ y }) => SPINE_Z + (row + 1) * ROW - y);
      if (part.length > 2) fan(part);
    }
  }

  /** A filled shape, straight from corner to corner. */
  fill(points: readonly Point[], look: Look, holes: readonly (readonly Point[])[] = []): this {
    const all = [points, ...holes].flat();
    const tint = rgb(look.ink ?? "#ffffff");
    const corners = all.map((point) => this.#corner(point));
    const flat = (line: readonly Point[]): Vector2[] => line.map(([x, y]) => new Vector2(x, y));
    for (const [a = 0, b = 0, c = 0] of ShapeUtils.triangulateShape(flat(points), holes.map(flat))) this.#triangle([corners[a], corners[c], corners[b]] as Corner[], look, tint);
    return this;
  }

  /** What one of the strokes from the drawing kit looks like when it is finished. */
  stroke(drawing: { readonly outlines: readonly (readonly Point[])[] }, look: Look): this {
    for (const outline of drawing.outlines) if (outline.length > 2 && ShapeUtils.area(outline.map(([x, y]) => new Vector2(x, y))) !== 0) this.fill(outline, look);
    return this;
  }

  /** A line of even width with round corners. */
  line(points: readonly Point[], width: number, look: Look, closed = false, round = 7): this {
    const half = width / 2;
    const count = points.length;
    for (let i = 0; i < (closed ? count : count - 1); i++) {
      const [from, to] = [points[i] as Point, points[(i + 1) % count] as Point];
      const long = Math.hypot(to[0] - from[0], to[1] - from[1]);
      if (long < 1e-6) continue;
      const [sideX, sideY] = [(-(to[1] - from[1]) / long) * half, ((to[0] - from[0]) / long) * half];
      this.fill([[from[0] + sideX, from[1] + sideY], [to[0] + sideX, to[1] + sideY], [to[0] - sideX, to[1] - sideY], [from[0] - sideX, from[1] - sideY]], look);
    }
    for (let i = closed ? 0 : 1; i < (closed ? count : count - 1); i++) this.disc(points[i] as Point, half, look, round);
    return this;
  }

  disc([x, y]: Point, radius: number, look: Look, sides = 20, from = 0, to = Math.PI * 2): this {
    const whole = to - from >= Math.PI * 2 - 1e-6;
    const rim = Array.from({ length: whole ? sides : sides + 1 }, (_, i): Point => { const angle = from + ((to - from) * i) / sides; return [x + Math.cos(angle) * radius, y + Math.sin(angle) * radius]; });
    return this.fill(whole ? rim : [...rim, [x, y]], look);
  }

  /** A sheet with one ripped side: everything within the box on the far side of the line through `from` and `to`, seen in reading direction. */
  sheet(box: Box, from: Point, to: Point, look: Look & { width?: number; row?: number }): this {
    const long = Math.hypot(to[0] - from[0], to[1] - from[1]);
    const [alongX, alongY] = [(to[0] - from[0]) / long, (to[1] - from[1]) / long];
    const rip: Rip = {
      far: (x, y) => (x - from[0]) * -alongY + (y - from[1]) * alongX, along: (x, y) => (x - from[0]) * alongX + (y - from[1]) * alongY,
      width: look.width ?? 0.2, row: look.row ?? 1,
    };
    const shadow: Look = { stuff: "shadow", shade: 0.36, lift: look.lift ?? 0 };
    this.fill([[box.left, box.top], [box.right, box.top], [box.right, box.bottom], [box.left, box.bottom]], { ...shadow, rip: { ...rip, far: (x, y) => rip.far(x, y) + 0.17, width: 0.03 } });
    return this.fill([[box.left, box.top], [box.right, box.top], [box.right, box.bottom], [box.left, box.bottom]], { ...look, rip });
  }

  finish(): BufferGeometry {
    const geometry = new BufferGeometry();
    for (const name of ["position", "paint", "stuff", "ride"] as const) geometry.setAttribute(name, new Float32BufferAttribute(this.#data[name], STRIDE[name]));
    return geometry;
  }
}
