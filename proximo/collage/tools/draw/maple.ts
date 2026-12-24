import { seeded } from "../../draw/seed";
import type { Random } from "../../draw/seed";
import { Field, relight, streaks } from "./field";
import { finish, inclusions, paint, pulpOf } from "./pulp";
import type { Baked } from "./pulp";

interface Board { from: number; long: number; tone: number; flame: number; centre: number; ring: number; salt: number }

function columnsOf(size: number, count: number, random: Random): { left: number; boards: Board[] }[] {
  const widths = Array.from({ length: count }, () => 0.86 + random() * 0.28);
  const scale = size / widths.reduce((sum, width) => sum + width, 0);
  let left = 0;
  let before = 0;
  return widths.map((width) => {
    const start = random() * size;
    const cuts = random() < 0.45 ? [1] : [0.32 + random() * 0.3];
    if (cuts[0] !== 1) cuts.push(1 - (cuts[0] as number));
    let from = start;
    const boards = cuts.map((share): Board => {
      let tone = random() * 2 - 1;
      // Neighbours never have the same tone, or two boards read as one.
      if (Math.abs(tone - before) < 0.45) tone += tone > before ? 0.6 : -0.6;
      before = tone;
      const board = { from, long: share * size, tone, flame: random() < 0.4 ? 0.5 + random() * 0.5 : 0, centre: 0.2 + random() * 0.6, ring: 34 + random() * 40, salt: Math.floor(random() * 2 ** 31) };
      from += share * size;
      return board;
    });
    const column = { left: left * scale, boards };
    left += width;
    return column;
  });
}

/** Pale maple boards, each cut out of printed paper and laid next to the last one. Boards run up and down. */
export function maple(size: number): Baked {
  const pulp = pulpOf({ seed: "maple paper", size, layers: 6, long: [7, 28], wide: [0.7, 1.3], press: 0.6, flock: 0.18, order: 0.3, tooth: 0.6 });
  const random = seeded("maple boards");
  const sheet = finish(pulp, "#e9d6b0", { grit: 0.008, hollow: 0.0085, side: 0.0085, fibre: 0.005, hue: 0.004, cloud: 0.003 }, [
    [inclusions(size, 2600, { length: [3, 11], width: [0.6, 1.3], curl: 0.4, order: 1, grain: Math.PI / 2, tone: () => -(0.25 + random() * 0.75) }, random), 0.085],
  ], 1);
  const columns = columnsOf(size, 10, random);
  const grain = new Field(size, 1);
  const step = new Field(size);
  const warm = new Field(size);
  columns.forEach((column, c) => {
    const right = (columns[c + 1]?.left ?? size) - column.left;
    for (const board of column.boards) {
      const [fine, mid, broad, sway] = [streaks(board.salt, 1.35, 90), streaks(board.salt + 1, 3.6, 170), streaks(board.salt + 2, 12, 260), streaks(board.salt + 3, 26, 120)];
      const slant = (streaks(board.salt + 4, 1, 1)(3, 5)) * 0.9;
      for (let v = 0; v < board.long; v++) for (let u = -1; u < right + 1; u++) {
        const lean = slant * (v / size - 0.5);
        const edge = Math.min(u - lean, right - 1 - u + lean);
        if (edge < -0.5) continue;
        const cover = Math.min(1, edge + 0.5 + 0.5);
        const x = Math.floor(column.left) + u; const y = Math.floor(board.from + v);
        const i = grain.wrap(y) * size + grain.wrap(x);
        const drift = u + sway(u, v) * 2.4;
        // Arches where the saw met the rings flat, straight lines where it met them upright.
        const across = drift / right - board.centre;
        const rings = Math.sin(2 * Math.PI * ((v * 0.9) / board.ring + across * across * 5.5 + broad(u, v) * 0.35));
        const flame = board.flame * Math.max(0, rings - 0.35) ** 1.5 * (0.6 + 0.4 * fine(drift, v * 2));
        const lines = fine(drift, v) * 0.011 + mid(drift, v) * 0.016 + broad(drift, v) * 0.014;
        const ends = Math.min(v, board.long - v);
        const gap = Math.max(0, 1 - edge / 0.9) * 0.13 + Math.max(0, 1 - ends / 0.9) * 0.16;
        const lit = u - lean < 2.2 && u - lean > 0.9 ? 0.022 : 0;
        const value = 1 + board.tone * 0.082 + lines - flame * 0.075 - gap * (0.75 + 0.25 * fine(3, v * 5 + u * 5)) + lit;
        grain.data[i] = (grain.data[i] as number) * (1 - cover) + value * cover;
        warm.data[i] = board.tone * -0.5 + flame * 0.5;
        step.data[i] = -gap * 4;
      }
    }
  });
  const height = pulp.height.copy().map((value, i) => value * 0.55 + (step.data[i] as number)).normal();
  const tone = sheet.tone.copy().map((value, i) => value * (grain.data[i] as number));
  const light = sheet.light.copy().map((value, i) => value * (grain.data[i] as number));
  const colour = paint("#ead8b4", light, 1.15);
  // Darker boards are redder ones: toasted, never olive.
  colour.r.map((value, i) => value * (1 + (warm.data[i] as number) * 0.05));
  colour.b.map((value, i) => value * (1 - (warm.data[i] as number) * 0.05));
  return { height, tone, light, colour };
}

/** The side of corrugated board: two liners and the wave between them. Only the upper `EDGE_ROWS` rows are used. */
export const EDGE_ROWS = 64;
export function cardEdge(size: number): Baked {
  const pulp = pulpOf({ seed: "card edge", size, layers: 6, long: [14, 60], wide: [0.6, 1.5], press: 0.3, flock: 0.26, order: 0.85, tooth: 0.8 });
  const random = seeded("card edge");
  const wobble = streaks(77, 40, 1); const chew = streaks(78, 3, 1);
  const waves = 10;
  const shape = new Field(size);
  const solid = new Field(size);
  const phase = Array.from({ length: waves + 1 }, () => (random() - 0.5) * 0.3);
  const across = (x: number): number => { const at = (x / size) * waves; const i = Math.floor(at); const share = at - i; return at + (phase[i % waves] as number) * (1 - share) + (phase[(i + 1) % waves] as number) * share; };
  shape.each((x, y, i) => {
    if (y >= EDGE_ROWS) { solid.data[i] = 0.5; return; }
    const top = 11 + wobble(x % size, 0) * 0.8 + chew(x, 1) * 0.7;
    const bottom = EDGE_ROWS - 12 + wobble(x % size, 9) * 0.8 + chew(x, 7) * 0.7;
    const middle = (top + bottom) / 2; const swing = (bottom - top) / 2 - 1.5;
    const angle = across(x) * Math.PI * 2;
    const slope = (Math.cos(angle) * swing * waves * Math.PI * 2) / size;
    const flute = Math.abs(y - middle - Math.sin(angle) * swing) / Math.sqrt(1 + slope * slope);
    const paper = Math.max(top - y, y - bottom, 3.1 + chew(x + 50, 3) * 0.5 - flute);
    const cover = Math.max(0, Math.min(1, paper + 0.5));
    solid.data[i] = cover;
    // Deep in the hollow it is dark, right under the upper liner darkest of all.
    const deep = Math.min(1, Math.max(0, -paper) / 7);
    const under = Math.max(0, 1 - (y - top) / 16);
    shape.data[i] = cover + (1 - cover) * (0.5 - deep * 0.2 - under * 0.17);
  });
  const card = finish(pulp, "#c09762", { grit: 0.015, hollow: 0.04, side: 0.035, fibre: 0.03, hue: 0.006, cloud: 0.01 }, [], 1);
  const height = pulp.height.copy().map((value, i) => value * 0.3 + (solid.data[i] as number) * 4).normal();
  const rim = relight(solid.blur(0.8));
  const light = card.light.copy().map((value, i) => value * (shape.data[i] as number) * (1 + (rim.data[i] as number) * 0.5));
  const mean = light.data.slice(0, size * EDGE_ROWS).reduce((sum, value) => sum + value, 0) / (size * EDGE_ROWS);
  // Shade goes towards brown, not towards grey.
  const channel = (value: number, lean: number): Field => light.copy().map((amount) => Math.max(0, Math.min(1, value * amount ** lean)));
  const colour = { r: channel(0.765, 0.94), g: channel(0.602, 1.05), b: channel(0.395, 1.24) };
  return { height, tone: light.copy().map((value) => value / mean), light, colour };
}
