import { LIGHT } from "./light";

/** The ball: a round solid with seams that go with its turn, drawn by the same pen and under the same lamp as the hands around it. */
const PLACE = /* glsl */ `
in vec3 position;
uniform vec4 uBall; // middle and radius
uniform vec4 uView;
#ifdef SHADOW
uniform mat4 uLamp;
#endif
vec4 project(vec3 at) {
#ifdef SHADOW
  return uLamp * vec4(at, 1.0);
#else
  return vec4((at.xy - uView.zw) * uView.xy, -at.z * 0.4, 1.0);
#endif
}`;

export const BALL_VERTEX = /* glsl */ `
precision highp float;
${PLACE}
out vec3 vAt;
void main() { vAt = uBall.xyz + position * uBall.w; gl_Position = project(vAt); }`;

export const BALL_HULL_VERTEX = /* glsl */ `
precision highp float;
${PLACE}
uniform float uPen;
uniform vec3 uSun;
void main() {
  vec2 way = position.xy / max(length(position.xy), 1e-4);
  float shade = 0.5 - 0.5 * dot(way, normalize(uSun.xy));
  vec4 at = project(uBall.xyz + position * uBall.w * vec3(1.0, 1.0, 0.15));
  at.xy += way * uPen * mix(0.7, 1.5, smoothstep(0.08, 0.95, shade)) * uView.xy;
  gl_Position = at;
}`;

export const BALL_HULL_FRAGMENT = /* glsl */ `
precision highp float;
layout(location = 0) out vec4 outFlats;
layout(location = 1) out vec4 outInk;
void main() { outFlats = vec4(0.09, 0.07, 0.06, 0.0); outInk = vec4(1.0, 0.0, 1.0, 1.0); }`;

export const BALL_FRAGMENT = /* glsl */ `
precision highp float;
${LIGHT}
uniform vec4 uBall;
uniform mat3 uTurned; // figure space to the ball's own
uniform vec3 uLeather;
uniform float uPen;
in vec3 vAt;
layout(location = 0) out vec4 outFlats;
layout(location = 1) out vec4 outInk;
/** A seam is a line of the pen: as wide at the rim of the ball as in its middle. */
float seam(float away, float swell) {
  float pixel = max(length(vec2(dFdx(vAt.x), dFdy(vAt.y))) * 0.7071, 1e-6);
  float slope = max(length(vec2(dFdx(away), dFdy(away))), 1e-6);
  float line = uPen * (0.55 + 0.14 * sin(swell));
  return clamp((line - abs(away) / slope * pixel) / pixel + 0.5, 0.0, 1.0);
}
void main() {
  vec3 n = normalize(vAt - uBall.xyz);
  vec3 q = uTurned * n;
  float ink = max(seam(q.x, q.y * 2.3 + 0.7), seam(q.y, q.x * 2.6 - 0.4));
  ink = max(ink, seam(length(vec2(abs(q.x) - 1.12, q.z)) - 0.72, q.y * 3.1));
  vec3 dark = tones(n, n, vAt, 0.42, 0.9);
  outFlats = vec4(uLeather, 0.0);
  outInk = vec4(max(ink, dark.y), dark.x, 1.0, 1.0);
}`;
