/** Offline check of the actual surfaces entering the press. Run with tsx. */
import { readFileSync } from "node:fs";
import { cutFor, readLooks } from "../looks";
import { COSTUMES } from "../set/costumes";
import { MOVE_NAMES, type Look, type MoveName } from "../contract/figure";
import { createMoves } from "../moves";
import { body } from "./body";
import { borderFor, boxFor, Scissors } from "./cut";
import { Loft } from "./loft";
import type { Point } from "../contract/paper";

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

/** Ray crossing test for every vertex sent to the press. */
function outside(vertices: readonly Point[], x: number, y: number): boolean {
  let contained = false;
  let prev = vertices[vertices.length - 1]!;
  for (let i = 0; i < vertices.length; i++) {
    const p = vertices[i]!;
    if (prev[1] > y !== p[1] > y && x < ((p[0] - prev[0]) * (y - prev[1])) / (p[1] - prev[1]) + prev[0]) contained = !contained;
    prev = p;
  }
  return !contained;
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
    for (let k = 0; k < model.count * 9; k += 9) {
      const x = (model.data[k]! - box.left) / box.width,
        y = 1 - (model.data[k + 1]! - box.bottom) / box.height;
      if (
        !Number.isFinite(x + y + model.data[k + 2]!) ||
        Math.abs(model.data[k + 2]!) * 0.48 >= 1 ||
        outside(outline, x, y) ||
        holes?.some((loop) => !outside(loop, x, y))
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
