import type { Recipe } from "../../moves/recipe";
import { air, flying, loose, onBall, onHip, palmed, plant } from "../../moves/goals";

/** Drawings for the contest sheets: people standing about, and finishes the moves stream has not written yet. They use its own language, so they can move over there. */
const still = (name: Recipe["name"], write: Recipe["write"]): Recipe => ({ name, steps: 2, loop: false, write });
const hanging = { shape: "relaxed" } as const;

/** One hand on the hip, a ball palmed in the other, weight on the far leg. */
export const ballLow = still("stand", (page) => {
  page.head(-26);
  page.key(0, {
    hips: [-0.09, 0.965, 0], pelvis: [-26, -2, -7], chest: [-12, -4, 7], head: [6, 2, -4],
    footR: plant(0.12, 0, 12), footL: plant(0.34, 0.16, 22, 6),
    R: air(0.34, -0.9, 0.16, { shape: "palm", palm: [-0.5, 0.1, 0.9], fingers: [0.2, -1, 0.2] }), ball: palmed("R"), L: onHip(),
  });
});
/** Hand on hip, the other arm loose, chin up. */
export const casual = still("hips", (page) => {
  page.head(24);
  page.key(0, {
    hips: [0.1, 0.965, 0], pelvis: [24, 0, 8], chest: [10, -4, -8], head: [-4, 0, 4],
    footL: plant(0.1, 0, 10), footR: plant(0.36, 0.14, 26, 4), L: air(0.3, -0.92, 0.16, hanging), R: onHip(),
  });
});
/** Both hands on the hips, shoulders turned, one knee loose. */
export const boss = still("hips", (page) => {
  page.head(-20);
  page.key(0, {
    hips: [0.1, 0.965, 0], pelvis: [-20, 0, 8], chest: [-34, -5, -8], head: [4, 2, 5],
    footL: plant(0.1, 0, 8), footR: plant(0.4, 0.12, 34, 0), L: onHip(), R: onHip(),
  });
});
/** Bouncing the ball while standing tall. */
export const bouncing = still("bounce", (page) => {
  page.head(28);
  const x = -(page.bones.hips / 2 + 0.44 * page.leg);
  page.key(0, {
    hips: [0.04, 0.93, 0], pelvis: [26, 5, 5], chest: [14, 6, -7], head: [-6, 0, 4],
    footL: plant(0.16, 0.02, 14), footR: plant(0.3, -0.14, 30),
    ball: loose([x, page.bones.ankle + page.leg * 0.62, 0.3], 40), R: air(0.52, -0.66, 0.3, { shape: "open", palm: [0, -1, 0.1], fingers: [0.35, -0.2, 1], elbow: [1, 0, -0.6] }),
    L: air(0.34, -0.78, 0.26, { shape: "relaxed" }),
  });
});
/** The ball on the hip under one arm, the other arm hanging, half asleep. */
export const sleepy = still("hips", (page) => {
  page.head(-30);
  const { bones, leg } = page;
  page.key(0, {
    hips: [-0.1, 0.965, 0], pelvis: [-28, 0, -8], chest: [-18, -2, 9], head: [8, 4, -8],
    footR: plant(0.1, 0, 10), footL: plant(0.32, 0.2, 18, 8),
    ball: loose([bones.hips * 0.5 + 0.25, bones.ankle + leg * 1.06, 0.1], 20), L: onBall(0.9, -0.1, 0.42, { fingers: [-0.2, -0.5, 1] }), R: air(0.24, -0.95, 0.1, hanging),
  });
});
/** One finger up. */
export const wag = still("stance", (page) => {
  page.head(18);
  page.key(0, {
    hips: [0.08, 0.96, 0], pelvis: [18, 0, 6], chest: [4, -2, -7], head: [-2, 4, 6],
    footL: plant(0.14, 0, 14), footR: plant(0.42, 0.1, 30), L: onHip(),
    R: air(0.44, 0.24, 0.42, { shape: "point", palm: [-0.1, 0, 1], fingers: [0.1, 1, 0], elbow: [0.7, -1, 0.1] }),
  });
});
/** A giant at ease: arms loose, weight on one leg, looking down a little. */
export const giant = still("stand", (page) => {
  page.head(-16);
  page.key(0, {
    hips: [-0.09, 0.97, 0], pelvis: [-16, 0, -6], chest: [4, -1, 7], head: [-2, 8, -4],
    footR: plant(0.12, 0, 12), footL: plant(0.36, 0.12, 24, 0),
    L: air(0.34, -0.88, 0.26, { shape: "relaxed", elbow: [1, -0.4, -0.5] }), R: air(0.3, -0.92, 0.08, { shape: "relaxed" }),
  });
});

const open = { shape: "open" } as const;
/** The hook, high over the shoulder, at release. */
export const hook = still("hook", (page) => {
  page.head(30);
  page.key(0, {
    lift: 0.34, hips: [0, 1, 0], pelvis: [34, -4, 8], chest: [24, -6, 13], head: [16, -4, 4],
    footL: flying(0.02, -0.98, -0.06, 46), footR: flying(0.34, -0.46, 0.1, 34, 14, { knee: [1, 0.42, 0.45] }),
    R: air(-0.1, 1.02, 0.02, { shape: "palm", palm: [-0.8, 0.7, 0.1], fingers: [-0.5, 0.85, 0.1], elbow: [0.4, 1, 0.2] }), ball: palmed("R"),
    L: air(0.7, 0.02, 0.4, { ...open, fingers: [0.5, 0.9, 0.3], palm: [0.6, 0, 0.8], elbow: [1, -0.4, 0.2] }),
  });
});
/** The ball far behind the head, the body bent like a bow. */
export const tomahawk = still("tomahawk", (page) => {
  page.head(24);
  page.key(0, {
    lift: 0.72, hips: [0, 1, 0], pelvis: [30, 10, 10], chest: [24, -12, 14], head: [10, -2, 8],
    footL: flying(0.14, -0.6, -0.56, 44, 6, { knee: [0.3, -0.9, 0.6] }), footR: flying(0.4, -0.4, 0.16, 34, 10, { knee: [1, 0.3, 0.6] }),
    R: air(0.5, 0.7, -0.34, { shape: "palm", palm: [0.3, -0.35, -1], fingers: [0.1, 0.5, -0.8], elbow: [0.9, 1, 0.3] }), ball: palmed("R"),
    L: air(0.86, 0.1, 0.36, { ...open, fingers: [1, 0.35, 0.2], palm: [0, -1, 0.3] }),
  });
});

/** A full circle of the arm beside the body on the way up: low, out, over the top and down through the ring. Sixteen drawings, the ball always clear of the face. */
export const windmill: Recipe = {
  name: "windmill", steps: 16, loop: false, travels: true, beats: { leave: 4, slam: 12, land: 14 },
  write(page) {
    const grip = { shape: "palm" } as const;
    const wing = { ...open, fingers: [1, 0.3, 0.2], palm: [0, -1, 0.3] } as const;
    const knee = { knee: [1, 0.36, 0.5] } as const;
    page.head(30);
    page.key(0, { lift: 0, hips: [0, 0.84, 0], pelvis: [30, 12, -4], chest: [18, 18, -8], head: [8, 0, 0], footR: plant(0.18, 0.24, 8), footL: flying(0.1, -0.62, -0.42, 30), ball: palmed("R"), R: air(0.62, -0.62, 0.16, { ...grip, palm: [-0.6, 0, 0.8], fingers: [0.4, -1, 0.2] }), L: air(0.44, -0.5, 0.42, { shape: "relaxed", elbow: [0.7, -0.6, -0.8] }) });
    page.from(0.3, 0.14);
    page.key(2, { hips: [0, 0.78, 0], pelvis: [36, 12, 2], chest: [36, 18, 2], footL: plant(0.1, 0.3, 4), footR: flying(0.2, -0.58, -0.42, 30), R: air(0.72, -0.5, 0.2, { ...grip, palm: [-0.6, 0.2, 0.8], fingers: [0.6, -0.8, 0.2] }), L: air(0.6, -0.5, -0.3, open) }, "both");
    page.from(0.62, 0.24);
    page.key(4, { lift: 0, hips: [0.04, 1, 0], pelvis: [32, 0, 8], chest: [30, -2, 8], head: [10, -4, 6], footL: plant(0.04, 0.04, 4, 40), footR: flying(0.34, -0.44, 0.16, 30, 12, knee), R: air(0.78, -0.42, 0.3, { ...grip, palm: [-0.5, 0.4, 0.8], fingers: [0.8, -0.5, 0.2] }), L: air(0.66, 0.42, 0.4, wing) }, "in");
    page.from(0.86, 0.3);
    page.key(6, { lift: 0.46, hips: [0, 1, 0], pelvis: [32, 4, 10], chest: [34, 4, 6], head: [10, 0, 8], footL: flying(0.12, -0.72, -0.44, 44), footR: flying(0.42, -0.36, 0.12, 34, 14, knee), R: air(0.62, -0.78, 0.04, { ...grip, palm: [-0.5, 0, 0.9], fingers: [0.4, -1, 0] }), L: air(0.86, 0.22, 0.3, wing) }, "out");
    page.key(7, { lift: 0.62, R: air(0.86, -0.42, -0.2, { ...grip, palm: [-0.3, 0.3, 1], fingers: [0.9, -0.5, -0.2] }) }, "even");
    page.from(1.02, 0.3);
    page.key(8, { lift: 0.74, pelvis: [30, 2, 12], chest: [14, 0, 10], head: [6, -2, 10], R: air(0.96, 0.02, -0.24, { ...grip, palm: [-0.1, 0.2, 1], fingers: [1, 0, -0.2] }), footL: flying(0.1, -0.62, -0.54, 46), footR: flying(0.46, -0.32, 0.1, 34, 14, knee), L: air(0.9, 0.16, 0.26, wing) }, "even");
    page.key(9, { lift: 0.8, chest: [8, -6, 16], R: air(0.86, 0.48, -0.22, { ...grip, palm: [0.1, 0, 1], fingers: [0.8, 0.6, -0.1] }) }, "even");
    page.from(1.12, 0.26);
    page.key(10, { lift: 0.82, pelvis: [30, 0, 12], chest: [10, -10, 18], head: [8, 0, 12], R: air(0.56, 0.86, -0.16, { ...grip, palm: [0.1, -0.2, 1], fingers: [0.5, 1, 0] }), footL: flying(0.1, -0.66, -0.5, 46), footR: flying(0.46, -0.36, 0.1, 34, 14, knee), L: air(0.86, 0.02, 0.34, wing) }, "even");
    page.key(11, { lift: 0.82, ball: palmed("R"), chest: [22, 0, 18], R: air(0.16, 1.04, 0.06, { ...grip, palm: [-0.2, -0.4, 1], fingers: [0.1, 1, 0.2] }) }, "even");
    page.from(1.2, 0.24);
    page.key(12, { lift: 0.76, hips: [0, 0.98, 0], pelvis: [36, 12, 10], chest: [46, 12, 20], head: [12, 8, 8], R: air(-0.5, 0.84, 0.34, { ...open, palm: [-0.4, -0.9, 0.2], fingers: [-0.9, 0, 0.5] }), ball: loose([1.98, 2.36, 0.62], 90), footL: flying(0.12, -0.72, -0.2, 34), footR: flying(0.32, -0.54, 0.2, 30), L: air(0.74, -0.5, 0.3, open) }, "in");
    page.key(13, { lift: 0.4, chest: [36, 14, 10], ball: loose([2.02, 1.34, 0.62], 130), R: air(-0.3, 0.3, 0.8, open), footL: flying(0.12, -0.84, 0.02, 30), footR: flying(0.2, -0.78, 0.2, 26) }, "in");
    page.key(14, { lift: 0, hips: [0, 0.76, 0], pelvis: [22, 16, 0], chest: [22, 20, 0], head: [0, 2, 0], ball: loose([2.04, 0.23, 0.62], 170), footL: plant(0.28, 0.04, 18), footR: plant(0.32, 0.08, 18), R: air(0.72, -0.3, 0.36, open), L: air(0.7, -0.16, 0.34, open) }, "in");
    page.key(15, { hips: [0, 0.9, 0], pelvis: [14, 4, 2], chest: [10, 2, -4], head: [0, -6, 0], ball: loose([2.1, 0.78, 0.62], 200), R: air(0.66, 0.42, 0.36, { shape: "fist", elbow: [1, -0.7, 0], palm: [0, 0, 1], fingers: [-0.1, 1, 0] }), L: air(0.5, -0.66, 0.26, { shape: "fist", elbow: [1, -0.2, -0.4] }) }, "both");
  },
};
export const DRAWN: Readonly<Record<string, Recipe>> = { ballLow, casual, boss, bouncing, sleepy, wag, giant, hook, tomahawk, windmill };
