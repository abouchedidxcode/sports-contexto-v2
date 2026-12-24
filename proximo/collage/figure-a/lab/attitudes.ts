import type { Bones, MoveOptions, Rig } from "../../contract";
import { arm, dangle, onBall, onHip, onSide, onThigh, palmed, plant } from "../../moves/goals";
import { cook, type Recipe } from "../../moves/recipe";
import type { Key } from "../../moves/track";

const pose = (heading: number, key: Key): Recipe => ({ name: "stand", steps: 4, loop: false, write(page) { page.head(heading); page.key(0, key); } });

/** Seven ways to stand about. Weight on one leg, hips and shoulders turned against each other, nobody square to the reader. */
export const ATTITUDES: Record<string, Recipe> = {
  /* Long and at ease: one hand on the hip, the other arm just hangs. */
  ease: pose(0, {
    hips: [0.085, 0.965, 0], pelvis: [30, -2, 7], chest: [2, -5, -6], head: [2, 0, 4],
    footL: plant(0.13, -0.03, 6), footR: plant(0.3, 0.2, 2), L: dangle(-6, 12, 20), R: onHip({ at: [1.1, 0.16, 0.16] }),
  }),
  /* Ball clamped against the hip, the other arm loose. */
  clamp: pose(0, {
    hips: [-0.085, 0.962, 0], pelvis: [-20, 0, -8], chest: [16, -3, 7], head: [-4, 0, -4], ball: onSide("R", -0.05, 0.08, 0.1),
    footL: plant(0.36, 0.2, 12), footR: plant(0.1, -0.03, 34), R: onBall(0.92, -0.38, 0.3, { fingers: [-0.3, -0.55, 0.85], elbow: [0.9, 0, -0.7] }), L: dangle(12, 9, 30),
  }),
  /* What can I do: both palms up, one high and far, the other low and close. */
  palmUp: pose(0, {
    hips: [0.08, 0.96, 0], pelvis: [26, -2, 7], chest: [-14, -5, -8], head: [4, -2, 7], shrug: [2, 9],
    footL: plant(0.14, -0.02, 4), footR: plant(0.36, 0.18, 14), L: arm([0.34, -0.93, -0.12], [0.52, -0.22, 0.82], { shape: "open", palm: [-0.12, 0.95, 0.3] }), R: arm([0.36, -0.92, 0.0], [0.34, 0.1, 0.93], { shape: "open", palm: [-0.1, 1, 0.2] }),
  }),
  /* Loose on the balls of the feet, ball in one big hand. */
  dangle: pose(0, {
    hips: [0.06, 0.925, 0], pelvis: [-26, 4, 5], chest: [14, 7, -7], head: [-6, 2, 6],
    footL: plant(0.17, 0.05, 30, 0), footR: plant(0.38, -0.08, 6, 14), R: arm([0.34, -0.94, 0.05], [0.16, -0.93, 0.34], { shape: "palm", palm: [-0.35, -0.75, 0.55] }), ball: palmed("R", 30), L: arm([0.45, -0.85, -0.2], [0.05, -0.6, 0.8]),
  }),
  /* Sleepy: shoulders down, all the weight on one side, a hand on the shorts. */
  sleepy: pose(0, {
    hips: [-0.095, 0.955, 0], pelvis: [-28, 4, -9], chest: [6, 8, 9], head: [-2, 6, -9], shrug: [-6, -3],
    footL: plant(0.38, 0.24, 8), footR: plant(0.1, 0, 30), L: onThigh(0.3, 0.35), R: dangle(-8, 13, 12),
  }),
  /* The finger. */
  finger: pose(0, {
    hips: [-0.075, 0.96, 0], pelvis: [-24, 0, -6], chest: [18, -4, 6], head: [-6, 0, -5], shrug: [0, 5],
    footL: plant(0.34, 0.2, 10), footR: plant(0.14, 0, 32), R: arm([0.5, -0.72, 0.42], [0.12, 0.96, 0.3], { shape: "point", palm: [-0.1, 0.05, 1], fingers: [0.08, 1, 0.05] }), L: onHip(),
  }),
  /* The ball in one hand like an apple, looking down on everybody. */
  apple: pose(0, {
    hips: [0.075, 0.965, 0], pelvis: [24, 0, 6], chest: [-16, 1, -6], head: [2, 7, 4], ball: palmed("R", 25),
    footL: plant(0.12, 0, 4), footR: plant(0.3, 0.18, 8), R: arm([0.24, -0.95, 0.1], [0.06, 0.14, 0.97], { shape: "palm", palm: [-0.05, 1, 0.12] }), L: dangle(-8, 13, 26),
  }),
};

export function attitude(name: string, bones: Bones, options: MoveOptions = {}): Rig | null {
  const recipe = ATTITUDES[name];
  return recipe ? cook(recipe, options).pose(0, bones) : null;
}
