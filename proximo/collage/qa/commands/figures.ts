import { existsSync, mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import sharp from "sharp";
import { MOVE_NAMES, type MoveName, type PickView } from "../../contract";
import type { Answer, Ask } from "../lab/sheets";
import { Session } from "../lib/browser";
import { searchList } from "../lib/chain";
import { DEVICES } from "../lib/devices";
import type { Options } from "../lib/options";
import { APP, CAPTURES, Run } from "../lib/stamp";

/** The covered-head test of FIGURES.md, smallest to tallest. */
export const COVERED = ["Muggsy Bogues", "Allen Iverson", "Michael Jordan", "Kevin Durant", "Shaquille O'Neal", "Yao Ming", "Manute Bol"];
const LETTERS = [..."KLMNPRTUVWXY"];

const pickNamed = (name: string): PickView => {
  const item = searchList().find((other) => other.n.toLowerCase() === name.trim().toLowerCase());
  if (!item) throw new Error(`No player called "${name}"`);
  return { id: item.id, name: item.n, team: item.t, group: item.g };
};

const shuffled = (letters: readonly string[]): string[] => letters.map((letter) => ({ letter, order: Math.random() })).sort((one, two) => one.order - two.order).map(({ letter }) => letter);

interface Printed { answer: Answer; file: string }

/** Draws one sheet in the lab page and saves it. Nothing in the picture or its data says who made it. */
async function printSheet(session: Session, ask: Ask, file: string): Promise<Printed> {
  const { answer, data } = await session.page.evaluate(async (wanted) => {
    const hook = window.__figures;
    if (!hook) throw new Error("the lab page is not ready");
    const done = await hook.draw(wanted);
    const canvas = document.querySelector<HTMLCanvasElement>('[data-testid="bench-sheet"]') as HTMLCanvasElement;
    return { answer: done, data: canvas.toDataURL("image/png").split(",")[1] ?? "" };
  }, ask);
  if (ask.kind !== "cost") await sharp(Buffer.from(data, "base64")).png({ compressionLevel: 9 }).toFile(file);
  return { answer, file };
}

export interface SheetPlan { name: string; ask: Ask; note?: string }

export function plansFrom(options: Options, moves: readonly MoveName[], withBodies: boolean): SheetPlan[] {
  const chosen = options.maybe("who")?.split(",").map(pickNamed);
  const news = options.has("news") ? 1 : 0;
  const plans: SheetPlan[] = [];
  if (withBodies) {
    const people = chosen ?? COVERED.map(pickNamed);
    const size = { width: 400 * people.length, height: 1300 };
    if (!options.has("heads")) plans.push({ name: "bodies-without-heads", ask: { kind: "bodies", people, heads: false, news: 1, ...size } });
    if (!options.has("no-heads")) plans.push({ name: "bodies-with-heads", ask: { kind: "bodies", people, heads: true, news, ...size } });
  }
  for (const move of moves) {
    const people = chosen ?? ["Muggsy Bogues", "Michael Jordan", "Manute Bol"].map(pickNamed);
    plans.push({ name: `every-pose-of-${move}`, ask: { kind: "move", people, move, heads: !options.has("no-heads"), news, cell: options.number("cell", 230), columns: options.number("columns", 12) } });
  }
  return plans;
}

/** Prints the same sheets for every maker. With more than one, files get letters drawn by lot and the key is kept in another folder. */
export async function printFor(run: Run, options: Options, makers: readonly string[], plans: readonly SheetPlan[], blind: boolean): Promise<number> {
  const present = makers.filter((maker) => existsSync(path.join(APP, `collage/figure${maker}/index.ts`)));
  for (const maker of makers) if (!present.includes(maker)) run.say(`SKIPPED collage/figure${maker}: it has no index.ts yet`);
  const letters = shuffled(LETTERS).slice(0, present.length).sort();
  const seats = blind ? shuffled(present) : present;
  const key: Record<string, string> = {};
  const costs: Record<string, Answer["costs"]> = {};
  let bad = 0;
  for (const [index, maker] of seats.entries()) {
    const letter = blind ? (letters[index] as string) : maker.replace("-", "") || "game";
    key[letter] = `collage/figure${maker}`;
    const session = await Session.open({ device: { ...DEVICES.desktop, width: 1400, height: 900 }, base: options.base, path: "/collage/lab/bench", query: { maker } });
    try {
      await session.load();
      await session.page.waitForFunction(() => window.__figures !== undefined, null, { timeout: 90_000 });
      const missing = await session.page.evaluate(() => window.__figures?.missing ?? null);
      if (missing) { run.say(`${letter}: cannot be printed: ${blind ? "see the key file" : missing}`); key[letter] += ` (${missing})`; bad += 1; continue; }
      for (const plan of plans) {
        const { answer, file } = await printSheet(session, plan.ask, run.file(`${plan.name}-${letter}.png`));
        const beats = Object.entries(answer.beats).map(([beat, step]) => `${beat} at ${step}`).join(", ");
        run.say(`${path.basename(file)} ${answer.width}x${answer.height}${answer.steps ? `, ${answer.steps} poses${beats ? ` (${beats})` : ""}` : ""}${answer.missing.length ? `, no photo for ${answer.missing.join(", ")}` : ""}`);
      }
      if (options.has("cost")) {
        const { answer } = await printSheet(session, { kind: "cost", people: ["Muggsy Bogues", "Michael Jordan", "Shaquille O'Neal"].map(pickNamed) }, "");
        costs[letter] = answer.costs;
        for (const cost of answer.costs) run.say(`${letter} ${cost.detail}: ${cost.medianMs} ms a pose, worst ${cost.worstMs} ms, ${cost.triangles} triangles in ${cost.drawCalls} draw calls, ${cost.width}x${cost.height}`);
      }
      for (const problem of session.problems) { run.say(`${letter}: TROUBLE ${blind ? problem.replace(/figure-[a-z]/g, "figure") : problem}`); bad += 1; }
    } catch (problem) { run.say(`${letter}: ${String(problem).split("\n")[0]?.replace(/figure-[a-z]/g, "figure")}`); bad += 1; } finally { await session.close(); }
  }
  if (Object.keys(costs).length) run.json("cost.json", costs);
  if (blind) {
    const folder = path.join(CAPTURES, ".keys");
    mkdirSync(folder, { recursive: true });
    const file = path.join(folder, `${path.basename(run.folder)}.json`);
    writeFileSync(file, `${JSON.stringify(key, null, 1)}\n`);
    run.say(`who is who: ${path.relative(APP, file)} (do not give it to a judge)`);
  }
  return bad > 0 || present.length === 0 ? 1 : 0;
}

/** `figures`: the covered-head test for every maker, under letters drawn by lot. */
export async function figures(options: Options): Promise<number> {
  const makers = options.text("makers", "a,b,c").split(",").map((letter) => (letter.trim() === "game" ? "" : `-${letter.trim()}`));
  const moves = options.text("move", "dunk").split(",").filter(Boolean).map(moveNamed);
  return printFor(new Run("figures", options.base), options, makers, plansFrom(options, moves, true), !options.has("open"));
}

function moveNamed(name: string): MoveName {
  const move = MOVE_NAMES.find((other) => other.toLowerCase() === name.trim().toLowerCase());
  if (!move) throw new Error(`There is no move "${name}". There are: ${MOVE_NAMES.join(", ")}`);
  return move;
}

/** `moves dunk jumper`: every held pose of the named moves, with the figures the game uses or those of one maker. */
export async function moves(options: Options): Promise<number> {
  const named = (options.words.length ? options.words : ["dunk"]).map(moveNamed);
  const maker = options.text("maker", "game");
  return printFor(new Run(`moves-${named.join("-")}`, options.base), options, [maker === "game" ? "" : `-${maker}`], plansFrom(options, named, false), false);
}
