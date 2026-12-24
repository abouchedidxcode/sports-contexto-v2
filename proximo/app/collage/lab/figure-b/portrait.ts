import { type Hand, type HandGoal, air, arm, palmed, onHip, onThigh, plant, swing } from "@/collage/moves/goals";
import { cook } from "@/collage/moves/recipe";
import type { Key } from "@/collage/moves/track";
import type { Bones, Rig } from "@/collage/contract/figure";
import { viewpoint } from "./angle";

function hip(front: number): Hand {
  const grip = onHip({ fingers: [-0.32, -0.43, 1], elbow: [0.95, 0.0, -0.26] });
  return (side, ground): HandGoal => ({ ...grip(side, ground), at: [1.074, 0.25, front] });
}

// Seven different balances and shoulder lines, expressed as IK goals, not screen coordinates.
const studies: readonly [yaw: number, key: Key][] = [
  [
    9,
    {
      hips: [0.099, 0.986, -0.021],
      pelvis: [-17, 0, 5],
      chest: [21, -3, -6],
      head: [0, 1, -4],
      footL: plant(0.157, 0.047, 6),
      footR: plant(0.264, -0.096, 31, 5),
      L: hip(0.297),
      R: arm(swing(-6, 23), swing(19, -5)),
    },
  ],
  [
    -8,
    {
      hips: [-0.091, 0.975, -0.012],
      pelvis: [20, 2, -5],
      chest: [-18, 2, 4],
      head: [0, 1, 2],
      footL: plant(0.239, -0.053, 30),
      footR: plant(0.131, 0.051, 4),
      L: arm(swing(-9, 12), swing(23, 8)),
      R: onThigh(0.288, 0.632),
    },
  ],
  [
    7,
    {
      hips: [0.061, 0.972, 0.021],
      pelvis: [19, 1, 5],
      chest: [-27, 7, -3],
      head: [0, -3, 1],
      footL: plant(0.171, -0.072, 18),
      footR: plant(0.29, 0.174, 23),
      L: hip(0.79),
      R: hip(0.698),
    },
  ],
  [
    -19,
    {
      hips: [-0.114, 0.891, -0.055],
      pelvis: [22, 2, -7],
      chest: [-11, 8, 5],
      head: [0, 3, -1],
      footL: plant(0.392, 0.093, 11),
      footR: plant(0.17, -0.069, 20),
      L: air(0.174, -0.924, 0.282, { fingers: [-0.026, -1, 0.27] }),
      R: air(0.236, -0.593, 0.411, { shape: "palm", palm: [-0.218, -0.868, -0.562], fingers: [0.33, -0.29, 0.763] }),
      ball: palmed("R"),
    },
  ],
  [
    6,
    {
      hips: [-0.073, 0.967, -0.01],
      pelvis: [-19, -2, -6],
      chest: [22, 1, 6],
      head: [0, 3, -6],
      footL: plant(0.324, -0.127, 29, 10),
      footR: plant(0.164, 0.043, 14),
      L: arm(swing(-16, 11), swing(14, 12)),
      R: arm(swing(9, 12), swing(38, 2), { fingers: [-0.32, -0.72, 0.64] }),
    },
  ],
  [
    -11,
    {
      hips: [0.048, 0.922, -0.058],
      pelvis: [-14, 6, 3],
      chest: [29, 16, -6],
      head: [0, 4, 1],
      footL: plant(0.324, 0.126, 31),
      footR: plant(0.35, -0.104, 17, 8),
      L: onThigh(0.404, 0.726, { fingers: [-0.12, -1, 0.116] }),
      R: air(0.45, 0.014, 0.462, {
        elbow: [0.339, -1, 0.401],
        shape: "point",
        fingers: [0.346, 0.984, 0.043],
        palm: [-0.18, -0.35, 0.9],
      }),
    },
  ],
  [
    -6,
    {
      hips: [0.074, 0.979, 0.014],
      pelvis: [16, 0, 4],
      chest: [-17, 2, -3],
      head: [0, 2, 3],
      footL: plant(0.235, -0.102, 22),
      footR: plant(0.216, 0.148, 28),
      L: onThigh(0.308, 0.914),
      R: arm(swing(-6, 22), swing(27, 6)),
    },
  ],
];

export function portrait(index: number, bones: Bones): Rig {
  const [degrees, key] = studies[index]!;
  const pose = cook({
    name: "stand",
    steps: 2,
    loop: false,
    write(page): void {
      page.key(0, key);
    },
  }).pose(0, bones);
  return viewpoint(pose, degrees);
}
