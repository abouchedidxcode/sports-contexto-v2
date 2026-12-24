export const PRESS_VERTEX = /* glsl */ `
precision highp float;
in vec3 position;
out vec2 vSpot;
void main() { vSpot = position.xy * 0.5 + 0.5; gl_Position = vec4(position.xy, 0.0, 1.0); }
`;

/**
 * The press. Reads the plates of a pose and pulls two pictures: flat colours, and ink with shade. One key light from the upper left, real cast
 * shadows found by walking towards the light, little fill. The shade comes in clear steps so it can become dots.
 */
export const PRESS_FRAGMENT = /* glsl */ `
precision highp float;
precision highp int;
in vec2 vSpot;
layout(location = 0) out vec4 outFlats;
layout(location = 1) out vec4 outInk;
uniform sampler2D uFlatMap; uniform sampler2D uForm; uniform sampler2D uDepth;
uniform vec4 uSize;   /* picture in metres, plates in pixels */
uniform vec4 uLens;
uniform vec4 uHead;   /* middle of the photo head on the picture in metres, its half width and half height */
uniform float uSeed;
uniform vec3 uLight;
uniform float uLine;
float hash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float noise(vec2 p) {
  vec2 i = floor(p); vec2 f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x), f.y);
}
float distanceAt(vec4 d) { return ((d.r * 255.0 + d.g) / 255.0 - 0.5) / 0.4; }
void main() {
  vec2 pixel = 1.0 / uSize.zw;
  vec2 metres = vSpot * uSize.xy;
  /* A hand that is not a ruler: the whole drawing wanders by about a quarter of a line. */
  vec2 wander = (vec2(noise(metres * 7.0 + uSeed * 7.0), noise(metres * 7.0 + 31.0 + uSeed * 5.0)) - 0.5) * uLine * 0.5;
  vec2 at = vSpot + wander / uSize.xy;
  /* A soft window of three by three plate pixels: lines stay smooth although the drawing wanders over the grid. */
  vec4 flat0 = vec4(0.0); float ink = 0.0; float solid = 0.0; float all = 0.0;
  vec2 fine = at * uSize.zw - 0.5; ivec2 centre = ivec2(floor(fine + 0.5));
  for (int i = 0; i < 9; i++) {
    ivec2 spot = centre + ivec2(i % 3 - 1, i / 3 - 1);
    vec2 away = abs(vec2(spot) - fine);
    float weight = max(0.0, 1.5 - away.x) * max(0.0, 1.5 - away.y);
    float there = step(0.002, texelFetch(uDepth, spot, 0).r) * weight;
    all += weight; solid += there;
    if (there <= 0.0) continue;
    flat0 += texelFetch(uFlatMap, spot, 0) * there; ink += texelFetch(uForm, spot, 0).a * there;
  }
  float mask = solid / all;
  if (mask < 0.12) { outFlats = vec4(0.0); outInk = vec4(0.0); return; }
  flat0 /= solid; ink /= solid;
  ivec2 texel = ivec2(at * uSize.zw);
  vec4 form = texelFetch(uForm, texel, 0); vec4 deep = texelFetch(uDepth, texel, 0);
  if (deep.r < 0.002) { form = texture(uForm, at); deep = texture(uDepth, at); }
  /* A line wherever one cloth ends and another, or skin, begins. */
  float reach = uLine * 0.3 / uSize.x * uSize.z; float border = 0.0;
  for (int i = 0; i < 12; i++) {
    float a = float(i) * 0.5236; ivec2 spot = texel + ivec2(round(vec2(cos(a), sin(a)) * reach));
    if (texelFetch(uDepth, spot, 0).r > 0.002 && abs(texelFetch(uForm, spot, 0).b - form.b) > 0.1) border += 1.0 / 12.0;
  }
  ink = max(ink, smoothstep(0.12, 0.4, border));
  vec3 n = vec3(form.xy * 2.0 - 1.0, 0.0);
  n.z = sqrt(max(0.02, 1.0 - dot(n.xy, n.xy)));
  float z = distanceAt(deep);
  float open = deep.b;
  float garment = form.b;
  float facing = dot(n, uLight);
  /* Walk towards the light. Anything in front of the ray, but not far in front, throws a shadow. */
  float dark = 0.0;
  for (int i = 1; i <= 18; i++) {
    float far = 0.008 + 0.42 * pow(float(i) / 18.0, 1.6);
    vec3 step3 = uLight * far;
    vec2 spot = at + vec2(step3.x, step3.y - step3.z * uLens.z) / uSize.xy;
    vec4 there = texture(uDepth, spot);
    if (there.r < 0.002) continue;
    float gap = distanceAt(texelFetch(uDepth, ivec2(spot * uSize.zw), 0)) - (z + step3.z);
    dark = max(dark, smoothstep(0.004, 0.014, gap) * (1.0 - smoothstep(0.2, 0.34, gap)));
  }
  /* The photo head throws one too: down and to the right, over throat and collar. */
  vec2 head = (metres - uHead.xy - vec2(0.05, -0.075)) / uHead.zw;
  float chin = 1.0 - smoothstep(0.82, 1.0, length(head));
  dark = max(dark, chin * 0.92);
  float light = clamp(facing, 0.0, 1.0) * (1.0 - dark);
  bool skin = garment < 0.1;
  /* Three steps with short slopes between them. */
  float shade = 1.0 - smoothstep(0.5, 0.86, light);
  shade = shade * 0.3 + (1.0 - smoothstep(0.2, 0.46, light)) * 0.34;
  shade += (1.0 - smoothstep(0.0, 0.14, light)) * 0.16;
  /* Bounce from the floor and from behind keeps the far edge of the shadow alive. */
  shade -= smoothstep(0.35, 0.95, dot(n, normalize(vec3(0.62, -0.42, 0.1)))) * 0.16 * step(0.3, shade);
  shade += (1.0 - smoothstep(0.1, 0.75, open)) * 0.34;
  if (!skin) shade = smoothstep(0.2, 0.95, shade) * 0.92;
  shade += deep.a * 2.0 - 1.0;
  /* Where hardly any light arrives the dots close to solid black. */
  shade = clamp(shade + smoothstep(0.7, 0.88, shade) * 0.3, 0.0, 1.0);
  /* A second, darker pull of the same colour lies under the dots of the shadow, the way a colourist lays two flats. */
  float under = smoothstep(0.36, 0.42, shade) * (1.0 - smoothstep(0.3, 0.6, ink));
  flat0.rgb *= mix(vec3(1.0), skin ? vec3(0.83, 0.76, 0.74) : vec3(0.86, 0.85, 0.88), under);
  outFlats = flat0;
  outInk = vec4(ink, shade, garment, mask);
}
`;
