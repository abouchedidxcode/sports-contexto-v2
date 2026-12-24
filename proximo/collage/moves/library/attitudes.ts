import { arm, dangle, leg, near, onArm, onCourt, onHip, onKnee, onThigh, plant, swing, type Hand } from "../goals";
import type { Vec3 } from "../../contract";
import { live, onLeft, onRight, rest, sink } from "./rest";

/** Attitudes with nothing in the hands. */

/** One hand holds the other wrist, low in front. */
export const stand = rest("stand", (page, call) => {
  page.key(0, {
    ...onLeft(0.12, 0.38), chest: [-17, -3, 6], L: near(-0.12, -0.98, 0.55, { fingers: [-0.3, -0.92, 0.2], palm: [-0.6, 0, -0.8], elbow: [1, -0.2, -0.5] }),
    R: onArm(0.92, { fingers: [-0.75, -0.6, 0], elbow: [1, -0.2, -0.5] }),
  });
  live(page, call, 1);
}, true);

/** Both hands on the hips. */
export const hips = rest("hips", (page, call) => {
  page.key(0, { ...onRight(0.14, 0.46), chest: [20, -3, -7], L: onHip(), R: onHip() });
  live(page, call, -1);
}, true);

/** One hand on the hip, the other one hangs, and all of him leans into it. */
export const oneHip = rest("oneHip", (page, call) => {
  page.key(0, { ...onRight(0.16, 0.5), pelvis: [-14, -2, 9], chest: [22, -4, -9], head: [4, -2, 5], R: onHip(), L: arm(swing(-8, 20), swing(14, 8)) });
  live(page, call, -1);
}, true);

/** Fists on the hips, feet wide, chest like a wardrobe. */
export const hero = rest("hero", (page, call) => {
  const fist = onHip({ at: [1, 0.08, 0.3], fingers: [-0.75, -0.25, 0.6], shape: "fist", elbow: [1, 0, -0.1] });
  page.key(0, { hips: [-0.05, 0.93, 0], pelvis: [-10, -4, 3], chest: [15, -9, -3], head: [3, -5, 2], shrug: [4, 4], footR: plant(0.3, -0.04, 28), footL: plant(0.5, 0.1, 34), L: fist, R: fist });
  live(page, call, -1);
}, true);

/** Bent a little, both fists full of shorts, eyes up. */
export const tug = rest("tug", (page, call) => {
  const pull = (front: number, down: number): ReturnType<typeof onThigh> => onThigh(down, front, { fingers: [-0.25, -0.8, 0.4], shape: "fist", elbow: [1, 0.1, -0.5] });
  page.key(0, { ...onLeft(0.11, 0.52), hips: [0.11, 0.9, -0.07], pelvis: [12, 18, -7], chest: [-15, 30, 7], head: [-4, 0, -3], shrug: [10, 8], L: pull(0.5, 0.66), R: pull(0.9, 0.6) });
  live(page, call, 1);
}, true);

/** Hands on the knees, getting air, and looking straight at whoever is next. */
export const knees = rest("knees", (page, call) => {
  page.key(0, {
    hips: [0.05, 0.8, -0.2], pelvis: [10, 34, -4], chest: [-14, 48, 6], head: [-6, 4, -5], shrug: [16, 12], footL: plant(0.32, -0.08, 22), footR: plant(0.42, 0.12, 32), L: onKnee(), R: onKnee(),
  });
  live(page, call, 1);
}, true);

/** Half asleep and dangerous: everything hangs, one thumb in the waistband. */
export const slouch = rest("slouch", (page, call) => {
  page.key(0, {
    ...onRight(0.16, 0.44), hips: [-0.16, 0.95, 0.03], pelvis: [-14, -6, 9], chest: [20, 9, -8], head: [6, 3, 7], shrug: [-4, -5],
    R: onHip({ at: [0.86, -0.12, 0.8], fingers: [-0.55, -0.8, 0.1], elbow: [1, -0.2, -0.5] }), L: dangle(8, 13, 12),
  });
  live(page, call, -1);
}, true);

/** Arms folded in front of the chest, chin up. */
export const crossed = rest("crossed", (page, call) => {
  page.key(0, {
    ...onLeft(0.09, 0.44), hips: [0.09, 0.955, 0], pelvis: [12, -3, -5], chest: [-16, -5, 4], head: [-5, -6, -2],
    R: near(-0.06, -0.12, 0.5, { fingers: [-1, 0.1, -0.35], palm: [-0.1, -0.1, -1], shape: "flat", elbow: [0.75, -0.75, 0.1] }),
    L: near(-0.02, -0.26, 0.38, { fingers: [-1, 0.55, 0.1], palm: [0, -0.1, -1], shape: "flat", elbow: [0.75, -0.75, 0.1] }),
  });
  live(page, call, 1);
}, true);

/** Hands folded behind the back, chest out, in no hurry at all. */
export const behind = rest("behind", (page, call) => {
  const back = { behind: true, shape: "relaxed", fingers: [-0.8, -0.5, 0], palm: [0, 0, -1], elbow: [1, -0.1, -0.35] } as const;
  page.key(0, { ...onLeft(0.1, 0.36), pelvis: [14, -3, -6], chest: [-20, -8, 5], head: [-4, -4, -3], L: arm([0.5, -0.84, -0.28], [-0.62, -0.7, -0.4], back), R: arm([0.5, -0.84, -0.28], [-0.55, -0.74, -0.42], back) });
  live(page, call, 1);
}, true);

/** Both hands behind the head, elbows wide: the whole arena can wait. */
export const onHead = rest("onHead", (page, call) => {
  const back = { behind: true, shape: "flat", fingers: [-1, 0.2, 0], palm: [0, 0, 1] } as const;
  page.key(0, { ...onRight(0.12, 0.44), chest: [14, -8, -6], head: [3, -3, 3], shrug: [6, 6], L: arm([0.86, 0.42, -0.05], [-0.6, 0.74, -0.3], back), R: arm([0.84, 0.5, -0.05], [-0.6, 0.72, -0.3], back) });
  live(page, call, -1);
}, true);

/** Me? What did I do? One hand on the heart, and the other palm asks the whole arena. */
export const whoMe = rest("whoMe", (page, call) => {
  const asks = (up: number): Hand => arm([0.6, -0.78, 0.16], [0.82, up, 0.5], { fingers: [0.8, 0.2, 0.5], palm: [0.05, 1, 0.3], shape: "open" });
  page.key(0, {
    ...onRight(0.13, 0.44), chest: [18, -3, -7], head: [5, -2, 7], shrug: [9, 4], L: asks(0.12), R: near(-0.08, -0.1, 0.56, { fingers: [-0.85, 0.4, 0.1], palm: [0, 0, -1], shape: "flat", elbow: [1, -0.6, 0.1] }),
  });
  live(page, call, -1, (at) => {
    page.hold(0, at + 3);
    page.key(at + 5, { hips: [-0.06, 0.945, 0], chest: [8, -5, 3], head: [-4, -3, -7], shrug: [18, 17], L: asks(0.28), R: asks(0.24) }, "out");
    page.hold(at + 5, at + 13);
    page.back(at + 18, 0);
  });
}, true);

/** Pulls the sleeve up over the elbow. */
export const sleeve = rest("sleeve", (page, call) => {
  page.key(0, {
    ...onLeft(0.12, 0.42), chest: [-20, 0, 6], head: [-5, 2, -3], L: near(0.34, 0.16, 0.86, { fingers: [-0.25, 0.9, 0.2], palm: [-0.3, 0, -1], shape: "fist", elbow: [0.7, -1, 0.1] }),
    R: onArm(0.5, { fingers: [-0.8, 0.3, 0.2], shape: "flat", elbow: [0.8, -0.8, 0.2] }),
  });
  live(page, call, 1, (at) => {
    for (const pull of [5, 11]) {
      page.key(at + pull, { R: onArm(0.12, { fingers: [-0.8, 0.2, 0.2], shape: "flat", elbow: [0.9, -0.7, 0.1] }) }, "out");
      page.hold(at + pull, at + pull + 2, "handR");
      page.back(at + pull + 4, 0, "both", "handR");
    }
  });
});

/** A hand in the beard, the other arm under the elbow. */
export const think = rest("think", (page, call) => {
  const stroke = (low: number): ReturnType<typeof near> => near(-0.05, 0.36 - low, 0.62, { fingers: [-0.45, 0.85, -0.1], palm: [0, 0.2, -1], shape: "relaxed", elbow: [0.35, -1, 0.3] });
  page.key(0, {
    ...onRight(0.13, 0.42), chest: [18, 0, -6], head: [5, 1, 6], L: near(-0.2, -0.3, 0.42, { fingers: [-1, 0.1, 0.1], palm: [0, 0, -1], shape: "flat", elbow: [0.8, -0.7, 0] }), R: stroke(0),
  });
  live(page, call, -1, (at) => { for (const by of [4, 10]) { page.key(at + by, { R: stroke(0.1) }, "both"); page.key(at + by + 3, { R: stroke(0) }, "both"); } });
});

/** On one leg, wiping a palm across the sole of the other shoe. */
export const wipe = rest("wipe", (page, call) => {
  page.key(0, {
    hips: [-0.1, 0.95, -0.02], pelvis: [-8, 6, 4], chest: [6, 20, -9], head: [2, 4, 4], footR: plant(0.02, 0, 16), footL: leg([0.6, -0.5, 0.62], [-0.8, -0.6, 0.12], 8, { knee: [0.8, 0, 0.6], roll: 30 }), L: onThigh(0.75, 0.9),
  });
  const { rig } = page.pose(0);
  const sole = (by: number): Vec3 => [rig.at.ankleL[0] - 0.08 + by, rig.at.ankleL[1] - page.bones.ankle * 0.55, rig.at.ankleL[2] + 0.12];
  const rub = (by: number): ReturnType<typeof onCourt> => onCourt(sole(by), { fingers: [-0.6, -0.55, 0.5], palm: [-0.35, 0.8, 0.2], shape: "flat", elbow: [1, 0.2, -0.3] });
  page.key(0, { R: rub(0) });
  live(page, call, -1, (at) => { for (const by of [3, 8, 13]) { page.key(at + by, { R: rub(0.14) }, "both"); page.key(at + by + 3, { R: rub(-0.04) }, "both"); } });
});

/** Already on the way to the other side, and looks over once more. */
export const overShoulder = rest("overShoulder", (page, call) => {
  page.head(84);
  page.key(0, {
    hips: [0, 0.94, 0.02], pelvis: [80, 0, 3], chest: [56, -5, -7], head: [8, -4, -3], footL: plant(0.07, 0.3, 4), footR: plant(0.1, -0.34, 12, 34),
    R: arm([0.42, -0.88, -0.32], [0.3, -0.9, 0.1]), L: arm([0.3, -0.86, 0.45], [0.1, -0.6, 0.8]),
  });
  live(page, call, 1, (at) => sink(page, at + 2, 1));
});
