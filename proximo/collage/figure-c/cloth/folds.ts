import type { Vec3 } from "../../contract";
import { add, scale } from "../solid/vector";

/**
 * A fold is one stroke: a ridge from a point where the cloth is held to a point where it lets go. It bows, widens on its way and dies out.
 * The shader raises the cloth along it and draws the pen stroke in the valley on its dark side.
 */
export interface Fold {
  from: Vec3; to: Vec3;
  /** Sideways bow at the middle, metres. */
  bow?: Vec3;
  /** Width and height of the ridge in metres. */
  wide: number;
  high: number;
  /** Weight of the pen stroke, 0 none to 1 bold. */
  ink: number;
}

export const FOLDS = 72;
export class Folds {
  readonly data = new Float32Array(FOLDS * 12);
  count = 0;
  clear(): void { this.count = 0; }
  add({ from, to, bow = [0, 0, 0], wide, high, ink }: Fold): void {
    if (this.count >= FOLDS || high < 0.0008) return;
    this.data.set([from[0], from[1], from[2], wide, to[0], to[1], to[2], high, bow[0], bow[1], bow[2], ink], this.count++ * 12);
  }
}
export const middle = (a: Vec3, b: Vec3): Vec3 => scale(add(a, b), 0.5);
