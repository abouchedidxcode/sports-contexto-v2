import { MOST } from "./cones";

export const QUAD = /* glsl */ `
in vec3 position;
out vec2 vAt;
void main() { vAt = position.xy * 0.5 + 0.5; gl_Position = vec4(position.xy, 0.0, 1.0); }
`;

/** Looks straight at the figure and finds the nearest cone. Writes part, line group, shade and depth. */
export const BODY = /* glsl */ `
precision highp float;
precision highp int;
in vec2 vAt;
out vec4 result;
uniform vec4 uBox;
uniform vec4 uFrom[${MOST}];
uniform vec4 uTo[${MOST}];
uniform vec2 uKind[${MOST}];
uniform int uCount;

/* Ray against a round cone, after Inigo Quilez. */
vec4 cone(vec3 ro, vec3 rd, vec3 pa, vec3 pb, float ra, float rb) {
  vec3 ba = pb - pa, oa = ro - pa, ob = ro - pb;
  float rr = ra - rb, m0 = dot(ba, ba), m1 = dot(ba, oa), m2 = dot(ba, rd), m3 = dot(rd, oa), m5 = dot(oa, oa), m6 = dot(ob, rd), m7 = dot(ob, ob);
  float d2 = m0 - rr * rr, k2 = d2 - m2 * m2, k1 = d2 * m3 - m1 * m2 + m2 * rr * ra, k0 = d2 * m5 - m1 * m1 + m1 * rr * ra * 2.0 - m0 * ra * ra;
  float h = k1 * k1 - k0 * k2;
  if (d2 > 0.0 && h >= 0.0 && abs(k2) > 1e-9) {
    float t = (-sqrt(h) - k1) / k2, y = m1 - ra * rr + t * m2;
    if (y > 0.0 && y < d2) return vec4(t, normalize(d2 * (oa + t * rd) - ba * y));
  }
  float h1 = m3 * m3 - m5 + ra * ra, h2 = m6 * m6 - m7 + rb * rb;
  vec4 r = vec4(1e9);
  if (h1 > 0.0) { float t = -m3 - sqrt(h1); r = vec4(t, (oa + t * rd) / ra); }
  if (h2 > 0.0) { float t = -m6 - sqrt(h2); if (t < r.x) r = vec4(t, (ob + t * rd) / rb); }
  return r;
}

void main() {
  vec3 ro = vec3(uBox.xy + vAt * uBox.zw, 4.0);
  vec4 best = vec4(1e8);
  vec2 kind = vec2(0.0);
  for (int i = 0; i < uCount; i++) {
    vec4 hit = cone(ro, vec3(0.0, 0.0, -1.0), uFrom[i].xyz, uTo[i].xyz, uFrom[i].w, uTo[i].w);
    if (hit.x < best.x) { best = hit; kind = uKind[i]; }
  }
  if (best.x > 1e7) { result = vec4(0.0); return; }
  vec3 n = normalize(best.yzw);
  float light = dot(n, normalize(vec3(-0.55, 0.62, 0.56)));
  float shade = smoothstep(0.42, -0.35, light) * 0.62 + smoothstep(0.75, 0.1, light) * 0.16;
  result = vec4(kind.x / 16.0, (kind.y + 1.0) / 80.0, shade, clamp((best.x - 1.0) / 6.0, 0.0, 1.0));
}
`;

/** Turns the sheet above into the two plates of the contract, with an ink line wherever one part ends in front of another. */
export const PRINT = /* glsl */ `
precision highp float;
in vec2 vAt;
layout(location = 0) out vec4 flats;
layout(location = 1) out vec4 plate;
uniform sampler2D uBody;
uniform vec2 uLine;
uniform vec3 uTone[8];

void main() {
  vec4 here = texture(uBody, vAt);
  float inside = step(0.01, here.r);
  float line = 0.0;
  float body = inside;
  vec4 near = here;
  for (int i = 0; i < 12; i++) {
    float angle = float(i) * 0.5235988;
    vec2 way = vec2(cos(angle), sin(angle));
    /* Heavier on the side away from the light. */
    float weight = 0.72 + 0.55 * max(0.0, dot(way, vec2(-0.66, 0.75)));
    vec4 there = texture(uBody, vAt + way * uLine * weight);
    float other = step(0.01, there.r);
    body = max(body, other);
    if (other > 0.5 && near.r < 0.01) near = there;
    if (other != inside) { line = 1.0; continue; }
    if (inside > 0.5 && abs(there.g - here.g) > 0.006) line = max(line, there.a < here.a ? 1.0 : 0.55);
  }
  int part = int(near.r * 16.0 + 0.5);
  flats = vec4(uTone[part], part == 1 ? 1.0 : 0.0);
  plate = vec4(line, here.b * inside, 0.0, body);
}
`;
