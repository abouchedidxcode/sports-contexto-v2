import { FIELD } from "./field.glsl";

/** From figure space to the picture. A long lens, seen from a little above, so shoes show their laces. */
export const LENS = /* glsl */ `
uniform vec4 uFrame;  /* left, bottom, 1 / width, 1 / height */
uniform vec4 uLens;   /* 1 / distance, height of the eye, downward tilt, metres per pixel */
vec2 onPicture(vec3 p) {
  float w = 1.0 - p.z * uLens.x;
  return vec2(p.x / w, uLens.y + (p.y - uLens.y) / w - p.z * uLens.z);
}
vec4 toClip(vec3 p) {
  vec2 spot = (onPicture(p) - uFrame.xy) * uFrame.zw * 2.0 - 1.0;
  return vec4(spot, clamp(-p.z * 0.4, -0.999, 0.999), 1.0);
}
/** The outline: the back of the body pushed out a little. Thick on the side away from the light and below, thin and sometimes missing in the light. */
uniform vec2 uHull;   /* 0 for the print, otherwise the thickness of the line in metres; second: seed */
vec4 toLine(vec3 p, vec3 n, float weight, float along, float back) {
  vec4 clip = toClip(p);
  if (uHull.x <= 0.0) return clip;
  /* Set back a little, so only real edges get a line and not every place where two shapes grow together. */
  clip.z = min(clip.z + back * 0.4, 0.999);
  vec2 aside = n.xy - vec2(0.0, n.z * uLens.z);
  aside /= max(length(aside), 1e-4);
  float shade = dot(aside, vec2(0.5, -0.866));
  float hand = sin(along * 9.0 + uHull.y * 40.0) * 0.6 + sin(along * 21.0 + uHull.y * 90.0) * 0.4;
  float wide = uHull.x * weight * (0.62 + 0.72 * smoothstep(-0.6, 0.9, shade) + 0.09 * hand);
  clip.xy += aside * wide * uFrame.zw * 2.0;
  return clip;
}
`;

export const TUBE_VERTEX = /* glsl */ `
precision highp float;
precision highp int;
in vec3 position;
in vec4 aSpot;
in float aTurn;
uniform highp sampler2D uRings;
uniform vec3 uWave;   /* phases of the hem */
uniform float uDroop; /* how far the jersey hangs up and down along its lower edge */
${FIELD}
${LENS}
out vec3 vPlace;
out vec3 vNormal;
out vec4 vSpot;    /* along in metres, share along, share around, how open the place is */
out vec2 vNote;
flat out int vPart;
const float TAU = 6.2831853;
void main() {
  int ring = int(aSpot.x + 0.5);
  vec4 r0 = texelFetch(uRings, ivec2(0, ring), 0);
  vec4 r1 = texelFetch(uRings, ivec2(1, ring), 0);
  vec4 r2 = texelFetch(uRings, ivec2(2, ring), 0);
  vec4 r3 = texelFetch(uRings, ivec2(3, ring), 0);
  vec4 r4 = texelFetch(uRings, ivec2(4, ring), 0);
  vec4 r5 = texelFetch(uRings, ivec2(5, ring), 0);
  vec3 ray = normalize(r1.xyz * aSpot.y + r2.xyz * aSpot.z + r3.xyz);
  float reach = r0.w / length(vec2(aSpot.y / r5.x, aSpot.z));
  vec3 ranges = vec3(r1.w, r2.w, r5.y);
  float far = 0.0;
  vec4 skin = vec4(ray, 0.0);
  for (int i = 0; i < 7; i++) {
    skin = field(r0.xyz + ray * far, ranges);
    float off = skin.w - r3.w;
    far = clamp(far - off, 0.0, reach);
    if (abs(off) < 0.0003) break;
  }
  vec3 place = r0.xyz + ray * far;
  skin = field(place, ranges);
  float open = field(place + skin.xyz * 0.035, ranges).w - r3.w;
  vec3 n = normalize(skin.xyz);
  int part = int(aSpot.w + 0.5);
  if (part % 16 >= 7 && r4.z > 0.0) {
    /* A loose hem is a wave with an uneven beat. It is moved and it turns the light. */
    float a = aTurn * TAU;
    float wave = sin(3.0 * a + uWave.x) * 0.45 + sin(5.0 * a + uWave.y) * 0.4 + sin(8.0 * a + uWave.z) * 0.22;
    float slope = cos(3.0 * a + uWave.x) * 1.35 + cos(5.0 * a + uWave.y) * 2.0 + cos(8.0 * a + uWave.z) * 1.76;
    vec3 around = r2.xyz * aSpot.y - r1.xyz * aSpot.z;
    place += n * wave * r4.z;
    n = normalize(n - around * (slope * r4.z / max(far, 0.05)));
  }
  if (part % 16 == 7 && r4.w < 0.14) {
    float a = aTurn * TAU;
    vec3 down = cross(r1.xyz, r2.xyz);
    place += down * (0.45 + sin(2.0 * a + uWave.x) * 0.5 + sin(5.0 * a + uWave.y) * 0.32 + sin(9.0 * a + uWave.z) * 0.18) * uDroop * (1.0 - r4.w / 0.14);
  }
  vPlace = place;
  vNormal = n;
  vSpot = vec4(r4.x, r4.y, aTurn, clamp(open / 0.035, 0.0, 1.0));
  vNote = r4.zw;
  vPart = part;
  int kind = part % 16;
  float weight = kind == 3 ? 0.62 : kind == 2 ? 0.75 : 1.0;
  /* A point that never reached the surface is buried in something else and has no edge. */
  if (far >= reach * 0.995 && reach > 0.001) weight = 0.0;
  float back = kind == 3 ? 0.003 : kind == 2 ? 0.006 : kind == 5 || kind == 6 ? 0.03 : kind == 7 ? 0.012 : kind == 8 ? 0.009 : 0.014;
  gl_Position = toLine(place, n, weight, r4.x, back);
  /* A shirt lies on the shoulder, so where both are at the same distance the shirt wins and its edge stays whole. */
  if (uHull.x <= 0.0 && kind == 7) gl_Position.z -= 0.0055;
}
`;
