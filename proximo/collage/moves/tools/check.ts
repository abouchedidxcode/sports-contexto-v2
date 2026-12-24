import { MOVE_NAMES, type MoveName } from "../../contract";
import { createMoves } from "..";
import { measure, type Fault } from "./measure";
import { bodyOf } from "./players";

/**
 * Looks for things an eye trips over, in every move, on small, middle and huge bodies:
 *   npx tsx collage/moves/tools/check.ts [move,move] [--who muggsy,jordan,manute] [--not whip,skip] [--only grip,slide]
 */
const args = process.argv.slice(2);
const option = (name: string, spare: string): string => { const i = args.indexOf(`--${name}`); return i < 0 ? spare : (args[i + 1] ?? spare); };
const wanted = args[0] && !args[0].startsWith("--") ? args[0].split(",") : [...MOVE_NAMES];
const who = option("who", "muggsy,jordan,oneal,manute").split(",");
const not = new Set(option("not", "").split(",") as Fault[]);
const only = option("only", "").split(",").filter(Boolean) as Fault[];
const moves = createMoves();
const lines: string[] = [];
for (const name of wanted as MoveName[]) for (const id of who) {
  const findings = measure(moves.move(name, { seed: 0.3 }), bodyOf(moves, id)).filter(({ fault }) => !not.has(fault) && (!only.length || only.includes(fault)));
  if (!findings.length) continue;
  const groups = new Map<string, string[]>();
  for (const { fault, part, step, size } of findings) { const key = `${fault} ${part}`; groups.set(key, [...(groups.get(key) ?? []), `${step}:${size.toFixed(2)}`]); }
  lines.push(`${name.padEnd(13)}${id.padEnd(8)}${[...groups].map(([key, at]) => `${key} [${at.join(" ")}]`).join("  ")}`);
}
process.stdout.write(`${lines.join("\n")}\n`);
