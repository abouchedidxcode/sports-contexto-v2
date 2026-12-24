import { FLESH } from "./flesh";
import { LIGHT } from "./light";
import { PATCHES, patchIndex } from "../solid/patches";
import { COVERED } from "./tailor";
import { WRAP } from "./wrap";

/** Legs end where the shoe closes around them. A plane for each shoe, `w` is its height along the foot's own up. */
const CUFFS = /* glsl */ `
uniform vec4 uCuffs[2];
bool shod(vec3 at, float along, int patchId) {
  int leg = patchId - ${patchIndex("legL")};
  return leg >= 0 && leg < 2 && along > 1.6 && dot(at, uCuffs[leg].xyz) < uCuffs[leg].w;
}`;

/** Socks, bands, sleeves and pads are thicker skin of another colour: from, to, thickness, kind. Three for each limb. */
const COVERS = /* glsl */ `
uniform vec4 uCovers[12];
vec4 coverAt(int patchId, float along) {
  int limb = patchId - ${patchIndex("armL")};
  if (limb < 0 || limb > 3) return vec4(0.0);
  for (int i = 0; i < 3; i++) { vec4 c = uCovers[limb * 3 + i]; if (c.w > 0.5 && along > c.x && along < c.y) return c; }
  return vec4(0.0);
}
/** Its garment number: skin, socks, or bands for everything else that is worn on a limb. */
float garmentOf(vec4 cover) { return cover.w < 0.5 ? 0.0 : cover.w < 1.5 ? 0.6 : 1.0; }`;

const SKIN_WRAP = /* glsl */ `
${WRAP}
${COVERS}
struct Skin { vec3 at; vec3 normal; vec3 middle; float along; float towards; };
Skin wrap(int patchId, int ring) {
  int base = ring * 4;
  vec4 M = texelFetch(uRails, ivec2(base, patchId), 0);
  vec4 R = texelFetch(uRails, ivec2(base + 1, patchId), 0);
  vec4 F = texelFetch(uRails, ivec2(base + 2, patchId), 0);
  vec4 T = texelFetch(uRails, ivec2(base + 3, patchId), 0);
  vec3 ray = normalize(R.xyz * slot.z + F.xyz * slot.w + T.xyz);
  vec4 row = uTable[patchId];
  int first = int(row.x), count = int(row.y);
  float r = M.w;
  vec3 n;
  for (int i = 0; i < 5; i++) {
    float d = flesh(M.xyz + ray * r, first, count, row.z, n);
    r = clamp(r - d / max(dot(n, ray), 0.4), M.w * 0.15, R.w);
  }
  Skin skin;
  skin.at = M.xyz + ray * r;
  flesh(skin.at, first, count, row.z, n);
  skin.normal = n;
  skin.at += n * coverAt(patchId, F.w).z;
  skin.middle = M.xyz;
  skin.along = F.w;
  skin.towards = abs(normalize(cross(R.xyz, F.xyz)).z);
  return skin;
}
`;

export const SKIN_VERTEX = /* glsl */ `
precision highp float;
${SKIN_WRAP}
out vec3 vAt;
out vec3 vNormal;
out float vAlong;
out vec2 vTurn;
out float vTowards; // 1 where the limb points at the viewer
flat out int vPatch;
void main() {
  int patchId = int(slot.x);
  Skin skin = wrap(patchId, int(slot.y));
  vAt = skin.at;
  vTowards = skin.towards;
  vNormal = skin.normal;
  vAlong = skin.along;
  vTurn = slot.zw;
  vPatch = patchId;
  gl_Position = project(skin.at, skin.middle);
}`;

export const HULL_VERTEX = /* glsl */ `
precision highp float;
#define PALM ${patchIndex("palmL")}
#define THUMB ${patchIndex("thumbL")}
${SKIN_WRAP}
uniform float uPen; // metres
uniform vec3 uSun;
out vec3 vAt;
out float vAlong;
flat out int vPatch;
void main() {
  int patchId = int(slot.x);
  Skin skin = wrap(patchId, int(slot.y));
  vAt = skin.at; vAlong = skin.along; vPatch = patchId;
  vec2 n = skin.normal.xy;
  n /= max(length(n), 1e-4);
  float shade = 0.5 - 0.5 * dot(n, normalize(uSun.xy));
  float pen = uPen * lively(slot, shade) * (patchId >= THUMB ? 0.66 : patchId >= PALM ? 0.8 : 1.0);
  vec3 p = skin.at;
  p.z = skin.middle.z + (p.z - skin.middle.z) * 0.15;
  vec4 at = project(p, skin.middle);
  at.xy += n * pen * uView.xy;
  gl_Position = at;
}`;

export const HULL_FRAGMENT = /* glsl */ `
precision highp float;
${COVERS}
${COVERED}
${CUFFS}
in vec3 vAt;
in float vAlong;
flat in int vPatch;
layout(location = 0) out vec4 outFlats;
layout(location = 1) out vec4 outInk;
void main() {
  if (covered(vAt, vAlong, vPatch) || shod(vAt, vAlong, vPatch)) discard;
  outFlats = vec4(0.09, 0.07, 0.06, 1.0); outInk = vec4(1.0, 0.0, garmentOf(coverAt(vPatch, vAlong)), 1.0);
}`;

export const SHADOW_FRAGMENT = /* glsl */ `
precision mediump float;
layout(location = 0) out vec4 none;
void main() { none = vec4(1.0); }`;

export const SKIN_FRAGMENT = /* glsl */ `
precision highp float;
${FLESH}
${LIGHT}
${COVERS}
${COVERED}
${CUFFS}
uniform vec4 uTable[${PATCHES.length}];
uniform vec3 uSkin;
uniform vec3 uTrim;
uniform vec3 uJersey;
uniform vec3 uCloth;     // socks and tape: bright paper
uniform float uStripes;
uniform vec2 uLimbs;     // arm bone, leg bone in metres
uniform float uPen;
uniform float uLit;      // how strong the light on skin is
uniform float uDefined;  // how sharply muscles are cut, 0.8 soft to 2 lean
in vec3 vAt;
in vec3 vNormal;
in float vAlong;
in vec2 vTurn;
in float vTowards;
flat in int vPatch;
layout(location = 0) out vec4 outFlats;
layout(location = 1) out vec4 outInk;
float stroke(float away, float pen) { float soft = fwidth(away) + 1e-5; return smoothstep(pen + soft * 0.5, pen - soft * 0.5, abs(away)); }

void main() {
  if (covered(vAt, vAlong, vPatch) || shod(vAt, vAlong, vPatch)) discard;
  vec4 row = uTable[vPatch];
  int first = int(row.x), count = int(row.y);
  vec3 n = vec3(0.0), g;
  vec2 mark;
  float d1 = 9.0, d2 = 9.0;
  vec3 g1 = vec3(0.0), g2 = vec3(0.0);
  vec2 m1 = vec2(0.0), m2 = vec2(0.0);
  vec4 cover = coverAt(vPatch, vAlong);
  vec3 at = vAt - normalize(vNormal) * cover.z;
  float sharp = row.z * uDefined;
  for (int i = first; i < first + count; i++) {
    float d = spindle(at, i, g, mark);
    n += g * exp(-sharp * d);
    if (d < d1) { if (mark.x != m1.x) { d2 = d1; g2 = g1; m2 = m1; } d1 = d; g1 = g; m1 = mark; }
    else if (d < d2 && mark.x != m1.x) { d2 = d; g2 = g; m2 = mark; }
  }
  n = normalize(n);
  float light = dot(n, uSun);
  bool bare = cover.w < 0.5;
  if (!bare) n = normalize(mix(n, vNormal, 0.6));
  /* The line between two muscles: where both are equally near, as bold as the angle between them. */
  float ink = 0.0;
  if (bare && m1.x > 0.5 && m2.x > 0.5) {
    float angle = length(g1 - g2);
    float away = (d2 - d1) / max(angle, 1e-3);
    float bold = min(m1.y, m2.y) * smoothstep(0.42, 1.15, angle) * mix(1.0, 0.3, smoothstep(0.25, 0.8, light));
    float pen = uPen * 0.55 * bold;
    ink = stroke(away, pen) * step(0.0006, pen);
  }
  vec3 tone = uSkin;
  float natural = 1.0, garment = 0.0;
  if (!bare) {
    float bone = vPatch >= ${patchIndex("legL")} ? uLimbs.y : uLimbs.x;
    float upper = (vAlong - cover.x) * bone;
    float lower = (cover.y - vAlong) * bone;
    natural = 0.0;
    garment = garmentOf(cover);
    float pen = uPen * 0.42;
    ink = max(stroke(upper, pen * 1.6), stroke(lower, pen * 1.6));
    tone = uCloth;
    if (cover.w < 1.5) {
      /* Socks: ribs under the edge, stripes on the long ones. */
      float rib = abs(fract(atan(vTurn.y, vTurn.x) * 6.0) - 0.5);
      ink = max(ink, smoothstep(0.07, 0.03, rib) * step(upper, 0.05) * 0.6);
      float band = upper - 0.055;
      for (int i = 0; i < int(uStripes); i++) { float s = abs(band - float(i) * 0.036) - 0.011; if (s < 0.0) tone = i == 1 ? uTrim : uJersey; ink = max(ink, stroke(s, pen * 0.5)); }
    } else if (cover.w < 2.5) tone = uTrim;
    else if (cover.w < 3.5) { tone = vec3(0.13, 0.12, 0.12); }
    else { tone = vec3(0.13, 0.12, 0.12); float knee = length(vec2((vAlong - 1.0) * bone, vTurn.x * 0.05)); ink = max(ink, stroke(knee - 0.045, pen)); }
  }
  vec3 dark = tones(n, normalize(vNormal), vAt, bare ? 0.72 : 0.44, bare ? 1.0 : 0.8);
  /* The photo covers most of the neck and brings its own shade: ours runs out from the collar up. */
  float throat = vPatch == ${patchIndex("neck")} ? 1.0 : vPatch == ${patchIndex("torso")} ? smoothstep(uNeckTop - 0.075, uNeckTop + 0.005, (uChest * vec4(vAt, 1.0)).y) : 0.0;
  dark.x *= 1.0 - 0.7 * throat;
  /* Under the chin no lamp shines: skin keeps the tone that was measured in the photo, or a pale patch would show where the photo ends. */
  vec3 breast = (uChest * vec4(vAt, 1.0)).xyz;
  float under = vPatch == ${patchIndex("neck")} ? 1.0 : vPatch == ${patchIndex("torso")} ? smoothstep(uNeckTop - 0.17, uNeckTop - 0.03, breast.y) * smoothstep(uNeck.x * 1.7, uNeck.x * 0.9, abs(breast.x)) : 0.0;
  /* Light on skin is the skin's own colour, brighter and a little warmer, in fine specks. */
  if (bare) tone = mix(tone, min(tone * 1.42 + vec3(0.10, 0.075, 0.05), vec3(1.0, 0.95, 0.86)), specks(vAt.xy, dark.z) * uLit * (1.0 - under));
  /* Feathering: brush strokes round the limb that run out of the black into the light. */
  int limb = vPatch - ${patchIndex("armL")};
  if (bare && limb >= 0 && limb <= 3) {
    float place = vAlong * (limb > 1 ? uLimbs.y : uLimbs.x) / 0.024 + 0.5 * vTurn.y;
    float stroke1 = floor(place);
    float wild = fract(sin(stroke1 * 12.9898 + float(limb) * 4.1) * 43758.5453);
    float reach = smoothstep(0.2 + 0.2 * wild, -0.34, dot(normalize(mix(n, normalize(vNormal), 0.6)), uSun));
    float tooth = abs(fract(place) - 0.5) * 2.0;
    float soft = fwidth(place) * 2.0 + 1e-4;
    ink = max(ink, smoothstep(-soft * 0.5, soft * 0.5, reach * 1.08 - tooth - 0.06) * smoothstep(0.9, 0.45, soft) * smoothstep(0.72, 0.45, vTowards));
  }
  outFlats = vec4(tone, natural);
  outInk = vec4(max(ink, dark.y), dark.x, garment, 1.0);
}`;
