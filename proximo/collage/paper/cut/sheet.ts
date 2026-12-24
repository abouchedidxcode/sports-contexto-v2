import { BufferAttribute, BufferGeometry, ShapeUtils, Vector2 } from "three";
import type { CutShape, Point } from "../../contract/paper";

/** Which face of the card a vertex belongs to. */
export const FRONT = 0;
export const EDGE = 1;
export const BACK = 2;

export interface SheetSize {
  width: number;
  height: number;
  origin: Point;
  thickness: number;
  /** Rows and columns the sheet can bend in. 0 keeps it as few triangles as possible. */
  flex: number;
}

type Triangle = readonly [Vector2, Vector2, Vector2];

const between = (from: Vector2, to: Vector2, share: number): Vector2 => new Vector2(from.x + (to.x - from.x) * share, from.y + (to.y - from.y) * share);

/** Add points where a ring crosses the bending lines, so edge and face fold in the same places. */
function splitRing(ring: readonly Vector2[], lines: readonly { axis: "x" | "y"; at: number }[]): Vector2[] {
  const result: Vector2[] = [];
  ring.forEach((from, index) => {
    const to = ring[(index + 1) % ring.length] as Vector2;
    const cuts = lines.map(({ axis, at }) => (at - from[axis]) / (to[axis] - from[axis])).filter((share) => share > 1e-6 && share < 1 - 1e-6).sort((a, b) => a - b);
    result.push(from, ...cuts.map((share) => between(from, to, share)));
  });
  return result;
}

/** Cut a convex polygon in two along a line. */
function slice(polygon: readonly Vector2[], axis: "x" | "y", at: number): [Vector2[], Vector2[]] {
  const low: Vector2[] = [];
  const high: Vector2[] = [];
  polygon.forEach((from, index) => {
    const to = polygon[(index + 1) % polygon.length] as Vector2;
    const a = from[axis] - at;
    const b = to[axis] - at;
    if (a <= 1e-9) low.push(from);
    if (a >= -1e-9) high.push(from);
    if ((a < -1e-9 && b > 1e-9) || (a > 1e-9 && b < -1e-9)) { const cut = between(from, to, a / (a - b)); low.push(cut); high.push(cut); }
  });
  return [low.length > 2 ? low : [], high.length > 2 ? high : []];
}

function splitTriangles(triangles: readonly Triangle[], lines: readonly { axis: "x" | "y"; at: number }[]): Triangle[] {
  let polygons: Vector2[][] = triangles.map((triangle) => [...triangle]);
  for (const { axis, at } of lines) polygons = polygons.flatMap((polygon) => slice(polygon, axis, at).filter((part) => part.length > 2));
  return polygons.flatMap((polygon) => polygon.slice(1, -1).map((middle, index): Triangle => [polygon[0] as Vector2, middle, polygon[index + 2] as Vector2]));
}

const wind = (ring: Vector2[], clockwise: boolean): Vector2[] => (ShapeUtils.isClockWise(ring) === clockwise ? ring : ring.reverse());

/** A cut-out with a front, a back and a visible edge, in one geometry and one draw call. The front looks along +z. */
export function sheetGeometry(shape: CutShape, size: SheetSize): BufferGeometry {
  const { width, height, origin, thickness, flex } = size;
  const place = (point: Point): Vector2 => new Vector2((point[0] - origin[0]) * width, (origin[1] - point[1]) * height);
  const rows = Math.max(0, Math.round(flex));
  const columns = rows ? Math.max(2, Math.round(rows * Math.min(1, width / height))) : 0;
  const lines = [
    ...Array.from({ length: Math.max(0, rows - 1) }, (_, i) => ({ axis: "y" as const, at: (origin[1] - (i + 1) / rows) * height })),
    ...Array.from({ length: Math.max(0, columns - 1) }, (_, i) => ({ axis: "x" as const, at: ((i + 1) / columns - origin[0]) * width })),
  ];
  const outer = splitRing(wind(shape.outline.map(place), false), lines);
  const holes = (shape.holes ?? []).map((hole) => splitRing(wind(hole.map(place), true), lines));
  const all = [outer, ...holes].flat();
  const faces = ShapeUtils.triangulateShape(outer, holes).map((face): Triangle => [all[face[0] as number] as Vector2, all[face[1] as number] as Vector2, all[face[2] as number] as Vector2]);
  const triangles = splitTriangles(faces, lines);

  const position: number[] = [];
  const normal: number[] = [];
  const uv: number[] = [];
  const part: number[] = [];
  const push = (point: Vector2, z: number, nx: number, ny: number, nz: number, side: number): void => {
    position.push(point.x, point.y, z);
    normal.push(nx, ny, nz);
    uv.push(point.x / width + origin[0], 1 - origin[1] + point.y / height);
    part.push(side);
  };
  const half = thickness / 2;
  for (const [a, b, c] of triangles) { push(a, half, 0, 0, 1, FRONT); push(b, half, 0, 0, 1, FRONT); push(c, half, 0, 0, 1, FRONT); }
  for (const [a, b, c] of triangles) { push(a, -half, 0, 0, -1, BACK); push(c, -half, 0, 0, -1, BACK); push(b, -half, 0, 0, -1, BACK); }
  if (thickness > 0) {
    for (const ring of [outer, ...holes]) ring.forEach((from, index) => {
      const to = ring[(index + 1) % ring.length] as Vector2;
      const length = Math.hypot(to.x - from.x, to.y - from.y) || 1;
      const nx = (to.y - from.y) / length;
      const ny = -(to.x - from.x) / length;
      push(from, half, nx, ny, 0, EDGE); push(from, -half, nx, ny, 0, EDGE); push(to, -half, nx, ny, 0, EDGE);
      push(from, half, nx, ny, 0, EDGE); push(to, -half, nx, ny, 0, EDGE); push(to, half, nx, ny, 0, EDGE);
    });
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new BufferAttribute(new Float32Array(position), 3));
  geometry.setAttribute("normal", new BufferAttribute(new Float32Array(normal), 3));
  geometry.setAttribute("uv", new BufferAttribute(new Float32Array(uv), 2));
  geometry.setAttribute("part", new BufferAttribute(new Float32Array(part), 1));
  geometry.computeBoundingSphere();
  // A bent sheet leaves its flat outline, so give the culling sphere some air.
  if (geometry.boundingSphere) geometry.boundingSphere.radius *= 1.15;
  return geometry;
}
