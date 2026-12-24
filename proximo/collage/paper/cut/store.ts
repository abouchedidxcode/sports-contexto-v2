import { Box3, BufferAttribute, BufferGeometry, DynamicDrawUsage, Sphere, StaticDrawUsage, Vector3 } from "three";
import type { CutShape } from "../../contract/paper";
import { cutSheet, LINE } from "./cutter";
import type { Cut, CutSize } from "./cutter";

const ATTRIBUTES = [["position", 3], ["normal", 3], ["uv", 2], ["rim", 2]] as const;

/** A cut on the graphics card, with a second view of it that holds only the front, for shadows. */
export class Sheet {
  readonly geometry = new BufferGeometry();
  readonly lean = new BufferGeometry();
  /** The clean outer line of the cut, for the soft line around it. Only the first `lines` bits count. */
  line = new Float32Array(0);
  lines = 0;
  #room = 0;
  readonly #moving: boolean;

  constructor(shape: CutShape, size: CutSize, moving: boolean) {
    this.#moving = moving;
    this.load(cutSheet(shape, size));
  }

  /** Take over a finished cut. Grows when a pose needs more triangles than any before it. */
  load(cut: Cut): void {
    if (cut.count > this.#room) {
      this.#room = this.#moving ? Math.ceil(cut.count * 1.3) : cut.count;
      this.geometry.dispose();
      this.lean.dispose();
      for (const [name, size] of ATTRIBUTES) {
        const attribute = new BufferAttribute(new Float32Array(this.#room * size), size);
        attribute.setUsage(this.#moving ? DynamicDrawUsage : StaticDrawUsage);
        this.geometry.setAttribute(name, attribute);
        if (name === "position" || name === "rim") this.lean.setAttribute(name, attribute);
      }
    }
    for (const [name, size] of ATTRIBUTES) {
      const attribute = this.geometry.getAttribute(name) as BufferAttribute;
      (attribute.array as Float32Array).set(cut[name].subarray(0, cut.count * size));
      attribute.clearUpdateRanges();
      attribute.addUpdateRange(0, cut.count * size);
      attribute.needsUpdate = true;
    }
    this.geometry.setDrawRange(0, cut.count);
    this.lean.setDrawRange(0, cut.front);
    const numbers = cut.lines * LINE;
    if (this.line.length < numbers) this.line = new Float32Array(this.#moving ? Math.ceil(cut.lines * 1.3) * LINE : numbers);
    this.line.set(cut.line.subarray(0, numbers));
    this.lines = cut.lines;
    this.#measure(cut);
  }

  recut(shape: CutShape, size: CutSize): void { this.load(cutSheet(shape, size)); }

  /** A bent sheet leaves its flat outline, so the ball around it gets some air. */
  #measure(cut: Cut): void {
    let [lowX, lowY, highX, highY] = [Infinity, Infinity, -Infinity, -Infinity];
    for (let i = 0; i < cut.front * 3; i += 3) {
      const [x, y] = [cut.position[i] as number, cut.position[i + 1] as number];
      if (x < lowX) lowX = x; if (x > highX) highX = x; if (y < lowY) lowY = y; if (y > highY) highY = y;
    }
    const sphere = this.geometry.boundingSphere ?? new Sphere(new Vector3(), 0);
    sphere.center.set((lowX + highX) / 2, (lowY + highY) / 2, 0);
    sphere.radius = Math.hypot(highX - lowX, highY - lowY) * 0.62;
    this.geometry.boundingSphere = sphere;
    this.lean.boundingSphere = sphere;
    this.lean.boundingBox = (this.lean.boundingBox ?? new Box3()).set(sphere.center.clone().set(lowX, lowY, 0), sphere.center.clone().set(highX, highY, 0));
  }

  dispose(): void { this.geometry.dispose(); this.lean.dispose(); }
}

/** Cut-outs with the same outline and size share one sheet. */
export class SheetStore {
  readonly #held = new Map<string, { sheet: Sheet; users: number }>();

  take(key: string, build: () => Sheet): Sheet {
    let held = this.#held.get(key);
    if (!held) { held = { sheet: build(), users: 0 }; this.#held.set(key, held); }
    held.users++;
    return held.sheet;
  }

  give(key: string): void {
    const held = this.#held.get(key);
    if (held && --held.users <= 0) { held.sheet.dispose(); this.#held.delete(key); }
  }

  clear(): void { for (const held of this.#held.values()) held.sheet.dispose(); this.#held.clear(); }
}
