import type { Look, MoveName, PickView, Rig } from "../../contract";
import type { Press, View } from "./press";

export const BACKGROUND = "#1b1917";

export interface BodiesAsk { kind: "bodies"; people: PickView[]; heads: boolean; news: number; width: number; height: number }
export interface MoveAsk { kind: "move"; people: PickView[]; move: MoveName; heads: boolean; news: number; cell: number; columns: number; hand?: "L" | "R"; look?: Partial<Look> }
export interface CostAsk { kind: "cost"; people: PickView[] }
export type Ask = BodiesAsk | MoveAsk | CostAsk;
export interface Cost { detail: string; medianMs: number; worstMs: number; triangles: number; drawCalls: number; width: number; height: number }
export interface Answer { width: number; height: number; steps: number; beats: Record<string, number>; missing: string[]; costs: Cost[] }

const NOTHING = { steps: 0, beats: {}, costs: [] };
const HIGH = new Set<MoveName>(["dunk", "slam", "tomahawk", "windmill", "reverse", "hang", "drop", "layup", "fingerRoll", "hook", "rebound", "block"]);

/** Everybody on one line, at one scale, standing: who is who without a head? */
async function bodies(press: Press, ask: BodiesAsk): Promise<Answer> {
  press.size(ask.width, ask.height, BACKGROUND);
  const people = await Promise.all(ask.people.map((pick) => press.meet(pick)));
  const wide = ask.width / people.length;
  const tallest = 3.55;
  const margin = 0.12;
  const view: View = { bottom: -margin, top: tallest - margin, left: 0, right: 0 };
  const across = (tallest * wide) / ask.height;
  people.forEach((person, index) => {
    const move = press.moves.move("stand", { hand: person.look.hand, seed: 0.3 });
    const figure = press.figureOf(person, "hero");
    press.print(person, figure, move.pose(0, person.bones), { x: Math.round(index * wide), y: 0, width: Math.round(wide), height: ask.height }, { ...view, left: -across / 2, right: across / 2 }, { head: ask.heads, news: ask.news });
    figure.dispose();
  });
  return { ...NOTHING, width: ask.width, height: ask.height, missing: people.filter((person) => !person.head.photo).map((person) => person.pick.name) };
}

/** Every held pose of a move, twelve a second, in reading order. Each player has rows of their own. Jumps are shown at their real height. */
async function strip(press: Press, ask: MoveAsk): Promise<Answer> {
  const people = await Promise.all(ask.people.map((pick) => press.meet(pick, ask.look)));
  const high = HIGH.has(ask.move);
  const view: View = high ? { left: -1.75, right: 1.75, bottom: -0.15, top: 4.75 } : { left: -1.3, right: 1.3, bottom: -0.12, top: 3.05 };
  const tall = Math.round((ask.cell * (view.top - view.bottom)) / (view.right - view.left));
  const { steps, beats } = press.moves.move(ask.move);
  const rows = Math.ceil(steps / ask.columns);
  const across = Math.min(ask.columns, steps);
  press.size(across * ask.cell, rows * people.length * tall, BACKGROUND);
  people.forEach((person, block) => {
    const move = press.moves.move(ask.move, { hand: ask.hand ?? person.look.hand, seed: 0.37 });
    const figure = press.figureOf(person, "court");
    let rig: Rig | undefined;
    for (let step = 0; step < steps; step++) {
      rig = move.pose(step, person.bones, rig);
      const [, up] = move.travel(step, person.bones);
      press.print(person, figure, rig, { x: (step % ask.columns) * ask.cell, y: (block * rows + Math.floor(step / ask.columns)) * tall, width: ask.cell, height: tall }, view, { head: ask.heads, news: ask.news, lift: [0, up] });
    }
    figure.dispose();
  });
  return { width: across * ask.cell, height: rows * people.length * tall, steps, beats: { ...beats } as Record<string, number>, missing: people.filter((person) => !person.head.photo).map((person) => person.pick.name), costs: [] };
}

/** Milliseconds to print one pose, the graphics card's part included: a pixel is read back after every print, so nothing can still be waiting. */
async function cost(press: Press, ask: CostAsk): Promise<Answer> {
  press.size(64, 64, BACKGROUND);
  const gl = press.renderer.getContext();
  const pixel = new Uint8Array(4);
  const drain = (): void => { gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, pixel); };
  const people = await Promise.all(ask.people.map((pick) => press.meet(pick)));
  const costs: Cost[] = [];
  for (const detail of ["hero", "court", "small"] as const) {
    const times: number[] = [];
    let about = { triangles: 0, drawCalls: 0, width: 0, height: 0 };
    for (const person of people) {
      const figure = press.figureOf(person, detail);
      const move = press.moves.move("dunk", { seed: 0.37 });
      for (let turn = 0; turn < 60; turn++) {
        const rig = move.pose(turn % move.steps, person.bones);
        press.renderer.info.autoReset = false;
        press.renderer.info.reset();
        drain();
        const start = performance.now();
        const picture = figure.print(rig);
        press.renderer.resetState();
        drain();
        const took = performance.now() - start;
        const image = picture.ink.image as { width: number; height: number } | undefined;
        about = { triangles: press.renderer.info.render.triangles, drawCalls: press.renderer.info.render.calls, width: image?.width ?? 0, height: image?.height ?? 0 };
        if (turn >= 10) times.push(took);
      }
      figure.dispose();
      press.renderer.info.autoReset = true;
    }
    times.sort((one, two) => one - two);
    costs.push({ detail, medianMs: Number((times[Math.floor(times.length / 2)] ?? 0).toFixed(2)), worstMs: Number((times[times.length - 1] ?? 0).toFixed(2)), ...about });
  }
  return { ...NOTHING, width: 64, height: 64, missing: [], costs };
}

export const draw = (press: Press, ask: Ask): Promise<Answer> => (ask.kind === "bodies" ? bodies(press, ask) : ask.kind === "move" ? strip(press, ask) : cost(press, ask));
