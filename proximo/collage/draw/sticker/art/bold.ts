import type { Art } from "../pen";
import { desk } from "../sheet";
import { round, starry } from "./shapes";

/** Loud shapes for the moments that shout. */

export function star(seed = 1): Art {
  const body = starry(50, 53, 50, 22.5, 5, { turn: -96, uneven: 0.35, seed: seed + 3 });
  return desk(`star ${seed}`)
    .body("one", body, { weight: 3.1 })
    .shade(body, [46, 42], [72, 100], 0.66)
    .line("43,24 38,37", { weight: 1.7 }).line("48.5,21 45,31", { weight: 1.5 }).line("22,43 31,43.5", { weight: 1.4 })
    .done("star");
}

export function burst(seed = 1): Art {
  const outer = starry(50, 50, 50, 31, 13, { uneven: 1.25, seed: seed + 11 });
  const inner = starry(51, 51, 27.5, 17, 11, { uneven: 1.1, turn: -70, seed: seed + 5 });
  return desk(`burst ${seed}`)
    .body("one", outer, { weight: 2.9 })
    .shade(outer, [38, 34], [78, 96], 0.72)
    .body("paper", inner, { weight: 2.3 })
    .shade(inner, [46, 46], [70, 74], 0.34)
    .line("41,44 46,47", { weight: 1.3 }).line("45,39.5 48,43.5", { weight: 1.3 })
    .done("burst");
}

export function bolt(seed = 1): Art {
  const body = "61,2* 17,53* 42,54* 27,99* 81,41* 55,39.5* 79,4*";
  return desk(`bolt ${seed}`)
    .block("two", body, 7, 4, { weight: 2.8 })
    .body("one", body, { weight: 3.2 })
    .shade(body, [52, 24], [40, 96], 0.7)
    .line("55,14 42,29.5", { weight: 1.8 }).line("38,34 32,41", { weight: 1.5 }).line("61,13 56,19", { weight: 1.3 })
    .done("bolt");
}

export function flame(seed = 1): Art {
  const outer = "50,98.5 26,94 11,77 12,56 23,36* 27,50 35,55 33,37 43,17 59,2* 56,19 66,33 74,47 80,37* 91,57 88,79 73,94.5";
  const middle = "51,95 37,91.5 29,79 33,65 43,50* 46,62 54,67 60,54* 70,69 69,84 63,92";
  return desk(`flame ${seed}`)
    .body("one", outer, { weight: 3.1 })
    .shade(outer, [48, 44], [88, 94], 0.72)
    .body("two", middle, { weight: 2.3 })
    .flat("paper", "51,93 44,88 43.5,80 50.5,68* 57.5,78 59,87")
    .line("46,89 44.5,81 50,72", { weight: 1.5 })
    .line("20,56 18,68 21,79", { weight: 1.7 }).line("49,22 42,33 40,43", { weight: 1.7 }).line("82,55 84,66", { weight: 1.5 })
    .done("flame");
}

export function crown(seed = 1): Art {
  const body = "14,74* 4,33* 21.5,52* 27,17* 40.5,47* 50,8* 60.5,47* 74,16* 79.5,52* 97,32* 87.5,74* 69,79 50,80.5 31,79";
  const band = "13,73.5* 31,78.5 50,80 69,78.5 88.5,73.5* 86.5,89* 68,94.5 50,96 32,94.5 15.5,89*";
  const drawing = desk(`crown ${seed}`)
    .body("one", body, { weight: 3 })
    .shade(body, [38, 44], [88, 82], 0.74)
    .line("27,24 26.5,40", { weight: 1.6 }).line("50,17 49.5,36", { weight: 1.7 }).line("10,42 15,58", { weight: 1.6 }).line("73.5,24 74,37", { weight: 1.4 })
    .body("two", band, { weight: 2.8 })
    .shade(band, [40, 80], [90, 94], 0.6)
    .body("paper", "50,81.5* 57.5,88* 50,94* 42.5,88*", { weight: 1.9 })
    .body("paper", round(28.5, 86, 3.3), { weight: 1.7 }).body("paper", round(71.5, 86, 3.3), { weight: 1.7 });
  for (const [x, y] of [[4, 30], [27, 13.5], [50, 5], [74, 12.5], [97, 29]] as const) drawing.body("paper", round(x, y, 4.7, 1, x), { weight: 2.2 });
  return drawing.done("crown");
}

export function arrowSign(seed = 1): Art {
  const body = "3,38* 30,34.5 55,33.5* 52,12* 98,49* 57,91* 56.5,67.5* 30,67.5 6,65*";
  return desk(`arrow ${seed}`)
    .block("two", body, 5, 6, { weight: 2.7 })
    .body("one", body, { weight: 3.1 })
    .shade(body, [40, 38], [58, 84], 0.68)
    .line("12,43 34,40", { weight: 1.8 }).line("12,48.5 21,47.5", { weight: 1.4 }).line("60,25 70,33", { weight: 1.7 })
    .done("arrow");
}

export function iceCube(seed = 1): Art {
  const puddle = "3,92 20,86.5 50,88 80,85.5 98,92 84,98.5 50,100 16,98.5";
  return desk(`ice ${seed}`)
    .body("pale", puddle, { weight: 2.1 })
    .flat("paper", "14,91 26,89.5 23,93")
    .flat("pale", "11,26* 48,44* 49.5,93* 44,92.5 17,78.5 12.5,73")
    .flat("two", "51,44* 89,26* 87.5,73 83,78.5 56,92.5 50.5,93*")
    .flat("paper", "46,7.5 54,7.5 84,20.5 89,26* 50,44.5* 11,26* 16,20.5")
    .shade("51,44* 89,26* 87.5,73 83,78.5 56,92.5 50.5,93*", [62, 40], [80, 88], 0.68, 0.06)
    .shade("11,26* 48,44* 49.5,93* 44,92.5 17,78.5 12.5,73", [24, 40], [48, 92], 0.4)
    .flat("paper", "18,35* 25,38.5* 27,63* 20.5,59.5*", "29,66* 34,68.5* 34.5,76* 30,73.5*")
    .flat("pale", "79,37.5* 83.5,35* 82.5,53* 78,55.5*", "72,59* 75.5,57* 75,64.5* 71.5,66.5*")
    .edge("46,7 54,7 84,20.5 90,27 87.5,73 83,79 55,93.5 45,93.5 17,79 12.5,73 10,27 16,20.5", { weight: 3.2 })
    .line("13,28.5 31,37 47.5,44.5", { weight: 2.1 }).line("87,28.5 70,36.5 53,44.5", { weight: 2.1 }).line("50,48 50.5,64 50,82", { weight: 2.2 })
    .line("36,16 47,12.5", { weight: 1.6 }).line("30,21.5 41,17.5", { weight: 1.4 }).line("56,33 67,28", { weight: 1.5 }).line("63,34.5 69,31.6", { weight: 1.2 })
    .line("41,54 37,64 40,75", { weight: 1.4 }).line("38,63 32,66", { weight: 1.1 }).line("62,52 65,60", { weight: 1.3 })
    .done("ice");
}

export function ball(seed = 1, turn = -24): Art {
  const angle = (turn * Math.PI) / 180;
  const bent = (points: readonly (readonly [number, number])[]): string => points.map(([x, y]) => {
    const [ox, oy] = [x - 50, y - 50];
    return `${50 + ox * Math.cos(angle) - oy * Math.sin(angle)},${50 + ox * Math.sin(angle) + oy * Math.cos(angle)}`;
  }).join(" ");
  const body = round(50, 50, 47, 1, seed);
  const seam = { weight: 2.3, taper: [0.9, 0.9] as const };
  return desk(`ball ${seed}`)
    .flat("one", body)
    .shade(body, [40, 36], [86, 88], 0.74)
    .line(bent([[50, 3], [46.5, 28], [46.5, 72], [50, 97]]), seam)
    .line(bent([[3, 49], [28, 54], [72, 54], [97, 49]]), seam)
    .line(bent([[19, 15], [35, 32], [35, 68], [19, 85]]), seam)
    .line(bent([[81, 15], [64, 32], [64, 68], [81, 85]]), seam)
    .edge(body, { weight: 3.3 })
    .line("19,31 26,21.5", { weight: 1.6 }).line("15.5,40 18.5,34", { weight: 1.3 })
    .done("ball");
}
