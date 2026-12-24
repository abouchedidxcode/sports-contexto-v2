import type { Rig } from "../contract";
import type { Cutout } from "./cutout";

/** Whose new pose is printed first when several people move at once. */
export type Turn = "star" | "crowd";

/**
 * Bodies are printed on the graphics card, a few milliseconds each. The star of the moment is printed at once. Everybody else waits in
 * line and is printed over the next frames, so twelve people who move together never cost a frame. It also keeps them out of step.
 */
export class PrintQueue {
  readonly #line = new Map<Cutout, () => Rig>();

  ask(cutout: Cutout, pose: () => Rig, turn: Turn = "crowd"): void {
    if (turn === "star") { this.#line.delete(cutout); cutout.show(pose()); return; }
    this.#line.set(cutout, pose);
  }

  forget(cutout: Cutout): void { this.#line.delete(cutout); }

  run(limit: number): void {
    let left = limit;
    for (const [cutout, pose] of this.#line) {
      if (left <= 0) return;
      this.#line.delete(cutout);
      if (cutout.gone) continue;
      cutout.show(pose());
      left -= 1;
    }
  }

  get waiting(): number { return this.#line.size; }
  clear(): void { this.#line.clear(); }
}
