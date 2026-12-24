const TOOLS = /* glsl */ `
float hash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float noise(vec2 p) {
  vec2 i = floor(p); vec2 f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x), f.y);
}
float dots(vec2 metres, float tone, float pitch, float angle) {
  float c = cos(angle); float s = sin(angle);
  vec2 q = mat2(c, -s, s, c) * metres / pitch * 6.2831853;
  float h = (cos(q.x) + cos(q.y)) * 0.25 + 0.5;
  /* Match the threshold to the covered share, so a tone keeps its weight. */
  float level = 1.0 - (tone < 0.5 ? 0.5 * pow(tone * 2.0, 0.78) : 1.0 - 0.5 * pow((1.0 - tone) * 2.0, 0.78));
  float soft = max(fwidth(h) * 0.75, 0.02);
  return smoothstep(level - soft, level + soft, h) * step(0.012, tone);
}
`;

/** A cut-out on the sheet: cream stock, flats a little off the line, shade as dots in the paper's own space, ink on top. Stand-in for the paper kit. */
export const STOCK_VERTEX = /* glsl */ `
precision highp float;
in vec3 position; in vec2 uv;
uniform mat4 projectionMatrix; uniform mat4 modelViewMatrix;
out vec2 vUv;
void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }
`;
export const STOCK_FRAGMENT = /* glsl */ `
precision highp float;
in vec2 vUv;
out vec4 outColour;
uniform sampler2D uFlats; uniform sampler2D uInk;
uniform vec2 uMetres; uniform float uNews; uniform float uDot; uniform vec2 uSlip; uniform float uSeed; uniform float uPlain; uniform vec3 uTint; uniform float uFade;
${TOOLS}
void main() {
  if (uPlain > 0.5) { outColour = vec4(uTint, uFade); return; }
  vec2 metres = vUv * uMetres;
  vec3 cream = vec3(0.957, 0.914, 0.816);
  float fibre = noise(metres * 420.0 + uSeed) * 0.5 + noise(metres * 130.0) * 0.5;
  cream *= 0.955 + 0.06 * fibre;
  vec4 ink = texture(uInk, vUv);
  vec2 off = vUv + uSlip / uMetres;
  vec4 flats = texture(uFlats, off); float under = texture(uInk, off).a;
  float skin = flats.a;
  float light = dot(flats.rgb, vec3(0.299, 0.587, 0.114));
  float shade = ink.g;
  float grain = noise(metres * 900.0) * 0.6 + noise(metres * 260.0 + 7.0) * 0.4;
  /* Newsprint: the tone of the skin itself is dots too. */
  float body = 0.16 + 0.3 * (1.0 - light);
  float newsTone = clamp(body * (0.42 + 0.58 * smoothstep(0.0, 0.32, shade)) + shade * (0.95 - body * 0.35), 0.0, 1.0);
  vec3 paper = cream * mix(1.0, 0.985, uNews);
  float greyDot = dots(metres, newsTone, uDot, 0.7854);
  vec3 news = mix(paper, vec3(0.09, 0.075, 0.065), greyDot * (0.93 - 0.12 * grain));
  /* Colour: flat ink with darker dots of itself, black only in the deepest places. */
  float shadeDot = dots(metres, shade * 0.92, uDot, 0.7854);
  vec3 flatInk = flats.rgb * (0.965 + 0.05 * grain);
  vec3 deep = mix(flatInk * vec3(0.34, 0.27, 0.27), vec3(0.09, 0.075, 0.065), step(0.5, 1.0 - skin) * 0.72);
  vec3 colour = mix(flatInk, deep, shadeDot * 0.94);
  vec3 printed = mix(colour, news, uNews * step(0.5, skin));
  float edge = smoothstep(0.35, 0.65, under);
  vec3 sheet = mix(cream, printed, edge);
  /* The key: solid black, dry here and there. */
  float dry = smoothstep(0.16, 0.34, grain + 0.16);
  float line = smoothstep(0.32, 0.62, ink.r) * mix(1.0, dry, 0.16);
  sheet = mix(sheet, vec3(0.075, 0.062, 0.055), line);
  outColour = vec4(sheet, 1.0);
}
`;

/** A photo head: colour as it is, or black dots on newsprint. */
export const HEAD_FRAGMENT = /* glsl */ `
precision highp float;
in vec2 vUv;
out vec4 outColour;
uniform sampler2D uPhoto;
uniform vec2 uMetres; uniform float uNews; uniform float uDot; uniform float uPlain; uniform vec3 uTint; uniform float uFade; uniform float uSeed;
${TOOLS}
vec3 back(vec3 c) { return mix(c * 12.92, 1.055 * pow(max(c, vec3(0.0)), vec3(1.0 / 2.4)) - 0.055, step(0.0031308, c)); }
void main() {
  if (uPlain > 0.5) { outColour = vec4(uTint, uFade); return; }
  vec2 metres = vUv * uMetres;
  vec4 photo = texture(uPhoto, vUv);
  vec3 colour = back(photo.rgb / max(photo.a, 0.001) * step(0.001, photo.a));
  float grain = noise(metres * 900.0) * 0.6 + noise(metres * 260.0 + 7.0) * 0.4;
  vec3 cream = vec3(0.957, 0.914, 0.816) * (0.955 + 0.06 * noise(metres * 420.0));
  float light = dot(colour, vec3(0.299, 0.587, 0.114));
  vec3 blur = back(textureLod(uPhoto, vUv, 3.0).rgb);
  float crisp = clamp(light + (light - dot(blur, vec3(0.299, 0.587, 0.114))) * 0.8, 0.0, 1.0);
  float middle = dot(back(textureLod(uPhoto, vec2(0.5, 0.48), 5.0).rgb), vec3(0.299, 0.587, 0.114));
  /* Exposed for this face: its middle grey prints as a middle grey, whatever the photographer did. */
  float even = pow(crisp, log(0.6 - 0.14 * (1.0 - middle)) / log(clamp(middle, 0.08, 0.92)));
  float tone = clamp(1.0 - smoothstep(0.03, 0.9, even), 0.0, 1.0);
  vec3 news = mix(cream, vec3(0.09, 0.075, 0.065), dots(metres, tone, uDot, 0.7854) * 0.93);
  vec3 full = colour * (0.965 + 0.05 * grain) * vec3(1.0, 0.985, 0.95);
  outColour = vec4(mix(cream, mix(full, news, uNews), smoothstep(0.3, 0.7, photo.a)), 1.0);
}
`;
