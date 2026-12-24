import { arm, dangle, leg, near, onHip, onThigh, plant, swing, type Hand } from "../goals";
import type { Recipe } from "../recipe";
import type { Key } from "../track";
import { easy } from "./parts";
import { onLeft, onRight } from "./rest";

/** Celebrations that say something, without a word. Each of them belongs to somebody everybody knows from it. */

const open = { shape: "open", still: true } as const;
const fistful = { shape: "fist", still: true } as const;
const pointing = { shape: "point", still: true } as const;
const both = (hand: Hand): Pick<Key, "L" | "R"> => ({ L: hand, R: hand });

/** Both fingers at somebody who is sitting down now. */
export const point: Recipe = {
  name: "point", still: 6, steps: 24, loop: false,
  write(page) {
    const there = (more: number): Pick<Key, "L" | "R"> => ({
      R: arm([0.86, -0.3 - more * 0.1, 0.42], [0.8, -0.42 - more * 0.12, 0.44], { ...pointing, fingers: [0.8, -0.45, 0.42] }), L: arm([-0.05, -0.5, 0.86], [-0.72, -0.48, 0.5], { ...pointing, fingers: [-0.8, -0.45, 0.42] }),
    });
    page.key(0, easy);
    page.key(3, { hips: [0.12, 0.84, -0.04], pelvis: [14, 8, -5], chest: [24, 4, 8], head: [2, -4, 5], footL: plant(0.4, 0.02, 34), footR: plant(0.42, 0.06, 34, 20), R: arm([0.5, -0.6, 0.6], [-0.3, 0.75, 0.6], pointing), L: arm([0.86, -0.4, 0.2], [0.3, 0.85, 0.4], pointing) }, "out");
    page.key(5, { hips: [-0.12, 0.74, 0.02], pelvis: [-16, 20, 4], chest: [-26, 26, -10], head: [-12, 3, -7], footR: plant(0.66, 0.12, 48), footL: plant(0.42, 0, 22, 16), ...there(0) }, "in");
    page.key(6, { hips: [-0.14, 0.72, 0.02], ...there(1) }, "out");
    page.hold(6, 9);
    page.key(10, { chest: [-22, 20, -8], ...there(-1) }, "out");
    page.key(12, { hips: [-0.15, 0.71, 0.02], chest: [-27, 27, -11], ...there(1) }, "in");
    page.hold(12, 16);
    page.key(20, { hips: [-0.06, 0.92, 0], pelvis: [-10, 4, 4], chest: [0, 2, -3], head: [-3, -1, 0], footR: easy.footR, L: dangle(4, 20, 30), R: arm([0.55, -0.8, 0.15], [0.3, -0.75, 0.5], { shape: "relaxed" }) }, "both");
    page.key(23, easy, "both");
  },
};

/** Knee up, foot down, and both palms press the noise into the floor. */
export const silencer: Recipe = {
  name: "silencer", like: "flex", still: 6, steps: 28, loop: false,
  write(page) {
    const lid = { shape: "flat", still: true, palm: [0, -1, 0], fingers: [0.1, 0, 1] } as const;
    const press = both(arm([0.62, -0.76, 0.05], [0.42, -0.5, 0.75], lid));
    const lifted = both(arm([0.86, 0, 0.35], [0.25, 0.15, 0.95], lid));
    const stomp = (side: 1 | -1): Key => ({ hips: [0.06 * side, 0.92, 0], pelvis: [6 * side, 10, -5 * side], chest: [8 * side, 20, 5 * side], head: [2 * side, 0, 3 * side], shrug: [8, 8], ...press });
    page.key(0, easy);
    page.key(3, { hips: [0.04, 0.96, 0], pelvis: [2, -4, -2], chest: [4, -9, 2], head: [0, -5, 0], shrug: [10, 10], footL: plant(0.2, 0, 20), footR: plant(0.28, 0, 24, 26), ...lifted }, "out");
    page.key(5, { ...stomp(1), footL: plant(0.16, 0, 18), footR: leg(swing(82, 16), swing(-6, 4), 6) }, "in");
    page.hold(5, 6);
    page.key(8, { hips: [-0.05, 0.86, 0], pelvis: [-4, 8, 2], chest: [-4, 8, -2], footR: plant(0.3, 0.02, 26), ...lifted }, "in");
    page.key(10, { ...stomp(-1), footR: plant(0.18, 0, 20), footL: leg(swing(82, 16), swing(-6, 4), 6) }, "in");
    page.hold(10, 11);
    page.key(13, { hips: [0, 0.76, -0.08], pelvis: [0, 20, 0], chest: [0, 24, 0], head: [0, 2, 0], footR: plant(0.46, 0, 30), footL: plant(0.46, 0.02, 30), ...lifted }, "in");
    page.key(15, { hips: [0, 0.68, -0.1], pelvis: [0, 24, 0], chest: [0, 34, 0], head: [0, 2, 0], shrug: [0, 0], ...both(arm([0.66, -0.72, 0.2], [0.35, -0.72, 0.6], lid)) }, "in");
    page.hold(15, 19);
    page.key(23, { ...onRight(0.08, 0.46), chest: [10, -7, -4], head: [2, -5, 2], ...both(arm([0.66, -0.74, 0], [0.5, -0.8, 0.3], { shape: "flat", still: true, palm: [0, -1, 0], fingers: [0.4, 0, 0.9] })) }, "both");
    page.key(27, easy, "both");
  },
};

/** This. Is. His house. */
export const myHouse: Recipe = {
  name: "myHouse", like: "point", still: 6, steps: 26, loop: false,
  write(page) {
    const floor = (deep: number): Pick<Key, "L" | "R"> => both(arm([0.56, -0.74 - deep * 0.1, 0.42], [0.1, -0.86, 0.42], { ...pointing, fingers: [-0.05, -1, 0.25], palm: [-0.3, 0, -1] }));
    const cocked = both(arm([0.8, 0.05, 0.4], [0.25, 0.85, 0.35], pointing));
    page.key(0, easy);
    page.key(3, { hips: [0, 0.97, 0], pelvis: [0, -6, 0], chest: [6, -14, 2], head: [0, -8, 0], shrug: [8, 8], footL: plant(0.36, 0.02, 28), footR: plant(0.36, 0, 28, 20), ...cocked }, "out");
    page.key(5, { hips: [0, 0.74, -0.08], pelvis: [0, 24, 0], chest: [-4, 32, -2], head: [0, -2, 0], shrug: [0, 0], footR: plant(0.42, 0, 30), footL: plant(0.42, 0.02, 30), ...floor(0) }, "in");
    page.key(6, { hips: [0, 0.72, -0.08], chest: [-4, 35, -2], ...floor(1) }, "out");
    page.hold(6, 8);
    page.key(10, { hips: [0.03, 0.88, 0], pelvis: [6, 4, -2], chest: [14, 2, 5], head: [2, -4, 2], shrug: [8, 8], ...cocked }, "both");
    page.key(12, { hips: [0.02, 0.7, -0.08], pelvis: [6, 26, -2], chest: [12, 36, 4], head: [3, -4, 2], shrug: [0, 0], ...floor(1) }, "in");
    page.key(14, { head: [3, 5, 2] }, "in");
    page.key(16, { head: [3, -4, 2] }, "both");
    page.hold(12, 18, "hips", "pelvis", "chest", "footL", "footR", "handL", "handR");
    page.key(22, { ...onRight(0.1, 0.44), chest: [8, -4, -5], head: [2, -4, 2], L: arm([0.62, -0.75, 0.1], [0.45, -0.75, 0.45], fistful), R: arm([0.62, -0.75, 0.1], [0.45, -0.75, 0.45], fistful) }, "both");
    page.key(25, easy, "both");
  },
};

/** A hand that talks all the time, and hips that agree. */
export const yap: Recipe = {
  name: "yap", like: "wave", still: 5, steps: 28, loop: false,
  write(page) {
    const beak = (wide: boolean, up = 0): Hand => arm([0.66, -0.6 + up * 0.2, 0.4], [0.5, 0.72 + up * 0.2, 0.42], { shape: wide ? "hold" : "flat", still: true, fingers: [1, wide ? 0.25 : 0, 0.12], palm: [0, -1, 0.15] });
    page.key(0, easy);
    page.key(3, { ...onLeft(0.14, 0.48), chest: [-20, -5, 8], head: [-10, -5, -6], L: onHip(), R: beak(false) }, "out");
    for (let word = 0; word < 6; word++) {
      const at = 4 + word * 3;
      page.key(at, { R: beak(true, word % 2), head: [-10, -5, -8] }, "in");
      page.hold(at, at + 1, "handR", "head");
      page.key(at + 2, { R: beak(false, word % 2), head: [-10, -3, -4] }, "in");
      if (word === 2) page.key(at, { ...onRight(0.1, 0.42), chest: [-8, 0, -4], head: [-10, -3, 2] }, "both");
      if (word === 4) page.key(at, { ...onLeft(0.14, 0.48), chest: [-20, -5, 8] }, "both");
    }
    page.key(24, { ...onRight(0.05, 0.42), chest: [6, -3, -3], head: [0, -2, 0], L: dangle(-2, 19, 26), R: arm([0.6, -0.78, 0.15], [0.35, -0.5, 0.75], { shape: "relaxed" }) }, "both");
    page.key(27, easy, "both");
  },
};

/** Cannot hear you. */
export const ear: Recipe = {
  name: "ear", still: 6, steps: 28, loop: false,
  write(page) {
    const cup = { shape: "flat", rides: true, behind: true, fingers: [-0.15, 1, 0.1], palm: [0.1, 0, 1], elbow: [1, 0.1, 0] } as const;
    page.key(0, easy);
    page.key(3, { hips: [0.06, 0.93, 0], pelvis: [10, 4, -3], chest: [18, 6, 4], head: [6, 2, 4], footL: plant(0.24, 0, 24), footR: plant(0.42, 0.06, 40, 20), R: arm([0.8, 0.1, 0.3], [0.5, 0.7, 0.4], open), L: dangle(-6, 24, 26) }, "out");
    page.key(6, { hips: [-0.17, 0.9, 0], pelvis: [-14, 6, 6], chest: [-12, 9, -19], head: [-6, 0, -9], shrug: [0, 8], footR: plant(0.5, 0.06, 44), footL: plant(0.3, 0, 18, 28), R: near(0.66, 0.86, 0.12, cup), L: arm([0.86, -0.42, -0.1], [0.75, -0.5, 0.35], open) }, "both");
    page.hold(6, 11);
    page.nudge(9, { hips: [-0.02, -0.008, 0], chest: [0, 1.5, -2] }, "both");
    page.key(15, { hips: [0.17, 0.9, 0], pelvis: [14, 6, -6], chest: [12, 9, 19], head: [6, 0, 9], shrug: [8, 0], footL: plant(0.5, 0.06, 44), footR: plant(0.3, 0, 18, 28), L: near(0.66, 0.86, 0.12, cup), R: arm([0.86, -0.42, -0.1], [0.75, -0.5, 0.35], open) }, "both");
    page.hold(15, 21);
    page.nudge(18, { hips: [0.02, -0.008, 0], chest: [0, 1.5, 2] }, "both");
    page.key(24, { ...onRight(0.02, 0.42), chest: [6, -2, -2], head: [2, -3, 0], shrug: [0, 0], L: dangle(-2, 20, 28), R: dangle(2, 20, 28) }, "both");
    page.key(27, easy, "both");
  },
};

/** One finger at the side of the head: it was all planned up here. */
export const temple: Recipe = {
  name: "temple", like: "point", still: 6, steps: 24, loop: false,
  write(page) {
    const tap = (off: number): Hand => near(0.78 + off, 0.98 + off * 0.3, 0.3, { shape: "point", fingers: [-1, 0.12, -0.1], palm: [0, -0.5, 0.8], elbow: [0.9, -0.8, 0.2] });
    page.key(0, easy);
    page.key(3, { ...onLeft(0.12, 0.44), chest: [-10, 2, 6], head: [-4, 2, -3], L: onHip(), R: near(0.95, 0.5, 0.6, { shape: "point", fingers: [-0.6, 0.6, 0.3], elbow: [0.9, -0.8, 0.2] }) }, "out");
    page.key(5, { R: tap(0.12), head: [-4, 1, -6] }, "both");
    page.key(6, { R: tap(0), head: [-3, 1, -3] }, "in");
    page.key(8, { R: tap(0.14), head: [-4, 1, -7] }, "out");
    page.key(9, { R: tap(0), head: [-3, 1, -3] }, "in");
    page.hold(9, 13, "handR", "head");
    page.key(15, { chest: [-18, 8, 3], head: [-3, 4, -2], R: arm([0.55, -0.3, 0.75], [0.2, 0.05, 0.98], { ...pointing, fingers: [0, 0.05, 1] }) }, "in");
    page.hold(15, 18);
    page.key(23, easy, "both");
  },
};

/** There is something on his shoulder. Now there is not. */
export const brush: Recipe = {
  name: "brush", like: "shrug", still: 5, steps: 24, loop: false,
  write(page) {
    const sweep = (out: number, up: number): Hand => near(-out, up, 0.5, { shape: "flat", fingers: [-0.85, 0.35, -0.25], palm: [-0.2, -0.75, -0.6], elbow: [0.5, 0.2, 1] });
    page.key(0, easy);
    page.key(3, { ...onRight(0.14, 0.44), chest: [22, -2, -7], head: [14, 3, 8], shrug: [8, 0], L: dangle(-4, 17, 18), R: sweep(0.18, 0.34) }, "out");
    for (const at of [5, 9]) {
      page.key(at, { R: sweep(0.44, 0.42), shrug: [10, 0] }, "in");
      page.key(at + 1, { R: sweep(0.86, 0.5), shrug: [2, 0] }, "in");
      if (at === 5) page.key(at + 3, { R: sweep(0.22, 0.4), shrug: [8, 0] }, "both");
    }
    page.hold(10, 11);
    page.key(14, { ...onRight(0.13, 0.44), chest: [10, -6, -6], head: [2, -5, 4], shrug: [0, 0], R: arm([0.75, -0.6, 0.2], [0.75, 0.2, 0.6], { ...open, palm: [0, 1, 0.3] }) }, "out");
    page.hold(14, 18);
    page.key(23, easy, "both");
  },
};

/** The fingertips are still hot. */
export const blow: Recipe = {
  name: "blow", like: "shrug", still: 6, steps: 24, loop: false,
  write(page) {
    const tips = (front: number, up: number): Hand => near(-0.06, up, front, { shape: "relaxed", fingers: [-0.16, 0.95, -0.2], palm: [-0.1, -0.1, -1], elbow: [0.9, -0.9, 0.3] });
    page.key(0, easy);
    page.key(4, { ...onLeft(0.13, 0.4), chest: [-14, 4, 6], head: [-3, 6, -4], L: onHip(), R: tips(0.72, 0.26) }, "both");
    page.key(6, { head: [-3, 11, -3], chest: [-14, 7, 6], R: tips(0.7, 0.3) }, "out");
    page.hold(6, 9);
    page.key(11, { head: [-5, -6, -5], chest: [-18, -4, 7], R: arm([0.72, -0.55, 0.35], [0.5, 0.72, 0.5], { ...open, fingers: [0.35, 0.95, 0.1], palm: [0, 0, 1] }) }, "in");
    page.key(12, { R: arm([0.74, -0.5, 0.35], [0.62, 0.66, 0.42], { ...open, fingers: [0.55, 0.85, 0.1], palm: [0, 0, 1] }) }, "out");
    page.hold(12, 17);
    page.key(23, easy, "both");
  },
};

/** Shoulders only. The rest of him has nothing to do with it. */
export const shimmy: Recipe = {
  name: "shimmy", like: "rev", still: 6, steps: 28, loop: false,
  write(page) {
    const loose = (up: number): Hand => arm([0.86, -0.42 + up * 0.22, 0.05], [0.5, -0.35 + up * 0.3, 0.8], { shape: "open", palm: [0, -0.6, 0.6] });
    const shake = (side: 1 | -1, size: number): Key => ({ chest: [17 * side * size, -9, 13 * side * size], head: [-4 * side * size, -7, -5 * side * size], shrug: [side > 0 ? -8 : 18, side > 0 ? 18 : -8], L: loose(side > 0 ? -1 : 1), R: loose(side > 0 ? 1 : -1) });
    page.key(0, easy);
    page.key(3, { hips: [-0.03, 0.84, 0.03], pelvis: [-4, 6, 2], chest: [0, 10, 0], head: [0, 2, 0], footL: plant(0.4, 0.06, 28), footR: plant(0.4, 0, 28), L: loose(0), R: loose(0) }, "out");
    for (let beat = 0; beat < 7; beat++) {
      const at = 5 + beat * 2;
      page.key(at, { hips: [-0.03 + beat * 0.01, beat % 2 ? 0.85 : 0.83, 0.05 + beat * 0.006], pelvis: [-3, -6, 0], ...shake(beat % 2 ? 1 : -1, beat === 6 ? 0.7 : 1) }, "both");
    }
    page.key(20, { ...onRight(0.12, 0.46), chest: [16, -9, -8], head: [4, -8, 5], shrug: [0, 0], ...both(arm([0.82, -0.45, 0.2], [0.85, 0.1, 0.5], { ...open, palm: [0, 1, 0.4] })) }, "out");
    page.hold(20, 23);
    page.key(27, easy, "both");
  },
};
