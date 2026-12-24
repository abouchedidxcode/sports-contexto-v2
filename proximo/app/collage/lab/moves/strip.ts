import type { Move } from "@/collage/contract";
import type { Ask, Bench, View } from "./bench";

const AT_THE_RIM = new Set(["dunk", "slam", "tomahawk", "windmill", "reverse", "hang", "drop", "layup", "fingerRoll", "hook", "rebound"]);
export const viewFor = (move: Move): { view: View; hoop: boolean } =>
  AT_THE_RIM.has(move.name) ? { view: { left: -2.1, right: 2.1, bottom: -0.15, top: 4.75 }, hoop: true } : { view: { left: -1.35, right: 1.35, bottom: -0.12, top: 3.05 }, hoop: false };

export interface Sheet { width: number; height: number; cells: { step: number; x: number; y: number; width: number; height: number; view: View; ask: Ask }[] }

/** All poses of a move in rows, one block per player. */
export function layOut(asks: readonly Ask[], move: Move, columns: number, wide: number, from = 0, to = move.steps - 1, given?: View): Sheet {
  const { view: usual } = viewFor(move);
  const view = given ?? usual;
  const high = Math.round((wide * (view.top - view.bottom)) / (view.right - view.left));
  const cells: Sheet["cells"] = [];
  const rows = Math.ceil((to - from + 1) / columns);
  asks.forEach((ask, block) => {
    for (let step = from; step <= to; step++) {
      const index = step - from;
      cells.push({ step, x: (index % columns) * wide, y: (block * rows + Math.floor(index / columns)) * high, width: wide, height: high, view, ask });
    }
  });
  return { width: columns * wide, height: rows * asks.length * high, cells };
}

export function drawSheet(bench: Bench, sheet: Sheet, moveOf: (ask: Ask) => Move, pen: CanvasRenderingContext2D | null, news = 0): void {
  bench.wipe();
  for (const cell of sheet.cells) {
    const move = moveOf(cell.ask);
    const { hoop } = viewFor(move);
    bench.draw(cell.ask, move, cell.step, cell, cell.view, hoop, news);
    if (!pen) continue;
    pen.fillStyle = "#f4e9d0";
    pen.font = "11px system-ui";
    const beat = Object.entries(move.beats).find(([, at]) => at === cell.step)?.[0];
    pen.fillText(`${cell.step}${beat ? ` ${beat}` : ""}`, cell.x + 5, cell.y + 14);
    pen.strokeStyle = "#3a342b";
    pen.strokeRect(cell.x + 0.5, cell.y + 0.5, cell.width, cell.height);
  }
}
