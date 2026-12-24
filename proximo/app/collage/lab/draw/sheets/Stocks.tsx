"use client";
import { layStock, paperStyle, rgbOf, stamp, STOCKS, TOOTH, WEAR } from "@/collage/draw";
import type { StockName } from "@/collage/draw";
import type { Palette } from "@/collage/contract/palettes";
import { ROUND_PALETTES } from "@/collage/contract/palettes";
import { Bench } from "../Bench";
import { GlBench } from "../GlBench";

const NAMES = Object.keys(STOCKS).filter((name) => name !== "cardEdge") as StockName[];

/** The baked papers as the interface sees them, printed in every spot colour, and large enough to look for repeats. */
export function Stocks({ palette }: { palette: Palette }): React.ReactElement {
  const row: React.CSSProperties = { display: "flex", flexWrap: "wrap", gap: 8, marginBottom: 8 };
  const night = rgbOf(palette.night).map((value) => (value / 255).toFixed(4)).join(", ");
  return (
    <div style={{ width: 1200 }}>
      <div style={row}>{NAMES.map((name, i) => <div key={name} style={{ width: 164, height: 200, ...paperStyle({ stock: name, wear: name !== "core", seed: i + 2 }) }} />)}</div>
      <div style={row}>{NAMES.map((name, i) => <div key={name} style={{ width: 164, height: 120, ...paperStyle({ stock: name, seed: i + 2, zoom: 3 }) }} />)}</div>
      <div style={row}>
        {[palette.spot1, palette.spot2, ...ROUND_PALETTES.flatMap(({ spot1, spot2 }) => [spot1, spot2])].map((tint, i) => <div key={i} style={{ width: 142, height: 92, ...paperStyle({ tint, wear: true, seed: i + 11 }) }} />)}
      </div>
      <div style={{ width: 1200, height: 32, marginBottom: 8, ...paperStyle({ stock: "cardEdge" }) }} />
      <div style={{ width: 1200, height: 420, marginBottom: 8, ...paperStyle({ stock: "black", wear: true, wide: true, seed: 5 }) }} />
      <div style={{ width: 1200, height: 300, marginBottom: 8, ...paperStyle({ stock: "cream", wear: true, wide: true, seed: 8 }) }} />
      <Bench width={1200} height={420} paint={(context, store, scale) => {
        const view = { x: 0, y: 0, width: 1200 * scale, height: 420 * scale, scale };
        stamp(context, { ...view, data: layStock(view, 1, { stock: "black", wear: 1, wide: true, seed: 3 }, store) });
      }} />
      <div style={{ height: 8 }} />
      <GlBench width={1200} height={300} stock="black" wear="black" body={`vec4 s = dkStock(map, p / ${STOCKS.black.span.toFixed(2)}); vec3 paper = dkPaper(vec3(${night}), s, normalize(vec2(-0.62, -0.78)), vec2(${STOCKS.black.toneGain}, ${STOCKS.black.slopeGain})); paper = dkOver(paper, dkWear(wear, p / 512.0, vec2(${WEAR.black.folds.x}, ${WEAR.black.folds.y}))); colour = vec4(dkOver(paper, dkTooth(tooth, p / ${TOOTH.span.toFixed(2)})), 1.0);`} />
    </div>
  );
}
