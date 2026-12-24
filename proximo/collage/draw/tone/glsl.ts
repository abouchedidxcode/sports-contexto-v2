/**
 * Dots, lines, hatching, live ink and stock for shaders. WebGL 2. Everything starts with `dk`, nothing needs a uniform.
 * Give places in the unit you measure `pitch` in: CSS pixels for a flat picture, world units for paper on the stage.
 */
export const DRAW_GLSL = /* glsl */ `
float dkHash(vec2 p) { vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
float dkNoise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(dkHash(i), dkHash(i + vec2(1, 0)), f.x), mix(dkHash(i + vec2(0, 1)), dkHash(i + vec2(1, 1)), f.x), f.y);
}
vec2 dkTurn(vec2 p, float degrees) { float a = radians(degrees), c = cos(a), s = sin(a); return vec2(p.x * c + p.y * s, p.y * c - p.x * s); }

// Dots of an offset press, 0 paper to 1 ink. They turn into an even tone before they get too small to see, so nothing shimmers.
float dkDots(vec2 p, float tone, float pitch, float degrees) {
  vec2 cell = dkTurn(p, degrees) / pitch;
  float x = clamp(tone, 0.0, 1.0) * 2.0 - 1.0, xx = x * x;
  float cut = 0.5 + 0.5 * x * (-0.49026238 + xx * (-1.30801317 + xx * (1.98484482 + xx * (-1.83608269 + xx * 0.65055432))));
  float hill = 0.5 + 0.25 * (cos(cell.x * 6.2831853) + cos(cell.y * 6.2831853));
  vec2 step2 = fwidth(cell);
  float soft = max(step2.x, step2.y);
  float ink = clamp((hill - cut) / max(fwidth(hill), 1e-4) + 0.5, 0.0, 1.0) * step(0.004, tone);
  return mix(ink, clamp(tone, 0.0, 1.0), smoothstep(0.32, 0.62, soft));
}

// Lines that swell with the tone, as in an old engraving. 'live' 0 is a ruler, 1 a hand.
float dkLines(vec2 p, float tone, float pitch, float degrees, float live) {
  vec2 q = dkTurn(p, degrees) / pitch;
  float lane = q.y + (dkNoise(vec2(q.x * 0.045, q.y * 0.21)) - 0.5) * 1.1 * live;
  float swell = tone * (1.0 + (dkNoise(vec2(q.x * 0.21, floor(lane) * 3.1)) - 0.5) * 0.6 * live * (1.0 - tone));
  float away = abs(fract(lane) - 0.5) * 2.0;
  float soft = fwidth(q.y) * 2.0;
  float ink = clamp((swell - away) / max(soft, 1e-4) + 0.5, 0.0, 1.0) * smoothstep(0.0, 0.03, tone);
  return mix(ink, clamp(tone, 0.0, 1.0), smoothstep(0.7, 1.3, soft));
}

// One layer of pen strokes, side by side. 'much' is the share of paper they cover, below 0 there are none. Every stroke is set down, pulled and lifted on its own.
float dkStrokes(vec2 p, float much, float pitch, float degrees, float seed) {
  vec2 q = dkTurn(p, degrees) / pitch;
  float lane = q.y + (dkNoise(vec2(q.x * 0.05 + seed, q.y * 0.13)) - 0.5) * 1.3;
  float row = floor(lane), luck = dkHash(vec2(row, seed));
  float along = q.x * 0.052 + luck * 7.0, part = fract(along), one = floor(along);
  // A layer does not begin along a border: each stroke reaches a little further or less far into the light.
  float reach = much + (dkHash(vec2(row + 0.5, one + seed)) - 0.5) * 0.11;
  float body = smoothstep(0.0, 0.035, part) * smoothstep(1.0, 0.8, part) * smoothstep(0.02, 0.09, reach);
  float thick = max(much, 0.13) * body * (0.86 + 0.28 * dkNoise(vec2(q.x * 0.4, row * 5.3)));
  float away = abs(fract(lane) - 0.5 + (luck - 0.5) * 0.18) * 2.0;
  return clamp((thick - away) / max(fwidth(q.y) * 2.0, 1e-4) + 0.5, 0.0, 1.0) * step(0.01, body);
}
// Pen hatching as an illustrator builds it: one layer, a second across it at a narrow angle, a third, then solid ink. Covers 'tone' of the paper.
float dkHatch(vec2 p, float tone, float pitch) {
  float dark = clamp(tone, 0.0, 1.0);
  float left = (dark - 0.31) / 0.69, rest = (left - 0.33) / 0.67;
  float ink = dkStrokes(p, min(dark * 1.2 - 0.05, 0.34), pitch, 52.0, 3.0);
  ink = max(ink, dkStrokes(p, min(left, 0.36), pitch * 1.04, 27.0, 11.0));
  ink = max(ink, dkStrokes(p, rest, pitch * 0.97, 78.0, 23.0));
  float solid = dark + (dkNoise(p / pitch * 0.7) - 0.5) * 0.14 - 0.94;
  ink = max(ink, clamp(solid / max(fwidth(solid), 1e-4) + 0.5, 0.0, 1.0));
  return mix(ink, dark, smoothstep(0.45, 0.9, (fwidth(p.x) + fwidth(p.y)) / pitch));
}

// A stroke that draws itself: 'texel' comes from inkTexels, 'share' runs from 0 to 1. Returns ink.
float dkInk(vec4 texel, float share) { return texel.r * step(texel.g * 0.996, share) * step(0.0001, share); }

// Baked stock from stockTexels: r tone, gb slope, a height, 0.5 is neutral. Two looks at different places, mixed by slow noise: no repeat to be found.
vec4 dkStock(sampler2D map, vec2 at) {
  float luck = dkNoise(at * 0.83) * 7.0;
  float a = floor(luck), part = fract(luck);
  vec2 dx = dFdx(at), dy = dFdy(at);
  vec4 one = textureGrad(map, at + sin(vec2(3.1, 7.3) * a), dx, dy);
  vec4 two = textureGrad(map, at + sin(vec2(3.1, 7.3) * (a + 1.0)), dx, dy);
  return mix(one, two, smoothstep(0.25, 0.75, part - 0.12 * dot(one - two, vec4(1.0, 0.0, 0.0, 1.0))));
}
// The same for scratches and lint, without the two long folds of the sheet. 'folds' is WEAR.black.folds. 0.5 is untouched: lay the result over the paper with dkOver.
float dkWear(sampler2D wear, vec2 at, vec2 folds) {
  float luck = dkNoise(at * 0.98 + 31.0) * 8.0;
  float a = floor(luck), part = smoothstep(0.2, 0.8, fract(luck));
  vec2 dx = dFdx(at), dy = dFdy(at);
  vec2 one = at + sin(vec2(5.3, 2.9) * a) * 3.0, two = at + sin(vec2(5.3, 2.9) * (a + 1.0)) * 3.0;
  vec2 offOne = smoothstep(0.021, 0.033, abs(fract(one - folds + 0.5) - 0.5)), offTwo = smoothstep(0.021, 0.033, abs(fract(two - folds + 0.5) - 0.5));
  return 0.5 + mix((textureGrad(wear, one, dx, dy).r - 0.5) * offOne.x * offOne.y, (textureGrad(wear, two, dx, dy).r - 0.5) * offTwo.x * offTwo.y, part);
}
// One long upright fold of the same sheet, wherever you want it: 'off' across it and 'along' it, both in widths of the sheet. 0.5 is untouched.
float dkFold(sampler2D wear, float off, float along, vec2 folds) { return 0.5 + (texture(wear, vec2(folds.x + clamp(off, -0.033, 0.033), along)).r - 0.5) * smoothstep(0.033, 0.021, abs(off)); }
// Colour of a sheet. 'light' points to the lamp across the paper, y down as in the map; 'gains' are toneGain and slopeGain of the stock.
vec3 dkPaper(vec3 colour, vec4 stock, vec2 light, vec2 gains) { return colour * (1.0 + (stock.r - 0.5) * gains.x - dot(stock.gb - 0.5, light) * gains.y); }
// Photographers' hard light: middle grey changes nothing.
vec3 dkOver(vec3 under, float top) { return top <= 0.5 ? under * 2.0 * top : 1.0 - 2.0 * (1.0 - under) * (1.0 - top); }
// The tooth every paper needs on top, from toothTexture. 'at' is the place divided by TOOTH.span. Lay it on with dkOver, last. Finer grains join in when the camera comes close.
float dkTooth(sampler2D tooth, vec2 at) {
  float near = smoothstep(0.9, 0.4, length(fwidth(at)) * 181.0);
  return 0.5 + (texture(tooth, at).r - 0.502) * (1.0 - 0.15 * near) + (texture(tooth, at * 2.7 + 0.37).r - 0.502) * 0.9 * near;
}
`;
