import { air, gripped, onBall, onHip } from "../goals";
import type { Recipe } from "../recipe";
import { palmed } from "../goals";

/** Standing about. First versions. */

export const stand: Recipe = {
  name: "stand", steps: 48, loop: true,
  write(page) {
    const { plant } = page;
    page.key(0, {
      hips: [0.03, 0.975, 0], pelvis: [0, 0, 3], chest: [-4, 1, -2], head: [0, 2, 0],
      footL: plant.call(page, "L", 0.17, 0.02, 16), footR: plant.call(page, "R", 0.2, -0.02, 20),
      L: air(0.24, -0.93, 0.1), R: air(0.26, -0.92, 0.08),
    });
    page.key(20, { hips: [0.035, 0.97, 0], chest: [-3, 2, -2.5] });
    page.key(26, { hips: [-0.05, 0.972, 0], pelvis: [0, 0, -3.5], chest: [4, 1, 2], head: [0, 3, -2] });
    page.key(44, { hips: [-0.05, 0.968, 0], chest: [4, 2, 2.4] });
  },
};

export const hips: Recipe = {
  name: "hips", steps: 48, loop: true,
  write(page) {
    page.key(0, {
      hips: [0.06, 0.97, 0], pelvis: [6, 0, 5], chest: [-6, -1, -4], head: [0, 0, 3],
      footL: page.plant("L", 0.2, 0, 16), footR: page.plant("R", 0.3, 0.12, 32), L: onHip(), R: onHip(),
    });
    page.key(24, { hips: [0.055, 0.965, 0], chest: [-5, 1, -4.6], head: [0, 3, 1] });
  },
};

export const stance: Recipe = {
  name: "stance", steps: 16, loop: true,
  write(page) {
    const wide = 0.56 + page.bones.mass * 0.08;
    const hand = { fingers: [0.75, 0.55, 0.35], palm: [0.1, 0.1, 1], shape: "open" } as const;
    page.key(0, {
      hips: [0, 0.66, -0.06], pelvis: [0, 24, 0], chest: [0, 26, 0], head: [0, 2, 0],
      footL: page.plant("L", wide, 0.02, 28), footR: page.plant("R", wide, 0.02, 28),
      L: air(0.86, -0.2, 0.32, hand), R: air(0.84, 0.06, 0.34, hand),
    });
    page.key(4, { hips: [0.05, 0.63, -0.06], chest: [3, 27, 3], L: air(0.9, -0.12, 0.3, hand), R: air(0.82, 0.14, 0.34, hand) });
    page.key(8, { hips: [0, 0.665, -0.06], chest: [0, 25, 0], L: air(0.84, 0.05, 0.34, hand), R: air(0.86, -0.18, 0.32, hand) });
    page.key(12, { hips: [-0.05, 0.63, -0.06], chest: [-3, 27, -3], L: air(0.8, 0.12, 0.34, hand), R: air(0.9, -0.1, 0.3, hand) });
  },
};

export const shrug: Recipe = {
  name: "shrug", steps: 16, loop: false,
  write(page) {
    const open = { fingers: [0.85, 0.35, 0.35], palm: [0.1, 1, 0.35], shape: "open", elbow: [0.25, -1, -0.2] } as const;
    page.key(0, {
      hips: [0.02, 0.97, 0], pelvis: [0, 0, 2], chest: [0, 2, -1], head: [0, 2, 0], shrug: [0, 0],
      footL: page.plant("L", 0.22, 0, 18), footR: page.plant("R", 0.24, 0, 20), L: air(0.24, -0.92, 0.1), R: air(0.26, -0.92, 0.08),
    });
    page.key(3, { hips: [0.02, 0.93, 0], chest: [0, 9, 0], head: [0, 7, 0], shrug: [-5, -5], L: air(0.2, -0.86, 0.22), R: air(0.22, -0.86, 0.22) }, "out");
    page.key(6, { hips: [-0.03, 0.98, 0], pelvis: [0, -2, -4], chest: [0, -5, 4], head: [0, -2, -12], shrug: [17, 17], L: air(0.66, -0.3, 0.42, open), R: air(0.68, -0.26, 0.4, open) }, "in");
    page.key(8, { hips: [-0.03, 0.965, 0], chest: [0, -3, 3], head: [0, 0, -9], shrug: [13, 13], L: air(0.68, -0.4, 0.42, open), R: air(0.7, -0.36, 0.4, open) }, "out");
  },
};

export const dribble: Recipe = {
  name: "dribble", steps: 12, loop: true, beats: { contact: 3 },
  write(page) {
    const { bones, leg } = page;
    const down = { fingers: [0.25, -0.35, 1], palm: [0, -1, -0.1], shape: "open", elbow: [0.9, 0.1, -0.5] } as const;
    const guard = { fingers: [-0.7, 0.5, 0.4], palm: [-0.2, -0.4, 1], shape: "relaxed", elbow: [1, -0.3, 0] } as const;
    page.key(0, {
      hips: [-0.03, 0.72, -0.04], pelvis: [-10, 18, 3], chest: [-16, 20, 6], head: [0, 0, -2],
      footL: page.plant("L", 0.42, 0.16, 20), footR: page.plant("R", 0.46, -0.06, 30), L: air(0.55, -0.22, 0.6, guard),
    });
    page.key(3, { hips: [-0.03, 0.7, -0.04], chest: [-14, 22, 7] });
    page.key(6, { hips: [-0.02, 0.725, -0.04], chest: [-17, 19, 5], L: air(0.57, -0.17, 0.6, guard) });
    page.key(9, { hips: [-0.03, 0.7, -0.04], chest: [-14, 22, 7] });
    const x = -(bones.hips / 2 + 0.5 * leg);
    const z = 0.3 * leg;
    const high = bones.ankle + leg * 0.78;
    for (let i = 0; i <= 12; i++) {
      const share = (i % 6) / 6;
      const fall = share < 0.5 ? 1 - (share * 2) ** 1.35 : 1 - (2 - share * 2) ** 1.9;
      const y = 0.23 + (high - 0.23) * fall;
      page.key(i, { ball: { on: "court", at: [x, y, z], roll: i * 26, held: false } }, "even");
      const hand = Math.max(y, 0.23 + (high - 0.23) * 0.62);
      page.key(i, { R: { on: "world", at: [x, hand + 0.23 + bones.hand * 0.1, z - 0.02], ...down } }, "even");
    }
  },
};

export const spinRest = { gripped, onBall, palmed };
