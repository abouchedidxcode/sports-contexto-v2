import { PATCHES } from "../solid/patches";
import { FLESH } from "./flesh";

/** Shared by every pass: find the skin along a ray that starts inside the solid. */
export const WRAP = /* glsl */ `
${FLESH}
#define PATCHES ${PATCHES.length}
uniform highp sampler2D uRails;
uniform vec4 uTable[PATCHES];
uniform vec4 uView; // scale x, scale y, middle x, middle y
uniform float uPunch;
#ifdef SHADOW
uniform mat4 uLamp;
#endif

in vec4 slot; // sheet, ring, cos, sin

/** Width of the contour: heavy away from the lamp, thin and here and there almost lifted off the paper on the lit side. It is tied to the place on the body, so it does not crawl. */
float lively(vec4 place, float shade) {
  float wave = sin(place.y * 0.83 + place.x * 2.4 + place.z * 1.7) * sin(place.y * 0.31 + place.w * 2.1 + place.x * 1.1);
  float pen = mix(0.58, 1.56, smoothstep(0.08, 0.95, shade)) * (1.0 + 0.24 * wave);
  return pen * mix(1.0, 0.45, smoothstep(0.42, 0.8, wave) * smoothstep(0.35, 0.05, shade));
}

/** Flat projection. What comes towards the viewer is drawn a little fuller around its bone, the way a lens would. */
vec4 project(vec3 p, vec3 middle) {
#ifdef SHADOW
  return uLamp * vec4(p, 1.0);
#else
  vec2 at = p.xy + (p.xy - middle.xy) * clamp(middle.z * uPunch, -0.25, 0.6);
  return vec4((at - uView.zw) * uView.xy, -p.z * 0.4, 1.0);
#endif
}
`;
