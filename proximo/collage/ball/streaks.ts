import { BufferAttribute, BufferGeometry, DoubleSide, MeshBasicMaterial, ShaderMaterial, Vector3, type Material } from "three";
import type { Palette } from "../contract/palettes";
import type { PaperShade } from "../contract/paper";
import { drawInk, type Point } from "../draw";
import { printColour } from "../paper/press/material";

/** Five dry brush strokes behind a flying ball: where each starts, how long it is and which way it leans. In ball radii, the way back is +x. */
const STROKES: readonly { from: Point; long: number; lean: number; wide: number }[] = [
  { from: [1.12, 0.74], long: 1.9, lean: 0.1, wide: 0.042 },
  { from: [1.36, 0.4], long: 2.7, lean: 0.05, wide: 0.05 },
  { from: [1.46, 0.06], long: 3.1, lean: -0.01, wide: 0.056 },
  { from: [1.4, -0.32], long: 2.5, lean: -0.06, wide: 0.05 },
  { from: [1.16, -0.7], long: 1.6, lean: -0.12, wide: 0.046 },
];

const FRAGMENT = /* glsl */ `
uniform vec3 uInk;
uniform vec3 uPaper;
uniform float uShown;
varying vec3 vStroke; // share of the way, side, 1 for the pale edge under the ink
varying vec2 vAt;
void main() {
  pkTouch(vAt * 2.0);
  /* The brush runs dry: hairs part along the stroke, first at its edges, then everywhere. */
  float hairs = sin(vStroke.y * 9.0 + sin(vStroke.x * 5.0) * 1.4) * 0.5 + 0.5;
  float dry = smoothstep(0.35, 1.0, vStroke.x) * 0.9 + (1.0 - smoothstep(0.0, 0.10, vStroke.x)) * 0.5;
  if (vStroke.x > uShown || (vStroke.z < 0.5 && pkGrain.x * 0.6 + hairs * 0.7 < dry)) discard;
  pkFinish(vStroke.z > 0.5 ? pkPaper(uPaper, 0.2) : uInk * (1.0 + pkGrain.x * 0.3), 1.0);
}`;
const VERTEX = /* glsl */ `
attribute vec3 stroke;
varying vec3 vStroke;
varying vec2 vAt;
void main() { vStroke = stroke; vAt = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`;

function strokes(radius: number): BufferGeometry {
  const [position, stroke, index]: number[][] = [[], [], []];
  const lay = (line: readonly Point[], half: number, z: number, pale: number): void => {
    const first = (position as number[]).length / 3;
    line.forEach(([x, y], i) => {
      const [px, py] = line[Math.max(0, i - 1)] as Point;
      const [nx, ny] = line[Math.min(line.length - 1, i + 1)] as Point;
      const long = Math.hypot(nx - px, ny - py) || 1;
      const share = i / (line.length - 1);
      const width = half * (0.35 + 1.1 * Math.sin(Math.PI * Math.min(1, share * 1.25 + 0.12)) ** 0.8) * (1 - share * 0.55) + (pale ? 0.008 : 0);
      for (const side of [-1, 1]) { position?.push(x - ((ny - py) / long) * width * side, y + ((nx - px) / long) * width * side, z); stroke?.push(share, side, pale); }
      if (i > 0) { const at = first + (i - 1) * 2; index?.push(at, at + 1, at + 2, at + 2, at + 1, at + 3); }
    });
  };
  STROKES.forEach(({ from, long, lean, wide }, i) => {
    const end: Point = [from[0] + long, from[1] + long * lean * 0.62];
    const hand = drawInk([{ points: [from, [from[0] + long * 0.4, from[1] + long * lean * 0.36], end].map(([x, y]) => [x * 100, y * 100] as const) }], { width: 8, nib: "brush", seed: `streak${i}` });
    const way = hand.passes.flatMap((pass) => pass.line).filter((_, at) => at % 3 === 0).map(([x, y]): Point => [(x / 100) * radius, (y / 100) * radius]);
    lay(way, wide * radius, -0.012, 1);
    lay(way, wide * radius, -0.006, 0);
  });
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new BufferAttribute(new Float32Array(position as number[]), 3));
  geometry.setAttribute("stroke", new BufferAttribute(new Float32Array(stroke as number[]), 3));
  geometry.setIndex(index as number[]);
  return geometry;
}

export interface Streaks { readonly geometry: BufferGeometry; readonly material: Material; show(amount: number): void; ink(palette: Palette): void; dispose(): void }

export function speedStrokes(shade: PaperShade | undefined, radius: number): Streaks {
  const geometry = strokes(radius);
  const uniforms = { uInk: { value: new Vector3() }, uPaper: { value: new Vector3() }, uShown: { value: 0 } };
  const material = shade ? new ShaderMaterial({ uniforms: { ...shade.uniforms, ...uniforms }, vertexShader: VERTEX, fragmentShader: `${shade.glsl}\n${FRAGMENT}`, side: DoubleSide }) : new MeshBasicMaterial();
  return {
    geometry, material,
    show(amount) { uniforms.uShown.value = amount; },
    ink(palette) { printColour(palette.ink, uniforms.uInk.value); printColour(palette.cream, uniforms.uPaper.value); },
    dispose() { geometry.dispose(); material.dispose(); },
  };
}
