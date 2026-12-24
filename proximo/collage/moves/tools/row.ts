import sharp from "sharp";
import type { MoveName } from "../../contract";
import { createMoves } from "..";
import { drawRig } from "./pencil";
import { bodyOf, lookOf } from "./players";

/**
 * Different people in one picture, each in a drawing of their own, feet on one line, true sizes:
 *   npx tsx collage/moves/tools/row.ts kareem:palmBall,mcadoo:hips,jordan:tug@12 --out row.png [--scale 200] [--news] [--gap 1.5]
 * A name after the colon is a move, a number after the @ is its step.
 */
const args = process.argv.slice(2);
const option = (name: string, spare: string): string => { const i = args.indexOf(`--${name}`); return i < 0 ? spare : (args[i + 1] ?? spare); };
const people = (args[0] ?? "").split(",").filter(Boolean);
const scale = Number(option("scale", "200"));
const gap = Number(option("gap", "1.45"));
const top = Number(option("top", "3.1"));
const news = args.includes("--news");
const moves = createMoves();
const cells = people.map((person, i) => {
  const [who = "jordan", what = "stand"] = person.split(":");
  const [name, step = "0"] = what.split("@");
  const move = moves.move(name as MoveName, { hand: lookOf(who).hand, seed: (i * 0.37) % 1 });
  return `<g transform="translate(${gap * (i + 0.5)} 0)">${drawRig(move.pose(Number(step), bodyOf(moves, who)), news)}</g>`;
});
const [wide, tall] = [gap * people.length, top + 0.15];
const picture = `<svg xmlns="http://www.w3.org/2000/svg" width="${Math.ceil(wide * scale)}" height="${Math.ceil(tall * scale)}" viewBox="0 ${-top} ${wide} ${tall}"><rect x="0" y="${-top}" width="${wide}" height="${tall}" fill="#efeadf"/><line x1="0" x2="${wide}" y1="0" y2="0" stroke="#a59d8d" stroke-width="0.012"/>${cells.join("")}</svg>`;
sharp(Buffer.from(picture)).png().toFile(option("out", "row.png")).catch((error: Error) => { process.stderr.write(`${error.message}\n`); process.exitCode = 1; });
