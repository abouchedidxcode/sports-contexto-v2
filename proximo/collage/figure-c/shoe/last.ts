import { BufferAttribute, BufferGeometry, Sphere, Vector3 } from "three";
import type { Cut } from "../../contract";
import { clamp, mix, smooth } from "../solid/vector";

/**
 * A shoe is built around a last: slices from heel to toe, each with a sole, the lip of the midsole, and the upper. All lengths are shares of the
 * foot. The ankle is the origin, z points to the toes, x away from the other foot.
 */
export interface ShoeCut {
  /** Height of the collar above the floor, front and back, and where the tongue ends. */
  collar: number; heelTab: number; tongue: number;
  /** Thickness of the midsole at heel and ball, and how far its lip stands out. */
  heel: number; ball: number; lip: number;
  /** Height of the toe box and fullness of the upper. */
  toe: number; full: number;
  /** Which drawing the shader puts on it, see glsl/shoe.ts. */
  design: number;
}
export const SHOES: Record<Cut, ShoeCut> = {
  belted: { collar: 0.44, heelTab: 0.43, tongue: 0.5, heel: 0.07, ball: 0.062, lip: 0.015, toe: 0.155, full: 0.95, design: 0 },
  short: { collar: 0.29, heelTab: 0.31, tongue: 0.37, heel: 0.082, ball: 0.06, lip: 0.02, toe: 0.15, full: 0.98, design: 1 },
  loose: { collar: 0.4, heelTab: 0.43, tongue: 0.49, heel: 0.105, ball: 0.08, lip: 0.04, toe: 0.18, full: 1.1, design: 2 },
  baggy: { collar: 0.37, heelTab: 0.39, tongue: 0.45, heel: 0.11, ball: 0.08, lip: 0.045, toe: 0.175, full: 1.1, design: 3 },
  slim: { collar: 0.29, heelTab: 0.35, tongue: 0.4, heel: 0.115, ball: 0.075, lip: 0.05, toe: 0.15, full: 0.98, design: 4 },
};

/** Half widths of the sole, outer and inner side, from heel (0) to toe (1). */
const OUTER = [[0, 0], [0.04, 0.07], [0.12, 0.104], [0.28, 0.108], [0.45, 0.115], [0.6, 0.142], [0.72, 0.152], [0.85, 0.128], [0.95, 0.076], [1, 0]] as const;
const INNER = [[0, 0], [0.04, 0.068], [0.12, 0.1], [0.28, 0.094], [0.45, 0.092], [0.6, 0.12], [0.72, 0.14], [0.85, 0.132], [0.95, 0.09], [1, 0]] as const;
const read = (table: readonly (readonly [number, number])[], at: number): number => {
  for (let i = 1; i < table.length; i++) {
    const [x1, y1] = table[i] as readonly [number, number];
    if (at <= x1) {
      const [x0, y0] = table[i - 1] as readonly [number, number];
      const share = (at - x0) / (x1 - x0);
      /* The round ends of heel and toe. */
      if (i === 1) return y1 * Math.sqrt(1 - (1 - share) ** 2);
      if (i === table.length - 1) return y0 * Math.sqrt(1 - share * share);
      return mix(y0, y1, share * share * (3 - 2 * share) * 0.5 + share * 0.5);
    }
  }
  return 0;
};

/** Sideways and upward shares of the rows of one half slice: [part, x, y]. Part 0 sole, 1 midsole, 2 upper. */
const ROWS = [
  [0, 0, 0], [0, 0.5, 0], [0, 0.9, 0], [1, 0.99, 0.16], [1, 1, 0.55], [1, 1, 0.96],
  [2, 1, 0.02], [2, 1, 0.14], [2, 0.98, 0.3], [2, 0.93, 0.47], [2, 0.84, 0.64], [2, 0.68, 0.8], [2, 0.46, 0.92], [2, 0.22, 0.985], [2, 0, 1],
] as const;
export const HEEL_BACK = 0.27;

export function shoeGeometry(cut: ShoeCut, slices: number): BufferGeometry {
  const places: number[] = [];
  const coats: number[] = [];
  const parts: number[] = [];
  const faces: number[] = [];
  const half = ROWS.length;
  const around = half * 2 - 2;
  for (let slice = 0; slice <= slices; slice++) {
    const s = (1 - Math.cos((Math.PI * slice) / slices)) / 2;
    const at = mix(s, slice / slices, 0.35);
    const outer = read(OUTER, at);
    const inner = read(INNER, at);
    const mid = mix(cut.heel, cut.ball, smooth(0.1, 0.62, at)) * mix(1, 0.72, smooth(0.82, 1, at));
    /* Toe spring, and the heel's little ramp. */
    const lift = 0.055 * smooth(0.72, 1, at) ** 1.4 + 0.018 * smooth(0.08, 0, at);
    const instep = mix(cut.tongue, cut.toe + 0.08, smooth(0.4, 0.68, at));
    const box = mix(instep, mix(cut.toe, cut.toe * 0.62, smooth(0.84, 1, at)), smooth(0.6, 0.8, at));
    const back = mix(cut.heelTab, cut.collar, smooth(0, 0.2, at));
    const top = at < 0.36 ? mix(back, cut.collar, smooth(0.12, 0.3, at)) : mix(cut.collar, box, smooth(0.36, 0.43, at));
    /* The heel leans in above the sole and the collar is narrow. */
    const narrow = mix(mix(0.74, 0.62, smooth(0.1, 0.36, at)), 0.86, smooth(0.46, 0.8, at));
    for (let step = 0; step < around; step++) {
      const right = step < half;
      const row = right ? step : around - step;
      const [part, x, y] = ROWS[row] as readonly [number, number, number];
      const wide = right ? outer : inner;
      let across = wide * x;
      let up = 0;
      let along = at;
      if (part === 0) up = lift;
      else if (part === 1) { across = wide * x + cut.lip * (0.35 + 0.65 * y) * Math.min(1, wide * 14); up = lift + mid * y; along += (at < 0.5 ? -1 : 1) * cut.lip * 0.5 * smooth(0.12, 0, Math.min(at, 1 - at)); }
      else {
        const rise = clamp(y, 0, 1);
        across = wide * x * cut.full * mix(1, narrow, smooth(0.15, 0.9, rise));
        up = lift + mid + (Math.max(top, mid + 0.03) - mid) * y;
        along += 0.05 * smooth(0.14, 0, at) * smooth(0.2, 0.7, rise) * (1 - smooth(0.75, 1, rise) * 0.4) - 0.03 * smooth(0.86, 1, at) * rise;
      }
      places.push((right ? 1 : -1) * across, up, along - HEEL_BACK);
      coats.push(at, (right ? 1 : -1) * x, y);
      parts.push(part);
    }
  }
  for (let slice = 0; slice < slices; slice++) {
    for (let step = 0; step < around; step++) {
      const a = slice * around + step;
      const b = slice * around + ((step + 1) % around);
      faces.push(a, b, a + around, b, b + around, a + around);
    }
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new BufferAttribute(new Float32Array(places), 3));
  geometry.setAttribute("coat", new BufferAttribute(new Float32Array(coats), 3));
  geometry.setAttribute("part", new BufferAttribute(new Float32Array(parts), 1));
  geometry.setIndex(faces);
  geometry.computeVertexNormals();
  geometry.boundingSphere = new Sphere(new Vector3(), 1e6);
  return geometry;
}
