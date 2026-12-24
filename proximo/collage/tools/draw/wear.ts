import { smoothPoints } from "../../draw/geometry";
import type { Point } from "../../draw/geometry";
import { seeded, wander } from "../../draw/seed";
import type { Random } from "../../draw/seed";
import { clouds, Field, streaks } from "./field";

/** What happened to a sheet since it was new. 0 is untouched, above 0 rubbed pale, below 0 in shade. Repeats without a seam. */
interface Sheet { marks: Field; dust: Field; grit: Field; random: Random }

/** Visits every pixel within `reach` of a line: distance along it, signed distance from it (above zero on its right). */
function along(field: Field, line: readonly Point[], reach: number, visit: (i: number, at: number, off: number, long: number) => void): void {
  const { size } = field;
  const seen = new Map<number, [number, number]>();
  let walked = 0;
  for (let n = 1; n < line.length; n++) {
    const [ax, ay] = line[n - 1] as Point; const [bx, by] = line[n] as Point;
    const dx = bx - ax; const dy = by - ay; const dd = dx * dx + dy * dy || 1; const long = Math.sqrt(dd);
    for (let y = Math.floor(Math.min(ay, by) - reach); y <= Math.max(ay, by) + reach; y++) for (let x = Math.floor(Math.min(ax, bx) - reach); x <= Math.max(ax, bx) + reach; x++) {
      const t = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / dd));
      const away = Math.hypot(x - ax - dx * t, y - ay - dy * t);
      if (away > reach) continue;
      const i = field.wrap(y) * size + field.wrap(x);
      const side = dx * (y - ay) - dy * (x - ax) > 0 ? 1 : -1;
      const before = seen.get(i);
      if (!before || Math.abs(before[1]) > away) seen.set(i, [walked + long * t, away * side]);
    }
    walked += long;
  }
  for (const [i, [at, off]] of seen) visit(i, at, off, walked);
}

const add = (field: Field, i: number, value: number): void => { field.data[i] = (field.data[i] as number) + value; };

/** A fold that was opened again: a dark valley, a lit shoulder, and the colour rubbed off along the top. */
function fold(sheet: Sheet, line: readonly Point[], strength: number, worn: number, open = true): void {
  const { marks, dust, grit, random } = sheet;
  const [patch, flake, shift, gust] = [wander(random() * 1e9), wander(random() * 1e9), wander(random() * 1e9), wander(random() * 1e9)];
  const [long1, long2, crack] = [streaks(random() * 1e9, 5.5, 1.15), streaks(random() * 1e9, 2.1, 0.9), streaks(random() * 1e9, 1.1, 5)];
  // Whether the right-hand side of the line faces the light in the upper left.
  const [from, to] = [line[0] as Point, line[line.length - 1] as Point];
  const facing = Math.sign((to[1] - from[1]) * 0.62 - (to[0] - from[0]) * 0.78) || 1;
  along(marks, line, 13, (i, at, off, long) => {
    const ends = open ? 1 : Math.min(1, at / 26, (long - at) / 26);
    const press = strength * ends * (0.65 + 0.35 * patch(at / 60));
    const d = off + shift(at / 34) * 0.7;
    const lit = d * facing;
    add(marks, i, press * (0.55 * Math.exp(-((lit - 1.9) ** 2) / 3.2) + 0.12 * Math.exp(-Math.max(0, lit) / 6) * (lit > 0 ? 1 : 0) - 0.62 * Math.exp(-((lit + 1.1) ** 2) / 1.7) - 0.14 * Math.exp(-Math.max(0, -lit) / 7) * (lit < 0 ? 1 : 0)));
    // Colour comes off along the fold: a thin broken line, flakes stretched along it, cracks across it, long stretches of nothing.
    const here = worn * ends * (0.52 + 0.5 * patch(at / 47 + 40) + 0.42 * gust(at / 11));
    if (here <= 0) return;
    const away = Math.abs(d + flake(at / 9) * 1.1);
    const grain = ((dust.data[i] as number) - 0.5) * 0.5 + ((grit.data[i] as number) - 0.5) * 0.5;
    const torn = long1(at, d + 40) * 0.42 + long2(at, d + 90) * 0.3 + Math.max(0, crack(at, d + 20) - 0.45) * 0.8;
    const chance = here * 1.05 + torn + grain - 0.12 - away * 0.2;
    if (chance > 0.3) add(marks, i, Math.min(1, (chance - 0.3) * 1.5) * (0.3 + (grit.data[i] as number) * 0.5));
    add(marks, i, 0.2 * Math.min(1, here * 1.6) * Math.exp(-((d + flake(at / 9) * 0.5) ** 2) / 0.45) * (0.55 + 0.45 * long2(at, 7)));
  });
}

/** A long line across the sheet that never runs quite straight. */
function ruler(random: Random, from: Point, to: Point, sway: number): Point[] {
  const points = Array.from({ length: 9 }, (_, i): Point => { const share = i / 8; const fade = Math.sin(Math.PI * share); return [from[0] + (to[0] - from[0]) * share + (random() - 0.5) * sway * fade, from[1] + (to[1] - from[1]) * share + (random() - 0.5) * sway * fade]; });
  return smoothPoints(points, 6);
}

/** Creases of a crumpled corner: short straight runs that change direction and fork. */
function crumple(sheet: Sheet, at: Point, angle: number, long: number, strength: number, worn: number, depth = 0): void {
  const { random } = sheet;
  const points: Point[] = [at];
  let [x, y] = at;
  let heading = angle;
  const legs = 3 + Math.floor(random() * 3);
  for (let leg = 0; leg < legs; leg++) {
    const run = (long / legs) * (0.6 + random() * 0.8);
    x += Math.cos(heading) * run; y += Math.sin(heading) * run;
    points.push([x, y]);
    if (depth < 2 && random() < 0.42) crumple(sheet, [x, y], heading + (random() < 0.5 ? 1 : -1) * (0.5 + random() * 0.7), long * 0.42, strength * 0.7, worn * 0.7, depth + 1);
    heading += (random() - 0.5) * 0.75;
  }
  fold(sheet, points, strength, worn, false);
}

/** A thin line where something hard slid over the sheet. */
function scratch(sheet: Sheet, from: Point, angle: number, long: number, strength: number, wide = 0.55): void {
  const { marks, dust, random } = sheet;
  const bend = (random() - 0.5) * 0.35;
  const line = smoothPoints([from, [from[0] + Math.cos(angle) * long * 0.5, from[1] + Math.sin(angle) * long * 0.5], [from[0] + Math.cos(angle + bend) * long, from[1] + Math.sin(angle + bend) * long]], 8);
  const skip = wander(random() * 1e9);
  along(marks, line, wide + 1, (i, at, off, total) => {
    const cover = Math.max(0, Math.min(1, wide + 0.5 - Math.abs(off)));
    const there = Math.min(1, Math.max(0, 0.55 + skip(at / 14) * 0.9 + ((dust.data[i] as number) - 0.5) * 1.1)) * Math.min(1, at / 9, (total - at) / 22);
    add(marks, i, cover * there * strength);
  });
}

/** A patch rubbed over something rough: grains of paler paper, thick in the middle, all dragged one way. */
function scuff(sheet: Sheet, at: Point, angle: number, long: number, wide: number, strength: number): void {
  const { marks, dust, random } = sheet;
  const [cos, sin] = [Math.cos(angle), Math.sin(angle)];
  const lanes = wander(random() * 1e9); const gusts = wander(random() * 1e9);
  const reach = Math.ceil(long);
  for (let dy = -reach; dy <= reach; dy++) for (let dx = -reach; dx <= reach; dx++) {
    const u = (dx * cos + dy * sin) / long; const v = (-dx * sin + dy * cos) / wide;
    const shape = 1 - u * u - v * v;
    if (shape <= 0) continue;
    const i = marks.wrap(Math.floor(at[1]) + dy) * marks.size + marks.wrap(Math.floor(at[0]) + dx);
    const drag = 0.5 + 0.5 * lanes((v * wide) / 1.7) + 0.35 * gusts(u * 5 + v * 2);
    const value = shape ** 0.7 * 0.62 + (dust.data[i] as number) * 0.62 + drag * 0.3 - 0.94;
    if (value > 0) add(marks, i, Math.min(1, value * 2.6) * strength);
  }
}

function start(size: number, name: string): Sheet {
  const random = seeded(name);
  const fine = Float32Array.from({ length: size * size }, () => random());
  const dust = new Field(size);
  dust.data.set(fine);
  const even = (field: Field): Field => field.normal().map((value) => Math.max(0, Math.min(1, 0.5 + value * 0.27)));
  const crumb = new Field(size).map(() => random());
  return { marks: new Field(size), dust: even(dust.blur(0.8)), grit: even(crumb.blur(0.45)), random };
}

const dots = (sheet: Sheet, count: number, strength: () => number, wide: () => number): void => {
  for (let n = 0; n < count; n++) {
    const at: Point = [sheet.random() * sheet.marks.size, sheet.random() * sheet.marks.size];
    const w = wide(); const s = strength();
    along(sheet.marks, [at, [at[0] + 0.4 + sheet.random() * w * 1.6, at[1] + (sheet.random() - 0.5) * w * 2]], w + 1, (i, _at, off) => add(sheet.marks, i, s * Math.max(0, Math.min(1, w + 0.5 - Math.abs(off)))));
  }
};

/** For black construction paper: two old folds, scratches, chalky scuffs, lint. */
export function blackWear(size: number): Field {
  const sheet = start(size, "black wear");
  const { random } = sheet;
  fold(sheet, ruler(random, [size * 0.71, -8], [size * 0.7, size + 8], 9), 0.17, 0.6);
  fold(sheet, ruler(random, [-8, size * 0.36], [size + 8, size * 0.365], 8), 0.15, 0.46);
  crumple(sheet, [size * 0.13, size * 0.62], 0.35, size * 0.2, 0.12, 0.34);
  crumple(sheet, [size * 0.86, size * 0.8], 2.2, size * 0.16, 0.11, 0.3);
  for (let n = 0; n < 34; n++) scratch(sheet, [random() * size, random() * size], (random() < 0.7 ? 1.25 : 0.2) + (random() - 0.5) * 1.1, 24 + random() ** 2 * size * 0.4, 0.07 + random() ** 2 * 0.3, 0.3 + random() * 0.4);
  scuff(sheet, [size * 0.27, size * 0.2], 0.5, 62, 20, 0.24);
  scuff(sheet, [size * 0.52, size * 0.83], -0.35, 80, 17, 0.2);
  scuff(sheet, [size * 0.93, size * 0.17], 1.2, 44, 13, 0.24);
  scuff(sheet, [size * 0.4, size * 0.52], 0.1, 38, 9, 0.17);
  for (let n = 0; n < 60; n++) {
    const at: Point = [random() * size, random() * size]; const turn = random() * 6.3; const long = 4 + random() ** 2 * 22;
    const curl = (random() - 0.5) * 2.4;
    const hair = smoothPoints([at, [at[0] + Math.cos(turn) * long * 0.5, at[1] + Math.sin(turn) * long * 0.5], [at[0] + Math.cos(turn) * long * 0.5 + Math.cos(turn + curl) * long * 0.5, at[1] + Math.sin(turn) * long * 0.5 + Math.sin(turn + curl) * long * 0.5]], 5);
    const strength = 0.16 + random() ** 2 * 0.5;
    along(sheet.marks, hair, 2, (i, _at, off) => add(sheet.marks, i, strength * Math.max(0, Math.min(1, 1 - Math.abs(off)))));
  }
  dots(sheet, 260, () => 0.12 + random() ** 3 * 0.75, () => 0.3 + random() ** 3 * 1.1);
  const breath = clouds(size, 4, 4, random).normal();
  return sheet.marks.map((value, i) => value + (breath.data[i] as number) * 0.012);
}

/** For coloured poster paper and cream: folds worn to the paper, crumpled corners, a few rubbed places. */
export function posterWear(size: number): Field {
  const sheet = start(size, "poster wear");
  const { random } = sheet;
  fold(sheet, ruler(random, [size * 0.34, -8], [size * 0.345, size + 8], 7), 0.13, 0.52);
  fold(sheet, ruler(random, [-8, size * 0.68], [size + 8, size * 0.675], 7), 0.13, 0.4);
  const starts: [number, number, number, number][] = [[0.08, 0.14, 0.7, 0.24], [0.6, 0.1, 2.5, 0.2], [0.52, 0.46, 0.2, 0.26], [0.9, 0.36, 1.9, 0.2], [0.16, 0.9, -0.6, 0.24], [0.74, 0.88, -1.2, 0.22]];
  for (const [x, y, turn, long] of starts) crumple(sheet, [x * size, y * size], turn, long * size, 0.1 + random() * 0.05, 0.26 + random() * 0.2);
  for (let n = 0; n < 15; n++) scratch(sheet, [random() * size, random() * size], random() * 6.3, 20 + random() ** 2 * size * 0.22, 0.1 + random() ** 2 * 0.34, 0.3 + random() * 0.35);
  scuff(sheet, [size * 0.83, size * 0.62], 0.7, 50, 15, 0.3);
  scuff(sheet, [size * 0.2, size * 0.4], -0.4, 42, 11, 0.24);
  dots(sheet, 120, () => (random() < 0.4 ? -1 : 1) * (0.1 + random() ** 3 * 0.5), () => 0.3 + random() ** 2 * 0.9);
  const breath = clouds(size, 4, 4, random).normal();
  return sheet.marks.map((value, i) => value + (breath.data[i] as number) * 0.01);
}
