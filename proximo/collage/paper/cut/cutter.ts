import { Earcut } from "three/src/extras/Earcut.js";
import type { CutShape, Point } from "../../contract/paper";
import { layRing, ringAt } from "./ring";
import type { Ring, Side } from "./ring";
import { splitAlong, TriangleList } from "./split";

/** Which face of the card a vertex belongs to. The shader reads these. */
export const FRONT = 0;
export const EDGE = 1;
export const BACK = 2;
export const LIP = 3;
export const LIP_BACK = 4;

export interface CutSize {
  width: number;
  height: number;
  origin: Point;
  thickness: number;
  /** Rows and columns the sheet can bend in. 0 keeps it as few triangles as possible. */
  flex: number;
  /** Width of the slope that scissors press into the edge. */
  bevel: number;
  /** Which sides of the outline are ripped, by the index of their first point, and how wide the pale fibre is. */
  torn?: (index: number) => boolean;
  fibre?: number;
  /** How far a torn lip stands up from the sheet. */
  lift?: number;
}

/** A finished cut, three vertices to a triangle. The arrays belong to the cutter and are overwritten by the next cut. */
export interface Cut {
  position: Float32Array;
  normal: Float32Array;
  uv: Float32Array;
  /** Face and distance from the tear line, in world units, positive on the paper. */
  rim: Float32Array;
  count: number;
  /** Vertices of the front come first, enough for a shadow. */
  front: number;
  /** The clean outer line in straight bits, `LINE` numbers each: both ends, then the way out of the paper at both ends. */
  line: Float32Array;
  lines: number;
}
export const LINE = 8;

/** How far the loose fibres reach over a tear and how deep the torn zone goes, as a share of the fibre width. */
const REACH = 0.75;
const DEPTH = 2.1;
const TILT = 0.5;

let list = new TriangleList();
let spare = new TriangleList();
const out: Cut = { position: new Float32Array(0), normal: new Float32Array(0), uv: new Float32Array(0), rim: new Float32Array(0), count: 0, front: 0, line: new Float32Array(0), lines: 0 };
const rings: Ring[] = [];
const flat: number[] = [];
const starts: number[] = [];

function room(vertices: number): void {
  if (out.position.length >= vertices * 3) return;
  const size = Math.ceil(vertices * 1.4);
  out.position = new Float32Array(size * 3);
  out.normal = new Float32Array(size * 3);
  out.uv = new Float32Array(size * 2);
  out.rim = new Float32Array(size * 2);
}

/** Where a cut side meets a ripped one, this much of it belongs to the rip: from which share of the side to which is clean. */
function clean(ring: Ring, i: number, fibre: number): readonly [number, number] {
  const j = (i + 1) % ring.count;
  const zone = Math.min(0.5, (fibre * (REACH + DEPTH)) / (Math.hypot((ring.outX[j] as number) - (ring.outX[i] as number), (ring.outY[j] as number) - (ring.outY[i] as number)) || 1));
  return [ring.torn[(i + ring.count - 1) % ring.count] ? zone : 0, ring.torn[j] ? 1 - zone : 1];
}

/** The flat face inside the slope, then the slope or the torn lip around it. */
function face(fibre: number, lift: number): void {
  list.clear();
  flat.length = 0;
  starts.length = 0;
  for (const ring of rings) {
    if (flat.length) starts.push(flat.length / 2);
    for (let i = 0; i < ring.count; i++) flat.push(ring.inX[i] as number, ring.inY[i] as number);
  }
  const corners = Earcut.triangulate(flat, starts);
  list.room((corners.length + rings.reduce((sum, ring) => sum + ring.count * 12, 0)) * 7);
  const inside = fibre * DEPTH;
  for (const index of corners) list.vertex(flat[index * 2] as number, flat[index * 2 + 1] as number, 0, 0, inside, FRONT, 0);
  for (const ring of rings) {
    for (let i = 0; i < ring.count; i++) {
      const j = (i + 1) % ring.count;
      const torn = ring.torn[i] === 1;
      const lean = torn ? -0.22 : TILT;
      const [tiltX, tiltY] = [(ring.normalX[i] as number) * lean, (ring.normalY[i] as number) * lean];
      const [start, end] = torn ? [0, 1] : clean(ring, i, fibre);
      const outer = (share: number, kind: number, reach: number): void => list.vertex((ring.outX[i] as number) + ((ring.outX[j] as number) - (ring.outX[i] as number)) * share, (ring.outY[i] as number) + ((ring.outY[j] as number) - (ring.outY[i] as number)) * share, tiltX, tiltY, reach, kind, reach < 0 ? lift : 0);
      const inner = (k: number, kind: number): void => list.vertex(ring.inX[k] as number, ring.inY[k] as number, 0, 0, inside, kind, 0);
      const [kind, reach] = torn ? [LIP, -fibre * REACH] : [FRONT, inside];
      if (start > 0) { outer(0, LIP, -fibre * REACH); outer(start, LIP, inside); inner(i, LIP); }
      if (end < 1) { outer(end, LIP, inside); outer(1, LIP, -fibre * REACH); inner(j, LIP); }
      outer(start, kind, reach); outer(end, kind, reach); inner(j, kind);
      outer(start, kind, reach); inner(j, kind); inner(i, kind);
    }
  }
}

/** Cut a sheet along a shape. The front looks along +z, the origin of the picture lies at zero. */
export function cutSheet(shape: CutShape, size: CutSize): Cut {
  const { width, height, origin, thickness, bevel } = size;
  const fibre = size.fibre ?? 0;
  const lift = size.lift ?? 0;
  const plain: Side = { out: 0, into: bevel, torn: false };
  const ripped: Side = { out: fibre * REACH, into: fibre * DEPTH, torn: true };
  rings.length = 0;
  const outline = ringAt(0, shape.outline.length);
  layRing(outline, shape.outline, width, height, origin, false, (index) => (size.torn?.(index) ? ripped : plain));
  rings.push(outline);
  (shape.holes ?? []).forEach((hole, index) => { const ring = ringAt(index + 1, hole.length); layRing(ring, hole, width, height, origin, true, () => plain); rings.push(ring); });
  face(fibre, lift);

  const rows = Math.max(0, Math.round(size.flex));
  const columns = rows ? Math.max(2, Math.round(rows * Math.min(1.5, width / height))) : 0;
  const fold = (wayX: number, wayY: number, line: number): void => { splitAlong(list, spare, wayX, wayY, line); [list, spare] = [spare, list]; };
  for (let i = 1; i < rows; i++) fold(0, 1, (origin[1] - i / rows) * height);
  for (let i = 1; i < columns; i++) fold(1, 0, (i / columns - origin[0]) * width);

  const half = thickness / 2;
  const faces = list.size / 7;
  let walls = 0;
  if (thickness > 0) for (const ring of rings) walls += ring.count * 6 * (1 + (rows ? rows + columns : 0));
  room(faces * 2 + walls);
  let count = 0;
  const { data } = list;
  const push = (x: number, y: number, z: number, nx: number, ny: number, nz: number, kind: number, depth: number): void => {
    const [p, t] = [count * 3, count * 2];
    out.position[p] = x; out.position[p + 1] = y; out.position[p + 2] = z;
    out.normal[p] = nx; out.normal[p + 1] = ny; out.normal[p + 2] = nz;
    out.uv[t] = x / width + origin[0]; out.uv[t + 1] = 1 - origin[1] + y / height;
    out.rim[t] = kind; out.rim[t + 1] = depth;
    count++;
  };
  const lay = (at: number, up: 1 | -1): void => {
    const [tiltX, tiltY, kind] = [data[at + 2] as number, data[at + 3] as number, data[at + 5] as number];
    /* Torn paper runs thin towards its lip and stands up a little. */
    const rise = data[at + 6] as number;
    push(data[at] as number, data[at + 1] as number, half * up * (lift > 0 ? 1 - (0.85 * rise) / lift : 1) + rise, tiltX, tiltY, up * Math.sqrt(1 - tiltX * tiltX - tiltY * tiltY), up > 0 ? kind : kind === LIP ? LIP_BACK : BACK, data[at + 4] as number);
  };
  for (let at = 0; at < list.size; at += 7) lay(at, 1);
  out.front = count;
  if (thickness > 0) {
    for (let at = 0; at < list.size; at += 21) { lay(at, -1); lay(at + 14, -1); lay(at + 7, -1); }
    for (const ring of rings) wall(ring, half, rows, columns, size, push);
  }
  out.count = count;
  trace(rows, columns, size);
  return out;
}

const cuts: number[] = [];
/** Where a clean side starts, folds and ends, as shares of its length. */
function stations(ring: Ring, i: number, rows: number, columns: number, size: CutSize): readonly number[] {
  const { width, height, origin } = size;
  const j = (i + 1) % ring.count;
  const [ax, ay, bx, by] = [ring.outX[i] as number, ring.outY[i] as number, ring.outX[j] as number, ring.outY[j] as number];
  const [start, end] = clean(ring, i, size.fibre ?? 0);
  cuts.length = 0;
  cuts.push(start, end);
  for (let k = 1; k < rows; k++) { const share = ((origin[1] - k / rows) * height - ay) / (by - ay); if (share > start + 1e-4 && share < end - 1e-4) cuts.push(share); }
  for (let k = 1; k < columns; k++) { const share = ((k / columns - origin[0]) * width - ax) / (bx - ax); if (share > start + 1e-4 && share < end - 1e-4) cuts.push(share); }
  if (cuts.length > 2) cuts.sort((a, b) => a - b);
  return cuts;
}

/** The way out of the paper at a corner. Long enough that both of its sides move out by one. */
function wayOut(ring: Ring, before: number, after: number): readonly [number, number] {
  const [ax, ay, bx, by] = [ring.normalX[before] as number, ring.normalY[before] as number, ring.normalX[after] as number, ring.normalY[after] as number];
  const long = Math.hypot(ax + bx, ay + by) || 1;
  const reach = 1 / Math.max(((ax + bx) * bx + (ay + by) * by) / long, 0.6);
  return [((ax + bx) / long) * reach, ((ay + by) / long) * reach];
}

/** The outer line of every clean side, for the soft line that is drawn around it. */
function trace(rows: number, columns: number, size: CutSize): void {
  out.lines = 0;
  for (const ring of rings) {
    for (let i = 0; i < ring.count; i++) {
      if (ring.torn[i]) continue;
      const [before, next] = [(i + ring.count - 1) % ring.count, (i + 1) % ring.count];
      const own = [ring.normalX[i] as number, ring.normalY[i] as number] as const;
      const [from, to] = [ring.torn[before] ? own : wayOut(ring, before, i), ring.torn[next] ? own : wayOut(ring, next, i)];
      const [ax, ay] = [ring.outX[i] as number, ring.outY[i] as number];
      const [dx, dy] = [(ring.outX[next] as number) - ax, (ring.outY[next] as number) - ay];
      const shares = stations(ring, i, rows, columns, size);
      if (out.line.length < (out.lines + shares.length) * LINE) { const longer = new Float32Array((out.lines + shares.length) * LINE * 2); longer.set(out.line); out.line = longer; }
      for (let k = 0; k + 1 < shares.length; k++) {
        const [s, e] = [shares[k] as number, shares[k + 1] as number];
        const [first, last] = [k === 0 ? from : own, k + 2 === shares.length ? to : own];
        out.line.set([ax + dx * s, ay + dy * s, ax + dx * e, ay + dy * e, first[0], first[1], last[0], last[1]], out.lines * LINE);
        out.lines++;
      }
    }
  }
}

/** The cut edge of the card, broken where the sheet folds. */
function wall(ring: Ring, half: number, rows: number, columns: number, size: CutSize, push: (x: number, y: number, z: number, nx: number, ny: number, nz: number, kind: number, depth: number) => void): void {
  for (let i = 0; i < ring.count; i++) {
    if (ring.torn[i]) continue;
    const j = (i + 1) % ring.count;
    const [ax, ay, bx, by] = [ring.outX[i] as number, ring.outY[i] as number, ring.outX[j] as number, ring.outY[j] as number];
    const [nx, ny] = [ring.normalX[i] as number, ring.normalY[i] as number];
    const shares = stations(ring, i, rows, columns, size);
    for (let k = 0; k + 1 < shares.length; k++) {
      const [s, e] = [shares[k] as number, shares[k + 1] as number];
      const [px, py, qx, qy] = [ax + (bx - ax) * s, ay + (by - ay) * s, ax + (bx - ax) * e, ay + (by - ay) * e];
      push(px, py, half, nx, ny, 0, EDGE, 1); push(px, py, -half, nx, ny, 0, EDGE, 0); push(qx, qy, -half, nx, ny, 0, EDGE, 0);
      push(px, py, half, nx, ny, 0, EDGE, 1); push(qx, qy, -half, nx, ny, 0, EDGE, 0); push(qx, qy, half, nx, ny, 0, EDGE, 1);
    }
  }
}
