import { arm, dangle, flying, gripped, heldAt, near, plant, stood } from "../goals";
import type { Recipe } from "../recipe";
import { thrownDown } from "./flights";
import { onRim, SIDES } from "./holds";
import { easy } from "./parts";

/**
 * The tallest man in the building does not jump. He backs up one step, looks at the rim, looks at us, stands on his toes and puts it in.
 * Smaller people who try this do have to leave the floor.
 */
export const tiptoe: Recipe = {
  name: "tiptoe", like: "slam", still: 13, steps: 32, loop: false, travels: true, beats: { leave: 10, slam: 16, land: 20 },
  write(page, { rim }) {
    const { leg: long } = page;
    const deep = rim[2] + 0.42 + 0.27;
    const [left, right] = [[0.2 * long + 0.06, deep + 0.04], [-0.24 * long - 0.04, deep - 0.06]] as const;
    const hands = { L: onRim(rim, 0.3, 0.1), R: onRim(rim, -0.3, 0.1) };
    page.key(0, {
      hips: [0.09, 0.91, 0], pelvis: [10, 6, -6], chest: [16, 9, 3], head: [4, 5, 2], footL: plant(0.2, 0.02, 18), footR: plant(0.4, 0.06, 34),
      ball: gripped(-0.05, -0.05, 0.6), ...SIDES,
    });
    /* Where is it? Up there, behind him. */
    page.key(3, { hips: [-0.04, 0.9, 0], pelvis: [-12, 4, 3], chest: [-26, 4, -5], head: [-24, -10, -8], ball: gripped(-0.2, 0.1, 0.55) }, "out");
    page.key(5, { hips: [0.05, 0.91, -0.08], pelvis: [-4, 6, -3], chest: [-12, 6, -4], footR: stood(right[0], right[1], 20) }, "both");
    page.from(0, deep);
    page.key(7, { hips: [-0.03, 0.9, 0], pelvis: [0, 8, 2], chest: [-8, 8, 3], head: [-14, -9, -3], footL: stood(left[0], left[1], 20), ball: gripped(-0.5, 0.45, 0.5) }, "both");
    page.key(8, { hips: [0, 0.89, 0], ball: gripped(-0.62, 1.05, 0.35) }, "even");
    /* On his toes, the ball above the ring. And now he takes his time. */
    page.key(10, {
      hips: [0, 0.998, 0], lift: 0, pelvis: [0, -2, 0], chest: [-2, -6, 0], head: [-6, -7, 0], footL: stood(...left, 20, 30), footR: stood(...right, 24, 30), ball: heldAt([-0.06, rim[1] + 0.62, rim[2] + 0.26], 20),
    }, "both");
    page.key(13, { chest: [2, -5, 0], head: [2, 4, 2], ball: heldAt([-0.02, rim[1] + 0.6, rim[2] + 0.24], 24) }, "both");
    const up = Math.max(0, page.liftFor(13, "R", 0.97), page.liftFor(13, "L", 0.97));
    page.key(8, { lift: 0 }, "both");
    page.key(11, { lift: up }, "out");
    page.key(15, { lift: up, ball: heldAt([0, rim[1] + 0.56, rim[2] + 0.2], 26), chest: [2, -5, 0], ...SIDES }, "both");
    page.key(16, { hips: [0, 0.985, 0], pelvis: [0, 4, 0], chest: [0, 5, 0], head: [0, 5, 0], ball: heldAt([0, rim[1] + 0.02, rim[2] + 0.14], 40), footL: stood(...left, 20, 22), footR: stood(...right, 24, 22) }, "in");
    const low = Math.max(0, page.liftFor(16, "R", 0.97));
    page.key(16, { lift: low, ...hands }, "in");
    page.key(18, { hips: [0, 0.95, 0], lift: low * 0.7, chest: [0, 8, 0], head: [0, 7, 1], ...hands }, "both");
    if (low > 0.05) for (const step of [11, 15, 16, 18]) page.key(step, { footL: flying(0.14, -0.93, 0.02, 34), footR: flying(0.16, -0.95, -0.03, 34) }, "both");
    page.key(20, { hips: [0, 0.95, 0], lift: 0, pelvis: [0, 3, 0], chest: [0, 3, 0], footL: stood(...left, 20), footR: stood(...right, 24), L: arm([0.62, 0.62, 0.45], [0.5, 0.8, 0.3], { shape: "open" }), R: arm([0.62, 0.62, 0.45], [0.5, 0.8, 0.3], { shape: "open" }) }, "both");
    /* Two steps back to us, brushing one hand off against the other. That was that. */
    page.key(23, { hips: [0.04, 0.94, 0.06], pelvis: [-4, 4, -3], chest: [6, 6, 2], head: [4, 5, 1], footL: easy.footL, L: near(-0.04, -0.52, 0.66, { fingers: [-0.55, -0.35, 0.75], palm: [-0.5, -0.8, -0.2], shape: "flat" }), R: near(0.1, -0.66, 0.74, { fingers: [-0.55, 0.1, 0.8], palm: [-0.5, 0.8, 0], shape: "flat" }) }, "both");
    page.key(25, { L: near(0.12, -0.64, 0.7, { fingers: [-0.55, -0.35, 0.75], palm: [-0.5, -0.8, -0.2], shape: "flat" }), R: near(-0.06, -0.54, 0.7, { fingers: [-0.55, 0.1, 0.8], palm: [-0.5, 0.8, 0], shape: "flat" }) }, "both");
    page.from(0, 0.02);
    page.key(26, { hips: [-0.09, 0.95, 0], pelvis: [-10, 1, 5], chest: [12, 3, -4], head: [3, 4, 2], footR: easy.footR }, "both");
    page.key(27, { L: near(-0.04, -0.52, 0.66, { fingers: [-0.55, -0.35, 0.75], palm: [-0.5, -0.8, -0.2], shape: "flat" }), R: near(0.1, -0.66, 0.74, { fingers: [-0.55, 0.1, 0.8], palm: [-0.5, 0.8, 0], shape: "flat" }) }, "both");
    page.key(31, easy, "both");
    thrownDown(page, rim, 17, 31, 0.03);
  },
};
