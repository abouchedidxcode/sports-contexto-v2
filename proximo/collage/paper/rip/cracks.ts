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
export interface Sector {
  left: number;
  right: number;
  wayX: number;
  wayY: number;
  layer: number;
  /** When it starts to come off, 0 to 1. For a hand that is a share of the whole act. */
  order: number;
  /** For a hand: how long it pulls at this strip, as a share of the whole act. */
  length: number;
  /** The side it flies off to, -1 left, 1 right, 0 wherever it is thrown. */
  aside: number;
}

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
    return { left: i, right: (i + 1) % count, wayX, wayY, layer: i % 2, order: random(), length: 0, aside: 0 };
  });
  return { pole: from, cracks, sectors };
}

/** How much of the width of a cut-out is body. */
const BODY_SHARE = 0.72;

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
  /* As seen from the pole the body covers this angle. Arms and cream border beside it go with the outer strips, or the first strip would show nothing. */
  const half = Math.atan2(width * BODY_SHARE * 0.5, reach + length * 0.5);
  const cracks = Array.from({ length: count - 1 }, (_, i): Crack => {
    const [wayX, wayY] = turned(down - half + ((i + 1 + (random() - 0.5) * 0.5) / count) * half * 2);
    return { wayX, wayY, key: random(), speed: 1 };
  });
  const sectors = Array.from({ length: count }, (_, i): Sector => {
    const middle = down - half + ((i + 0.5) / count) * half * 2;
    const [wayX, wayY] = turned(middle + (random() - 0.5) * 0.3);
    return { left: i - 1, right: i < count - 1 ? i : -1, wayX, wayY, layer: i % 2, order: i / count, length: 1 / count, aside: Math.cos(middle) < downX ? -1 : 1 };
  });
  return { pole, cracks, sectors };
}

/** The next strip follows when the last one has come this far. Both hands take the outer strips almost together, so something shows at once on any figure. */
const OVERLAP = { outer: 0.12, inner: 0.43 } as const;

/**
 * In which order a hand takes the strips, and when: from the outside in, so the middle with the letters and the face is kept for last. It always
 * pulls at the same speed, so a short strip over an elbow is gone in a moment and never holds up the show.
 */
export function paced(sectors: readonly Sector[], lengthOf: (sector: Sector) => number): void {
  const middle = (sectors.length - 1) / 2;
  const line = sectors.map((sector, i) => ({ sector, off: Math.abs(i - middle) })).sort((a, b) => b.off - a.off).map(({ sector }) => sector);
  const ways = line.map(lengthOf);
  const starts: number[] = [];
  let before = 0;
  ways.forEach((way, i) => { starts.push(before); before += way * (i === 0 && ways.length > 2 ? OVERLAP.outer : OVERLAP.inner); });
  const whole = Math.max(...ways.map((way, i) => (starts[i] as number) + way)) || 1;
  line.forEach((sector, i) => { sector.order = (starts[i] as number) / whole; sector.length = (ways[i] as number) / whole; });
}
