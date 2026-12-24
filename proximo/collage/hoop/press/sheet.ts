import { BufferAttribute, BufferGeometry, ShapeUtils, Vector2 } from "three";
import type { CutShape, Point } from "../../contract/paper";
import { uvOf, type Field } from "./plates";

/** One printed area: its outline as drawn (y up), how far in front it lies, and where its picture is on the sheet. */
export interface PrintedArea {
  outline: readonly Point[];
  z: number;
  field: Field;
  /** From the height in the drawing to the height in the group. */
  raise?: ((y: number) => number) | undefined;
  /** Size of the print dots against those of the rest, for something small. */
  dots?: number | undefined;
}

/** Moves an outline inwards, or outwards with a negative distance. Works for the plain shapes scissors make. */
export function inset(points: readonly Point[], distance: number): Point[] {
  const turn = Math.sign(points.reduce((sum, [x, y], i) => { const [nx, ny] = points[(i + 1) % points.length] as Point; return sum + x * ny - nx * y; }, 0)) || 1;
  return points.map(([x, y], i) => {
    const [px, py] = points[(i + points.length - 1) % points.length] as Point;
    const [nx, ny] = points[(i + 1) % points.length] as Point;
    const [al, bl] = [Math.hypot(x - px, y - py) || 1, Math.hypot(nx - x, ny - y) || 1];
    const [ax, ay, bx, by] = [(-(y - py) / al) * turn, ((x - px) / al) * turn, (-(ny - y) / bl) * turn, ((nx - x) / bl) * turn];
    const miter = distance / Math.max(0.35, 1 + ax * bx + ay * by);
    return [x + (ax + bx) * miter, y + (ay + by) * miter] as const;
  });
}

/** The printed faces of a part, one mesh however many layers it has. */
export function printedSheet(areas: readonly PrintedArea[]): BufferGeometry {
  const [position, normal, uv, screen, index]: number[][] = [[], [], [], [], []];
  for (const { outline, z, field, raise, dots = 1 } of areas) {
    const first = (position as number[]).length / 3;
    for (const [x, y] of outline) { position?.push(x, raise ? raise(y) : y, z); normal?.push(0, 0, 1); uv?.push(...uvOf(field, x, y)); screen?.push(dots); }
    const corners = ShapeUtils.triangulateShape(outline.map(([x, y]) => new Vector2(x, y)), []);
    for (const corner of corners) index?.push(...corner.map((at) => first + at));
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new BufferAttribute(new Float32Array(position as number[]), 3));
  geometry.setAttribute("normal", new BufferAttribute(new Float32Array(normal as number[]), 3));
  geometry.setAttribute("uv", new BufferAttribute(new Float32Array(uv as number[]), 2));
  geometry.setAttribute("screen", new BufferAttribute(new Float32Array(screen as number[]), 1));
  geometry.setIndex(index as number[]);
  return geometry;
}

export interface Cutting { shape: CutShape; height: number; origin: Point }

/** The same outline as the paper kit wants it, placed so that the piece needs no position of its own in x and y. */
export function cuttingOf(points: readonly Point[]): Cutting {
  const [xs, ys] = [points.map(([x]) => x), points.map(([, y]) => y)];
  const [left, right, low, high] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
  const [width, height] = [right - left, high - low];
  return { shape: { aspect: width / height, outline: points.map(([x, y]) => [(x - left) / width, (high - y) / height] as const) }, height, origin: [-left / width, high / height] };
}
