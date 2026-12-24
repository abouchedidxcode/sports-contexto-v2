import { COURT_HALF_WIDTH, BASELINE_Z } from "../../contract";
import { LINES, PAGE_LENGTH, SHEET_COUNT } from "../layout";
import { PAGE_BACK } from "../print/back";
import { RIPPED } from "../print/ripped";
import { CORE_WIDTH, FLOOR_EDGES, INK_LINES, LAY } from "./surface";

const num = (value: number): string => value.toFixed(4);
export const INKS = SHEET_COUNT + 1;

/** What the floor is made of. Every spread has its own, so no two courts are the same floor in other colours. */
const BOARDS = /* glsl */ `
float pick(vec2 c) { vec3 q = fract(vec3(c.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
/* x: which of the two inks, 0 to 1. y: distance to the nearest seam. zw: place in the wood, first across and then along the grain. */
vec4 boardAt(vec2 at) {
  float wide = uFloor.y;
  if (uFloor.x < 0.5) {
    float column = floor(at.x / wide);
    float along = at.y / 4.4 + pick(vec2(column, 3.0)) * 7.0;
    float board = floor(along);
    float across = at.x - column * wide;
    float seam = min(min(across, wide - across), min(fract(along), 1.0 - fract(along)) * 4.4);
    return vec4(pick(vec2(column, board)), seam, across + column * 1.7, at.y);
  }
  if (uFloor.x < 1.5) {
    vec2 slab = at / vec2(3.8, 3.1);
    vec2 part = fract(slab);
    float seam = min(min(part.x, 1.0 - part.x) * 3.8, min(part.y, 1.0 - part.y) * 3.1);
    float worn = texture2D(pkStock, at * 0.047 + 0.21).a * 0.52 + texture2D(pkStock, at.yx * 0.17).a * 0.26 + texture2D(pkStock, at * 0.71).a * 0.22 + pkGrain.x * 0.05;
    float roller = step(0.5, fract(at.x * 0.41 + floor(at.y / 3.1) * 0.37)) * 0.34;
    return vec4(smoothstep(0.525, 0.555, worn) * 0.66 + roller, seam, at);
  }
  if (uFloor.x < 2.5) {
    vec2 tile = floor(at / wide);
    vec2 part = fract(at / wide);
    bool turned = mod(tile.x + tile.y, 2.0) < 0.5;
    vec2 grain = turned ? part : part.yx;
    float strip = floor(grain.x * 5.0);
    float across = fract(grain.x * 5.0);
    float seam = min(min(across, 1.0 - across) * wide * 0.2, min(min(part.x, 1.0 - part.x), min(part.y, 1.0 - part.y)) * wide);
    return vec4(pick(tile * 7.0 + vec2(strip, turned ? 11.0 : 5.0)), seam, (grain.x + strip) * wide, grain.y * wide + tile.x * 3.0);
  }
  if (uFloor.x < 3.5) {
    vec2 tile = floor(at / wide);
    vec2 part = abs(fract(at / wide) - 0.5);
    float seam = (0.5 - max(part.x, part.y)) * wide;
    float inner = abs(max(part.x, part.y) - 0.30) * wide + 0.01;
    return vec4(mod(tile.x + tile.y, 2.0) * 0.62 + pick(tile) * 0.38, min(seam, inner), at);
  }
  vec2 p = vec2(at.x + at.y, at.y - at.x) * 0.70710678 / wide;
  vec2 cell = floor(p);
  float k = mod(cell.x - cell.y, 8.0);
  bool flat4 = k < 4.0;
  vec2 brick = flat4 ? vec2(cell.x - k, cell.y) : vec2(cell.x, cell.y - (7.0 - k));
  vec2 local = flat4 ? vec2(p.y - cell.y, p.x - brick.x) : vec2(p.x - cell.x, p.y - brick.y);
  float seam = min(min(local.x, 1.0 - local.x), min(local.y, 4.0 - local.y)) * wide;
  return vec4(pick(brick + (flat4 ? 0.0 : 91.0)), seam, (local.x + brick.y) * wide, local.y * wide + brick.x);
}

/* A second drawing over the boards. 0 to 1, how much of the second ink. */
float figureAt(float kind, vec2 at, float reach) {
  if (kind < 0.5) return 0.0;
  if (kind < 1.5) { float s = abs(fract(turnAt(at) * uRays) - 0.5) - 0.25; float w = max(fwidth(at.x), fwidth(at.y)) * uRays / max(reach * 6.2832, 1.0); return smoothstep(-w, w, s); }
  if (kind < 2.5) { float s = abs(fract(reach / 0.62) - 0.5) - 0.25; float w = fwidth(reach) / 0.62; return smoothstep(-w, w, s); }
  if (kind < 3.5) { float s = abs(fract((at.x + at.y) / 1.5) - 0.5) - 0.25; float w = fwidth(at.x + at.y) / 1.5; return smoothstep(-w, w, s); }
  if (kind < 4.5) { vec2 q = at / 0.95; vec2 c = floor(q); return mod(c.x + c.y, 2.0); }
  vec2 q = vec2(at.x + at.y, at.y - at.x) * 0.70710678 / 0.86;
  float far = length(fract(q) - 0.5) - 0.27;
  float w = fwidth(q.x) + fwidth(q.y);
  return 1.0 - smoothstep(-w, w, far);
}`;

export const COURT_FRAGMENT = (shade: string): string => /* glsl */ `
${shade}
uniform vec3 uInkA[${INKS}];
uniform vec3 uInkB[${INKS}];
uniform vec4 uStyle[${INKS}]; // how far boards differ, grain, drawing, how strong the drawing is
uniform vec4 uFloor;  // kind, size of a board, offset of the paper
uniform float uRays;
uniform float uWake[${SHEET_COUNT}];
uniform vec4 uAir;
uniform vec4 uDents[6];
uniform vec4 uCracks[3];
uniform vec3 uCream;
uniform float uMiddle; // half the width between the flaps
uniform vec2 uSlide[${SHEET_COUNT}];
uniform vec4 uGloom;  // place, direction and strength of the dark under a lifting page
varying vec2 vAt;
varying vec3 vWorld;
varying vec3 vFace;
flat varying float vSheet;
${LAY}
${FLOOR_EDGES}
${INK_LINES}
${BOARDS}
${RIPPED}
${PAGE_BACK}

float edgeOf(float distance, float soft) { return clamp(distance / max(soft, 1e-4) + 0.5, 0.0, 1.0); }

void main() {
  int own = int(vSheet + 0.5);
  vec2 at = vAt;
  pkTouch(at + uFloor.zw);
  float court = min(${num(COURT_HALF_WIDTH)} - abs(at.x), at.y - (${num(BASELINE_Z)}));
  float courtSoft = fwidth(court);
  float reach = reachOn(own, at);
  float inside = 9.0, core = 0.0, alpha = 1.0, apron = 9.0, apronCore = 0.0;
  int ink = own;
  if (own == 0) {
    inside = pageEdge(at, core);
    if (court < 0.0) { ink = ${SHEET_COUNT}; apron = apronEdge(at, apronCore); }
  } else {
    vec4 rip = tearAt(own, turnAt(at));
    inside = uOuter[own] + rip.x - reach;
    core = rip.y;
    alpha = edgeOf(court + 0.035, courtSoft);
  }
  float width = own == 3 ? 0.075 : ${CORE_WIDTH};
  float calm = own == 3 ? 0.22 : 1.0;
  if (inside < -0.12 || alpha <= 0.0) discard;
  if (!gl_FrontFacing) {
    /* The back of the page. Flaps are printed across, everything else along the free edge. */
    if (own > 0) discard;
    float past = abs(at.x) - uMiddle;
    vec4 back = past > 0.0 ? pageBack(at, at.y - 4.0, ${num(PAGE_LENGTH - 9.8)} + past, at.x < 0.0 ? 5.0 : 9.0) : pageBack(at, at.x, at.y - SPINE, 0.0);
    if (inside < width + 0.32) { vec4 torn = ripped(back.rgb, inside, at, width, calm); back = vec4(torn.rgb, back.a * torn.a); }
    if (back.a < 0.01) discard;
    vec3 other = -normalize(vFace);
    back.rgb *= 1.0 + (dot(other, pkToLight) - 0.55) * 0.5;
    pkFinish(pkShade(back.rgb, pkLight(vWorld, other), at), back.a);
    return;
  }

  /* Paper, then one ink after the other. */
  vec3 bare = pkPaper(uCream, 0.8);
  vec4 board = boardAt(at);
  vec4 style = uStyle[ink];
  float drawing = figureAt(style.z, at, reach);
  float second = clamp(board.x * style.x + drawing * style.w, 0.0, 1.0);
  vec3 wet = mix(uInkA[ink], uInkB[ink], second);
  float streak = texture2D(pkStock, vec2(board.z * 0.85, board.w * 0.045) + board.x * 0.37).r - 0.5;
  float ripple = texture2D(pkStock, vec2(board.z * 0.32, board.w * 0.022) + board.x * 0.71).a;
  float vein = smoothstep(0.045, 0.0, abs(fract(ripple * 5.0) - 0.5) * 0.35) * style.y;
  wet *= 1.0 + streak * style.y * 0.34 - vein * 0.10;
  float seamSoft = max(fwidth(at.x), fwidth(at.y)) * 0.8;
  float seam = (1.0 - smoothstep(0.006, 0.014 + seamSoft, board.y)) * min(1.0, 0.016 / seamSoft);
  wet *= 1.0 - seam * mix(0.16, 0.36, style.y);

  float awake = 1.0, outward = 0.5;
  if (ink < ${SHEET_COUNT}) {
    float outer = uOuter[ink], inner = ink < ${SHEET_COUNT - 1} ? uOuter[ink + 1] : 0.0;
    outward = clamp((reach - inner) / (outer - inner), 0.0, 1.0);
    awake = smoothstep(0.0, 0.16, uWake[ink] * 1.32 - (outward + (pkGrain.w - 0.5) * 0.16) * 1.05 - 0.05);
  }
  vec3 solid = pkInk(bare, wet, 1.0);
  vec3 tone = solid;
  if (awake < 0.995) {
    /* Not reached yet: printed once, thin, with the dots of the plate still open, closing toward the rip. Dots are drawn long, the view squeezes them round. */
    vec3 tint = pkInk(bare, mix(uCream, wet, 0.70), 1.0);
    tone = mix(pkScreen(tint, solid, 0.10 + 0.62 * outward * outward, at * vec2(1.0, 0.5), 0.105), solid, awake);
  }

  if (own == 0) {
    if (ink == ${SHEET_COUNT}) {
      /* Dots that get heavier toward the wall and toward the stands. */
      float gloom = smoothstep(0.75, 0.0, apron) * 0.30 + smoothstep(${num(COURT_HALF_WIDTH + 1)}, 12.5, abs(at.x)) * 0.22;
      tone = pkScreen(tone, pkInkBlack, gloom, at, 0.13);
      if (apron < 1.0) {
        vec4 lip = ripped(tone, apron, at, mix(0.08, 0.26, apronCore), 1.0);
        float gloomNear = smoothstep(-0.42, 0.0, apron);
        vec3 dull = pkBlack(1.0) * (1.0 - 0.45 * gloomNear);
        tone = mix(dull, lip.rgb, lip.a);
      }
      float rail = 1.0 - smoothstep(-courtSoft, courtSoft, abs(court + 0.150) - 0.040);
      tone = mix(tone, bare, rail * (0.96 - 0.3 * pkGrain.y));
    }
    float side = smoothstep(4.0, ${num(COURT_HALF_WIDTH)}, -at.x) * smoothstep(3.0, 11.0, at.y);
    if (side > 0.0 && court > 0.0) tone = pkScreen(tone, pkInkBlack, side * 0.34, at, 0.12);
  }

  /* Old folds that broke the print. */
  for (int i = 0; i < 3; i++) {
    vec4 crack = uCracks[i];
    vec2 way = crack.zw - crack.xy;
    float share = clamp(dot(at - crack.xy, way) / dot(way, way), 0.0, 1.0);
    float wander = (texture2D(pkStock, at * 0.075 + float(i) * 0.3).a - 0.5) * 0.9 + (texture2D(pkStock, at * 0.42).a - 0.5) * 0.16;
    vec2 aside = normalize(vec2(-way.y, way.x));
    float off = dot(at - crack.xy - way * share, aside) + wander;
    float past = length(at - crack.xy - way * share) - abs(dot(at - crack.xy - way * share, aside));
    float open = (0.004 + 0.034 * smoothstep(0.35, 0.8, texture2D(pkStock, at.yx * 0.13 + 0.6).a)) * step(past, 0.4);
    float soft = fwidth(off) + 0.004;
    tone *= 1.0 - 0.20 * (1.0 - smoothstep(0.0, 0.11, off)) * step(0.0, off) * step(0.004, open);
    tone = mix(tone, vec3(0.93, 0.92, 0.89), (1.0 - smoothstep(open - soft, open + soft, abs(off))) * 0.9 * step(past, 0.4));
  }

  /* Lines in thick ink that ran dry in places. */
  float sway = texture2D(pkStock, at * 0.10 + 0.17).a - 0.5;
  float line = courtLines(at + vec2(sway, -sway) * 0.055, own) - ${num(LINES.half)} * (1.0 + sway * 0.5);
  if (own == 0 && ink == ${SHEET_COUNT}) line = abs(court) - ${num(LINES.half)} * 1.2;
  line += pkGrain.x * 0.007;
  float lineSoft = clamp(fwidth(line), 0.004, 0.09);
  float drawn = 1.0 - smoothstep(-lineSoft, lineSoft * 0.6, line);
  tone = mix(tone, pkInkBlack * (1.0 + pkGrain.x * 0.2), drawn * (1.0 - 0.55 * smoothstep(0.62, 1.1, pkGrain.x + pkGrain.y * 0.8)));

  if (inside < width + 0.32) {
    vec4 torn = ripped(tone, inside, at, width, calm);
    tone = torn.rgb;
    alpha *= torn.a;
  }
  if (alpha < 0.01) discard;

  /* Shade: the lip of the sheet above, folds of the page, and whatever stands on it. */
  vec3 n = normalize(vFace);
  float light = pkLight(vWorld, n);
  float under = 0.0;
  if (own < ${SHEET_COUNT - 1} && court > -0.2) {
    vec2 toward = at + vec2(-0.075, -0.055);
    vec4 rip = tearAt(own + 1, turnAt(toward));
    float cover = uOuter[own + 1] + rip.x - reachOn(own + 1, toward);
    float loose = 0.5 + 0.5 * uWake[own + 1];
    under = smoothstep(-0.16 - 0.26 * rip.b * loose, 0.02, cover) * (0.42 + 0.26 * rip.b * loose) * (1.0 - smoothstep(0.05, 0.5, abs(uSlide[own + 1].x)));
  }
  tone *= 1.0 - under * (0.85 + 0.3 * pkGrain.w);
  for (int i = 0; i < 6; i++) {
    vec4 dent = uDents[i];
    if (dent.z <= 0.0) continue;
    float far = length(at - dent.xy);
    if (far > 1.5) continue;
    float ray = pick(vec2(floor((atan(at.y - dent.y, at.x - dent.x) * 0.159155 + 0.5) * 11.0), float(i) + dent.z * 9.0));
    float spoke = abs(fract((atan(at.y - dent.y, at.x - dent.x) * 0.159155 + 0.5) * 11.0) - 0.5 + (sway * 0.5)) * far;
    float fold2 = (1.0 - smoothstep(0.004, 0.024, spoke)) * smoothstep(0.35 + ray * 1.1, 0.2, far) * smoothstep(0.06, 0.2, far);
    tone = mix(tone, mix(tone, vec3(0.95, 0.93, 0.89), 0.55), fold2 * dent.z);
    tone *= 1.0 - 0.10 * dent.z * smoothstep(0.75, 0.2, far);
  }
  tone *= 1.0 + (dot(n, pkToLight) - pkToLight.y) * 0.55;
  light *= 1.0 - uGloom.w * exp(-max(dot(vWorld.xz, uGloom.xy) - uGloom.z, 0.0) * 0.85);
  tone = pkShade(tone, light, at);
  pkFinish(tone, alpha);
}`;
