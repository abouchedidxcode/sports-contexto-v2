import { air, arm, loose, palmed, plant, type Hand } from "../goals";
import type { V3 } from "../math";
import type { Page, Recipe } from "../recipe";
import type { Key } from "../track";
import { beat, own, perform, rest } from "./rest";

/** People who could start this very moment: a guard who waits, a jumper who warms up, and those who never let a ball lie still. */

/** Low and wide, one hand in the passing lane, one on the ball. */
export const stance = rest("stance", (page, call) => {
  const wide = { shape: "open", palm: [0.1, 0.3, 1] } as const;
  page.key(0, {
    hips: [0.02, 0.66, -0.1], pelvis: [12, 26, 2], chest: [20, 32, 7], head: [6, -2, 4], shrug: [6, 4], footL: plant(0.56, 0.16, 34), footR: plant(0.6, -0.12, 42, 10),
    L: arm([0.72, -0.62, 0.35], [0.78, -0.12, 0.62], wide), R: arm([0.82, -0.55, 0.05], [0.72, -0.62, 0.3], wide),
  });
  /** A hand stabs at a ball that is not there. */
  const stab = (at: number): void => {
    page.hold(0, at);
    page.key(at + 2, { L: arm([0.5, -0.45, 0.75], [0.3, -0.35, 0.9], { ...wide, palm: [0, 1, 0.3] }) }, "in");
    page.nudge(at + 2, { hips: [0.05, -0.03, 0.04], chest: [-14, 6, 0] }, "in");
    page.back(at + 6, 0);
  };
  /** Quick feet: two short steps on the spot. */
  const feet = (at: number): void => {
    page.hold(0, at);
    for (const [step, foot] of [[1, "footL"], [3, "footR"], [5, "footL"], [7, "footR"]] as const) {
      page.back(at + step - 1, 0, "even", foot);
      page.key(at + step, { [foot]: foot === "footL" ? plant(0.56, 0.16, 34, 26) : plant(0.6, -0.12, 42, 36) }, "out");
      page.back(at + step + 2, 0, "in", foot);
      page.nudge(at + step, { hips: [foot === "footL" ? -0.03 : 0.03, 0.02, 0] }, "both");
    }
    page.back(at + 10, 0);
  };
  perform(page, call, [(at) => stab(at + 5), (at) => feet(at + 3), (at) => { stab(at + 3); stab(at + 10); }, (at) => feet(at + 7)]);
}, true);

/** Up on the toes, down, up: the legs are springs and everybody may know it. */
export const bounce = beat("bounce", (page, call) => {
  const low = { shape: "relaxed" } as const;
  const set: Key = {
    hips: [-0.06, 0.84, -0.03], lift: 0, pelvis: [-10, 10, 4], chest: [14, 14, -5], head: [4, -4, 4], shrug: [2, 2], footL: plant(0.34, 0.08, 26, 6), footR: plant(0.3, -0.06, 24, 6),
    L: arm([0.62, -0.78, 0.05], [0.5, -0.55, 0.68], low), R: arm([0.66, -0.74, -0.1], [0.55, -0.7, 0.45], low),
  };
  page.key(0, set);
  own(page, call);
  for (let hop = 0; hop < 4; hop++) {
    const [at, side] = [hop * 6, hop % 2 ? 1 : -1];
    page.key(at + 2, { lift: 0, footL: plant(0.34, 0.08, 26, 40), footR: plant(0.3, -0.06, 24, 40) }, "in");
    page.key(at + 3, {
      hips: [side * 0.02, 0.97, 0], lift: 0.09, pelvis: [side * 4, 0, 0], chest: [side * 8, -4, side * 3], shrug: [14, 14], footL: plant(0.34, 0.08, 26, 54), footR: plant(0.3, -0.06, 24, 54),
      L: arm([0.6, -0.8, 0.1], [0.55, -0.75, 0.35], low), R: arm([0.62, -0.78, 0.05], [0.55, -0.78, 0.3], low),
    }, "out");
    page.key(at + 5, { lift: 0, footL: plant(0.34, 0.08, 26, 22), footR: plant(0.3, -0.06, 24, 22) }, "in");
    page.back(at + 6, 0, "both");
  }
});

/** The ball leaves the hand at `off`, meets the floor at `floor` and is back in a hand at `back`. Straight lines down, a softer way up. */
export function bounced(page: Page, off: number, floor: number, back: number, from: V3, to: V3): void {
  const share = (floor - off) / (back - off);
  const [x, z] = [from[0] + (to[0] - from[0]) * share, from[2] + (to[2] - from[2]) * share];
  for (let step = off + 1; step < back; step++) {
    const down = step <= floor;
    const part = down ? (step - off) / (floor - off) : (step - floor) / (back - floor);
    const [a, b] = down ? [from, [x, GROUND, z] as const] : [[x, GROUND, z] as const, to];
    const y = down ? a[1] + (b[1] - a[1]) * part ** 1.15 : a[1] + (b[1] - a[1]) * (1 - (1 - part) ** 1.6);
    page.key(step, { ball: loose([a[0] + (b[0] - a[0]) * part, y, a[2] + (b[2] - a[2]) * part], 25 * (step - off)) }, "even");
  }
}
const GROUND = 0.23;
const down = { palm: [0, -1, 0.12], shape: "palm" } as const;

/** Stands tall, pounds the ball beside the hip and keeps the other arm out as a fence. */
export const dribble: Recipe = {
  ...beat("dribble", (page, call) => {
    const top: Hand = arm([0.4, -0.88, -0.12], [0.35, -0.18, 0.92], down);
    const push: Hand = arm([0.36, -0.93, 0.05], [0.3, -0.72, 0.62], down);
    page.key(0, {
      hips: [0.07, 0.86, -0.02], pelvis: [16, 12, -4], chest: [24, 16, 5], head: [8, -3, -3], footL: plant(0.24, 0.2, 14), footR: plant(0.36, -0.12, 38, 8),
      L: arm([0.62, -0.62, 0.48], [0.15, 0.18, 0.97], { shape: "relaxed", palm: [0.2, -0.3, 1] }), R: top, ball: palmed("R"),
    });
    own(page, call);
    for (const at of [0, 8, 16]) {
      page.key(at + 2, { R: push, ball: palmed("R") }, "in");
      page.key(at + 3, { R: arm([0.36, -0.93, 0.08], [0.28, -0.82, 0.5], { ...down, shape: "open" }) }, "out");
      page.nudge(at + 2, { hips: [0.008, -0.018, 0], chest: [2, 3, 1.5] }, "both");
      page.key(at + 6, { R: arm([0.38, -0.92, 0], [0.32, -0.55, 0.78], down) }, "both");
      page.back(at + 8, 0, "both");
    }
    for (const at of [0, 8, 16]) { page.key(at + 6, { ball: palmed("R") }, "even"); bounced(page, at + 2, at + 4, at + 6, page.palmAt(at + 2, "R"), page.palmAt(at + 6, "R")); }
  }),
  beats: { contact: 4 },
};

/** From one hand to the other, knee high, and the whole body goes with it. Twice, so it ends where it began. */
export const crossover: Recipe = {
  ...beat("crossover", (page, call) => {
    const out = { palm: [-0.35, -1, 0.1], shape: "palm" } as const;
    const wait = { shape: "open", palm: [-0.6, -0.6, 0.6] } as const;
    const right: Key = {
      hips: [-0.17, 0.66, -0.06], pelvis: [-10, 22, 5], chest: [-16, 30, -9], head: [-6, -2, 4], footL: plant(0.5, 0.05, 32, 16), footR: plant(0.5, 0.05, 32),
      R: arm([0.62, -0.75, 0.2], [0.55, -0.72, 0.42], out), L: arm([0.45, -0.72, 0.52], [0.05, -0.35, 0.93], wait), ball: palmed("R"),
    };
    const left: Key = {
      hips: [0.17, 0.66, -0.06], pelvis: [10, 22, -5], chest: [16, 30, 9], head: [6, -2, -4], footL: plant(0.5, 0.05, 32), footR: plant(0.5, 0.05, 32, 16),
      L: arm([0.62, -0.75, 0.2], [0.55, -0.72, 0.42], out), R: arm([0.45, -0.72, 0.52], [0.05, -0.35, 0.93], wait), ball: palmed("L"),
    };
    page.key(0, right);
    own(page, call);
    for (const [at, here, there, hand, next] of [[0, right, left, "R", "L"], [12, left, right, "L", "R"]] as const) {
      const sweep: Hand = arm([0.5, -0.82, 0.3], [0.05, -0.8, 0.6], { ...out, palm: [-0.8, -0.6, 0.1] });
      const reach: Hand = air(0.36, -0.78, 0.36, { palm: [-0.8, -0.5, 0.2], shape: "open" });
      /* One hard bounce on the spot, so everybody looks at it. */
      page.key(at + 1, { [hand]: arm([0.6, -0.78, 0.2], [0.5, -0.85, 0.25], out), ball: palmed(hand) }, "in");
      page.nudge(at + 1, { hips: [0, -0.02, 0], chest: [0, 3, 0] }, "in");
      page.key(at + 4, { ...here }, "both");
      /* Then across. The hips are on the other side before the ball is. */
      page.key(at + 5, { [hand]: sweep, ball: palmed(hand) }, "in");
      page.key(at + 7, { hips: [0, 0.62, -0.04], pelvis: [0, 24, 0], chest: [0, 34, 0], [next]: reach }, "both");
      page.key(at + 8, { ...there }, "out");
      page.hold(at + 8, at + 12);
    }
    page.back(24, 0);
    for (const [at, hand, next] of [[0, "R", "L"], [12, "L", "R"]] as const) {
      bounced(page, at + 1, at + 2, at + 4, page.palmAt(at + 1, hand), page.palmAt(at + 4, hand));
      bounced(page, at + 5, at + 6, at + 8, page.palmAt(at + 5, hand), page.palmAt(at + 8, next));
    }
  }),
  beats: { contact: 6 },
};

