import { arm, dangle, leg, near, onHip, plant, swing, type Hand } from "../goals";
import type { Recipe } from "../recipe";
import type { Key } from "../track";
import { easy } from "./parts";
import { onLeft, onRight } from "./rest";

/** Big, simple celebrations that the last row understands. Every one starts from the drawing in which a finish ends. */

const open = { shape: "open", still: true } as const;
const fistful = { shape: "fist", still: true } as const;
const both = (hand: Hand): Pick<Key, "L" | "R"> => ({ L: hand, R: hand });
const wide = (left: number, right: number, heel = 0): Pick<Key, "footL" | "footR"> => ({ footL: plant(left, 0.04, 24, heel), footR: plant(right, 0, 26, heel) });

/** Both arms straight up, like the man with the whistle: that one was worth three. */
export const armsUp: Recipe = {
  name: "armsUp", still: 8, steps: 24, loop: false,
  write(page) {
    const up = (out: number): Hand => arm([out, 0.95, 0.08], [out * 0.4, 0.99, 0.02], { ...open, palm: [0, 0, 1] });
    page.key(0, easy);
    page.key(3, { hips: [0.03, 0.78, -0.06], pelvis: [4, 22, 0], chest: [10, 32, 3], head: [2, 0, 0], ...wide(0.3, 0.34), ...both(arm(swing(-36, 20), swing(-18, 10), fistful)) }, "out");
    page.key(5, { hips: [0, 1, 0], lift: 0.05, pelvis: [0, -8, 0], chest: [-4, -13, 0], head: [0, -11, 0], ...wide(0.2, 0.22, 48), L: up(0.2), R: up(0.16) }, "in");
    page.key(7, { ...onRight(0.13, 0.46), lift: 0, chest: [12, -12, -7], head: [3, -9, 5], L: up(0.42), R: up(0.3) }, "out");
    page.hold(7, 10);
    page.key(12, { ...onLeft(0.13, 0.46), chest: [-12, -11, 7], head: [-3, -8, -5], L: up(0.3), R: up(0.42) }, "both");
    page.hold(12, 15);
    page.key(18, { ...onRight(0.06, 0.4), chest: [8, -4, -2], head: [2, -3, 1], ...both(arm([0.95, 0, 0.2], [0.9, -0.2, 0.3], open)) }, "both");
    page.key(22, easy, "both");
    page.hold(22, 23);
  },
};

/** Palms flat against the ceiling, and up it goes. The whole man goes up with it. */
export const roof: Recipe = {
  name: "roof", like: "armsUp", still: 5, steps: 26, loop: false,
  write(page) {
    const tray = { shape: "flat", still: true, palm: [0, 1, 0.1], fingers: [0.85, 0.1, -0.35] } as const;
    const low = both(arm([0.72, -0.6, 0.25], [0.35, 0.85, 0.3], tray));
    const high = both(arm([0.5, 0.82, 0.15], [0.16, 0.98, 0.1], { ...tray, fingers: [0.9, 0.15, -0.2] }));
    const down = (side: 1 | -1): Key => ({ hips: [0.05 * side, 0.76, -0.06], lift: 0, pelvis: [6 * side, 18, -3 * side], chest: [9 * side, 21, 6 * side], head: [3 * side, 4, 3 * side], shrug: [6, 6], ...wide(0.46, 0.46), ...low });
    page.key(0, easy);
    page.key(3, down(1), "out");
    for (const [at, side] of [[5, -1], [10, 1], [15, -1]] as const) {
      page.key(at, { hips: [0.02 * side, 0.98, 0], pelvis: [4 * side, -7, 3 * side], chest: [7 * side, -14, -5 * side], head: [2 * side, -11, -3 * side], shrug: [16, 16], ...wide(0.46, 0.46, 16), ...high }, "in");
      page.hold(at, at + (at === 15 ? 3 : 1));
      if (at < 15) page.key(at + 3, down(side), "both");
    }
    page.key(21, { hips: [-0.06, 0.94, 0], pelvis: [-8, 2, 4], chest: [10, 0, -4], head: [3, 0, 2], shrug: [0, 0], ...both(arm([0.8, -0.55, 0.2], [0.6, -0.5, 0.6], open)) }, "both");
    page.key(25, easy, "both");
  },
};

/** Two arms like tree trunks, and a second time for those who sat behind a pillar. */
export const flex: Recipe = {
  name: "flex", still: 6, steps: 26, loop: false,
  write(page) {
    const show = (squeeze: number): Hand => arm([0.94, 0.16 + squeeze * 0.1, 0.12], [-0.12 - squeeze * 0.26, 0.96, 0.12], { ...fistful, palm: [-0.6, 0, -0.8] });
    const stand = { ...wide(0.52, 0.5) };
    page.key(0, easy);
    page.key(3, { hips: [0.04, 0.74, -0.08], pelvis: [6, 22, 0], chest: [18, 36, 6], head: [4, 2, 2], shrug: [10, 10], ...stand, ...both(arm([0.35, -0.8, 0.5], [-0.55, -0.45, 0.7], fistful)) }, "out");
    page.key(5, { hips: [0, 0.86, 0], pelvis: [0, 6, 0], chest: [0, -6, 0], head: [0, -5, 0], shrug: [4, 4], ...both(show(0)) }, "in");
    page.key(6, { chest: [0, -9, 0], head: [0, -7, 0], ...both(show(1)) }, "out");
    page.hold(6, 9);
    page.key(12, { hips: [-0.04, 0.78, -0.05], pelvis: [-8, 16, 2], chest: [-16, 24, -4], head: [-4, 2, -2], shrug: [8, 8], ...both(arm([0.7, -0.5, 0.45], [-0.1, 0.3, 0.95], fistful)) }, "both");
    page.key(14, { hips: [-0.09, 0.88, 0], pelvis: [-10, 4, 5], chest: [-20, -8, -10], head: [-6, -7, -6], shrug: [2, 8], L: show(0.6), R: show(1.2) }, "in");
    page.key(15, { chest: [-22, -9, -11], L: show(0.8), R: show(1.4) }, "out");
    page.hold(15, 19);
    page.key(22, { hips: [-0.08, 0.94, 0], pelvis: [-10, 2, 5], chest: [8, -2, -4], head: [2, -2, 2], shrug: [0, 0], ...both(arm([0.7, -0.7, 0.05], [0.45, -0.7, 0.5], fistful)) }, "both");
    page.key(25, easy, "both");
  },
};

/** Three claps and a nod. Next question. */
export const clap: Recipe = {
  name: "clap", still: 4, steps: 22, loop: false,
  write(page) {
    const hands = (apart: number, up = 0): Pick<Key, "L" | "R"> => both(near(0.05 + apart, -0.2 + up, 0.82 - apart * 0.2, { fingers: [-0.22, 0.72, 0.66], palm: [-1, 0, -0.1 + apart * 0.6], shape: apart > 0.1 ? "open" : "flat", elbow: [1, -0.5, -0.1] }));
    page.key(0, easy);
    page.key(2, { ...onRight(0.1, 0.42), chest: [12, 4, -4], head: [2, 0, 1], ...hands(0.42) }, "out");
    for (const [at, side] of [[4, 1], [8, -1], [12, 1]] as const) {
      page.key(at, { ...hands(0, side * 0.03), chest: [12, 10, -4], head: [2, 7, 1 + side] }, "in");
      page.hold(at, at + 1);
      if (at < 12) page.key(at + 2, { ...hands(0.4), chest: [12, 5, -4], head: [2, 1, 1] }, "out");
    }
    page.key(16, { chest: [14, 0, -5], head: [3, 8, 2], L: dangle(2, 17, 30), R: arm([0.55, -0.82, 0.1], [0.3, -0.75, 0.6], { shape: "relaxed" }) }, "both");
    page.key(20, easy, "both");
    page.hold(20, 21);
  },
};

/** Bye-bye. From the elbow, the way one waves from a train. */
export const wave: Recipe = {
  name: "wave", still: 5, steps: 26, loop: false,
  write(page) {
    const hand = (side: number): Hand => arm([0.78, -0.18, 0.3], [0.18 + side * 0.42, 0.95, 0.18], { fingers: [0.1 + side * 0.5, 1, 0.05], palm: [0, 0, 1], shape: "open", still: true });
    page.key(0, easy);
    page.key(3, { ...onLeft(0.12, 0.44), chest: [-10, -4, 7], head: [-5, -3, -5], L: onHip(), R: hand(-0.2) }, "out");
    for (const [at, side] of [[5, 1], [8, -0.7], [11, 1], [14, -0.7], [17, 0.6]] as const) {
      page.key(at, { R: hand(side), head: [-5, -3, -5 - side * 2] }, "both");
      page.hold(at, at + 1, "handR", "head");
    }
    page.key(21, { ...onRight(0.02, 0.4), chest: [2, -3, -1], head: [0, -2, 0], L: dangle(0, 18, 24), R: arm([0.6, -0.78, 0.2], [0.35, -0.2, 0.9], open) }, "both");
    page.key(25, easy, "both");
  },
};

/** Come here, all of you, hands in. */
export const team: Recipe = {
  name: "team", still: 17, steps: 28, loop: false,
  write(page) {
    const out = { ...open, palm: [-0.2, 0.2, 1] } as const;
    const inwards = { shape: "flat", still: true, palm: [0, 0.1, -1], fingers: [-0.9, 0.35, 0] } as const;
    page.key(0, easy);
    for (const at of [3, 10]) {
      page.key(at, { ...onLeft(0.12, 0.5), chest: [-14, -8, 7], head: [-8, -5, -4], R: arm([0.82, 0.38, 0.35], [0.66, 0.72, 0.2], out), L: arm([0.85, 0.05, 0.4], [0.75, 0.55, 0.35], out) }, at === 3 ? "out" : "both");
      page.hold(at, at + 1);
      page.key(at + 4, { ...onRight(0.08, 0.5), chest: [10, 8, -3], head: [4, 2, 2], R: arm([0.72, -0.42, 0.5], [-0.5, 0.42, 0.75], inwards), L: arm([0.72, -0.5, 0.45], [-0.5, 0.25, 0.8], inwards) }, "in");
      page.hold(at + 4, at + 5);
    }
    page.key(17, {
      hips: [-0.02, 0.84, -0.12], pelvis: [-6, 18, 1], chest: [-14, 22, -3], head: [-3, 3, -2], shrug: [0, 6], footL: plant(0.4, 0.16, 26), footR: plant(0.42, -0.08, 28),
      R: near(-0.02, -0.52, 1.2, { fingers: [-0.45, -0.05, 0.9], palm: [0, -1, 0], shape: "flat", elbow: [1, -0.1, 0] }), L: onHip(),
    }, "both");
    page.key(19, { R: near(-0.02, -0.62, 1.2, { fingers: [-0.45, -0.1, 0.9], palm: [0, -1, 0], shape: "flat", elbow: [1, -0.1, 0] }) }, "in");
    page.hold(19, 22);
    page.key(24, { hips: [-0.04, 0.95, 0], pelvis: [-8, 0, 4], chest: [8, -6, -4], head: [2, -6, 2], shrug: [0, 0], footL: leg(swing(18, 14), swing(-8, 8), 12), R: arm([0.5, 0.86, 0.1], [0.3, 0.95, 0.05], fistful), L: dangle(-4, 20, 30, { shape: "fist" }) }, "in");
    page.key(27, easy, "both");
  },
};
