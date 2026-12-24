import { PATCHES, patchIndex } from "../solid/patches";
import { FOLDS } from "../cloth/folds";
import { LIGHT } from "./light";
import { NAMES, TAILOR } from "./tailor";
import { WRAP } from "./wrap";


/** Height of the folds at a place on the cloth, how the cloth tips there, and the pen strokes in the valleys. */
export const DRAPE = /* glsl */ `
#define FOLDS ${FOLDS}
uniform highp sampler2D uFolds;
uniform vec4 uFoldRows; // jersey first, count, shorts first, count
uniform float uPen;
float folds(vec3 p, vec3 n, ivec2 rows, out vec3 tip, out float ink) {
  float raise = 0.0;
  tip = vec3(0.0);
  ink = 0.0;
  for (int i = rows.x; i < rows.x + rows.y; i++) {
    vec4 A = texelFetch(uFolds, ivec2(0, i), 0);
    vec4 B = texelFetch(uFolds, ivec2(1, i), 0);
    vec4 C = texelFetch(uFolds, ivec2(2, i), 0);
    vec3 ab = B.xyz - A.xyz;
    float t = dot(p - A.xyz, ab) / dot(ab, ab);
    if (t < 0.0 || t > 1.0) continue;
    vec3 q = p - (A.xyz + ab * t + C.xyz * 4.0 * t * (1.0 - t));
    float off = dot(q, n);
    float near = smoothstep(0.11, 0.045, abs(off));
    if (near <= 0.0) continue;
    vec3 side = normalize(cross(n, ab + C.xyz * 4.0 * (1.0 - 2.0 * t)));
    if (dot(side, uSun) > 0.0) side = -side;
    float dusk = clamp(0.5 - dot(side, uSun) * 1.2, 0.45, 1.0);
    float wide = A.w * mix(0.55, 1.25, t);
    float x = dot(q, side) / wide;
    if (abs(x) > 3.2) continue;
    float life = smoothstep(0.0, 0.14, t) * smoothstep(1.0, 0.5, t) * near;
    float ridge = exp(-x * x);
    float valley = exp(-(x - 1.35) * (x - 1.35) * 1.6);
    raise += B.w * life * (ridge - 0.55 * valley);
    float slope = B.w * life * (-2.0 * x * ridge + 0.55 * 3.2 * (x - 1.35) * valley) / wide;
    tip -= side * slope;
    /* A wedge: the pen lands heavily where the cloth is held and is drawn off to a point. */
    float pen = uPen * 1.15 * C.w * smoothstep(0.0, 0.13, t) * pow(1.0 - t, 0.8) * 1.45 * near * dusk;
    float away = abs(x - 1.05) * wide;
    float soft = fwidth(away) + 1e-5;
    ink = max(ink, smoothstep(pen + soft * 0.5, pen - soft * 0.5, away) * step(0.0009, pen));
  }
  return raise;
}
`;
/** The vertex shader has no fwidth, so strokes are only drawn in the fragment shader. */
const DRAPE_VERTEX = DRAPE.replace(/float away[\s\S]*?step\(0\.0009, pen\)\);/, "");

export const CLOTH_WRAP = /* glsl */ `
${WRAP}
${NAMES}
uniform vec3 uSun;
${DRAPE_VERTEX}
uniform vec4 uHem; // wave height, waves, phase, spare
struct Cloth { vec3 at; vec3 normal; vec3 middle; float along; };
Cloth cloth(int patchId, int ring) {
  int base = ring * 4;
  vec4 M = texelFetch(uRails, ivec2(base, patchId), 0);
  vec4 R = texelFetch(uRails, ivec2(base + 1, patchId), 0);
  vec4 F = texelFetch(uRails, ivec2(base + 2, patchId), 0);
  vec4 T = texelFetch(uRails, ivec2(base + 3, patchId), 0);
  bool fenced = T.w > 0.0;
  vec3 ray = normalize(R.xyz * slot.z + F.xyz * slot.w + (fenced ? vec3(0.0) : T.xyz));
  float limit = R.w;
  if (fenced) { float lean = dot(ray, T.xyz); if (lean > 0.02) limit = min(limit, (T.w + 0.022) / lean); }
  vec4 row = uTable[patchId];
  int first = int(row.x), count = int(row.y);
  float r = min(M.w, limit);
  vec3 n;
  for (int i = 0; i < 5; i++) {
    float d = flesh(M.xyz + ray * r, first, count, row.z, n);
    r = clamp(r - d / max(dot(n, ray), 0.4), M.w * 0.15, limit);
  }
  Cloth c;
  c.along = F.w;
  if (patchId != JERSEY) {
    float angle = atan(slot.w, slot.z);
    float grow = smoothstep(0.35, 1.0, F.w);
    r += uHem.x * grow * cos(angle * uHem.y + uHem.z);
  }
  vec3 p = M.xyz + ray * r;
  flesh(p, first, count, row.z, n);
  if (patchId != JERSEY) {
    float angle = atan(slot.w, slot.z);
    float grow = smoothstep(0.35, 1.0, F.w);
    vec3 around = normalize(-R.xyz * slot.w + F.xyz * slot.z);
    n = normalize(n + around * uHem.x * grow * uHem.y * sin(angle * uHem.y + uHem.z) / max(r, 0.02));
  }
  vec3 tip; float ink;
  ivec2 rows = patchId == JERSEY ? ivec2(uFoldRows.xy) : ivec2(uFoldRows.zw);
  p += n * folds(p, n, rows, tip, ink);
  c.at = p; c.normal = n; c.middle = M.xyz;
  return c;
}
`;

export const CLOTH_VERTEX = /* glsl */ `
precision highp float;
${CLOTH_WRAP}
out vec3 vAt;
out vec3 vNormal;
out float vAlong;
out vec2 vTurn;
flat out int vPatch;
void main() {
  int patchId = int(slot.x);
  Cloth c = cloth(patchId, int(slot.y));
  vAt = c.at; vNormal = c.normal; vAlong = c.along; vTurn = slot.zw; vPatch = patchId;
  gl_Position = project(c.at, c.middle);
}`;

export const CLOTH_HULL_VERTEX = /* glsl */ `
precision highp float;
${CLOTH_WRAP}
out vec3 vAt;
out float vAlong;
out vec2 vTurn;
flat out int vPatch;
void main() {
  int patchId = int(slot.x);
  Cloth c = cloth(patchId, int(slot.y));
  vec2 n = c.normal.xy / max(length(c.normal.xy), 1e-4);
  float shade = 0.5 - 0.5 * dot(n, normalize(uSun.xy));
  float pen = uPen * lively(slot, shade);
  vAt = c.at; vAlong = c.along; vTurn = slot.zw; vPatch = patchId;
  vec3 p = c.at;
  p.z = c.middle.z + (p.z - c.middle.z) * 0.3;
  vec4 at = project(p, c.middle);
  at.xy += n * pen * uView.xy;
  gl_Position = at;
}`;

export const CLOTH_HULL_FRAGMENT = /* glsl */ `
precision highp float;
${TAILOR}
in vec3 vAt;
in float vAlong;
in vec2 vTurn;
flat in int vPatch;
layout(location = 0) out vec4 outFlats;
layout(location = 1) out vec4 outInk;
void main() {
  vec3 q;
  if (edgeOf(vAt, vAlong, vTurn, vPatch, q) < 0.0) discard;
  outFlats = vec4(0.09, 0.07, 0.06, 0.0);
  outInk = vec4(1.0, 0.0, vPatch == JERSEY ? 0.2 : 0.4, 1.0);
}`;

export const CLOTH_SHADOW_FRAGMENT = /* glsl */ `
precision highp float;
${TAILOR}
in vec3 vAt;
in float vAlong;
in vec2 vTurn;
flat in int vPatch;
layout(location = 0) out vec4 none;
void main() { vec3 q; if (edgeOf(vAt, vAlong, vTurn, vPatch, q) < 0.0) discard; none = vec4(1.0); }`;

export const CLOTH_FRAGMENT = /* glsl */ `
precision highp float;
${LIGHT}
${DRAPE}
${TAILOR}
uniform vec3 uJersey;
uniform vec3 uTrim;
uniform vec3 uPiping;
uniform vec4 uTrims;      // jersey trim, hem band, side stripe, side panel (metres)
uniform vec4 uBand;       // waistband height, belt, reach of the side panel, spare
uniform vec4 uRimAt;      // direction of the spine and height of the waistband's upper edge along it
uniform sampler2D uCode;
uniform vec4 uCodeAt;     // middle above the chest joint, half width, half height, arch. No width, no letters
uniform vec3 uFill;
uniform vec3 uRim;
in vec3 vAt;
in vec3 vNormal;
in float vAlong;
in vec2 vTurn;
flat in int vPatch;
layout(location = 0) out vec4 outFlats;
layout(location = 1) out vec4 outInk;
float stroke(float away, float pen) { float soft = fwidth(away) + 1e-5; return smoothstep(pen + soft * 0.5, pen - soft * 0.5, abs(away)); }

void main() {
  vec3 q;
  float edge = edgeOf(vAt, vAlong, vTurn, vPatch, q);
  if (edge < 0.0) discard;
  bool jersey = vPatch == JERSEY;
  float across = q.x / max(uCodeAt.y, 1e-3);
  vec2 spot = vec2(across, (q.y - uCodeAt.x - uCodeAt.w * (1.0 - across * across)) / max(uCodeAt.z, 1e-3)) * 0.5 + 0.5;
  float garment = jersey ? 51.0 / 255.0 : 102.0 / 255.0;
  if (!gl_FrontFacing) { outFlats = vec4(0.09, 0.07, 0.06, 0.0); outInk = vec4(0.92, 1.0, garment, 1.0); return; }
  vec3 n = normalize(vNormal);
  vec3 tip; float ink;
  folds(vAt, n, jersey ? ivec2(uFoldRows.xy) : ivec2(uFoldRows.zw), tip, ink);
  n = normalize(n + tip * 1.25);
  float pen = uPen * 0.42;
  vec3 tone = uJersey;
  float line = 0.0;
  if (jersey) {
    float band = uTrims.x;
    /* The side panel starts where the armhole ends. */
    float flank = acos(min(1.0, abs(vTurn.x))) * uBand.z - uTrims.w * smoothstep(uArmhole.y + 0.02, uArmhole.y - 0.13, q.y);
    if (q.y > uArmhole.y + 0.02) flank = 1.0;
    if (uTrims.w > 0.0) {
      tone = mix(tone, uPiping, step(flank, 0.008));
      tone = mix(tone, uTrim, step(flank, 0.0));
      line = max(line, stroke(flank - 0.008, pen * 0.45) * 0.9);
    }
    if (uCodeAt.y > 0.0 && q.z > 0.0) {
      vec2 mark = textureGrad(uCode, clamp(spot, 0.004, 0.996), dFdx(spot), dFdy(spot)).rg;
      vec2 crisp = vec2(clamp(length(fwidth(spot)) * 22.0, 0.05, 0.4));
      mark *= step(abs(spot.x - 0.5), 0.5) * step(abs(spot.y - 0.5), 0.5);
      float rim = smoothstep(0.5 - crisp.y, 0.5 + crisp.y, mark.g);
      tone = mix(tone, uRim, rim);
      tone = mix(tone, uFill, smoothstep(0.5 - crisp.x, 0.5 + crisp.x, mark.r));
      /* Folds run under the letters, or nobody could read them. */
      vec2 away = abs(spot - 0.5);
      ink *= 1.0 - 0.92 * smoothstep(0.47, 0.4, away.x) * smoothstep(0.42, 0.36, away.y);
    }
    tone = mix(tone, uTrim, step(edge, band));
    tone = mix(tone, uPiping, step(edge, band * 0.36));
    line = max(line, stroke(edge - band, pen * 0.6));
    line = max(line, stroke(edge, pen * 1.7));
  } else {
    float outer = vPatch == SHORTS_L ? vTurn.x : -vTurn.x;
    float side = acos(clamp(outer, -1.0, 1.0)) * 0.13;
    tone = mix(tone, uTrim, step(side, uTrims.z));
    line = max(line, stroke(side - uTrims.z, pen * 0.55));
    tone = mix(tone, uPiping, step(edge, uTrims.y));
    line = max(line, stroke(edge - uTrims.y, pen * 0.55));
    line = max(line, stroke(edge, pen * 1.5));
    float top = uRimAt.w - dot(vAt, uRimAt.xyz);
    if (top < uBand.x) {
      tone = uTrim;
      float rib = abs(fract(atan(vTurn.y, vTurn.x) * 14.0) - 0.5);
      line = max(line, (1.0 - uBand.y) * smoothstep(0.1, 0.04, rib) * 0.55 * smoothstep(0.0, 0.3, 1.0 - abs(top / uBand.x * 2.0 - 1.0)));
    }
    line = max(line, stroke(top - uBand.x, pen * 0.9));
  }
  vec3 dark = tones(n, normalize(vNormal), vAt, 0.4, 0.95);
  outFlats = vec4(tone, 0.0);
  outInk = vec4(max(max(ink, line), dark.y), dark.x, garment, 1.0);
}`;
export const PATCH_COUNT = PATCHES.length;
