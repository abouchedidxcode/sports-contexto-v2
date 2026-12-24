"use client";
import { clip, printClip, printPin, printStaple, printTape, sheet, stamp, tape } from "@/collage/draw";
import type { TapeLook } from "@/collage/draw";
import type { Palette } from "@/collage/contract/palettes";
import { Bench } from "../Bench";
import type { Paint } from "../Bench";
import { fillWith, lay, put } from "./tools";

/** Tape, staples, clips and pins on the papers they hold, at life size and four times enlarged. */
export function Fixings({ palette }: { palette: Palette }): React.ReactElement {
  const { spot1, spot2 } = palette;
  const scene: Paint = (context, store, scale) => {
    fillWith(context, store, "black");
    const strip = (x: number, y: number, turn: number, length: number, seed: number, look: TapeLook = {}, width = 24, crumple = 1): void => {
      context.save();
      context.translate(x, y);
      context.rotate((turn * Math.PI) / 180);
      stamp(context, printTape(tape({ length, width, seed, crumple, ends: seed % 3 === 0 ? "hand" : "teeth" }), { seed, ...look }, scale, store));
      context.restore();
    };
    const metal = (x: number, y: number, turn: number, make: () => Parameters<typeof stamp>[1]): void => {
      context.save();
      context.translate(x, y);
      context.rotate((turn * Math.PI) / 180);
      stamp(context, make());
      context.restore();
    };
    put(context, store, scale, 26, 32, { width: 178, height: 84, seed: 2 }, { tint: spot2, wear: 0.8, folds: 1 }, -2);
    put(context, store, scale, 44, 48, { width: 140, height: 52, seed: 13, edges: "cut" }, { tint: spot1, wear: 0.7 }, -1);
    strip(8, 64, -38, 74, 4);
    strip(150, 104, -36, 72, 5);
    put(context, store, scale, 238, 30, { width: 122, height: 70, seed: 21, depth: 4 }, { wear: 0.4 }, 2);
    strip(224, 48, -40, 58, 7, { kind: "clear" });
    strip(330, 28, 38, 56, 8, { kind: spot1 as `#${string}` }, 18);
    put(context, store, scale, 14, 150, { width: 362, height: 128, seed: "form", edges: { top: "torn", bottom: "torn" } }, { wear: 0.5, lift: 1.3 });
    strip(26, 140, -3, 116, 6, {}, 30, 1.4);
    strip(96, 134, 9, 96, 11, {}, 26);
    metal(40, 194, -46, () => printStaple({ seed: 3 }, scale));
    metal(352, 176, 42, () => printStaple({ seed: 4 }, scale));
    metal(34, 246, 88, () => printStaple({ seed: 5 }, scale));
    const held = clip({ seed: 2 });
    metal(196, 146, 3, () => printClip(held.back, { seed: 2 }, scale));
    lay(context, store, scale, sheet({ width: 74, height: 58, seed: 33, edges: "cut" }), 168, 152, { stock: "news", wear: 0.6 }, 2);
    metal(196, 146, 3, () => printClip(held.front, { seed: 2 }, scale));
    const other = clip({ seed: 6 });
    metal(296, 144, -7, () => printClip(other.back, { seed: 6, metal: spot1 as `#${string}` }, scale));
    lay(context, store, scale, sheet({ width: 64, height: 58, seed: 36, edges: { bottom: "torn" } }), 270, 152, { tint: spot2, wear: 0.6 }, -3);
    metal(296, 144, -7, () => printClip(other.front, { seed: 6, metal: spot1 as `#${string}` }, scale));
    metal(128, 212, 0, () => printPin({ seed: 1 }, scale));
    metal(152, 238, 0, () => printPin({ seed: 2, metal: spot1 as `#${string}` }, scale));
    metal(128, 252, 0, () => printPin({ seed: 3, metal: "steel" }, scale));
    put(context, store, scale, 24, 300, { width: 150, height: 50, seed: 41, edges: "cut" }, { stock: "kraft" }, 1);
    metal(98, 306, 0, () => printPin({ seed: 7, metal: "#1d1a17" }, scale));
    strip(200, 300, 2, 170, 14, {}, 26, 1.8);
    strip(200, 336, -1, 80, 15, { kind: "clear" }, 20);
    strip(288, 336, 1, 82, 17, { kind: spot2 as `#${string}` }, 20);
  };
  const close = (x: number, y: number): Paint => (context, store, scale) => { context.translate(-x, -y); scene(context, store, scale); };
  const spots: [number, number][] = [[4, 26], [24, 130], [180, 138], [100, 196], [270, 296]];
  return (
    <div style={{ display: "flex", flexWrap: "wrap", gap: 10 }}>
      <Bench width={390} height={376} paint={scene} />
      {spots.map(([x, y]) => <Bench key={`${x}-${y}`} width={390} height={376} zoom={4} paint={close(x, y)} />)}
    </div>
  );
}
