"use client";
import { scrap } from "@/collage/draw";
import type { Palette } from "@/collage/contract/palettes";
import { Bench } from "../Bench";
import type { Paint } from "../Bench";
import { fillWith, lay, put } from "./tools";

/** Every kind of edge at life size, and the same rips printed four times larger. */
export function Edges({ palette }: { palette: Palette }): React.ReactElement {
  const { spot1, spot2 } = palette;
  const scene: Paint = (context, store, scale) => {
    fillWith(context, store, "black");
    put(context, store, scale, 14, 14, { width: 362, height: 92, seed: "chain", edges: { top: "straight", left: "torn", right: "torn", bottom: "torn" } });
    put(context, store, scale, 18, 124, { width: 168, height: 66, seed: 5 }, { tint: spot2, wear: 0.8, folds: 1.4 }, -2.5);
    put(context, store, scale, 204, 122, { width: 168, height: 70, seed: 61, edges: { top: "torn", bottom: "torn" } }, { tint: spot1, wear: 0.8, folds: 2.4, seed: 3 }, 1.6);
    lay(context, store, scale, scrap([[2, 12], [142, 0], [150, 46], [124, 52], [120, 90], [34, 97], [30, 57], [0, 50]], ["torn"], { seed: "guard", depth: 6, lip: 4.6 }), 16, 206, { tint: spot2, wear: 1, folds: 2, seed: 8 });
    put(context, store, scale, 186, 212, { width: 72, height: 38, seed: 38, depth: 3, lip: 1.6 }, { wear: 0.4 }, -4);
    put(context, store, scale, 276, 208, { width: 94, height: 40, seed: 510, edges: "cut" }, { wear: 0.4 }, 3);
    put(context, store, scale, 182, 262, { width: 88, height: 44, seed: 9, edges: { right: "torn", bottom: "torn" } }, { stock: "news", wear: 0.7 }, 2);
    put(context, store, scale, 284, 262, { width: 88, height: 44, seed: 10 }, { stock: "kraft", wear: 0.5 }, -2);
    put(context, store, scale, 0, 326, { width: 390, height: 96, seed: "panel", edges: { top: "torn", left: "straight", right: "straight", bottom: "straight" }, lip: 5 }, { wear: 0.5, lift: 1.6 });
  };
  const close = (x: number, y: number): Paint => (context, store, scale) => { context.translate(-x, -y); scene(context, store, scale); };
  const spots: [number, number][] = [[10, 66], [150, 124], [60, 268], [180, 206], [290, 236]];
  return (
    <div style={{ display: "flex", flexWrap: "wrap", gap: 10 }}>
      <Bench width={390} height={420} paint={scene} />
      {spots.map(([x, y]) => <Bench key={`${x}-${y}`} width={390} height={420} zoom={4} paint={close(x, y)} />)}
    </div>
  );
}
