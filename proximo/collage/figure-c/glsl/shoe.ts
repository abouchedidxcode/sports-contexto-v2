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
void place(out vec3 at, out vec3 n) {
  float bend = smoothstep(0.34, 0.48, position.z);
  vec4 p = vec4(position, 1.0);
  at = mix((uFoot * p).xyz, (uToe * p).xyz, bend);
  n = normalize(mix(mat3(uFoot) * normal, mat3(uToe) * normal, bend));
}
#ifdef SHADOW
uniform mat4 uLamp;
#endif
vec4 project(vec3 p) {
#ifdef SHADOW
  return uLamp * vec4(p, 1.0);
#endif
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
  vec2 way = n.xy / max(length(n.xy), 1e-4);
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
uniform vec3 uRubber;
uniform vec3 uTread;
in vec3 vAt;
in vec3 vNormal;
in vec3 vCoat;
in vec3 vLast;
in float vPart;
layout(location = 0) out vec4 outFlats;
layout(location = 1) out vec4 outInk;
float pen;
float line(float away) { float w = away * uFootLong; float soft = fwidth(w) + 1e-5; return smoothstep(pen + soft * 0.5, pen - soft * 0.5, abs(w)); }
float bump(float at, float low, float high, float soft) { return smoothstep(low, low + soft, at) * smoothstep(high, high - soft, at); }

void main() {
  vec3 n = normalize(vNormal);
  pen = uPen * 0.4;
  float s = vCoat.x, side = vCoat.y, up = vCoat.z;
  float z = vLast.z, y = vLast.y;
  vec3 tone = uMain;
  float ink = 0.0;
  if (vPart < 0.5) {
    tone = uTread;
    float zig = abs(fract(vLast.x * 9.0) - 0.5) * 0.05;
    ink = max(line(fract((s + zig) * 13.0) / 13.0 - 0.035) * step(0.12, s), line(length(vec2(vLast.x * 1.0, z - 0.4)) - 0.06));
  } else if (vPart < 1.5) {
    tone = uRubber;
    if (uDesign < 0.5) ink = line(up - 0.55);
    else if (uDesign < 1.5) ink = line(up - 0.3) * 0.8;
    else if (uDesign < 2.5) { float wave = 0.4 + 0.25 * sin(s * 9.0); ink = line((up - wave) * 0.1); tone = mix(tone, uAccent, step(up, wave) * step(s, 0.34)); }
    else if (uDesign < 3.5) { ink = line((up - 0.5) * 0.1) * step(s, 0.7); tone = mix(tone, uMain, step(0.5, up) * step(s, 0.7)); }
    else { float wave = 0.25 + 0.6 * smoothstep(0.7, 0.0, s); ink = line((up - wave) * 0.1); tone = mix(tone, uAccent, step(wave, up) * step(s, 0.6)); }
  } else {
    /* Lacing runs up the instep between the eyestays. */
    float stay = 0.42 + 0.1 * smoothstep(0.7, 0.45, s);
    float across = abs(side);
    float laced = step(across, stay) * bump(s, 0.4, 0.74, 0.004);
    float tongue = step(across, stay) * step(0.36, s) * step(s, 0.76);
    ink = max(ink, line((across - stay) * 0.12) * step(0.34, s) * step(s, 0.76));
    ink = max(ink, line(s - 0.75) * step(across, stay));
    float rungs = (s + across * 0.02 - 0.4) / 0.052;
    float rung = abs(fract(rungs) - 0.5);
    if (tongue > 0.5) tone = mix(uMain, uAccent, 0.0);
    if (laced > 0.5) {
      float lace = smoothstep(0.3, 0.27, rung);
      tone = mix(tone * 0.82, uRubber, lace);
      ink = max(ink, line((rung - 0.3) * 0.052) * 0.95);
    }
    /* Eyelets. */
    ink = max(ink, smoothstep(0.012, 0.009, length(vec2((across - stay - 0.09) * 0.12, (fract(rungs) - 0.5) * 0.052))) * bump(s, 0.4, 0.74, 0.004));
    /* Collar. */
    float rim = (1.0 - up);
    if (s < 0.38) { ink = max(ink, line((rim - 0.12) * 0.2)); if (rim < 0.12) tone = uAccent; if (rim < 0.03) { tone = vec3(0.09, 0.07, 0.06); } }
    if (uDesign < 0.5) {
      float cap = smoothstep(0.0, 1.0, 0.0);
      float toe = s - 0.8 + across * across * 0.05 + cap;
      if (toe > 0.0) tone = uRubber;
      ink = max(ink, line(toe));
      ink = max(ink, line(s - 0.2 - up * 0.05) * step(up, 0.85));
    } else if (uDesign < 1.5) {
      float toe = s - 0.78 + across * 0.06;
      ink = max(ink, line(toe));
      float wedge = abs(s - 0.42 + up * 0.22) - 0.05 * (1.0 - up * 0.4);
      if (wedge < 0.0 && across > stay) tone = uAccent;
      ink = max(ink, line(wedge) * step(stay, across));
      float heel = s - 0.13 - up * 0.04;
      if (heel < 0.0) tone = uAccent;
      ink = max(ink, line(heel));
    } else if (uDesign < 2.5) {
      float swing = 0.2 + 0.34 * smoothstep(0.1, 0.62, s) + 0.1 * sin(s * 12.0);
      if (up < swing && across > stay * 0.9) tone = uAccent;
      ink = max(ink, line((up - swing) * 0.22) * step(stay * 0.9, across));
      float toe = s - 0.8 + across * across * 0.1;
      ink = max(ink, line(toe));
      if (toe > 0.0) tone = uAccent;
      float heel = s - 0.1 - up * 0.06;
      ink = max(ink, line(heel));
    } else if (uDesign < 3.5) {
      float strap = abs(s - 0.5 + (1.0 - up) * 0.06) - 0.045;
      if (strap < 0.0) tone = uAccent;
      ink = max(ink, line(strap));
      float toe = s - 0.8 + across * 0.08;
      if (toe > 0.0) tone = uAccent;
      ink = max(ink, line(toe));
      float guard = up - 0.45 + 0.4 * smoothstep(0.05, 0.3, s);
      if (guard < 0.0 && s < 0.3) tone = uAccent;
      ink = max(ink, line(guard * 0.2) * step(s, 0.3));
    } else {
      float sweep = up - 0.16 - 0.55 * smoothstep(0.62, 0.05, s);
      if (sweep < 0.0 && s < 0.62) tone = uAccent;
      ink = max(ink, line(sweep * 0.18) * step(s, 0.64));
      float toe = s - 0.84 + across * across * 0.06;
      ink = max(ink, line(toe) * 0.8);
    }
    /* Seam between upper and sole. */
    ink = max(ink, smoothstep(0.03, 0.02, up));
  }
  vec3 dark = tones(n, n, vAt, 0.4, vPart < 1.5 ? 0.6 : 0.85);
  outFlats = vec4(tone, 0.0);
  outInk = vec4(max(ink, smoothstep(-0.72, -0.8, dot(n, uSun)) * step(0.5, vPart)), dark.x, 204.0 / 255.0, 1.0);
}`;
