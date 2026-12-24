import type { Bones, Rig } from "@/collage/contract/figure";
import { air, flying, palmed } from "@/collage/moves/goals";
import { cook } from "@/collage/moves/recipe";
import type { Key } from "@/collage/moves/track";
import { viewpoint } from "./angle";

/** A portrait key for the sky hook. Open the guide hand and use the
 * last instant of wrist extension before releasing the ball. */
const extension: Key = {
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
};
const reach = cook({
  name: "hook",
  steps: 2,
  travels: true,
  loop: false,
  write(page): void {
    page.key(0, extension);
  },
});

export function hook(bones: Bones, angle: number): Rig {
  return viewpoint(reach.pose(0, bones), angle);
}
