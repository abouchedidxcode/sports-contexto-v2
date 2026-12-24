import type { Art, ArtLayer } from "../pen";
import { desk, placed } from "../sheet";
import { round } from "./shapes";

/** Tools from the cutting table. */

export function magnifier(seed = 1): Art {
  const [cx, cy] = [41, 41];
  const handle = "66,57* 57,66* 88,97.5 93,100 98.5,97 100,92 97,87.5*";
  return desk(`magnifier ${seed}`)
    .body("paper", "61,53* 53,61* 60.5,69* 69,60.5*", { weight: 2.4 })
    .body("two", handle, { weight: 3.1 })
    .shade(handle, [76, 70], [82, 96], 0.76)
    .line("66.5,75.5 75.5,66.5", { weight: 2.1, taper: [0.9, 0.8] }).line("70.5,79.6 79.6,70.6", { weight: 2.1, taper: [0.9, 0.8] })
    .line("74,66 88,80", { weight: 1.6 })
    .body("one", round(cx, cy, 39), { weight: 3.2 })
    .shade(round(cx, cy, 39), [32, 30], [70, 74], 0.8)
    .body("pale", round(cx, cy, 29), { weight: 2.6 })
    .shade(round(cx, cy, 29), [42, 42], [66, 66], 0.46)
    .flat("paper", "18.5,37* 20.5,28 27,20.5 36,17.4* 37.4,22.4* 30,25.4 25,31 23.6,38*", "19.5,46.5* 24.6,45.4* 26.6,51* 22.4,53.2*")
    .line("55,60 62,54 66,45", { weight: 1.6 }).line("7.5,36 11,24.5 18,15.5", { weight: 1.7 })
    .done("magnifier", [cx, cy]);
}

/** One half: a blade that points up and a handle below, turning about 0,0. */
function half(seed: string): ArtLayer[] {
  const blade = "-4.6,9* -7,-4 -6.4,-20 -2.6,-46 2.6,-64* 3.6,-30 3.4,0 4.6,9*";
  const loop = "4.8,6* 3.6,14 -0.6,21 -1.6,31 -3.4,42 -8,51 -17,55 -26.5,49.5 -29,37 -24.6,26 -15.6,19 -8.4,13.6 -5,5*";
  const hole = "-12.6,28.4 -8.8,34 -9.6,43 -15.2,48.4 -21.4,45 -22.6,36.4 -18.6,29.4";
  return desk(`half ${seed}`)
    .body("paper", blade, { weight: 2.6 })
    .shade(blade, [-5, -34], [4, 8], 0.42)
    .line("1.4,-54 0.8,-30 0.6,-10", { weight: 1.3, taper: [0.4, 0.7] })
    .line("-3.4,-30 -1.6,-40", { weight: 1.2 }).line("-4.4,-21 -2.2,-33", { weight: 1.2 })
    .body("one", loop, { weight: 3 })
    .shade(loop, [-22, 22], [-4, 56], 0.78)
    .body("paper", hole, { weight: 2.4 })
    .line("-25.6,42 -25.8,35 -22.6,29", { weight: 1.6 }).line("0.4,10 -2.4,16.5", { weight: 1.4 })
    .layers;
}

/** Scissors opened by `degrees`. The screw stays in the same place in every pose, so poses can be swapped or turned halves animated. */
export function scissors(degrees = 40, seed = 1): Art {
  const drawing = desk(`scissors ${seed}`)
    .put(placed(half(`${seed} back`), { flip: true, turn: -degrees / 2 }))
    .put(placed(half(`${seed} front`), { turn: degrees / 2 }))
    .body("two", round(0, 0, 4.2), { weight: 2.1 })
    .line("-2.4,1.6 2.4,-1.6", { weight: 1.7, taper: [0.9, 0.9] });
  return drawing.done("scissors", [0, 0]);
}

/** A single half with its own pivot, for scissors that move in steps of your own. */
export const scissorHalf = (side: "front" | "back", seed = 1): Art => desk(`half ${seed}`).put(placed(half(`${seed} ${side}`), { flip: side === "back" })).done(`scissors-${side}`, [0, 0]);

export function tapeRoll(seed = 1): Art {
  const [cx, cy] = [43, 43];
  const outer = round(cx, cy, 41);
  const tail = "44,84.5* 70,83.5 104,85.5* 106.4,88* 105.4,90.4* 108.6,92.6* 107.8,95.2* 111,98* 80,96.5 55,95.6*";
  return desk(`roll ${seed}`)
    .body("pale", tail, { weight: 2.7 })
    .shade(tail, [60, 84], [70, 104], 0.52)
    .block("pale", outer, 11, 9.5, { weight: 2.9 })
    .shade("52,95 80,86 95,60 92,34 80,18 84,43 74,70 50,84", [70, 40], [84, 84], 0.66, 0.14)
    .body("paper", outer, { weight: 3 })
    .shade(outer, [40, 34], [70, 82], 0.44)
    .line("8.5,38 13,24 24,13", { weight: 1.4 }).line("77,50 71,65 58,75", { weight: 1.4 }).line("30,74 19,66 13,54", { weight: 1.3 }).line("49,11.6 62,16.6 71,27", { weight: 1.3 }).line("15,46 17.5,30 29,18", { weight: 1.1 }).line("71,46 66,60 52,70", { weight: 1.1 })
    .body("two", round(cx, cy, 23.5), { weight: 2.6 })
    .shade(round(cx, cy, 23.5), [36, 34], [60, 62], 0.7)
    .black(round(cx, cy, 17.6))
    .flat("one", "28.4,51 35,58 45,60 54.4,55.4 59.6,46.6 59.4,40 53,51 42,55.4 31.6,51.6")
    .line("24.6,37 28,29 35,23.6", { weight: 1.6 })
    .done("tape", [cx, cy]);
}

export function markerPen(seed = 1): Art {
  const barrel = "34,3* 100,3* 104.6,7 104.6,25 100,29* 34,29*";
  const pen = desk(`marker ${seed}`)
    .black("15.6,11.4* 4,12.8* -0.6,18.6* 4.2,20.6* 15.6,20*")
    .body("pale", "27,9.4* 15,11* 15,20.8* 27,22.6*", { weight: 2.4 })
    .body("two", "35,3* 26,7.6* 26,24.4* 35,29*", { weight: 2.6 })
    .shade("35,3* 26,7.6* 26,24.4* 35,29*", [30, 10], [32, 30], 0.6)
    .body("one", barrel, { weight: 3.1 })
    .shade(barrel, [60, 11], [60, 31], 0.8)
    .body("two", "99,3* 107,5 110.6,16 107,27 99,29*", { weight: 2.6 })
    .shade("99,3* 107,5 110.6,16 107,27 99,29*", [102, 10], [106, 30], 0.6)
    .body("paper", "48,3* 82,3* 82,29* 48,29*", { weight: 2 })
    .shade("48,3* 82,3* 82,29* 48,29*", [64, 14], [66, 32], 0.4)
    .flat("two", "48,20.6* 82,20.6* 82,25* 48,25*")
    .line("53,12.6 58,9.4 62,14 67,9.6 72,13.4 77,10.6", { weight: 2.4, taper: [0.9, 0.7] })
    .flat("paper", "37,7.2* 45,7.2* 45,9.6* 37,9.6*", "85,7.2* 97,7.2* 97,9.6* 85,9.6*")
    .layers;
  return desk(`marker ${seed} turned`).put(placed(pen, { turn: -38, about: [0, 18] })).done("marker", [0, 18]);
}
