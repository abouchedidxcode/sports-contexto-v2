import type { Bones, MoveOptions, Rig } from "../../contract";
import { arm, dangle, gripped, onBall, onHip, onSide, palmed, plant } from "../../moves/goals";
import { cook, type Recipe } from "../../moves/recipe";
import type { Key } from "../../moves/track";

const pose = (heading: number, key: Key): Recipe => ({ name: "stand", steps: 4, loop: false, write(page) { page.head(heading); page.key(0, key); } });

/** Seven ways to stand about. Weight on one leg, a turn in the shoulders, nobody square to the reader. */
export const ATTITUDES: Record<string, Recipe> = {
  /* Hands on the hips, far hip out, looking back over the shoulder. */
  "kareem-abdul-jabbar": pose(0, {
    hips: [0.075, 0.965, 0], pelvis: [-20, -2, 6], chest: [-30, -5, -5], head: [6, 0, 3],
    footL: plant(0.17, -0.02, 30), footR: plant(0.32, 0.14, 24), L: onHip(), R: onHip(),
  }),
  /* Ball clamped against the hip, the other arm loose. */
  "bob-mcadoo": pose(0, {
    hips: [-0.075, 0.965, 0], pelvis: [22, 0, -6], chest: [30, -3, 6], head: [-6, 0, -4], ball: onSide("R", -0.02, 0.05, 0.06),
    footL: plant(0.32, 0.16, 26), footR: plant(0.16, -0.03, 18), R: onBall(0.95, -0.22, 0.3, { fingers: [-0.1, -0.6, 0.9], elbow: [1, 0, -0.5] }), L: dangle(8, 13, 20),
  }),
  /* One hand on the hip, the other hangs open. Chin up. */
  "michael-jordan": pose(0, {
    hips: [-0.07, 0.965, 0], pelvis: [-20, -3, -5], chest: [-30, -6, 6], head: [4, -3, -3], shrug: [4, -3],
    footL: plant(0.36, 0.1, 34), footR: plant(0.13, 0.0, 14), L: onHip(), R: dangle(-4, 15, 24, { shape: "relaxed" }),
  }),
  /* Loose on the balls of the feet, ball in one big hand. */
  "vince-carter": pose(0, {
    hips: [0.05, 0.94, 0], pelvis: [20, 4, 4], chest: [30, 5, -5], head: [-8, 2, 5],
    footL: plant(0.17, 0, 14, 0), footR: plant(0.38, 0.14, 36, 0), R: arm([0.55, -0.84, 0.2], [0.42, -0.72, 0.62], { shape: "palm", palm: [-0.25, -0.9, 0.35] }), ball: palmed("R", 30), L: dangle(4, 18, 34),
  }),
  /* Sleepy: shoulders down, all the weight on one side. */
  "tracy-mcgrady": pose(0, {
    hips: [0.09, 0.96, 0], pelvis: [-22, 4, 8], chest: [-30, 8, -8], head: [4, 6, 8], shrug: [-4, -6],
    footL: plant(0.15, 0, 20), footR: plant(0.4, 0.2, 40), L: onHip(), R: dangle(10, 9, 14),
  }),
  /* The finger. */
  "dikembe-mutombo": pose(0, {
    hips: [-0.07, 0.96, 0], pelvis: [18, 0, -5], chest: [26, -3, 5], head: [-8, 0, -4], shrug: [0, 4],
    footL: plant(0.34, 0.12, 28), footR: plant(0.18, 0, 20), R: arm([0.62, -0.62, 0.45], [0.18, 0.95, 0.32], { shape: "point", palm: [-0.1, 0.05, 1], fingers: [0.08, 1, 0.05] }), L: onHip(),
  }),
  /* Ball in front of the belly, looking down on everybody. */
  "yao-ming": pose(0, {
    hips: [0.06, 0.97, 0], pelvis: [-16, 0, 4], chest: [-22, 2, -4], head: [2, 7, 3], ball: gripped(0.05, -0.52, 0.72),
    footL: plant(0.19, 0, 20), footR: plant(0.3, 0.12, 30), L: onBall(0.95, -0.2, 0.05, { fingers: [-0.5, 0.35, 0.8], elbow: [1, -0.4, -0.5] }), R: onBall(0.95, -0.2, 0.05, { fingers: [-0.5, 0.35, 0.8], elbow: [1, -0.4, -0.5] }),
  }),
};
export function attitude(id: string, bones: Bones, options: MoveOptions = {}): Rig | null {
  const recipe = ATTITUDES[id];
  return recipe ? cook(recipe, options).pose(0, bones) : null;
}
