import { LIGHT } from "./light";

/** Shoes: one mesh per period, bent at the ball of the foot, with the panels, laces and tread drawn by the fragment shader. */
const PLACE = /* glsl */ `
in vec3 position;
in vec3 normal;
in vec3 coat;
in float part;
uniform mat4 uFoot;   // shares of the foot to figure space
uniform mat4 uToe;
uniform float uMirror;
uniform vec4 uView;
uniform float uPunch;
uniform vec4 uAnkle;  // ankle in figure space
uniform float uAbove; // sine of how far from above we look at a shoe on the floor
void place(out vec3 at, out vec3 n) {
  float bend = smoothstep(0.34, 0.48, position.z);
  vec4 p = vec4(position, 1.0);
  at = mix((uFoot * p).xyz, (uToe * p).xyz, bend);
  n = normalize(mix(mat3(uFoot) * normal, mat3(uToe) * normal, bend));
}
#ifdef SHADOW
uniform mat4 uLamp;
#endif
/* A photographer stands: feet are seen a little from above, so the laces show and the toes come towards us. */
vec3 above(vec3 way) { float level = sqrt(1.0 - uAbove * uAbove); return vec3(way.x, way.y * level - way.z * uAbove, way.z * level + way.y * uAbove); }
vec4 project(vec3 p) {
#ifdef SHADOW
  return uLamp * vec4(p, 1.0);
#endif
  p = uAnkle.xyz + above(p - uAnkle.xyz);
  vec2 at = p.xy + (p.xy - uAnkle.xy) * clamp(uAnkle.z * uPunch, -0.25, 0.6);
  return vec4((at - uView.zw) * uView.xy, -p.z * 0.4, 1.0);
}`;

export const SHOE_VERTEX = /* glsl */ `
precision highp float;
${PLACE}
out vec3 vAt;
out vec3 vNormal;
out vec3 vCoat;
out vec3 vLast;
out float vPart;
void main() {
  vec3 n;
  place(vAt, n);
  vNormal = n; vCoat = coat; vPart = part; vLast = position;
  gl_Position = project(vAt);
}`;

export const SHOE_HULL_VERTEX = /* glsl */ `
precision highp float;
${PLACE}
uniform float uPen;
uniform vec3 uSun;
void main() {
  vec3 at, n;
  place(at, n);
  vec2 way = above(n).xy;
  way /= max(length(way), 1e-4);
  float shade = 0.5 - 0.5 * dot(way, normalize(uSun.xy));
  float pen = uPen * mix(0.6, 1.5, smoothstep(0.1, 0.95, shade));
  at.z -= 0.012;
  vec4 p = project(at);
  p.xy += way * pen * uView.xy;
  gl_Position = p;
}`;

export const SHOE_HULL_FRAGMENT = /* glsl */ `
precision highp float;
layout(location = 0) out vec4 outFlats;
layout(location = 1) out vec4 outInk;
void main() { outFlats = vec4(0.09, 0.07, 0.06, 0.0); outInk = vec4(1.0, 0.0, 204.0 / 255.0, 1.0); }`;

export const SHOE_FRAGMENT = /* glsl */ `
precision highp float;
${LIGHT}
uniform float uPen;
uniform float uFootLong;
uniform float uDesign;
uniform vec3 uMain;
uniform vec3 uAccent;
uniform vec3 uSecond;
uniform vec3 uRubber;
uniform vec3 uTread;
uniform vec3 uTongue;
in vec3 vAt;
in vec3 vNormal;
in vec3 vCoat;
in vec3 vLast;
in float vPart;
layout(location = 0) out vec4 outFlats;
layout(location = 1) out vec4 outInk;
const vec3 BLACK = vec3(0.09, 0.07, 0.06);
float pen;
float line(float away) { float w = away * uFootLong; float soft = fwidth(w) + 1e-5; return smoothstep(pen + soft * 0.5, pen - soft * 0.5, abs(w)); }
/** A piece of leather sewn on: its colour where away is under 0, and an ink line round it. */
void patchOn(inout vec3 tone, inout float ink, float away, vec3 colour, float where) {
  tone = mix(tone, colour, step(away, 0.0) * where);
  ink = max(ink, line(away) * where);
}

void main() {
  vec3 n = normalize(vNormal);
  pen = uPen * 0.36;
  float s = vCoat.x, across = abs(vCoat.y), up = vCoat.z;
  vec3 tone = uMain;
  float ink = 0.0;
  if (vPart < 0.5) {
    /* The tread, seen when a foot is in the air. */
    tone = uTread;
    float zig = abs(fract(vLast.x * 9.0) - 0.5) * 0.05;
    ink = max(line(fract((s + zig) * 13.0) / 13.0 - 0.035) * step(0.12, s), line(length(vec2(vLast.x, vLast.z - 0.4)) - 0.06));
  } else if (vPart < 1.5) {
    /* The side of the sole in two layers: a coloured one on the floor, foam above it. */
    float foot = uDesign < 1.5 ? 0.3 : 0.3 + 0.16 * smoothstep(0.55, 0.95, s);
    tone = mix(uRubber, uTread, step(up, foot));
    ink = max(line((up - foot) * 0.1), line((up - 0.97) * 0.1));
    float wedge = 0.0;
    if (uDesign > 1.5 && uDesign < 2.5) wedge = max(s - 0.4, abs(up - 0.62) - 0.14);
    else if (uDesign > 2.5 && uDesign < 3.5) wedge = max(abs(s - 0.2) - 0.13, abs(up - 0.62) - 0.12);
    else if (uDesign > 3.5) wedge = max(s - 0.55, 0.52 + 0.3 * s - up);
    else wedge = 1.0;
    patchOn(tone, ink, wedge * 0.12, uAccent, step(foot, up) * step(up, 0.93));
  } else {
    float stay = 0.42 + 0.1 * smoothstep(0.7, 0.45, s);
    float side = step(stay, across);
    if (uDesign < 0.5) {
      /* Canvas: a rubber toe cap and a strip up the heel. */
      patchOn(tone, ink, 0.8 - s - across * across * 0.05, uRubber, 1.0);
      patchOn(tone, ink, s - 0.1 - up * 0.03, uSecond, step(up, 0.85));
    } else if (uDesign < 1.5) {
      /* Low leather: a guard round the toe, one broad panel over the heel. */
      patchOn(tone, ink, (up - 0.6 * smoothstep(0.5, 0.72, s) + 0.12) * 0.2, uAccent, step(0.5, s));
      patchOn(tone, ink, s - 0.23 + up * 0.1, uAccent, side);
      patchOn(tone, ink, s - 0.1 - up * 0.02, uSecond, 1.0);
    } else if (uDesign < 2.5) {
      /* The 1990s: a wave along the side that climbs over the toes, a block at the heel. */
      patchOn(tone, ink, (up - 0.3 - 0.26 * smoothstep(0.3, 0.75, s) - 0.09 * sin(s * 13.0)) * 0.2, uAccent, step(stay * 0.9, across) + step(0.76, s));
      patchOn(tone, ink, s - 0.13 - up * 0.07, uSecond, 1.0);
    } else if (uDesign < 3.5) {
      /* After 2000: a toe of rubber, a strap over the instep, a shell round the heel. */
      patchOn(tone, ink, 0.83 - s - across * 0.1, uAccent, 1.0);
      patchOn(tone, ink, max(s - 0.3, (up - 0.55 + 0.5 * smoothstep(0.08, 0.3, s)) * 0.2), uAccent, 1.0);
      patchOn(tone, ink, abs(s - 0.42 + up * 0.09) - 0.04, uSecond, side);
    } else {
      /* Knit: one sweep from the heel to the toes and small holes in front. */
      patchOn(tone, ink, (up - 0.2 - 0.6 * smoothstep(0.62, 0.05, s)) * 0.2, uAccent, step(s, 0.66));
      patchOn(tone, ink, s - 0.1 - up * 0.05, uSecond, 1.0);
      vec2 hole = fract(vec2(s * 34.0, across * 7.0 + floor(s * 34.0) * 0.5)) - 0.5;
      ink = max(ink, smoothstep(0.26, 0.2, length(hole)) * step(0.72, s) * step(s, 0.88) * step(across, 0.75) * 0.8);
    }
    /* Laces: white cords across the tongue, from the eyelets of one side to the other. */
    float laced = smoothstep(0.355, 0.36, s) * smoothstep(0.765, 0.76, s) * (1.0 - side);
    float rungs = (s - 0.012 * across - 0.36) / 0.062;
    float rung = abs(fract(rungs) - 0.5);
    if (laced > 0.5) {
      tone = mix(uTongue, uRubber, smoothstep(0.31, 0.28, rung) * step(0.4, s));
      ink = line((rung - 0.31) * 0.062) * step(0.4, s);
    }
    float open = step(0.355, s) * step(s, 0.765);
    ink = max(ink, max(line((across - stay) * 0.13) * open, line(s - 0.765) * (1.0 - side)));
    ink = max(ink, smoothstep(0.013, 0.01, length(vec2((across - stay - 0.1) * 0.13, (fract(rungs) - 0.5) * 0.062))) * step(0.4, s) * step(s, 0.76));
    /* The padded collar and the dark of the opening. */
    if (s < 0.38) { patchOn(tone, ink, (0.84 - up) * 0.2, uSecond, 1.0); if (up > 0.965) tone = BLACK; }
    ink = max(ink, smoothstep(0.03, 0.02, up));
  }
  vec3 dark = tones(n, n, vAt, 0.36, vPart < 1.5 ? 0.6 : 0.85);
  outFlats = vec4(tone, 0.0);
  outInk = vec4(max(ink, smoothstep(-0.72, -0.8, dot(n, uSun)) * step(0.5, vPart)), dark.x, 204.0 / 255.0, 1.0);
}`;
