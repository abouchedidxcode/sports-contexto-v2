import { air, arm, near, onHip, type Hand } from "../goals";
import type { Recipe } from "../recipe";
import type { Key } from "../track";
import { easy, feet, overLeft, overRight, square } from "./parts";

/** Big, simple celebrations that the last row understands. Every one starts from the drawing in which a finish ends. */

const open = { shape: "open", still: true } as const;
const fistful = { shape: "fist", still: true } as const;
const both = (hand: Hand): Pick<Key, "L" | "R"> => ({ L: hand, R: hand });

/** Both arms straight up, like the man with the whistle: that one was worth three. */
export const armsUp: Recipe = {
  name: "armsUp", still: 8, steps: 24, loop: false,
  write(page) {
    const up = (out: number): Hand => air(out, 1.12, 0.06, { ...open, palm: [0, 0, 1], fingers: [out * 0.5, 1, 0] });
    page.key(0, easy);
    page.key(2, { ...square(0.77), pelvis: [4, 22, 0], chest: [10, 32, 3], head: [2, 0, 0], ...both(arm([0.6, -0.74, -0.45], [0.35, -0.85, -0.1], fistful)) }, "out");
    page.key(4, { hips: [0.155, 0.92, 0], chest: [2, 6, 0], pelvis: [0, 4, 0], head: [0, -4, 0], ...both(arm([0.88, 0.05, 0.5], [0.7, 0.5, 0.5], open)) }, "in");
    page.key(5, { ...square(1), lift: 0.04, ...feet(46, 46, 30, 28), pelvis: [0, -8, 0], chest: [-2, -13, 0], head: [0, -11, 0], ...both(up(0.14)) }, "out");
    page.key(7, { ...overRight(0.02), chest: [12, -11, -8], head: [3, -9, 5], L: up(0.46), R: up(0.26) }, "both");
    page.hold(7, 10);
    page.key(13, { ...overLeft(0.02), chest: [-12, -11, 8], head: [-3, -9, -5], L: up(0.26), R: up(0.46) }, "both");
    page.hold(13, 16);
    page.key(19, { hips: [0.02, 0.95, 0], pelvis: [-4, 1, 2], chest: [6, -4, -2], head: [2, -3, 1], ...feet(), ...both(arm([0.95, -0.1, 0.2], [0.85, -0.35, 0.35], open)) }, "both");
    page.key(23, easy, "both");
  },
};

/** Palms flat against the ceiling, and up it goes. The whole man goes up with it. */
export const roof: Recipe = {
  name: "roof", like: "armsUp", still: 5, steps: 26, loop: false,
  write(page) {
    const tray = { shape: "flat", still: true, palm: [0, 1, 0.1], fingers: [0.85, 0.1, -0.35], elbow: [1, -0.5, 0.2] } as const;
    const low = both(arm([0.72, -0.6, 0.25], [0.35, 0.85, 0.3], tray));
    const high = both(arm([0.56, 0.8, 0.15], [0.2, 0.97, 0.1], { ...tray, fingers: [0.9, 0.15, -0.2] }));
    const down = (side: 1 | -1): Key => ({ ...square(0.74, 0.07 * side), pelvis: [6 * side, 18, -3 * side], chest: [9 * side, 21, 6 * side], head: [3 * side, 4, 3 * side], shrug: [6, 6], ...low });
    page.key(0, easy);
    page.key(3, down(1), "out");
    for (const [at, side] of [[5, -1], [10, 1], [15, -1]] as const) {
      page.key(at, { ...square(0.97, 0.03 * side), ...feet(14, 14, 30, 28), pelvis: [4 * side, -7, 3 * side], chest: [7 * side, -14, -5 * side], head: [2 * side, -11, -3 * side], shrug: [16, 16], ...high }, "in");
      page.hold(at, at + (at === 15 ? 3 : 1));
      if (at < 15) page.key(at + 3, down(side), "both");
    }
    page.key(21, { ...overRight(-0.04), chest: [10, 0, -4], head: [3, 0, 2], shrug: [0, 0], ...both(arm([0.8, -0.55, 0.2], [0.6, -0.5, 0.6], open)) }, "both");
    page.key(25, easy, "both");
  },
};

/** Two arms like tree trunks, and a second time for those who sat behind a pillar. */
export const flex: Recipe = {
  name: "flex", still: 6, steps: 26, loop: false,
  write(page) {
    const show = (squeeze: number): Hand => arm([0.94, 0.16 + squeeze * 0.1, 0.12], [-0.12 - squeeze * 0.26, 0.96, 0.12], { ...fistful, palm: [-0.6, 0, -0.8] });
    const wound = both(arm([0.42, -0.8, 0.42], [-0.45, -0.72, 0.5], fistful));
    page.key(0, easy);
    page.key(3, { ...square(0.72), pelvis: [6, 22, 0], chest: [18, 36, 6], head: [4, 2, 2], shrug: [10, 10], ...wound }, "out");
    page.key(4, both(arm([0.82, -0.3, 0.45], [0.35, 0.35, 0.85], fistful)), "in");
    page.key(5, { hips: [0.155, 0.86, 0], pelvis: [0, 6, 0], chest: [0, -6, 0], head: [0, -5, 0], shrug: [4, 4], ...both(show(0)) }, "in");
    page.key(6, { chest: [0, -9, 0], head: [0, -7, 0], ...both(show(1)) }, "out");
    page.hold(6, 9);
    page.key(12, { hips: [0.12, 0.75, -0.04], pelvis: [-8, 18, 2], chest: [-16, 30, -4], head: [-4, 2, -2], shrug: [8, 8], ...wound }, "both");
    page.key(13, both(arm([0.82, -0.3, 0.45], [0.35, 0.35, 0.85], fistful)), "in");
    page.key(14, { hips: [0.06, 0.88, 0], pelvis: [-10, 4, 5], chest: [-20, -8, -10], head: [-6, -7, -6], shrug: [2, 8], L: show(0.6), R: show(1.2) }, "in");
    page.key(15, { chest: [-22, -9, -11], L: show(0.8), R: show(1.4) }, "out");
    page.hold(15, 19);
    page.key(22, { ...overRight(-0.05), chest: [8, -2, -4], head: [2, -2, 2], shrug: [0, 0], ...both(arm([0.7, -0.7, 0.05], [0.45, -0.7, 0.5], fistful)) }, "both");
    page.key(25, easy, "both");
  },
};

/** Three claps and a nod. Next question. */
export const clap: Recipe = {
  name: "clap", still: 4, steps: 22, loop: false,
  write(page) {
    const hands = (apart: number, up = 0): Pick<Key, "L" | "R"> => both(near(0.03 + apart, -0.12 + up + apart * 0.2, 0.86 - apart * 0.24, { fingers: [-0.35 + apart, 0.85, 0.35], palm: [-1, 0, -0.1 + apart], shape: apart > 0.1 ? "open" : "flat", elbow: [1, -0.35, -0.1] }));
    page.key(0, easy);
    page.key(2, { ...overRight(-0.02), chest: [12, 4, -4], head: [2, 0, 1], ...hands(0.45) }, "out");
    for (const [at, side] of [[4, 1], [8, -1], [12, 1]] as const) {
      page.key(at, { ...hands(0, side * 0.03), hips: [-0.11, 0.945, 0], chest: [12, 10, -4], head: [2, 7, 1 + side] }, "in");
      page.hold(at, at + 1);
      if (at < 12) page.key(at + 2, { ...hands(0.42), hips: [-0.11, 0.955, 0], chest: [12, 4, -4], head: [2, 1, 1] }, "out");
    }
    page.key(16, { chest: [14, 0, -5], head: [3, 9, 2], ...both(arm([0.55, -0.82, 0.1], [0.3, -0.7, 0.65], { shape: "relaxed" })) }, "both");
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
    page.key(3, { ...overLeft(), chest: [-10, -4, 7], head: [-5, -3, -5], L: onHip(), R: hand(-0.2) }, "out");
    for (const [at, side] of [[5, 1], [8, -0.7], [11, 1], [14, -0.7], [17, 0.6]] as const) {
      page.key(at, { R: hand(side), head: [-5, -3, -5 - side * 2] }, "both");
      page.hold(at, at + 1, "handR", "head");
    }
    page.hold(3, 18);
    page.key(18, { R: hand(0.6) });
    page.key(22, { hips: [0.02, 0.95, 0], pelvis: [-5, 0, 3], chest: [6, -3, -3], head: [1, -3, 0], ...feet(), R: arm([0.62, -0.72, 0.25], [0.4, -0.1, 0.9], open) }, "both");
    page.key(25, easy, "both");
  },
};

/** Come here, all of you, hands in. */
export const team: Recipe = {
  name: "team", still: 18, steps: 29, loop: false,
  write(page) {
    const out = { ...open, palm: [-0.2, 0.2, 1] } as const;
    const inwards = { shape: "flat", still: true, palm: [0, 0.1, -1], fingers: [-0.9, 0.35, 0] } as const;
    const lid = (up: number): Hand => arm([0.62, -0.42 + up, 0.66], [0.28, -0.16 + up, 0.95], { shape: "flat", still: true, palm: [0, -1, 0.1], fingers: [0.35, 0, 0.94] });
    page.key(0, easy);
    for (const at of [3, 10]) {
      page.key(at, { ...overLeft(-0.06), chest: [-14, -8, 7], head: [-8, -5, -4], R: arm([0.82, 0.38, 0.35], [0.66, 0.72, 0.2], out), L: arm([0.85, 0.05, 0.4], [0.75, 0.55, 0.35], out) }, at === 3 ? "out" : "both");
      page.hold(at, at + 1);
      page.key(at + 4, { ...overRight(-0.1), chest: [10, 8, -3], head: [4, 2, 2], R: arm([0.72, -0.42, 0.5], [-0.5, 0.42, 0.75], inwards), L: arm([0.72, -0.5, 0.45], [-0.5, 0.25, 0.8], inwards) }, "in");
      page.hold(at + 4, at + 5);
    }
    page.key(18, { ...square(0.82), pelvis: [-8, 18, 1], chest: [-18, 22, -5], head: [-5, 3, -3], shrug: [0, 6], R: lid(0.1), L: onHip() }, "both");
    page.key(20, { R: lid(-0.06), hips: [0.155, 0.8, 0] }, "in");
    page.hold(20, 22);
    page.key(24, { ...square(0.97), ...feet(26, 26, 30, 28), pelvis: [-8, -4, 4], chest: [8, -9, -4], head: [2, -9, 2], shrug: [0, 0], R: arm([0.62, 0.78, 0.1], [0.3, 0.95, 0.05], fistful), L: arm([0.7, -0.68, 0], [0.45, -0.5, 0.7], fistful) }, "in");
    page.hold(24, 25);
    page.key(28, easy, "both");
  },
};
