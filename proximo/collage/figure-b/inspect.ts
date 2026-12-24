/** Offline check of the actual surfaces entering the press. Run with tsx. */
import { readFileSync } from "node:fs";
import { cutFor, readLooks } from "../looks";
import { COSTUMES } from "../set/costumes";
import { MOVE_NAMES, type Look, type MoveName } from "../contract/figure";
import { TUNING } from "../cast/tuning";
import { createMoves, girthOf } from "../moves";
import { body } from "./body";
import { borderFor, boxFor, Scissors } from "./cut";
import { Loft } from "./loft";
import type { Point } from "../contract/paper";

type FaceMetrics = [number, number, number, number, number, number, ...unknown[]];
const faces: { items: Record<string, FaceMetrics> } = JSON.parse(readFileSync("public/collage/faces/faces.json", "utf8"));
const moves = createMoves(),
  model = new Loft(),
  scissors = new Scissors();
const details: readonly Loft["detail"][] =
  process.argv[2] === "all"
    ? ["small", "court", "hero"]
    : [process.argv[2] === "small" ? "small" : process.argv[2] === "court" ? "court" : "hero"];
const extremes: Look[] = [
  { id: "short", height: 160, weight: 61.7, cut: "loose", gear: ["wristbands"], hand: "R", style: "handler", source: "typical" },
  { id: "tall", height: 231, weight: 90.7, cut: "short", gear: ["longSocks"], hand: "L", style: "tower", source: "typical" },
  {
    id: "heavy",
    height: 216,
    weight: 147,
    cut: "baggy",
    gear: ["armSleeve", "kneePads"],
    hand: "R",
    style: "post",
    source: "typical",
  },
  {
    id: "slim",
    height: 198,
    weight: 94,
    cut: "slim",
    gear: ["legSleeves", "undershirt"],
    hand: "L",
    style: "flyer",
    source: "typical",
  },
  { id: "old", height: 186, weight: 84, cut: "belted", gear: [], hand: "R", style: "shooter", source: "typical" },
];

// Restrict each ray test to the handful of edges that span its scanline.
// The outer cut and all holes use the same even-odd rule as one compound path.
interface Edge {
  start: Point;
  end: Point;
  slope: number;
}
const rows = Array.from({ length: 65 }, (): Edge[] => []);
function indexCut(outline: readonly Point[], holes?: readonly (readonly Point[])[]): Edge[][] {
  for (const row of rows) row.length = 0;
  for (const loop of [outline, ...(holes ?? [])]) {
    let start = loop[loop.length - 1]!;
    for (const end of loop) {
      if (start[1] !== end[1]) {
        const edge = { start, end, slope: (end[0] - start[0]) / (end[1] - start[1]) };
        const first = Math.floor(64 * Math.min(start[1], end[1]));
        const last = Math.floor(64 * Math.max(start[1], end[1]));
        for (let j = first; j <= last; j++) rows[j]!.push(edge);
      }
      start = end;
    }
  }
  return rows;
}
function outside(cut: readonly Edge[][], x: number, y: number): boolean {
  let inside = false;
  for (const { start, end, slope } of cut[Math.floor(y * 64)]!) {
    if (start[1] > y !== end[1] > y && x < (y - start[1]) * slope + start[0]) inside = !inside;
  }
  return !inside;
}
interface Miss {
  id: string;
  name: string;
  step: number;
  kind: number;
}
function inspect(look: Look, name: MoveName): { steps: number; misses: Miss[]; maxCorners: number } {
  const bones = moves.bonesFor(look),
    move = moves.move(name, { hand: look.hand, seed: 0.43 });
  const photo = faces.items[look.id];
  if (photo) girthOf(bones).neck = (photo[4]! * bones.head * TUNING.neckWide) / (4 * photo[5]!);
  if (!Number.isInteger(move.steps) || move.steps < 1) throw new Error("No steps for " + name);
  const misses: Miss[] = [];
  let maxCorners = 0;
  for (let step = 0; step < move.steps; step++) {
    const rig = move.pose(step, bones);
    body(model, rig, look);
    const margin = borderFor(bones.body + bones.head),
      box = boxFor(model, margin * 2);
    const { outline, holes } = scissors.cut(model, box, margin);
    maxCorners = Math.max(maxCorners, outline.length);
    if (outline.length < 4 || outline.some(([x, y]) => !(x >= 0 && y >= 0 && x <= 1 && y <= 1)))
      throw new Error("Cut outside the backing sheet");
    const cut = indexCut(outline, holes);
    for (let k = 0; k < model.count * 9; k += 9) {
      const x = (model.data[k]! - box.left) / box.width,
        y = 1 - (model.data[k + 1]! - box.bottom) / box.height;
      if (
        !Number.isFinite(x + y + model.data[k + 2]! + model.data[k + 3]! + model.data[k + 4]! + model.data[k + 5]!) ||
        Math.abs(model.data[k + 2]!) * 0.48 >= 1 ||
        outside(cut, x, y)
      ) {
        misses.push({ id: look.id, name, step, kind: model.data[k + 8]! });
        break;
      }
    }
  }
  return { steps: move.steps, misses, maxCorners };
}
const tests = extremes.map((look) => ({ look, names: MOVE_NAMES as readonly MoveName[] }));
const looks = readLooks(JSON.parse(readFileSync("public/collage/looks.json", "utf8")));
for (const { id, team, season, gear, stance, finish, after } of COSTUMES) {
  const look = { ...looks.of({ id, team, name: id, group: "F" }), cut: cutFor(season), gear };
  tests.push({ look, names: [stance, finish, after] });
}
for (const detail of details) {
  model.detail = detail;
  let count = 0,
    corners = 0;
  const escaped: Miss[] = [];
  for (const { look, names } of tests)
    for (const name of names) {
      const { steps, misses, maxCorners } = inspect(look, name);
      count += steps;
      corners = Math.max(corners, maxCorners);
      escaped.push(...misses);
    }
  process.stdout.write(
    JSON.stringify({
      detail: model.detail,
      fixtures: tests.length,
      poses: count,
      corners,
      misses: escaped.length,
      sample: escaped.slice(0, 6),
    }) + "\n",
  );
  if (escaped.length) process.exitCode = 1;
}
