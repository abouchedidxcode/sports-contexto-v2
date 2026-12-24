import type { Art } from "../pen";
import { desk } from "../sheet";
import { round, rounded, spec, starry } from "./shapes";

/** Things from the court and the stands. Nobody's brand, nobody's mark. */

export function whistle(seed = 1): Art {
  const body = "4,31* 30,28 55,25.5 70,25 86,32 96,48 95,65 84,80 67,85.5 50,80 40,68 37,53* 22,52.5 7,52*";
  return desk(`whistle ${seed}`)
    .tube("two", "85,18 71,8 66,-7 78,-18 96,-16 106,-3 103,10 92,18", 4.6, { weight: 2.1 })
    .body("pale", round(88, 24, 9.5), { weight: 2.6 }).body("paper", round(88, 24, 4.6), { weight: 1.9 })
    .body("one", body, { weight: 3.2 })
    .shade(body, [58, 44], [90, 84], 0.76)
    .body("two", "4,31* 17,29.6* 19.5,52.4* 7,52*", { weight: 2.4 })
    .shade("4,31* 17,29.6* 19.5,52.4* 7,52*", [10, 32], [14, 54], 0.5)
    .black("40.5,27.4* 58,25.8* 54,41* 39,41.6*")
    .body("paper", round(48.5, 36.5, 5.4), { weight: 1.6 })
    .edge("40.5,27.4* 58,25.8* 54,41* 39,41.6*", { weight: 2.1 })
    .edge(round(67, 55, 18.5), { weight: 2.1 })
    .line("55,46 59,41.5 65,39.5", { weight: 1.9 }).line("53,53 54,49.5", { weight: 1.6 })
    .line("22,34 35,32.6", { weight: 1.7 }).line("23,38.5 30,37.8", { weight: 1.4 }).line("88,42 91,52 90,62", { weight: 1.6 })
    .line("36,17 31,7", { weight: 2.6, taper: [0.5, 0.9] }).line("46,14.5 45.5,2", { weight: 2.6, taper: [0.5, 0.9] }).line("27,22 19,15.5", { weight: 2.4, taper: [0.5, 0.9] })
    .done("whistle", [60, 50]);
}

export function sneaker(seed = 1): Art {
  const upper = "8,72* 9,55 11,38 7.5,19* 17,13 28,12.5 38,15* 46,25 54,36 64,45 80,51 93,53.5 104,59 110,72* 98,76 80,75 56,73 30,73";
  const sole = "6,78* 8,87.5 18,91 60,92 98,91.5 108.5,87 110.5,77* 97,83 60,84.5 22,83.5";
  const middle = "4.5,70* 6,80.5 20,84.5 60,85.5 97,84.5 111,79.5 111,71* 98,75.5 80,74.5 56,72.5 30,72.5";
  const drawing = desk(`sneaker ${seed}`)
    .body("two", "35,17* 38,6 45,2.5 52,7 55,22* 46,26*", { weight: 2.6 })
    .body("one", upper, { weight: 3.1 })
    .shade(upper, [38, 38], [66, 82], 0.78)
    .body("two", "7.5,19* 17,13 28,12.5 38,15* 42,25 38,33 26,34 10.5,32.5*", { weight: 2.4 })
    .shade("7.5,19* 17,13 28,12.5 38,15* 42,25 38,33 26,34 10.5,32.5*", [18, 18], [34, 36], 0.58)
    .body("two", "10,47* 18,48 24,56 26,73* 8,72.5*", { weight: 2.2 })
    .shade("10,47* 18,48 24,56 26,73* 8,72.5*", [12, 48], [22, 76], 0.6)
    .body("paper", "87,51.6* 97,54 105,60 110,72* 98,75.5 90,75* 85.5,67 84.5,58*", { weight: 2.4 })
    .shade("87,51.6* 97,54 105,60 110,72* 98,75.5 90,75* 85.5,67 84.5,58*", [94, 56], [100, 80], 0.42)
    .body("paper", "38,15* 46,18.5* 53,30 62,40 72,47 82,51.5* 77.5,60* 64,55 52,45 43,31", { weight: 2.3 })
    .line("26,72 31,57 41,48 51,47.5", { weight: 1.9 }).line("58,72 65,63 74,61.5", { weight: 1.9 })
    .line("28.5,71 33.5,58.5 42.5,50.5", { weight: 0.9 }).line("61,72 67.5,65.5 75,64", { weight: 0.9 })
    .line("12.5,37 24,39 37,37.5", { weight: 1.7 })
    .tube("paper", "7.5,20 2,15.5 3.5,9.5 10.5,14", 2.6, { weight: 1.7 });
  for (const [x, y] of [[79, 58.5], [82.5, 63], [77.5, 65.5], [73, 66.5], [81.5, 69]] as const) drawing.black(round(x, y, 1.05));
  for (const [a, b, c, d] of [[40, 24.5, 53.5, 17.5], [44.5, 33.5, 58, 26.5], [50, 42, 63, 34.5], [57, 49.5, 69.5, 41.5], [65.5, 55.5, 76.5, 47]] as const) drawing.tube("paper", `${a},${b} ${(a + c) / 2},${(b + d) / 2 - 1.2} ${c},${d}`, 4.8, { weight: 1.7 });
  drawing
    .tube("paper", "49,14.5 57,5.5 66,5 65,12 53,16.5", 2.9, { weight: 1.5 }).tube("paper", "47,15 41,8 32,5.5 31,11 45,16.5", 2.9, { weight: 1.5 })
    .tube("paper", "49,16 59,21 64,27.5", 2.7, { weight: 1.4 })
    .body("two", sole, { weight: 2.6 })
    .body("paper", middle, { weight: 2.8 })
    .shade(middle, [54, 76], [70, 88], 0.4)
    .line("9,77.5 34,79.6 62,80 88,79.4 107,75.6", { weight: 1.4, taper: [0.6, 0.5] })
    .shade(sole, [40, 80], [60, 92], 0.55);
  for (let x = 17; x < 104; x += 7.4) drawing.line(`${x},86.8 ${x - 0.8},91`, { weight: 1.5, taper: [0.9, 0.8] });
  return drawing.done("sneaker");
}

export function stopwatch(seed = 1): Art {
  const [cx, cy] = [46, 63];
  const face = round(cx, cy, 31);
  const turned = (angle: number, reach: number): [number, number] => [cx + Math.sin((angle * Math.PI) / 180) * reach, cy - Math.cos((angle * Math.PI) / 180) * reach];
  const wedge = spec([[cx, cy, true], [...turned(-4, 24), true], turned(22, 24.4), [...turned(46, 24), true]]);
  const drawing = desk(`stopwatch ${seed}`)
    .body("two", "72,24* 80,31* 74.5,37.5* 66.5,30.5*", { weight: 2.3 }).body("one", "75.5,16.5* 87.5,27* 83,32.5* 70.5,21.5*", { weight: 2.5 })
    .body("pale", "40,12* 52,12* 52.5,25* 39.5,25*", { weight: 2.5 })
    .line("43.5,14 43.3,23", { weight: 1.2 }).line("47.5,14 47.6,23", { weight: 1.2 })
    .body("two", rounded(33, 1, 26, 12, 3.4), { weight: 2.8 })
    .shade(rounded(33, 1, 26, 12, 3.4), [42, 3], [52, 15], 0.6)
    .body("one", round(cx, cy, 41), { weight: 3.3 })
    .shade(round(cx, cy, 41), [38, 40], [78, 100], 0.8)
    .body("paper", face, { weight: 2.6 })
    .shade(face, [46, 60], [72, 92], 0.36)
    .body("two", wedge, { weight: 1.6 });
  for (let hour = 0; hour < 12; hour++) {
    const isLong = hour % 3 === 0;
    const [from, to] = [turned(hour * 30, 28.4), turned(hour * 30, isLong ? 22.8 : 25.4)];
    drawing.line(`${from.join(",")} ${to.join(",")}`, { weight: isLong ? 2.7 : 1.7, taper: [0.95, 0.8] });
  }
  const [tip, tail] = [turned(46, 25.5), turned(226, 7.5)];
  return drawing
    .line(`${tail.join(",")} ${cx},${cy} ${tip.join(",")}`, { weight: 3.3, taper: [0.95, 0.35] })
    .black(round(cx, cy, 3.5)).flat("paper", round(cx, cy, 1.3))
    .edge(round(cx, cy + 13.5, 5.6), { weight: 1.4 }).line(`${cx},${cy + 13.5} ${cx - 2.6},${cy + 11}`, { weight: 1.3 })
    .line("21,55 25,46.5 32,40.5", { weight: 1.9 }).line("9,56 11.5,47", { weight: 1.8 })
    .done("stopwatch", [cx, cy]);
}

export function card(seed = 1): Art {
  const [frame, view] = [rounded(5, 5, 62, 90, 2.4), "10,10* 62,10* 62,66* 10,66*"];
  const drawing = desk(`card ${seed}`)
    .body("paper", rounded(0, 0, 72, 100, 4.5), { weight: 2.8 })
    .shade(rounded(0, 0, 72, 100, 4.5), [40, 70], [70, 104], 0.24)
    .flat("one", frame)
    .shade(frame, [30, 30], [66, 100], 0.62)
    .flat("two", view);
  // Rays from behind the shoulders.
  for (let ray = 0; ray < 9; ray++) {
    const [a, b] = [-172 + ray * 20.5, -172 + ray * 20.5 + 9.5].map((angle) => (angle * Math.PI) / 180) as [number, number];
    const reach = (angle: number): [number, number] => {
      const [dx, dy] = [Math.cos(angle), Math.sin(angle)];
      const far = Math.min(dx > 0 ? 26 / dx : -26 / dx, dy < 0 ? -34 / dy : 1e3);
      return [36 + dx * far, 44 + dy * far];
    };
    drawing.flat("pale", spec([[36, 44, true], [...reach(a), true], [...reach(b), true]]));
  }
  return drawing
    .shade(view, [30, 8], [44, 72], 0.5)
    .black("11,66* 13,57 22,51.5 30.5,48.4* 30.6,43* 27.6,39 26.8,33.4* 25,33 24.4,28.4 26.4,26.8* 26,21 25.2,13.4* 30,11.8 36,11.4 42,11.8 47,13.4* 46.2,21 45.8,26.8* 47.8,28.4 47.2,33 45.4,33.4* 44.6,39 41.6,43* 41.7,48.4* 50,51.5 59,57 61.5,66*")
    .flat("one", "20.5,65.4* 21.5,57 24.5,52.2* 30,56.5 36,58 42,56.5 47.5,52.2* 50.5,57 51.5,65.4*")
    .flat("pale", "28,20* 28,16.4* 33,14.6* 31,17*", "28.6,36 28,29* 30,30 30.6,36", "13.6,63 15.4,58.4 20,54.8 17,59.6 15.6,64.4")
    .edge(view, { weight: 2.2 })
    .body("paper", "10,71* 62,71* 62,81.5* 10,81.5*", { weight: 1.9 })
    .line("14,76.6 20,74.4 25,78 31,74.6 37,77.6 43,75.4", { weight: 2.5, taper: [0.9, 0.6] })
    .line("48,76.4 57,76", { weight: 2.1 })
    .flat("paper", starry(15.5, 88.6, 3.9, 1.7), starry(25.5, 88.6, 3.9, 1.7), starry(35.5, 88.6, 3.9, 1.7))
    .line("45,87 61,86.7", { weight: 1.5 }).line("45,90.5 56,90.3", { weight: 1.3 })
    .flat("paper", "72,86* 58.5,100* 72,100*")
    .body("pale", "58.5,99.5* 60.5,88.5* 71.5,86*", { weight: 1.9 })
    .line("14,16 19,12.6", { weight: 1.2 }).line("14,21 23,14", { weight: 1.2 })
    .done("card");
}

export function ticket(seed = 1): Art {
  const [long, high, tear] = [112, 52, 80];
  const teeth: [number, number, boolean][] = [];
  for (let i = 0; i <= 8; i++) { teeth.push([1.6, high - (i * high) / 8, true]); if (i < 8) teeth.push([4.4, high - ((i + 0.5) * high) / 8, false]); }
  const notch = (y: number, way: 1 | -1): [number, number, boolean][] => ([[tear + 5 * way, y, true], [tear + 3.6 * way, y + (y ? -3.7 : 3.7), false], [tear, y + (y ? -5 : 5), false], [tear - 3.6 * way, y + (y ? -3.7 : 3.7), false], [tear - 5 * way, y, true]]);
  const body = spec([...notch(0, -1), [long, 0, true], [long, high, true], ...notch(high, 1), ...teeth]);
  const drawing = desk(`ticket ${seed}`)
    .body("one", body, { weight: 3 })
    .shade(body, [50, 14], [70, 58], 0.62)
    .body("paper", rounded(9.5, 7, 62, 38, 2.6), { weight: 2 })
    .shade(rounded(9.5, 7, 62, 38, 2.6), [44, 26], [74, 50], 0.26)
    .body("two", starry(25, 26.6, 13, 5.8, 5, { turn: -84 }), { weight: 2.1 })
    .shade(starry(25, 26.6, 13, 5.8, 5, { turn: -84 }), [24, 22], [32, 40], 0.6)
    .line("43,15.6 50,14.6 58,15.8 66,14.8", { weight: 3.4, taper: [0.9, 0.7] })
    .line("43,23.4 62,23", { weight: 2 }).line("43,29 57,28.8", { weight: 1.7 })
    .line("43,37.4 47,35 51,38 55,34.8 60,37.6 66,35", { weight: 1.7 });
  for (let y = 7.6; y < high - 6; y += 5.2) drawing.line(`${tear},${y} ${tear},${y + 2.7}`, { weight: 1.7, taper: [0.9, 0.9] });
  let x = 88.5;
  for (const wide of [2.6, 1.1, 1.8, 3, 1.1, 2.2, 1.4]) { drawing.flat("paper", `${x - 0.6},8* ${x + wide + 0.9},8* ${x + wide + 0.9},44* ${x - 0.6},44*`); x += wide + 1.35; }
  x = 88.5;
  for (const wide of [2.6, 1.1, 1.8, 3, 1.1, 2.2, 1.4]) { drawing.black(`${x},9* ${x + wide},8.7* ${x + wide},43* ${x},43.4*`); x += wide + 1.35; }
  return drawing.done("ticket");
}
