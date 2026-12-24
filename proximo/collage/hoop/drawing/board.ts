import { seeded, type Point } from "../../draw";
import type { Pen } from "../press/plates";
import { along, arc, both, box, round, wobble } from "./shapes";

/** Half the width at the pads and the upper edge of the board that everything was measured on. */
const WIDE = 1.39;
const TOP = 4.34;
/** The target square: outer and inner edge. It hangs where the approved picture has it, its foot just above the ring. */
const TARGET = { half: 0.48, low: 2.853, high: 3.617, bar: 0.1 } as const;

/** What a round's board looks like: the cut edge, and everything that is printed inside it. */
export interface BoardPlan { outline: readonly Point[]; draw(pen: Pen): void }

/** A thick frame with a black line on both sides. The colour is worn and does not quite fill it. */
function target(pen: Pen, seed: string, half: number = TARGET.half): void {
  const outer = wobble(box(-half, TARGET.low, half, TARGET.high), 0.006, `${seed}-out`);
  const inner = wobble(box(-half + TARGET.bar, TARGET.low + TARGET.bar, half - TARGET.bar, TARGET.high - TARGET.bar), 0.006, `${seed}-in`);
  pen.wipe("spot2", outer, 0);
  pen.fill("spot1", outer, 0.55);
  pen.wipe("spot1", inner, 0.55);
  pen.specks("spot1", outer[0] as Point, outer[1] as Point, 46, `${seed}-a`);
  pen.specks("spot1", outer[0] as Point, outer[3] as Point, 26, `${seed}-b`);
  pen.specks("spot1", outer[2] as Point, outer[1] as Point, 20, `${seed}-c`);
  pen.line(round(outer), 0.0165, { seed: `${seed}-1`, shake: 0.6 });
  pen.line(round(inner), 0.0155, { seed: `${seed}-2`, shake: 0.6 });
}

/** The border line of the board and the thinner one inside it, with a narrow gap of bare paper between them. */
function frame(pen: Pen, wide: number, top: number, low: number, foot: number, seed: string): void {
  const out = wide - 0.135;
  pen.line([[-out, foot], [-out - 0.004, top - 0.07], [out, top - 0.062], [out + 0.003, foot]], 0.027, { seed: `${seed}-frame`, dry: 0.12, shake: 0.55 });
  pen.line(round([[-out + 0.103, top - 0.152], [out - 0.106, top - 0.146], [out - 0.132, low], [-out + 0.137, low - 0.004]], 0.05), 0.0168, { seed: `${seed}-face`, dry: 0.3, shake: 0.6 });
}

/** The padded U along the lower edge. Its ends are cut at an angle. */
function pads(pen: Pen, wide: number, seed: string): void {
  const u: Point[] = [
    [-wide + 0.206, 3.288], [-wide + 0.124, 3.29], [-wide + 0.062, 3.206], [-wide + 0.079, 2.578], [-wide + 0.142, 2.508],
    [wide - 0.142, 2.505], [wide - 0.077, 2.58], [wide - 0.063, 3.204], [wide - 0.126, 3.291], [wide - 0.206, 3.289],
    [wide - 0.204, 2.636], [-wide + 0.206, 2.638],
  ];
  pen.fill("spot2", u);
  const lights: [Point, Point][] = [[[-wide + 0.09, 3.2], [-wide + 0.1, 2.62]], [[-wide + 0.15, 2.532], [-0.4, 2.53]], [[0.3, 2.612], [wide - 0.22, 2.615]]];
  lights.forEach(([from, to], i) => pen.line([from, to], 0.009, { plate: "spot2", wipe: true, dry: 0.85, seed: `${seed}-light${i}` }));
  pen.dots(box(-wide, 2.48, wide, 2.66), [-wide * 0.55, 2.5], [-0.1, 2.5], 0.1, 0.34);
  pen.dots(box(0.1, 2.48, wide, 2.66), [0.25, 2.5], [0.75, 2.5], 0.24, 0);
  pen.dots(box(-wide, 2.48, -wide + 0.22, 3), [-wide, 2.5], [-wide, 2.86], 0.3, 0);
  pen.line([u[11] as Point, ...u.slice(0, 11)], 0.029, { seed: `${seed}-edge`, dry: 0.1, shake: 0.5 });
  pen.line([[wide - 0.2, 2.634], [-wide + 0.2, 2.64]], 0.02, { seed: `${seed}-lip`, dry: 0.2, shake: 0.5 });
}

/** Glass without airbrush: dots gather in the corners, broad streaks stay clear, a few scratches. */
function glass(pen: Pen, wide: number, top: number, seed: string): void {
  const [side, high, low] = [wide - 0.25, top - 0.16, 2.74];
  const slope = 0.88;
  const down = (x: number, y: number): Point => [-side, y - (x + side) * slope];
  pen.dots([[-side, high], [-0.02, high], [-0.38, 3.87], down(-0.38, 3.87)], [-side, high], [-0.5, 3.45], 0.4, 0.09);
  pen.dots([[-side, 3.02], [-0.68, 3.39], [-0.9, low], [-side, low]], [-side, 2.98], [-0.72, 2.86], 0.23, 0.05);
  pen.dots([[0.52, high], [side, high], [side, 3.05], [0.86, 3.32]], [side, high], [0.62, 3.5], 0.3, 0.04);
  pen.dots([[side, 2.98], [side, low], [0.55, low], [0.74, 2.94]], [side, low], [0.6, 2.9], 0.24, 0.05);
  const scratches: [Point[], number, number][] = [
    [[[-0.3, 3.95], [-0.56, 3.84], [-0.84, 3.62], [-1.02, 3.48]], 0.0085, 0.95],
    [[[-0.62, 3.6], [-0.86, 3.4], [-1.08, 3.22]], 0.007, 0.92],
    [[[-0.6, 3.4], [-0.65, 3.14], [-0.72, 2.84]], 0.007, 0.95],
    [[[0.12, 3.22], [0.27, 3.34]], 0.005, 0.3],
    [[[0.98, 4.02], [0.79, 3.72]], 0.0056, 0.9],
    [[[1.06, 3.92], [0.9, 3.66]], 0.0056, 0.9],
  ];
  scratches.forEach(([points, width, dry], i) => scratch(pen, points, width, dry, `${seed}-scratch${i}`));
}

/** Something was dragged over it: a few hairlines side by side, none as long as the scratch. */
function scratch(pen: Pen, points: readonly Point[], width: number, dry: number, seed: string): void {
  const random = seeded(seed);
  const lines = dry > 0.5 ? 4 : 1;
  for (let i = 0; i < lines; i++) {
    const aside = (i - (lines - 1) / 2) * 0.012 + (random() - 0.5) * 0.008;
    const [from, to] = lines === 1 ? [0, 1] : [random() * 0.45, 0.6 + random() * 0.4];
    const line = [from, (from + to) / 2, to].map((share): Point => { const [x, y] = along(points, share); return [x + aside * 0.7, y - aside]; });
    pen.line(line, width * (0.55 + random() * 0.6), { nib: "brush", dry, shake: 1.8, faint: true, seed: `${seed}-${i}` });
  }
}

const padded = (wide: number, top: number, seed: string): Point[] => wobble(both([
  [wide - 0.074, top + 0.008], [wide - 0.09, 3.376], [wide + 0.008, 3.262], [wide - 0.004, 2.574], [wide - 0.082, 2.458], [0.62, 2.436], [0.45, 2.4],
]), 0.007, seed);
const plain = (wide: number, top: number, low: number, cut: number, seed: string): Point[] => wobble(both([
  [wide - 0.07 - cut, top + 0.004], [wide - 0.07, top - cut], [wide - 0.052, low + 0.12], [wide - 0.14, low + 0.008], [0.5, low - 0.012],
]), 0.008, seed);

/** 4: the approved picture. */
const arena: BoardPlan = {
  outline: padded(WIDE, TOP, "arena"),
  draw(pen) { glass(pen, WIDE, TOP, "arena"); frame(pen, WIDE, TOP, 2.722, 3.3, "arena"); pads(pen, WIDE, "arena"); target(pen, "arena"); },
};

/** 1: three planks from a gym that has seen many winters. No glass, no pads. */
const planks: BoardPlan = {
  outline: plain(1.33, 4.24, 2.5, 0.05, "planks"),
  draw(pen) {
    const [side, high, low] = [1.185, 4.12, 2.605];
    pen.fill("spot2", box(-side, low, side, high));
    for (const y of [3.105, 3.61]) pen.line([[-side, y], [side, y - 0.008]], 0.011, { seed: `plank-${y}`, dry: 0.5 });
    const grain: [number, number, number, number][] = [[-1.1, 3.95, -0.2, 0.02], [-0.7, 3.8, 0.3, -0.02], [0.35, 4.02, 1.1, 0.012], [0.62, 3.72, 1.12, 0.02], [-1.12, 3.42, -0.6, 0.02], [-1.05, 3.24, -0.55, -0.015], [0.6, 3.44, 1.12, -0.02], [0.66, 3.2, 1.1, 0.02], [-1.1, 2.93, -0.3, 0.015], [-0.86, 2.74, 0.1, -0.012], [0.2, 2.9, 1.1, 0.016], [0.55, 2.72, 1.0, 0.012]];
    grain.forEach(([x0, y, x1, bow], i) => pen.line([[x0, y], [(x0 + x1) / 2, y + bow], [x1, y + bow * 0.3]], 0.0058, { nib: "brush", dry: 0.75, seed: `grain${i}` }));
    pen.dots(box(-side, low, side, high), [-side, low], [0.2, high], 0.34, 0);
    pen.dots(box(-side, low, side, high), [side, high], [0.3, 3.4], 0.2, 0);
    pen.specks("spot2", [-side, high], [side, high], 60, "wood-a");
    pen.specks("spot2", [side, low], [-side, low], 60, "wood-b");
    for (const [x, y] of [[-1.09, 4.02], [1.09, 4.02], [-1.09, 2.7], [1.09, 2.7]] as const) pen.fill("ink", arc(x, y, 0.024, 0.024, 0, 360, 10));
    pen.line(round([[-side, high], [side, high - 0.006], [side + 0.004, low], [-side + 0.004, low - 0.004]], 0.05), 0.026, { seed: "planks", dry: 0.18 });
    target(pen, "planks", 0.46);
  },
};

/** 2: the steel fan of a street court, drilled with holes, bolted, scraped. */
const fan: BoardPlan = (() => {
  const shape = (grow: number): Point[] => [
    ...arc(0, 3.02, 1.24 + grow, 1.12 + grow, 168, 12, 18), [1.13 + grow, 2.93 - grow * 0.4], [0.72 + grow * 0.6, 2.56 - grow], [-0.72 - grow * 0.6, 2.555 - grow], [-1.13 - grow, 2.93 - grow * 0.4],
  ];
  return {
    outline: wobble(shape(0.105), 0.008, "fan"),
    draw(pen: Pen) {
      const steel = shape(0);
      pen.fill("spot2", steel);
      pen.dots(steel, [0, 2.6], [0, 4.1], 0.3, 0.3);
      pen.dots(steel, [1.2, 2.5], [0.1, 3.4], 0.3, 0);
      pen.clear([[-0.86, 4.2], [-0.62, 4.2], [-1.2, 3.2], [-1.3, 3.4]]);
      pen.shine([[-0.86, 4.2], [-0.62, 4.2], [-1.2, 3.2], [-1.3, 3.4]], [-1, 4], [-1, 3.2], 0.55, 0.2);
      pen.line(round(steel, 0.05), 0.03, { seed: "fan", dry: 0.2 });
      pen.line(round(shape(-0.085), 0.05), 0.012, { seed: "fan-in", dry: 0.45 });
      for (const [x, y] of [[-0.62, 2.68], [0.62, 2.68], [-0.98, 3.28], [0.98, 3.28], [-0.36, 3.94], [0.36, 3.94]] as const) { pen.wipe("spot2", arc(x, y, 0.03, 0.03, 0, 360, 10), 0); pen.line(round(arc(x, y, 0.03, 0.03, 0, 330, 9)), 0.011, { seed: `bolt${x}${y}` }); }
      const scrapes: [Point, Point][] = [[[0.7, 3.72], [0.96, 3.5]], [[0.66, 3.6], [0.84, 3.43]], [[-0.92, 3.02], [-0.7, 2.86]]];
      scrapes.forEach(([a, b], i) => pen.line([a, b], 0.014, { plate: "spot2", wipe: true, nib: "brush", dry: 0.9, seed: `scrape${i}` }));
      target(pen, "fan", 0.44);
    },
  };
})();

/** 3: a small board on a school wall: a painted band, no pads. */
const school: BoardPlan = {
  outline: plain(1.18, 4.2, 2.48, 0.13, "school"),
  draw(pen) {
    const [side, high, low] = [1.035, 4.085, 2.59];
    const outer: Point[] = [[-side + 0.12, high], [side - 0.12, high], [side, high - 0.12], [side, low], [-side, low], [-side, high - 0.12]];
    const inner: Point[] = [[-side + 0.16, high - 0.095], [side - 0.16, high - 0.095], [side - 0.095, high - 0.16], [side - 0.095, low + 0.095], [-side + 0.095, low + 0.095], [-side + 0.095, high - 0.16]];
    pen.fill("spot2", outer);
    pen.wipe("spot2", inner);
    pen.dots(box(-side, low, side, low + 0.1), [-side, low], [side, low], 0.34, 0.12);
    pen.dots(box(side - 0.1, low, side, high), [side, low], [side, high], 0.34, 0.05);
    pen.specks("spot2", outer[0] as Point, outer[1] as Point, 40, "school-a");
    pen.dots([[-side, high], [0, high], [-0.34, 3.72], [-side + 0.1, 3.1]], [-side, high], [-0.44, 3.4], 0.34, 0.05);
    pen.dots([[side, 3.0], [side, low], [0.4, low], [0.62, 2.9]], [side, low], [0.5, 2.9], 0.26, 0.04);
    pen.line(round(outer, 0.05), 0.026, { seed: "school", dry: 0.18 });
    pen.line(round(inner, 0.05), 0.0155, { seed: "school-in", dry: 0.3 });
    pen.line([[-0.72, 3.5], [-0.8, 3.18], [-0.79, 2.92]], 0.0044, { nib: "brush", dry: 0.9, seed: "school-s" });
    target(pen, "school", 0.45);
  },
};

/** 5: the good board of a summer tournament: a painted band inside the frame. */
const park: BoardPlan = {
  outline: padded(1.33, 4.27, "park"),
  draw(pen) {
    const [wide, top] = [1.33, 4.27];
    glass(pen, wide, top, "park");
    const [out, high] = [wide - 0.24, top - 0.15];
    pen.fill("spot1", box(-out, 2.72, out, high));
    pen.wipe("spot1", box(-out + 0.075, 2.79, out - 0.075, high - 0.07));
    pen.specks("spot1", [-out, high], [out, high], 50, "park-a");
    pen.line(round(box(-out + 0.08, 2.795, out - 0.08, high - 0.075), 0.05), 0.0125, { seed: "park-in", dry: 0.35 });
    frame(pen, wide, top, 2.722, 3.3, "park");
    pads(pen, wide, "park");
    target(pen, "park", 0.46);
  },
};

/** 6: dark glass over a city at night. The cut edge and the reflections hold it against the black sky. */
const night: BoardPlan = {
  outline: padded(1.36, 4.3, "night"),
  draw(pen) {
    const [wide, top] = [1.36, 4.3];
    const [side, high, low] = [wide - 0.235, top - 0.15, 2.724];
    pen.fill("spot2", box(-side, low, side, high), 0.4);
    const streak = (x: number, broad: number, bright: number, dull: number): void => pen.shine([[x, high], [x + broad, high], [x + broad - 1.24, low], [x - 1.24, low]], [x, high], [x - 1.2, low], bright, dull);
    streak(0.02, 0.36, 0.6, 0.12);
    streak(0.46, 0.09, 0.62, 0.1);
    streak(1.5, 0.3, 0.42, 0.3);
    pen.dots(box(-side, low, side, high), [side, low], [-0.3, 3.9], 0.5, 0);
    const u: Point[] = [[-wide + 0.2, 3.29], [-wide + 0.12, 3.29], [-wide + 0.06, 3.2], [-wide + 0.08, 2.58], [-wide + 0.14, 2.506], [wide - 0.14, 2.506], [wide - 0.08, 2.58], [wide - 0.06, 3.2], [wide - 0.12, 3.29], [wide - 0.2, 3.29], [wide - 0.2, 2.64], [-wide + 0.2, 2.64]];
    pen.shine(u, [0, 3.2], [0, 2.4], 0.92, 0.92);
    frame(pen, wide, top, low, 3.3, "night");
    pads(pen, wide, "night");
    target(pen, "night", 0.47);
  },
};

/** 7: the final. Everything of round 4, wider, with a painted band of its own. */
const final: BoardPlan = {
  outline: padded(1.42, 4.36, "final"),
  draw(pen) {
    const [wide, top] = [1.42, 4.36];
    glass(pen, wide, top, "final");
    const [out, high] = [wide - 0.24, top - 0.15];
    pen.fill("spot2", box(-out, 2.72, out, high));
    pen.wipe("spot2", box(-out + 0.055, 2.775, out - 0.055, high - 0.05));
    pen.line(round(box(-out + 0.06, 2.78, out - 0.06, high - 0.055), 0.05), 0.0125, { seed: "final-in", dry: 0.35 });
    frame(pen, wide, top, 2.722, 3.3, "final");
    pads(pen, wide, "final");
    target(pen, "final");
  },
};

const PLANS: readonly BoardPlan[] = [planks, fan, school, arena, park, night, final];
export const boardFor = (round: number): BoardPlan => PLANS[Math.min(7, Math.max(1, round)) - 1] ?? arena;

/** The plate that bolts the ring to the board. Its underside lies in the shade. */
export const PLATE: readonly Point[] = [
  [-0.152, 3.036], [0.15, 3.038], [0.168, 3.02], [0.17, 2.926], [0.158, 2.916], [0.146, 2.642], [-0.144, 2.64], [-0.157, 2.916], [-0.17, 2.924], [-0.168, 3.018],
];
export function drawPlate(pen: Pen): void {
  pen.fill("spot1", PLATE, 0.8);
  pen.dots([[-0.17, 2.926], [0.17, 2.926], [0.15, 2.62], [-0.15, 2.62]], [0, 2.92], [0, 2.66], 0.52, 0.3);
  pen.line([[-0.165, 2.926], [0.165, 2.927]], 0.013, { seed: "plate-fold", dry: 0.3 });
  pen.line(round(PLATE, 0.03), 0.019, { seed: "plate", dry: 0.12 });
}
