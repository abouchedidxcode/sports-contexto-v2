import type { Bones, MoveName, Rig } from "@/collage/contract/figure";
import { air, flying, gripped, onBall, palmed } from "@/collage/moves/goals";
import { cook } from "@/collage/moves/recipe";
import type { Key } from "@/collage/moves/track";
import { viewpoint } from "./angle";

/** A few key drawings for studying the silhouette of the finishes. Each uses the
 * moves solver, including IK, a ball contact and the same player measurements. */
const keys: Partial<Record<MoveName, Key>> = {
  dunk: {
    hips: [0, 1, 0],
    lift: 0.97,
    pelvis: [14, 4, 12],
    chest: [18, 0, 18],
    head: [0, 0, 14],
    R: air(0.46, 0.9, -0.1, { palm: [0.2, 0.35, 1], fingers: [0.35, 0.9, -0.3], shape: "palm", elbow: [1, 0.2, -0.3] }),
    L: air(0.9, 0.14, 0.3, { shape: "open", fingers: [1, 0.3, 0.2], palm: [0, -1, 0.3] }),
    ball: palmed("R", 0),
    footR: flying(0.198, -0.383, 0.167, 32, 10, { knee: [0.58, 0.31, 1] }),
    footL: flying(0.038, -0.558, -0.598, 44),
  },
  hook: {
    hips: [0, 1, 0],
    lift: 0.37,
    pelvis: [22, 3, -4],
    chest: [41, -5, -6],
    head: [0, -6, -2],
    footL: flying(0.121, -0.947, -0.243, 36, 8),
    footR: flying(0.096, -0.401, 0.498, 23, 17, { knee: [-0.14, 0.56, 0.71] }),
    R: air(0.412, 1.19, 0.122, {
      palm: [-0.45, 0.79, 0.16],
      fingers: [0.94, 0.489, 0.126],
      elbow: [0.91, 0.26, -0.23],
      shape: "palm",
    }),
    L: air(0.477, 0.274, 0.63, {
      shape: "open",
      fingers: [0.73, 0.337, 0.197],
      palm: [0.04, 0.138, 0.682],
      elbow: [0.62, -0.231, 0.347],
    }),
    ball: palmed("R", 37),
  },
  tomahawk: {
    hips: [0, 1, 0],
    lift: 0.964,
    pelvis: [-22, 8, -19],
    chest: [-31, -9, -18],
    head: [0, 3, -3],
    footL: flying(0.243, -0.524, -0.62, 37, 14),
    footR: flying(0.319, -0.411, 0.201, 33, 18, { knee: [0.69, 0.18, 0.831] }),
    R: air(0.473, 0.779, -0.518, {
      shape: "palm",
      palm: [0.38, 0.847, 0.201],
      fingers: [-0.791, 0.38, -0.51],
      elbow: [0.72, 1, 0.12],
    }),
    L: air(0.722, -0.48, 0.278, { shape: "open", palm: [0.42, -0.38, 0.77], fingers: [0.724, -0.478, 0.093] }),
    ball: palmed("R", -76),
  },
  slam: {
    hips: [0, 1, 0],
    lift: 0.512,
    pelvis: [-6, 7, -1],
    chest: [4, -7, -6],
    head: [0, -4, -4],
    footL: flying(0.208, -0.684, -0.31, 36, 11),
    footR: flying(0.174, -0.765, 0.24, 28, 9, { knee: [0.38, 0.261, 0.83] }),
    L: onBall(0.954, -0.12, 0.362, { behind: true, fingers: [-0.13, 0.968, 0.382], elbow: [0.74, 0.58, 0.086] }),
    R: onBall(0.939, -0.127, 0.428, { behind: true, fingers: [-0.13, 0.968, 0.382], elbow: [0.767, 0.62, 0.12] }),
    ball: gripped(-0.107, 2.204, 0.321, -11),
  },
};

export function keyDrawing(name: MoveName, bones: Bones, angle: number): Rig | null {
  const key = keys[name];
  if (!key) return null;
  const recipe = cook({
    name,
    steps: 2,
    travels: true,
    loop: false,
    write(page): void {
      page.key(0, key);
    },
  });
  return viewpoint(recipe.pose(0, bones), angle);
}
