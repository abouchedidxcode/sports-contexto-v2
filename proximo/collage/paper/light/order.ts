import type { Object3D } from "three";

/**
 * What is see-through is drawn after everything solid, in this order: ragged edges, the soft line around clean cuts, soft shadows, tape.
 * High enough to come after the floor, the stands and the props, which these all lie on. The line comes before the shadows, so the shadow
 * of something nearer darkens it like the paper it belongs to.
 */
export const ORDER = { torn: 38, hem: 39, halo: 40, sheer: 41 } as const;

/** The colour of soft shadows, as a shader writes it. */
export const HALO_TONE = "vec3(0.045, 0.028, 0.022)";

/** Whether something hangs on this stage right now, with everything it hangs on switched on. */
export function isShown(object: Object3D, stage: Object3D): boolean {
  for (let node: Object3D | null = object; node; node = node.parent) { if (!node.visible) return false; if (node === stage) return true; }
  return false;
}
