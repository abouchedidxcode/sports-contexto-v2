import { RIM_RADIUS } from "../../contract";
import { arm, leg, stood, swing, type Foot, type Hand } from "../goals";
import { clamp } from "../math";
import type { Call, Page, Recipe } from "../recipe";
import { GRAVITY, STEP } from "./flights";
import { onRim } from "./holds";
import { landing } from "./parts";

/** On the iron, and off it again. */

/** Both hands on the rim. `side` is the way the legs go: 1 is the right of the picture. Whoever is so tall that the shoes would touch the floor pulls the knees up. */
function dangling(page: Page, { rim }: Call, at: number, side: number, forward: number): number {
  const grip = (aside: number): Hand => onRim(rim, aside);
  page.from(rim[0], rim[2] + RIM_RADIUS + 0.12);
  page.key(at, { hips: [side * 0.17, 0.98, 0], pelvis: [side * 8, -2 - forward * 8, -side * 17], chest: [side * 5, 0, -side * 9], head: [side * 2, -2, side * 3], L: grip(0.22), R: grip(-0.22) });
  const high = Math.max(0.03, page.liftFor(at, "R", 0.94));
  const tucked = clamp(1 - (high - 0.1) / 0.5, 0, 1) * 62;
  const free = (lag: number, out: number): Foot => leg(swing(8 + forward * 14 + tucked + lag, out), swing(-14 + forward * 10 - tucked + lag * 1.6, out * 0.6), 34);
  page.key(at, { lift: high, footL: free(side * 9, 8 + side * 8), footR: free(-side * 9, 8 - side * 8) });
  return high;
}

/** Nobody can make him come down. Swings from side to side, the legs a little late. */
export const hang: Recipe = {
  name: "hang", steps: 24, loop: true, travels: true,
  write(page, call) {
    dangling(page, call, 0, 1, 0);
    dangling(page, call, 6, 0.1, 1);
    dangling(page, call, 12, -1, 0);
    dangling(page, call, 18, -0.1, 0.4);
    page.nudge(6, { hips: [0, -0.012, 0] });
    page.nudge(18, { hips: [0, -0.012, 0] });
  },
};

/** One last swing, lets go with one hand, then with the other, and lands like a cat. */
export const drop: Recipe = {
  name: "drop", like: "hang", steps: 22, loop: false, travels: true, beats: { leave: 6, land: 11 },
  write(page, call) {
    const { rim } = call;
    const [x, z] = [rim[0], rim[2] + RIM_RADIUS + 0.12];
    dangling(page, call, 0, 1, 0);
    dangling(page, call, 3, 0, 1);
    const high = dangling(page, call, 5, -0.5, 0.2);
    /* Gravity decides how early somebody has to let go to be down on time. */
    const off = 11 - Math.min(5.5, Math.sqrt((2 * high) / GRAVITY) / STEP);
    page.key(off - 0.5, { L: onRim(rim, 0.22) }, "both");
    page.key(off, { lift: high, R: onRim(rim, -0.2) }, "both");
    page.key(off + 1.2, { L: arm([0.75, 0.5, 0.4], [0.5, 0.75, 0.4], { shape: "open" }) }, "out");
    page.key(Math.min(10.5, off + 1.8), { R: arm([0.6, 0.78, 0.2], [0.45, 0.88, 0.1], { shape: "open" }) }, "out");
    page.key(11, { lift: 0 }, "in");
    const up = landing(page, { x, z: z + 0.06, touch: 11 });
    page.hold(up, 21);
  },
};
