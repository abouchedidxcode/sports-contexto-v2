/** Repeatable randomness for drawings that must look the same on every visit. */
export type Dice = () => number;

export function dice(seed: number): Dice {
  let state = (seed * 2654435761) >>> 0 || 1;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let mixed = Math.imul(state ^ (state >>> 15), 1 | state);
    mixed = (mixed + Math.imul(mixed ^ (mixed >>> 7), 61 | mixed)) ^ mixed;
    return ((mixed ^ (mixed >>> 14)) >>> 0) / 4294967296;
  };
}

/** Smooth noise around a closed loop, -1 to 1, with this many bumps on the way round. */
export function loopNoise(roll: Dice, bumps: number): (share: number) => number {
  const knots = Array.from({ length: bumps }, () => roll() * 2 - 1);
  return (share) => {
    const at = (((share % 1) + 1) % 1) * bumps;
    const cell = Math.floor(at);
    const part = at - cell;
    const ease = part * part * (3 - 2 * part);
    const from = knots[cell % bumps] ?? 0;
    const to = knots[(cell + 1) % bumps] ?? 0;
    return from + (to - from) * ease;
  };
}
