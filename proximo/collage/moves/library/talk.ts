import { arm, dangle, leg, near, onHip, plant, swing, type Hand } from "../goals";
import type { Recipe } from "../recipe";
import type { Key } from "../track";
import { easy, feet, overLeft, overRight, square } from "./parts";

/** Celebrations that say something, without a word. Each of them belongs to somebody everybody knows from it. */

const open = { shape: "open", still: true } as const;
const fistful = { shape: "fist", still: true } as const;
const pointing = { shape: "point", still: true } as const;
const both = (hand: Hand): Pick<Key, "L" | "R"> => ({ L: hand, R: hand });

/** Both fingers at somebody who is sitting down now. */
export const point: Recipe = {
  name: "point", still: 6, steps: 25, loop: false,
  write(page) {
    const there = (more: number): Pick<Key, "L" | "R"> => ({
      R: arm([0.86, -0.3 - more * 0.1, 0.42], [0.8, -0.42 - more * 0.12, 0.44], { ...pointing, fingers: [0.8, -0.45, 0.42] }), L: arm([-0.05, -0.5, 0.86], [-0.72, -0.48, 0.5], { ...pointing, fingers: [-0.8, -0.45, 0.42] }),
    });
    page.key(0, easy);
    page.key(3, { hips: [0.34, 0.86, 0.03], pelvis: [14, 8, -5], chest: [24, 4, 8], head: [2, -4, 5], ...feet(0, 26, 30, 30), R: arm([0.5, -0.6, 0.6], [-0.3, 0.75, 0.6], pointing), L: arm([0.86, -0.4, 0.2], [0.3, 0.85, 0.4], pointing) }, "out");
    page.key(4, { footR: leg(swing(22, 34), swing(-14, 26), 14) }, "out");
    page.key(5, { hips: [-0.08, 0.74, 0.02], pelvis: [-16, 20, 4], chest: [-26, 26, -10], head: [-12, 3, -7], footR: plant(0.62, 0.1, 48), footL: plant(0.42, 0.13, 26, 18), ...there(0) }, "in");
    page.key(6, { hips: [-0.1, 0.72, 0.02], ...there(1) }, "out");
    page.hold(6, 9);
    page.key(10, { chest: [-22, 20, -8], ...there(-1) }, "out");
    page.key(12, { hips: [-0.11, 0.71, 0.02], chest: [-27, 27, -11], ...there(1) }, "in");
    page.hold(12, 16);
    page.key(18, { hips: [0.16, 0.86, 0.04], pelvis: [-8, 10, 2], chest: [-8, 10, -5], footL: feet(0).footL, footR: plant(0.62, 0.1, 48, 24), L: dangle(12, 22, 34), R: arm([0.66, -0.7, 0.25], [0.45, -0.55, 0.65], { shape: "relaxed" }) }, "both");
    page.key(23, easy, "both");
    page.hold(23, 24);
  },
};

/** Knee up, foot down, and both palms press the noise into the floor. */
export const silencer: Recipe = {
  name: "silencer", like: "flex", still: 6, steps: 28, loop: false,
  write(page) {
    const lid = { shape: "flat", still: true, palm: [0, -1, 0.05], fingers: [-0.35, 0, 0.95] } as const;
    const press = both(arm([0.7, -0.7, 0.1], [0.42, -0.72, 0.5], lid));
    const lifted = both(arm([0.92, -0.16, 0.3], [-0.42, 0.05, 0.9], lid));
    const stomp = (side: 1 | -1): Key => ({ lift: 0, pelvis: [6 * side, 10, -5 * side], chest: [8 * side, 20, 5 * side], head: [2 * side, 0, 3 * side], shrug: [8, 8], ...press });
    page.key(0, easy);
    page.key(3, { ...overLeft(-0.04), pelvis: [6, -4, -5], chest: [4, -10, 4], head: [0, -6, 0], shrug: [10, 10], ...feet(0, 30, 24, 24), ...lifted }, "out");
    page.key(5, { hips: [0.38, 0.94, 0.05], ...stomp(1), footL: feet(0, 0, 24).footL, footR: leg(swing(84, 18), swing(-6, 4), 6) }, "in");
    page.hold(5, 6);
    page.key(8, { ...overRight(-0.05), pelvis: [-6, -3, 5], chest: [-4, -8, -3], head: [0, -5, 0], footL: feet(28, 0, 24).footL, footR: feet(0, 0, 40, 24).footR, ...lifted }, "in");
    page.key(10, { hips: [-0.12, 0.94, 0], ...stomp(-1), footR: feet(0, 0, 40, 24).footR, footL: leg(swing(84, 18), swing(-6, 4), 6) }, "in");
    page.hold(10, 11);
    page.key(13, { ...square(0.84), pelvis: [0, 12, 0], chest: [0, 12, 0], head: [0, 0, 0], ...lifted }, "in");
    page.key(15, { hips: [0.155, 0.68, -0.04], pelvis: [0, 24, 0], chest: [0, 34, 0], head: [0, 2, 0], shrug: [0, 0], ...both(arm([0.72, -0.66, 0.2], [0.42, -0.76, 0.5], lid)) }, "in");
    page.hold(15, 19);
    page.key(23, { ...overRight(-0.03), chest: [10, -7, -4], head: [2, -5, 2], ...both(arm([0.66, -0.74, 0], [0.5, -0.8, 0.3], { shape: "flat", still: true, palm: [0, -1, 0], fingers: [0.4, 0, 0.9] })) }, "both");
    page.key(27, easy, "both");
  },
};

/** This. Is. His house. */
export const myHouse: Recipe = {
  name: "myHouse", like: "point", still: 6, steps: 26, loop: false,
  write(page) {
    const floor = (deep: number): Pick<Key, "L" | "R"> => both(arm([0.8, -0.56 - deep * 0.06, 0.2], [0.1, -0.98, 0.16], { ...pointing, fingers: [-0.12, -1, 0.1], palm: [-0.4, 0, -1] }));
    const cocked = both(arm([0.86, 0.12, 0.35], [0.3, 0.9, 0.25], pointing));
    page.key(0, easy);
    page.key(3, { ...square(0.98), pelvis: [0, -6, 0], chest: [6, -14, 2], head: [0, -8, 0], shrug: [8, 8], ...feet(20, 26, 30, 28), ...cocked }, "out");
    page.key(5, { ...square(0.8), pelvis: [0, 16, 0], chest: [-4, 24, -2], head: [0, -2, 0], shrug: [6, 6], ...floor(0) }, "in");
    page.key(6, { hips: [0.155, 0.78, 0], chest: [-4, 27, -2], ...floor(1) }, "out");
    page.hold(6, 8);
    page.key(10, { hips: [0.2, 0.92, 0], pelvis: [6, 2, -2], chest: [14, 0, 5], head: [2, -5, 2], shrug: [8, 8], ...cocked }, "both");
    page.key(12, { hips: [0.18, 0.76, 0], pelvis: [6, 18, -2], chest: [12, 28, 4], head: [3, -4, 2], shrug: [6, 6], ...floor(1) }, "in");
    page.hold(12, 18, "hips", "pelvis", "chest", "footL", "footR", "handL", "handR", "shrug");
    page.key(14, { head: [3, 6, 2] }, "in");
    page.key(16, { head: [3, -4, 2] }, "both");
    page.key(21, { ...overRight(-0.03), chest: [8, -4, -5], head: [2, -4, 2], shrug: [0, 0], ...both(arm([0.66, -0.74, 0.05], [0.45, -0.78, 0.4], fistful)) }, "both");
    page.key(25, easy, "both");
  },
};

/** A hand that talks all the time, and hips that agree. */
export const yap: Recipe = {
  name: "yap", like: "wave", still: 5, steps: 28, loop: false,
  write(page) {
    const beak = (wide: boolean, up = 0): Hand => arm([0.66, -0.6 + up * 0.2, 0.4], [0.5, 0.72 + up * 0.2, 0.42], { shape: wide ? "hold" : "flat", still: true, fingers: [1, wide ? 0.25 : 0, 0.12], palm: [0, -1, 0.15] });
    const [sure, bored] = [{ ...overLeft(0.02), chest: [-20, -5, 8] }, { ...overRight(-0.02), chest: [-6, -1, -5] }] as const;
    page.key(0, easy);
    page.key(3, { ...sure, head: [-10, -5, -6], L: onHip(), R: beak(false) } as Key, "out");
    page.hold(3, 8, "hips", "pelvis", "chest", "footL", "footR");
    page.key(11, bored as Key, "both");
    page.hold(11, 14, "hips", "pelvis", "chest", "footL", "footR");
    page.key(17, sure as Key, "both");
    page.hold(17, 21, "hips", "pelvis", "chest", "footL", "footR");
    for (let word = 0; word < 6; word++) {
      const at = 4 + word * 3;
      page.key(at, { R: beak(true, word % 2), head: [-10, -5, word === 2 || word === 3 ? 1 : -8] }, "in");
      page.hold(at, at + 1, "handR", "head");
      page.key(at + 2, { R: beak(false, word % 2), head: [-10, -3, word === 2 || word === 3 ? 4 : -4] }, "in");
    }
    page.hold(3, 21, "handL");
    page.key(24, { hips: [0.05, 0.945, 0], pelvis: [-4, 0, 3], chest: [6, -3, -3], head: [0, -2, 0], ...feet(), R: arm([0.62, -0.76, 0.15], [0.4, -0.4, 0.8], { shape: "relaxed" }) }, "both");
    page.key(27, easy, "both");
  },
};

/** Cannot hear you. */
export const ear: Recipe = {
  name: "ear", still: 6, steps: 30, loop: false,
  write(page) {
    const cup = { shape: "flat", rides: true, behind: true, fingers: [-0.15, 1, 0.1], palm: [0.1, 0, 1], elbow: [1, 0.1, 0] } as const;
    const wing = arm([0.86, -0.42, -0.1], [0.75, -0.5, 0.35], open);
    page.key(0, easy);
    page.key(3, { hips: [0.3, 0.92, 0.04], pelvis: [10, 4, -3], chest: [18, 6, 4], head: [6, 2, 4], ...feet(0, 28, 26, 34), R: arm([0.8, 0.1, 0.3], [0.5, 0.7, 0.4], open), L: dangle(-6, 24, 26) }, "out");
    page.key(4, { footR: leg(swing(12, 30), swing(-22, 22), 14) }, "out");
    page.key(6, { hips: [-0.14, 0.9, 0], pelvis: [-14, 6, 6], chest: [-12, 9, -19], head: [-6, 0, -9], shrug: [0, 8], footR: plant(0.46, 0.04, 42), footL: plant(0.42, 0.13, 24, 26), R: near(0.66, 0.86, 0.12, cup), L: wing }, "both");
    page.hold(6, 12);
    page.nudge(9, { hips: [-0.02, -0.008, 0], chest: [0, 1.5, -2] }, "both");
    /* And that side? */
    page.key(14, { hips: [0.2, 0.9, 0.04], pelvis: [2, 6, 0], chest: [2, 8, 2], head: [0, 0, 0], footL: feet(0, 0, 36).footL, footR: plant(0.46, 0.04, 34, 30) }, "both");
    page.key(17, { hips: [0.46, 0.9, 0.06], pelvis: [14, 6, -6], chest: [12, 9, 19], head: [6, 0, 9], shrug: [8, 0], ...feet(0, 34, 40, 20), L: near(0.66, 0.86, 0.12, cup), R: wing }, "both");
    page.hold(17, 23);
    page.nudge(20, { hips: [0.02, -0.008, 0], chest: [0, 1.5, 2] }, "both");
    page.key(26, { hips: [0.08, 0.95, 0], pelvis: [-4, 1, 3], chest: [8, -2, -2], head: [2, -3, 0], shrug: [0, 0], ...feet(), ...both(dangle(0, 20, 28)) }, "both");
    page.key(29, easy, "both");
  },
};

/** One finger at the side of the head: it was all planned up here. */
export const temple: Recipe = {
  name: "temple", like: "point", still: 6, steps: 25, loop: false,
  write(page) {
    const tap = (off: number): Hand => near(0.78 + off, 0.98 + off * 0.3, 0.3, { shape: "point", fingers: [-1, 0.12, -0.1], palm: [0, -0.5, 0.8], elbow: [0.9, -0.8, 0.2] });
    page.key(0, easy);
    page.key(3, { ...overLeft(), chest: [-10, 2, 6], head: [-4, 2, -3], L: onHip(), R: near(0.95, 0.5, 0.6, { shape: "point", fingers: [-0.6, 0.6, 0.3], elbow: [0.9, -0.8, 0.2] }) }, "out");
    page.key(5, { R: tap(0.12), head: [-4, 1, -6] }, "both");
    page.key(6, { R: tap(0), head: [-3, 1, -3] }, "in");
    page.key(8, { R: tap(0.14), head: [-4, 1, -7] }, "out");
    page.key(9, { R: tap(0), head: [-3, 1, -3] }, "in");
    page.hold(9, 13, "handR", "head");
    page.hold(3, 13, "hips", "pelvis", "chest", "footL", "footR", "handL");
    /* And off it goes, like a hat being lifted. */
    page.key(15, { chest: [-18, -4, 8], head: [-6, -5, -6], R: arm([0.8, -0.1, 0.35], [0.62, 0.76, 0.2], { ...pointing, fingers: [0.55, 0.85, 0.1], palm: [0, 0, 1] }) }, "out");
    page.hold(15, 18);
    page.hold(3, 18, "handL");
    page.key(23, easy, "both");
    page.hold(23, 24);
  },
};

/** There is something on his shoulder. Now there is not. */
export const brush: Recipe = {
  name: "brush", like: "shrug", still: 5, steps: 24, loop: false,
  write(page) {
    const sweep = (out: number, up: number): Hand => near(-out, up, 0.5, { shape: "flat", fingers: [-0.85, 0.35, -0.25], palm: [-0.2, -0.75, -0.6], elbow: [0.5, 0.2, 1] });
    page.key(0, easy);
    page.key(3, { ...overRight(0.02), chest: [22, -2, -7], head: [14, 3, 8], shrug: [8, 0], L: dangle(-4, 17, 18), R: sweep(0.18, 0.34) }, "out");
    for (const at of [5, 9]) {
      page.key(at, { R: sweep(0.44, 0.42), shrug: [10, 0] }, "in");
      page.key(at + 1, { R: sweep(0.8, 0.5), shrug: [2, 0] }, "in");
      if (at === 5) page.key(at + 3, { R: sweep(0.22, 0.4), shrug: [8, 0] }, "both");
    }
    page.hold(10, 11);
    page.key(13, { R: near(0.3, 0.1, 0.9, { shape: "open", fingers: [0.2, 0.7, 0.6], palm: [0, 0.6, 0.7], elbow: [0.9, -0.7, 0.2] }) }, "in");
    page.key(15, { ...overRight(0.01), chest: [10, -6, -6], head: [2, -5, 4], shrug: [0, 0], R: arm([0.75, -0.6, 0.2], [0.75, 0.2, 0.6], { ...open, palm: [0, 1, 0.3] }) }, "out");
    page.hold(15, 18);
    page.key(23, easy, "both");
  },
};

/** The fingertips are still hot. */
export const blow: Recipe = {
  name: "blow", like: "shrug", still: 6, steps: 24, loop: false,
  write(page) {
    const tips = (front: number, up: number): Hand => near(-0.06, up, front, { shape: "relaxed", fingers: [-0.16, 0.95, -0.2], palm: [-0.1, -0.1, -1], elbow: [0.9, -0.9, 0.3] });
    page.key(0, easy);
    page.key(4, { ...overLeft(), chest: [-14, 4, 6], head: [-3, 6, -4], L: onHip(), R: tips(0.72, 0.26) }, "both");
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
    page.key(3, { ...square(0.84), pelvis: [-4, 6, 2], chest: [0, 10, 0], head: [0, 2, 0], L: loose(0), R: loose(0) }, "out");
    for (let beat = 0; beat < 7; beat++) {
      const at = 5 + beat * 2;
      page.key(at, { ...square(beat % 2 ? 0.85 : 0.83, beat * 0.012 - 0.03), pelvis: [-3, -6, 0], ...shake(beat % 2 ? 1 : -1, beat === 6 ? 0.7 : 1) }, "both");
    }
    page.key(20, { ...overRight(0.01), chest: [16, -9, -8], head: [4, -8, 5], shrug: [0, 0], ...both(arm([0.82, -0.45, 0.2], [0.85, 0.1, 0.5], { ...open, palm: [0, 1, 0.4] })) }, "out");
    page.hold(20, 23);
    page.key(27, easy, "both");
  },
};
