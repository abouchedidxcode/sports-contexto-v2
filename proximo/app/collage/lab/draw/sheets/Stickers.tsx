"use client";
import { ART, artSvg, printArt, stamp } from "@/collage/draw";
import type { Palette } from "@/collage/contract/palettes";
import { Bench } from "../Bench";
import type { Paint } from "../Bench";
import { fillWith } from "./tools";

const NAMES = Object.keys(ART) as (keyof typeof ART)[];

/** Every sticker printed at life size, tiny, enlarged, and as vector. */
export function Stickers({ palette }: { palette: Palette }): React.ReactElement {
  const colours = { one: palette.spot1, two: palette.spot2, paper: palette.cream };
  const across = 6;
  const cell = { width: 98, height: 100 };
  const rows = Math.ceil(NAMES.length / across);
  const table = (names: readonly (keyof typeof ART)[], size: number, columns: number, step: { width: number; height: number }): Paint => (context, store, scale) => {
    fillWith(context, store, { stock: "black", wear: 0.9, seed: 12 });
    names.forEach((name, i) => {
      const art = ART[name]();
      const wide = (art.width / art.height) * size;
      const fit = Math.min(1, (step.width - 22) / wide);
      context.save();
      context.translate((i % columns) * step.width + step.width / 2 - (wide * fit) / 2, Math.floor(i / columns) * step.height + step.height / 2 - (size * fit) / 2);
      stamp(context, printArt(art, { colours, size: size * fit, seed: i + 1 }, scale, store));
      context.restore();
    });
  };
  return (
    <div style={{ display: "flex", flexWrap: "wrap", gap: 10 }}>
      <Bench width={across * cell.width} height={rows * cell.height} paint={table(NAMES, 70, across, cell)} />
      <Bench width={across * cell.width} height={rows * cell.height} paint={table(NAMES, 26, 12, { width: 49, height: 46 })} />
      <div style={{ display: "flex", flexWrap: "wrap", gap: 12, background: palette.cream, padding: 12, width: across * cell.width }}>
        {NAMES.map((name) => <span key={name} dangerouslySetInnerHTML={{ __html: artSvg(ART[name](), { colours, size: 52 }) }} />)}
      </div>
      {NAMES.map((name) => (
        <Bench key={name} width={296} height={296} paint={table([name], 236, 1, { width: 296, height: 296 })} />
      ))}
    </div>
  );
}
