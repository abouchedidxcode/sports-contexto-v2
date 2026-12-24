import { DoubleSide, MeshBasicMaterial, ShaderMaterial, Vector2, Vector3, type Material, type Texture } from "three";
import type { PaperShade } from "../../contract/paper";
import { printColour } from "../../paper/press/material";
import { pitchFor } from "./pitch";
import { SHEET } from "./plates";

const VERTEX = /* glsl */ `
attribute float screen;
varying float vScreen;
varying vec2 vUv;
varying vec2 vAt;
varying vec3 vWorld;
varying vec3 vNormalW;
void main() {
  vUv = uv;
  vScreen = screen;
  vAt = position.xy;
  vec4 world = modelMatrix * vec4(position, 1.0);
  vWorld = world.xyz;
  vNormalW = normalize(mat3(modelMatrix) * normal);
  gl_Position = projectionMatrix * viewMatrix * world;
}`;

const FRAGMENT = /* glsl */ `
uniform sampler2D uFine;
uniform sampler2D uTone;
uniform vec2 uSheet;
uniform vec2 uPlace;
uniform vec3 uPaper;
uniform vec3 uInk;
uniform vec3 uSpot1;
uniform vec3 uSpot2;
uniform vec3 uDot;
uniform vec3 uShine;
uniform float uPitch;
uniform float uSlack;
varying float vScreen;
varying vec2 vUv;
varying vec2 vAt;
varying vec3 vWorld;
varying vec3 vNormalW;
void main() {
  vec2 at = vAt + uPlace;
  pkTouch(at);
  vec2 texel = vUv * uSheet;
  float span = max(length(dFdx(texel)), length(dFdy(texel)));
  /* Close up the edges of a plate would go soft: pull them tight again. The grain of the paper makes them rough, as ink on cheap stock is. */
  float soft = clamp(span * 0.9, 0.42, 1.0);
  vec3 raw = texture2D(uFine, vUv, -0.75).rgb;
  vec3 plate = clamp((raw - 0.5 + pkGrain.x * vec3(0.17, 0.07, 0.07)) / soft + 0.5, 0.0, 1.0);
  vec4 tone = texture2D(uTone, vUv);
  vec3 colour = pkPaper(uPaper, 0.35);
  colour = pkInk(colour, uSpot1, plate.g);
  colour = pkInk(colour, uSpot2, plate.b);
  colour = mix(colour, uShine, tone.g * (0.86 + pkGrain.x * 0.14));
  float printed = max(plate.g, plate.b);
  vec2 dark = pkCast(vWorld, uSlack);
  float shadow = dark.x * 0.92;
  vec3 deep = colour * 0.24 + vec3(0.022, 0.014, 0.012);
  vec3 dotInk = mix(uDot, deep, printed);
  float cover = tone.r;
  float total = 1.0 - (1.0 - cover) * (1.0 - shadow * 0.72);
  colour = pkScreen(colour * (1.0 - 0.13 * shadow), mix(deep, dotInk, clamp(cover / max(total, 0.001), 0.0, 1.0)), total, at, uPitch * vScreen);
  /* Half strength is a scratch: brown instead of black. */
  vec3 ink = mix(mix(uInk, uDot, 0.55), uInk, smoothstep(0.55, 0.8, raw.r));
  colour = mix(colour, ink, plate.r * (1.0 - 0.24 * smoothstep(0.25, 0.95, pkGrain.x)));
  vec3 n = normalize(vNormalW) * (gl_FrontFacing ? 1.0 : -1.0);
  colour *= mix(0.42, 1.0, pkFacing(n)) * (1.0 + (dot(n, pkToLight) - 0.43) * 0.05);
  pkFinish(colour, 1.0);
}`;

/** The inks a part is printed with. */
export interface Inks { paper: string; ink: string; spot1: string; spot2: string; /** Dots on bare paper. */ dot: string; /** Light on glass. */ shine: string }

export interface PressLook {
  /** The dots never come closer than this. Something with much shade needs dots that are easy to tell apart. */
  least: number;
  /** Where on the big sheet of paper this was cut. */
  place: readonly [number, number];
  /** Catches the shadows of what stands in front of it. */
  shaded: boolean;
}

export interface PressMaterial {
  readonly material: Material;
  ink(inks: Inks): void;
  /** The picture in pixels, right before it is drawn. */
  size(width: number, height: number): void;
  dispose(): void;
}

/** Prints the separations of a sheet on paper. Without the kit's shader (a test) it is a plain stand-in. */
export function pressMaterial(shade: PaperShade | undefined, plates: { fine: Texture; tone: Texture }, look: PressLook): PressMaterial {
  if (!shade) { const plain = new MeshBasicMaterial(); return { material: plain, ink: () => undefined, size: () => undefined, dispose: () => plain.dispose() }; }
  const colours = { uPaper: { value: new Vector3() }, uInk: { value: new Vector3() }, uSpot1: { value: new Vector3() }, uSpot2: { value: new Vector3() }, uDot: { value: new Vector3() }, uShine: { value: new Vector3() } };
  const pitch = { value: Math.max(look.least, pitchFor(780, 1688)) };
  const material = new ShaderMaterial({
    uniforms: { ...shade.uniforms, ...colours, uFine: { value: plates.fine }, uTone: { value: plates.tone }, uSheet: { value: new Vector2(SHEET.width, SHEET.height) }, uPlace: { value: new Vector2(...look.place) }, uPitch: pitch, uSlack: { value: look.shaded ? 0.075 : 1000 } },
    vertexShader: VERTEX, fragmentShader: `${shade.glsl}\n${FRAGMENT}`, side: DoubleSide,
  });
  return {
    material,
    ink(inks) {
      printColour(inks.paper, colours.uPaper.value);
      printColour(inks.ink, colours.uInk.value);
      printColour(inks.spot1, colours.uSpot1.value);
      printColour(inks.spot2, colours.uSpot2.value);
      printColour(inks.dot, colours.uDot.value);
      printColour(inks.shine, colours.uShine.value);
    },
    size(width, height) { pitch.value = Math.max(look.least, pitchFor(width, height)); },
    dispose: () => material.dispose(),
  };
}
