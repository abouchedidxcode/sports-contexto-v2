import { BufferGeometry, Float32BufferAttribute } from "three";
import { BASELINE_Z, COURT_HALF_WIDTH, MYSTERY_Z } from "../../contract";
import { FREE_Z, outerOf, SHEET_COUNT, SHEET_STEP, SPINE_Z, WING_X } from "../layout";
import { STRAY } from "./tears";

/**
 * The floor in one mesh: the page, then every torn band lying on it, bottom sheet first, so that one draw call paints them in order.
 * `sheet` says which paper a corner belongs to. Rings are finest at their outer edge, where the paper curls.
 */
interface Ring { segments: number; sweep: number; legs: boolean }

/** The mid-range sheet follows the three-point line: an arc in front, straight legs to the baseline. */
export const RINGS: readonly [Ring, Ring, Ring, Ring, Ring, Ring] = [
  { segments: 0, sweep: 0, legs: false },
  { segments: 48, sweep: 80, legs: false },
  { segments: 58, sweep: 114, legs: false },
  { segments: 66, sweep: 90, legs: true },
  { segments: 60, sweep: 180, legs: false },
  { segments: 44, sweep: 180, legs: false },
];
export const hasLegs = (sheet: number): boolean => RINGS[sheet]?.legs ?? false;

/** How far a place on the floor is from the middle of the bands, measured the way this sheet is cut. */
export function reachOf(sheet: number, x: number, z: number): number {
  return hasLegs(sheet) && z < MYSTERY_Z ? Math.abs(x) : Math.hypot(x, z - MYSTERY_Z);
}
/** Place along the edge of a sheet, 0 to 1, as the rip table is read. */
export const turnOf = (x: number, z: number): number => Math.atan2(x, z - MYSTERY_Z) / (Math.PI * 2) + 0.5;

const SLACK = 0.03;
const clampX = (x: number): number => Math.min(COURT_HALF_WIDTH + SLACK, Math.max(-COURT_HALF_WIDTH - SLACK, x));

export function courtGeometry(): BufferGeometry {
  const place: number[] = [];
  const sheet: number[] = [];
  const index: number[] = [];
  const corner = (x: number, height: number, z: number, of: number): void => { place.push(x, height, z); sheet.push(of); };
  /** Two triangles for every cell of a net of corners laid row after row. */
  const weave = (start: number, rows: number, columns: number): void => {
    for (let i = 0; i < rows; i++) for (let j = 0; j < columns; j++) {
      const a = start + i * (columns + 1) + j;
      const b = a + columns + 1;
      index.push(a, b, a + 1, a + 1, b, b + 1);
    }
  };

  const [across, deep] = [30, 32];
  for (let i = 0; i <= deep; i++) for (let j = 0; j <= across; j++) corner(-WING_X + (j / across) * WING_X * 2, 0, SPINE_Z + (i / deep) * (FREE_Z - SPINE_Z), 0);
  weave(0, deep, across);

  for (let of = 1; of < SHEET_COUNT; of++) {
    const { segments, sweep, legs } = RINGS[of] as Ring;
    const outer = outerOf(of);
    const inner = of + 1 < SHEET_COUNT ? outerOf(of + 1) - STRAY - 0.32 : 0.02;
    const steps = [inner, inner + (outer - inner) * 0.5, outer - 0.95, outer - 0.5, outer - 0.2, outer + STRAY + 0.05].filter((step, i, all) => i === 0 || step > (all[i - 1] ?? 0) + 0.05);
    const height = of * SHEET_STEP;
    const start = sheet.length;
    const legLength = MYSTERY_Z - BASELINE_Z + SLACK;
    const legSteps = legs ? 4 : 0;
    for (const reach of steps) {
      for (let i = 0; i < legSteps; i++) corner(clampX(-reach), height, BASELINE_Z - SLACK + (legLength * i) / legSteps, of);
      for (let i = 0; i <= segments; i++) {
        const angle = ((i / segments) * 2 - 1) * sweep * (Math.PI / 180);
        corner(clampX(Math.sin(angle) * reach), height, Math.max(BASELINE_Z - SLACK, MYSTERY_Z + Math.cos(angle) * reach), of);
      }
      for (let i = 1; i <= legSteps; i++) corner(clampX(reach), height, MYSTERY_Z - (legLength * i) / legSteps, of);
    }
    weave(start, steps.length - 1, segments + legSteps * 2);
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new Float32BufferAttribute(place, 3));
  geometry.setAttribute("sheet", new Float32BufferAttribute(sheet, 1));
  geometry.setIndex(index);
  return geometry;
}
