import { BASELINE_Z, COURT_HALF_WIDTH, HALF_COURT_Z, MYSTERY_Z } from "../../contract";
import { APRON_X, APRON_Z, FREE_Z, LINES, SHEET_COUNT, WING_X } from "../layout";
import { CORE, ROW, ROWS, STRAY } from "./tears";

const num = (value: number): string => value.toFixed(4);

/** Shared by both halves of the court shader: which paper lies where. */
export const LAY = /* glsl */ `
uniform sampler2D uTears;
uniform float uOuter[${SHEET_COUNT}];
const vec2 MIDDLE = vec2(0.0, ${num(MYSTERY_Z)});
const float STRAY = ${num(STRAY)};

float reachOn(int sheet, vec2 at) { return sheet == 3 && at.y < MIDDLE.y ? abs(at.x) : length(at - MIDDLE); }
float turnAt(vec2 at) { return atan(at.x, at.y - MIDDLE.y) * 0.15915494 + 0.5; }
vec4 tearAt(int row, float share) {
  vec4 t = textureLod(uTears, vec2(share, (float(row) + 0.5) / ${num(ROWS)}), 0.0);
  return vec4((t.r - 0.5) * 2.0 * STRAY, t.g, t.b, t.a);
}`;

export const COURT_VERTEX = (page: string): string => /* glsl */ `
attribute float sheet;
uniform float uWake[${SHEET_COUNT}];
uniform vec4 uAir;       // stage time held in twelfths, heat, page is moving, breath
uniform vec4 uDents[6];  // x, z, power, age in seconds
uniform vec2 uSlide[${SHEET_COUNT}]; // how far a band still is from its place, and its turn
varying vec2 vAt;
varying vec3 vWorld;
varying vec3 vFace;
flat varying float vSheet;
${LAY}
${page}
void main() {
  int own = int(sheet + 0.5);
  vec2 at = position.xz;
  vAt = at;
  vSheet = sheet;
  float height = position.y;
  vec2 slope = vec2(0.0);
  if (own > 0) {
    vec4 rip = tearAt(own, turnAt(at));
    float inside = uOuter[own] + rip.x - reachOn(own, at);
    float awake = smoothstep(0.35, 1.0, uWake[own]);
    float shiver = sin(uAir.x * (5.0 + 3.0 * uAir.y) + rip.a * 25.0) * (0.012 + 0.030 * awake + 0.05 * uAir.y);
    float raise = (0.018 + 0.10 * rip.b) * (0.5 + 0.75 * awake) + shiver * rip.b;
    float share = clamp(1.0 - inside / 0.95, 0.0, 1.35);
    height += raise * share * share;
    vec2 out2 = own == 3 && at.y < MIDDLE.y ? vec2(sign(at.x), 0.0) : normalize(at - MIDDLE + vec2(1e-4));
    slope += out2 * raise * 2.0 * share / 0.95;
  }
  for (int i = 0; i < 6; i++) {
    vec4 dent = uDents[i];
    if (dent.z <= 0.0) continue;
    vec2 away = at - dent.xy;
    float far = length(away);
    if (far > 4.0) continue;
    float settle = exp(-dent.w * 5.5);
    float ring = sin(far * 6.5 - dent.w * 26.0) * exp(-far * 0.9) * settle * dent.z * 0.085;
    height += ring + dent.z * 0.05 * exp(-abs(far - 0.55) * 5.0) * (0.35 + 0.65 * settle);
    slope += away / max(far, 0.05) * cos(far * 6.5 - dent.w * 26.0) * exp(-far * 0.9) * settle * dent.z * 0.42;
  }
  vec3 face = normalize(vec3(-slope.x, 1.0, -slope.y));
  if (uSlide[own].x != 0.0) {
    float far = uSlide[own].x, turned = uSlide[own].y;
    at = MIDDLE + mat2(cos(turned), sin(turned), -sin(turned), cos(turned)) * (at - MIDDLE) + vec2(0.0, far);
    height += clamp(far * 0.09, 0.0, 0.7);
  }
  vec3 world = onLeaf(vec3(at.x, height, at.y), face);
  vFace = mat3(modelMatrix) * face;
  vec4 placed = modelMatrix * vec4(world, 1.0);
  vWorld = placed.xyz;
  gl_Position = projectionMatrix * viewMatrix * placed;
}`;

/** Ink lines of the court. Returns the distance to the middle of the nearest line, thick ones pull it a little closer. */
export const INK_LINES = /* glsl */ `
float ringAt(vec2 at, vec2 middle, float radius) { return abs(length(at - middle) - radius); }
float barAt(float across, float along, float from, float to) { return length(vec2(across, max(max(from - along, along - to), 0.0))); }
float dashed(float share, float count, float gap) { return abs(fract(share * count) - 0.5) - gap; }

float courtLines(vec2 at, int own) {
  float x = abs(at.x), z = at.y;
  float near = min(barAt(x - ${num(COURT_HALF_WIDTH)}, z, ${num(BASELINE_Z)}, 40.0), barAt(z - (${num(BASELINE_Z)}), x, -1.0, ${num(COURT_HALF_WIDTH)}));
  near = min(near, abs(z - ${num(HALF_COURT_Z)}));
  near = min(near, ringAt(at, vec2(0.0, ${num(HALF_COURT_Z)}), 1.8));
  near = min(near, barAt(z - 8.9, x, 6.7, ${num(COURT_HALF_WIDTH)}));
  float reach = reachOn(3, at);
  near = min(near, abs(reach - ${num(LINES.three)}));
  if (reach < 6.4) {
    near = min(near, barAt(x - ${num(LINES.key)}, z, ${num(BASELINE_Z)}, ${num(LINES.foul)}));
    near = min(near, barAt(z - ${num(LINES.foul)}, x, -1.0, ${num(LINES.key)}));
    near = min(near, barAt(x - ${num(LINES.lane)}, z, ${num(BASELINE_Z)}, ${num(LINES.foul)}) + 0.012);
    float ring = ringAt(at, vec2(0.0, ${num(LINES.foul)}), ${num(LINES.circle)});
    if (z < ${num(LINES.foul)}) {
      float gap = dashed(atan(at.x, ${num(LINES.foul)} - z) * 0.3183 + 0.5, 9.0, 0.27);
      ring = max(ring, gap * 0.62);
    }
    near = min(near, ring);
    float arc = z > 0.0 ? abs(length(at) - ${num(LINES.arc)}) : barAt(x - ${num(LINES.arc)}, z, -0.35, 0.0);
    near = min(near, arc + 0.010);
    float mark = min(min(abs(z + 0.35), abs(z - 0.75)), min(abs(z - 1.75), abs(z - 2.65)));
    float wide = abs(z + 0.35) < 0.5 ? 0.035 : 0.0;
    near = min(near, length(vec2(max(mark - wide, 0.0), max(max(2.44 - x, x - 2.82), 0.0))));
  }
  return near;
}`;

export const FLOOR_EDGES = /* glsl */ `
uniform vec2 uTorn; // how far the near corners of the page are gone, and how crooked the rip runs
/* Distance to the rip along the near edge and the sides of the page, positive on the paper. */
float pageEdge(vec2 at, out float core) {
  vec4 near = tearAt(${ROW.page}, at.x * 0.0333 + 0.5);
  vec4 side = tearAt(${ROW.side}, at.y * 0.04 + (at.x < 0.0 ? 0.31 : 0.74));
  float corner = uTorn.x * (1.0 - exp(-at.x * at.x * 0.055)) + at.x * uTorn.y;
  float front = ${num(FREE_Z - 0.35)} - corner + near.x * 1.6 - at.y;
  float flank = ${num(WING_X - 0.4)} + side.x - abs(at.x);
  core = front < flank ? near.g : side.g;
  return min(front, flank);
}
/* The coloured floor around the court, ripped off where the black paper of the arena begins. */
float apronEdge(vec2 at, out float core) {
  vec4 back = tearAt(${ROW.floor}, at.x * 0.0333 + 0.5);
  vec4 side = tearAt(${ROW.floor}, at.y * 0.04 + (at.x < 0.0 ? 0.13 : 0.58));
  float far = at.y - (${num(APRON_Z)}) + back.x * 0.8;
  float flank = ${num(APRON_X)} + side.x + max(at.y, 0.0) * 0.16 - abs(at.x);
  core = far < flank ? back.g : side.g;
  return min(far, flank);
}`;

export const CORE_WIDTH = `mix(${num(CORE.least)}, ${num(CORE.most)}, core)`;

/**
 * A rip through thick paper. The printed skin comes off further in than the paper itself, between them the pulp lies open: lumpy, pale, with a
 * second thin ply here and there. `far` is the distance inside the rip, `calm` 1 for a rip and near 0 for a scissor cut. Alpha is the paper that is left.
 */
export const RIPPED = /* glsl */ `
vec4 ripped(vec3 printed, float far, vec2 at, float width, float calm) {
  float broad = texture2D(pkStock, at * 0.29 + 0.13).a - 0.5;
  float lump = texture2D(pkStock, at.yx * 0.79 + 0.37).a - 0.5;
  float lit = texture2D(pkStock, at.yx * 0.79 + 0.37 + vec2(0.017, -0.017)).a - 0.5;
  float nib = texture2D(pkStock, at * 2.1 + 0.71).a - 0.5;
  float outer = far + (lump * 0.085 + nib * 0.034 + pkGrain.x * 0.007) * calm;
  float inner = far - width + (broad * 0.17 + lump * 0.12 + nib * 0.045 + pkGrain.x * 0.012) * calm;
  float soften = max(fwidth(far), 0.003);
  float keep = clamp(outer / soften + 0.5, 0.0, 1.0);
  float skin = clamp(inner / soften + 0.5, 0.0, 1.0);
  float ply = clamp((inner + width * 0.42 + lit * 0.13) / (soften + 0.01) + 0.5, 0.0, 1.0);
  vec3 pulp = vec3(0.945, 0.935, 0.910) * (0.95 + (lump - lit) * 0.78 + nib * 0.10 + pkGrain.x * 0.035);
  pulp *= mix(0.86, 1.0, smoothstep(0.0, 0.055, outer));
  pulp = mix(pulp, pulp * mix(vec3(1.0), printed, 0.16) * 1.03, ply);
  pulp *= 1.0 - 0.24 * smoothstep(-0.05, 0.0, inner);
  return vec4(mix(clamp(pulp, 0.0, 1.0), printed, skin), keep);
}`;
