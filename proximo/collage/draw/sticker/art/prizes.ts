import type { Point } from "../../geometry";
import type { Art } from "../pen";
import { desk } from "../sheet";
import { round, rounded, spec, starry } from "./shapes";

export function trophy(seed = 1): Art {
  const cup = "17,10* 18.5,32 29,53 43,64* 57,64* 71,53 81.5,32 83,10*";
  const rim = "13,9.5 30,4.6 50,3.4 70,4.6 87,9.5 70,14.6 50,16 30,14.6";
  return desk(`trophy ${seed}`)
    .tube("two", "21,17 9,13.5 2.5,25 8,41 28,51", 6.4, { weight: 2.6 })
    .tube("two", "79,17 91,13.5 97.5,25 92,41 72,51", 6.4, { weight: 2.6 })
    .body("one", cup, { weight: 3.2 })
    .shade(cup, [42, 22], [80, 60], 0.8)
    .body("paper", rim, { weight: 2.7 })
    .black("20,9.6 34,6.9 50,6.2 66,6.9 80,9.6 66,12.4 50,13.2 34,12.4")
    .flat("one", "52,13 66,12.2 78.5,9.9 66,10.4")
    .flat("paper", "22,20* 26,20.6* 28.5,37 35,49.5* 27,41 23,31")
    .body("paper", starry(52, 37, 13.5, 6, 5, { turn: -86 }), { weight: 2.2 })
    .shade(starry(52, 37, 13.5, 6, 5, { turn: -86 }), [50, 34], [62, 50], 0.36)
    .body("one", "42.5,64* 57.5,64* 54,73 57.5,83* 42.5,83* 46,73", { weight: 2.6 })
    .shade("42.5,64* 57.5,64* 54,73 57.5,83* 42.5,83* 46,73", [46, 66], [58, 82], 0.7)
    .body("two", round(50, 71.6, 10, 0.42), { weight: 2.3 })
    .body("one", "35,82.5* 65,82.5* 69,91* 31,91*", { weight: 2.6 })
    .shade("35,82.5* 65,82.5* 69,91* 31,91*", [44, 82], [66, 92], 0.7)
    .body("two", "24.5,91* 75.5,91* 77,107* 23,107*", { weight: 2.9 })
    .shade("24.5,91* 75.5,91* 77,107* 23,107*", [40, 92], [70, 110], 0.62)
    .body("paper", rounded(36, 94.6, 28, 8.6, 1.4), { weight: 1.7 })
    .line("40,99.2 46,97.8 52,100 60,98.4", { weight: 1.8 })
    .line("74,24 72.5,36 67,46", { weight: 1.7 })
    .done("trophy");
}

export function medal(seed = 1): Art {
  const [cx, cy] = [38, 74];
  const bumps = 22;
  const edge = spec(Array.from({ length: bumps * 2 }, (_, i): [number, number] => {
    const turn = (i / (bumps * 2)) * Math.PI * 2;
    const reach = i % 2 === 0 ? 31 : 28.4;
    return [cx + Math.cos(turn) * reach, cy + Math.sin(turn) * reach];
  }));
  const face = round(cx, cy, 21.5);
  return desk(`medal ${seed}`)
    .body("two", "76,0* 53,0* 23,42* 40,52*", { weight: 2.7 })
    .shade("76,0* 53,0* 23,42* 40,52*", [56, 16], [36, 52], 0.72)
    .flat("paper", "68.5,1* 61,1* 28.6,45* 34.4,48.6*")
    .body("two", "0,0* 23,0* 53,42* 36,52*", { weight: 2.9 })
    .shade("0,0* 23,0* 53,42* 36,52*", [16, 14], [46, 54], 0.5)
    .flat("paper", "7.5,1.4* 15,1.4* 47.4,45* 41.6,48.6*")
    .line("7.5,1.4 41,47", { weight: 1.5, taper: [0.9, 0.8] }).line("15,1.4 46.4,43.6", { weight: 1.5, taper: [0.9, 0.8] })
    .body("pale", rounded(28.5, 38.5, 19, 8, 2.6), { weight: 2.5 })
    .body("one", edge, { weight: 3 })
    .shade(edge, [30, 60], [64, 100], 0.8)
    .body("paper", face, { weight: 2.5 })
    .shade(face, [36, 70], [56, 94], 0.38)
    .body("one", starry(cx, cy + 0.8, 16, 7.2, 5, { turn: -92, uneven: 0.3 }), { weight: 2.5 })
    .shade(starry(cx, cy + 0.8, 16, 7.2, 5, { turn: -92, uneven: 0.3 }), [36, 68], [48, 90], 0.6)
    .line("18.5,66 22,58.5 28,54.4", { weight: 1.7 }).line("11.6,69 13.6,62", { weight: 1.7 })
    .done("medal", [cx, 0]);
}

/** Rays standing around something, for prizes and good news. `count` strokes between two circles. */
export function cheer(inner = 34, outer = 48, count = 14, seed = 1): Art {
  const drawing = desk(`cheer ${seed}`);
  for (let i = 0; i < count; i++) {
    const turn = (i / count) * Math.PI * 2 + 0.12;
    const at = (reach: number): Point => [50 + Math.cos(turn) * reach, 50 + Math.sin(turn) * reach];
    const [from, to] = [at(inner), at(i % 2 ? outer * 0.9 : outer)];
    drawing.line(`${from.join(",")} ${to.join(",")}`, { weight: 4.2, taper: [0.45, 1] });
  }
  return drawing.done("cheer");
}
