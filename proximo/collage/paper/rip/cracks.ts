import type { Point } from "../../contract/paper";
import type { Random } from "../seed";

/** One line of the rip, straight from the pole. The shader makes it wander. */
export interface Crack {
  wayX: number;
  wayY: number;
  /** Picks the shape of its wandering. */
  key: number;
  /** Runs ahead of the others or behind them, around 1. */
  speed: number;
}

/** The paper between two neighbouring cracks. */
export interface Sector { left: number; right: number; wayX: number; wayY: number; layer: number; order: number }

export interface CrackPlan {
  /** All cracks start here. For a peel it lies far outside, so they run side by side. */
  pole: Point;
  cracks: Crack[];
  sectors: Sector[];
}

const turned = (angle: number): readonly [number, number] => [Math.cos(angle), Math.sin(angle)];

/** A blow: cracks run from the point of impact to all sides. */
export function starPlan(from: Point, wanted: number, random: Random): CrackPlan {
  /* An even number, so scraps with fibre and scraps with a clean lip can take turns. */
  const count = Math.max(4, Math.round(wanted / 2) * 2);
  const slice = (Math.PI * 2) / count;
  const first = random() * Math.PI * 2;
  const angles = Array.from({ length: count }, (_, i) => first + (i + (random() - 0.5) * 0.62) * slice);
  const cracks = angles.map((angle): Crack => { const [wayX, wayY] = turned(angle); return { wayX, wayY, key: random(), speed: 0.8 + random() * 0.4 }; });
  const sectors = angles.map((angle, i): Sector => {
    const next = i + 1 < count ? (angles[i + 1] as number) : (angles[0] as number) + Math.PI * 2;
    /* Paper never curls exactly along the middle of a strip. */
    const [wayX, wayY] = turned((angle + next) / 2 + (random() - 0.5) * 0.34);
    return { left: i, right: (i + 1) % count, wayX, wayY, layer: i % 2, order: random() };
  });
  return { pole: from, cracks, sectors };
}

/** A hand: long strips side by side, each one starting at the edge where the hand took hold. `span` is the length and width of the sheet. */
export function peelPlan(from: Point, centre: Point, span: readonly [number, number], wanted: number, random: Random): CrackPlan {
  const count = Math.min(8, Math.max(2, wanted));
  const [length, width] = span;
  let [downX, downY] = [centre[0] - from[0], centre[1] - from[1]];
  const size = Math.hypot(downX, downY) || 1;
  [downX, downY] = [downX / size, downY / size];
  const reach = length * 3.2;
  const pole: Point = [from[0] - downX * reach, from[1] - downY * reach];
  const down = Math.atan2(downY, downX);
  /* As seen from the pole the whole sheet covers this angle. */
  const half = Math.atan2(width / 2, reach + length * 0.5);
  const cracks = Array.from({ length: count - 1 }, (_, i): Crack => {
    const [wayX, wayY] = turned(down - half + ((i + 1 + (random() - 0.5) * 0.5) / count) * half * 2);
    return { wayX, wayY, key: random(), speed: 1 };
  });
  const sectors = Array.from({ length: count }, (_, i): Sector => {
    const [wayX, wayY] = turned(down - half + ((i + 0.5) / count) * half * 2 + (random() - 0.5) * 0.3);
    return { left: i - 1, right: i < count - 1 ? i : -1, wayX, wayY, layer: i % 2, order: i };
  });
  return { pole, cracks, sectors };
}
