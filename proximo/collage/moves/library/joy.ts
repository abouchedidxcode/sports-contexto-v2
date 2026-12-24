import { arm, dangle, leg, near, onHip, plant, swing, type Hand } from "../goals";
import type { Recipe } from "../recipe";
import type { Key } from "../track";
import { easy } from "./parts";

/** What people do when it went in. Each one: wind up, do it, let it ring. */

const open = { shape: "open", still: true } as const;
const fistful = { shape: "fist", still: true } as const;
const wide = (left: number, right: number): Pick<Key, "footL" | "footR"> => ({ footL: plant(left, 0.04, 24), footR: plant(right, 0, 26) });
/** An uppercut into the air, one knee up, and the elbow slammed down behind it. */
export const fist: Recipe = {
  name: "fist", still: 11, steps: 20, loop: false,
  write(page) {
    page.key(0, easy);
    page.key(3, {
      hips: [0.05, 0.74, 0], pelvis: [14, 20, 0], chest: [30, 26, 8], head: [4, 4, 2], footL: plant(0.36, 0.04, 26), footR: plant(0.4, -0.02, 28, 14),
      R: arm([0.62, -0.7, -0.35], [0.35, -0.55, 0.75], fistful), L: arm([0.55, -0.2, 0.8], [0.1, 0.35, 0.95], fistful),
    }, "out");
    page.key(5, { lift: 0, R: arm([0.9, -0.2, 0.3], [0.3, 0.2, 0.95], fistful) }, "both");
    page.key(6, {
      hips: [0.02, 1, 0], lift: 0.12, pelvis: [-10, -4, 5], chest: [-18, -9, 9], head: [-6, -10, 3], footL: leg(swing(-6, 4), swing(-18, 2), 44), footR: leg(swing(84, 14), swing(-22), 20),
      R: arm([0.86, 0.42, 0.25], [0.12, 0.98, 0.1], fistful), L: arm([0.85, -0.5, -0.1], [0.45, -0.2, 0.85], fistful),
    }, "in");
    page.key(7, { lift: 0.14, R: arm([0.8, 0.58, 0.18], [0.05, 0.99, 0.02], fistful) }, "out");
    page.key(9, {
      hips: [0.03, 0.8, 0], lift: 0, pelvis: [-6, 14, -2], chest: [-14, 20, -7], head: [-2, 6, -4], shrug: [4, 10], ...wide(0.3, 0.44),
      R: arm([0.72, -0.62, -0.1], [0.12, 0.8, 0.62], fistful), L: arm([0.8, -0.6, -0.1], [0.45, -0.5, 0.75], fistful),
    }, "in");
    page.key(10, { hips: [0.03, 0.82, 0], chest: [-14, 17, -7], R: arm([0.74, -0.62, -0.1], [0.14, 0.88, 0.5], fistful) }, "out");
    page.hold(10, 14);
    page.key(17, { hips: [-0.06, 0.94, 0], pelvis: [-10, 0, 5], chest: [6, -5, -4], head: [2, -5, 2], shrug: [0, 0], R: arm([0.62, -0.75, -0.1], [0.2, 0.55, 0.8], fistful), L: dangle(-8, 22, 24, { shape: "fist" }) }, "both");
  },
};

/** One fist on the handlebar. `turn` is how far the throttle is open: the wrist rolls back and the elbow drops. */
const bar = (out: number, up: number, turn: number): Hand =>
  near(out, up, 1.05, { fingers: [-0.55, -0.35 + turn, 0.75 - turn * 0.5], palm: [-0.2, -0.95, -0.3 - turn * 0.6], shape: "fist", elbow: [1, 0.45 - turn * 1.1, -0.2] });
/** He sits on it, both hands on the handlebar, and opens the throttle three times. */
export const rev: Recipe = {
  name: "rev", like: "flex", still: 10, steps: 28, loop: false,
  write(page) {
    page.key(0, easy);
    const seat: Key = { hips: [0, 0.74, -0.1], pelvis: [-6, 20, 0], chest: [-10, 26, 0], head: [-3, 3, 0], shrug: [10, 10], ...wide(0.46, 0.46), L: bar(0.78, 0.02, 0), R: bar(0.78, 0.02, 0) };
    page.key(3, seat, "out");
    for (const at of [5, 10, 15]) {
      const last = at === 15;
      page.key(at, { hips: [-0.04, 0.8, -0.16], pelvis: [-10, 8, 3], chest: [-22, 2, -9], head: [-6, -9, -5], shrug: [4, 0], R: bar(0.86, -0.02, 1), L: bar(0.74, 0.12, 0) }, "in");
      page.hold(at, at + (last ? 3 : 1));
      if (!last) page.key(at + 3, seat, "both");
    }
    page.key(20, { hips: [0.02, 0.98, 0], pelvis: [6, -4, -3], chest: [10, -9, 5], head: [2, -9, 2], shrug: [0, 0], L: arm([0.85, 0.4, 0.2], [0.75, 0.65, 0.1], open), R: arm([0.85, 0.35, 0.2], [0.8, 0.6, 0.1], open) }, "both");
    page.hold(20, 24);
    page.key(27, { ...easy, chest: [12, -4, -6] }, "both");
  },
};

const up = { fingers: [0.8, 0.25, 0.5], palm: [0.05, 1, 0.3], shape: "open", still: true } as const;
/** "I don't know either." */
export const shrug: Recipe = {
  name: "shrug", still: 8, steps: 22, loop: false,
  write(page) {
    page.key(0, easy);
    page.key(2, { hips: [-0.06, 0.92, 0], pelvis: [-6, 4, 4], chest: [6, 8, -3], head: [2, 6, 0], shrug: [-6, -6], L: arm([0.42, -0.88, 0.1], [0.2, -0.6, 0.75], open), R: arm([0.42, -0.88, 0.1], [0.2, -0.6, 0.75], open) }, "out");
    page.key(5, {
      hips: [0.09, 0.955, 0], pelvis: [10, -2, -6], chest: [-12, -5, 7], head: [-4, -3, 12], shrug: [18, 16], footL: plant(0.16, 0, 20), footR: plant(0.42, 0.1, 38),
      L: arm([0.52, -0.82, 0.12], [0.78, 0.1, 0.6], up), R: arm([0.5, -0.84, 0.12], [0.8, 0.22, 0.55], up),
    }, "in");
    page.key(7, { shrug: [14, 12], head: [-4, -1, 9], L: arm([0.5, -0.84, 0.12], [0.8, 0, 0.6], up), R: arm([0.48, -0.86, 0.12], [0.82, 0.1, 0.55], up) }, "out");
    page.hold(7, 13);
    page.key(17, { ...easy, footL: plant(0.16, 0, 20), footR: plant(0.42, 0.1, 38), hips: [0.1, 0.955, 0], pelvis: [10, 0, -6], chest: [-12, -2, 5], head: [-3, -1, -2] }, "both");
  },
};

/** Small, from the hips, hands at the seams, and a nod on the way up. */
export const bow: Recipe = {
  name: "bow", still: 10, steps: 26, loop: false,
  write(page) {
    page.key(0, easy);
    page.key(4, { hips: [0, 0.975, 0], pelvis: [0, 0, 0], chest: [0, -4, 0], head: [0, -3, 0], footL: plant(0.17, 0, 14), footR: plant(0.17, 0, 14), L: arm(swing(2, 12), swing(6, 6), { shape: "flat" }), R: arm(swing(2, 12), swing(6, 6), { shape: "flat" }) }, "both");
    page.key(8, { hips: [0, 0.97, -0.1], pelvis: [0, 26, 0], chest: [0, 40, 0], head: [0, 30, 0], L: arm(swing(22, 10), swing(26, 6), { shape: "flat" }), R: arm(swing(22, 10), swing(26, 6), { shape: "flat" }) }, "both");
    page.hold(8, 13);
    page.key(17, { hips: [0, 0.975, 0], pelvis: [0, 1, 0], chest: [0, 0, 0], head: [0, 0, 0], L: arm(swing(2, 13), swing(8, 6)), R: arm(swing(2, 13), swing(8, 6)) }, "both");
    page.key(19, { head: [0, 9, 2] }, "both");
    page.key(21, { head: [0, -1, 1] }, "both");
    page.key(25, { ...easy, R: onHip() }, "both");
  },
};
