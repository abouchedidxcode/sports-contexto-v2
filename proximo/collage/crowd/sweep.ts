import type { Seats } from "./seats";

/** Where the stands are measured from when a wave runs through them. Filled once a round. */
export interface Lie {
  /** How long a reaction from under the rim takes to get here, in seconds at ordinary speed. Slow at first, so it can be seen on a phone, then faster. */
  readonly echo: Float32Array;
  /** Units along the horseshoe of seats, from the end of the left bank to the end of the right one. */
  readonly round: Float32Array;
  /** From one end to the other. */
  readonly length: number;
}

const [BACK_Z, SIDE_X] = [-4, 10];

export function lieOf(seats: Seats): Lie {
  const { count, feet, stand } = seats;
  const [echo, round] = [new Float32Array(count), new Float32Array(count)];
  let [nearest, lowest, highest] = [Infinity, Infinity, -Infinity];
  for (let i = 0; i < count; i++) {
    const [x, y, z] = [feet[i * 4] ?? 0, feet[i * 4 + 1] ?? 0, feet[i * 4 + 2] ?? 0];
    echo[i] = Math.hypot(x, (y - 0.5) * 1.3, z * 0.6);
    nearest = Math.min(nearest, echo[i] ?? 0);
    const facing = stand[i * 4] ?? 0;
    round[i] = Math.abs(facing) < 0.5 ? x : facing > 0 ? BACK_Z - z - SIDE_X : z - BACK_Z + SIDE_X;
    lowest = Math.min(lowest, round[i] ?? 0);
    highest = Math.max(highest, round[i] ?? 0);
  }
  for (let i = 0; i < count; i++) {
    echo[i] = Math.sqrt(Math.max(0, (echo[i] ?? 0) - nearest)) * 0.27;
    round[i] = (round[i] ?? 0) - lowest;
  }
  return { echo, round, length: count ? highest - lowest : 0 };
}
