import { WebGLRenderer } from "three";
import type { Paint } from "../../contract";
import { cutFor, readLooks } from "../../looks";
import { createMoves } from "../../moves";
import { costumeOf } from "../../set/costumes";
import { createFigureFactory } from "../factory";

/**
 * What a print costs. people=id,id,… turns=200. Every print is another player in another step of a move, finished on the graphics card before the
 * clock stops (one pixel is read back). `script` is the part this thread spends.
 */
interface Given { looks: unknown[] }
interface Spread { median: number; worst: number; mean: number }
const given = (window as unknown as { __people: Given }).__people;
const query = new URLSearchParams(location.search);
const turns = Number(query.get("turns") ?? 200);
const renderer = new WebGLRenderer({ canvas: document.querySelector("canvas") as HTMLCanvasElement, antialias: false });
const card = renderer.getContext() as WebGL2RenderingContext;
const pixel = new Uint8Array(4);
const finish = (): void => { card.readPixels(0, 0, 1, 1, card.RGBA, card.UNSIGNED_BYTE, pixel); };
const round = (value: number): number => Math.round(value * 100) / 100;
const spread = (times: readonly number[]): Spread => {
  const sorted = [...times].sort((one, two) => one - two);
  return { median: round(sorted[sorted.length >> 1] ?? 0), worst: round(sorted.at(-1) ?? 0), mean: round(sorted.reduce((sum, time) => sum + time, 0) / sorted.length) };
};
const STEPS = [["dribble", 12], ["jumper", 34], ["hook", 34], ["windmill", 34], ["stance", 16]] as const;

async function run(): Promise<void> {
  const moves = createMoves();
  const factory = createFigureFactory({ renderer, quality: "high", random: () => 0.5 });
  const looks = readLooks(given.looks);
  const begun = performance.now();
  await factory.ready;
  const warm = round(performance.now() - begun);
  const ids = [...new Set((query.get("people") ?? "").split(","))].filter((id) => costumeOf(id));
  const report: Record<string, unknown> = { warmMs: warm };
  for (const detail of ["hero", "court", "small"] as const) {
    const cast = ids.map((id) => {
      const costume = costumeOf(id);
      const look = { ...looks.of({ id, group: "F" } as Parameters<typeof looks.of>[0]), cut: cutFor(costume?.season ?? 1996), gear: costume?.gear ?? [] };
      const bones = moves.bonesFor(look);
      const paint: Paint = { skin: "#8d5a3a", jersey: costume?.jersey ?? "#c8102e", trim: costume?.trim ?? "#111111", piping: costume?.piping ?? "#ffffff", code: costume?.team ?? null };
      return { bones, figure: factory.figure(look, bones, paint, detail), moves: STEPS.map(([name]) => moves.move(name, { rim: [1.1, 3.05, 0.2], hand: look.hand, seed: 0.4 })) };
    });
    const [whole, script]: [number[], number[]] = [[], []];
    let first = 0;
    renderer.info.autoReset = false;
    for (let turn = -ids.length; turn < turns; turn++) {
      const actor = cast[((turn % cast.length) + cast.length) % cast.length];
      const kind = ((turn % STEPS.length) + STEPS.length) % STEPS.length;
      const rig = actor?.moves[kind]?.pose(((turn + 400) * 1.7) % (STEPS[kind]?.[1] ?? 12), actor.bones);
      if (!actor || !rig) continue;
      renderer.info.reset();
      finish();
      const start = performance.now();
      actor.figure.print(rig);
      const middle = performance.now();
      finish();
      const end = performance.now();
      if (turn < 0) { if (turn === -ids.length) first = end - start; continue; }
      whole.push(end - start);
      script.push(middle - start);
      if (turn % 25 === 24) await new Promise(requestAnimationFrame);
    }
    const picture = cast[0]?.figure.print(cast[0].moves[0]?.pose(3, cast[0].bones) ?? moves.move("stand").pose(0, cast[0].bones));
    const { width = 0, height = 0 } = (picture?.ink.image ?? {}) as { width?: number; height?: number };
    report[detail] = {
      print: spread(whole), script: spread(script), firstEver: round(first), triangles: renderer.info.render.triangles >> 1, drawCalls: renderer.info.render.calls >> 1, plate: [width, height],
      figureMB: round((width * height * 8 * 1.33) / 1048576), sharedSheetMB: round((width * height * (4 * (8 + 4) + 8)) / 1048576),
    };
    for (const { figure } of cast) figure.dispose();
  }
  (window as unknown as { __note: unknown }).__note = report;
  (window as unknown as { __ready: boolean }).__ready = true;
}
void run();
