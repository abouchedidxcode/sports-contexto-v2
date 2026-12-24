"use client";
import { dotFade, dotScreen, inkTexels, lineScreen, paperStyle, printInk, rgbOf, screenMask, screenStyle, STOCKS, TOOTH, WEAR, zigzag } from "@/collage/draw";
import type { PixelStore, StockName } from "@/collage/draw";
import type { Palette } from "@/collage/contract/palettes";
import { GlBench } from "../GlBench";
import type { Feed } from "../GlBench";

const STEPS = [0.06, 0.16, 0.3, 0.45, 0.6, 0.78, 0.92];
const glsl = (colour: string): string => `vec3(${rgbOf(colour).map((value) => (value / 255).toFixed(4)).join(", ")})`;
const FOLDS = `vec2(${WEAR.black.folds.x}, ${WEAR.black.folds.y})`;
const TOOTHED = `dkOver(paper, dkTooth(tooth, p / ${TOOTH.span.toFixed(2)}))`;
const paperOf = (stock: StockName, colour: string): string => `dkPaper(${glsl(colour)}, s, normalize(vec2(-0.62, -0.78)), vec2(${STOCKS[stock].toneGain.toFixed(3)}, ${STOCKS[stock].slopeGain.toFixed(3)}))`;

/** A stroke for the shader, printed three pixels per CSS pixel. */
function strokeOf(store: PixelStore): Record<string, Feed> {
  const picture = printInk(zigzag(230, 120, { seed: 8, width: 12, nib: "brush" }), {}, 3, store);
  return { stroke: { data: inkTexels(picture), width: picture.width, height: picture.height, still: true } };
}

/** Dots, lines and hatching: as CSS, as SVG and in a shader. */
export function Tones({ palette }: { palette: Palette }): React.ReactElement {
  const { spot1, spot2, ink, cream, night } = palette;
  const row: React.CSSProperties = { display: "flex", gap: 8, marginBottom: 8 };
  const chip = (style: React.CSSProperties, key: string | number): React.ReactElement => <div key={key} style={{ width: 120, height: 92, ...style }} />;
  const over = (...screens: React.CSSProperties[]): React.CSSProperties => ({
    backgroundImage: screens.map((screen) => screen.backgroundImage).join(", "), backgroundSize: screens.map((screen) => screen.backgroundSize).join(", "), backgroundBlendMode: "multiply",
  });
  return (
    <div style={{ background: cream, padding: 12, width: 1200, boxSizing: "border-box" }}>
      <div style={row}>
        {STEPS.map((tone) => chip({ backgroundColor: spot1, ...screenStyle(dotScreen({ tone, colour: ink, pitch: 4 })) }, tone))}
        {[0.2, 0.5].map((tone) => chip({ backgroundColor: spot2, ...screenStyle(dotScreen({ tone, colour: ink, pitch: 2.4, angle: 18 })) }, `b${tone}`))}
      </div>
      <div style={row}>
        {STEPS.map((tone) => chip({ backgroundColor: cream, ...screenStyle(lineScreen({ tone, colour: ink, pitch: 4.4, angle: 45 })) }, tone))}
        {chip(over(screenStyle(dotScreen({ tone: 0.34, colour: spot1, pitch: 4, angle: 18 })), screenStyle(dotScreen({ tone: 0.3, colour: spot2, pitch: 4, angle: 45 }))), "two")}
        {chip(over(screenStyle(dotScreen({ tone: 0.5, colour: spot1, pitch: 4, angle: 72 })), screenStyle(dotScreen({ tone: 0.2, colour: ink, pitch: 4, angle: 45 }))), "three")}
      </div>
      <div style={row}>
        <div style={{ width: 384, height: 150, ...paperStyle({ tint: spot1, wear: true, seed: 3 }), position: "relative" }}>
          <div style={{ position: "absolute", inset: 0, backgroundImage: dotFade(384, 150, { from: [40, 20], to: [360, 150], low: 0, high: 0.72 }, { colour: ink, pitch: 4.2 }) }} />
        </div>
        <div style={{ width: 384, height: 150, ...paperStyle({ tint: spot2, seed: 6 }), position: "relative" }}>
          <div style={{ position: "absolute", inset: 0, background: `linear-gradient(100deg, transparent 10%, ${ink})`, ...screenMask(dotScreen({ tone: 0.42, pitch: 4 })) }} />
        </div>
        <div style={{ width: 384, height: 150, ...paperStyle({ seed: 9 }), position: "relative" }}>
          <div style={{ position: "absolute", inset: 0, backgroundImage: dotFade(384, 150, (x, y) => Math.max(0, 0.7 - Math.hypot(x - 192, (y - 80) * 2) / 230), { colour: ink, pitch: 3.4, angle: 30 }) }} />
        </div>
      </div>
      <div style={row}>
        <GlBench width={286} height={170} body={`float t = p.x / size.x; colour = vec4(mix(${glsl(spot1)}, ${glsl(ink)}, dkDots(p, t * 1.04 - 0.02, 4.4, 45.0) * 0.9), 1.0);`} />
        <GlBench width={286} height={170} body={`float t = p.x / size.x * 0.9; colour = vec4(mix(${glsl(cream)}, ${glsl(ink)}, dkLines(p, t, 5.0, -24.0, 1.0)), 1.0);`} />
        <GlBench width={286} height={170} body={`float t = p.x / size.x; colour = vec4(mix(${glsl(cream)}, ${glsl(ink)}, dkHatch(p, t, 4.2)), 1.0);`} />
        <GlBench width={286} height={170} stock="poster" body={`vec4 s = dkStock(map, p / ${STOCKS.poster.span.toFixed(2)}); vec3 paper = ${paperOf("poster", spot2)}; float shade = smoothstep(150.0, 20.0, length((p - vec2(170.0, 96.0)) * vec2(1.0, 1.5))); paper *= 1.0 - 0.62 * dkDots(p + (s.a - 0.5) * 0.6, shade * 0.8, 3.0, 45.0); colour = vec4(${TOOTHED}, 1.0);`} />
      </div>
      <div style={{ ...row, marginBottom: 0 }}>
        <GlBench width={286} height={170} stock="cream" feed={strokeOf} body={`vec4 s = dkStock(map, p / ${STOCKS.cream.span.toFixed(2)}); vec3 paper = ${paperOf("cream", cream)}; vec2 uv = (p - vec2(18.0, 20.0)) / vec2(textureSize(stroke, 0)) * 3.0; float ink = all(greaterThan(uv, vec2(0.0))) && all(lessThan(uv, vec2(1.0))) ? dkInk(texture(stroke, uv), 0.72) : 0.0; paper = mix(paper, ${glsl(spot2)}, ink); colour = vec4(${TOOTHED}, 1.0);`} />
        <GlBench width={286} height={170} stock="black" wear="black" body={`vec4 s = dkStock(map, p / ${STOCKS.black.span.toFixed(2)}); vec3 paper = ${paperOf("black", night)}; paper = dkOver(paper, dkWear(wear, p / 512.0, ${FOLDS})); paper = dkOver(paper, dkFold(wear, (p.x - 190.0) / 512.0, p.y / 512.0, ${FOLDS})); colour = vec4(${TOOTHED}, 1.0);`} />
        <GlBench width={286} height={170} stock="kraft" body={`vec4 s = dkStock(map, p / ${STOCKS.kraft.span.toFixed(2)}); vec3 paper = ${paperOf("kraft", STOCKS.kraft.paper)}; colour = vec4(${TOOTHED}, 1.0);`} />
        <GlBench width={286} height={170} stock="cream" body={`vec2 q = p * 0.22 + 60.0; vec4 s = dkStock(map, q / ${STOCKS.cream.span.toFixed(2)}); vec3 paper = ${paperOf("cream", cream)}; float edge = smoothstep(0.35, -0.35, q.x - 90.0 - (dkNoise(q * 0.8) - 0.5) * 2.0); paper = mix(${glsl(spot1)}, paper, edge); colour = vec4(dkOver(paper, dkTooth(tooth, q / ${TOOTH.span.toFixed(2)})), 1.0);`} />
      </div>
    </div>
  );
}
