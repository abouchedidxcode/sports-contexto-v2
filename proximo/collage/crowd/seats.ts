import { createRandom } from "../engine/random";
import { seatsFor, type SeatRow } from "../world/stands";

/** Everybody who came to one round, farthest from the camera first, so near people are printed over far ones. Plain arrays, filled once. */
export interface Seats {
  readonly count: number;
  /** Feet: x, y, z, and the row's place in the order of rising (0 first, 1 last). */
  readonly feet: Float32Array;
  /** Unit direction toward the court (x, z), turn of the cut-out around the upright, depth in the stands from 0 (front row) to 1. */
  readonly stand: Float32Array;
  /** 0 to 1, a seat keeps its number in every round and quality. Low numbers come first when fewer people fit. */
  readonly keen: Float32Array;
  /** Leaning on a fence instead of sitting. */
  readonly upright: Uint8Array;
}

/** Room for one person, shoulder to shoulder with a little air. */
export const SEAT = 0.66;
/** A camera in the playing view. Only used to sort. */
const EYE = [0, 19, 40] as const;
/** People at the sides are cut-outs too, so they turn toward the camera instead of showing their edge. */
const SIDE_TURN = 0.5;
const COURT_MIDDLE = 5;

interface Seat { x: number; y: number; z: number; beat: number; toward: readonly [number, number]; turn: number; deep: number; keen: number; upright: boolean; far: number }

/** The horizontal direction across a row that points at the court, whichever way the row runs. */
export function towardCourt(row: SeatRow): readonly [number, number] {
  const [dx, dz] = [row.to[0] - row.from[0], row.to[2] - row.from[2]];
  const length = Math.hypot(dx, dz) || 1;
  const across: readonly [number, number] = [-dz / length, dx / length];
  const middle = [(row.from[0] + row.to[0]) / 2, (row.from[2] + row.to[2]) / 2] as const;
  return across[0] * -middle[0] + across[1] * (COURT_MIDDLE - middle[1]) >= 0 ? across : [-across[0], -across[1]];
}

export function seatsOf(round: number, share = 1, withSides = true): Seats {
  const random = createRandom(4_100 + round * 97);
  const seats: Seat[] = [];
  for (const row of seatsFor(round)) {
    const length = Math.hypot(row.to[0] - row.from[0], row.to[2] - row.from[2]);
    const places = Math.max(1, Math.floor(length / SEAT));
    const toward = towardCourt(row);
    const facing = Math.atan2(toward[0], toward[1]);
    for (let i = 0; i < places; i++) {
      const [at, keen, turn] = [(i + 0.5 + (random() - 0.5) * 0.24) / places, random(), random()];
      if (keen >= row.full * share || (!withSides && row.side !== "back")) continue;
      const x = row.from[0] + (row.to[0] - row.from[0]) * at;
      const y = row.from[1];
      const z = row.from[2] + (row.to[2] - row.from[2]) * at;
      seats.push({ x, y, z, toward, keen, beat: row.beat, turn: facing * SIDE_TURN + (turn - 0.5) * 0.18, deep: Math.min(1, y / 5), upright: row.how === "stand", far: Math.hypot(x - EYE[0], y + 0.8 - EYE[1], z - EYE[2]) });
    }
  }
  seats.sort((one, two) => two.far - one.far);
  const count = seats.length;
  const made: Seats = { count, feet: new Float32Array(count * 4), stand: new Float32Array(count * 4), keen: new Float32Array(count), upright: new Uint8Array(count) };
  seats.forEach((seat, i) => {
    made.feet.set([seat.x, seat.y, seat.z, seat.beat], i * 4);
    made.stand.set([seat.toward[0], seat.toward[1], seat.turn, seat.deep], i * 4);
    made.keen[i] = seat.keen;
    made.upright[i] = seat.upright ? 1 : 0;
  });
  return made;
}
