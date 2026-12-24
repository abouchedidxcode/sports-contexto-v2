import { Object3D, Scene, Vector3, Vector4 } from "three";
import type { InstancedBufferGeometry, Mesh } from "three";
import { describe, expect, it } from "vitest";
import type { CutShape, Point } from "@/collage/contract/paper";
import { cutSheet, FRONT, LINE, LIP } from "@/collage/paper/cut/cutter";
import type { Cut, CutSize } from "@/collage/paper/cut/cutter";
import { RECTANGLE, rippedSheet, snipped, tapeShape } from "@/collage/paper/cut/outline";
import { Sheet } from "@/collage/paper/cut/store";
import type { Halo } from "@/collage/paper/light/halo";
import { Hem } from "@/collage/paper/light/hem";
import type { HemPiece } from "@/collage/paper/light/hem";

const STAR: CutShape = { aspect: 0.8, outline: [[0.5, 0], [0.62, 0.36], [1, 0.4], [0.7, 0.62], [0.8, 1], [0.5, 0.78], [0.2, 1], [0.3, 0.62], [0, 0.4], [0.38, 0.36]] };
const FRAME: CutShape = { aspect: 1, outline: RECTANGLE, holes: [[[0.3, 0.3], [0.7, 0.3], [0.7, 0.7], [0.3, 0.7]]] };
const size = (extra: Partial<CutSize> = {}): CutSize => ({ width: 1, height: 1, origin: [0.5, 1], thickness: 0.045, flex: 0, bevel: 0.022, ...extra });

const areaOf = (points: readonly Point[]): number => Math.abs(points.reduce((sum, [x, y], i) => { const [nextX, nextY] = points[(i + 1) % points.length] as Point; return sum + x * nextY - nextX * y; }, 0)) / 2;
/** Area of the front faces as seen from straight ahead. Upside-down triangles count against it. */
function seenArea(cut: Cut): number {
  let sum = 0;
  for (let at = 0; at < cut.front; at += 3) {
    const [ax, ay, bx, by, cx, cy] = [0, 1, 3, 4, 6, 7].map((i) => cut.position[at * 3 + i] as number) as [number, number, number, number, number, number];
    sum += ((bx - ax) * (cy - ay) - (cx - ax) * (by - ay)) / 2;
  }
  return sum;
}

describe("cutting paper", () => {
  it("covers exactly the shape that was drawn, seen from the front", () => {
    expect(seenArea(cutSheet(STAR, size({ width: 0.8 })))).toBeCloseTo(areaOf(STAR.outline) * 0.8, 4);
    expect(seenArea(cutSheet(FRAME, size()))).toBeCloseTo(1 - 0.16, 4);
  });

  it("keeps the shape when the sheet gets rows and columns to bend in", () => {
    const flat = seenArea(cutSheet(STAR, size({ width: 0.8 })));
    const flexible = cutSheet(STAR, size({ width: 0.8, flex: 6 }));
    expect(seenArea(flexible)).toBeCloseTo(flat, 4);
    expect(flexible.count).toBeLessThan(6000);
  });

  it("lays the picture straight on the paper", () => {
    const cut = cutSheet(STAR, size({ width: 0.8, height: 1, origin: [0.5, 1] }));
    for (let i = 0; i < cut.count; i++) {
      expect(cut.uv[i * 2]).toBeCloseTo((cut.position[i * 3] as number) / 0.8 + 0.5, 4);
      expect(cut.uv[i * 2 + 1]).toBeCloseTo(cut.position[i * 3 + 1] as number, 4);
    }
  });

  it("gives every ripped side its fibre and leaves no coloured point where it meets a cut side", () => {
    const { outline, torn } = rippedSheet(2, 1, ["left"], 0.06, 5);
    const fibre = 0.05;
    const cut = cutSheet({ aspect: 2, outline }, size({ width: 2, thickness: 0.014, bevel: 0.007, fibre, lift: 0.02, torn: (index) => torn[index] === true }));
    let fringe = 0;
    for (let i = 0; i < cut.front; i++) {
      const [face, far] = [cut.rim[i * 2] as number, cut.rim[i * 2 + 1] as number];
      if (far < 0) { fringe++; expect(face).toBe(LIP); }
      /* Nothing printed reaches out over the line of the rip. */
      if (face === FRONT) expect(cut.position[i * 3]).toBeGreaterThan(-1 - 1e-6);
    }
    expect(fringe).toBeGreaterThan(8);
  });

  it("makes the same sheet from the same seed and another one from another seed", () => {
    const sides = ["top", "right", "bottom", "left"] as const;
    expect(rippedSheet(1, 1, sides, 0.05, 9)).toEqual(rippedSheet(1, 1, sides, 0.05, 9));
    expect(rippedSheet(1, 1, sides, 0.05, 9)).not.toEqual(rippedSheet(1, 1, sides, 0.05, 10));
    expect(snipped(0.07, 3)).toEqual(snipped(0.07, 3));
  });

  it("keeps tape and snipped letters inside their picture", () => {
    for (let seed = 1; seed < 40; seed++) for (const [x, y] of [...tapeShape(0.4, 0.13, seed).outline, ...snipped(0.1, seed)]) {
      expect(Math.min(x, y)).toBeGreaterThanOrEqual(0);
      expect(Math.max(x, y)).toBeLessThanOrEqual(1);
    }
  });
});

describe("the soft line around a cut", () => {
  const bits = (cut: Cut): number[][] => Array.from({ length: cut.lines }, (_, i) => Array.from(cut.line.slice(i * LINE, (i + 1) * LINE)));
  const long = (cut: Cut): number => bits(cut).reduce((sum, [ax = 0, ay = 0, bx = 0, by = 0]) => sum + Math.hypot(bx - ax, by - ay), 0);
  const around = (points: readonly Point[], width: number): number => points.reduce((sum, [x, y], i) => { const [nextX, nextY] = points[(i + 1) % points.length] as Point; return sum + Math.hypot((nextX - x) * width, nextY - y); }, 0);

  it("goes once around the outline and once around every hole, also where the sheet folds", () => {
    expect(long(cutSheet(STAR, size({ width: 0.8 })))).toBeCloseTo(around(STAR.outline, 0.8), 4);
    expect(long(cutSheet(STAR, size({ width: 0.8, flex: 6 })))).toBeCloseTo(around(STAR.outline, 0.8), 4);
    expect(long(cutSheet(FRAME, size()))).toBeCloseTo(4 + 1.6, 4);
  });

  it("leads out of the paper everywhere, and closes without a gap", () => {
    const line = bits(cutSheet(FRAME, size({ flex: 3 })));
    for (const [ax = 0, ay = 0, bx = 0, by = 0, outX = 0, outY = 0] of line) {
      const [x, y] = [(ax + bx) / 2, (ay + by) / 2 - 0.5];
      const inHole = Math.max(Math.abs(x), Math.abs(y)) < 0.3;
      /* Away from the middle on the outside, towards it in the hole. */
      expect((x * outX + y * outY) * (inHole ? -1 : 1)).toBeGreaterThan(0);
      expect(line.some(([nextX = 9, nextY = 9]) => Math.hypot(nextX - bx, nextY - by) < 1e-6)).toBe(true);
    }
  });

  it("leaves ripped sides to their fibre", () => {
    const { outline, torn } = rippedSheet(2, 1, ["left"], 0.06, 5);
    const cut = cutSheet({ aspect: 2, outline }, size({ width: 2, thickness: 0.014, bevel: 0.007, fibre: 0.05, lift: 0.02, torn: (index) => torn[index] === true }));
    for (const [ax = 0, , bx = 0] of bits(cut)) expect(Math.min(ax, bx)).toBeGreaterThan(-0.95);
    expect(long(cut)).toBeGreaterThan(4.6);
  });
});

describe("one draw call for all lines", () => {
  const scene = new Scene();
  const halo = { atlas: { value: null }, spot: (_: unknown, into: Float32Array, at: number): void => { into.fill(0, at, at + 8); } } as unknown as Halo;
  const shape = (corners: number): CutShape => ({ aspect: 1, outline: Array.from({ length: corners }, (_, i): Point => [0.5 + 0.5 * Math.cos((i / corners) * Math.PI * 2), 0.5 + 0.5 * Math.sin((i / corners) * Math.PI * 2)]) });
  const pieceOf = (corners: number): HemPiece & { sheet: Sheet } => {
    const sheet = new Sheet(shape(corners), size(), true);
    const object = new Object3D();
    scene.add(object);
    return { object, sheet, bend: { value: new Vector4() }, ink: { paper: new Vector3(), back: new Vector3(), press: new Vector4(), more: new Vector4(), loud: { value: 0 } }, half: 0.02, solid: 1, soft: null, cut: () => sheet };
  };
  const owners = (): number[] => {
    const mesh = scene.getObjectByName("paper-hem") as Mesh<InstancedBufferGeometry>;
    const who = mesh.geometry.getAttribute("who");
    return Array.from({ length: mesh.geometry.instanceCount }, (_, i) => who.getX(i)).filter((row) => row >= 0);
  };

  it("keeps every piece's line through cutting again, leaving, coming and running out of room", () => {
    const hem = new Hem(scene, {}, halo, 2, 16);
    const [first, second] = [pieceOf(8), pieceOf(6)];
    hem.add(first);
    hem.add(second);
    hem.update();
    expect(owners()).toHaveLength(14);
    first.sheet.recut(shape(20), size());
    hem.recut(first);
    hem.update();
    expect(owners()).toHaveLength(26);
    hem.remove(second);
    const others = [5, 7, 9].map(pieceOf);
    for (const piece of others) hem.add(piece);
    hem.update();
    expect(owners()).toHaveLength(20 + 21);
    expect(new Set(owners()).size).toBe(4);
    for (const piece of [first, ...others]) hem.remove(piece);
    hem.update();
    expect(owners()).toHaveLength(0);
    expect(hem.load.pieces).toBe(0);
    hem.dispose();
  });

  it("does not grow when the same few pieces are cut again all day", () => {
    const hem = new Hem(scene, {}, halo, 8, 64);
    const pieces = [pieceOf(12), pieceOf(12), pieceOf(12)];
    for (const piece of pieces) hem.add(piece);
    for (let round = 0; round < 300; round++) for (const [i, piece] of pieces.entries()) { piece.sheet.recut(shape(8 + ((round * 7 + i * 5) % 17)), size()); hem.recut(piece); }
    hem.update();
    expect(hem.load.drawn).toBeLessThan(260);
    hem.dispose();
  });
});
