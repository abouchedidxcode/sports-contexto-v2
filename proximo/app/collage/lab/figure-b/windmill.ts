import { air, flying, gripped, loose, onBall, palmed, plant, type Hand } from "@/collage/moves/goals";
import { cook } from "@/collage/moves/recipe";
import type { Vec3 } from "@/collage/contract/figure";

// The shoulder carries the arm down across the ribs and then up along
// a long arc. The palm and ball turn with the wrist, never the screen.
function swing(degrees: number, front: number, reach = 0.98): Hand {
  const a = (degrees * Math.PI) / 180,
    x = Math.sin(a),
    y = -Math.cos(a);
  return air(reach * x, reach * y, front, {
    shape: "palm",
    fingers: [x, y, 0.068],
    palm: [y, -x, 0.42],
    elbow: [x - 0.23 * y, y + 0.23 * x, -0.22],
  });
}
const fan = (fingers: Vec3): Hand => air(0.74, -0.31, 0.37, { shape: "open", fingers, palm: [0, -1, 0.31] });
const rise = 1.06;
export const windmill = cook({
  name: "windmill",
  steps: 29,
  travels: true,
  loop: false,
  beats: { leave: 8, slam: 16, land: 23 },
  write(page): void {
    page.from(-1.36, 0.6).key(0, {
      hips: [0, 0.857, 0],
      lift: 0,
      pelvis: [-18, 8, 7],
      chest: [12, 14, -7],
      head: [0, 2, 4],
      footL: plant(0.19, 0.12, 4),
      footR: flying(0.04, -0.56, -0.52, 30),
      ball: gripped(-0.29, -0.28, 0.675),
      L: onBall(1, 0.21, 0.32),
      R: onBall(0.86, -0.35, 0.21),
    });
    page.from(-0.874, 0.34).key(3, {
      hips: [0, 0.823, 0],
      pelvis: [15, 7, -4],
      chest: [-17, 8, 9],
      head: [0, 1, -4],
      footR: plant(0.184, 0.17, 7),
      footL: flying(0.18, -0.44, -0.16, 27),
      ball: gripped(-0.42, 0.068, 0.631),
    });
    page.from(-0.49, 0.13).key(5, {
      hips: [0, 0.75, 0.063],
      pelvis: [22, 14, 2],
      chest: [4, 20, 5],
      head: [0, 6, -2],
      footL: plant(0.17, 0.036, -15),
      footR: flying(0.186, -0.56, -0.49, 6),
      ball: gripped(0.17, -0.082, 0.794),
      R: onBall(0.8, -0.38, 0.21),
      L: onBall(1, 0.35, 0.28),
    });
    page.from(-0.49, 0.13).key(7, {
      hips: [0.043, 0.674, 0.027],
      pelvis: [16, 18, 6],
      chest: [25, 24, 11],
      footR: plant(0.21, 0.09, 18),
      ball: gripped(0.41, 0.042, 0.714),
      R: onBall(1, -0.37, 0.54),
    });
    page.key(8, {
      hips: [0.13, 1.017, -0.08],
      lift: 0,
      pelvis: [25, 3, 7],
      chest: [32, -2, 12],
      head: [0, -7, -4],
      footR: plant(0.21, 0.09, 18, 38),
      footL: plant(0.17, 0.036, -15, 44),
      ball: gripped(0.37, 0.39, 0.739),
      R: onBall(1, -0.1, 0.32),
      L: onBall(0.883, 0.07, 0.34),
    });
    page.from(-0.34, 0.06).key(9, {
      hips: [0, 1, 0],
      lift: 0.31,
      pelvis: [29, 2, 7],
      chest: [33, 0, 11],
      head: [0, -6, 6],
      footR: flying(-0.072, -0.867, -0.345, 42),
      footL: flying(0.194, -0.65, 0.25, 37),
      ball: palmed("R"),
      R: air(-0.49, -0.39, 0.617, { shape: "palm", fingers: [-0.66, -0.44, 0.29], palm: [-0.38, 0.821, 0.23] }),
      L: air(0.557, 0.16, 0.661, { shape: "open", fingers: [0.532, 0.22, 0.72] }),
    });
    page.from(-0.16, 0).key(10, {
      hips: [0, 1, 0],
      lift: 0.628,
      pelvis: [19, 0, 7],
      chest: [14, -4, 9],
      R: swing(-24, 0.632, 0.66),
      L: air(0.517, 0.364, 0.592, { shape: "open", palm: [-0.672, 0.157, 0.39], fingers: [0.8, 0.46, 0.281] }),
    });
    page.key(11, {
      lift: 0.821,
      pelvis: [12, -5, 5],
      chest: [-6, -5, 2],
      R: swing(17, 0.41, 0.837),
      L: air(0.62, 0.15, 0.448, { shape: "open", fingers: [0.865, 0.22, 0.381] }),
      footL: flying(0.362, -0.321, 0.31, 31, 19, { knee: [0.6, 0.58, 0.851] }),
      footR: flying(0.095, -0.721, -0.497, 39),
    });
    page.from(0, 0).key(12, {
      hips: [0, 1, 0],
      lift: 0.965,
      pelvis: [1, -2, 1],
      chest: [-15, -8, -7],
      head: [0, -4, 4],
      R: swing(55, -0.088),
      L: fan([0.72, -0.22, 0.416]),
    });
    page.key(13, {
      lift: rise,
      pelvis: [-13, 3, -4],
      chest: [-23, -6, -14],
      R: swing(93, -0.129, 1.072),
      footL: flying(0.317, -0.293, -0.039, 36, 17, { knee: [0.66, 0.51, 0.831] }),
      footR: flying(-0.06, -0.484, -0.644, 43),
    });
    page.key(14, {
      lift: rise + 0.052,
      pelvis: [-21, 4, -3],
      chest: [-22, -5, -11],
      head: [0, -8, -5],
      R: air(0.924, 0.687, -0.122, {
        fingers: [0.55, 0.886, 0.071],
        palm: [-0.89, 0.56, -0.681],
        elbow: [1, 0.14, -0.28],
        shape: "palm",
      }),
      L: air(0.64, -0.618, 0.31, { shape: "open", fingers: [0.49, -0.712, 0.298], palm: [-0.35, -0.3, 0.63] }),
    });
    page.key(15, {
      lift: rise + 0.069,
      pelvis: [-12, -2, 4],
      chest: [-9, -8, 8],
      head: [0, -7, 6],
      ball: palmed("R", 114),
      R: air(0.465, 1.234, 0.085, {
        fingers: [0.871, 0.522, 0.115],
        palm: [-0.5, 0.86, 0.193],
        elbow: [1, 0.08, -0.22],
        shape: "palm",
      }),
      footL: flying(0.296, -0.517, -0.328, 37),
      footR: flying(0.02, -0.609, -0.669, 47),
    });
    page.key(16, {
      lift: rise,
      ball: loose([-0.446, 3.05, -0.13], 144),
      chest: [7, 14, 7],
      head: [0, 7, 4],
      R: air(0.159, 1.178, -0.354, { fingers: [-0.03, 0.86, -0.52], palm: [-0.42, -0.7, -0.83], shape: "grip" }),
      L: air(0.632, -0.465, 0.169, { shape: "open" }),
    });
    page.key(17, { lift: 0.974, ball: loose([-0.446, 2.696, -0.132], 171) });
    page.key(19, {
      lift: 0.68,
      pelvis: [12, 5, 3],
      chest: [18, 12, 4],
      head: [0, 6, -2],
      R: air(0.338, 0.601, 0.43, { shape: "open" }),
      L: air(0.621, -0.573, -0.02),
      footL: flying(0.074, -0.833, -0.142, 30),
      footR: flying(0.146, -0.744, 0.143, 22),
      ball: loose([-0.457, 1.798, -0.128], 227),
    });
    page.key(22, { ball: loose([-0.552, 0.23, -0.017], 322) });
    page.key(23, {
      hips: [0, 0.944, 0],
      lift: 0,
      pelvis: [7, 12, 2],
      chest: [16, 16, 6],
      head: [0, 2, 3],
      R: air(0.713, 0.243, 0.245, { shape: "open" }),
      L: air(0.703, -0.091, 0.378, { shape: "open" }),
      footL: plant(0.342, 0.081, 26, 18),
      footR: plant(0.287, 0.033, 11, 13),
    });
    page.key(25, {
      hips: [0, 0.586, -0.124],
      pelvis: [12, 25, 4],
      chest: [8, 32, 5],
      head: [0, 11, 2],
      R: air(0.669, -0.343, 0.238, { shape: "open" }),
      L: air(0.639, -0.398, 0.352, { shape: "open" }),
      footL: plant(0.342, 0.081, 26),
      footR: plant(0.287, 0.033, 11),
      ball: loose([-0.72, 0.882, 0.103], 379),
    });
    page.key(28, {
      hips: [0.044, 0.93, -0.016],
      chest: [-4, 8, -3],
      head: [0, -4, 1],
      R: air(0.31, -0.836, 0.071, { shape: "fist" }),
      L: air(0.226, -0.888, 0.19, { shape: "fist" }),
      ball: loose([-0.979, 1.053, 0.26], 448),
    });
  },
});
export const stripSteps = [0, 3, 5, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 19, 23, 25];
