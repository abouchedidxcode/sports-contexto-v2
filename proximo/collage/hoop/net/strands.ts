import { BufferAttribute, BufferGeometry, DynamicDrawUsage, Sphere, Vector3 } from "three";
import { RIM } from "../measures";
import { KIND } from "./material";
import { angleOf, HOOKS, knotOf, ringPoint, ROWS } from "./shape";
import type { Bend } from "./swing";

/** Half widths of a rope with its ink lines and of the rope alone, in front and at the back. */
const FRONT = { ink: 0.0232, rope: 0.0112 } as const;
const BACK = { ink: 0.0192, rope: 0.0094 } as const;
const RING = 72;
/** Points between two knots, so that a rope is a curve. */
const FINE = 5;
const ROPE = (ROWS - 1) * FINE + 1;
/** The back of the net is only drawn down to this row. */
const BACK_ROWS = 2.7;
/** How far the cut edge stands off the ropes, row by row down the side. No scissors cut twice the same. */
const EDGE = { left: [0.02, 0.056, 0.074, 0.066, 0.071, 0.065, 0.056], right: [0.02, 0.062, 0.068, 0.073, 0.063, 0.07, 0.054] } as const;
const TIP = [0.01, 0.078, 0.066, 0.08, 0.064, 0.076, 0.014] as const;
const SHADE = { x: 0.014, y: -0.02, wide: 0.075 } as const;
/** Down the left side, along seven loops with six gaps between them, up the right side. */
const HEM = 7 + 13 + 7;

const ease = (low: number, high: number, value: number): number => { const t = Math.min(1, Math.max(0, (value - low) / (high - low))); return t * t * (3 - 2 * t); };

const gap = (knots: Float32Array, a: number, b: number): number =>
  Math.hypot((knots[a] as number) - (knots[b] as number), (knots[a + 1] as number) - (knots[b + 1] as number), (knots[a + 2] as number) - (knots[b + 2] as number)) || 1e-4;
/** The next knot in the same row. */
const beside = (knot: number, right: boolean): number => { const hook = knot % HOOKS; return knot - hook + ((hook + (right ? 1 : HOOKS - 1)) % HOOKS); };

/**
 * Ring, ropes and the cut edge of the net as one mesh, painted from the back to the front: back of the ring, back ropes, cut edge, front ropes, front of
 * the ring. The order is fixed, only the points move, so a pose costs a few thousand multiplications and one draw call.
 */
export class Strands {
  readonly geometry = new BufferGeometry();
  readonly #place: BufferAttribute;
  readonly #way: BufferAttribute;
  readonly #spot = { x: 0, y: 0, z: 0 };
  readonly #flat = { x: 0, z: 0 };
  readonly #ropeFrom = (RING + 1) * 4;
  readonly #hemFrom = (RING + 1) * 4 + HOOKS * 2 * ROPE * 4;
  readonly #edge = new Float32Array(HEM * 5);

  constructor() {
    const total = this.#hemFrom + HEM * 4;
    const moving = (): BufferAttribute => { const attribute = new BufferAttribute(new Float32Array(total * 3), 3); attribute.setUsage(DynamicDrawUsage); return attribute; };
    this.#place = moving();
    this.#way = moving();
    const look = new Float32Array(total * 4);
    const fade = new Float32Array(total).fill(1);
    const set = (vertex: number, side: number, half: number, kind: number, along: number, shown = 1): void => { look.set([side, half, kind, along], vertex * 4); fade[vertex] = shown; };
    const index = this.#paint(set);
    this.geometry.setAttribute("position", this.#place);
    this.geometry.setAttribute("way", this.#way);
    this.geometry.setAttribute("look", new BufferAttribute(look, 4));
    this.geometry.setAttribute("fade", new BufferAttribute(fade, 1));
    this.geometry.setIndex(index);
    this.geometry.boundingSphere = new Sphere(new Vector3(0, -0.4, 0), 1.3);
  }

  /** Everything about the strips that never changes, and the order they are painted in. */
  #paint(set: (vertex: number, side: number, half: number, kind: number, along: number, shown?: number) => void): number[] {
    const layers: Record<"shade" | "ringBack" | "bandBack" | "inkBack" | "ropeBack" | "hem" | "inkFront" | "ropeFront" | "ringFront" | "bandFront", number[]> = {
      shade: [], ringBack: [], bandBack: [], inkBack: [], ropeBack: [], hem: [], inkFront: [], ropeFront: [], ringFront: [], bandFront: [],
    };
    const link = (into: number[], a: number, b: number): void => { into.push(a, a + 1, b, b, a + 1, b + 1); };
    for (let i = 0; i <= RING; i++) {
      const back = i > RING / 2;
      const thin = back ? 0.93 : 1;
      const at = i * 4;
      const along = (i / RING) * Math.PI * 2 * RIM.radius;
      set(at, -1, RIM.half * thin, KIND.ink, along); set(at + 1, 1, RIM.half * thin, KIND.ink, along);
      set(at + 2, -1, RIM.band * thin, KIND.rim, along); set(at + 3, 1, RIM.band * thin, KIND.rim, along);
      if (i === RING) continue;
      const far = i >= RING / 2;
      link(far ? layers.ringBack : layers.ringFront, at, at + 4);
      link(far ? layers.bandBack : layers.bandFront, at + 2, at + 6);
      /* The coat of paint in front runs a little way around both ends, so no seam shows there. */
      if (i === RING / 2 || i === RING - 1) link(layers.bandFront, at + 2, at + 6);
    }
    for (let rope = 0; rope < HOOKS * 2; rope++) for (let i = 0; i < ROPE; i++) {
      const row = i / FINE;
      const turn = angleOf(0, rope % HOOKS) + ((rope < HOOKS ? 1 : -1) * row * Math.PI) / 12;
      const front = ease(-0.25, 0.12, Math.cos(turn));
      const outline = 1 + 0.26 * ease(0.9, 0.99, Math.abs(Math.sin(turn))) * ease(0.4, 1.2, row);
      /* At both corners of the hem the ropes are followed a little way around to the back, until they close to a loop. */
      const reach = row > ROWS - 3.01 ? -0.262 : -0.03;
      const shown = Math.cos(turn) > reach - 0.02 ? 1 : 0.95 - 0.8 * ease(0.9, BACK_ROWS, row);
      const at = this.#ropeFrom + (rope * ROPE + i) * 4;
      const core = BACK.rope + (FRONT.rope - BACK.rope) * front;
      /* Behind both corners, and where the outermost loop is seen from its side, the ink runs out before the rope does. */
      const behind = Math.cos(turn) < -0.03 && row > ROWS - 3.01 ? ease(-0.262, -0.14, Math.cos(turn)) : 1;
      const closing = behind * (row > ROWS - 2 && Math.abs(Math.sin(turn)) > 0.96 ? 1 - ease(ROWS - 1.7, ROWS - 1.05, row) : 1);
      const ink = core + ((BACK.ink + (FRONT.ink - BACK.ink) * front) * outline - core) * closing;
      const along = row < 1 ? row * 0.3 : 0.3 + (row - 1) * 0.1;
      set(at, -1, ink, KIND.ink, along + rope, shown); set(at + 1, 1, ink, KIND.ink, along + rope, shown);
      set(at + 2, -1, core, KIND.rope, along + rope, shown); set(at + 3, 1, core, KIND.rope, along + rope, shown);
      if (i === ROPE - 1) continue;
      const middle = Math.cos(turn + ((rope < HOOKS ? 1 : -1) * Math.PI) / 24 / FINE);
      if (middle > reach) { link(layers.inkFront, at, at + 4); link(layers.ropeFront, at + 2, at + 6); }
      else if (row < BACK_ROWS) { link(layers.inkBack, at, at + 4); link(layers.ropeBack, at + 2, at + 6); }
    }
    for (let i = 0; i < HEM; i++) {
      const at = this.#hemFrom + i * 4;
      const shown = i === 0 || i === HEM - 1 ? 0.2 : 1;
      set(at, -1, 0, KIND.border, i); set(at + 1, 1, 0, KIND.border, i);
      set(at + 2, -1, 0, KIND.shadow, i, shown); set(at + 3, 1, 0, KIND.shadow, i, shown);
      if (i === HEM - 1) continue;
      link(layers.hem, at, at + 4);
      link(layers.shade, at + 2, at + 6);
    }
    return Object.values(layers).flat();
  }

  /** Draw this pose. Knots are measured from the middle of the rim. */
  write(knots: Float32Array, bend: Bend, deep: number): void {
    this.#ring(bend, deep);
    for (let rope = 0; rope < HOOKS * 2; rope++) this.#rope(rope, knots);
    this.#hem(knots);
    this.#place.needsUpdate = true;
    this.#way.needsUpdate = true;
  }

  #put(vertex: number, count: number, x: number, y: number, z: number, wx: number, wy: number, wz: number): void {
    const place = this.#place.array;
    const way = this.#way.array;
    for (let i = vertex * 3, end = (vertex + count) * 3; i < end; i += 3) {
      place[i] = x; place[i + 1] = y; place[i + 2] = z;
      way[i] = wx; way[i + 1] = wy; way[i + 2] = wz;
    }
  }

  #ring(bend: Bend, deep: number): void {
    for (let i = 0; i <= RING; i++) {
      ringPoint(((i + 0.5) % RING) / RING, deep, this.#flat);
      bend(this.#flat.x, 0, this.#flat.z, this.#spot);
      const nextX = this.#spot.x;
      const nextY = this.#spot.y;
      const nextZ = this.#spot.z;
      ringPoint(((i - 0.5 + RING) % RING) / RING, deep, this.#flat);
      bend(this.#flat.x, 0, this.#flat.z, this.#spot);
      const wx = nextX - this.#spot.x;
      const wy = nextY - this.#spot.y;
      const wz = nextZ - this.#spot.z;
      ringPoint(i / RING, deep, this.#flat);
      bend(this.#flat.x, 0, this.#flat.z, this.#spot);
      this.#put(i * 4, 4, this.#spot.x, this.#spot.y, this.#spot.z, wx, wy, wz);
    }
  }

  /** A smooth curve through the knots of one rope. It runs out level at the end, so two ropes close to a loop. */
  #rope(rope: number, knots: Float32Array): void {
    const right = rope < HOOKS;
    const hook = rope % HOOKS;
    const first = this.#ropeFrom + rope * ROPE * 4;
    const place = this.#place.array;
    const run = this.#way.array;
    for (let row = 0; row < ROWS - 1; row++) {
      const b = knotOf(hook, row, right) * 3;
      const c = knotOf(hook, row + 1, right) * 3;
      const a = row === 0 ? b : knotOf(hook, row - 1, right) * 3;
      const last = row === ROWS - 2;
      const d = last ? beside(knotOf(hook, row, right), right) * 3 : knotOf(hook, row + 2, right) * 3;
      const ab = gap(knots, a, b);
      const bc = gap(knots, b, c);
      const cd = gap(knots, c, d);
      for (let step = 0; step < FINE + (last ? 1 : 0); step++) {
        const t = step / FINE;
        const t2 = t * t;
        const t3 = t2 * t;
        const at = (first + (row * FINE + step) * 4) * 3;
        for (let axis = 0; axis < 3; axis++) {
          const pa = knots[a + axis] as number;
          const pb = knots[b + axis] as number;
          const pc = knots[c + axis] as number;
          const pd = knots[d + axis] as number;
          const leave = row === 0 ? pc - pb : (((pb - pa) / ab) * bc + ((pc - pb) / bc) * ab) / (ab + bc) * bc;
          const arrive = (((pc - pb) / bc) * cd + ((pd - pc) / cd) * bc) / (bc + cd) * bc;
          const point = (2 * t3 - 3 * t2 + 1) * pb + (t3 - 2 * t2 + t) * leave + (3 * t2 - 2 * t3) * pc + (t3 - t2) * arrive;
          const way = (6 * t2 - 6 * t) * pb + (3 * t2 - 4 * t + 1) * leave + (6 * t - 6 * t2) * pc + (3 * t2 - 2 * t) * arrive;
          for (let copy = 0; copy < 12; copy += 3) { place[at + copy + axis] = point; run[at + copy + axis] = way; }
        }
      }
    }
  }

  /** The outermost point of a row on one side, between the knot in front and the one behind when none sits exactly there. */
  #side(knots: Float32Array, row: number, right: boolean): void {
    const front = row * HOOKS + (right ? 2 : 8);
    const p = front * 3;
    const q = (row % 2 === 1 ? front : front + 1) * 3;
    this.#spot.x = (((knots[p] as number) + (knots[q] as number)) / 2) * (row % 2 === 1 ? 1 : 1.03);
    this.#spot.y = ((knots[p + 1] as number) + (knots[q + 1] as number)) / 2;
    this.#spot.z = ((knots[p + 2] as number) + (knots[q + 2] as number)) / 2;
  }

  #cut(i: number, x: number, y: number, z: number, outX: number, outY: number): void {
    const at = i * 5;
    this.#edge[at] = x; this.#edge[at + 1] = y; this.#edge[at + 2] = z; this.#edge[at + 3] = outX; this.#edge[at + 4] = outY;
  }

  /** Border of bare paper around the sides and the loops, and its shadow. `out` is where the scissors went. */
  #hem(knots: Float32Array): void {
    for (let row = 0; row < 7; row++) {
      this.#side(knots, row, false);
      this.#cut(row, this.#spot.x + 0.012, this.#spot.y, this.#spot.z, this.#spot.x - (EDGE.left[row] as number), this.#spot.y - 0.01);
      this.#side(knots, row, true);
      this.#cut(HEM - 1 - row, this.#spot.x - 0.012, this.#spot.y, this.#spot.z, this.#spot.x + (EDGE.right[row] as number), this.#spot.y - 0.012);
    }
    for (let i = 0; i < 13; i++) {
      const loop = i % 2 === 0;
      const knot = ((loop ? 7 * HOOKS : 6 * HOOKS) + ((i >> 1) + (loop ? 8 : 9)) % HOOKS) * 3;
      const x = knots[knot] as number;
      const y = knots[knot + 1] as number;
      const z = knots[knot + 2] as number;
      /* Both corners are cut off at an angle. */
      const lean = i < 2 ? (i - 2) * 0.017 : i > 10 ? (i - 10) * 0.016 : 0;
      /* Between two loops the scissors stay close under both of them, wherever the net has been thrown. */
      const left = (7 * HOOKS + ((i >> 1) + 8) % HOOKS) * 3 + 1;
      const right = (7 * HOOKS + ((i >> 1) + 9) % HOOKS) * 3 + 1;
      const under = loop ? y - (TIP[i >> 1] as number) : Math.min(((knots[left] as number) + (knots[right] as number)) / 2 - (i === 1 || i === 11 ? 0.06 : 0.042), y - 0.05);
      this.#cut(7 + i, x, y + 0.02, z, x + lean, under);
    }
    for (let i = 0; i < HEM; i++) {
      const from = i * 5;
      const x = this.#edge[from] as number;
      const y = this.#edge[from + 1] as number;
      const z = this.#edge[from + 2] as number;
      const outX = this.#edge[from + 3] as number;
      const outY = this.#edge[from + 4] as number;
      const at = this.#hemFrom + i * 4;
      const long = Math.hypot(outX - x, outY - y) || 1;
      this.#put(at, 1, x, y, z, 0, 0, 0);
      this.#put(at + 1, 1, outX, outY, z, 0, 0, 0);
      this.#put(at + 2, 1, outX + SHADE.x, outY + SHADE.y, z - 0.03, 0, 0, 0);
      this.#put(at + 3, 1, outX + SHADE.x + ((outX - x) / long) * SHADE.wide, outY + SHADE.y + ((outY - y) / long) * SHADE.wide, z - 0.03, 0, 0, 0);
    }
  }

  dispose(): void { this.geometry.dispose(); }
}
