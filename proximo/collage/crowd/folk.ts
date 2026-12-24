import { createRandom } from "../engine/random";
import { TABLE } from "./print/sheet";
import type { Who } from "./print/table";
import type { Seats } from "./seats";

/** Who came tonight: a head, a body and clothes for every seat, so that nobody meets their own twin. */
export interface Folk {
  readonly count: number;
  readonly head: Uint8Array;
  readonly body: Uint8Array;
  /** Four texels a person: feet and beat, direction and size, ink, light. */
  readonly table: Float32Array;
}

/** Numbers for one person in the folk table. */
export const FOLK_WIDE = 4;
/** Room between two seats with the same face, and with the same outfit. */
const [FACE_APART, OUTFIT_APART] = [5.5, 1.9];
const TRIES = 9;

/** Shirts: mostly black and greys, one in five in a colour of the round. Tone, then plate (0 black and white, 1 and 2 the spot colours). */
const SHIRTS: readonly (readonly [number, number])[] = [
  [0.05, 0], [0.08, 0], [0.05, 0], [0.13, 0], [0.18, 0], [0.13, 0], [0.24, 0], [0.32, 0], [0.42, 0], [0.55, 0], [0.75, 0], [0.92, 0],
  [0.8, 1], [0.8, 2], [0.72, 1],
];
const HATS: readonly number[] = [0, 0, 1, 2, 0, 3];

const skinTone = (skin: number): number => (0.2 + ((skin - 0.27) / 0.46) * 0.44) / 0.62;
const byWho = (list: readonly { readonly who: Who }[]): Record<Who, number[]> => {
  const found: Record<Who, number[]> = { man: [], woman: [], child: [] };
  list.forEach((entry, i) => found[entry.who].push(i));
  return found;
};
const HEADS = byWho(TABLE.heads);
const BODIES = byWho(TABLE.bodies);

export function folkFor(round: number, seats: Seats): Folk {
  const random = createRandom(9_000 + round * 131);
  const { count, feet, stand } = seats;
  const folk: Folk = { count, head: new Uint8Array(count), body: new Uint8Array(count), table: new Float32Array(count * FOLK_WIDE * 4) };
  /** Of a few faces drawn at random, the one whose last twin sits farthest away. Good enough stops the search. */
  const pick = (from: readonly number[], taken: Uint8Array, seat: number, apart: number): number => {
    let [best, farthest] = [from[0] ?? 0, -1];
    for (let i = 0; i < TRIES && farthest < apart; i++) {
      const wanted = from[Math.floor(random() * from.length)] ?? 0;
      let near = Infinity;
      for (let j = 0; j < seat; j++) if (taken[j] === wanted) near = Math.min(near, Math.hypot((feet[j * 4] ?? 0) - (feet[seat * 4] ?? 0), ((feet[j * 4 + 1] ?? 0) - (feet[seat * 4 + 1] ?? 0)) * 1.4));
      if (near > farthest) [best, farthest] = [wanted, near];
    }
    return best;
  };
  for (let i = 0; i < count; i++) {
    const draw = random();
    const who: Who = draw < 0.13 ? "child" : draw < 0.55 ? "woman" : "man";
    const head = pick(HEADS[who], folk.head, i, FACE_APART);
    const body = pick(BODIES[who], folk.body, i, OUTFIT_APART);
    [folk.head[i], folk.body[i]] = [head, body];
    const [tone, plate] = SHIRTS[Math.floor(random() * SHIRTS.length)] ?? [0.2, 0];
    const size = (who === "child" ? 0.82 : who === "woman" ? 0.96 : 1.03) * (0.95 + random() * 0.11);
    const lift = (who === "child" ? 0.1 : 0) + random() * 0.09;
    const deep = stand[i * 4 + 3] ?? 0;
    const lit = (0.74 - deep * 0.4) * (0.72 + random() * 0.5);
    folk.table.set([
      feet[i * 4] ?? 0, feet[i * 4 + 1] ?? 0, feet[i * 4 + 2] ?? 0, feet[i * 4 + 3] ?? 0,
      stand[i * 4] ?? 0, stand[i * 4 + 1] ?? 1, stand[i * 4 + 2] ?? 0, size,
      tone, plate, HATS[Math.floor(random() * HATS.length)] ?? 0, skinTone(TABLE.heads[head]?.skin ?? 0.5),
      lit, deep, random(), lift,
    ], i * FOLK_WIDE * 4);
  }
  return folk;
}
