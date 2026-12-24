import { seeded, type Point } from "../../draw";

/** Outlines in world units, y up, as a hand with scissors makes them: symmetrical in intention, never in fact. */
export const wobble = (points: readonly Point[], by: number, seed: string): Point[] => {
  const random = seeded(seed);
  return points.map(([x, y]) => [x + (random() - 0.5) * 2 * by, y + (random() - 0.5) * 2 * by] as const);
};

/** The right half from the top to the bottom, and the same again on the left. */
export const both = (right: readonly Point[]): Point[] => [...right, ...right.map(([x, y]) => [-x, y] as const).reverse()];

export const box = (left: number, low: number, right: number, high: number): Point[] => [[left, high], [right, high], [right, low], [left, low]];

/** Closed line: ends a little past its own start, like a pen does. */
export const round = (points: readonly Point[], past = 0.03): Point[] => {
  const [[ax, ay], [bx, by]] = [points[0] as Point, points[1] as Point];
  const long = Math.hypot(bx - ax, by - ay) || 1;
  return [...points, [ax, ay], [ax + ((bx - ax) / long) * past, ay + ((by - ay) / long) * past]];
};

/** Part of a circle or an oval, angles in degrees, 0 to the right, counting up to the top. */
export const arc = (x: number, y: number, wide: number, high: number, from: number, to: number, steps: number): Point[] =>
  Array.from({ length: steps + 1 }, (_, i) => { const angle = ((from + ((to - from) * i) / steps) * Math.PI) / 180; return [x + Math.cos(angle) * wide, y + Math.sin(angle) * high] as const; });

/** The point at a share of the way along a line. */
export const along = (points: readonly Point[], share: number): Point => {
  const place = Math.min(0.9999, Math.max(0, share)) * (points.length - 1);
  const [a, b] = [points[Math.floor(place)] as Point, points[Math.floor(place) + 1] as Point];
  const part = place - Math.floor(place);
  return [a[0] + (b[0] - a[0]) * part, a[1] + (b[1] - a[1]) * part];
};
