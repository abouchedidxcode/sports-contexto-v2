"use client";
import { dotFade, dotScreen, lineScreen, paperStyle, rgbOf, screenMask, screenStyle } from "@/collage/draw";
import type { Palette } from "@/collage/contract/palettes";
import { GlBench } from "../GlBench";

const STEPS = [0.06, 0.16, 0.3, 0.45, 0.6, 0.78, 0.92];
const glsl = (colour: string): string => `vec3(${rgbOf(colour).map((value) => (value / 255).toFixed(4)).join(", ")})`;

/** Dots, lines and hatching: as CSS, as SVG and in a shader. */
export function Tones({ palette }: { palette: Palette }): React.ReactElement {
  const { spot1, spot2, ink, cream } = palette;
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
      <div style={{ ...row, marginBottom: 0 }}>
        <GlBench width={286} height={170} body={`float t = p.x / size.x; colour = vec4(mix(${glsl(spot1)}, ${glsl(ink)}, dkDots(p, t * 1.04 - 0.02, 4.4, 45.0) * 0.9), 1.0);`} />
        <GlBench width={286} height={170} body={`float t = p.x / size.x * 0.9; colour = vec4(mix(${glsl(cream)}, ${glsl(ink)}, dkLines(p, t, 5.0, -24.0, 1.0)), 1.0);`} />
        <GlBench width={286} height={170} body={`float t = p.x / size.x; colour = vec4(mix(${glsl(cream)}, ${glsl(ink)}, dkHatch(p, t, 4.2)), 1.0);`} />
        <GlBench width={286} height={170} stock="poster" body={`vec4 s = dkStock(map, p / 256.0); vec3 paper = dkPaper(${glsl(spot2)}, s, normalize(vec2(-0.62, -0.78)), vec2(0.187, 0.148)); float shade = smoothstep(150.0, 20.0, length((p - vec2(170.0, 96.0)) * vec2(1.0, 1.5))); colour = vec4(paper * (1.0 - 0.62 * dkDots(p + (s.a - 0.5) * 0.6, shade * 0.8, 3.0, 45.0)), 1.0);`} />
      </div>
    </div>
  );
}
