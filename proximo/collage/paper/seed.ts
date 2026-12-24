/** Repeatable randomness for paper: the same piece always has the same fibres, cuts and rips. */
export type Random = () => number;

export function seeded(seed: number): Random {
  let state = (Math.floor(seed) >>> 0) || 1;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let mixed = state;
    mixed = Math.imul(mixed ^ (mixed >>> 15), mixed | 1);
    mixed ^= mixed + Math.imul(mixed ^ (mixed >>> 7), mixed | 61);
    return ((mixed ^ (mixed >>> 14)) >>> 0) / 4294967296;
  };
}

export function hashText(text: string): number {
  let hash = 2166136261;
  for (let i = 0; i < text.length; i++) hash = Math.imul(hash ^ text.charCodeAt(i), 16777619);
  return hash >>> 0;
}

/** Smooth one-dimensional noise, -1 to 1, one bump per unit. */
export function wander(seed: number): (at: number) => number {
  const random = seeded(seed);
  const table = Array.from({ length: 256 }, () => random() * 2 - 1);
  return (at) => {
    const cell = Math.floor(at);
    const share = at - cell;
    const smooth = share * share * (3 - 2 * share);
    const from = table[((cell % 256) + 256) % 256] ?? 0;
    const to = table[(((cell + 1) % 256) + 256) % 256] ?? 0;
    return from + (to - from) * smooth;
  };
}
