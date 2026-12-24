import { arm, dangle, leg, near, onHip, plant, swing, type Hand } from "../goals";
import type { Recipe } from "../recipe";
import type { Key } from "../track";
import { easy, feet, overLeft, overRight, square } from "./parts";

/** What people do when it went in. Each one: wind up, do it, let it ring. */

const open = { shape: "open", still: true } as const;
const fistful = { shape: "fist", still: true } as const;

/** An uppercut into the air, one knee up, and the elbow slammed down behind it. */
export const fist: Recipe = {
  name: "fist", still: 11, steps: 20, loop: false,
  write(page) {
    page.key(0, easy);
    page.key(3, {
      ...square(0.74, 0.04), pelvis: [14, 20, 0], chest: [30, 26, 8], head: [4, 4, 2], ...feet(0, 16, 30, 26),
      R: arm([0.62, -0.7, -0.35], [0.35, -0.55, 0.75], fistful), L: arm([0.55, -0.2, 0.8], [0.1, 0.35, 0.95], fistful),
    }, "out");
    page.key(5, { hips: [0.3, 0.92, 0.04], lift: 0, ...feet(34, 50, 30, 26), R: arm([0.9, -0.2, 0.3], [0.3, 0.2, 0.95], fistful) }, "both");
    page.key(6, {
      hips: [0.26, 1, 0.03], lift: 0.12, pelvis: [-10, -4, 5], chest: [-18, -9, 9], head: [-6, -10, 3], footL: leg(swing(-6, 4), swing(-18, 2), 44), footR: leg(swing(84, 14), swing(-22), 20),
      R: arm([0.86, 0.42, 0.25], [0.12, 0.98, 0.1], fistful), L: arm([0.85, -0.5, -0.1], [0.45, -0.2, 0.85], fistful),
    }, "in");
    page.key(7, { lift: 0.14, R: arm([0.8, 0.58, 0.18], [0.05, 0.99, 0.02], fistful) }, "out");
    page.key(9, {
      ...square(0.8), pelvis: [-6, 14, -2], chest: [-14, 20, -7], head: [-2, 6, -4], shrug: [4, 10],
      R: arm([0.72, -0.62, -0.1], [0.12, 0.8, 0.62], fistful), L: arm([0.8, -0.6, -0.1], [0.45, -0.5, 0.75], fistful),
    }, "in");
    page.key(10, { hips: [0.155, 0.82, 0], chest: [-14, 17, -7], R: arm([0.74, -0.62, -0.1], [0.14, 0.88, 0.5], fistful) }, "out");
    page.hold(10, 14);
    page.key(18, { ...easy, R: arm([0.62, -0.75, -0.1], [0.3, 0.1, 0.9], fistful), L: dangle(-8, 22, 24, { shape: "fist" }) }, "both");
  },
};

/** One fist on the handlebar. `turn` is how far the throttle is open: the wrist rolls back and the elbow drops. */
const bar = (out: number, up: number, turn: number): Hand =>
  near(out, up, 1.05, { fingers: [-0.55, -0.35 + turn, 0.75 - turn * 0.5], palm: [-0.2, -0.95, -0.3 - turn * 0.6], shape: "fist", elbow: [1, 0.45 - turn * 1.1, -0.2] });
/** He gets on, one leg over the saddle, both hands on the handlebar, and opens the throttle three times. */
export const rev: Recipe = {
  name: "rev", like: "flex", still: 11, steps: 30, loop: false,
  write(page) {
    const saddle = { footL: feet(0, 0, 30).footL, footR: plant(0.5, 0.06, 34) };
    const seat: Key = { hips: [-0.04, 0.7, 0], pelvis: [-6, 20, 0], chest: [-10, 26, 0], head: [-3, 3, 0], shrug: [10, 10], ...saddle, L: bar(0.78, 0.02, 0), R: bar(0.78, 0.02, 0) };
    page.key(0, easy);
    page.key(2, { hips: [0.34, 0.92, 0.04], pelvis: [6, 4, -10], chest: [2, 12, 5], head: [0, 0, 3], shrug: [4, 4], footL: feet(0, 0, 30).footL, footR: leg([0.72, -0.1, 0.62], [0.35, -0.9, 0.15], 16), L: bar(0.8, 0.02, 0), R: bar(0.8, 0.1, 0) }, "out");
    page.key(4, seat, "in");
    for (const at of [6, 11, 16]) {
      const last = at === 16;
      page.key(at, { hips: [-0.1, 0.77, -0.06], pelvis: [-10, 8, 3], chest: [-22, 2, -9], head: [-6, -9, -5], shrug: [4, 0], R: bar(0.86, -0.02, 1), L: bar(0.74, 0.12, 0) }, "in");
      page.hold(at, at + (last ? 3 : 1));
      if (!last) page.key(at + 3, seat, "both");
    }
    page.key(21, { hips: [0.02, 0.93, 0], pelvis: [6, -4, -3], chest: [10, -9, 5], head: [2, -9, 2], shrug: [0, 0], ...saddle, L: arm([0.85, 0.4, 0.2], [0.75, 0.65, 0.1], open), R: arm([0.85, 0.35, 0.2], [0.8, 0.6, 0.1], open) }, "both");
    page.hold(21, 24);
    page.key(29, easy, "both");
  },
};

const up = { fingers: [0.8, 0.25, 0.5], palm: [0.05, 1, 0.3], shape: "open", still: true } as const;
/** "I don't know either." */
export const shrug: Recipe = {
  name: "shrug", still: 8, steps: 22, loop: false,
  write(page) {
    page.key(0, easy);
    page.key(2, { hips: [0.02, 0.9, 0.02], pelvis: [-6, 4, 4], chest: [6, 8, -3], head: [2, 6, 0], shrug: [-6, -6], ...feet(), L: arm([0.42, -0.88, 0.1], [0.2, -0.6, 0.75], open), R: arm([0.42, -0.88, 0.1], [0.2, -0.6, 0.75], open) }, "out");
    page.key(5, {
      ...overLeft(), chest: [-12, -5, 7], head: [-4, -3, 12], shrug: [18, 16],
      L: arm([0.52, -0.82, 0.12], [0.78, 0.1, 0.6], up), R: arm([0.5, -0.84, 0.12], [0.8, 0.22, 0.55], up),
    }, "in");
    page.key(7, { shrug: [14, 12], head: [-4, -1, 9], L: arm([0.5, -0.84, 0.12], [0.8, 0, 0.6], up), R: arm([0.48, -0.86, 0.12], [0.82, 0.1, 0.55], up) }, "out");
    page.hold(5, 14, "hips", "pelvis", "chest", "footL", "footR");
    page.hold(7, 14, "head", "shrug", "handL", "handR");
    page.key(19, easy, "both");
    page.hold(19, 21);
  },
};

/** Small, from the hips, hands at the seams, and a nod on the way up. */
export const bow: Recipe = {
  name: "bow", still: 10, steps: 27, loop: false,
  write(page) {
    const seam = (front: number): Hand => arm(swing(front, 12), swing(front + 4, 6), { shape: "flat" });
    const heels: Pick<Key, "footL" | "footR"> = { footL: plant(0.13, -0.05, 16), footR: plant(0.11, -0.05, 16) };
    page.key(0, easy);
    /* Heels together. */
    page.key(1, { hips: [-0.1, 0.96, 0], ...feet(20) }, "both");
    page.key(4, { hips: [0.01, 0.975, 0], pelvis: [0, 0, 0], chest: [0, -4, 0], head: [0, -3, 0], ...heels, L: seam(2), R: seam(2) }, "both");
    page.key(8, { hips: [0.01, 0.97, -0.1], pelvis: [0, 26, 0], chest: [0, 40, 0], head: [0, 30, 0], L: seam(22), R: seam(22) }, "both");
    page.hold(8, 13);
    page.key(17, { hips: [0.01, 0.975, 0], pelvis: [0, 1, 0], chest: [0, 0, 0], head: [0, 0, 0], ...heels, L: seam(3), R: seam(3) }, "both");
    page.key(19, { head: [0, 9, 2] }, "both");
    page.key(21, { head: [0, -1, 1], ...heels }, "both");
    page.key(25, easy, "both");
    page.hold(25, 26);
  },
};
