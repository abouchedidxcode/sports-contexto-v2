import { between, seeded, type Point } from "../../draw";

/** A burst of torn paper behind the board of the final: long rays of two colours, every edge ripped. */
export interface Ray { outline: readonly Point[]; first: boolean }

const COUNT = 15;
const [MIDDLE_X, MIDDLE_Y] = [0, 3.36];

const ripped = (from: Point, to: Point, seed: string): Point[] => {
  const random = seeded(seed);
  const [dx, dy] = [to[0] - from[0], to[1] - from[1]];
  const long = Math.hypot(dx, dy) || 1;
  return Array.from({ length: 9 }, (_, i): Point => {
    const share = (i + (i === 0 || i === 8 ? 0 : between(random, -0.35, 0.35))) / 8;
    const off = i === 0 || i === 8 ? 0 : between(random, -0.02, 0.02);
    return [from[0] + dx * share - (dy / long) * off, from[1] + dy * share + (dx / long) * off];
  });
};

/** The whole burst as one outline for the scissors, and each ray for the press, a little smaller so that the pale core shows. */
export function burst(): { outline: Point[]; rays: Ray[] } {
  const random = seeded("final rays");
  const outline: Point[] = [];
  const rays: Ray[] = [];
  const at = (turn: number, far: number): Point => [MIDDLE_X + Math.cos(turn) * far * 1.22, MIDDLE_Y + Math.sin(turn) * far];
  for (let i = COUNT - 1; i >= 0; i--) {
    const turn = -0.42 + ((Math.PI + 0.84) * (i + 0.5)) / COUNT;
    const half = ((Math.PI + 0.84) / COUNT) * between(random, 0.37, 0.47);
    const [far, near] = [between(random, 1.86, 2.32), 1.02];
    const [a, b, c, d] = [at(turn + half * 0.62, near), at(turn + half, far), at(turn - half, far * between(random, 0.93, 1.05)), at(turn - half * 0.62, near)];
    const sides = [...ripped(a, b, `ray${i}a`), ...ripped(b, c, `ray${i}b`).slice(1), ...ripped(c, d, `ray${i}c`).slice(1)];
    outline.push(...sides);
    rays.push({ outline: sides, first: i % 2 === 0 });
  }
  outline.push([0.9, 2.7], [-0.9, 2.7]);
  return { outline, rays };
}
