import { writeFileSync } from "node:fs";
import sharp from "sharp";
import { MOVE_NAMES, type MoveName, type Rig, type Side, type Vec3 } from "../../contract";
import { createMoves } from "..";
import { DEFAULT_RIM } from "../recipe";
import { drawHoop, drawRig } from "./pencil";
import { bodyOf, lookOf } from "./players";

/**
 * Every pose of a move in one picture, without a browser, in a second:
 *   npx tsx collage/moves/tools/sketch.ts dunk --who muggsy,jordan,manute --out strip.png
 * More: --from 4 --to 20, --every 0.5, --columns 12, --scale 100 (pixels a metre), --hand L, --seed 0.3, --view left,right,bottom,top,
 * --news (black shapes), --arcs (paths of hands, feet, hips and ball, and the footprints from above).
 */
const args = process.argv.slice(2);
const option = (name: string, spare: string): string => { const i = args.indexOf(`--${name}`); return i < 0 ? spare : (args[i + 1] ?? spare); };
const flag = (name: string): boolean => args.includes(`--${name}`);
const names = (args[0] ?? "stand").split(",").filter((name): name is MoveName => (MOVE_NAMES as readonly string[]).includes(name));
const who = option("who", "muggsy,jordan,manute").split(",");
const scale = Number(option("scale", "92"));
const every = Number(option("every", "1"));
const moves = createMoves();

interface Shot { step: number; svg: string; travel: Vec3; points: Record<string, Vec3>; low: number }
const WATCH = ["wristL", "wristR", "ankleL", "ankleR", "hips"] as const;
const HUES: Record<string, string> = { wristL: "#1f6fe0", wristR: "#f06a10", ankleL: "#7fb2f0", ankleR: "#f7b27f", hips: "#1b1a19", ball: "#b3261e" };

const parts: string[] = [];
let [top, widest] = [0, 0];
for (const name of names) for (const id of who) {
  const move = moves.move(name, { hand: option("hand", lookOf(id).hand) as Side, seed: Number(option("seed", "0")) });
  const bones = bodyOf(moves, id);
  const from = Number(option("from", "0"));
  const to = Number(option("to", String(move.steps - 1)));
  const shots: Shot[] = [];
  let rig: Rig | undefined;
  for (let step = from; step <= to + 1e-6; step += every) {
    rig = move.pose(step, bones, rig);
    const travel = move.travel(step, bones);
    const points: Record<string, Vec3> = {};
    for (const joint of WATCH) { const at = rig.at[joint]; points[joint] = [at[0] + travel[0], at[1] + travel[1], at[2] + travel[2]]; }
    points.toeL = [rig.at.toeL[0] + travel[0], rig.at.toeL[1] + travel[1], rig.at.toeL[2] + travel[2]];
    points.toeR = [rig.at.toeR[0] + travel[0], rig.at.toeR[1] + travel[1], rig.at.toeR[2] + travel[2]];
    if (rig.ball) points.ball = [rig.ball.at[0] + travel[0], rig.ball.at[1] + travel[1], rig.ball.at[2] + travel[2]];
    points.head = [rig.at.head[0] + travel[0], rig.at.head[1] + travel[1], rig.at.head[2] + travel[2]];
    shots.push({ step, svg: drawRig(rig, flag("news")), travel, points, low: Math.min(points.toeL[1], points.toeR[1]) });
  }
  const all = shots.flatMap((shot) => Object.entries(shot.points).filter(([key]) => key !== "ball").map(([, point]) => point));
  const travels = shots.some((shot) => Math.abs(shot.travel[0]) + Math.abs(shot.travel[2]) + shot.travel[1] > 0.02);
  const given = option("view", "").split(",").map(Number);
  const [left, right, bottom, high] = given.length === 4 ? (given as [number, number, number, number])
    : [Math.min(...all.map((p) => p[0])) - 0.42, Math.max(...all.map((p) => p[0])) + 0.42, -0.12, Math.max(...all.map((p) => p[1])) + 0.62];
  const [wide, tall] = [right - left, high - bottom];
  const hoop = travels && high > 3 ? drawHoop(DEFAULT_RIM) : "";
  const columns = Number(option("columns", String(Math.max(1, Math.min(shots.length, Math.floor(2100 / (wide * scale)))))));
  const cells = [...shots.map((shot) => `${hoop}<g transform="translate(${shot.travel[0]} ${-shot.travel[1]})">${shot.svg}</g>${label(shot.step, move.beats)}`)];
  if (flag("arcs")) cells.push(arcs(shots), plan(shots));
  cells.forEach((cell, i) => {
    const [x, y] = [(i % columns) * wide, Math.floor(i / columns) * tall];
    parts.push(`<svg x="${(x * scale).toFixed(1)}" y="${(top + y * scale).toFixed(1)}" width="${(wide * scale).toFixed(1)}" height="${(tall * scale).toFixed(1)}" viewBox="${left} ${-high} ${wide} ${tall}"><rect x="${left}" y="${-high}" width="${wide}" height="${tall}" fill="${i % 2 ? "#f3efe6" : "#ebe6da"}"/><line x1="${left}" x2="${right}" y1="0" y2="0" stroke="#a59d8d" stroke-width="0.012"/>${cell}</svg>`);
  });
  function label(step: number, beats: Partial<Record<string, number>>): string {
    const beat = Object.entries(beats).find(([, at]) => at === step)?.[0];
    return `<text x="${left + 0.05}" y="${-high + 0.24}" font-family="Helvetica" font-size="0.2" fill="${beat ? "#c2261a" : "#6d675b"}">${Math.round(step * 100) / 100}${beat ? ` ${beat}` : ""}</text>`;
  }
  widest = Math.max(widest, Math.min(columns, cells.length) * wide * scale);
  top += Math.ceil(cells.length / columns) * tall * scale + 6;
}

function arcs(shots: readonly Shot[]): string {
  return [...WATCH, "ball"].map((key) => {
    const line = shots.map((shot) => shot.points[key]).filter((point): point is Vec3 => point !== undefined);
    return `<polyline points="${line.map((p) => `${p[0].toFixed(3)},${(-p[1]).toFixed(3)}`).join(" ")}" fill="none" stroke="${HUES[key]}" stroke-width="0.02"/>${line.map((p) => `<circle cx="${p[0].toFixed(3)}" cy="${(-p[1]).toFixed(3)}" r="0.025" fill="${HUES[key]}"/>`).join("")}`;
  }).join("");
}
/** Seen from above: right is right, down is towards the viewer. Filled footprints stand still on the floor. */
function plan(shots: readonly Shot[]): string {
  const down = 1.6;
  const at = (p: Vec3): string => `${p[0].toFixed(3)},${(p[2] - down).toFixed(3)}`;
  const feet = (["toeL", "toeR"] as const).flatMap((key) => shots.map((shot, i) => {
    const [p, next] = [shot.points[key] as Vec3, (shots[i + 1] ?? shots[i - 1] ?? shot).points[key] as Vec3];
    const stands = p[1] < 0.14 && Math.hypot(p[0] - next[0], p[2] - next[2]) < 0.015;
    return `<circle cx="${p[0].toFixed(3)}" cy="${(p[2] - down).toFixed(3)}" r="${stands ? 0.07 : 0.025}" fill="${key === "toeL" ? "#3d7fd6" : "#ef7d2d"}" fill-opacity="${stands ? 0.9 : 0.5}"/>${stands && i % 2 === 0 ? `<text x="${p[0] + 0.08}" y="${p[2] - down}" font-size="0.13" font-family="Helvetica">${shot.step}</text>` : ""}`;
  }));
  return `<circle cx="${DEFAULT_RIM[0]}" cy="${DEFAULT_RIM[2] - down}" r="0.42" fill="none" stroke="#e2401c" stroke-width="0.03"/><line x1="-0.9" x2="0.9" y1="${-1.57 - down}" y2="${-1.57 - down}" stroke="#888" stroke-width="0.04"/><polyline points="${shots.map((shot) => at(shot.points.hips as Vec3)).join(" ")}" fill="none" stroke="#1b1a19" stroke-width="0.02"/>${feet.join("")}`;
}

const picture = `<svg xmlns="http://www.w3.org/2000/svg" width="${Math.ceil(widest)}" height="${Math.ceil(top)}">${parts.join("")}</svg>`;
const out = option("out", "sketch.png");
if (out.endsWith(".svg")) writeFileSync(out, picture);
else sharp(Buffer.from(picture)).flatten({ background: "#ffffff" }).png().toFile(out).catch((error: Error) => { process.stderr.write(`${error.message}\n`); process.exitCode = 1; });
