import type { Point } from "../../contract";

/** An outline on the card, in court units, y up. */
export type Ring = readonly Point[];

export interface Sides {
  /** From the top down, the outermost points of everything on the card. */
  left: Point[];
  right: Point[];
  top: number;
  bottom: number;
}

/**
 * Left and right edge of several outlines taken together, measured on level lines. Good enough to cut a page into the waste on either side
 * of a figure, and to lead the scissors around it.
 */
export function sidesOf(rings: readonly Ring[], levels = 26): Sides {
  let [top, bottom] = [-Infinity, Infinity];
  for (const ring of rings) for (const [, y] of ring) { top = Math.max(top, y); bottom = Math.min(bottom, y); }
  if (!Number.isFinite(top)) return { left: [], right: [], top: 0, bottom: 0 };
  const left: Point[] = [];
  const right: Point[] = [];
  const inset = (top - bottom) * 0.004;
  for (let i = 0; i <= levels; i++) {
    const y = top - inset - ((top - bottom - inset * 2) * i) / levels;
    let [low, high] = [Infinity, -Infinity];
    for (const ring of rings) for (let j = 0; j < ring.length; j++) {
      const from = ring[j] as Point;
      const to = ring[(j + 1) % ring.length] as Point;
      if ((from[1] > y) === (to[1] > y)) continue;
      const x = from[0] + ((y - from[1]) / (to[1] - from[1])) * (to[0] - from[0]);
      low = Math.min(low, x);
      high = Math.max(high, x);
    }
    if (low > high) continue;
    left.push([low, y]);
    right.push([high, y]);
  }
  return { left, right, top, bottom };
}

/** Walks around a figure clockwise from its feet: up the left side, over the head, down the right side. `share` 0 to 1. */
export function wayAround(sides: Sides): (share: number) => { x: number; y: number; turn: number } {
  const path = [...[...sides.left].reverse(), ...sides.right];
  const lengths = [0];
  for (let i = 1; i < path.length; i++) {
    const [from, to] = [path[i - 1] as Point, path[i] as Point];
    lengths.push((lengths[i - 1] as number) + Math.hypot(to[0] - from[0], to[1] - from[1]));
  }
  const whole = lengths[lengths.length - 1] ?? 0;
  const at = (share: number): Point => {
    const wanted = Math.min(Math.max(share, 0), 1) * whole;
    const i = Math.max(1, lengths.findIndex((length) => length >= wanted));
    const [from, to] = [path[i - 1], path[i]];
    if (!from || !to) return [0, 0];
    const part = (wanted - (lengths[i - 1] as number)) / Math.max((lengths[i] as number) - (lengths[i - 1] as number), 1e-6);
    return [from[0] + (to[0] - from[0]) * part, from[1] + (to[1] - from[1]) * part];
  };
  return (share) => {
    const [x, y] = at(share);
    const [backX, backY] = at(share - 0.05);
    const [nextX, nextY] = at(share + 0.05);
    return { x, y, turn: Math.atan2(nextY - backY, nextX - backX) };
  };
}
