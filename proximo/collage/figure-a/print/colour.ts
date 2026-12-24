import type { Vector3 } from "three";

/** Print colours are used as they are written, without any conversion: ink on paper, not light. */
export const rgb = (hex: string, into: Vector3): void => { into.set(...([1, 3, 5].map((at) => parseInt(hex.slice(at, at + 2), 16) / 255) as [number, number, number])); };

/** Cloth darker than this cannot carry a line. A printer mixes black shirts from a lighter grey. */
const DARKEST = 0.2;
export const cloth = (hex: string, into: Vector3): void => {
  rgb(hex, into);
  const light = into.x * 0.299 + into.y * 0.587 + into.z * 0.114;
  if (light < DARKEST) into.addScalar((DARKEST - light) * 0.75);
};
