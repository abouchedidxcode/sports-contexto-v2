import { arm, flying, gripped, heldAt, loose, near, onCourt, plant, stood, type Hand } from "../goals";
import type { Recipe } from "../recipe";
import { thrownDown } from "./flights";
import { ABOVE, SIDES, type Hands } from "./holds";
import { easy } from "./parts";

/**
 * The tallest man in the building does not jump. He backs up one step, looks at the rim, looks at us, stands on his toes and puts it in.
 * Smaller people who try this do have to leave the floor.
 */
export const tiptoe: Recipe = {
  name: "tiptoe", like: "slam", still: 13, steps: 33, loop: false, travels: true, beats: { leave: 10, slam: 16, land: 20 },
  write(page, { rim }) {
    const { leg: long } = page;
    const deep = rim[2] + 0.42 + 0.27;
    const [left, right] = [[0.2 * long + 0.06, deep + 0.04], [-0.24 * long - 0.04, deep - 0.06]] as const;
    /** The fingers stay where they let go of it, as if he had put a cake on a shelf. */
    const letGo = (high: number, wide: number): Hands => {
      const hand = (side: 1 | -1): Hand => onCourt([side * wide, rim[1] + high, rim[2] + 0.28], { fingers: [-0.1, 0.35, -0.95], palm: [-0.45, -0.85, -0.2], elbow: [1, -0.15, 0.3], shape: "open" });
      return { L: hand(1), R: hand(-1) };
    };
    page.key(0, {
      hips: [0.09, 0.91, 0], pelvis: [10, 6, -6], chest: [16, 9, 3], head: [4, 5, 2], footL: plant(0.2, 0.02, 18), footR: plant(0.4, 0.06, 34),
      ball: gripped(-0.05, -0.05, 0.6), ...SIDES,
    });
    /* Where is it? Up there, behind him. One heavy step back, and another one. */
    page.key(2, { hips: [0.06, 0.9, 0], pelvis: [-2, 5, -2], chest: [-22, 4, -4], head: [-24, -10, -8], ball: gripped(-0.16, 0.05, 0.56) }, "out");
    page.stay(2, "footR", 20);
    page.stay(4, "footL", 24, 10);
    page.key(4, { hips: [0.02, 0.9, 0.02], pelvis: [-6, 6, -3], footR: stood(right[0], right[1], 24, 10) }, "even");
    page.hold(2, 4, "head");
    page.from(0, deep);
    page.key(6, { hips: [-0.05, 0.9, 0], pelvis: [-2, 7, 4], chest: [-8, 7, 0], head: [-12, -7, -3], footR: stood(right[0], right[1], 24), footL: stood(left[0], left[1], 20, 8), ball: gripped(-0.3, 0.3, 0.55) }, "both");
    /* Knees, a little. He is not going to need more. */
    page.key(8, { hips: [0, 0.86, -0.02], lift: 0, pelvis: [0, 12, 0], chest: [-4, 14, 0], head: [-6, -4, 0], footL: stood(left[0], left[1], 20), ball: gripped(-0.42, 0.66, 0.5), ...SIDES }, "both");
    page.key(9, { ball: gripped(-0.4, 1.15, 0.36) }, "even");
    page.key(10, {
      hips: [0, 0.998, 0], lift: 0, pelvis: [0, -2, 0], chest: [-2, -6, 0], head: [-6, -7, 0], footL: stood(...left, 20, 30), footR: stood(...right, 24, 30), ball: gripped(-0.1, page.over(0.94), 0.2, 20), ...ABOVE,
    }, "both");
    /* On his toes, the ball above the ring. And now he takes his time. */
    page.key(11, { ball: heldAt([-0.04, rim[1] + 0.6, rim[2] + 0.26], 20) }, "out");
    page.key(13, { chest: [2, -5, 0], head: [2, 4, 2], ball: heldAt([-0.02, rim[1] + 0.6, rim[2] + 0.24], 24) }, "both");
    const up = Math.max(0, page.liftFor(13, "R", 0.97), page.liftFor(13, "L", 0.97));
    page.key(11, { lift: up }, "out");
    page.key(15, { lift: up, ball: heldAt([0, rim[1] + 0.57, rim[2] + 0.2], 26), chest: [2, -5, 0], ...ABOVE }, "both");
    page.key(16, { hips: [0, 0.985, 0], pelvis: [0, 4, 0], chest: [0, 5, 0], head: [0, 5, 0], ball: loose([0, rim[1] + 0.06, rim[2] + 0.06], 40), footL: stood(...left, 20, 22), footR: stood(...right, 24, 22), ...letGo(0.27, 0.27) }, "in");
    if (up > 0.02) for (const step of [11, 15, 16, 18]) page.key(step, { footL: flying(0.14, -0.93, 0.02, 34), footR: flying(0.16, -0.95, -0.03, 34) }, "both");
    const low = Math.max(0, page.liftFor(16, "R", 0.97));
    page.key(16, { lift: low }, "in");
    if (low < 0.03) for (const step of [16, 18]) page.key(step, { footL: stood(...left, 20, 22), footR: stood(...right, 24, 22) }, "both");
    page.key(18, { hips: [0, 0.96, 0], lift: low * 0.72, chest: [0, 7, 0], head: [0, 7, 1], ...letGo(0.24 - low * 0.28, 0.33) }, "both");
    page.key(20, { hips: [0.02, 0.94, 0], lift: 0, pelvis: [0, 3, -2], chest: [0, 3, 1], footL: stood(...left, 20), footR: stood(...right, 24), L: arm([0.66, 0.4, 0.6], [0.4, 0.75, 0.5], { shape: "open" }), R: arm([0.66, 0.4, 0.6], [0.4, 0.75, 0.5], { shape: "open" }) }, "both");
    /* Two steps back to us, brushing one hand off against the other. That was that. */
    const over = { fingers: [-0.55, -0.35, 0.75], palm: [-0.5, -0.8, -0.2], shape: "flat" } as const;
    const under = { fingers: [-0.55, 0.1, 0.8], palm: [-0.5, 0.8, 0], shape: "flat" } as const;
    page.stay(22, "footR", 6);
    page.key(23, { hips: [-0.02, 0.94, 0.02], pelvis: [-6, 4, 3], chest: [6, 6, 0], head: [4, 5, 1], footL: easy.footL, L: near(-0.04, -0.52, 0.66, over), R: near(0.1, -0.66, 0.74, under) }, "both");
    page.stay(24, "footR", 26);
    page.key(25, { L: near(0.12, -0.64, 0.7, over), R: near(-0.06, -0.54, 0.7, under) }, "both");
    page.from(0, 0);
    page.key(26, { hips: [0.05, 0.95, 0], pelvis: [-10, 1, 5], chest: [12, 3, -4], head: [3, 4, 2], footR: easy.footR }, "both");
    page.key(27, { L: near(-0.04, -0.52, 0.66, over), R: near(0.1, -0.66, 0.74, under) }, "both");
    page.key(32, easy, "both");
    thrownDown(page, rim, 17, 32, 0.03);
  },
};
