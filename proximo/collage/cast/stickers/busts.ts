import { ShapeUtils, Vector2 } from "three";
import { HEAD_HEIGHT, type Point } from "../../contract";
import type { Ring } from "../cut/sides";
import { TUNING } from "../tuning";

/** The part of a standing cut-out that is left when it becomes a floor sticker, in court units around the chin. */
export const BUST = { half: 0.56, above: HEAD_HEIGHT * 1.3, below: 0.66 } as const;
export const BUST_TALL = BUST.above + BUST.below;
export const BUST_WIDE = BUST.half * 2;

/** A flat outline with its triangles. Corners are in court units around the chin, y up. */
export interface Patch { corners: readonly Point[]; triangles: readonly (readonly [number, number, number])[] }

/** Cuts a ring off below a level line (Sutherland and Hodgman). */
export function cutBelow(ring: Ring, level: number): Point[] {
  const kept: Point[] = [];
  ring.forEach((from, i) => {
    const to = ring[(i + 1) % ring.length] as Point;
    const [inside, next] = [from[1] >= level, to[1] >= level];
    if (inside) kept.push(from);
    if (inside !== next) { const share = (level - from[1]) / (to[1] - from[1]); kept.push([from[0] + (to[0] - from[0]) * share, level]); }
  });
  return kept;
}

const clip = (ring: Ring): Point[] => {
  const sideways = (points: readonly Point[], sign: 1 | -1): Point[] => cutBelow(points.map(([x, y]): Point => [y, sign * x]), -BUST.half).map(([y, x]): Point => [sign * x, y]);
  return sideways(sideways(cutBelow(ring, -BUST.below), 1), -1);
};

function patchOf(ring: readonly Point[]): Patch | null {
  if (ring.length < 3) return null;
  const corners = ring.map(([x, y]) => new Vector2(x, y));
  const turned = ShapeUtils.isClockWise(corners) ? [...ring].reverse() : ring;
  const triangles = ShapeUtils.triangulateShape(turned.map(([x, y]) => new Vector2(x, y)), []) as [number, number, number][];
  return triangles.length ? { corners: turned, triangles } : null;
}

/** Shoulders, head and tag as patches that lie on top of each other, moved so that the chin is the middle. */
export function bustOf(rings: readonly Ring[], chin: Point, tag: { x: number; y: number; wide: number; tall: number; turn: number } | null): Patch[] {
  const patches = rings.map((ring) => patchOf(clip(ring.map(([x, y]): Point => [x - chin[0], y - chin[1]]))));
  if (tag) {
    const [sin, cos] = [Math.sin(tag.turn), Math.cos(tag.turn)];
    const corner = (x: number, y: number): Point => [tag.x + x * tag.wide * 0.49 * cos - y * tag.tall * 0.48 * sin, tag.y + x * tag.wide * 0.49 * sin + y * tag.tall * 0.48 * cos];
    patches.push(patchOf([corner(-1, -1), corner(1, -1), corner(1, 1), corner(-1, 1)]));
  }
  return patches.filter((patch): patch is Patch => patch !== null);
}

/** Size of a sticker on the floor. Stretched away from the camera like the paintings on a real court, so it reads right from the seats. */
export const stickerSize = (size: number): { wide: number; tall: number } => ({ wide: BUST_WIDE * size, tall: BUST_TALL * size * TUNING.sticker.stretch });
