"use client";
import { printPin } from "@/collage/draw";
import type { Palette } from "@/collage/contract/palettes";
import { Bench } from "../Bench";
import type { Paint } from "../Bench";
import { closeUp, fillWith, tableOf } from "./tools";

const SPOTS: readonly (readonly [number, number])[] = [[4, 26], [24, 130], [180, 138], [100, 196], [270, 296]];

/** Tape, staples, clips and pins on the papers they hold, at life size and four times enlarged. */
export function Fixings({ palette }: { palette: Palette }): React.ReactElement {
  const [spot1, spot2] = [palette.spot1 as `#${string}`, palette.spot2 as `#${string}`];
  const scene: Paint = (context, store, scale) => {
    fillWith(context, store, { stock: "black", wear: 0.9, seed: 12 });
    const table = tableOf(context, store, scale);
    table.sheet(26, 32, -2, { width: 178, height: 84, seed: 2 }, { tint: spot2, wear: 0.8, folds: 1 });
    table.sheet(44, 48, -1, { width: 140, height: 52, seed: 13, edges: "cut" }, { tint: spot1, wear: 0.7 });
    table.tape(8, 64, -38, { length: 74, seed: 4 });
    table.tape(150, 104, -36, { length: 72, seed: 5 });
    table.sheet(238, 30, 2, { width: 122, height: 70, seed: 21, depth: 4 }, { wear: 0.4 });
    table.tape(224, 48, -40, { length: 58, seed: 7 }, { kind: "clear" });
    table.tape(330, 28, 38, { length: 56, width: 18, seed: 8 }, { kind: spot1 });
    table.sheet(14, 150, 0, { width: 362, height: 128, seed: "form", edges: { top: "torn", bottom: "torn" } }, { wear: 0.5, lift: 1.3 });
    table.tape(26, 140, -3, { length: 116, width: 30, seed: 6, crumple: 1.4, ends: "hand" });
    table.tape(96, 134, 9, { length: 96, width: 26, seed: 11 });
    table.staple(40, 194, -46, { seed: 3 });
    table.staple(352, 176, 42, { seed: 4 });
    table.staple(34, 246, 88, { seed: 5 });
    table.clip(196, 146, 3, "back", { seed: 2 });
    table.sheet(168, 152, 2, { width: 74, height: 58, seed: 33, edges: "cut" }, { stock: "news", wear: 0.6 });
    table.clip(196, 146, 3, "front", { seed: 2 });
    table.clip(296, 144, -7, "back", { seed: 6, metal: spot1 });
    table.sheet(270, 152, -3, { width: 64, height: 58, seed: 36, edges: { bottom: "torn" } }, { tint: spot2, wear: 0.6 });
    table.clip(296, 144, -7, "front", { seed: 6, metal: spot1 });
    table.at(128, 212, 0, printPin({ seed: 1 }, scale));
    table.at(152, 238, 0, printPin({ seed: 2, metal: spot1 }, scale));
    table.at(128, 252, 0, printPin({ seed: 3, metal: "steel" }, scale));
    table.sheet(24, 300, 1, { width: 150, height: 50, seed: 41, edges: "cut" }, { stock: "kraft" });
    table.at(98, 306, 0, printPin({ seed: 7, metal: "#1d1a17" }, scale));
    table.tape(200, 300, 2, { length: 170, width: 26, seed: 14, crumple: 1.8 });
    table.tape(200, 336, -1, { length: 80, width: 20, seed: 15, ends: "hand" }, { kind: "clear" });
    table.tape(288, 336, 1, { length: 82, width: 20, seed: 17 }, { kind: spot2 });
  };
  return (
    <div style={{ display: "flex", flexWrap: "wrap", gap: 10 }}>
      <Bench width={390} height={376} paint={scene} />
      {SPOTS.map(([x, y]) => <Bench key={`${x}-${y}`} width={390} height={376} zoom={4} paint={closeUp(x, y, scene)} />)}
    </div>
  );
}
