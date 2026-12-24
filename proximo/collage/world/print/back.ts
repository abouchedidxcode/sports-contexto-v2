import type { Palette } from "../../contract";
import { Vector3, type IUniform } from "three";
import { HEM, PAGE_LENGTH, SPINE_Z } from "../layout";
import { blend, rgb } from "./colour";

/**
 * The back of a page: torn strips in the colours of what comes next, laid over each other like the bands of a court, and under them all the
 * cream of the paper. Needs `RIPPED`. Below the hem the black sheet of the next wall takes over and this gives alpha 0. A hem of 0: no wall there.
 */
export const PAGE_BACK = /* glsl */ `
uniform vec3 uBack[4]; // paper, first strip, second strip, third strip
uniform float uHem;    // where the black sheet begins
vec3 strip(vec3 under, vec3 ink, float far, vec2 at, float width) {
  if (far < -0.75) return under;
  under *= 1.0 - 0.46 * smoothstep(-0.5, 0.05, far);
  if (far < -0.16) return under;
  vec4 paper = ripped(ink, far, at, width, 1.0);
  return mix(under, paper.rgb, paper.a);
}
vec4 pageBack(vec2 at, float along, float down, float row, float hem) {
  vec3 tone = pkPaper(uBack[0], 1.0);
  float dots = smoothstep(${(PAGE_LENGTH - 1).toFixed(2)}, ${(PAGE_LENGTH - 6).toFixed(2)}, down);
  tone = pkScreen(tone, uBack[2], dots * 0.62, at, 0.30);
  tone = strip(tone, pkInk(tone, uBack[1], 1.0), ${(PAGE_LENGTH - 2.7).toFixed(2)} + along * 0.045 + wander(along, row + 1.0) - down, at, 0.24);
  tone = strip(tone, pkInk(tone, uBack[2], 1.0), ${(PAGE_LENGTH - 5.4).toFixed(2)} - along * 0.06 + wander(along, row + 2.0) - down, at, 0.20);
  tone = strip(tone, pkInk(tone, uBack[3], 1.0), ${(PAGE_LENGTH - 7.3).toFixed(2)} + along * 0.035 + wander(along, row + 3.0) - down, at, 0.26);
  if (hem <= 0.0) return vec4(tone, 1.0);
  float black = hem - along * 0.04 + wander(along, row + 4.0) - down;
  tone = strip(tone, pkBlack(1.0), black, at, 0.17);
  return vec4(tone, step(black, 0.42));
}
const float SPINE = ${SPINE_Z.toFixed(3)};
/* Which way paper really faces where a fold is too sharp for the rows of corners. Always toward the viewer. */
vec3 faceAt(vec3 world) { return normalize(cross(dFdx(world), dFdy(world))); }
/* A flap is printed across, from its fold to its free end. */
vec4 flapBack(vec2 at, float past, float row) { return pageBack(at, at.y - 4.0, ${(PAGE_LENGTH - 9.8).toFixed(2)} + past, row, 0.0); }`;

export interface BackUniforms { readonly [name: string]: IUniform; uBack: IUniform<Vector3[]>; uHem: IUniform<number> }
export const backUniforms = (): BackUniforms => ({ uBack: { value: Array.from({ length: 4 }, () => new Vector3(1, 1, 1)) }, uHem: { value: HEM } });

/** Print the back in the colours of the spread it announces. */
export function dressBack(uniforms: BackUniforms, palette: Palette): void {
  const inks = [palette.cream, palette.spot1, palette.spot2, blend(palette.spot1, palette.spot2, 0.12)];
  uniforms.uBack.value.forEach((ink, i) => ink.set(...rgb(inks[i] ?? palette.cream)));
}
