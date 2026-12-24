import type { Point } from "../geometry";
import { between, seeded } from "../seed";
import type { Seed } from "../seed";
import type { Trace } from "./trace";

/** Towards the light: the upper left, everywhere, on paper and on the stage. */
export const LIGHT: Point = [-0.62, -0.78];

/** Splits a closed outline into the stretches that face the light and those in shade. Edges seen from the side belong to neither. */
export function rimsOf(points: readonly Point[]): { lit: Point[][]; shade: Point[][] } {
  const count = points.length;
  const out: { lit: Point[][]; shade: Point[][] } = { lit: [], shade: [] };
  let run: Point[] | null = null;
  let kind = 0;
  for (let i = 0; i <= count; i++) {
    const before = points[(i + count - 2) % count] as Point;
    const at = points[i % count] as Point;
    const next = points[(i + 1) % count] as Point;
    const after = points[(i + 3) % count] as Point;
    const [dx, dy] = [after[0] - before[0], after[1] - before[1]];
    const facing = (dy * LIGHT[0] - dx * LIGHT[1]) / (Math.hypot(dx, dy) || 1);
    const now = facing > 0.12 ? 1 : facing < -0.12 ? -1 : 0;
    if (now !== kind || !run) {
      if (run && run.length > 1 && kind !== 0) (kind > 0 ? out.lit : out.shade).push(run);
      run = [at];
      kind = now;
    }
    run.push(next);
  }
  if (run && run.length > 1 && kind !== 0) (kind > 0 ? out.lit : out.shade).push(run);
  return out;
}

/** Flakes of print that came off next to a rip. Small closed shapes on the printed side, in the colour of the core. */
export function chipsOf(trace: Trace, seed: Seed, unit = 1, density = 1): Point[][] {
  const random = seeded(seed, 331);
  const out: Point[][] = [];
  trace.face.forEach((at, i) => {
    const away = trace.rim[i];
    if (!away) return;
    const outer = trace.points[i] as Point;
    const band = Math.hypot(at[0] - outer[0], at[1] - outer[1]) / unit;
    if (random() > (0.05 + 0.05 * Math.min(2, band)) * density) return;
    const deep = random() * random() * between(random, 1, 7) * unit;
    const [cx, cy] = [at[0] - away[0] * deep + (random() - 0.5) * 2 * unit, at[1] - away[1] * deep + (random() - 0.5) * 2 * unit];
    const size = (0.18 + random() * random() * 0.75) * unit;
    const stretch = between(random, 0.6, 1.7);
    const turn = random() * Math.PI;
    const sides = 4 + Math.floor(random() * 3);
    out.push(Array.from({ length: sides }, (_, k): Point => {
      const angle = (k / sides) * Math.PI * 2;
      const reach = size * between(random, 0.55, 1.25);
      const [x, y] = [Math.cos(angle) * reach * stretch, Math.sin(angle) * reach];
      return [cx + x * Math.cos(turn) - y * Math.sin(turn), cy + x * Math.sin(turn) + y * Math.cos(turn)];
    }));
  });
  return out;
}
