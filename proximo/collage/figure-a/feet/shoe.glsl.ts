import { PLATES } from "../print/plates.glsl";
import { LENS } from "../print/tubes.glsl";

export const SHOE_VERTEX = /* glsl */ `
precision highp float;
precision highp int;
in vec3 position; in vec3 normal; in vec4 aSpot;
uniform mat4 uAnkle[2]; uniform mat4 uToe[2]; uniform mat4 uShin[2];
${LENS}
out vec3 vPlace; out vec3 vNormal; out vec3 vFoot; out vec2 vSpot;
flat out int vPiece;
void main() {
  int side = int(aSpot.w + 0.5);
  float toe = smoothstep(0.38, 0.58, position.z);
  /* A high collar goes with the leg, not with the foot. */
  float leg = smoothstep(0.3, 0.6, position.y) * 0.85;
  vec4 p = vec4(position, 1.0); vec4 d = vec4(normal, 0.0);
  mat4 bone = uAnkle[side] * (1.0 - toe) * (1.0 - leg) + uToe[side] * toe + uShin[side] * (leg * (1.0 - toe));
  vPlace = (bone * p).xyz;
  vNormal = normalize((bone * d).xyz);
  vFoot = position; vSpot = aSpot.yz; vPiece = int(aSpot.x + 0.5);
  gl_Position = toLine(vPlace, vNormal, vPiece == 4 ? 0.0 : vPiece == 3 ? 0.6 : 0.95, aSpot.y * 0.3, 0.006);
}
`;

/** Leather, rubber and laces, drawn in the space of the foot so everything bends with it. No maker's marks: plain blocks and bands. */
export const SHOE_FRAGMENT = /* glsl */ `
precision highp float;
precision highp int;
in vec3 vPlace; in vec3 vNormal; in vec3 vFoot; in vec2 vSpot;
flat in int vPiece;
uniform vec4 uLens;
uniform vec3 uUpper; uniform vec3 uPanel; uniform vec3 uRubber; uniform vec3 uLace;
uniform vec4 uShoe;   /* model, rows of laces, metres per foot, where the laces end */
uniform float uLine;
${PLATES}
void main() {
  float unit = uShoe.z; float pixel = uLens.w; float line = uLine * 0.62;
  vec3 n = normalize(vNormal); vec3 p = vFoot;
  int model = int(uShoe.x + 0.5);
  if (vPiece == 4) { leave(uUpper * 0.25, 0.0, n, SHOES, 0.0, vPlace.z, 0.0, 0.9); return; }
  if (vPiece == 2) {
    float zig = abs(fract(p.x * 9.0) - 0.5) * 0.7;
    float groove = abs(fract(p.z * 15.0 + zig) - 0.5) / 15.0 * unit;
    float ink = stroke(groove, line * 0.9, pixel);
    ink = max(ink, stroke((length(vec2(p.x, p.z - 0.43) * vec2(1.0, 0.8)) - 0.09) * unit, line, pixel));
    leave(uRubber, 0.0, n, SHOES, ink, vPlace.z, 0.8, 0.12); return;
  }
  if (vPiece == 1) {
    vec3 colour = uRubber; float ink = 0.0;
    if (vSpot.x < 1.02) {
      ink = max(ink, stroke((vSpot.x - 0.34) * 0.1 * unit, line * 0.8, pixel) * step(model == 0 ? 2.0 : 0.0, 1.0));
      if (model == 0 && vSpot.x > 0.3 && vSpot.x < 0.56) colour = uPanel;
      if (model >= 2 && vSpot.x > 0.36 && p.z < 0.06) colour = uPanel;
      if (model >= 2) ink = max(ink, stroke((p.z - 0.06 + (vSpot.x - 0.36) * 0.09) * unit, line * 0.8, pixel) * step(0.34, vSpot.x));
      if (model == 4) ink = max(ink, step(0.5, fract(p.z * 30.0)) * step(vSpot.x, 0.3) * 0.0);
      /* Ridges on the bumper. */
      if (p.z > 0.64 && vSpot.x > 0.4 && model != 4) ink = max(ink, stroke((fract(p.x * 13.0) - 0.5) / 13.0 * unit, line * 0.55, pixel));
    }
    leave(colour, 0.0, n, SHOES, ink, vPlace.z, 1.0, 0.0); return;
  }
  if (vPiece == 3) {
    float ink = stroke((abs(p.x) - 0.066) * unit, line * 0.6, pixel) * step(0.7, vSpot.x);
    vec3 colour = vSpot.x > 0.8 ? uPanel : uUpper;
    leave(colour, 0.0, n, SHOES, ink, vPlace.z, 1.0, 0.0); return;
  }
  vec3 colour = uUpper; float ink = 0.0; float shade = 0.0;
  float t = vSpot.x; float up = step(0.0, -sin(vSpot.y * 6.2831853));
  float side = abs(p.x);
  /* Toe: a rubber cap, a leather one with holes, or a mudguard. */
  float cap = p.z - 0.565 + side * side * (model == 0 ? 2.2 : 3.4);
  if (model == 0) { if (cap > 0.0) colour = uRubber; ink = max(ink, stroke(cap * unit, line, pixel)); }
  else if (model <= 3) {
    ink = max(ink, stroke((p.z - 0.5 + side * side * 4.0) * unit, line * 0.85, pixel));
    if (model == 1 || model == 2) { vec2 hole = fract(vec2(p.x, p.z) * 27.0) - 0.5; if (p.z > 0.44 && p.z < 0.6 && side < 0.075 && up > 0.5) ink = max(ink, 1.0 - smoothstep(0.16, 0.26, length(hole))); }
    float guard = (cos((vSpot.y - 0.75) * 6.2831853) + 0.12 - 1.5 * smoothstep(0.6, 0.75, p.z)) * 0.12;
    if (model >= 2 && p.z > 0.16 && guard < 0.0) colour = uPanel;
    if (model >= 2 && p.z > 0.16) ink = max(ink, stroke(guard * unit, line * 0.8, pixel));
  } else {
    /* Knit: rows of small dots that thin out towards the ankle. */
    vec2 cell = fract(vec2(p.z * 24.0, p.y * 24.0 + 0.5 * floor(p.z * 24.0))) - 0.5;
    ink = max(ink, (1.0 - smoothstep(0.12, 0.2, length(cell))) * step(p.y, 0.3) * step(0.1, p.z) * step(0.045, side));
  }
  /* Side: a block that runs from the heel, a band, a wedge. */
  float slope = p.y - 0.17 - (0.2 - p.z) * 0.42;
  if (model == 1) { float band = abs(slope - 0.02) - 0.036; if (p.z < 0.3 && p.z > -0.16 && side > 0.07) { if (band < 0.0) colour = uPanel; ink = max(ink, stroke(band * unit, line * 0.7, pixel)); } }
  if (model == 2) {
    float disc = length(vec2(p.z + 0.05, p.y - 0.46)) - 0.058;
    if (side > 0.08 && disc < 0.0) colour = uPanel;
    if (side > 0.08) ink = max(ink, stroke(disc * unit, line * 0.8, pixel));
    float wing = p.y - 0.3 - (0.1 - p.z) * 0.25;
    if (p.z < 0.2) ink = max(ink, stroke(wing * unit, line * 0.7, pixel));
  }
  if (model == 3) { float wedge = max(slope - 0.09, -slope - 0.01 + 0.16 * (0.26 - p.z)); if (side > 0.06 && p.z < 0.3) { if (wedge < 0.0) colour = uPanel; ink = max(ink, stroke(wedge * unit, line * 0.7, pixel)); } }
  /* Heel counter. */
  float heel = p.z + 0.13 + (p.y - 0.12) * 0.32;
  if (p.y < 0.36) ink = max(ink, stroke(heel * unit, line * 0.75, pixel));
  if (model != 0 && heel < 0.0 && p.y < 0.34 && model != 2) colour = uPanel;
  /* Laces: light bars over a dark gap, held by a strip with eyelets. */
  float from = 0.36; float to = uShoe.w; float at = (t - from) / (to - from);
  float gap = 0.052 + 0.016 * at;
  if (up > 0.5 && at > -0.06 && at < 1.0) {
    float row = at * uShoe.y; float bar = abs(fract(row) - 0.5);
    float tall = (to - from) / uShoe.y;
    if (side < gap) {
      bool on = bar < 0.3 && at > 0.0;
      colour = on ? uLace : uPanel * 0.5;
      ink = on ? smoothstep(0.2, 0.28, bar) * 0.95 : 0.9;
      shade = 0.0;
    } else {
      ink = max(ink, stroke((side - gap - 0.036) * unit, line * 0.7, pixel));
      vec2 hole = vec2((side - gap - 0.017) , (fract(row) - 0.5) * tall * 1.6);
      if (at > 0.0) ink = max(ink, 1.0 - smoothstep(0.007, 0.011, length(hole)));
    }
  }
  if (t > 0.965) { ink = max(ink, stroke((t - 0.968) * 0.24 * unit, line * 0.8, pixel)); }
  leave(colour, 0.0, n, SHOES, ink, vPlace.z, 1.0, shade);
}
`;
