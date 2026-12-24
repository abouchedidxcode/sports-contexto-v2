import { Matrix3, MeshBasicMaterial, ShaderMaterial, Vector3, type Material } from "three";
import type { Palette } from "../contract/palettes";
import type { PaperShade } from "../contract/paper";
import { pitchFor } from "../hoop/press/pitch";
import { printColour } from "../paper/press/material";

const VERTEX = /* glsl */ `
varying vec2 vAt;
void main() { vAt = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`;

/**
 * The picture of a ball, printed again for every turn. Every point of the flat picture is looked up on a round ball that was turned, so the seams are where
 * they belong, but they are drawn as lines of a pen: as wide at the rim of the ball as in its middle.
 */
const FRAGMENT = /* glsl */ `
uniform mat3 uTurn;
uniform float uRadius;
uniform vec3 uPaper;
uniform vec3 uInk;
uniform vec3 uSpot;
uniform vec2 uPlace;
uniform float uPitch;
varying vec2 vAt;
/* How dark a pen line is here. value is 0 on the seam, swell makes it thicker and thinner along its way. */
float seam(float value, float swell, float pixel) {
  float slope = max(length(vec2(dFdx(value), dFdy(value))), 0.00001);
  float away = abs(value) / slope * pixel;
  float half_ = uRadius * 0.034 * (0.98 + 0.26 * swell);
  return clamp((half_ - away) / pixel + 0.5, 0.0, 1.0);
}
void main() {
  pkTouch(vAt + uPlace);
  float pixel = max(length(vec2(dFdx(vAt.x), dFdy(vAt.x))), 0.00001);
  float far = length(vAt);
  float rough = pkGrain.x * 0.0022;
  vec2 q = vAt / uRadius;
  float deep = sqrt(max(1.0 - dot(q, q), 0.0));
  vec3 p = uTurn * vec3(q, deep);
  vec3 colour = pkPaper(uPaper, 0.2);
  /* The colour plate sits to the lower right of the black one. */
  vec2 slipped = vAt - vec2(0.074, -0.080) * uRadius;
  float filled = clamp((uRadius * 0.972 - length(slipped) + rough) / pixel + 0.5, 0.0, 1.0);
  colour = pkInk(colour, uSpot, filled);
  vec2 s = slipped / uRadius;
  float shade = smoothstep(0.26, 0.98, length(s - vec2(-0.30, 0.40)) - 0.42) * 0.66;
  colour = pkScreen(colour, uSpot * vec3(0.42, 0.22, 0.2) + uInk * 0.25, shade * filled, vAt + uPlace, uPitch);
  float line = seam(p.x, sin(p.y * 2.3 + 0.7), pixel);
  line = max(line, seam(p.y, sin(p.x * 2.6 - 0.4), pixel));
  line = max(line, seam(length(vec2(p.z / 0.80, p.y / 0.63)) - 1.0, sin(p.y * 3.1 + p.x), pixel));
  line *= clamp((uRadius - far) / pixel + 0.5, 0.0, 1.0);
  /* The outline is one brush stroke around it, thicker at the lower right. */
  float bold = uRadius * (0.045 + 0.006 * dot(q, vec2(0.6, -0.8)));
  line = max(line, clamp((bold - abs(far - uRadius * 0.985) + rough) / pixel + 0.5, 0.0, 1.0));
  colour = mix(colour, uInk, line * (1.0 - 0.22 * smoothstep(0.3, 0.95, pkGrain.x)));
  pkFinish(colour, 1.0);
}`;

/** The dots on the ball are finer than on the board, it is so much smaller. */
const DOTS = 0.84;

export interface BallPrint { readonly material: Material; readonly turn: Matrix3; ink(palette: Palette): void; size(width: number, height: number): void; dispose(): void }

export function ballPrint(shade: PaperShade | undefined, radius: number): BallPrint {
  const turn = new Matrix3();
  if (!shade) { const plain = new MeshBasicMaterial(); return { material: plain, turn, ink: () => undefined, size: () => undefined, dispose: () => plain.dispose() }; }
  const colours = { uPaper: { value: new Vector3() }, uInk: { value: new Vector3() }, uSpot: { value: new Vector3() } };
  const pitch = { value: DOTS * pitchFor(780, 1688) };
  const material = new ShaderMaterial({ uniforms: { ...shade.uniforms, ...colours, uPitch: pitch, uTurn: { value: turn }, uRadius: { value: radius }, uPlace: { value: [5.3, 1.7] } }, vertexShader: VERTEX, fragmentShader: `${shade.glsl}\n${FRAGMENT}` });
  return {
    material, turn,
    ink(palette) {
      printColour(palette.cream, colours.uPaper.value);
      printColour(palette.ink, colours.uInk.value);
      printColour(ORANGE, colours.uSpot.value);
    },
    size(width, height) { pitch.value = DOTS * pitchFor(width, height); },
    dispose: () => material.dispose(),
  };
}
/** A basketball is orange on every page, whatever the colours of the round. */
export const ORANGE = "#ee6420";
